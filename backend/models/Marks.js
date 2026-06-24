/**
 * Marks / grades for a student in a subject.
 * Stores raw component marks and auto-calculated total, grade, GPA.
 */
const mongoose = require('mongoose');

const marksSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudentProfile',
      required: true,
    },
    subject: { type: String, required: true, trim: true },

    // Component marks (each on 0–100 scale)
    internalMarks: { type: Number, required: true, min: 0, max: 100 },
    assignmentMarks: { type: Number, required: true, min: 0, max: 100 },
    examMarks: { type: Number, required: true, min: 0, max: 100 },

    // Calculated fields (set by controller via markCalculator)
    totalMarks: { type: Number, default: 0 },
    grade: { type: String, enum: ['A', 'B', 'C', 'F'], default: 'F' },
    gpa: { type: Number, default: 0 },

    semester: { type: String, default: '', trim: true },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

marksSchema.index({ student: 1, subject: 1, semester: 1 });

module.exports = mongoose.model('Marks', marksSchema);
