/**
 * @module GeminiService
 * @description Production Google Gemini integration powered by the official @google/genai SDK.
 *
 * Design guarantees:
 *   - Primary: Real Google Gemini API via @google/genai (models.generateContent)
 *   - Secondary: Existing deterministic CINDER engineering engine (fallbackEngine.js)
 *   - Centralized retry policy: max 3 attempts, exponential backoff + jitter, Retry-After support on 429
 *   - Non-retryable fail-fast: 400, 401, 403, 404, and hard quota exhaustion stop after 1 attempt
 *   - True request cancellation: fresh AbortController per attempt passed via config.abortSignal
 *   - Storm prevention: SDK internal retries disabled (attempts: 1), bounded concurrency, and shared 429 cooldown
 *   - Honest source metadata: source === 'gemini' ONLY when Gemini actually generated the text; otherwise 'fallback'
 *   - Sanitized diagnostics: never logs API keys, tokens, or secrets
 */

import { GoogleGenAI } from '@google/genai';
import {
  buildFallbackRationale,
  buildFallbackJobCompat,
  buildFallbackCopilotReply,
} from './fallbackEngine.js';

// ─── Single Source of Truth Configuration ─────────────────────────────────────

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_SDK_PACKAGE = '@google/genai';

const DEFAULT_TIMEOUT_MS = 12_000;
const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_RETRY_BASE_DELAY_MS = 600;
const DEFAULT_RETRY_MAX_DELAY_MS = 6_000;
const DEFAULT_RETRY_JITTER_MS = 250;
const DEFAULT_MAX_CONCURRENT_REQUESTS = 4;

const RETRYABLE_HTTP_STATUSES = new Set([408, 500, 502, 503, 504]);
const RETRYABLE_NETWORK_CODES = new Set([
  'ECONNRESET',
  'ETIMEDOUT',
  'EAI_AGAIN',
  'ECONNREFUSED',
  'ENETUNREACH',
  'EPIPE',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_BODY_TIMEOUT',
  'UND_ERR_SOCKET',
]);

// ─── Concurrency & Retry-Storm State ──────────────────────────────────────────

let activeRequests = 0;
const pendingQueue = [];
let sharedCooldownUntil = 0;

// Test hooks (only populated in automated test suites)
let testOverrides = null;

export function setGeminiTestOverrides(overrides) {
  testOverrides = overrides ? { ...overrides } : null;
  sharedCooldownUntil = 0;
}

export function resetGeminiTestOverrides() {
  testOverrides = null;
  sharedCooldownUntil = 0;
  activeRequests = 0;
  pendingQueue.length = 0;
}

function getRuntimeConfig() {
  return {
    timeoutMs: testOverrides?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    maxAttempts: testOverrides?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS,
    retryBaseDelayMs: testOverrides?.retryBaseDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS,
    retryMaxDelayMs: testOverrides?.retryMaxDelayMs ?? DEFAULT_RETRY_MAX_DELAY_MS,
    retryJitterMs: testOverrides?.retryJitterMs ?? DEFAULT_RETRY_JITTER_MS,
    maxConcurrent: testOverrides?.maxConcurrent ?? DEFAULT_MAX_CONCURRENT_REQUESTS,
    logger: testOverrides?.logger ?? console,
    sleepFn: testOverrides?.sleepFn ?? wait,
  };
}

async function acquireSlot(maxConcurrent) {
  if (activeRequests < maxConcurrent) {
    activeRequests += 1;
    return;
  }
  await new Promise((resolve) => pendingQueue.push(resolve));
  activeRequests += 1;
}

function releaseSlot() {
  activeRequests = Math.max(0, activeRequests - 1);
  if (pendingQueue.length > 0) {
    const next = pendingQueue.shift();
    next();
  }
}

// ─── Model & Client Resolution ────────────────────────────────────────────────

export function getConfiguredModel() {
  const configured = (process.env.GEMINI_MODEL || '').trim();
  return configured || DEFAULT_GEMINI_MODEL;
}

function hasApiKey() {
  if (testOverrides?.forceApiKeyConfigured !== undefined) {
    return Boolean(testOverrides.forceApiKeyConfigured);
  }
  return Boolean((process.env.GEMINI_API_KEY || '').trim());
}

/**
 * Creates a GoogleGenAI client with SDK-level retries disabled (attempts: 1)
 * and a fetch wrapper that captures Retry-After headers from HTTP responses.
 */
