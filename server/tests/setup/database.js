const os = require('os');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Jest runs this for every test file (see "jest" in package.json).
// The tests use a temporary database that exists only in memory. They never
// load server/.env, so they cannot reach your Atlas database. Removing the
// address here as well protects you if it is set somewhere else.
delete process.env.MONGODB_URI;

// The first run may need to download MongoDB, which can take a few minutes.
const START_TIMEOUT = 5 * 60 * 1000;

let memoryServer;

beforeAll(async () => {
  memoryServer = await MongoMemoryServer.create();
  await mongoose.connect(memoryServer.getUri(), {
    // The MongoDB driver normally loads "os" with import(), which Jest does not
    // support by default. Without this, the database refuses the connection.
    runtimeAdapters: { os },
    // The database is on this computer, so a working connection is quick.
    serverSelectionTimeoutMS: 5000,
  });

  // Wait for indexes, so none are still being built when the tests end.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}, START_TIMEOUT);

// Every test starts with an empty database.
afterEach(async () => {
  // If the connection failed there is nothing to clear, and waiting for it
  // would make every test time out.
  if (mongoose.connection.readyState !== mongoose.ConnectionStates.connected) {
    return;
  }

  await Promise.all(
    Object.values(mongoose.models).map((model) => model.deleteMany({}))
  );
});

afterAll(async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
  }
});
