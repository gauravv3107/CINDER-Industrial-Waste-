/**
 * @module RationaleService
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Calls server Gemini AI rationale endpoint with automatic deterministic fallback.
 */
import { http, MOCK_FALLBACK_ENABLED, notifyOfflineFallback } from '../api/http';

export async function getMatchRationale(facility, supplyTempC = 64, flowLps = 28.6, capacityMW = 1.2) {
  try {
    return await http.post(
      '/ai/rationale',
      {
        facilityId: facility.id,
        facility,
        supplyTempC,
        flowLps,
        capacityMW,
      },
      { skipAuthRedirect: true }
    );
  } catch (err) {
    if (err.isNetworkError && MOCK_FALLBACK_ENABLED) {
      notifyOfflineFallback();
      const lossPct = facility.estimatedLossPct || 7.4;
      const deliveredMW = facility.deliveredMW || Number((capacityMW * (1 - lossPct / 100)).toFixed(2));
      const sub = facility.subscores || { temp: 98, distance: 94, continuity: 96, capacity: 93 };
      return {
        rationale: `Your ${supplyTempC}°C supply meets ${facility.name}'s ${facility.inletC}°C inlet requirement with a short, insulated pipe route (${facility.distanceKm} km) and consistent heat demand (${facility.heatDemandMW} MW).`,
        confidence: 'High data confidence',
        modelVer: 'THERMAL MODEL v2.4 (OFFLINE)',
        subscores: [
          { label: 'Temperature compatibility', score: sub.temp, weight: '48% weight', weightPct: 48 },
          { label: 'Connection distance', score: sub.distance, weight: '25% weight', weightPct: 25 },
          { label: 'Demand continuity', score: sub.continuity, weight: '20% weight', weightPct: 20 },
          { label: 'Capacity alignment', score: sub.capacity, weight: '15% weight', weightPct: 15 },
        ],
        lossPct,
        deliveredMW,
        inputs: {
          sourceTemp: `${supplyTempC}°C`,
          facilityInlet: `${facility.inletC}°C`,
          distance: `${facility.distanceKm} km`,
          flowRate: `${flowLps} L/s`,
          usableDeltaT: '10°C usable drop',
          pipeSpecification: facility.pipeCorridor || 'Insulated DN150 hydronic trunk',
          groundTempBaseline: '15°C soil ambient',
        },
        source: 'fallback',
      };
    }
    throw err;
  }
}
