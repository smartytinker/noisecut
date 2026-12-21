const dashboardService = require('../services/dashboardService');

async function show(req, res) {
  res.json(await dashboardService.getDashboard());
}

module.exports = { show };
