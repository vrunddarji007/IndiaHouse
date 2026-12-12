const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { getCorsOrigins } = require('../utils/corsOrigins');

const onlineUsers = new Map(); // userId -> socket.id
const userRooms = new Map(); // socket.id -> Set of rooms (for stopTyping on disconnect)

const chatSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: getCorsOrigins(),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // FIX: JWT authentication middleware for Socket.io connections
  io.use((socket, next) => {
    const token = socket.handshake.query.token || socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userName = decoded.name;
      next();
    } catch (err) {
      return next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    // FIX: Use the verified userId from JWT instead of trusting query param
    const userId = socket.userId;

    if (userId) {
      onlineUsers.set(userId, socket.id);
      userRooms.set(socket.id, new Set());
      console.log(`User ${userId} is LIVE [Socket: ${socket.id}]`);

      // Notify others (especially host)
      io.emit('onlineStatusUpdate', { userId, status: 'online' });
    }

    // Join room based on sorted user pair: <userId1>_<userId2>
    socket.on('joinRoom', (room) => {
      if (typeof room !== 'string') return;
      const participants = room.split('_');
      if (participants.length !== 2 || !participants.includes(String(userId))) {
        return; // Reject unauthorized room join
      }
      socket.join(room);
      // FIX: Track rooms for stopTyping cleanup on disconnect
      const rooms = userRooms.get(socket.id);
      if (rooms) rooms.add(room);
    });

    // Send message to a specific room (only if joined and authorized)
    socket.on('sendMessage', (data) => {
      if (!data || typeof data.room !== 'string' || !socket.rooms.has(data.room)) return;
      if (!data.message || typeof data.message !== 'object') return;
      io.to(data.room).emit('receiveMessage', data.message);
    });

    // Typing indicator
    socket.on('typing', (data) => {
      if (!data || typeof data.room !== 'string' || !socket.rooms.has(data.room)) return;
      socket.to(data.room).emit('typing', data.user || { userId, name: socket.userName });
    });

    // Reaction
    socket.on('sendReaction', (data) => {
      if (!data || typeof data.room !== 'string' || !socket.rooms.has(data.room)) return;
      if (!data.messageId || !Array.isArray(data.reactions)) return;
      io.to(data.room).emit('receiveReaction', { messageId: data.messageId, reactions: data.reactions });
    });

    socket.on('disconnect', () => {
      if (userId) {
        onlineUsers.delete(userId);
        io.emit('onlineStatusUpdate', { userId, status: 'offline' });

        // FIX: Emit stopTyping to all rooms user was in, preventing orphaned indicators
        const rooms = userRooms.get(socket.id);
        if (rooms) {
          rooms.forEach((room) => {
            socket.to(room).emit('stopTyping', { userId, name: socket.userName });
          });
          userRooms.delete(socket.id);
        }
      }
    });
  });

  return io;
};

const isUserOnline = (userId) => onlineUsers.has(userId.toString());

module.exports = { chatSocket, isUserOnline };
