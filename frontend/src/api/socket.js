import { io } from 'socket.io-client';

let socket = null;

// io() with no URL connects to the page's own origin — correct locally,
// where Vite's dev-server proxy forwards /socket.io to localhost:5000, but
// wrong in production, where the frontend and backend are on different
// domains entirely and there's no proxy to lean on.
const SOCKET_URL = import.meta.env.VITE_API_URL || undefined;

export function getSocket() {
  if (socket) return socket;

  const token = localStorage.getItem('token');
  socket = io(SOCKET_URL, {
    autoConnect: false,
    auth: { token },
  });

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

