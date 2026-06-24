const express = require('express');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const upload = require('../middleware/upload');
const a = require('../controllers/assignmentController');
const { submitAssignment, getMySubmissions } = require('../controllers/submissionController');

const router = express.Router();

// ── Public file download (still needs auth) ───────────────────────────────────
router.get('/download/:filename', auth, a.downloadFile);

// ── Student routes ────────────────────────────────────────────────────────────
router.get('/student/list', auth, requireRole('student'), a.listAssignmentsForStudent);
router.post('/student/submit/:assignmentId', auth, requireRole('student'), upload.single('file'), submitAssignment);
router.get('/student/submissions', auth, requireRole('student'), getMySubmissions);

// ── Staff / Admin routes ──────────────────────────────────────────────────────
router.post('/', auth, requireRole('staff', 'admin'), upload.single('file'), a.createAssignment);
router.get('/', auth, requireRole('staff', 'admin'), a.listAssignments);
router.get('/:id', auth, a.getAssignment);
router.patch('/:id', auth, requireRole('staff', 'admin'), upload.single('file'), a.updateAssignment);
router.delete('/:id', auth, requireRole('staff', 'admin'), a.deleteAssignment);
router.get('/:id/submissions', auth, requireRole('staff', 'admin'), a.listSubmissions);
router.post('/:id/grade/:submissionId', auth, requireRole('staff', 'admin'), a.gradeSubmission);

module.exports = router;
