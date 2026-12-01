function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, _next) {
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      message: 'A record with this email or unique value already exists.',
    });
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({
      message: 'Referenced record does not exist.',
    });
  }

  const statusCode = err.statusCode || 500;
  const payload = {
    message: statusCode >= 500 ? 'Internal server error' : err.message,
  };

  if (err.errors) {
    payload.errors = err.errors;
  }

  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json(payload);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
