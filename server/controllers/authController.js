/**
 * @module AuthController
 * @author Developer 2 (Backend & Database Engineer)
 * @description Handles user registration, login with JWT issuance, and authenticated profile lookup.
 */
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

function signToken(user) {
  const secret = process.env.JWT_SECRET || 'cinder-dev-local-jwt-secret-change-in-production-2026';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ sub: user._id.toString(), role: user.role }, secret, { expiresIn });
}

export async function register(req, res, next) {
  try {
    const { name, email, password, role = 'buyer', organization, title } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({
        message: 'An account with this email already exists.',
        errors: [{ field: 'email', message: 'Email is already registered.' }],
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const defaultSkills =
      role === 'technician'
        ? [
            'EPA 608 Universal',
            'Hydronic systems',
            'BMS controls',
            'Pressure testing',
            'Plate heat exchangers',
          ]
        : [];

    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      role,
      organization: organization || 'Northern Virginia Thermal Network',
      title:
        title ||
        (role === 'operator'
          ? 'Data Center Operator'
          : role === 'technician'
            ? 'Green Infrastructure Technician'
            : 'Industrial Heat Buyer'),
      skills: defaultSkills,
      profileStrengthPct: role === 'technician' ? 78 : 85,
    });

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.status(200).json({
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res) {
  return res.status(200).json({ user: req.user.toPublicJSON() });
}

export async function demoLogin(req, res, next) {
  try {
    const { role } = req.body;
    const user = await User.findOne({ role, isDemo: true });
    if (!user) {
      return res.status(404).json({ message: `Demo account for role "${role}" is not seeded yet.` });
    }
    const token = signToken(user);
    return res.status(200).json({
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}
