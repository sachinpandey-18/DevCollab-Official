const Project = require('../models/Project');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Message = require('../models/Message');
const Group = require('../models/Group');

exports.getAllProjects = async (req, res) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getOthersProjects = async (req, res) => {
  try {
    const ownerId = req.auth.userId;
    const projects = await Project.find({ ownerId: { $ne: ownerId }, status: { $ne: 'CLOSED' } }).sort({ createdAt: -1 });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getMyProjects = async (req, res) => {
  try {
    const ownerId = req.auth.userId;
    const projects = await Project.find({ ownerId }).sort({ createdAt: -1 });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createProject = async (req, res) => {
  try {
    const ownerId = req.auth.userId;
    const { title, description, techStack, githubUrl, category, difficulty, slots } = req.body;

    const skillsArray = techStack ? techStack.split(',').map(s => s.trim()).filter(Boolean) : [];

    const newProject = new Project({
      title,
      description,
      ownerId,
      requiredSkills: skillsArray,
      githubUrl,
      category,
      difficulty,
      slots,
      collaborators: [ownerId]
    });

    await newProject.save();

    // Auto-add tech stack skills to the user's profile
    if (skillsArray.length > 0) {
      await User.findOneAndUpdate(
        { clerkId: ownerId },
        { $addToSet: { skills: { $each: skillsArray } } }
      );
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('new_project', newProject);
    }

    res.status(201).json(newProject);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getProjectMembers = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const members = await User.find({ 
      clerkId: { $in: [...new Set([project.ownerId, ...project.collaborators])] } 
    });
    
    // Sort to put owner first
    const sortedMembers = members.sort((a, b) => 
      a.clerkId === project.ownerId ? -1 : b.clerkId === project.ownerId ? 1 : 0
    );

    res.json(sortedMembers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.requestCollab = async (req, res) => {
  try {
    const senderId = req.auth.userId;
    const projectId = req.params.id;
    
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    if (project.status === 'CLOSED') return res.status(400).json({ error: 'This project is already closed for collaborations' });

    // Create a notification for the project owner
    await Notification.create({
      userId: project.ownerId,
      senderId: senderId,
      type: 'request',
      text: 'sent a collab request for',
      highlight: project.title,
      relatedId: project._id
    });

    // Create a direct message to the owner
    const newMsg = await Message.create({
      senderId,
      receiverId: project.ownerId,
      content: `Hi! I saw your project ${project.title} and I'd love to collaborate. Here's my profile!`
    });

    res.json({ success: true, message: newMsg });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.acceptCollab = async (req, res) => {
  try {
    const ownerId = req.auth.userId;
    const projectId = req.params.id;
    const { requesterId, notificationId, adminName } = req.body;

    const project = await Project.findById(projectId);
    if (!project || project.ownerId !== ownerId) {
      return res.status(403).json({ error: 'Unauthorized or project not found' });
    }

    // Add collaborator if not already in project
    if (!project.collaborators.includes(requesterId)) {
      project.collaborators.push(requesterId);
      
      // Reduce slots by 1
      if (project.slots > 0) {
        project.slots = project.slots - 1;
      }
      // If no slots left, close the project
      if (project.slots <= 0) {
        project.status = 'CLOSED';
      }
      
      await project.save();

      // Broadcast the updated project so all clients refresh slot count
      const io = req.app.get('io');
      if (io) {
        io.emit('project_updated', project);
      }
    }

    // Ensure a single group per project
    let group = await Group.findOne({ projectId });
    const isNewGroup = !group;
    
    if (!group) {
      // First acceptance: Create the group with custom name and description
      group = await Group.create({
        name: req.body.groupName || `${project.title} Team`,
        description: req.body.groupDescription || `Official collaboration group for ${project.title}`,
        projectId: project._id,
        adminId: ownerId,
        teamLeaderId: ownerId, // Default to owner as leader
        adminName: project.ownerId === ownerId ? 'Owner' : 'Admin', 
        members: project.collaborators // Contains owner and first requester
      });
    } else {
      // Subsequent acceptances: Add new member to existing group
      if (!group.members.includes(requesterId)) {
        group.members.push(requesterId);
        await group.save();
      }
    }

    // Update notification
    if (notificationId) {
      await Notification.findByIdAndUpdate(notificationId, { read: true });
    }

    // Notify requester
    await Notification.create({
      userId: requesterId,
      senderId: ownerId,
      type: 'accept',
      text: 'accepted your request for',
      highlight: project.title,
      relatedId: group._id // Link to group chat
    });

    if (isNewGroup) {
      // Notify owner as well about group creation
      await Notification.create({
        userId: ownerId,
        senderId: ownerId, // System notification
        type: 'accept',
        text: `Group created with leader: ${adminName || 'Admin'} for`,
        highlight: project.title,
        relatedId: group._id
      });
    }

    res.json({ success: true, group });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.auth.userId;
    const { title, description, techStack, githubUrl, category, difficulty, slots, status } = req.body;

    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    if (project.ownerId !== userId) return res.status(403).json({ error: 'Unauthorized' });

    const updateFields = { title, description, githubUrl, category, difficulty, slots, status };
    if (techStack) {
      updateFields.requiredSkills = techStack.split(',').map(s => s.trim()).filter(Boolean);
    }

    const updatedProject = await Project.findByIdAndUpdate(id, { $set: updateFields }, { new: true });
    
    // Broadcast update
    const io = req.app.get('io');
    if (io) {
      io.emit('project_updated', updatedProject);
    }

    res.json(updatedProject);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateGroupLeader = async (req, res) => {
  try {
    const currentUserId = req.auth.userId;
    const { groupId } = req.params;
    const { newLeaderId, newLeaderName } = req.body;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    // Only the admin (owner) can change the leader
    if (group.adminId !== currentUserId) {
      return res.status(403).json({ error: 'Only the admin can change the team leader' });
    }

    group.teamLeaderId = newLeaderId;
    if (newLeaderName) group.adminName = newLeaderName;
    await group.save();

    res.json({ success: true, group });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.auth.userId;

    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    if (project.ownerId !== userId) return res.status(403).json({ error: 'Unauthorized' });

    await Project.findByIdAndDelete(id);

    // Also delete associated group if it exists
    const group = await Group.findOne({ projectId: id });
    if (group) {
      await Group.findByIdAndDelete(group._id);
      // Clean up messages for this group
      await Message.deleteMany({ groupId: group._id });
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('project_deleted', { projectId: id });
    }

    res.json({ success: true, message: 'Project and associated team data deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