function createClientWithHeaderCapture(headerCaptureRef) {
  if (testOverrides?.client) {
    return testOverrides.client;
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const baseFetch = testOverrides?.fetch || globalThis.fetch;
  const wrappedFetch = async (url, init) => {
    const response = await baseFetch(url, init);
    if (!response.ok && headerCaptureRef) {
      const retryAfter = response.headers?.get?.('retry-after');
      if (retryAfter) {
        headerCaptureRef.retryAfter = retryAfter;
      }
    }
    return response;
  };

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      fetch: wrappedFetch,
      retryOptions: { attempts: 1 },
    },
  });
}

// ─── Sanitization & Error Classification ──────────────────────────────────────

export function sanitizeDiagnosticMessage(rawMessage) {
  return String(rawMessage || 'Unknown error')
    .replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]')
    .replace(/\bAIza[0-9A-Za-z_-]{10,}\b/g, '[REDACTED_KEY]')
    .replace(/\bAQ\.[0-9A-Za-z._-]{10,}\b/g, '[REDACTED_KEY]')
    .replace(/(Bearer\s+)[0-9A-Za-z._-]+/gi, '$1[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 260);
}

export function extractHttpStatus(error) {
  if (Number.isInteger(error?.status)) return error.status;
  if (Number.isInteger(error?.statusCode)) return error.statusCode;
  if (Number.isInteger(error?.httpStatus)) return error.httpStatus;

  const msg = String(error?.message || '');
  const bracketMatch = msg.match(/\[(\d{3})[\s\]]/);
  if (bracketMatch) return Number(bracketMatch[1]);

  const jsonCodeMatch = msg.match(/"code"\s*:\s*(\d{3})/);
  if (jsonCodeMatch) return Number(jsonCodeMatch[1]);

  return null;
}

/**
 * Parses Retry-After header (delta-seconds or HTTP-date) or Google JSON retryDelay ("4s" / "1.5s").
 * Returns delay in milliseconds, or null if not present/valid.
 */
export function parseRetryAfterMs(retryAfterHeader, errorMessage = '') {
  if (retryAfterHeader !== undefined && retryAfterHeader !== null && String(retryAfterHeader).trim() !== '') {
    const raw = String(retryAfterHeader).trim();
    const seconds = Number(raw);
    if (Number.isFinite(seconds) && seconds >= 0) {
      return Math.round(seconds * 1000);
    }
    const parsedDate = Date.parse(raw);
    if (Number.isFinite(parsedDate)) {
      return Math.max(0, parsedDate - Date.now());
    }
  }

  // Google REST 429 bodies often embed RetryInfo: {"retryDelay": "4s"} or "4.5s"
  const jsonDelayMatch = String(errorMessage || '').match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (jsonDelayMatch) {
    const secs = Number(jsonDelayMatch[1]);
    if (Number.isFinite(secs) && secs >= 0) {
      return Math.round(secs * 1000);
    }
  }

  return null;
}

/**
 * Classifies Gemini/network errors into retryable vs non-retryable categories.
 */
export function classifyGeminiError(error, retryAfterHeader = null) {
  const status = extractHttpStatus(error);
  const message = String(error?.message || '');
  const lower = message.toLowerCase();
  const code = error?.code || error?.cause?.code || '';
  const name = error?.name || '';

  // Explicitly aborted by our per-attempt timeout
  if (
    error?.isTimeout ||
    name === 'AbortError' ||
    name === 'TimeoutError' ||
    /aborted|timed?\s*out|timeout/i.test(lower)
  ) {
    return { retryable: true, classification: 'TIMEOUT', status: status ?? 408, retryAfterMs: null };
  }

  // Non-retryable credential / permission failures
  if (
    status === 401 ||
    status === 403 ||
    /api[_\s-]?key[_\s-]?invalid|permission_denied|unauthenticated|invalid api key/i.test(lower)
  ) {
    return { retryable: false, classification: 'AUTH_FAILED', status: status ?? 403, retryAfterMs: null };
  }

  // Non-retryable unavailable / invalid model
  if (
    status === 404 ||
    /not found|no longer available|model .* unavailable|is not supported for generatecontent/i.test(lower)
  ) {
    return { retryable: false, classification: 'MODEL_NOT_FOUND', status: status ?? 404, retryAfterMs: null };
  }

  // Non-retryable client request errors
  if (status === 400) {
    return { retryable: false, classification: 'INVALID_REQUEST', status: 400, retryAfterMs: null };
  }

  // Rate limit vs hard quota exhaustion (HTTP 429)
  if (status === 429) {
    const retryAfterMs = parseRetryAfterMs(
      retryAfterHeader ?? error?.retryAfter ?? error?.headers?.['retry-after'],
      message
    );
    const isHardQuota =
      /quota|billing|daily limit|monthly limit|exceeded your current quota|limit:\s*0/i.test(lower) &&
      !/rate.?limit|too many requests|temporarily|try again/i.test(lower);

    if (isHardQuota) {
      return { retryable: false, classification: 'QUOTA_EXHAUSTED', status: 429, retryAfterMs };
    }
    return { retryable: true, classification: 'RATE_LIMITED', status: 429, retryAfterMs };
  }

  // Transient server errors (408, 500, 502, 503, 504)
  if (RETRYABLE_HTTP_STATUSES.has(status)) {
    const classification = status === 503 ? 'SERVICE_UNAVAILABLE' : 'SERVER_ERROR';
    const retryAfterMs = parseRetryAfterMs(
      retryAfterHeader ?? error?.retryAfter ?? error?.headers?.['retry-after'],
      message
    );
    return { retryable: true, classification, status, retryAfterMs };
  }

  // Empty generation response
  if (/empty.*gemini.*response|empty response/i.test(lower)) {
    return { retryable: true, classification: 'EMPTY_RESPONSE', status: null, retryAfterMs: null };
  }

  // Transient transport / socket / DNS errors
  if (RETRYABLE_NETWORK_CODES.has(code) || /fetch failed|network error|socket hang up|econnreset/i.test(lower)) {
    return { retryable: true, classification: 'NETWORK_ERROR', status: null, retryAfterMs: null };
  }

  return { retryable: false, classification: 'UNKNOWN', status, retryAfterMs: null };
}

