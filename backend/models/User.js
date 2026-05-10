const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  clerkId:        { type: String, required: true, unique: true },
  email:          { type: String, required: true },
  name:           { type: String },
  avatarUrl:      { type: String },
  role:           { type: String },
  skills:         [{ type: String }],
  bio:            { type: String },
  location:       { type: String },
  experience:     { type: String },
  githubUsername: { type: String, default: '' },
  status:         { type: String, default: 'Offline' }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
