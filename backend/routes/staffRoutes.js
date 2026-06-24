/**
 * Staff routes — assigned students, attendance, marks, remarks.
 */
const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const staff = require('../controllers/staffController');
const { getAttendanceAnalyticsByProfileId, getReportCard } = require('../controllers/studentController');

const router = express.Router();

router.use(auth, requireRole('staff'));

router.get('/students', staff.listMyStudents);
router.get('/students/:studentProfileId', staff.getStudentDetail);

const attendanceValidation = [
  body('studentProfileId').notEmpty(),
  body('date').notEmpty(),
  body('status').isIn(['present', 'absent', 'late', 'excused']),
];

router.post('/attendance', attendanceValidation, staff.upsertAttendance);
router.get('/students/:studentProfileId/attendance', staff.listAttendanceForStudent);
router.get('/students/:studentProfileId/attendance/analytics', (req, res, next) => {
  req.params.studentId = req.params.studentProfileId;
  getAttendanceAnalyticsByProfileId(req, res, next);
});
router.get('/students/:studentProfileId/report', (req, res, next) => {
  req.params.id = req.params.studentProfileId;
  getReportCard(req, res, next);
});

const markValidation = [
  body('studentProfileId').notEmpty(),
  body('subject').trim().notEmpty(),
  body('internalMarks').isFloat({ min: 0, max: 100 }),
  body('assignmentMarks').isFloat({ min: 0, max: 100 }),
  body('examMarks').isFloat({ min: 0, max: 100 }),
];

router.post('/marks', markValidation, staff.createMark);
router.patch('/marks/:id', staff.updateMark);
router.delete('/marks/:id', staff.deleteMark);
router.get('/students/:studentProfileId/marks', staff.listMarksForStudent);

const remarkValidation = [
  body('studentProfileId').notEmpty(),
  body('content').trim().notEmpty(),
];

router.post('/remarks', remarkValidation, staff.createRemark);
router.patch('/remarks/:id', staff.updateRemark);
router.delete('/remarks/:id', staff.deleteRemark);
router.get('/students/:studentProfileId/remarks', staff.listRemarksForStudent);

module.exports = router;