// ─── Backoff & Diagnostics Helpers ────────────────────────────────────────────

function computeRetryDelayMs(attempt, retryAfterMs, cfg) {
  const exponential = Math.min(
    cfg.retryBaseDelayMs * 2 ** (attempt - 1),
    cfg.retryMaxDelayMs
  );
  const jitter = cfg.retryJitterMs > 0 ? Math.floor(Math.random() * (cfg.retryJitterMs + 1)) : 0;
  const backoffWithJitter = exponential + jitter;

  if (Number.isFinite(retryAfterMs) && retryAfterMs > 0) {
    return Math.min(Math.max(retryAfterMs, backoffWithJitter), cfg.retryMaxDelayMs);
  }
  return backoffWithJitter;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function logDiagnostic(logger, level, entry) {
  const payload = {
    feature: entry.feature,
    model: entry.model,
    httpStatus: entry.httpStatus ?? null,
    classification: entry.classification,
    attempt: `${entry.attempt}/${entry.maxAttempts}`,
    retryDelayMs: entry.retryDelayMs ?? null,
    fallbackActivated: Boolean(entry.fallbackActivated),
    detail: sanitizeDiagnosticMessage(entry.detail),
  };

  const fn = typeof logger?.[level] === 'function' ? logger[level].bind(logger) : console.warn;
  fn(`[GeminiService] ${JSON.stringify(payload)}`);
}

// ─── Centralized Retry & Timeout Executor ─────────────────────────────────────

/**
 * Executes a Gemini generateContent call with:
 *   - Bounded concurrency (prevents concurrent retry storms)
 *   - Per-attempt AbortController wired to config.abortSignal
 *   - Controlled retries (max 3 attempts) with exponential backoff + jitter
 *   - Retry-After honoring for HTTP 429 / 503
 *   - Immediate abort of non-retryable errors (400, 401, 403, 404, hard quota)
 *
 * @param {string} prompt
 * @param {string} feature - 'Copilot' | 'Rationale' | 'JobCompat'
 * @returns {Promise<{ text: string, model: string }>}
 */
export async function generateWithRetry(prompt, feature = 'Copilot') {
  const cfg = getRuntimeConfig();
  const modelName = getConfiguredModel();

  if (!hasApiKey()) {
    const err = new Error('GEMINI_API_KEY is not configured');
    err.classification = 'NOT_CONFIGURED';
    throw err;
  }

  // Respect shared cooldown set by an earlier 429 Retry-After to prevent retry storms
  const cooldownRemaining = sharedCooldownUntil - Date.now();
  if (cooldownRemaining > 0) {
    if (cooldownRemaining > cfg.retryMaxDelayMs) {
      const err = new Error(`Skipping Gemini call during active rate-limit cooldown (${cooldownRemaining}ms remaining)`);
      err.status = 429;
      err.classification = 'RATE_LIMITED';
      logDiagnostic(cfg.logger, 'warn', {
        feature,
        model: modelName,
        httpStatus: 429,
        classification: 'RATE_LIMITED',
        attempt: 1,
        maxAttempts: cfg.maxAttempts,
        retryDelayMs: cooldownRemaining,
        fallbackActivated: true,
        detail: err.message,
      });
      throw err;
    }
    await cfg.sleepFn(cooldownRemaining);
  }

  await acquireSlot(cfg.maxConcurrent);

  try {
    let lastError;

    for (let attempt = 1; attempt <= cfg.maxAttempts; attempt += 1) {
      const headerCaptureRef = { retryAfter: null };
      const client = createClientWithHeaderCapture(headerCaptureRef);
      if (!client) {
        const err = new Error('GEMINI_API_KEY is not configured');
        err.classification = 'NOT_CONFIGURED';
        throw err;
      }

      const controller = new AbortController();
      let didTimeout = false;
      const timeoutHandle = setTimeout(() => {
        didTimeout = true;
        const abortErr = new Error(`Gemini request timed out after ${cfg.timeoutMs}ms`);
        abortErr.name = 'AbortError';
        abortErr.isTimeout = true;
        controller.abort(abortErr);
      }, cfg.timeoutMs);

      try {
        const response = await client.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            abortSignal: controller.signal,
            httpOptions: {
              retryOptions: { attempts: 1 },
            },
          },
        });

        // In @google/genai, response.text is a getter string property
        const rawText = typeof response?.text === 'function' ? response.text() : response?.text;
        const text = typeof rawText === 'string' ? rawText.trim() : '';
        if (!text) {
          throw new Error('Empty Gemini response');
        }

        const resolvedModel = (response?.modelVersion || modelName).trim();
        return { text, model: resolvedModel };
      } catch (rawError) {
        const error = didTimeout
          ? Object.assign(new Error(`Gemini request timed out after ${cfg.timeoutMs}ms`), {
              name: 'AbortError',
              isTimeout: true,
              cause: rawError,
            })
          : rawError;

        lastError = error;
        const info = classifyGeminiError(error, headerCaptureRef.retryAfter);
        const isLastAttempt = attempt >= cfg.maxAttempts;

        // If Retry-After exceeds our max retry budget on a 429, record cooldown and fail fast to fallback
        const retryAfterExceedsBudget =
          info.classification === 'RATE_LIMITED' &&
          Number.isFinite(info.retryAfterMs) &&
          info.retryAfterMs > cfg.retryMaxDelayMs;

        if (info.classification === 'RATE_LIMITED' && Number.isFinite(info.retryAfterMs) && info.retryAfterMs > 0) {
          sharedCooldownUntil = Math.max(sharedCooldownUntil, Date.now() + Math.min(info.retryAfterMs, 60_000));
        }

        if (!info.retryable || isLastAttempt || retryAfterExceedsBudget) {
          error.classification = info.classification;
          error.httpStatus = info.status;
          logDiagnostic(cfg.logger, 'error', {
            feature,
            model: modelName,
            httpStatus: info.status,
            classification: info.classification,
            attempt,
            maxAttempts: cfg.maxAttempts,
            retryDelayMs: retryAfterExceedsBudget ? info.retryAfterMs : null,
            fallbackActivated: true,
            detail: error.message,
          });
          throw error;
        }

        const retryDelayMs = computeRetryDelayMs(attempt, info.retryAfterMs, cfg);
        logDiagnostic(cfg.logger, 'warn', {
          feature,
          model: modelName,
          httpStatus: info.status,
          classification: info.classification,
          attempt,
          maxAttempts: cfg.maxAttempts,
          retryDelayMs,
          fallbackActivated: false,
          detail: error.message,
        });
        await cfg.sleepFn(retryDelayMs);
      } finally {
        clearTimeout(timeoutHandle);
      }
    }

    throw lastError || new Error('Gemini request failed after retries');
  } finally {
    releaseSlot();
  }
}

