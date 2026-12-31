/**
 * @module JobRoutes
 * @author Developer 2 (Backend & Database Engineer)
 * @description Express router for read-only Green Infrastructure Jobs and technician job applications.
 */
import { Router } from 'express';
import { body } from 'express-validator';
import {
  listJobs,
  getJobById,
  applyToJob,
  createJob,
  listApplications,
  reviewApplication,
} from '../controllers/jobController.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { handleValidationErrors } from '../middleware/validate.js';

const router = Router();

const createJobRules = [
  body('title').trim().isLength({ min: 3, max: 140 }).withMessage('Job title must be 3–140 characters.'),
  body('city').trim().notEmpty().withMessage('City / location is required.'),
  body('category')
    .isIn(['HVAC', 'Thermal piping', 'Commissioning', 'Electrical', 'Controls'])
    .withMessage('Select a valid job category.'),
  body('rateMin').isFloat({ min: 20, max: 500 }).withMessage('Minimum hourly rate must be $20–$500.'),
  body('rateMax').isFloat({ min: 20, max: 500 }).withMessage('Maximum hourly rate must be $20–$500.'),
  body('description').trim().isLength({ min: 10, max: 2000 }).withMessage('Description must be 10–2000 characters.'),
  handleValidationErrors,
];

router.get('/', optionalAuth, listJobs);
router.post('/', protect, authorize('operator'), createJobRules, createJob);
router.get('/applications', protect, authorize('operator'), listApplications);
router.patch(
  '/applications/:appId',
  protect,
  authorize('operator'),
  [
    body('status')
      .isIn(['accepted', 'rejected', 'shortlisted', 'reviewing'])
      .withMessage('Invalid application status.'),
    handleValidationErrors,
  ],
  reviewApplication
);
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
