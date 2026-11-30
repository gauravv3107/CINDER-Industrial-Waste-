import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Logo } from '../illustrations/Logo';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';
import { GlobalSearch } from './GlobalSearch';
import { ThemeToggle } from './ThemeToggle';
import { NotificationBell } from './NotificationBell';
import { UserMenu } from './UserMenu';
import { SdgBadges } from './SdgBadges';
import { Menu, X, LayoutDashboard, Flame, Cpu, Briefcase } from 'lucide-react';
import clsx from 'clsx';

export function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    { to: '/matchmaker', label: 'Thermal matchmaker', icon: Flame },
    { to: '/marketplace', label: 'Hardware marketplace', icon: Cpu },
    { to: '/jobs', label: 'Green jobs', icon: Briefcase, badge: '24' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-card/95 backdrop-blur-md border-b border-border-subtle transition-colors duration-150">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
        {/* Left: Mobile hamburger + Logo & Workspace Switcher */}
        <div className="flex items-center gap-2.5 sm:gap-6 shrink-0">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden flex items-center justify-center w-11 h-11 rounded-[3px] border border-border-subtle bg-card hover:bg-card-raised text-tprimary transition-colors focus-ring"
            aria-label={isMobileMenuOpen ? 'Close mobile menu' : 'Open mobile menu'}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5 text-thermal" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/" className="focus-ring rounded-[3px] py-1">
            <Logo size="md" />
          </Link>

          <div className="hidden lg:block h-4 w-px bg-border-subtle" />

          <WorkspaceSwitcher className="hidden sm:block" />
        </div>

        {/* Center / Right: Global Search, SDG Badges, Theme Toggle, Bell, User */}
        <div className="flex items-center gap-2 sm:gap-3">
          <GlobalSearch />

          <SdgBadges className="hidden xl:flex" />

          <div className="h-4 w-px bg-border-subtle hidden sm:block" />

          <ThemeToggle />

          <NotificationBell />

          <UserMenu />
        </div>
      </div>

      {/* Mobile Architectural Slide-Down Drawer Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-b border-border-strong bg-card-raised/95 backdrop-blur-lg px-4 py-4 space-y-3 shadow-soft animate-in slide-in-from-top-2 duration-200">
          <div className="pb-2 border-b border-border-subtle">
            <span className="micro-label">NAVIGATION</span>
          </div>
          <div className="space-y-1">
            {navLinks.map((item) => {
              const isActive = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={clsx(
                    'flex items-center justify-between px-3.5 py-3 min-h-[44px] rounded-[3px] text-xs font-medium transition-colors',
                    isActive
                      ? 'bg-thermal-tint text-thermal font-semibold border border-thermal/30'
                      : 'text-tprimary hover:bg-card'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={clsx('w-4 h-4', isActive ? 'text-thermal' : 'text-tmuted')} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-pill bg-card border border-border-subtle text-tmuted">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>

          <div className="pt-2 border-t border-border-subtle flex flex-col gap-2.5">
            <span className="micro-label">SOURCE SITE TELEMETRY</span>
            <WorkspaceSwitcher className="w-full" />
            <div className="pt-2">
              <SdgBadges className="flex flex-wrap gap-2" />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