// ─── Feature Entrypoints ──────────────────────────────────────────────────────

export async function generateMatchRationaleAI(payload) {
  const baseline = buildFallbackRationale(payload);

  if (!hasApiKey()) {
    return {
      ...baseline,
      model: null,
      fallbackReason: 'NOT_CONFIGURED',
    };
  }

  const { facility, supplyTempC = 64, flowLps = 28.6 } = payload;
  const prompt = [
    'You are CINDER Thermal Engineering AI. Write a concise 2-3 sentence engineering rationale for this waste-heat match.',
    `Source: ${supplyTempC}°C supply, ${flowLps} L/s flow, ${baseline.deliveredMW} MW delivered (${baseline.lossPct}% pipe loss).`,
    `Off-taker: ${facility.name} (${facility.type}, ${facility.city}), inlet requirement ${facility.inletC}°C, demand ${facility.heatDemandMW} MW, distance ${facility.distanceKm ?? 2.4} km, corridor: ${facility.pipeCorridor}.`,
    'Mention delta-T compatibility, pipe-loss threshold, and operational fit. Plain text only, no markdown headings.',
  ].join('\n');

  try {
    const { text, model } = await generateWithRetry(prompt, 'Rationale');
    return {
      ...baseline,
      rationale: text,
      model,
      modelVer: `${model} · LIVE`,
      source: 'gemini',
    };
  } catch (err) {
    return {
      ...baseline,
      model: null,
      fallbackReason: err?.classification || 'UNKNOWN',
    };
  }
}

