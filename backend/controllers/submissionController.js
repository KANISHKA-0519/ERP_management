const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const StudentProfile = require('../models/StudentProfile');

/** POST /api/submissions/:assignmentId — student submits */
async function submitAssignment(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ message: 'File is required' });

    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Student profile not found' });

    const assignment = await Assignment.findById(req.params.assignmentId);
    if (!assignment || !assignment.isActive) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    // Check department match
    if (assignment.department !== profile.department) {
      return res.status(403).json({ message: 'This assignment is not for your department' });
    }

    const isLate = new Date() > new Date(assignment.dueDate);

    const sub = await Submission.findOneAndUpdate(
      { assignment: assignment._id, student: profile._id },
      {
        assignment: assignment._id,
        student: profile._id,
        fileUrl: `/uploads/${req.file.filename}`,
        fileName: req.file.originalname,
        status: isLate ? 'late' : 'submitted',
        // Reset grading on resubmit
        grade: '',
        marks: null,
        feedback: '',
        gradedBy: null,
        gradedAt: null,
      },
      { new: true, upsert: true }
    );

    res.status(201).json({ message: isLate ? 'Submitted (late)' : 'Submitted', submission: sub });
  } catch (err) {
    next(err);
  }
}

/** GET /api/submissions/my — student views own submissions */
async function getMySubmissions(req, res, next) {
  try {
    const profile = await StudentProfile.findOne({ user: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Profile not found' });

    const subs = await Submission.find({ student: profile._id })
      .populate('assignment', 'title subject dueDate department')
      .populate('gradedBy', 'name')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ data: subs });
  } catch (err) {
    next(err);
  }
}

module.exports = { submitAssignment, getMySubmissions };
