import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import { KpiCard } from '../components/widgets/KpiCard';
import { CarbonCard } from '../components/widgets/CarbonCard';
import { HeatInMotion } from '../components/widgets/HeatInMotion';
import { PipelineTable } from '../components/widgets/PipelineTable';
import { ThermalAreaChart } from '../components/charts/ThermalAreaChart';
import { CarbonCertificateModal } from '../components/modals/CarbonCertificateModal';
import { getImpactData } from '../services/impactService';
import { KPI_DATA_BY_RANGE } from '../data/kpis';
import { INITIAL_PIPELINE_FEED } from '../data/timeseries';
import { exportExecutiveCsvReport } from '../utils/download';
import { formatUtcTime } from '../utils/format';
import { useInterval } from '../hooks/useInterval';
import { useToast } from '../context/ToastContext';
import { useScrollReveal } from '../hooks/useScrollReveal';
import {
  Download,
  Flame,
  Calendar,
  ChevronDown,
  Activity,
  Check,
  TrendingUp,
  Cpu,
  BarChart3,
  Leaf,
} from 'lucide-react';
import clsx from 'clsx';

export function Dashboard() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [dateRange, setDateRange] = useState('30d'); // '7d' | '30d' | '90d'
  const [isRangeMenuOpen, setIsRangeMenuOpen] = useState(false);
  const [isGraphModalOpen, setIsGraphModalOpen] = useState(false);
  const [isCarbonModalOpen, setIsCarbonModalOpen] = useState(false);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [syncedTime, setSyncedTime] = useState(() => formatUtcTime());
  const [impact, setImpact] = useState(null);
  const [isLoadingImpact, setIsLoadingImpact] = useState(true);

  useScrollReveal([dateRange, isLoadingImpact]);

  useEffect(() => {
    let mounted = true;
    setIsLoadingImpact(true);
    getImpactData(dateRange)
      .then((res) => {
        if (mounted) setImpact(res);
      })
      .catch((err) => {
        if (mounted) addToast(err.message || 'Failed to load live impact metrics', 'error');
      })
      .finally(() => {
        if (mounted) setIsLoadingImpact(false);
      });
    return () => {
      mounted = false;
    };
  }, [dateRange, addToast]);

  // Live updating clock
  useInterval(() => {
    setSyncedTime(formatUtcTime());
  }, 1000);

  const kpis = impact?.kpis || KPI_DATA_BY_RANGE[dateRange] || KPI_DATA_BY_RANGE['30d'];
  const pipelineFeed = impact?.pipelineFeed || INITIAL_PIPELINE_FEED;

  const handleExport = () => {
    exportExecutiveCsvReport(
      {
        thermalRecapturedMWh: kpis.thermalRecaptured.value,
        co2AvoidedTonnes: kpis.co2Avoided.value,
        activeContracts: kpis.activeTrades.value,
        hardwareSavedUSD: kpis.hardwareSaved.value * 1000,
      },
      pipelineFeed
    );
    addToast('Executive performance CSV report generated and downloaded', 'success');
  };

  const rangeOptions = [
    { id: '7d', label: 'Last 7 days (25 Oct – 31 Oct 2026)' },
    { id: '30d', label: 'Last 30 days (02 Oct – 31 Oct 2026)' },
    { id: '90d', label: 'Last 90 days (01 Aug – 31 Oct 2026)' },
  ];

  return (
    <div className="space-y-5 md:space-y-6 animate-in fade-in duration-200">
      {/* Page Header Hero: Editorial H1 (Cormorant Garamond) + Hover-Reveal Description + Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-1">
        <div className="group space-y-1.5 max-w-2xl cursor-default" tabIndex={0}>
          <span className="micro-label">NOVA THERMAL NETWORK · BASHOV REGION</span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-normal text-tprimary tracking-[-0.01em] leading-[1.12]">
            Reclaim Every Megawatt.
          </h1>
          <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] group-focus-within:grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out delay-1000 group-hover:delay-0 group-focus-within:delay-0">
            <p className="overflow-hidden text-xs sm:text-sm text-tsecondary leading-relaxed opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-300 ease-out delay-1000 group-hover:delay-0 group-focus-within:delay-0">
              From hyperscale compute to regional district heating — connecting thermal energy, circular AI hardware, and verified green infrastructure technicians.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 w-full sm:w-auto">
          <Button
            variant="secondary"
            size="md"
            onClick={handleExport}
            icon={Download}
            className="w-full sm:w-auto justify-center"
          >
            Export report
          </Button>

          <Button
            variant="primary"
            size="md"
            onClick={() => navigate('/matchmaker')}
            icon={Flame}
            className="w-full sm:w-auto justify-center"
          >
            Find a thermal match
          </Button>
        </div>
      </div>

      {/* Sub-Header Bar: Network Performance + Date Range Pill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border-subtle">
        <div className="flex items-center gap-3">
          <h2 className="text-xs sm:text-sm font-semibold text-tprimary tracking-[0.02em]">
            Network performance
          </h2>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-pill text-[10px] font-mono font-medium bg-sustainability-tint text-sustainability border border-sustainability/30">
            <span className="w-1.5 h-1.5 rounded-full bg-sustainability" />
            {impact?.facilitiesOnline || 18} facilities online
          </span>
        </div>

        {/* Date Range Selector Pill with Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsRangeMenuOpen(!isRangeMenuOpen)}
            className="flex items-center justify-between sm:justify-start gap-2 px-3 py-1.5 rounded-pill bg-card border border-stone-hairline hover:border-border-strong text-xs font-mono text-tprimary transition-colors focus-ring shadow-soft w-full sm:w-auto"
          >
            <Calendar className="w-3.5 h-3.5 text-thermal" />
            <span>{kpis.rangeLabel}</span>
            <ChevronDown className="w-3.5 h-3.5 text-tmuted" />
          </button>

          {isRangeMenuOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-card border border-border-strong rounded-[3px] shadow-soft-dark z-30 p-1.5 animate-in fade-in zoom-in-95 duration-100 text-xs">
              <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-tmuted border-b border-border-subtle mb-1">
                SELECT REPORTING PERIOD
              </div>
              <div className="space-y-0.5">
                {rangeOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setDateRange(opt.id);
                      setIsRangeMenuOpen(false);
                      addToast(`Reporting window updated: ${opt.label}`, 'info');
                    }}
                    className={clsx(
                      'w-full flex items-center justify-between px-3 py-2 rounded-[2px] text-left transition-colors',
                      dateRange === opt.id
                        ? 'bg-card-raised text-thermal font-semibold'
                        : 'hover:bg-card-raised text-tprimary'
                    )}
                  >
                    <span>{opt.label}</span>
                    {dateRange === opt.id && <Check className="w-3.5 h-3.5 text-thermal" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4 Hero KPI Cards with scroll reveal */}
      {isLoadingImpact && !impact ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <Skeleton className="h-32 w-full rounded-[3px]" />
          <Skeleton className="h-32 w-full rounded-[3px]" />
          <Skeleton className="h-32 w-full rounded-[3px]" />
          <Skeleton className="h-32 w-full rounded-[3px]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 reveal-on-scroll">
          <KpiCard
            label="THERMAL ENERGY RECAPTURED"
            icon={Flame}
            value={kpis.thermalRecaptured.value}
            unit={kpis.thermalRecaptured.unit}
            delta={kpis.thermalRecaptured.delta}
            deltaText={kpis.thermalRecaptured.deltaText}
            isPositive={kpis.thermalRecaptured.isPositive}
            sparkline={kpis.thermalRecaptured.sparkline}
            accent="thermal"
          />

          <KpiCard
            label="CO₂E AVOIDED"
            icon={TrendingUp}
            value={kpis.co2Avoided.value}
            unit={kpis.co2Avoided.unit}
            delta={kpis.co2Avoided.delta}
            deltaText={kpis.co2Avoided.deltaText}
            isPositive={kpis.co2Avoided.isPositive}
            sparkline={kpis.co2Avoided.sparkline}
            accent="sustainability"
            decimals={1}
          />

          <KpiCard
            label="ACTIVE THERMAL TRADES"
            icon={Activity}
            value={kpis.activeTrades.value}
            unit={kpis.activeTrades.unit}
            delta={kpis.activeTrades.delta}
            deltaText={kpis.activeTrades.deltaText}
            isPositive={kpis.activeTrades.isPositive}
            sparkline={kpis.activeTrades.sparkline}
            accent="thermal"
          />

          <KpiCard
            label="HARDWARE VALUE SAVED"
            icon={Cpu}
            value={kpis.hardwareSaved.value}
            prefix="$"
            unit="k"
            delta={kpis.hardwareSaved.delta}
            deltaText={kpis.hardwareSaved.deltaText}
            isPositive={kpis.hardwareSaved.isPositive}
            sparkline={kpis.hardwareSaved.sparkline}
            accent="sustainability"
            decimals={1}
          />
        </div>
      )}

      {/* Compact Action Strip for Recovery Curve Graph & Emission Offset Validation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 px-4 rounded-card bg-card border border-border-subtle">
        <div className="flex items-center gap-2">
          <span className="micro-label">DETAILED ANALYTICS & VALIDATION</span>
          <span className="hidden md:inline text-xs text-tmuted">
            — Open thermodynamic curve or carbon offset breakdown
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsGraphModalOpen(true)}
            icon={BarChart3}
            className="w-full sm:w-auto justify-center"
          >
            Recovery curve graph
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsCarbonModalOpen(true)}
            icon={Leaf}
            className="w-full sm:w-auto justify-center"
          >
            Emission offset validation
          </Button>
        </div>
      </div>

      {/* Bottom Row: Heat In Motion (Fluid Visualizer) + Pipeline Activity Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 reveal-on-scroll">
        <HeatInMotion />
        <PipelineTable />
      </div>

      {/* Recovery Curve Graph Modal */}
      <Modal
        isOpen={isGraphModalOpen}
        onClose={() => setIsGraphModalOpen(false)}
        title="Thermodynamic Recovery Curve"
        subtitle="Recaptured server coolant heat flow vs. verified off-taker hydronic demand"
        size="xl"
        ariaLabel="Thermodynamic Recovery Curve"
      >
        <ThermalAreaChart
          activeRange={dateRange}
          onRangeChange={(r) => setDateRange(r)}
        />
      </Modal>

      {/* Emission Offset Validation Modal */}
      <Modal
        isOpen={isCarbonModalOpen}
        onClose={() => setIsCarbonModalOpen(false)}
        title="Emission Offset Validation"
        subtitle="Lower carbon. Lasting value."
        size="md"
        ariaLabel="Emission Offset Validation"
      >
        <CarbonCard
          inModal
          onOpenCertificate={() => {
            setIsCarbonModalOpen(false);
            setIsCertModalOpen(true);
          }}
        />
      </Modal>

      {/* EPA Carbon Certificate Modal */}
      <CarbonCertificateModal
        isOpen={isCertModalOpen}
        onClose={() => setIsCertModalOpen(false)}
        carbonData={impact?.carbon}
      />
    </div>
  );
}
