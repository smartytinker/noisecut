const express = require('express');
const alertController = require('../controllers/alertController');
const validateObjectId = require('../middleware/validateObjectId');
const validateQuery = require('../middleware/validateQuery');
const { VERDICTS } = require('../models/Alert');

// Every address here starts with /api/alerts (see app.js).
const router = express.Router();

const checkFilters = validateQuery({
  search: 'text',
  rule: 'id',
  verdict: VERDICTS,
  from: 'date',
  to: 'date',
});

router.get('/', checkFilters, alertController.list);
router.post('/', alertController.create);

router.get('/:id', validateObjectId, alertController.getOne);
router.put('/:id', validateObjectId, alertController.update);
router.delete('/:id', validateObjectId, alertController.remove);

module.exports = router;
