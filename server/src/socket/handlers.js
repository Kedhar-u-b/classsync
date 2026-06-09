export const initSocketHandlers = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Join a group room
    socket.on('join-group', (groupId) => {
      socket.join(groupId);
      console.log(`  → ${socket.id} joined group ${groupId}`);
    });

    // Leave a group room
    socket.on('leave-group', (groupId) => {
      socket.leave(groupId);
      console.log(`  → ${socket.id} left group ${groupId}`);
    });

    // Typing indicator
    socket.on('typing', ({ groupId, userName, isTyping }) => {
      socket.to(groupId).emit('user-typing', { userName, isTyping });
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};
