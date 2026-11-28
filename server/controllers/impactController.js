/**
 * @module ImpactController
 * @author Developer 2 (Backend & Database Engineer)
 * @description Aggregates live network impact metrics, KPI time series, carbon data, and active pipeline feed.
 */
import { Exchange } from '../models/Exchange.js';
import { Hardware } from '../models/Hardware.js';
import { Job } from '../models/Job.js';
import { SOURCE_SITES } from '../services/geoService.js';

const BASE_RANGES = {
  '30d': {
    rangeLabel: '02 Oct – 31 Oct 2026',
    subHeader: '30-day active network performance',
    thermalMWh: 1248,
    deltaThermal: '+18.6%',
    sparkThermal: [28, 31, 30, 34, 38, 36, 41, 39, 44, 46, 48, 52],
    sparkCo2: [11.2, 12.1, 11.8, 13.4, 14.8, 14.2, 16.1, 15.3, 17.2, 18.0, 18.8, 20.4],
    hardwareSavedK: 284.6,
    deltaHardware: '+12.4%',
    sparkHardware: [180, 195, 210, 215, 230, 242, 255, 260, 272, 278, 281, 284.6],
    averageMwhPerDay: '41.6 MWh / day',
    gainOverPrevious: '↑ 105.7 MWh over previous period',
  },
  '7d': {
    rangeLabel: '25 Oct – 31 Oct 2026',
    subHeader: '7-day active network performance',
    thermalMWh: 312,
    deltaThermal: '+14.2%',
    sparkThermal: [41, 43, 42, 45, 47, 46, 48],
    sparkCo2: [16.0, 16.8, 16.4, 17.6, 18.3, 18.0, 18.7],
    hardwareSavedK: 71.2,
    deltaHardware: '+9.8%',
    sparkHardware: [62, 64, 66, 68, 69, 70, 71.2],
    averageMwhPerDay: '44.5 MWh / day',
    gainOverPrevious: '↑ 38.6 MWh over previous 7 days',
  },
  '90d': {
    rangeLabel: '01 Aug – 31 Oct 2026',
    subHeader: '90-day active network performance',
    thermalMWh: 3640,
    deltaThermal: '+24.1%',
    sparkThermal: [22, 24, 27, 29, 32, 35, 38, 40, 43, 46, 50, 54],
    sparkCo2: [8.5, 9.4, 10.5, 11.3, 12.5, 13.6, 14.8, 15.6, 16.8, 17.9, 19.5, 21.0],
    hardwareSavedK: 812.4,
    deltaHardware: '+31.5%',
    sparkHardware: [120, 150, 210, 290, 360, 440, 520, 600, 680, 740, 780, 812.4],
    averageMwhPerDay: '40.4 MWh / day',
    gainOverPrevious: '↑ 320.4 MWh over previous 90 days',
  },
};

function buildTimeSeries(range) {
  if (range === '7d') {
    return [
      { date: '25 OCT', fullDate: '25 Oct 2026', recoveredMWh: 43.1, demandMWh: 45.0, efficiencyPct: 96 },
      { date: '26 OCT', fullDate: '26 Oct 2026', recoveredMWh: 44.8, demandMWh: 46.2, efficiencyPct: 97 },
      { date: '27 OCT', fullDate: '27 Oct 2026', recoveredMWh: 46.2, demandMWh: 47.5, efficiencyPct: 97 },
      { date: '28 OCT', fullDate: '28 Oct 2026', recoveredMWh: 45.4, demandMWh: 46.8, efficiencyPct: 97 },
      { date: '29 OCT', fullDate: '29 Oct 2026', recoveredMWh: 47.9, demandMWh: 48.9, efficiencyPct: 98 },
      { date: '30 OCT', fullDate: '30 Oct 2026', recoveredMWh: 48.6, demandMWh: 49.5, efficiencyPct: 98 },
      { date: '31 OCT', fullDate: '31 Oct 2026', recoveredMWh: 51.2, demandMWh: 52.0, efficiencyPct: 98 },
    ];
  }
  if (range === '90d') {
    const points = [];
    const months = ['AUG', 'SEP', 'OCT'];
    for (let m = 0; m < 3; m++) {
      for (let d = 2; d <= 30; d += 3) {
        const dayStr = String(d).padStart(2, '0');
        const recovered = Number((28 + m * 6 + (d / 30) * 5 + Math.sin(d + m) * 2.5).toFixed(1));
        const demand = Number((31 + m * 5.8 + (d / 30) * 4.8 + Math.cos(d) * 2.0).toFixed(1));
        points.push({
          date: `${dayStr} ${months[m]}`,
          fullDate: `${dayStr} ${months[m]} 2026`,
          recoveredMWh: recovered,
          demandMWh: demand,
          efficiencyPct: Math.round((recovered / demand) * 100),
        });
      }
    }
    return points;
  }
  const days = [];
  for (let i = 2; i <= 31; i++) {
    const dayStr = String(i).padStart(2, '0');
    const trend = (i - 2) * 0.42;
    const recovered = Number((35.0 + trend + Math.sin(i * 0.8) * 3.2).toFixed(1));
    const demand = Number((38.0 + trend * 0.95 + Math.cos(i * 1.1) * 2.1).toFixed(1));
    days.push({
      date: `${dayStr} OCT`,
      fullDate: `${dayStr} Oct 2026`,
      recoveredMWh: recovered,
      demandMWh: demand,
      efficiencyPct: Math.round((recovered / demand) * 100),
    });
  }
  return days;
}

