const User = require('../models/User');
const Project = require('../models/Project');

exports.syncUser = async (req, res) => {
  try {
    const id = req.auth.userId; // clerk userId
    const { email_addresses, first_name, last_name, image_url } = req.body;

    let user = await User.findOne({ clerkId: id });
    if (!user) {
      user = new User({
        clerkId: id,
        email: email_addresses?.[0]?.email_address || 'unknown@example.com',
        name: `${first_name || ''} ${last_name || ''}`.trim(),
        avatarUrl: image_url
      });
      await user.save();
    } else {
      user.avatarUrl = image_url;
      await user.save();
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findOne({ clerkId: req.auth.userId });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateMe = async (req, res) => {
  try {
    const { skills, replaceSkills, ...otherFields } = req.body;

    const updateOp = { $set: {} };

    // Set all scalar fields (name, bio, location, experience, githubUsername, etc.)
    if (Object.keys(otherFields).length > 0) {
      Object.assign(updateOp.$set, otherFields);
    }

    if (skills !== undefined) {
      const arr = Array.isArray(skills)
        ? skills
        : skills.split(',').map(s => s.trim()).filter(Boolean);

      if (replaceSkills) {
        // Full replacement (from Edit Profile modal)
        updateOp.$set.skills = arr;
      } else {
        // Merge: add new skills without duplicating existing ones
        updateOp.$addToSet = { skills: { $each: arr } };
      }
    }

    // Remove $set if empty
    if (Object.keys(updateOp.$set).length === 0) delete updateOp.$set;
    if (Object.keys(updateOp).length === 0) {
      return res.json(await User.findOne({ clerkId: req.auth.userId }));
    }

    const user = await User.findOneAndUpdate(
      { clerkId: req.auth.userId },
      updateOp,
      { new: true }
    );
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.removeSkill = async (req, res) => {
  try {
    const { skill } = req.body;
    const user = await User.findOneAndUpdate(
      { clerkId: req.auth.userId },
      { $pull: { skills: skill } },
      { new: true }
    );
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ clerkId: { $ne: req.auth.userId } });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getPublicPortfolio = async (req, res) => {
  try {
    const { clerkId } = req.params;
    const user = await User.findOne({ clerkId });
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    const projects = await Project.find({ ownerId: clerkId, status: { $ne: 'CLOSED' } }).sort({ createdAt: -1 });
    
    // Find associated groups for these projects
    const groupIds = await Group.find({ projectId: { $in: projects.map(p => p._id) } });
    
    // Find existing requests from current user
    const existingRequests = await Notification.find({
      senderId: req.auth?.userId,
      type: 'request',
      relatedId: { $in: projects.map(p => p._id) }
    });
    
    const projectsWithGroups = projects.map(p => {
      const group = groupIds.find(g => g.projectId.toString() === p._id.toString());
      const hasRequested = existingRequests.some(r => r.relatedId.toString() === p._id.toString());
      return {
        ...p.toObject(),
        groupId: group ? group._id : null,
        isMember: group ? group.members.includes(req.auth?.userId) : false,
        hasRequested
      };
    });
    
    res.json({ user, projects: projectsWithGroups });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
