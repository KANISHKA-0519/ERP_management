/**
 * Performance notes / remarks from staff to a student.
 */
const mongoose = require('mongoose');

const remarksSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudentProfile',
      required: true,
    },
    staff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

remarksSchema.index({ student: 1, createdAt: -1 });

module.exports = mongoose.model('Remarks', remarksSchema);
