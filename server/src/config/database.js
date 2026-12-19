const mongoose = require('mongoose');

// Connects to the database named in MONGODB_URI (set in server/.env).
// The messages here never include the connection string, because it contains
// your password.
async function connectDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI is not set. Add it to server/.env.');
  }

  if (uri.includes('<')) {
    throw new Error(
      'MONGODB_URI still contains a <placeholder>. Put your own Atlas values in server/.env.'
    );
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  } catch (error) {
    // Only the error type is shown: the original message can contain
    // details of the address.
    throw new Error(
      `Could not connect to MongoDB (${error.name}). ` +
        'Check the username, password and address in server/.env, and that ' +
        'your IP address is allowed under Network Access in Atlas.'
    );
  }
}

module.exports = { connectDatabase };
