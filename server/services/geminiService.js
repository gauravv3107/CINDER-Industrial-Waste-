/**
 * @module GeminiService
 * @author Developer 3 (AI, Security & DevOps Engineer)
 * @description Server-side Google Gemini integration with 10-second timeout and automatic deterministic fallback.
 */
import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  buildFallbackRationale,
  buildFallbackJobCompat,
  buildFallbackCopilotReply,
} from './fallbackEngine.js';

const AI_TIMEOUT_MS = 10000;

function getModelInstance() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const modelName = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: modelName });
}

async function generateWithTimeout(model, prompt) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error('Gemini request timed out after 10 seconds'));
    }, AI_TIMEOUT_MS);
  });

  try {
    const result = await Promise.race([model.generateContent(prompt), timeoutPromise]);
    const text = result?.response?.text?.();
    if (!text) throw new Error('Empty Gemini response');
    return text.trim();
  } finally {
    clearTimeout(timeoutId);
  }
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

    const text = await generateWithTimeout(model, prompt);
    return {
      ...baseline,
      rationale: text,
      modelVer: `${process.env.GEMINI_MODEL || 'gemini-2.5-flash'} · LIVE`,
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

    const raw = await generateWithTimeout(model, prompt);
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

    const text = await generateWithTimeout(model, prompt);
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
