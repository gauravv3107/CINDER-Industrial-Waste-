/**
 * @module GeminiService
 * @author Developer 3 (AI, Security & DevOps Engineer)
 * @description Server-side Google Gemini integration with bounded retries and automatic deterministic fallback.
 */
import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  buildFallbackRationale,
  buildFallbackJobCompat,
  buildFallbackCopilotReply,
} from './fallbackEngine.js';

const AI_TIMEOUT_MS = 10000;
const AI_MAX_ATTEMPTS = 3;
const AI_RETRY_BASE_DELAY_MS = 1000;
const AI_RETRY_MAX_DELAY_MS = 4000;
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

const RETRYABLE_HTTP_STATUSES = new Set([408, 500, 502, 503, 504]);
const RETRYABLE_NETWORK_CODES = new Set([
  'ECONNRESET',
  'ETIMEDOUT',
  'EAI_AGAIN',
  'ECONNREFUSED',
  'ENETUNREACH',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_HEADERS_TIMEOUT',
]);

function getModelInstance() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const modelName = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: modelName });
}

function getHttpStatus(error) {
  if (Number.isInteger(error?.status)) return error.status;
  if (Number.isInteger(error?.statusCode)) return error.statusCode;

  // The Google SDK includes HTTP status in messages such as: "[503 ] ...".
  const match = String(error?.message || '').match(/\[(\d{3})(?:\s|\])/);
  return match ? Number(match[1]) : null;
}

function isRetryableError(error) {
  const status = getHttpStatus(error);
  const message = String(error?.message || '').toLowerCase();
  const code = error?.code || error?.cause?.code;

  if (RETRYABLE_HTTP_STATUSES.has(status)) return true;

  if (status === 429) {
    // Retry rate limiting, but do not waste attempts on exhausted billing/quota.
    const isHardQuotaFailure =
      /quota|billing|daily limit|monthly limit|exceeded your current quota|limit:\s*0/.test(message) &&
      !/rate.?limit|too many requests|temporarily/.test(message);
    return !isHardQuotaFailure;
  }

  if (RETRYABLE_NETWORK_CODES.has(code)) return true;
  if (
    error?.name === 'AbortError' ||
    error?.name === 'GoogleGenerativeAIAbortError' ||
    /aborted|timed? ?out|timeout|empty gemini response|fetch failed|network error/i.test(message)
  ) {
    return true;
  }

  return false;
}

function getRetryDelayMs(failedAttempt) {
  const exponentialDelay = Math.min(
    AI_RETRY_BASE_DELAY_MS * 2 ** (failedAttempt - 1),
    AI_RETRY_MAX_DELAY_MS,
  );
  // Small jitter prevents many clients from retrying at the exact same moment.
  return exponentialDelay + Math.floor(Math.random() * 251);
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithTimeout(model, prompt, operation = 'AI request') {
  let lastError;

  for (let attempt = 1; attempt <= AI_MAX_ATTEMPTS; attempt += 1) {
    try {
      // The SDK's request timeout aborts the HTTP request instead of merely
      // abandoning a Promise.race while the underlying request keeps running.
      const result = await model.generateContent(prompt, { timeout: AI_TIMEOUT_MS });
      const text = result?.response?.text?.();
      if (!text) throw new Error('Empty Gemini response');
      return text.trim();
    } catch (error) {
      lastError = error;

      if (attempt === AI_MAX_ATTEMPTS || !isRetryableError(error)) {
        throw error;
      }

      const delayMs = getRetryDelayMs(attempt);
      const status = getHttpStatus(error);
      const statusLabel = status ? ` (HTTP ${status})` : '';

      console.warn(
        `[Gemini Retry - ${operation}] Attempt ${attempt}/${AI_MAX_ATTEMPTS} failed${statusLabel}: ${error.message}. Retrying in ${delayMs}ms.`,
      );

      await wait(delayMs);
    }
  }

  // Defensive guard: the loop always returns or throws before reaching here.
  throw lastError || new Error('Gemini request failed without an error');
}

export async function generateMatchRationaleAI(payload) {
  const baseline = buildFallbackRationale(payload);
  const model = getModelInstance();
  if (!model) {
    return baseline;
  }

  try {
    const { facility, supplyTempC = 64, flowLps = 28.6 } = payload;
    const prompt = [
      'You are CINDER Thermal Engineering AI. Write a concise 2-3 sentence engineering rationale for this waste-heat match.',
      `Source: ${supplyTempC}°C supply, ${flowLps} L/s flow, ${baseline.deliveredMW} MW delivered (${baseline.lossPct}% pipe loss).`,
      `Off-taker: ${facility.name} (${facility.type}, ${facility.city}), inlet requirement ${facility.inletC}°C, demand ${facility.heatDemandMW} MW, distance ${facility.distanceKm ?? 2.4} km, corridor: ${facility.pipeCorridor}.`,
      'Mention the delta-T compatibility, pipe loss threshold, and operational fit. Plain text only, no markdown headings.',
    ].join('\n');

    const text = await generateWithTimeout(model, prompt, 'Rationale');
    return {
      ...baseline,
      rationale: text,
      modelVer: `${(process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim()} · LIVE`,
      source: 'gemini',
    };
  } catch (err) {
    console.warn('[Gemini Fallback - Rationale]', err.message);
    return baseline;
  }
}

export async function analyzeJobCompatibilityAI(payload) {
  const baseline = buildFallbackJobCompat(payload);
  const model = getModelInstance();
  if (!model || !payload.resumeText?.trim()) {
    return baseline;
  }

  try {
    const prompt = [
      'Extract HVAC, liquid cooling, piping, electrical, and BMS/SCADA skills from the resume text below.',
      'Return ONLY valid JSON with keys: {"extractedSkills": string[], "summary": string}.',
      `Resume (${payload.fileName || 'resume.txt'}):`,
      payload.resumeText.slice(0, 4000),
    ].join('\n');

    const raw = await generateWithTimeout(model, prompt, 'JobCompat');
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed.extractedSkills) || parsed.extractedSkills.length === 0) {
      return baseline;
    }

    const merged = Array.from(new Set([...(payload.currentSkills || []), ...parsed.extractedSkills]));
    const recomputed = buildFallbackJobCompat({
      ...payload,
      currentSkills: merged,
    });

    return {
      ...recomputed,
      summary: parsed.summary || recomputed.summary,
      source: 'gemini',
    };
  } catch (err) {
    console.warn('[Gemini Fallback - JobCompat]', err.message);
    return baseline;
  }
}

export async function askCopilotAI({ message, history = [], context = {} }) {
  const baseline = buildFallbackCopilotReply({ message, context });
  const model = getModelInstance();
  if (!model) {
    return baseline;
  }

  try {
    const recentHistory = Array.isArray(history) ? history.slice(-10) : [];
    const transcript = recentHistory
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const prompt = [
      'You are CINDER Copilot, an expert assistant for a B2B Data Center Waste-Heat Exchange, Circular AI Hardware Marketplace, and Green Infrastructure Jobs platform in Northern Virginia.',
      `Current workspace context: ${JSON.stringify(context)}`,
      transcript ? `Recent conversation:\n${transcript}` : '',
      `User: ${message}`,
      'Answer concisely (under 120 words) with concrete numbers when relevant.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const text = await generateWithTimeout(model, prompt, 'Copilot');
    return {
      reply: text,
      suggestedPrompts: baseline.suggestedPrompts,
      source: 'gemini',
    };
  } catch (err) {
    console.warn('[Gemini Fallback - Copilot]', err.message);
    return baseline;
  }
}
