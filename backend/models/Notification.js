const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: { type: String, required: true }, // ClerkId of receiver
  senderId: { type: String }, // ClerkId of sender (for requests)
  type: { type: String, required: true }, // 'message', 'request', 'accept', 'system'
  text: { type: String, required: true },
  highlight: { type: String },
  postText: { type: String },
  relatedId: { type: String }, // projectId, messageId, etc.
  read: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
