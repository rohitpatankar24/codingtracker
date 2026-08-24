require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');

const connectDB = require('./src/config/db');
const createApp = require('./src/app');
const initChatSocket = require('./src/sockets/chat.socket');
const { startScheduledSync } = require('./src/services/scheduledSync');
const { startChallengeScheduler } = require('./src/services/challengeScheduler');

async function start() {
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL,
      credentials: true,
    },
  });

  initChatSocket(io);
  app.set('io', io);

  const port = process.env.PORT || 5000;
  server.listen(port, () => {
    console.log(`API + Socket.io listening on http://localhost:${port}`);
  });

  startScheduledSync();
  startChallengeScheduler(io);
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
