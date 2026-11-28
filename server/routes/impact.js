/**
 * @module ImpactRoutes
 * @author Developer 2 (Backend & Database Engineer)
 * @description Express router for live network sustainability and KPI impact metrics.
 */
import { Router } from 'express';
import { getImpactMetrics } from '../controllers/impactController.js';

const router = Router();

router.get('/', getImpactMetrics);

export default router;
