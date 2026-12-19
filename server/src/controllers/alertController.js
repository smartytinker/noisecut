const alertService = require('../services/alertService');

async function list(req, res) {
  res.json(await alertService.listAlerts(res.locals.filters));
}

async function getOne(req, res) {
  res.json(await alertService.getAlert(req.params.id));
}

async function create(req, res) {
  res.status(201).json(await alertService.createAlert(req.body));
}

async function update(req, res) {
  res.json(await alertService.updateAlert(req.params.id, req.body));
}

async function remove(req, res) {
  await alertService.deleteAlert(req.params.id);
  res.status(204).end();
}

module.exports = { list, getOne, create, update, remove };
