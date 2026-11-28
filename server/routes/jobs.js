/**
 * @module JobRoutes
 * @author Developer 2 (Backend & Database Engineer)
 * @description Express router for read-only Green Infrastructure Jobs and technician job applications.
 */
import { Router } from 'express';
import { body } from 'express-validator';
import { listJobs, getJobById, applyToJob } from '../controllers/jobController.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { handleValidationErrors } from '../middleware/validate.js';

const router = Router();

router.get('/', optionalAuth, listJobs);
router.get('/:id', optionalAuth, getJobById);
router.post(
  '/:id/apply',
  protect,
  authorize('technician'),
  [
    body('coverNote').optional().isString().isLength({ max: 1000 }).withMessage('Cover note cannot exceed 1000 characters.'),
    handleValidationErrors,
  ],
  applyToJob
);

export default router;
