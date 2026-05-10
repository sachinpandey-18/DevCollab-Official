const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  ownerId: { type: String, required: true }, // clerkId
  status: { type: String, default: 'OPEN' },
  requiredSkills: [{ type: String }],
  githubUrl: { type: String },
  category: { type: String },
  difficulty: { type: String },
  slots: { type: Number, default: 1 },
  collaborators: [{ type: String }] // Array of clerkIds
}, { timestamps: true });

module.exports = mongoose.model('Project', projectSchema);
