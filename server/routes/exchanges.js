/**
 * @module ExchangeRoutes
 * @author Developer 2 (Backend & Database Engineer)
 * @description Express router for Thermal Exchange CRUD, $geoNear queries, and buyer introduction requests.
 */
import { Router } from 'express';
import { body } from 'express-validator';
import {
  listExchanges,
  getExchange,
  createExchange,
  updateExchange,
  deleteExchange,
  requestExchangeIntro,
  listConnectionRequests,
  reviewConnectionRequest,
} from '../controllers/exchangeController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import { handleValidationErrors } from '../middleware/validate.js';

const router = Router();

const exchangeCreateRules = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Facility name must be 2–120 characters.'),
  body('type').trim().notEmpty().withMessage('Facility type is required.'),
  body('city').trim().notEmpty().withMessage('City / location is required.'),
  body('heatDemandMW').isFloat({ min: 0.05, max: 50 }).withMessage('Heat demand must be between 0.05 and 50 MW.'),
  body('inletC').isFloat({ min: 20, max: 120 }).withMessage('Inlet temperature must be between 20°C and 120°C.'),
  body('offtakeRatePerMWh').isFloat({ min: 1, max: 500 }).withMessage('Offtake rate must be between $1 and $500/MWh.'),
  body('pipeCorridor').trim().notEmpty().withMessage('Pipe corridor specification is required.'),
  handleValidationErrors,
];

const exchangeUpdateRules = [
  body('name').optional().trim().isLength({ min: 2, max: 120 }).withMessage('Facility name must be 2–120 characters.'),
  body('heatDemandMW').optional().isFloat({ min: 0.05, max: 50 }).withMessage('Heat demand must be 0.05–50 MW.'),
  body('inletC').optional().isFloat({ min: 20, max: 120 }).withMessage('Inlet temperature must be 20–120°C.'),
  body('offtakeRatePerMWh').optional().isFloat({ min: 1, max: 500 }).withMessage('Offtake rate must be $1–$500/MWh.'),
  handleValidationErrors,
];

router.get('/', listExchanges);
router.get('/requests', protect, authorize('operator', 'buyer'), listConnectionRequests);
router.patch(
  '/requests/:reqId',
  protect,
  authorize('operator'),
  [
    body('status').isIn(['approved', 'declined']).withMessage('Status must be approved or declined.'),
    handleValidationErrors,
  ],
  reviewConnectionRequest
);
router.get('/:id', getExchange);
router.post('/', protect, authorize('operator'), exchangeCreateRules, createExchange);
router.put('/:id', protect, authorize('operator'), exchangeUpdateRules, updateExchange);
router.delete('/:id', protect, authorize('operator'), deleteExchange);
router.post('/:id/intro', protect, authorize('buyer'), requestExchangeIntro);

export default router;
