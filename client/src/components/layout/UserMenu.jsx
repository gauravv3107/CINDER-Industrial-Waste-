/**
 * @module UserMenu
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Header user menu wired to AuthContext with role display, quick demo role switching, and Sign In/Out.
 */
import React, { useState, useRef, useEffect } from 'react';
import { LogOut, LogIn, RefreshCw, ChevronDown } from 'lucide-react';
import { useAuth, ROLE_LABELS } from '../../context/AuthContext';
import clsx from 'clsx';

export function UserMenu({ className = '' }) {
  const { user, isAuthenticated, openAuthModal, loginAsDemo, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isAuthenticated || !user) {
    return (
      <button
        type="button"
        onClick={openAuthModal}
        className={clsx(
          'flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-thermal hover:bg-thermal-hover text-white text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-thermal select-none',
          className
        )}
      >
        <LogIn className="w-3.5 h-3.5" />
        <span>Sign In</span>
      </button>
    );
  }

  const initials =
    user.initials ||
    (user.name || 'CU')
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  return (
    <div ref={containerRef} className={clsx('relative', className)}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-full bg-card border border-border-subtle hover:border-border-strong transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-thermal select-none"
        aria-label="User account menu"
      >
        <div className="w-6 h-6 rounded-full bg-thermal/20 text-thermal font-mono font-bold text-xs flex items-center justify-center shrink-0">
          {initials}
        </div>
        <div className="hidden md:flex flex-col items-start leading-none">
          <span className="text-xs font-medium text-tprimary">{user.name}</span>
          <span className="text-[9px] font-mono text-emerald-500 uppercase">{user.role}</span>
        </div>
        <ChevronDown className="w-3 h-3 text-tmuted" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-60 bg-card border border-border-strong rounded-card shadow-2xl z-50 p-1.5 animate-in fade-in zoom-in-95 duration-100 text-xs">
          <div className="px-3 py-2.5 border-b border-border-subtle mb-1">
            <div className="font-semibold text-tprimary">{user.name}</div>
            <div className="text-[11px] text-tmuted font-mono truncate">{user.email}</div>
            <div className="text-[10px] text-emerald-500 font-mono mt-1">
              Role: {ROLE_LABELS[user.role] || user.role}
            </div>
          </div>

          <div className="px-2 py-1.5 space-y-1">
            <div className="micro-label px-1">QUICK SWITCH DEMO ROLE</div>
            {['operator', 'buyer', 'technician'].map((role) => (
              <button
                key={role}
                type="button"
                disabled={user.role === role}
                onClick={async () => {
                  setIsOpen(false);
                  await loginAsDemo(role);
                }}
                className={clsx(
                  'w-full flex items-center justify-between px-2.5 py-1.5 rounded-element text-left transition-colors',
                  user.role === role
                    ? 'bg-card-raised text-thermal font-semibold cursor-default'
                    : 'hover:bg-card-raised text-tsecondary hover:text-tprimary'
                )}
              >
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-3 h-3" />
                  <span>{ROLE_LABELS[role]}</span>
                </span>
                {user.role === role && <span className="font-mono text-[9px]">ACTIVE</span>}
              </button>
            ))}
          </div>

          <div className="border-t border-border-subtle mt-1 pt-1">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                logout();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-element hover:bg-rose-500/10 text-rose-500 transition-colors text-left font-medium"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
