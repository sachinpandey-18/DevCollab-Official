const Group = require('../models/Group');
const User = require('../models/User');

exports.getMyGroups = async (req, res) => {
  try {
    const userId = req.auth.userId;
    const groups = await Group.find({ members: userId }).sort({ updatedAt: -1 });
    
    const populatedGroups = await Promise.all(groups.map(async (g) => {
      const obj = g.toObject();
      const users = await User.find({ clerkId: { $in: obj.members } });
      obj.membersInfo = users; // Send the full user objects
      obj.memberNames = users.map(u => u.name); // Keep for backward compatibility
      return obj;
    }));

    res.json(populatedGroups);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getGroupDetails = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group || !group.members.includes(req.auth.userId)) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    res.json(group);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateGroupCode = async (req, res) => {
  try {
    const { code } = req.body;
    const group = await Group.findByIdAndUpdate(req.params.id, { sharedCode: code }, { new: true });
    
    const io = req.app.get('io');
    if (io) {
      io.to(req.params.id).emit('code_updated', { code, senderId: req.auth.userId });
    }
    
    res.json(group);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addTask = async (req, res) => {
  try {
    const { title, priority } = req.body;
    const group = await Group.findById(req.params.id);
    group.tasks.push({ title, priority });
    await group.save();
    
    const io = req.app.get('io');
    if (io) {
      io.to(req.params.id).emit('roadmap_updated', group.tasks);
    }
    
    res.json(group);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateTaskStatus = async (req, res) => {
  try {
    const { taskId, status } = req.body;
    console.log(`Updating task ${taskId} in group ${req.params.id} to status: ${status}`);
    const group = await Group.findById(req.params.id);
    const task = group.tasks.id(taskId);
    if (task) task.status = status;
    await group.save();
    
    const io = req.app.get('io');
    if (io) {
      io.to(req.params.id).emit('roadmap_updated', group.tasks);
    }
    
    res.json(group);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    const group = await Group.findById(req.params.groupId);
    group.tasks = group.tasks.filter(t => t._id.toString() !== taskId);
    await group.save();
    
    const io = req.app.get('io');
    if (io) {
      io.to(req.params.groupId).emit('roadmap_updated', group.tasks);
    }
    
    res.json(group);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
