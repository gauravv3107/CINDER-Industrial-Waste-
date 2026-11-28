/**
 * @module ImpactService
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Fetches live dashboard KPIs, carbon equivalence, time series, pipeline feed, and source sites.
 */
import { http, MOCK_FALLBACK_ENABLED, notifyOfflineFallback } from '../api/http';
import { KPI_DATA_BY_RANGE } from '../data/kpis';
import { CARBON_METRICS } from '../data/carbon';
import { TIME_SERIES_MAP, INITIAL_PIPELINE_FEED } from '../data/timeseries';
import { SOURCE_SITES } from '../data/sourceSites';

export async function getImpactData(range = '30d') {
  try {
    return await http.get(`/impact?range=${encodeURIComponent(range)}`, { skipAuthRedirect: true });
  } catch (err) {
    if (err.isNetworkError && MOCK_FALLBACK_ENABLED) {
      notifyOfflineFallback();
      const kpis = KPI_DATA_BY_RANGE[range] || KPI_DATA_BY_RANGE['30d'];
      return {
        range,
        mwRecovered: 12.16,
        tco2eAvoided: kpis.co2Avoided.value,
        hardwareReused: 24,
        activeJobs: 10,
        facilitiesOnline: kpis.activeTrades.value,
        kpis,
        carbon: CARBON_METRICS,
        timeseries: TIME_SERIES_MAP[range] || TIME_SERIES_MAP['30d'],
        pipelineFeed: INITIAL_PIPELINE_FEED,
        sourceSites: SOURCE_SITES,
        offlineFallback: true,
      };
    }
    throw err;
  }
}
