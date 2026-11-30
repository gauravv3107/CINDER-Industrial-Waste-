/**
 * @module AiSourceUtils
 * @description Single source of truth for normalizing and labeling AI response provenance in the UI.
 * Never fabricates or hardcodes "GEMINI AI" unless the backend explicitly returned source === 'gemini'.
 */

export function normalizeCopilotResponse(res) {
  const isGemini = Boolean(res && res.source === 'gemini' && typeof res.reply === 'string' && res.reply.trim().length > 0);
  return {
    reply: typeof res?.reply === 'string' ? res.reply : '',
    suggestedPrompts: Array.isArray(res?.suggestedPrompts) ? res.suggestedPrompts : [],
    source: isGemini ? 'gemini' : 'fallback',
    model: isGemini && typeof res.model === 'string' && res.model.trim() ? res.model.trim() : null,
    modelVer: isGemini && typeof res.modelVer === 'string' && res.modelVer.trim() ? res.modelVer.trim() : null,
  };
}

/**
 * Resolves the UI badge label for a Copilot assistant message.
 * - source === 'gemini'   -> 'GEMINI AI' (optionally accompanied by model name)
 * - source === 'fallback' -> 'DETERMINISTIC ENGINE'
 * - source === 'error'    -> 'CONNECTION ERROR'
 * - source === 'system'   -> null (no badge on initial greeting)
 */
export function getCopilotSourceBadge(msg) {
  if (!msg || msg.role === 'user' || !msg.source || msg.source === 'system') {
    return null;
  }

  if (msg.source === 'gemini') {
    const model = typeof msg.model === 'string' && msg.model.trim() ? msg.model.trim() : null;
    return {
      source: 'gemini',
      label: 'GEMINI AI',
      displayText: model ? `GEMINI AI · ${model}` : 'GEMINI AI',
      model,
    };
  }

  if (msg.source === 'error') {
    return {
      source: 'error',
      label: 'CONNECTION ERROR',
      displayText: 'CONNECTION ERROR',
      model: null,
    };
  }

  return {
    source: 'fallback',
    label: 'DETERMINISTIC ENGINE',
    displayText: 'DETERMINISTIC ENGINE',
    model: null,
  };
}
