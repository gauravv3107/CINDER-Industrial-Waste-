import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import { StatusDot } from '../ui/StatusDot';
import { useMatch } from '../../context/MatchContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useInterval } from '../../hooks/useInterval';
import { Activity, Flame, ArrowRight, Gauge } from 'lucide-react';
import clsx from 'clsx';

export function HeatInMotion({ className = '' }) {
  const { flowLps = 28.6, supplyTempC = 64 } = useMatch();
  const { activeSite } = useWorkspace();
  const prefersReduced = useReducedMotion();
  const siteCode = activeSite?.code || activeSite?.id || 'ASH-01';
  const deliveredMw = ((flowLps * 4.184 * 10) / 1000 * 0.925).toFixed(2);

  // Dynamic temperature jitter ±0.3°C every 2s
  const [jitter, setJitter] = useState(0);
  const [lastUpdated, setLastUpdated] = useState('2s ago');
  const [isTabVisible, setIsTabVisible] = useState(true);

  // Monitor document visibility to pause animation when tab is inactive
  useEffect(() => {
    const handleVisibility = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // Safe periodic jitter
  useInterval(() => {
    if (!isTabVisible) return;
    const delta = (Math.random() - 0.5) * 0.6; // -0.3 to +0.3
    setJitter(Number(delta.toFixed(1)));
    setLastUpdated('Just now');
  }, 2000);

  // Calculate speed: faster flow = shorter animation duration
  // At 28.6 L/s, duration = 1.4s
  const animDuration = Math.max(0.6, Math.min(3.0, (28.6 / Math.max(flowLps, 5)) * 1.4));

  const tNode1 = (supplyTempC + jitter).toFixed(1);
  const tNode2 = (supplyTempC - 3.0 + jitter * 0.8).toFixed(1);
  const tNode3 = (supplyTempC - 6.0 + jitter * 0.6).toFixed(1);
  const tReturn = (supplyTempC - 10.0 + jitter * 0.5).toFixed(1);

  const shouldAnimate = !prefersReduced && isTabVisible;

  return (
    <Card className={clsx('flex flex-col justify-between overflow-hidden relative', className)}>
      {/* Top Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[3px] bg-thermal-tint border border-thermal/30 flex items-center justify-center text-thermal">
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <span className="micro-label">LIVE FLUID VELOCITY TELEMETRY</span>
            <h3 className="text-base font-serif font-semibold text-tprimary tracking-tight">
              Heat in motion.
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px] bg-card px-2.5 py-1 rounded-pill border border-border-subtle shadow-soft">
          <StatusDot status="nominal" />
          <span className="text-tsecondary">Live · {lastUpdated}</span>
        </div>
      </div>

      {/* Main Schematic Graphic Area (Opaque Ashy White foreground #F3F2EE) */}
      <div className="bg-ash-surface border border-stone-hairline rounded-[3px] p-4 sm:p-5 my-2 relative select-none shadow-soft">
        {/* Telemetry Flow Badges Top */}
        <div className="flex justify-between items-center text-xs font-mono mb-4 text-tmuted">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-thermal" />
            <span className="text-tprimary font-semibold tabular-nums">{flowLps} L/s SUPPLY</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sustainability" />
            <span className="text-sustainability font-semibold tabular-nums">{deliveredMw} MW DELIVERED</span>
          </div>
        </div>

        {/* 3 Pipeline Nodes + Fluid Loop Vector */}
        <div className="relative py-4">
          <svg
            className="w-full h-28 overflow-visible"
            viewBox="0 0 540 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="pipeHeatGrad" x1="0" y1="0" x2="540" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#B85D3B" />
                <stop offset="50%" stopColor="#D06F4C" />
                <stop offset="100%" stopColor="#C97A59" />
              </linearGradient>
              <linearGradient id="pipeReturnGrad" x1="540" y1="0" x2="0" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#4A6B61" />
                <stop offset="50%" stopColor="#5E8578" />
                <stop offset="100%" stopColor="#3D5950" />
              </linearGradient>
            </defs>

            {/* Top Supply Pipe Tube (Background track) */}
            <path
              d="M 70 30 L 470 30"
              stroke="#DEDCD6"
              strokeWidth="9"
              strokeLinecap="round"
            />

            {/* Top Animated Supply Fluid Pulse (Terracotta #B85D3B) */}
            <path
              d="M 70 30 L 470 30"
              stroke="url(#pipeHeatGrad)"
              strokeWidth="5"
              strokeDasharray="14 12"
              strokeLinecap="round"
              className={shouldAnimate ? 'animate-fluid-flow' : ''}
              style={{
                animationDuration: `${animDuration}s`,
              }}
            />

            {/* Bottom Return Pipe Tube (Background track) */}
            <path
              d="M 470 70 L 70 70"
              stroke="#DEDCD6"
              strokeWidth="7"
              strokeLinecap="round"
            />

            {/* Bottom Animated Return Fluid Pulse (Slate-Sage #4A6B61) */}
            <path
              d="M 470 70 L 70 70"
              stroke="url(#pipeReturnGrad)"
              strokeWidth="3.5"
              strokeDasharray="10 10"
              strokeLinecap="round"
              className={shouldAnimate ? 'animate-fluid-flow' : ''}
              style={{
                animationDuration: `${animDuration * 1.2}s`,
              }}
            />

            {/* Node 1: Active AI Compute Source */}
            <g transform="translate(40, 10)">
              <rect x="0" y="0" width="60" height="80" rx="3" fill="var(--bg-card)" stroke="#B85D3B" strokeWidth="1.5" />
              <text x="30" y="24" textAnchor="middle" fill="var(--text-primary)" fontSize="10" fontWeight="bold" fontFamily="JetBrains Mono">
                {siteCode}
              </text>
              <text x="30" y="38" textAnchor="middle" fill="var(--text-muted)" fontSize="8" fontFamily="Inter" letterSpacing="0.08em">
                AI COMPUTE
              </text>
              <rect x="10" y="48" width="40" height="20" rx="2" fill="#B85D3B" fillOpacity="0.12" />
              <text x="30" y="62" textAnchor="middle" fill="#B85D3B" fontSize="12" fontWeight="bold" fontFamily="JetBrains Mono">
                {tNode1}°C
              </text>
            </g>

            {/* Flow Arrow Mid 1 */}
            <g transform="translate(160, 22)">
              <circle cx="10" cy="8" r="9" fill="var(--bg-card)" stroke="#DEDCD6" strokeWidth="1" />
              <path d="M 7 8 L 13 8 M 10 5 L 13 8 L 10 11" stroke="#B85D3B" strokeWidth="1.5" strokeLinecap="round" />
            </g>

            {/* Node 2: HX-04 Heat Exchanger */}
            <g transform="translate(240, 10)">
              <rect x="0" y="0" width="60" height="80" rx="3" fill="var(--bg-card)" stroke="#C97A59" strokeWidth="1.5" />
              <text x="30" y="24" textAnchor="middle" fill="var(--text-primary)" fontSize="10" fontWeight="bold" fontFamily="JetBrains Mono">
                HX-04
              </text>
              <text x="30" y="38" textAnchor="middle" fill="var(--text-muted)" fontSize="8" fontFamily="Inter" letterSpacing="0.08em">
                SUBSTATION
              </text>
              <rect x="10" y="48" width="40" height="20" rx="2" fill="#C97A59" fillOpacity="0.12" />
              <text x="30" y="62" textAnchor="middle" fill="#C97A59" fontSize="12" fontWeight="bold" fontFamily="JetBrains Mono">
                {tNode2}°C
              </text>
            </g>

            {/* Flow Arrow Mid 2 */}
            <g transform="translate(360, 22)">
              <circle cx="10" cy="8" r="9" fill="var(--bg-card)" stroke="#DEDCD6" strokeWidth="1" />
              <path d="M 7 8 L 13 8 M 10 5 L 13 8 L 10 11" stroke="#4A6B61" strokeWidth="1.5" strokeLinecap="round" />
            </g>

            {/* Node 3: Potomac District Loop Off-taker (Slate-Sage #4A6B61) */}
            <g transform="translate(440, 10)">
              <rect x="0" y="0" width="60" height="80" rx="3" fill="var(--bg-card)" stroke="#4A6B61" strokeWidth="1.5" />
              <text x="30" y="24" textAnchor="middle" fill="var(--text-primary)" fontSize="10" fontWeight="bold" fontFamily="JetBrains Mono">
                POTOMAC
              </text>
              <text x="30" y="38" textAnchor="middle" fill="var(--text-muted)" fontSize="8" fontFamily="Inter" letterSpacing="0.08em">
                DISTRICT LOOP
              </text>
              <rect x="10" y="48" width="40" height="20" rx="2" fill="#4A6B61" fillOpacity="0.12" />
              <text x="30" y="62" textAnchor="middle" fill="#4A6B61" fontSize="12" fontWeight="bold" fontFamily="JetBrains Mono">
                {tNode3}°C
              </text>
            </g>
          </svg>
        </div>

        {/* Return Line Telemetry Label (Slate-Sage) */}
        <div className="flex justify-between items-center text-[11px] font-mono text-tmuted pt-1">
          <span className="text-sustainability font-semibold tabular-nums">RETURN LOOP {tReturn}°C</span>
          <span className="text-[10px]">DN150 INSULATED TRUNK · 2.4 KM</span>
        </div>
      </div>

      {/* Telemetry Status Strip Bottom */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border-subtle text-[11px] font-mono text-tmuted">
        <div className="flex items-center gap-1.5">
          <Gauge className="w-3.5 h-3.5 text-tsecondary" />
          <span className="tabular-nums">ΔT 18.0°C · PRESSURE 3.2 BAR</span>
        </div>
        <div className="text-sustainability font-semibold tracking-wide">
          VALVES OPEN — STABLE
        </div>
      </div>
    </Card>
  );
}
