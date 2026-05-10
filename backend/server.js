require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.set('io', io);

const path = require('path');
const fs = require('fs');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Routes
const userRoutes = require('./routes/userRoutes');
const messageRoutes = require('./routes/messageRoutes');
const projectRoutes = require('./routes/projectRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const groupRoutes = require('./routes/groupRoutes');
const aiRoutes = require('./routes/aiRoutes');
const githubRoutes = require('./routes/githubRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/github', githubRoutes);
app.use('/api/upload', uploadRoutes);

// Serve uploaded files
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use((req, res) => {
  console.log(`404: ${req.method} ${req.url}`);
  res.status(404).json({ error: 'Route not found' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(401).send('Unauthenticated!');
});

// Socket.io connection logic
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  socket.on('join_user_room', (userId) => {
    socket.join(userId);
    console.log(`User ${userId} joined their personal room`);
  });

  socket.on('join_group_room', (groupId) => {
    socket.join(groupId);
    console.log(`User joined group room ${groupId}`);
  });

  socket.on('send_message', (data) => {
    // Expected data: { senderId, receiverId, groupId, content, messageObj }
    if (data.groupId) {
      // Emit to the entire group room except sender
      socket.to(data.groupId).emit('receive_message', data.messageObj);
    } else if (data.receiverId) {
      // Direct message
      io.to(data.receiverId).emit('receive_message', data.messageObj);
    }
  });

  socket.on('video_call_offer', (data) => {
    // data: { receiverId (clerkId), callerId (socket.id), senderId (clerkId), offer, type }
    socket.to(data.receiverId).emit('video_call_offer', { ...data, callerId: data.callerId || socket.id });
  });

  socket.on('video_call_answer', (data) => {
    // data: { callerId (socket.id), answer }
    socket.to(data.callerId).emit('video_call_answer', data);
  });

  socket.on('ice_candidate', (data) => {
    // data: { targetId (socket.id OR clerkId), candidate }
    socket.to(data.targetId).emit('ice_candidate', data);
  });

  // Screen share renegotiation - caller sends new offer after track replace
  socket.on('screen_share_offer', (data) => {
    // data: { targetId, offer }
    socket.to(data.targetId).emit('screen_share_offer', data);
  });

  socket.on('screen_share_answer', (data) => {
    // data: { targetId, answer }
    socket.to(data.targetId).emit('screen_share_answer', data);
  });

  // Call ended by one party — notify the other
  socket.on('call_ended', (data) => {
    // data: { targetId (clerkId or socket.id) }
    socket.to(data.targetId).emit('call_ended');
  });

  // Meeting closed by admin — kick all participants
  socket.on('meeting_closed', (data) => {
    // data: { meetingId, groupId }
    if (data.groupId) {
      socket.to(data.groupId).emit('meeting_closed', { meetingId: data.meetingId });
    }
  });

  socket.on('request_join_meeting', (data) => {
    io.to(data.hostId).emit('join_meeting_request', data);
  });

  socket.on('meeting_admission_response', (data) => {
    io.to(data.guestId).emit('meeting_admission_response', data);
  });

  socket.on('code_change', (data) => {
    // Broadcast code change to all others in the group room
    socket.to(data.groupId).emit('code_updated', { code: data.code, senderId: data.senderId });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