export async function getImpactMetrics(req, res, next) {
  try {
    const range = ['7d', '30d', '90d'].includes(req.query.range) ? req.query.range : '30d';
    const [exchanges, hardwareCount, activeJobsCount] = await Promise.all([
      Exchange.find({ isOperational: true }).sort({ createdAt: -1 }).lean(),
      Hardware.countDocuments({ status: 'active' }),
      Job.countDocuments({ status: 'open' }),
    ]);

    const totalMWRecovered = Number(
      exchanges.reduce((sum, ex) => sum + (ex.heatDemandMW || 0), 0).toFixed(2)
    );
    const activeTradesCount = Math.max(exchanges.length + 6, 18);

    const cfg = BASE_RANGES[range];
    const emissionFactor = 0.39;
    const co2AvoidedExact = Number((cfg.thermalMWh * emissionFactor).toFixed(2));
    const co2Avoided = Number(co2AvoidedExact.toFixed(1));

    const kpis = {
      rangeLabel: cfg.rangeLabel,
      subHeader: cfg.subHeader,
      thermalRecaptured: {
        value: cfg.thermalMWh,
        unit: 'MWh',
        delta: cfg.deltaThermal,
        deltaText: `vs. previous ${range}`,
        isPositive: true,
        sparkline: cfg.sparkThermal,
        accent: 'thermal',
      },
      co2Avoided: {
        value: co2Avoided,
        unit: 'tonnes',
        delta: cfg.deltaThermal,
        deltaText: 'displaced boiler emissions',
        isPositive: true,
        sparkline: cfg.sparkCo2,
        accent: 'sustainability',
      },
      activeTrades: {
        value: activeTradesCount,
        unit: 'contracts',
        delta: '+3',
        deltaText: 'new trades this month',
        isPositive: true,
        sparkline: [12, 12, 13, 14, 14, 15, 15, 16, 17, 17, 18, activeTradesCount],
        accent: 'thermal',
      },
      hardwareSaved: {
        value: cfg.hardwareSavedK,
        unit: 'k',
        prefix: '$',
        delta: cfg.deltaHardware,
        deltaText: 'vs. buying new',
        isPositive: true,
        sparkline: cfg.sparkHardware,
        accent: 'sustainability',
      },
      chartSummary: {
        averageMwhPerDay: cfg.averageMwhPerDay,
        gainOverPrevious: cfg.gainOverPrevious,
      },
    };

    const statusMap = {
      Delivering: 'emerald',
      Contracting: 'orange',
      Review: 'slate',
      Open: 'slate',
    };

    const pipelineFeed = exchanges.slice(0, 6).map((ex, i) => ({
      id: ex.slugId || ex._id.toString(),
      utc: `09:${42 - i}:${String(15 + i * 7).padStart(2, '0')}`,
      route: `${ex.sourceSiteCode || 'ASH-01'} → ${ex.name}`,
      source: ex.sourceSiteCode || 'ASH-01',
      destination: ex.name,
      outputMW: ex.heatDemandMW,
      tempSupplyC: Number((ex.inletC + 6).toFixed(1)),
      status: ex.status === 'Open' ? 'Review' : ex.status,
      statusClass: statusMap[ex.status] || 'emerald',
      note: ex.continuityDesc || ex.pipeCorridor,
    }));

    return res.status(200).json({
      range,
      mwRecovered: totalMWRecovered,
      tco2eAvoided: co2Avoided,
      hardwareReused: hardwareCount,
      activeJobs: activeJobsCount,
      facilitiesOnline: activeTradesCount,
      kpis,
      carbon: {
        emissionFactorPerMWh: emissionFactor,
        monthlyThermalRecapturedMWh: cfg.thermalMWh,
        monthlyCo2AvoidedTonnes: co2Avoided,
        monthlyCo2AvoidedTonnesExact: co2AvoidedExact,
        carsEquivalent: Math.round(co2AvoidedExact / 4.3),
        reportingPeriod: cfg.rangeLabel,
        sampleReference: 'CND-VA-2026-10',
        networkFacilityCount: activeTradesCount,
        disclaimer:
          'Illustrative sample only. Not issued, endorsed or validated by the U.S. Environmental Protection Agency (EPA).',
        methodologyFootnote:
          '0.390 tCO₂e / MWh displaced based on regional natural gas boiler fuel displacement factor in PJM interconnection territory.',
      },
      timeseries: buildTimeSeries(range),
      pipelineFeed,
      sourceSites: SOURCE_SITES,
    });
  } catch (err) {
    return next(err);
  }
}
