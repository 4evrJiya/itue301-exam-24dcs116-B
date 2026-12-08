// Global error handler (registered last). Maps Mongoose/Mongo errors to JSON and never sends a stack trace.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors;

  if (err.name === 'ValidationError') {
    // Mongoose schema validation failed (required, min, max, enum, match ...)
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => e.message);
    message = 'Validation failed';
  } else if (err.code === 11000) {
    // Unique index violated, e.g. duplicate email
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value: ${field} already exists`;
  } else if (err.name === 'CastError') {
    // Invalid ObjectId or wrong type in a query
    statusCode = 400;
    message = `Invalid ${err.path}: ${JSON.stringify(err.value)}`;
  } else if (err.type === 'entity.parse.failed') {
    // Malformed JSON body
    statusCode = 400;
    message = 'Malformed JSON in request body';
  }

  if (statusCode === 500) {
    console.error('[ERROR]', err.message);
    message = 'Internal server error';
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  res.status(statusCode).json(body);
}

module.exports = errorHandler;