export async function analyzeJobCompatibilityAI(payload) {
  const baseline = buildFallbackJobCompat(payload);

  if (!hasApiKey() || !payload.resumeText?.trim()) {
    return {
      ...baseline,
      model: null,
      fallbackReason: !hasApiKey() ? 'NOT_CONFIGURED' : 'EMPTY_RESUME',
    };
  }

  const prompt = [
    'Extract HVAC, liquid cooling, piping, electrical, and BMS/SCADA skills from the resume text below.',
    'Return ONLY valid JSON with keys: {"extractedSkills": string[], "summary": string}.',
    `Resume (${payload.fileName || 'resume.txt'}):`,
    payload.resumeText.slice(0, 4000),
  ].join('\n');

  try {
    const { text, model } = await generateWithRetry(prompt, 'JobCompat');
    const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed.extractedSkills) || parsed.extractedSkills.length === 0) {
      return {
        ...baseline,
        model: null,
        fallbackReason: 'INVALID_AI_PAYLOAD',
      };
    }

    const merged = Array.from(new Set([...(payload.currentSkills || []), ...parsed.extractedSkills]));
    const recomputed = buildFallbackJobCompat({
      ...payload,
      currentSkills: merged,
    });

    return {
      ...recomputed,
      summary: parsed.summary || recomputed.summary,
      model,
      modelVer: `${model} · LIVE`,
      source: 'gemini',
    };
  } catch (err) {
    return {
      ...baseline,
      model: null,
      fallbackReason: err?.classification || 'PARSE_OR_API_ERROR',
    };
  }
}

export async function askCopilotAI({ message, history = [], context = {} }) {
  const baseline = buildFallbackCopilotReply({ message, context });

  if (!hasApiKey()) {
    return {
      ...baseline,
      model: null,
      fallbackReason: 'NOT_CONFIGURED',
    };
  }

  const recentHistory = Array.isArray(history) ? history.slice(-10) : [];
  const transcript = recentHistory
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const prompt = [
    'You are CINDER Copilot, an expert assistant for a B2B Data Center Waste-Heat Exchange, Circular AI Hardware Marketplace, and Green Infrastructure Jobs platform in Northern Virginia.',
    `Current workspace context: ${JSON.stringify(context)}`,
    transcript ? `Recent conversation:\n${transcript}` : '',
    `User: ${message}`,
    'Answer concisely (under 120 words) with concrete numbers when relevant. Plain text only.',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const { text, model } = await generateWithRetry(prompt, 'Copilot');
    return {
      reply: text,
      suggestedPrompts: baseline.suggestedPrompts,
      model,
      modelVer: `${model} · LIVE`,
      source: 'gemini',
    };
  } catch (err) {
    return {
      ...baseline,
      model: null,
      fallbackReason: err?.classification || 'UNKNOWN',
    };
  }
}

// ─── Diagnostics & Model Discovery ────────────────────────────────────────────

/**
 * Returns sanitized configuration status (never exposes credentials).
 */
export function getGeminiStatus() {
  const cfg = getRuntimeConfig();
  return {
    configured: hasApiKey(),
    model: getConfiguredModel(),
    defaultModel: DEFAULT_GEMINI_MODEL,
    sdkPackage: GEMINI_SDK_PACKAGE,
    timeoutMs: cfg.timeoutMs,
    maxAttempts: cfg.maxAttempts,
  };
}

/**
 * Lists models supporting generateContent for the configured API key.
 */
export async function listAvailableGeminiModels() {
  const client = createClientWithHeaderCapture(null);
  if (!client) {
    return [];
  }
  const pager = await client.models.list();
  const models = [];
  for await (const m of pager) {
    const actions = m.supportedActions || [];
    if (actions.includes('generateContent')) {
      models.push({
        id: String(m.name || '').replace(/^models\//, ''),
        displayName: m.displayName || m.name,
      });
    }
  }
  return models;
}
