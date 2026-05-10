const Message = require('../models/Message');

exports.getGroupMessages = async (req, res) => {
  try {
    const messages = await Message.find({ groupId: req.params.groupId }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getDirectMessages = async (req, res) => {
  try {
    const currentUserId = req.auth.userId;
    const { otherUserId } = req.params;

    const messages = await Message.find({
      $or: [
        { senderId: currentUserId, receiverId: otherUserId, groupId: null },
        { senderId: otherUserId, receiverId: currentUserId, groupId: null },
        { senderId: currentUserId, receiverId: otherUserId, groupId: { $exists: false } },
        { senderId: otherUserId, receiverId: currentUserId, groupId: { $exists: false } }
      ]
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const senderId = req.auth.userId;
    const { receiverId, groupId, content } = req.body;

    const newMessage = new Message({
      senderId,
      receiverId: receiverId || null,
      groupId: groupId || null,
      content
    });

    await newMessage.save();
    res.status(201).json(newMessage);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteChat = async (req, res) => {
  console.log('Entered deleteChat controller', req.params.targetId, req.query.isGroup);
  try {
    const currentUserId = req.auth.userId;
    const { targetId } = req.params;
    const { isGroup } = req.query;

    if (isGroup === 'true') {
      await Message.deleteMany({ groupId: targetId });
    } else {
      await Message.deleteMany({
        $or: [
          { senderId: currentUserId, receiverId: targetId },
          { senderId: targetId, receiverId: currentUserId }
        ]
      });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
