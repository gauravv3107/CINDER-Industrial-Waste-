/**
 * @module AuthMiddleware
 * @author Developer 3 (AI, Security & DevOps Engineer)
 * @description JWT authentication middleware verifying Bearer tokens and attaching the active user.
 */
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required. Missing Bearer token.' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Empty token.' });
    }

    const secret = process.env.JWT_SECRET || 'cinder-dev-local-jwt-secret-change-in-production-2026';
    const decoded = jwt.verify(token, secret);

    const user = await User.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ message: 'Token user no longer exists.' });
    }

    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next();
    }
    const token = authHeader.slice(7).trim();
    if (!token) return next();

    const secret = process.env.JWT_SECRET || 'cinder-dev-local-jwt-secret-change-in-production-2026';
    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.sub);
    if (user) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional tokens on public read routes
  }
  return next();
}
