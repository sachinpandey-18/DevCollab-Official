const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String }, // Group bio/description
  projectId: { type: String }, // If tied to a project
  adminId: { type: String }, // The person with power to change leader (usually owner)
  teamLeaderId: { type: String }, // The active leader of the group
  adminName: { type: String }, // For legacy/display
  members: [{ type: String }], // Array of clerkIds
  tasks: [{
    title: { type: String, required: true },
    status: { type: String, enum: ['TODO', 'IN_PROGRESS', 'DONE'], default: 'TODO' },
    assigneeId: { type: String },
    priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM' }
  }],
  sharedCode: { type: String, default: '// Start collaborating on code here!\n' }
}, { timestamps: true });

module.exports = mongoose.model('Group', groupSchema);
