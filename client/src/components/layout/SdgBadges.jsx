/**
 * @module SdgBadges
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Compact UN SDG 7, 9, 12, and 13 indicator badges with accessible tooltips.
 */
import React from 'react';

const SDG_ITEMS = [
  {
    code: '7',
    label: 'SDG 7: Affordable & Clean Energy — Data center waste heat recovery for district networks',
    bg: 'bg-amber-400 text-slate-950',
  },
  {
    code: '9',
    label: 'SDG 9: Industry, Innovation & Infrastructure — Circular thermal and compute infrastructure',
    bg: 'bg-orange-500 text-white',
  },
  {
    code: '12',
    label: 'SDG 12: Responsible Consumption & Production — Refurbished GPU and cooling hardware reuse',
    bg: 'bg-amber-600 text-white',
  },
  {
    code: '13',
    label: 'SDG 13: Climate Action — Verified tCO2e emissions avoided via thermal displacement',
    bg: 'bg-emerald-700 text-white',
  },
];

export function SdgBadges({ className = '' }) {
  return (
    <div className={`flex items-center gap-1 ${className}`} aria-label="UN Sustainable Development Goals">
      {SDG_ITEMS.map((sdg) => (
        <span
          key={sdg.code}
          title={sdg.label}
          aria-label={sdg.label}
          tabIndex={0}
          className={`inline-flex items-center justify-center w-5 h-5 rounded text-[10px] font-mono font-bold select-none cursor-help focus:outline-none focus-visible:ring-2 focus-visible:ring-thermal ${sdg.bg}`}
        >
          {sdg.code}
        </span>
      ))}
    </div>
  );
}
