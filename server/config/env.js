/**
 * @module EnvLoader
 * @description Loads server/.env deterministically relative to this file so starting Node from any working directory still loads backend configuration.
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ENV_PATH = path.resolve(__dirname, '..', '.env');

dotenv.config({ path: SERVER_ENV_PATH });
