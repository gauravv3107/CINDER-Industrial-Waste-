/**
 * @module ValidationMiddleware
 * @author Developer 3 (AI, Security & DevOps Engineer)
 * @description Request validation runner (returning 400 with field errors) and recursive input sanitizer.
 */
import { validationResult } from 'express-validator';

/**
 * Strips MongoDB operator keys ($ / .) and trims string values recursively
 */
function sanitizeValue(val) {
  if (typeof val === 'string') {
    return val.replace(/\0/g, '').trim();
  }
  if (Array.isArray(val)) {
    return val.map(sanitizeValue);
  }
  if (val && typeof val === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(val)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      clean[k] = sanitizeValue(v);
    }
    return clean;
  }
  return val;
}

export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  return next();
}

export function handleValidationErrors(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path || err.param || 'body',
    message: err.msg,
  }));

  return res.status(400).json({
    message: errors[0]?.message || 'Validation failed',
    errors,
  });
}
