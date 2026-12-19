const app = require('./app');
const { connectDatabase } = require('./config/database');

const PORT = process.env.PORT || 5000;

// NoiseCut has no login, so it only accepts connections from this computer.
const HOST = '127.0.0.1';

async function start() {
  await connectDatabase();
  console.log('Connected to MongoDB');

  const server = app.listen(PORT, HOST, (error) => {
    if (!error) {
      console.log(`NoiseCut API: http://${HOST}:${PORT}/api/health`);
    }
  });

  server.on('error', (error) => {
    console.error(`Could not start on port ${PORT} (${error.code}).`);
    process.exit(1);
  });
}

start().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
