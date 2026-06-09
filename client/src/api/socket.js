import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  withCredentials: true,
});

export const connectSocket = () => {
  if (!socket.connected) socket.connect();
};

export const disconnectSocket = () => {
  if (socket.connected) socket.disconnect();
};

export const joinGroup = (groupId) => {
  socket.emit('join-group', groupId);
};

export const leaveGroup = (groupId) => {
  socket.emit('leave-group', groupId);
};

export const emitTyping = (groupId, userName, isTyping) => {
  socket.emit('typing', { groupId, userName, isTyping });
};
