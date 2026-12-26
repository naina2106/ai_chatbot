import { io } from 'socket.io-client';

const SOCKET_URL = (process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000').replace(/\/$/, '');

let socketInstance = null;
let currentToken = null;

export function getSocket(token) {
  if (!token) {
    disconnectSocket();
    return null;
  }

  if (socketInstance && currentToken === token) {
    return socketInstance;
  }

  disconnectSocket();
  currentToken = token;
  socketInstance = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 8,
    reconnectionDelay: 1000,
  });

  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    currentToken = null;
  }
}
