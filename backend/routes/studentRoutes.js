/**
 * Student routes — read own data only.
 */
const express = require('express');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const student = require('../controllers/studentController');

const router = express.Router();

router.use(auth, requireRole('student'));

router.get('/profile', student.getMyProfile);
router.get('/attendance', student.getMyAttendance);
router.get('/attendance/analytics', student.getMyAttendanceAnalytics);
router.get('/marks', student.getMyMarks);
router.get('/remarks', student.getMyRemarks);
router.get('/report', student.getReportCard);

module.exports = router;
