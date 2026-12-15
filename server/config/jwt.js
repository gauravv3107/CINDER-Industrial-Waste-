/**
 * @module JwtConfig
 * @description Resolves JWT signing secret from environment variables with zero hardcoded secrets.
 * Fails fast in production if JWT_SECRET is missing; generates an ephemeral in-memory secret for local dev/test.
 */
import crypto from 'crypto';

let ephemeralDevSecret = null;

export function getJwtSecret() {
  const configured = (process.env.JWT_SECRET || '').trim();
  if (configured) {
    return configured;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production.');
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
}
