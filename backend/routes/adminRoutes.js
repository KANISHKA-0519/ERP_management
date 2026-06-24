/**
 * Admin routes — user management, assignments, global views.
 */
const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const admin = require('../controllers/adminController');
const { getAttendanceAnalyticsByProfileId, getReportCard } = require('../controllers/studentController');

const router = express.Router();

router.use(auth, requireRole('admin'));

const createUserValidation = [
  body('name').trim().notEmpty(),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('role').isIn(['staff', 'student', 'admin']),
];

router.get('/users', admin.listUsers);
router.post('/users', createUserValidation, admin.createUser);
router.patch('/users/:id', admin.updateUser);
router.delete('/users/:id', admin.deleteUser);

router.post('/assign-student', admin.assignStudentToStaff);

router.get('/analytics', admin.analytics);
router.get('/student-profiles', admin.listStudentProfiles);
router.get('/attendance', admin.listAllAttendance);
router.get('/marks', admin.listAllMarks);
router.get('/remarks', admin.listAllRemarks);

// Attendance analytics & report card accessible by admin for any student profile
router.get('/attendance/analytics/:studentId', getAttendanceAnalyticsByProfileId);
router.get('/report/:id', getReportCard);

module.exports = router;
