/**
 * @module AIRoutes
 * @author Developer 3 (AI, Security & DevOps Engineer)
 * @description Express router for Gemini-powered thermodynamic rationale, job compatibility, and CINDER Copilot.
 */
import { Router } from 'express';
import { body } from 'express-validator';
import { getMatchRationale, getJobCompatibility, postCopilot, getAiStatus } from '../controllers/aiController.js';
import { optionalAuth } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';

const router = Router();

router.post(
  '/rationale',
  [
    body('supplyTempC').optional().isFloat({ min: 20, max: 120 }).withMessage('Supply temperature must be 20–120°C.'),
    body('flowLps').optional().isFloat({ min: 1, max: 500 }).withMessage('Flow rate must be 1–500 L/s.'),
    handleValidationErrors,
  ],
  getMatchRationale
);

router.post(
  '/job-compat',
  optionalAuth,
  [
    body('fileName').optional().isString().isLength({ max: 160 }),
    body('resumeText').optional().isString().isLength({ max: 15000 }).withMessage('Resume text is too long.'),
    handleValidationErrors,
  ],
  getJobCompatibility
);

router.post(
  '/copilot',
  [
    body('message').trim().isLength({ min: 1, max: 1000 }).withMessage('Message is required (max 1000 chars).'),
    body('history').optional().isArray({ max: 20 }).withMessage('History must be an array.'),
    handleValidationErrors,
  ],
  postCopilot
);

// Diagnostic: returns AI config status (no credentials exposed)
router.get('/status', getAiStatus);

export default router;
