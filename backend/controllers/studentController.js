/**
 * Student: read-only views for own profile, attendance, marks, remarks.
 * Includes attendance analytics and PDF report card generation.
 */
const StudentProfile = require('../models/StudentProfile');
const Attendance = require('../models/Attendance');
const Marks = require('../models/Marks');
const Remarks = require('../models/Remarks');
const User = require('../models/User');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { computeAttendanceAnalytics } = require('../utils/attendanceAnalytics');
const { generateReportCard } = require('../utils/reportGenerator');

async function getMyProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    const profile = await StudentProfile.findOne({ user: req.user.id }).populate(
      'assignedStaff',
      'name email'
    );
    if (!profile) return res.status(404).json({ message: 'Student profile not found' });
    res.json({ user: user.toObject(), studentProfile: profile });
  } catch (err) {
    next(err);
  }
}

async function getMyAttendance(req, res, next) {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Profile not found' });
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

/** GET /student/attendance/analytics — full analytics for the logged-in student */
async function getMyAttendanceAnalytics(req, res, next) {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Profile not found' });

    // Fetch all records sorted asc for consecutive-absence calculation
    const records = await Attendance.find({ student: profile._id }).sort({ date: 1 }).lean();
    const analytics = computeAttendanceAnalytics(records);
    res.json(analytics);
  } catch (err) {
    next(err);
  }
}

/** GET /attendance/analytics/:studentId — accessible by staff/admin via student profile id */
async function getAttendanceAnalyticsByProfileId(req, res, next) {
  try {
    const { studentId } = req.params;
    const profile = await StudentProfile.findById(studentId);
    if (!profile) return res.status(404).json({ message: 'Student profile not found' });

    const records = await Attendance.find({ student: profile._id }).sort({ date: 1 }).lean();
    const analytics = computeAttendanceAnalytics(records);
    res.json(analytics);
  } catch (err) {
    next(err);
  }
}

async function getMyMarks(req, res, next) {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Profile not found' });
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

async function getMyRemarks(req, res, next) {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Profile not found' });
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

/**
 * GET /student/report — generate and stream PDF report card for the logged-in student.
 * GET /student/report/:id — admin/staff can generate for any student profile id.
 */
async function getReportCard(req, res, next) {
  try {
    // Determine which student profile to use
    let profile;
    if (req.params.id) {
      profile = await StudentProfile.findById(req.params.id).populate('user', 'name email').lean();
    } else {
      const user = await User.findById(req.user.id).lean();
      profile = await StudentProfile.findOne({ user: req.user.id })
        .populate('user', 'name email')
        .lean();
      if (profile) profile._userData = user;
    }
    if (!profile) return res.status(404).json({ message: 'Student profile not found' });

    const studentUser = profile.user;

    // Fetch all marks, attendance, remarks (no pagination — full report)
    const [marks, attendanceRecords, remarks] = await Promise.all([
      Marks.find({ student: profile._id }).sort({ subject: 1 }).lean(),
      Attendance.find({ student: profile._id }).sort({ date: 1 }).lean(),
      Remarks.find({ student: profile._id })
        .populate('staff', 'name')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const attendanceAnalytics = computeAttendanceAnalytics(attendanceRecords);

    const studentInfo = {
      name: studentUser?.name || 'N/A',
      email: studentUser?.email || 'N/A',
      rollNumber: profile.rollNumber,
      department: profile.department,
      program: profile.program,
      yearOfStudy: profile.yearOfStudy,
    };

    generateReportCard(res, studentInfo, marks, attendanceAnalytics, remarks);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMyProfile,
  getMyAttendance,
  getMyAttendanceAnalytics,
  getAttendanceAnalyticsByProfileId,
  getMyMarks,
  getMyRemarks,
  getReportCard,
};
