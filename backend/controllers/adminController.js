/**
 * Admin-only: user management, assignments, global records, analytics.
 */
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Attendance = require('../models/Attendance');
const Marks = require('../models/Marks');
const Remarks = require('../models/Remarks');
const { parsePagination, buildMeta } = require('../utils/pagination');

/** List users with optional role filter, search, pagination */
async function listUsers(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { role, search } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (search && String(search).trim()) {
      const q = String(search).trim();
      filter.$or = [
        { name: new RegExp(q, 'i') },
        { email: new RegExp(q, 'i') },
      ];
    }
    const [total, users] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ]);
    res.json({ data: users, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
}

/** Create staff or student (with profile for student) */
async function createUser(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }
    const { name, email, password, role } = req.body;
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ message: 'Email already in use' });

    const user = await User.create({
      name,
      email,
      password,
      role,
    });

    if (role === 'student') {
      const { rollNumber, department, program, yearOfStudy, phone, assignedStaff } = req.body;
      if (!rollNumber || !department) {
        await User.findByIdAndDelete(user._id);
        return res.status(400).json({ message: 'rollNumber and department required for students' });
      }
      await StudentProfile.create({
        user: user._id,
        rollNumber: String(rollNumber).trim(),
        department: String(department).trim(),
        program: program || '',
        yearOfStudy: yearOfStudy || 1,
        phone: phone || '',
        assignedStaff: assignedStaff || null,
      });
    }

    const out = user.toObject();
    delete out.password;
    let profile = null;
    if (role === 'student') {
      profile = await StudentProfile.findOne({ user: user._id }).populate('assignedStaff', 'name email');
    }
    res.status(201).json({ user: out, studentProfile: profile });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Duplicate email or roll number' });
    }
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { name, email, password, isActive } = req.body;
    if (name) user.name = name;
    if (email) user.email = email.toLowerCase();
    if (typeof isActive === 'boolean') user.isActive = isActive;
    if (password && password.length >= 6) user.password = password;

    await user.save();

    if (user.role === 'student') {
      const profile = await StudentProfile.findOne({ user: user._id });
      if (profile) {
        const { rollNumber, department, program, yearOfStudy, phone } = req.body;
        if (rollNumber !== undefined) profile.rollNumber = String(rollNumber).trim();
        if (department !== undefined) profile.department = department;
        if (program !== undefined) profile.program = program;
        if (yearOfStudy !== undefined) profile.yearOfStudy = yearOfStudy;
        if (phone !== undefined) profile.phone = phone;
        await profile.save();
      }
    }

    const out = user.toObject();
    delete out.password;
    const studentProfile =
      user.role === 'student'
        ? await StudentProfile.findOne({ user: user._id }).populate('assignedStaff', 'name email')
        : null;
    res.json({ user: out, studentProfile });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Duplicate key' });
    next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;
    if (id === req.user.id) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Cannot delete admin accounts' });
    }

    if (user.role === 'student') {
      const profile = await StudentProfile.findOne({ user: user._id });
      if (profile) {
        await Attendance.deleteMany({ student: profile._id });
        await Marks.deleteMany({ student: profile._id });
        await Remarks.deleteMany({ student: profile._id });
        await StudentProfile.findByIdAndDelete(profile._id);
      }
    }
    await User.findByIdAndDelete(id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    next(err);
  }
}

/** Assign a student profile to a staff member */
async function assignStudentToStaff(req, res, next) {
  try {
    const { studentProfileId, staffId } = req.body;
    if (!studentProfileId || !staffId) {
      return res.status(400).json({ message: 'studentProfileId and staffId required' });
    }
    const staff = await User.findOne({ _id: staffId, role: 'staff', isActive: true });
    if (!staff) return res.status(404).json({ message: 'Staff not found' });
    const profile = await StudentProfile.findById(studentProfileId);
    if (!profile) return res.status(404).json({ message: 'Student profile not found' });
    profile.assignedStaff = staff._id;
    await profile.save();
    const populated = await StudentProfile.findById(profile._id)
      .populate('user', 'name email role')
      .populate('assignedStaff', 'name email');
    res.json({ message: 'Assignment updated', studentProfile: populated });
  } catch (err) {
    next(err);
  }
}

/** Dashboard stats */
async function analytics(req, res, next) {
  try {
    const [totalStudents, totalStaff, totalAdmins, attendanceAgg] = await Promise.all([
      User.countDocuments({ role: 'student', isActive: true }),
      User.countDocuments({ role: 'staff', isActive: true }),
      User.countDocuments({ role: 'admin', isActive: true }),
      Attendance.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);
    const attendanceByStatus = attendanceAgg.reduce((acc, row) => {
      acc[row._id] = row.count;
      return acc;
    }, {});
    res.json({
      totalStudents,
      totalStaff,
      totalAdmins,
      attendanceByStatus,
      totalAttendanceRecords: Object.values(attendanceByStatus).reduce((a, b) => a + b, 0),
    });
  } catch (err) {
    next(err);
  }
}

async function listStudentProfiles(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { search, department, staffId } = req.query;
    const filter = {};
    if (department) filter.department = new RegExp(String(department).trim(), 'i');
    if (staffId) filter.assignedStaff = staffId;
    if (search && String(search).trim()) {
      const q = String(search).trim();
      const userIds = await User.find({
        role: 'student',
        $or: [{ name: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }],
      }).distinct('_id');
      filter.$or = [
        { rollNumber: new RegExp(q, 'i') },
        { user: { $in: userIds } },
      ];
    }
    const [total, rows] = await Promise.all([
      StudentProfile.countDocuments(filter),
      StudentProfile.find(filter)
        .populate('user', 'name email isActive')
        .populate('assignedStaff', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);
    res.json({ data: rows, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
}

async function listAllAttendance(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { studentId, status, from, to } = req.query;
    const filter = {};
    if (studentId && mongoose.Types.ObjectId.isValid(studentId)) filter.student = studentId;
    if (status) filter.status = status;
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) filter.date.$lte = new Date(to);
    }
    const [total, data] = await Promise.all([
      Attendance.countDocuments(filter),
      Attendance.find(filter)
        .populate('student')
        .populate('recordedBy', 'name email')
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);
    res.json({ data, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
}

async function listAllMarks(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { studentId, subject } = req.query;
    const filter = {};
    if (studentId && mongoose.Types.ObjectId.isValid(studentId)) filter.student = studentId;
    if (subject) filter.subject = new RegExp(String(subject).trim(), 'i');
    const [total, data] = await Promise.all([
      Marks.countDocuments(filter),
      Marks.find(filter)
        .populate('student')
        .populate('recordedBy', 'name email')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);
    res.json({ data, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
}

async function listAllRemarks(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { studentId } = req.query;
    const filter = {};
    if (studentId && mongoose.Types.ObjectId.isValid(studentId)) filter.student = studentId;
    const [total, data] = await Promise.all([
      Remarks.countDocuments(filter),
      Remarks.find(filter)
        .populate('student')
        .populate('staff', 'name email')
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

module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  assignStudentToStaff,
  analytics,
  listStudentProfiles,
  listAllAttendance,
  listAllMarks,
  listAllRemarks,
};
