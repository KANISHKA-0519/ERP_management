const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    department: { type: String, required: true, trim: true },
    semester: { type: String, default: '', trim: true },
    // Staff who owns/created the group
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // All members: staff + students (User ids)
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

groupSchema.index({ department: 1 });
groupSchema.index({ members: 1 });

module.exports = mongoose.model('Group', groupSchema);
