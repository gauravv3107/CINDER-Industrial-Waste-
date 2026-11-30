import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useWorkspace } from '../../context/WorkspaceContext';
import { SdgBadges } from './SdgBadges';
import { Logo } from '../illustrations/Logo';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { ShieldCheck, FileText, Lock, Cookie, ExternalLink, Globe, Activity } from 'lucide-react';

export function Footer() {
  const { networkId, regionLabel } = useWorkspace();
  const [legalModal, setLegalModal] = useState(null); // 'terms' | 'privacy' | 'cookies' | null

  return (
    <>
      <footer className="w-full bg-obsidian-footer text-[#A8A7A0] border-t border-[#262624] mt-auto select-none transition-colors duration-150 z-20 relative">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-12 border-b border-[#262624]">
            {/* Column 1: Brand & Operational Telemetry */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Logo size="md" />
              </div>
              <p className="text-xs leading-relaxed text-[#75746E] max-w-sm">
                Thermodynamic marketplace & circular AI hardware platform bridging hyperscale compute with regional district heating networks across {regionLabel}.
              </p>
              <div className="pt-2">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-pill bg-[#1C1C1A] border border-[#2D2D29] text-[11px] font-mono text-[#D4D3CB]">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="tracking-[0.06em]">All systems operational</span>
                </div>
              </div>
              <div className="text-[10px] font-mono text-[#575652] space-y-1">
                <div>NETWORK NODE: {networkId}</div>
                <div>STANDARD: EN 13941 / ASHRAE TC 9.9</div>
              </div>
            </div>

            {/* Column 2: Platform Links */}
            <div className="space-y-3">
              <span className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#D4D3CB] font-semibold block">
                PLATFORM
              </span>
              <ul className="space-y-2 text-xs">
                <li>
                  <Link to="/matchmaker" className="hover:text-thermal transition-colors flex items-center gap-1.5">
                    <span>Thermal Matchmaker</span>
                    <span className="font-mono text-[9px] text-[#575652]">ΔT</span>
                  </Link>
                </li>
                <li>
                  <Link to="/marketplace" className="hover:text-thermal transition-colors flex items-center gap-1.5">
                    <span>Circular Hardware Exchange</span>
                  </Link>
                </li>
                <li>
                  <Link to="/jobs" className="hover:text-thermal transition-colors flex items-center gap-1.5">
                    <span>Green Infrastructure Jobs</span>
                    <span className="font-mono text-[9px] px-1.5 py-0.2 rounded-pill bg-[#242421] text-emerald-400">24</span>
                  </Link>
                </li>
                <li>
                  <a href="#carbon-methodology" onClick={(e) => { e.preventDefault(); setLegalModal('methodology'); }} className="hover:text-thermal transition-colors">
                    Avoided Emissions Registry
                  </a>
                </li>
                <li>
                  <a href="#district-corridors" onClick={(e) => { e.preventDefault(); setLegalModal('corridors'); }} className="hover:text-thermal transition-colors">
                    Hydronic Corridor Maps
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 3: Governance & UN SDGs */}
            <div className="space-y-3">
              <span className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#D4D3CB] font-semibold block">
                GOVERNANCE & SDGs
              </span>
              <p className="text-xs text-[#75746E] leading-relaxed">
                Directly aligned with United Nations Sustainable Development Goals for industrial heat reclamation.
              </p>
              <div className="pt-1">
                <SdgBadges className="flex flex-wrap gap-1.5" />
              </div>
              <ul className="space-y-1.5 text-[11px] text-[#75746E] pt-2 font-mono">
                <li>• SDG 7: Affordable & Clean Energy</li>
                <li>• SDG 9: Industry, Innovation & Infrastructure</li>
                <li>• SDG 11: Sustainable Cities & Communities</li>
                <li>• SDG 12: Responsible Consumption</li>
              </ul>
            </div>

            {/* Column 4: Legal, Compliance & Working Modals */}
            <div className="space-y-3">
              <span className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#D4D3CB] font-semibold block">
                LEGAL & TERMS
              </span>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('terms')}
                    className="hover:text-[#F3F2EE] transition-colors flex items-center gap-1.5 text-left"
                  >
                    <FileText className="w-3.5 h-3.5 text-thermal" />
                    <span>Terms of Service</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacy')}
                    className="hover:text-[#F3F2EE] transition-colors flex items-center gap-1.5 text-left"
                  >
                    <Lock className="w-3.5 h-3.5 text-sustainability" />
                    <span>Privacy Policy & Telemetry</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('cookies')}
                    className="hover:text-[#F3F2EE] transition-colors flex items-center gap-1.5 text-left"
                  >
                    <Cookie className="w-3.5 h-3.5 text-amber-500" />
                    <span>Cookie Preferences</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('audit')}
                    className="hover:text-[#F3F2EE] transition-colors flex items-center gap-1.5 text-left"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Verification & Audit Specs</span>
                  </button>
                </li>
              </ul>
              <div className="pt-2 text-[10px] text-[#575652] leading-tight">
                Academic & Industrial Prototype. Thermodynamic models calibrated against EN 13941 and ASHRAE TC 9.9 standards.
              </div>
            </div>
          </div>

          {/* Bottom Bar: Copyright, Latency, Real-World Data Note */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] font-mono text-[#575652]">
            <div className="flex items-center gap-2">
              <span className="text-[#8E8D86] font-semibold">© 2026 CINDER NETWORK</span>
              <span>·</span>
              <span>ALL RIGHTS RESERVED</span>
            </div>

            <div className="flex items-center gap-2">
              <span>HEAT LOSS CALIBRATION: ~0.15–0.30°C/KM</span>
              <span>·</span>
              <span>TELEMETRY TICK: 2,000ms</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Interactive Legal & Terms Modals */}
      <Modal
        isOpen={Boolean(legalModal)}
        onClose={() => setLegalModal(null)}
        title={
          legalModal === 'terms'
            ? 'Terms of Service — CINDER Network'
            : legalModal === 'privacy'
            ? 'Privacy & Industrial Telemetry Policy'
            : legalModal === 'cookies'
            ? 'Cookie & Session Storage Preferences'
            : legalModal === 'methodology'
            ? 'Thermodynamic & Avoided Emissions Methodology'
            : legalModal === 'corridors'
            ? 'Hydronic Corridor Routing Standards'
            : 'Audit & Thermodynamic Verification'
        }
      >
        <div className="space-y-4 text-xs text-tsecondary leading-relaxed max-h-[60vh] overflow-y-auto pr-1">
          {legalModal === 'terms' && (
            <>
              <p>
                <strong>1. Institutional Scope:</strong> The CINDER platform facilitates bilateral thermal energy offtake agreements (PPAs), circular computational hardware procurement, and certified technical workforce dispatch between participating data centers and verified off-takers.
              </p>
              <p>
                <strong>2. Thermodynamic Dispatch & PPA Governance:</strong> All listed supply temperatures (T_supply) and flow capacities (m_dot) represent verified operational limits. Actual heat delivery is subject to pipeline insulation coefficients conforming to EN 13941 standards.
              </p>
              <p>
                <strong>3. Hardware Condition Ratings:</strong> Secondary compute lots listed in the marketplace include authenticated OEM diagnostics, remaining warranty periods, and rigorous carbon avoidance certificates (0.082 tCO2e per kg hardware life extension).
              </p>
            </>
          )}

          {legalModal === 'privacy' && (
            <>
              <p>
                <strong>Industrial Data Confidentiality:</strong> Facility telemetry, Modbus SCADA parameters, and temperature sensor time-series are encrypted using industry-standard AES-256 protocols.
              </p>
              <p>
                <strong>User Profile & Resumes:</strong> Technician skill records, certifications (such as EPA 608 Universal and ASHRAE BCxP), and uploaded job applications are strictly private to designated facility hiring managers.
              </p>
            </>
          )}

          {legalModal === 'cookies' && (
            <>
              <p>
                <strong>Functional Session Storage:</strong> CINDER uses local browser storage exclusively for user authentication tokens, active theme settings, and selected source facility preferences.
              </p>
              <p>
                No third-party cross-site advertising trackers or tracking beacons are loaded or stored.
              </p>
            </>
          )}

          {legalModal === 'methodology' && (
            <>
              <p>
                <strong>Displacement Factor:</strong> Avoided carbon calculations assume regional displacement of baseline natural gas boilers emitting 202 gCO2/kWh_th (0.202 tCO2e/MWh) or PJM territorial displacement factor (0.390 tCO2e/MWh).
              </p>
              <p>
                <strong>Sensible Heat Formula:</strong> Q_MW = m_dot * c_p * ΔT * 10^-6 with water specific heat c_p = 4.184 kJ/(kg·K).
              </p>
            </>
          )}

          {legalModal === 'corridors' && (
            <>
              <p>
                Pre-insulated bonded twin-pipe hydronic corridors (DN100 to DN250) routed along public utility easements, direct trenches, and district heating distribution mains.
              </p>
            </>
          )}

          {legalModal === 'audit' && (
            <>
              <p>
                All continuous thermal deliveries and heat exchange logs are verifiable via calibrated ultrasonic flow meters and dual RTD temperature sensors conforming to ASTM E1112 requirements.
              </p>
            </>
          )}

          <div className="pt-4 border-t border-border-subtle flex justify-end">
            <Button variant="primary" size="sm" onClick={() => setLegalModal(null)}>
              Acknowledge & Close
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
