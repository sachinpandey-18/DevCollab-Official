const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  senderId: { type: String, required: true }, // clerkId of sender
  receiverId: { type: String }, // clerkId of receiver (optional if groupId exists)
  groupId: { type: String }, // optional
  content: { type: String, required: true },
  read: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);
