const { SERVICE_TYPES } = require('../models/Parcel');

// Validates the booking body BEFORE any database call; returns 400 with a list of problems.
function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body || {};
  const errors = [];

  if (typeof destinationCity !== 'string' || destinationCity.trim() === '') {
    errors.push('destinationCity is required and must be a non-empty string');
  }

  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) {
    errors.push('weightKg must be a number');
  }

  // serviceType is optional (schema default is "standard"), but if sent it must be allowed
  if (serviceType !== undefined && !SERVICE_TYPES.includes(serviceType)) {
    errors.push(`serviceType must be one of: ${SERVICE_TYPES.join(', ')}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: 'Invalid parcel data', errors });
  }

  next();
}

module.exports = validateParcel;
