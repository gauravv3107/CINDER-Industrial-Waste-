/**
 * @module ErrorHandlerMiddleware
 * @author Developer 3 (AI, Security & DevOps Engineer)
 * @description Centralized Express 404 and error-handling middleware returning consistent JSON status codes.
 */

export function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    return res.status(404).json({ message: 'Resource not found.' });
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(400).json({
      message: `Duplicate value for ${field}.`,
      errors: [{ field, message: `${field} is already in use.` }],
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({
      message: errors[0]?.message || 'Validation error',
      errors,
    });
  }

  const status = err.statusCode || err.status || 500;
  const message = status >= 500 ? 'Internal server error' : err.message;
  if (status >= 500) {
    console.error('[Server Error]', err);
  }
  return res.status(status).json({ message });
}
