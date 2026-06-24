const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    subject: { type: String, required: true, trim: true },
    dueDate: { type: Date, required: true },
    department: { type: String, required: true, trim: true },
    semester: { type: String, default: '', trim: true },
    // Staff who created it
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Optional file attached by staff (question paper / instructions)
    fileUrl: { type: String, default: '' },
    fileName: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

assignmentSchema.index({ department: 1, dueDate: -1 });
assignmentSchema.index({ createdBy: 1 });

module.exports = mongoose.model('Assignment', assignmentSchema);
