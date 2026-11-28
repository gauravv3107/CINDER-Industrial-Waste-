/**
 * @module AuthRoutes
 * @author Developer 2 (Backend & Database Engineer)
 * @description Express router for registration, login, and authenticated session verification.
 */
import { Router } from 'express';
import { body } from 'express-validator';
import { register, login, getMe, demoLogin } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';

const router = Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email address is required.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('role')
      .optional()
      .isIn(['operator', 'buyer', 'technician'])
      .withMessage('Role must be operator, buyer, or technician.'),
    handleValidationErrors,
  ],
  register
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email address is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
    handleValidationErrors,
  ],
  login
);

router.post(
  '/demo',
  [
    body('role')
      .isIn(['operator', 'buyer', 'technician'])
      .withMessage('Role must be operator, buyer, or technician.'),
    handleValidationErrors,
  ],
  demoLogin
);

router.get('/me', protect, getMe);

export default router;
