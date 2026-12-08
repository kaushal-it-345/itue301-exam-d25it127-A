const ALLOWED_SERVICE_TYPES = ['standard', 'express'];

/**
 * Validates POST /api/v1/parcels request body before any database call.
 * Checks destinationCity (non-empty), weightKg (number), and serviceType (allowed).
 */
function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body;
  const errors = [];

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    errors.push('destinationCity must be a non-empty string');
  }

  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) {
    errors.push('weightKg must be a valid number');
  }

  const chosenService = serviceType === undefined ? 'standard' : serviceType;
  if (!ALLOWED_SERVICE_TYPES.includes(chosenService)) {
    errors.push("serviceType must be either 'standard' or 'express'");
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.join('; '),
      errors,
    });
  }

  next();
}

module.exports = validateParcel;
