import React from 'react';
import clsx from 'clsx';

export function Logo({ className = '', showWordmark = true, size = 'md' }) {
  const iconSizes = {
    sm: 'w-5 h-5',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  }[size];

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-xl',
  }[size];

  return (
    <div className={clsx('inline-flex items-center gap-2.5 select-none shrink-0', className)}>
      {/* 3 ascending vertical bars forming a flame/circuit */}
      <svg
        className={iconSizes}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="flameGrad1" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#9E4D2F" />
            <stop offset="100%" stopColor="#B85D3B" />
          </linearGradient>
          <linearGradient id="flameGrad2" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#B85D3B" />
            <stop offset="100%" stopColor="#D06F4C" />
          </linearGradient>
          <linearGradient id="flameGrad3" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#4A6B61" />
            <stop offset="100%" stopColor="#5E8578" />
          </linearGradient>
        </defs>
        {/* Bar 1: Lower left (Terracotta) */}
        <rect x="3.5" y="13" width="4" height="8.5" rx="1.5" fill="url(#flameGrad1)" />
        {/* Bar 2: Medium center (Warm Terracotta) */}
        <rect x="10" y="7.5" width="4" height="14" rx="1.5" fill="url(#flameGrad2)" />
        {/* Bar 3: Tall right (Slate-Sage) */}
        <rect x="16.5" y="2.5" width="4" height="19" rx="1.5" fill="url(#flameGrad3)" />
      </svg>

      {showWordmark && (
        <span
          className={clsx(
            'font-editorial font-bold tracking-[0.12em] text-tprimary uppercase',
            textSizes
          )}
        >
          CINDER
        </span>
      )}
    </div>
  );
}
