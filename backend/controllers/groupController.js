const Group = require('../models/Group');
const GroupMessage = require('../models/GroupMessage');
const StudentProfile = require('../models/StudentProfile');
const User = require('../models/User');
const { parsePagination, buildMeta } = require('../utils/pagination');

// ── Groups ────────────────────────────────────────────────────────────────────

/** POST /api/groups — staff creates a group */
async function createGroup(req, res, next) {
  try {
    const { name, description, department, semester } = req.body;
    if (!name || !department) {
      return res.status(400).json({ message: 'name and department required' });
    }
    const group = await Group.create({
      name,
      description: description || '',
      department,
      semester: semester || '',
      createdBy: req.user.id,
      members: [req.user.id], // creator is always a member
    });
    res.status(201).json({ message: 'Group created', group });
  } catch (err) {
    next(err);
  }
}

/** GET /api/groups — list groups the user belongs to */
async function listGroups(req, res, next) {
  try {
    let filter = { isActive: true };
    if (req.user.role === 'staff') {
      filter.createdBy = req.user.id;
    } else if (req.user.role === 'student') {
      filter.members = req.user.id;
    }
    // admin sees all
    const groups = await Group.find(filter)
      .populate('createdBy', 'name email')
      .sort({ updatedAt: -1 })
      .lean();

    // Attach unread count per group
    const enriched = await Promise.all(
      groups.map(async (g) => {
        const unread = await GroupMessage.countDocuments({
          group: g._id,
          isDeleted: false,
          sender: { $ne: req.user.id },
        });
        return { ...g, unreadCount: unread };
      })
    );
    res.json({ data: enriched });
  } catch (err) {
    next(err);
  }
}

/** GET /api/groups/:id */
async function getGroup(req, res, next) {
  try {
    const group = await Group.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('members', 'name email role')
      .lean();
    if (!group) return res.status(404).json({ message: 'Group not found' });

    // Access check
    const isMember = group.members.some((m) => m._id.toString() === req.user.id);
    if (req.user.role !== 'admin' && !isMember) {
      return res.status(403).json({ message: 'Not a member of this group' });
    }
    res.json({ group });
  } catch (err) {
    next(err);
  }
}

/** POST /api/groups/:id/members — staff adds members */
async function addMembers(req, res, next) {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (req.user.role === 'staff' && group.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const { userIds } = req.body; // array of User ids
    if (!Array.isArray(userIds)) return res.status(400).json({ message: 'userIds array required' });

    const existing = new Set(group.members.map((m) => m.toString()));
    userIds.forEach((id) => { if (!existing.has(id)) group.members.push(id); });
    await group.save();
    res.json({ message: 'Members added', group });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/groups/:id/members/:userId — staff removes member */
async function removeMember(req, res, next) {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (req.user.role === 'staff' && group.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    group.members = group.members.filter((m) => m.toString() !== req.params.userId);
    await group.save();
    res.json({ message: 'Member removed' });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/groups/:id — staff/admin deletes group */
async function deleteGroup(req, res, next) {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (req.user.role === 'staff' && group.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    group.isActive = false;
    await group.save();
    res.json({ message: 'Group deleted' });
  } catch (err) {
    next(err);
  }
}

// ── Messages ──────────────────────────────────────────────────────────────────

/** GET /api/groups/:id/messages — paginated history */
async function getMessages(req, res, next) {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const isMember = group.members.some((m) => m.toString() === req.user.id);
    if (req.user.role !== 'admin' && !isMember) {
      return res.status(403).json({ message: 'Not a member' });
    }

    const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 50 });
    const filter = { group: group._id, isDeleted: false };
    const [total, data] = await Promise.all([
      GroupMessage.countDocuments(filter),
      GroupMessage.find(filter)
        .populate('sender', 'name email role')
        .sort({ createdAt: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);
    res.json({ data, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
}

/** POST /api/groups/:id/messages — send a message (REST fallback; Socket.IO is primary) */
async function sendMessage(req, res, next) {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const isMember = group.members.some((m) => m.toString() === req.user.id);
    if (req.user.role !== 'admin' && !isMember) {
      return res.status(403).json({ message: 'Not a member' });
    }

    const { content } = req.body;
    const fileData = req.file
      ? {
          fileUrl: `/uploads/${req.file.filename}`,
          fileName: req.file.originalname,
          fileType: req.file.mimetype.startsWith('image/') ? 'image' : 'file',
        }
      : {};

    if (!content && !req.file) {
      return res.status(400).json({ message: 'Message or file required' });
    }

    const msg = await GroupMessage.create({
      group: group._id,
      sender: req.user.id,
      content: content || '',
      ...fileData,
    });
    const populated = await GroupMessage.findById(msg._id)
      .populate('sender', 'name email role')
      .lean();

    res.status(201).json({ message: 'Sent', data: populated });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/groups/:id/messages/:msgId — soft delete */
async function deleteMessage(req, res, next) {
  try {
    const msg = await GroupMessage.findById(req.params.msgId);
    if (!msg) return res.status(404).json({ message: 'Message not found' });

    const group = await Group.findById(req.params.id);
    const isOwner = msg.sender.toString() === req.user.id;
    const isGroupCreator = group?.createdBy.toString() === req.user.id;

    if (!isOwner && !isGroupCreator && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    msg.isDeleted = true;
    await msg.save();
    res.json({ message: 'Message deleted' });
  } catch (err) {
    next(err);
  }
}

/** GET /api/groups/students — staff fetches students to add to group */
async function getStudentsForGroup(req, res, next) {
  try {
    const { department } = req.query;
    const filter = {};
    if (department) filter.department = new RegExp(department, 'i');
    const profiles = await require('../models/StudentProfile')
      .find(filter)
      .populate('user', 'name email')
      .lean();
    res.json({ data: profiles });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createGroup,
  listGroups,
  getGroup,
  addMembers,
  removeMember,
  deleteGroup,
  getMessages,
  sendMessage,
  deleteMessage,
  getStudentsForGroup,
};
