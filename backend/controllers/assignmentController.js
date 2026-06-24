const path = require('path');
const fs = require('fs');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const StudentProfile = require('../models/StudentProfile');
const { parsePagination, buildMeta } = require('../utils/pagination');

// ── Helpers ──────────────────────────────────────────────────────────────────

function fileInfo(req) {
  if (!req.file) return {};
  return {
    fileUrl: `/uploads/${req.file.filename}`,
    fileName: req.file.originalname,
  };
}

// ── Staff / Admin ─────────────────────────────────────────────────────────────

/** POST /api/assignments — staff creates assignment */
async function createAssignment(req, res, next) {
  try {
    const { title, description, subject, dueDate, department, semester } = req.body;
    if (!title || !subject || !dueDate || !department) {
      return res.status(400).json({ message: 'title, subject, dueDate, department required' });
    }
    const doc = await Assignment.create({
      title,
      description: description || '',
      subject,
      dueDate: new Date(dueDate),
      department,
      semester: semester || '',
      createdBy: req.user.id,
      ...fileInfo(req),
    });
    res.status(201).json({ message: 'Assignment created', assignment: doc });
  } catch (err) {
    next(err);
  }
}

/** GET /api/assignments — list with filters */
async function listAssignments(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { department, subject, search } = req.query;
    const filter = { isActive: true };

    // Staff sees only their own; admin sees all
    if (req.user.role === 'staff') filter.createdBy = req.user.id;
    if (department) filter.department = new RegExp(department, 'i');
    if (subject) filter.subject = new RegExp(subject, 'i');
    if (search) filter.title = new RegExp(search, 'i');

    const [total, data] = await Promise.all([
      Assignment.countDocuments(filter),
      Assignment.find(filter)
        .populate('createdBy', 'name email')
        .sort({ dueDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);
    res.json({ data, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
}

/** GET /api/assignments/student — assignments for logged-in student's department */
async function listAssignmentsForStudent(req, res, next) {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Profile not found' });

    const { page, limit, skip } = parsePagination(req.query);
    const filter = { isActive: true, department: profile.department };

    const [total, data] = await Promise.all([
      Assignment.countDocuments(filter),
      Assignment.find(filter)
        .populate('createdBy', 'name email')
        .sort({ dueDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    // Attach submission status for each assignment
    const assignmentIds = data.map((a) => a._id);
    const submissions = await Submission.find({
      assignment: { $in: assignmentIds },
      student: profile._id,
    }).lean();
    const subMap = Object.fromEntries(submissions.map((s) => [s.assignment.toString(), s]));

    const enriched = data.map((a) => ({
      ...a,
      submission: subMap[a._id.toString()] || null,
    }));

    res.json({ data: enriched, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
}

/** GET /api/assignments/:id */
async function getAssignment(req, res, next) {
  try {
    const doc = await Assignment.findById(req.params.id)
      .populate('createdBy', 'name email')
      .lean();
    if (!doc) return res.status(404).json({ message: 'Assignment not found' });
    res.json({ assignment: doc });
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/assignments/:id — staff updates own assignment */
async function updateAssignment(req, res, next) {
  try {
    const doc = await Assignment.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Assignment not found' });
    if (req.user.role === 'staff' && doc.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const fields = ['title', 'description', 'subject', 'dueDate', 'department', 'semester'];
    fields.forEach((f) => { if (req.body[f] !== undefined) doc[f] = req.body[f]; });
    if (req.file) {
      doc.fileUrl = `/uploads/${req.file.filename}`;
      doc.fileName = req.file.originalname;
    }
    await doc.save();
    res.json({ message: 'Assignment updated', assignment: doc });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/assignments/:id */
async function deleteAssignment(req, res, next) {
  try {
    const doc = await Assignment.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Assignment not found' });
    if (req.user.role === 'staff' && doc.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    doc.isActive = false;
    await doc.save();
    res.json({ message: 'Assignment deleted' });
  } catch (err) {
    next(err);
  }
}

/** GET /api/assignments/:id/submissions — staff views all submissions */
async function listSubmissions(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { assignment: req.params.id };
    const [total, data] = await Promise.all([
      Submission.countDocuments(filter),
      Submission.find(filter)
        .populate({ path: 'student', populate: { path: 'user', select: 'name email' } })
        .populate('gradedBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);
    res.json({ data, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
}

/** POST /api/assignments/:id/grade/:submissionId — staff grades a submission */
async function gradeSubmission(req, res, next) {
  try {
    const { grade, marks, feedback } = req.body;
    const sub = await Submission.findById(req.params.submissionId);
    if (!sub) return res.status(404).json({ message: 'Submission not found' });

    sub.grade = grade || sub.grade;
    sub.marks = marks !== undefined ? marks : sub.marks;
    sub.feedback = feedback || sub.feedback;
    sub.gradedBy = req.user.id;
    sub.gradedAt = new Date();
    sub.status = 'graded';
    await sub.save();
    res.json({ message: 'Submission graded', submission: sub });
  } catch (err) {
    next(err);
  }
}

/** GET /api/assignments/download/:filename — serve file */
async function downloadFile(req, res, next) {
  try {
    const filePath = path.join(__dirname, '..', 'uploads', req.params.filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'File not found' });
    res.download(filePath);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createAssignment,
  listAssignments,
  listAssignmentsForStudent,
  getAssignment,
  updateAssignment,
  deleteAssignment,
  listSubmissions,
  gradeSubmission,
  downloadFile,
};
