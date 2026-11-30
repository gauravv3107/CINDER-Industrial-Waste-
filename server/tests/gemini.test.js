/**
 * @module GeminiIntegrationUnitTests
 * @description Automated tests covering Gemini retry/timeout/fallback/source-labeling scenarios A–H.
 * All tests use mocked Gemini transports so they are deterministic and fast.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';

import {
  askCopilotAI,
  generateMatchRationaleAI,
  analyzeJobCompatibilityAI,
  getGeminiStatus,
  parseRetryAfterMs,
  sanitizeDiagnosticMessage,
  setGeminiTestOverrides,
  resetGeminiTestOverrides,
  DEFAULT_GEMINI_MODEL,
} from '../services/geminiService.js';

import {
  normalizeCopilotResponse,
  getCopilotSourceBadge,
} from '../../client/src/utils/aiSource.js';

function createMockLogger() {
  const entries = [];
  return {
    entries,
    warn: (msg) => entries.push({ level: 'warn', msg }),
    error: (msg) => entries.push({ level: 'error', msg }),
    info: (msg) => entries.push({ level: 'info', msg }),
  };
}

function makeApiError(status, message, extra = {}) {
  const err = new Error(message);
  err.name = 'ApiError';
  err.status = status;
  return Object.assign(err, extra);
}

test.afterEach(() => {
  resetGeminiTestOverrides();
});

test('TEST A: Gemini responds successfully on first request -> source = gemini', async () => {
  let attempts = 0;
  const sleepCalls = [];
  const logger = createMockLogger();

  setGeminiTestOverrides({
    forceApiKeyConfigured: true,
    retryBaseDelayMs: 5,
    retryJitterMs: 0,
    logger,
    sleepFn: async (ms) => sleepCalls.push(ms),
    client: {
      models: {
        generateContent: async ({ model, config }) => {
          attempts += 1;
          assert.ok(config?.abortSignal instanceof AbortSignal);
          assert.equal(config?.httpOptions?.retryOptions?.attempts, 1);
          return {
            text: 'Potomac District Energy fits ASH-01 with +6°C thermal headroom.',
            modelVersion: model,
          };
        },
      },
    },
  });

  const result = await askCopilotAI({
    message: 'Explain Potomac District Energy delta-T fit',
    history: [],
    context: { supplyTempC: 64, flowLps: 28.6 },
  });

  assert.equal(attempts, 1);
  assert.equal(sleepCalls.length, 0);
  assert.equal(result.source, 'gemini');
  assert.equal(result.model, getGeminiStatus().model);
  assert.match(result.reply, /Potomac District Energy fits ASH-01/);
});

test('TEST B: Gemini returns 503 on attempt 1 and succeeds on attempt 2 -> retries and returns gemini', async () => {
  let attempts = 0;
  const sleepCalls = [];
  const logger = createMockLogger();

  setGeminiTestOverrides({
    forceApiKeyConfigured: true,
    retryBaseDelayMs: 25,
    retryJitterMs: 0,
    logger,
    sleepFn: async (ms) => sleepCalls.push(ms),
    client: {
      models: {
        generateContent: async ({ model }) => {
          attempts += 1;
          if (attempts === 1) {
            throw makeApiError(503, '{"error":{"code":503,"message":"This model is currently experiencing high demand."}}');
          }
          return {
            text: 'Recovered on attempt 2: DN150 pipe loss is 7.4% over 2.4 km.',
            modelVersion: model,
          };
        },
      },
    },
  });

  const result = await askCopilotAI({
    message: 'How is pipeline thermal loss calculated?',
  });

  assert.equal(attempts, 2);
  assert.equal(sleepCalls.length, 1);
  assert.equal(sleepCalls[0], 25);
  assert.equal(result.source, 'gemini');
  assert.match(result.reply, /Recovered on attempt 2/);
  assert.equal(logger.entries.length, 1);
  assert.match(logger.entries[0].msg, /SERVICE_UNAVAILABLE/);
  assert.match(logger.entries[0].msg, /"fallbackActivated":false/);
});

test('TEST C: Gemini returns 503 on all 3 attempts -> activates deterministic fallback', async () => {
  let attempts = 0;
  const sleepCalls = [];
  const logger = createMockLogger();

  setGeminiTestOverrides({
    forceApiKeyConfigured: true,
    retryBaseDelayMs: 10,
    retryJitterMs: 0,
    logger,
    sleepFn: async (ms) => sleepCalls.push(ms),
    client: {
      models: {
        generateContent: async () => {
          attempts += 1;
          throw makeApiError(503, 'Service unavailable due to high demand');
        },
      },
    },
  });

  const result = await askCopilotAI({
    message: 'Explain Potomac District Energy delta-T fit',
    context: { supplyTempC: 64, flowLps: 28.6 },
  });

  assert.equal(attempts, 3);
  assert.deepEqual(sleepCalls, [10, 20]);
  assert.equal(result.source, 'fallback');
  assert.equal(result.model, null);
  assert.equal(result.fallbackReason, 'SERVICE_UNAVAILABLE');
  assert.ok(result.reply.length > 20);
  assert.equal(logger.entries.length, 3);
  assert.match(logger.entries[2].msg, /"attempt":"3\/3"/);
  assert.match(logger.entries[2].msg, /"fallbackActivated":true/);
});

test('TEST D: Gemini returns 401 or 403 -> does NOT retry invalid credentials', async () => {
  for (const status of [401, 403]) {
    let attempts = 0;
    const sleepCalls = [];
    const logger = createMockLogger();

    setGeminiTestOverrides({
      forceApiKeyConfigured: true,
      retryBaseDelayMs: 10,
      retryJitterMs: 0,
      logger,
      sleepFn: async (ms) => sleepCalls.push(ms),
      client: {
        models: {
          generateContent: async () => {
            attempts += 1;
            throw makeApiError(status, `HTTP ${status}: API_KEY_INVALID for key=AQ.SuperSecretKey1234567890`);
          },
        },
      },
    });

    const result = await askCopilotAI({ message: 'Test auth failure' });

    assert.equal(attempts, 1, `Expected 1 attempt for HTTP ${status}`);
    assert.equal(sleepCalls.length, 0);
    assert.equal(result.source, 'fallback');
    assert.equal(result.fallbackReason, 'AUTH_FAILED');
    assert.equal(logger.entries.length, 1);
    assert.match(logger.entries[0].msg, /AUTH_FAILED/);
    // Ensure key was redacted from diagnostics
    assert.doesNotMatch(logger.entries[0].msg, /SuperSecretKey1234567890/);
    resetGeminiTestOverrides();
  }
});

test('TEST E: Gemini request times out -> aborts in-flight signal properly and applies retry policy', async () => {
  const observedSignals = [];
  const sleepCalls = [];
  const logger = createMockLogger();

  setGeminiTestOverrides({
    forceApiKeyConfigured: true,
    timeoutMs: 35,
    retryBaseDelayMs: 5,
    retryJitterMs: 0,
    logger,
    sleepFn: async (ms) => sleepCalls.push(ms),
    client: {
      models: {
        generateContent: async ({ model, config }) => {
          const signal = config.abortSignal;
          observedSignals.push(signal);

          // Attempt 1 hangs until aborted; attempt 2 succeeds immediately
          if (observedSignals.length === 1) {
            return await new Promise((_, reject) => {
              signal.addEventListener('abort', () => {
                const err = new Error('The operation was aborted.');
                err.name = 'AbortError';
                reject(err);
              });
            });
          }

          return {
            text: 'Succeeded after timed-out attempt 1 was aborted cleanly.',
            modelVersion: model,
          };
        },
      },
    },
  });

  const result = await askCopilotAI({ message: 'Timeout recovery check' });

  assert.equal(observedSignals.length, 2);
  assert.equal(observedSignals[0].aborted, true, 'First attempt signal must be aborted on timeout');
  assert.equal(observedSignals[1].aborted, false, 'Second attempt signal must remain un-aborted');
  assert.equal(sleepCalls.length, 1);
  assert.equal(result.source, 'gemini');
  assert.match(result.reply, /Succeeded after timed-out attempt 1/);
  assert.match(logger.entries[0].msg, /TIMEOUT/);
});

test('TEST F: Gemini model is unavailable (HTTP 404) -> clear diagnostic, no retry, activates fallback', async () => {
  let attempts = 0;
  const sleepCalls = [];
  const logger = createMockLogger();

  setGeminiTestOverrides({
    forceApiKeyConfigured: true,
    retryBaseDelayMs: 10,
    retryJitterMs: 0,
    logger,
    sleepFn: async (ms) => sleepCalls.push(ms),
    client: {
      models: {
        generateContent: async () => {
          attempts += 1;
          throw makeApiError(
            404,
            '{"error":{"code":404,"message":"This model models/gemini-2.5-flash is no longer available to new users."}}'
          );
        },
      },
    },
  });

  const result = await askCopilotAI({ message: 'Model 404 check' });

  assert.equal(attempts, 1);
  assert.equal(sleepCalls.length, 0);
  assert.equal(result.source, 'fallback');
  assert.equal(result.fallbackReason, 'MODEL_NOT_FOUND');
  assert.equal(logger.entries.length, 1);
  assert.match(logger.entries[0].msg, /MODEL_NOT_FOUND/);
  assert.match(logger.entries[0].msg, /"httpStatus":404/);
  assert.match(logger.entries[0].msg, /"fallbackActivated":true/);
});

test('TEST G: Frontend receives Gemini response -> displays GEMINI AI', () => {
  const normalized = normalizeCopilotResponse({
    reply: 'Live thermal match analysis from Gemini.',
    suggestedPrompts: ['Ask more'],
    source: 'gemini',
    model: DEFAULT_GEMINI_MODEL,
    modelVer: `${DEFAULT_GEMINI_MODEL} · LIVE`,
  });

  assert.equal(normalized.source, 'gemini');
  assert.equal(normalized.model, DEFAULT_GEMINI_MODEL);

  const badge = getCopilotSourceBadge({
    role: 'assistant',
    content: normalized.reply,
    source: normalized.source,
    model: normalized.model,
  });

  assert.ok(badge);
  assert.equal(badge.source, 'gemini');
  assert.equal(badge.label, 'GEMINI AI');
  assert.match(badge.displayText, /^GEMINI AI/);
  assert.doesNotMatch(badge.displayText, /DETERMINISTIC ENGINE/);
});

test('TEST H: Frontend receives fallback response -> displays DETERMINISTIC ENGINE', () => {
  const normalized = normalizeCopilotResponse({
    reply: 'Deterministic calculation output.',
    suggestedPrompts: ['Ask more'],
    source: 'fallback',
  });

  assert.equal(normalized.source, 'fallback');
  assert.equal(normalized.model, null);

  const badge = getCopilotSourceBadge({
    role: 'assistant',
    content: normalized.reply,
    source: normalized.source,
    model: normalized.model,
  });

  assert.ok(badge);
  assert.equal(badge.source, 'fallback');
  assert.equal(badge.label, 'DETERMINISTIC ENGINE');
  assert.equal(badge.displayText, 'DETERMINISTIC ENGINE');
  assert.doesNotMatch(badge.displayText, /GEMINI AI/);

  // Guard: missing/unknown source must NEVER fabricate GEMINI AI
  const missingSource = normalizeCopilotResponse({ reply: 'Some reply' });
  assert.equal(missingSource.source, 'fallback');
  assert.equal(getCopilotSourceBadge({ role: 'assistant', source: missingSource.source }).label, 'DETERMINISTIC ENGINE');
});

test('429 Retry-After parsing & centralized retry across Rationale and JobCompat', async () => {
  assert.equal(parseRetryAfterMs('2', ''), 2000);
  assert.equal(parseRetryAfterMs(null, '{"retryDelay": "1.5s"}'), 1500);
  assert.equal(
    sanitizeDiagnosticMessage('Failed https://example.com?key=AIzaSySecret1234567890'),
    'Failed https://example.com?key=[REDACTED]'
  );

  // 1) Transient 429 with Retry-After succeeds on attempt 2 for Matchmaker Rationale
  let ratAttempts = 0;
  const sleepCalls = [];
  setGeminiTestOverrides({
    forceApiKeyConfigured: true,
    retryBaseDelayMs: 10,
    retryMaxDelayMs: 5000,
    retryJitterMs: 0,
    logger: createMockLogger(),
    sleepFn: async (ms) => sleepCalls.push(ms),
    client: {
      models: {
        generateContent: async ({ model }) => {
          ratAttempts += 1;
          if (ratAttempts === 1) {
            throw makeApiError(429, 'Too many requests, try again shortly', { retryAfter: '0.2' });
          }
          return {
            text: 'Gemini thermal rationale: +6°C supply headroom keeps pipe loss at 7.4%.',
            modelVersion: model,
          };
        },
      },
    },
  });

  const rat = await generateMatchRationaleAI({
    facility: { name: 'Potomac District Energy', type: 'District Heating', city: 'Sterling, VA', inletC: 58, heatDemandMW: 1.11, distanceKm: 2.4 },
    supplyTempC: 64,
    flowLps: 28.6,
  });
  assert.equal(ratAttempts, 2);
  assert.equal(sleepCalls[0], 200);
  assert.equal(rat.source, 'gemini');
  resetGeminiTestOverrides();

  // 2) Job Compatibility uses centralized retry & parses JSON
  let jobAttempts = 0;
  setGeminiTestOverrides({
    forceApiKeyConfigured: true,
    retryBaseDelayMs: 5,
    retryJitterMs: 0,
    logger: createMockLogger(),
    sleepFn: async () => {},
    client: {
      models: {
        generateContent: async ({ model }) => {
          jobAttempts += 1;
          return {
            text: '```json\n{"extractedSkills":["EPA 608 Universal","Hydronic systems"],"summary":"Strong hydronic background."}\n```',
            modelVersion: model,
          };
        },
      },
    },
  });

  const compat = await analyzeJobCompatibilityAI({
    fileName: 'Resume.pdf',
    resumeText: 'Experienced in EPA 608 Universal and hydronic loop commissioning.',
    currentSkills: [],
    jobs: [],
  });
  assert.equal(jobAttempts, 1);
  assert.equal(compat.source, 'gemini');
  assert.ok(compat.extractedSkills.includes('EPA 608 Universal'));
});
