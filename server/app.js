/**
 * @module ExpressApp
 * @author Developer 3 (AI, Security & DevOps Engineer)
 * @description Configures Express security (Helmet, CORS, rate-limiting, sanitization) and mounts /api routes.
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';

import authRoutes from './routes/auth.js';
import exchangeRoutes from './routes/exchanges.js';
import hardwareRoutes from './routes/hardware.js';
import jobRoutes from './routes/jobs.js';
import impactRoutes from './routes/impact.js';
import notificationRoutes from './routes/notifications.js';
import aiRoutes from './routes/ai.js';

import { sanitizeRequest } from './middleware/validate.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { getGeminiStatus } from './services/geminiService.js';

const app = express();

// Trust proxy headers when hosted on Render / Vercel proxies
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// CORS locked to comma-separated CLIENT_ORIGIN list
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// JSON body limit & sanitization
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(sanitizeRequest);

// Rate limiting
const isTest = process.env.NODE_ENV === 'test';
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 5000 : 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again shortly.' },
});

const strictAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 1000 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please wait a few minutes.' },
});

const strictAiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: isTest ? 500 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'AI rate limit reached. Please wait a moment.' },
});

app.use('/api', generalLimiter);

// Health Check
app.get('/api/health', (_req, res) => {
  const aiStatus = getGeminiStatus();
  res.status(200).json({
    status: 'ok',
    service: 'cinder-api',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    aiConfigured: aiStatus.configured,
    aiModel: aiStatus.model,
    aiSdk: aiStatus.sdkPackage,
    timestamp: new Date().toISOString(),
  });
});

// Modular API Routers
app.use('/api/auth', strictAuthLimiter, authRoutes);
app.use('/api/exchanges', exchangeRoutes);
app.use('/api/hardware', hardwareRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/impact', impactRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ai', strictAiLimiter, aiRoutes);

// 404 & Error Handler
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
