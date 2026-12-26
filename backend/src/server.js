const http = require('http');
const { Server } = require('socket.io');
const env = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/db');
const store = require('./services/store');
const createApp = require('./app');
const registerChatSocket = require('./socket/chatSocket');

async function startServer() {
  await connectDatabase();
  await store.ensureDemoAccountsInMongo();

  const app = createApp();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: env.allowedOrigins.includes('*') ? true : env.allowedOrigins,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  registerChatSocket(io);

  server.listen(env.port, () => {
    console.log(
      `[Server] AI Chatbot backend running on http://localhost:${env.port} (AI: ${env.resolveActiveProvider()})`
    );
  });

  const shutdown = async (signal) => {
    console.log(`\n[Server] Received ${signal}, shutting down gracefully...`);
    io.close();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
