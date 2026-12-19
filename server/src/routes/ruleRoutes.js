const express = require('express');
const ruleController = require('../controllers/ruleController');
const validateObjectId = require('../middleware/validateObjectId');
const validateQuery = require('../middleware/validateQuery');
const { SEVERITIES } = require('../models/Rule');

// Every address here starts with /api/rules (see app.js).
const router = express.Router();

const checkFilters = validateQuery({
  search: 'text',
  severity: SEVERITIES,
  source: 'text',
});

router.get('/', checkFilters, ruleController.list);
router.post('/', ruleController.create);

router.get('/:id', validateObjectId, ruleController.getOne);
router.put('/:id', validateObjectId, ruleController.update);
router.delete('/:id', validateObjectId, ruleController.remove);

router.post('/:id/tunings', validateObjectId, ruleController.addTuning);

module.exports = router;
