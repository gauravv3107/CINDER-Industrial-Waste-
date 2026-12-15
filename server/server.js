/**
 * @module ServerEntry
 * @author Developer 2 (Backend & Database Engineer)
 * @description Loads environment variables, connects MongoDB, auto-seeds ephemeral local DB if empty, and starts HTTP server.
 */
import './config/env.js';
import app, { getAllowedOrigins } from './app.js';
import { connectDB } from './config/db.js';
import { seedDatabase } from './seed.js';
import { getGeminiStatus } from './services/geminiService.js';

const PORT = Number(process.env.PORT) || 5001;

async function start() {
  try {
    await connectDB();
    await seedDatabase({ reset: false, silent: false });

    const aiStatus = getGeminiStatus();
    app.listen(PORT, () => {
      console.log(
        `[CINDER API] Listening on port ${PORT} ` +
        `(CORS: ${getAllowedOrigins().join(', ')} | ` +
        `AI: ${aiStatus.configured ? `${aiStatus.model} via ${aiStatus.sdkPackage}` : 'fallback-only (no API key)'})`
      );
    });
  } catch (err) {
    console.error('[CINDER API] Failed to start:', err);
    process.exit(1);
  }
}

start();
