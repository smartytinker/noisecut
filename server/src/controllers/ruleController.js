const ruleService = require('../services/ruleService');

// Controllers read the request, call a service and send the response.
// If a service throws an error, Express 5 passes it to errorHandler for us.

async function list(req, res) {
  res.json(await ruleService.listRules(res.locals.filters));
}

async function getOne(req, res) {
  res.json(await ruleService.getRule(req.params.id));
}

async function create(req, res) {
  res.status(201).json(await ruleService.createRule(req.body));
}

async function update(req, res) {
  res.json(await ruleService.updateRule(req.params.id, req.body));
}

async function remove(req, res) {
  await ruleService.deleteRule(req.params.id);
  res.status(204).end();
}

// Responds with the whole rule, including its updated tuning log.
async function addTuning(req, res) {
  res.status(201).json(await ruleService.addTuning(req.params.id, req.body));
}

module.exports = { list, getOne, create, update, remove, addTuning };
