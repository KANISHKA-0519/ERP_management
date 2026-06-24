/**
 * Staff: assigned students, attendance, marks, remarks.
 */
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Attendance = require('../models/Attendance');
const Marks = require('../models/Marks');
const Remarks = require('../models/Remarks');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { startOfUtcDay } = require('../utils/date');
const { calculateAll } = require('../utils/markCalculator');

async function getStaffId(req) {
  return req.user.id;
}

/** Students assigned to this staff */
async function listMyStudents(req, res, next) {
  try {
    const staffId = await getStaffId(req);
    const { page, limit, skip } = parsePagination(req.query);
    const { search, department } = req.query;
    const filter = { assignedStaff: staffId };
    if (department) filter.department = new RegExp(String(department).trim(), 'i');
    if (search && String(search).trim()) {
      const q = String(search).trim();
      const userIds = await User.find({
        role: 'student',
        $or: [{ name: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }],
      }).distinct('_id');
      filter.$or = [{ rollNumber: new RegExp(q, 'i') }, { user: { $in: userIds } }];
    }
    const [total, data] = await Promise.all([
      StudentProfile.countDocuments(filter),
      StudentProfile.find(filter)
        .populate('user', 'name email isActive')
        .sort({ rollNumber: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);
    res.json({ data, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
}

async function assertStudentAssignedToStaff(staffId, studentProfileId) {
  return StudentProfile.findOne({ _id: studentProfileId, assignedStaff: staffId });
}

/** Mark or update attendance for assigned student */
async function upsertAttendance(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }
    const staffId = req.user.id;
    const { studentProfileId, date, status, note } = req.body;
    const profile = await assertStudentAssignedToStaff(staffId, studentProfileId);
    if (!profile) return res.status(403).json({ message: 'Student not assigned to you' });

    const day = startOfUtcDay(date);
    const doc = await Attendance.findOneAndUpdate(
      { student: profile._id, date: day },
      { student: profile._id, date: day, status, note: note || '', recordedBy: staffId },
      { new: true, upsert: true, runValidators: true }
    )
      .populate('student')
      .populate('recordedBy', 'name email');
    res.json({ message: 'Attendance saved', attendance: doc });
  } catch (err) {
    next(err);
  }
}

async function listAttendanceForStudent(req, res, next) {
  try {
    const staffId = req.user.id;
    const { studentProfileId } = req.params;
    const profile = await assertStudentAssignedToStaff(staffId, studentProfileId);
    if (!profile) return res.status(403).json({ message: 'Student not assigned to you' });

    const { page, limit, skip } = parsePagination(req.query);
    const filter = { student: profile._id };
    const [total, data] = await Promise.all([
      Attendance.countDocuments(filter),
      Attendance.find(filter).sort({ date: -1 }).skip(skip).limit(limit).lean(),
    ]);
    res.json({ data, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
}

/** Create mark — auto-calculates total, grade, GPA */
async function createMark(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }
    const staffId = req.user.id;
    const { studentProfileId, subject, internalMarks, assignmentMarks, examMarks, semester } =
      req.body;

    const profile = await assertStudentAssignedToStaff(staffId, studentProfileId);
    if (!profile) return res.status(403).json({ message: 'Student not assigned to you' });

    const { total, grade, gpa } = calculateAll(internalMarks, assignmentMarks, examMarks);

    const mark = await Marks.create({
      student: profile._id,
      subject,
      internalMarks,
      assignmentMarks,
      examMarks,
      totalMarks: total,
      grade,
      gpa,
      semester: semester || '',
      recordedBy: staffId,
    });

    const populated = await Marks.findById(mark._id)
      .populate('student')
      .populate('recordedBy', 'name email');
    res.status(201).json({ message: 'Mark recorded', mark: populated });
  } catch (err) {
    next(err);
  }
}

/** Update mark — recalculates total, grade, GPA */
async function updateMark(req, res, next) {
  try {
    const staffId = req.user.id;
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid mark id' });
    }
    const mark = await Marks.findById(id).populate('student');
    if (!mark) return res.status(404).json({ message: 'Mark not found' });

    const profile = await StudentProfile.findById(mark.student._id || mark.student);
    if (!profile || profile.assignedStaff?.toString() !== staffId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const { subject, internalMarks, assignmentMarks, examMarks, semester } = req.body;
    if (subject !== undefined) mark.subject = subject;
    if (semester !== undefined) mark.semester = semester;
    if (internalMarks !== undefined) mark.internalMarks = internalMarks;
    if (assignmentMarks !== undefined) mark.assignmentMarks = assignmentMarks;
    if (examMarks !== undefined) mark.examMarks = examMarks;

    // Recalculate whenever any component changes
    const { total, grade, gpa } = calculateAll(
      mark.internalMarks,
      mark.assignmentMarks,
      mark.examMarks
    );
    mark.totalMarks = total;
    mark.grade = grade;
    mark.gpa = gpa;

    await mark.save();
    const populated = await Marks.findById(mark._id)
      .populate('student')
      .populate('recordedBy', 'name email');
    res.json({ message: 'Mark updated', mark: populated });
  } catch (err) {
    next(err);
  }
}

async function deleteMark(req, res, next) {
  try {
    const staffId = req.user.id;
    const { id } = req.params;
    const mark = await Marks.findById(id);
    if (!mark) return res.status(404).json({ message: 'Mark not found' });
    const profile = await StudentProfile.findById(mark.student);
    if (!profile || profile.assignedStaff?.toString() !== staffId) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    await Marks.findByIdAndDelete(id);
    res.json({ message: 'Mark deleted' });
  } catch (err) {
    next(err);
  }
}

async function listMarksForStudent(req, res, next) {
  try {
    const staffId = req.user.id;
    const { studentProfileId } = req.params;
    const profile = await assertStudentAssignedToStaff(staffId, studentProfileId);
    if (!profile) return res.status(403).json({ message: 'Student not assigned to you' });

    const { page, limit, skip } = parsePagination(req.query);
    const filter = { student: profile._id };
    const [total, data] = await Promise.all([
      Marks.countDocuments(filter),
      Marks.find(filter)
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

async function createRemark(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }
    const staffId = req.user.id;
    const { studentProfileId, content } = req.body;
    const profile = await assertStudentAssignedToStaff(staffId, studentProfileId);
    if (!profile) return res.status(403).json({ message: 'Student not assigned to you' });

    const remark = await Remarks.create({ student: profile._id, staff: staffId, content });
    const populated = await Remarks.findById(remark._id)
      .populate('student')
      .populate('staff', 'name email');
    res.status(201).json({ message: 'Remark added', remark: populated });
  } catch (err) {
    next(err);
  }
}

async function updateRemark(req, res, next) {
  try {
    const staffId = req.user.id;
    const { id } = req.params;
    const remark = await Remarks.findById(id);
    if (!remark) return res.status(404).json({ message: 'Remark not found' });
    if (remark.staff.toString() !== staffId) return res.status(403).json({ message: 'Forbidden' });

    const { content } = req.body;
    if (content !== undefined) remark.content = content;
    await remark.save();
    const populated = await Remarks.findById(remark._id)
      .populate('student')
      .populate('staff', 'name email');
    res.json({ message: 'Remark updated', remark: populated });
  } catch (err) {
    next(err);
  }
}

async function deleteRemark(req, res, next) {
  try {
    const staffId = req.user.id;
    const { id } = req.params;
    const remark = await Remarks.findById(id);
    if (!remark) return res.status(404).json({ message: 'Remark not found' });
    if (remark.staff.toString() !== staffId) return res.status(403).json({ message: 'Forbidden' });
    await Remarks.findByIdAndDelete(id);
    res.json({ message: 'Remark deleted' });
  } catch (err) {
    next(err);
  }
}

async function listRemarksForStudent(req, res, next) {
  try {
    const staffId = req.user.id;
    const { studentProfileId } = req.params;
    const profile = await assertStudentAssignedToStaff(staffId, studentProfileId);
    if (!profile) return res.status(403).json({ message: 'Student not assigned to you' });

    const { page, limit, skip } = parsePagination(req.query);
    const filter = { student: profile._id };
    const [total, data] = await Promise.all([
      Remarks.countDocuments(filter),
      Remarks.find(filter)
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

/** Single student detail (assigned only) */
async function getStudentDetail(req, res, next) {
  try {
    const staffId = req.user.id;
    const { studentProfileId } = req.params;
    const profile = await StudentProfile.findOne({
      _id: studentProfileId,
      assignedStaff: staffId,
    })
      .populate('user', 'name email isActive')
      .lean();
    if (!profile) {
      return res.status(404).json({ message: 'Student not found or not assigned to you' });
    }
    res.json({ studentProfile: profile });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listMyStudents,
  upsertAttendance,
  listAttendanceForStudent,
  createMark,
  updateMark,
  deleteMark,
  listMarksForStudent,
  createRemark,
  updateRemark,
  deleteRemark,
  listRemarksForStudent,
  getStudentDetail,
};
