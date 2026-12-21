const AppError = require('../utils/AppError');

const LOCAL_HOSTS = ['127.0.0.1', 'localhost'];

// Accepts only requests addressed to this computer by name.
//
// NoiseCut has no login. Without this check, a malicious website could point
// its own name at 127.0.0.1, and your browser would then let it read and change
// your data. Those requests still carry the website's name, so we refuse them.
function localOnly(req, res, next) {
  if (!LOCAL_HOSTS.includes(req.hostname)) {
    return next(new AppError(403, 'NoiseCut only accepts requests from this computer'));
  }

  next();
}

module.exports = localOnly;
