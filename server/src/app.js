const express = require('express');
const mongoose = require('mongoose');
const ruleRoutes = require('./routes/ruleRoutes');
const alertRoutes = require('./routes/alertRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const localOnly = require('./middleware/localOnly');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

// This file only builds the app. It never connects to a database, so tests
// can use it with a temporary one. server.js makes the real connection.
const app = express();

app.use(localOnly);
app.use(express.json());

app.get('/api/health', (req, res) => {
  const connected =
    mongoose.connection.readyState === mongoose.ConnectionStates.connected;

  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'unavailable',
    database: connected ? 'connected' : 'disconnected',
  });
});

app.use('/api/rules', ruleRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/dashboard', dashboardRoutes);

// These two must stay last: they handle whatever the routes above did not.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
