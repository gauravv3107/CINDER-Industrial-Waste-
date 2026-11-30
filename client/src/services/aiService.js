/**
 * @module AIService
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Client REST wrapper for CINDER Copilot conversational AI endpoint.
 */
import { http, MOCK_FALLBACK_ENABLED } from '../api/http';
import { normalizeCopilotResponse } from '../utils/aiSource';

export async function askCopilot({ message, history = [], context = {} }) {
  try {
    const raw = await http.post('/ai/copilot', { message, history: history.slice(-10), context }, { skipAuthRedirect: true });
    return normalizeCopilotResponse(raw);
  } catch (err) {
    if (err.isNetworkError && MOCK_FALLBACK_ENABLED) {
      return normalizeCopilotResponse({
        reply: `Offline demo mode: From ${context.activeSite?.name || 'ASH-01'} (${context.supplyTempC || 64}°C), Potomac District Energy (2.4 km) achieves 96% thermodynamic alignment with 7.4% pipe loss.`,
        suggestedPrompts: [
          'Explain Potomac District Energy delta-T fit',
          'How is pipeline thermal loss calculated?',
          'Which hardware lots have the steepest discount?',
        ],
        source: 'fallback',
      });
    }
    throw err;
  }
}
