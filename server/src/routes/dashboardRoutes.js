const express = require('express');
const dashboardController = require('../controllers/dashboardController');

// Every address here starts with /api/dashboard (see app.js).
const router = express.Router();

router.get('/', dashboardController.show);

module.exports = router;
