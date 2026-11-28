/**
 * @module ServerEntry
 * @author Developer 2 (Backend & Database Engineer)
 * @description Loads environment variables, connects MongoDB, auto-seeds ephemeral local DB if empty, and starts HTTP server.
 */
import 'dotenv/config';
import app from './app.js';
import { connectDB, isUsingMemoryDb } from './config/db.js';
import { seedDatabase } from './seed.js';

const PORT = Number(process.env.PORT) || 5001;

async function start() {
  try {
    await connectDB();
    if (isUsingMemoryDb()) {
      await seedDatabase({ reset: false, silent: false });
    }

    app.listen(PORT, () => {
      console.log(`[CINDER API] Listening on http://localhost:${PORT} (CORS: ${process.env.CLIENT_ORIGIN || 'http://localhost:5173'})`);
    });
  } catch (err) {
    console.error('[CINDER API] Failed to start:', err);
    process.exit(1);
  }
}

start();
