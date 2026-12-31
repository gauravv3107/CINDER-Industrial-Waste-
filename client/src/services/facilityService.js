/**
 * @module FacilityService
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description REST service for Thermal Exchanges ($geoNear spatial queries and CRUD) with optional offline fallback.
 */
import { http, MOCK_FALLBACK_ENABLED, notifyOfflineFallback } from '../api/http';
import { FACILITIES } from '../data/facilities';
import { scoreFacility } from '../utils/thermo';

export async function getFacilities({
  siteId = 'ASH-01',
  supplyTempC = 64,
  flowLps = 28.6,
  maxDistanceKm = 10,
  sortBy = 'fit',
  search = '',
} = {}) {
  try {
    const params = new URLSearchParams({
      siteId,
      supplyTempC: String(supplyTempC),
      flowLps: String(flowLps),
      maxDistanceKm: String(maxDistanceKm),
      sortBy,
      ...(search ? { search } : {}),
    });
    return await http.get(`/exchanges?${params.toString()}`, { skipAuthRedirect: true });
  } catch (err) {
    if (err.isNetworkError && MOCK_FALLBACK_ENABLED) {
      notifyOfflineFallback();
      const scored = FACILITIES.map((fac) => {
        const s = scoreFacility(fac, supplyTempC, flowLps, maxDistanceKm);
        return {
          ...fac,
          matchPct: s.overallScore,
          isCompatible: s.isCompatible,
          subscores: s.subscores,
          estimatedLossPct: s.estimatedLossPct,
          deliveredMW: s.deliveredMW,
        };
      })
        .filter((fac) => fac.distanceKm <= maxDistanceKm)
        .filter((fac) =>
          !search
            ? true
            : fac.name.toLowerCase().includes(search.toLowerCase()) ||
              fac.city.toLowerCase().includes(search.toLowerCase())
        );

      scored.sort((a, b) => {
        if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
        if (sortBy === 'offtake') return b.offtakeRatePerMWh - a.offtakeRatePerMWh;
        if (sortBy === 'demand') return b.heatDemandMW - a.heatDemandMW;
        return b.matchPct - a.matchPct;
      });

      return { facilities: scored, totalCount: scored.length, offlineFallback: true };
    }
    throw err;
  }
}

export async function getFacilityById(id, siteId = 'ASH-01') {
  try {
    const res = await http.get(`/exchanges/${encodeURIComponent(id)}?siteId=${encodeURIComponent(siteId)}`, {
      skipAuthRedirect: true,
    });
    return res.facility || res.exchange;
  } catch (err) {
    if (err.isNetworkError && MOCK_FALLBACK_ENABLED) {
      notifyOfflineFallback();
      return FACILITIES.find((f) => f.id === id) || null;
    }
    throw err;
  }
}

export async function createExchange(payload) {
  return http.post('/exchanges', payload);
}

export async function updateExchange(id, payload) {
  return http.put(`/exchanges/${encodeURIComponent(id)}`, payload);
}

export async function deleteExchange(id) {
  return http.delete(`/exchanges/${encodeURIComponent(id)}`);
}

export async function requestExchangeIntro(id, payload = {}) {
  return http.post(`/exchanges/${encodeURIComponent(id)}/intro`, payload);
}

export async function getConnectionRequests() {
  return http.get('/exchanges/requests');
}

export async function reviewConnectionRequest(reqId, status) {
  return http.patch(`/exchanges/requests/${encodeURIComponent(reqId)}`, { status });
}
