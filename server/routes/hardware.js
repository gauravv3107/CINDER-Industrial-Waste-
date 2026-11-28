/**
 * @module HardwareRoutes
 * @author Developer 2 (Backend & Database Engineer)
 * @description Express router for Hardware Marketplace CRUD, bids listing, bid placement, and bid withdrawal.
 */
import { Router } from 'express';
import { body } from 'express-validator';
import {
  listHardware,
  getHardwareById,
  createHardware,
  updateHardware,
  deleteHardware,
  getBidsForHardware,
  placeHardwareBid,
  withdrawHardwareBid,
} from '../controllers/hardwareController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { handleValidationErrors } from '../middleware/validate.js';

const router = Router();

const createHardwareRules = [
  body('title').trim().isLength({ min: 3, max: 160 }).withMessage('Equipment title must be 3–160 characters.'),
  body('category')
    .isIn(['Enterprise GPUs', 'AI servers', 'Liquid cooling rigs', 'Server chassis', 'Power units'])
    .withMessage('Select a valid hardware category.'),
  body('startingBid').isFloat({ min: 50 }).withMessage('Starting bid must be at least $50.'),
  body('unitsAvailable').isInt({ min: 1, max: 1000 }).withMessage('Units available must be between 1 and 1000.'),
  body('belowNewPct').optional().isFloat({ min: 1, max: 95 }).withMessage('Discount must be between 1% and 95%.'),
  body('location').trim().notEmpty().withMessage('Warehouse location is required.'),
  handleValidationErrors,
];

const bidRules = [
  body('bidAmount').isFloat({ min: 50 }).withMessage('Bid amount must be a valid number of at least $50.'),
  body('quantity').optional().isInt({ min: 1 }).withMessage('Quantity must be at least 1.'),
  handleValidationErrors,
];

router.get('/', listHardware);
router.get('/:id', getHardwareById);
router.post('/', protect, authorize('operator'), createHardwareRules, createHardware);
router.put('/:id', protect, authorize('operator'), updateHardware);
router.delete('/:id', protect, authorize('operator'), deleteHardware);

router.get('/:id/bids', getBidsForHardware);
router.post('/:id/bids', protect, authorize('buyer', 'operator'), bidRules, placeHardwareBid);
router.delete('/:id/bids/:bidId', protect, withdrawHardwareBid);

export default router;
