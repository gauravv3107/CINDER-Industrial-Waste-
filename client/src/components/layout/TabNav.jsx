import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { StatusDot } from '../ui/StatusDot';
import { LayoutDashboard, Flame, Cpu, Briefcase } from 'lucide-react';
import clsx from 'clsx';

export function TabNav() {
  const location = useLocation();

  const navItems = [
    {
      to: '/',
      label: 'Overview',
      icon: LayoutDashboard,
      exact: true,
    },
    {
      to: '/matchmaker',
      label: 'Thermal matchmaker',
      icon: Flame,
    },
    {
      to: '/marketplace',
      label: 'Hardware marketplace',
      icon: Cpu,
    },
    {
      to: '/jobs',
      label: 'Green jobs',
      icon: Briefcase,
      badge: '24',
    },
  ];

  return (
    <nav className="w-full bg-card/60 border-b border-border-subtle transition-colors duration-150">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex items-center justify-between">
        {/* Horizontal scrollable tab buttons */}
        <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar py-1">
          {navItems.map((item) => {
            const isActive = item.exact
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);

            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={clsx(
                  'relative flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs font-medium tracking-[0.03em] rounded-[3px] transition-all duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] select-none shrink-0 group',
                  isActive
                    ? 'text-thermal font-semibold'
                    : 'text-tsecondary hover:text-sustainability hover:bg-card-raised/60 hover:-translate-y-0.5'
                )}
              >
                <Icon
                  className={clsx(
                    'w-3.5 h-3.5 transition-colors',
                    isActive ? 'text-thermal' : 'text-tmuted group-hover:text-sustainability'
                  )}
                />
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={clsx(
                      'font-mono text-[10px] px-1.5 py-0.2 rounded-pill border',
                      isActive
                        ? 'bg-thermal-tint text-thermal border-thermal/30'
                        : 'bg-card-raised text-tmuted border-border-subtle'
                    )}
                  >
                    {item.badge}
                  </span>
                )}

                {/* Animated active underline bar */}
                {isActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-thermal rounded-full" />
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Far Right: Status dot + NETWORK NOMINAL */}
        <div className="hidden md:flex items-center gap-2 pl-4 shrink-0 font-mono text-[10px] text-tmuted select-none">
          <StatusDot status="nominal" />
          <span className="tracking-[0.14em] uppercase text-sustainability font-semibold">
            NETWORK NOMINAL
          </span>
        </div>
      </div>
    </nav>
  );
}
