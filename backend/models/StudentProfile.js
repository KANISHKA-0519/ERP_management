/**
 * Extended profile for users with role "student".
 * Links to User and optionally to assigned staff (User with role staff).
 */
const mongoose = require('mongoose');

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    rollNumber: { type: String, required: true, trim: true, unique: true },
    department: { type: String, required: true, trim: true },
    program: { type: String, default: '', trim: true },
    yearOfStudy: { type: Number, min: 1, max: 10, default: 1 },
    /** Staff member responsible for this student */
    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    phone: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

studentProfileSchema.index({ assignedStaff: 1 });
studentProfileSchema.index({ department: 1, rollNumber: 1 });

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
