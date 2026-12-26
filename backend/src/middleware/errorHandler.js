function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) {
  console.error('[Error]', err.stack || err.message);
  if (res.headersSent) {
    return next(err);
  }
  const status = err.statusCode || err.status || 500;
  return res.status(status).json({
    error: status >= 500 ? 'Internal server error. Please try again.' : err.message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
