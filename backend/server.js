/**
 * ERP Management API entry point.
 * Loads environment variables, connects to MongoDB, mounts routes.
 * Socket.IO powers the real-time group chat.
 */
require('dotenv').config();
if (!process.env.JWT_SECRET) {
  console.warn('Warning: JWT_SECRET is not set. Set it in .env before production.');
}

const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const User = require('./models/User');
const Group = require('./models/Group');
const GroupMessage = require('./models/GroupMessage');

const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const staffRoutes = require('./routes/staffRoutes');
const studentRoutes = require('./routes/studentRoutes');
const assignmentRoutes = require('./routes/assignmentRoutes');
const groupRoutes = require('./routes/groupRoutes');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

const FRONTEND = process.env.FRONTEND_URL || 'http://localhost:5173';

// ── Socket.IO ─────────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: FRONTEND, credentials: true },
});

// Track online users: userId → socketId
const onlineUsers = new Map();

// JWT auth for Socket.IO
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('No token'));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).lean();
    if (!user || !user.isActive) return next(new Error('Unauthorized'));
    socket.user = { id: user._id.toString(), name: user.name, role: user.role, email: user.email };
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  const { id: userId, name } = socket.user;
  onlineUsers.set(userId, socket.id);
  io.emit('online_users', Array.from(onlineUsers.keys()));

  // Join all groups the user belongs to
  socket.on('join_groups', async () => {
    const groups = await Group.find({ members: userId, isActive: true }).lean();
    groups.forEach((g) => socket.join(g._id.toString()));
  });

  // Send a chat message
  socket.on('send_message', async ({ groupId, content, fileUrl, fileName, fileType }) => {
    try {
      const group = await Group.findById(groupId);
      if (!group) return;
      const isMember = group.members.some((m) => m.toString() === userId);
      if (!isMember && socket.user.role !== 'admin') return;

      // Spam guard: max 5 messages per 5 seconds
      const recentCount = await GroupMessage.countDocuments({
        group: groupId,
        sender: userId,
        createdAt: { $gte: new Date(Date.now() - 5000) },
      });
      if (recentCount >= 5) {
        socket.emit('error_msg', 'Slow down — too many messages.');
        return;
      }

      const msg = await GroupMessage.create({
        group: groupId,
        sender: userId,
        content: content || '',
        fileUrl: fileUrl || '',
        fileName: fileName || '',
        fileType: fileType || '',
      });
      const populated = await GroupMessage.findById(msg._id)
        .populate('sender', 'name email role')
        .lean();

      io.to(groupId).emit('new_message', populated);
    } catch (err) {
      console.error('send_message error:', err.message);
    }
  });

  // Typing indicator
  socket.on('typing', ({ groupId }) => {
    socket.to(groupId).emit('user_typing', { userId, name });
  });
  socket.on('stop_typing', ({ groupId }) => {
    socket.to(groupId).emit('user_stop_typing', { userId });
  });

  socket.on('disconnect', () => {
    onlineUsers.delete(userId);
    io.emit('online_users', Array.from(onlineUsers.keys()));
  });
});

// Expose io to controllers via app
app.set('io', io);

// ── Express middleware ────────────────────────────────────────────────────────
app.use(cors({ origin: FRONTEND, credentials: true }));
app.use(express.json());

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ────────────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'erp-backend' }));
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/groups', groupRoutes);

app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────────────────────
connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server + Socket.IO listening on http://localhost:${PORT}`);
  });
});
