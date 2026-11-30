import React from 'react';
import clsx from 'clsx';

export function Badge({
  children,
  variant = 'neutral', // 'delivering' | 'contracting' | 'review' | 'urgent' | 'bestfit' | 'thermal' | 'sustainability' | 'neutral'
  size = 'sm',
  className = '',
  dot = false,
  dotColor,
}) {
  const sizeClasses = {
    xs: 'text-[9px] px-2 py-0.5 tracking-wider uppercase font-mono',
    sm: 'text-[11px] px-2.5 py-0.5 font-medium',
    md: 'text-xs px-3 py-1 font-medium',
  }[size];

  const variantClasses = {
    delivering:
      'bg-sustainability-tint text-sustainability border border-sustainability/30',
    contracting:
      'bg-thermal-tint text-thermal border border-thermal/30',
    review:
      'bg-card-raised text-tsecondary border border-border-subtle',
    urgent:
      'bg-thermal-tint text-thermal border border-thermal/40',
    bestfit:
      'bg-thermal text-white font-semibold shadow-sm border border-thermal',
    thermal:
      'bg-thermal-tint text-thermal border border-thermal/30',
    sustainability:
      'bg-sustainability-tint text-sustainability border border-sustainability/30',
    neutral:
      'bg-card text-tsecondary border border-border-subtle',
  }[variant] || 'bg-card text-tsecondary border border-border-subtle';

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-pill select-none shrink-0 tracking-[0.02em]',
        sizeClasses,
        variantClasses,
        className
      )}
    >
      {dot && (
        <span
          className={clsx(
            'w-1.5 h-1.5 rounded-full shrink-0',
            dotColor ||
              (variant === 'delivering'
                ? 'bg-emerald-400'
                : variant === 'contracting'
                ? 'bg-orange-400'
                : variant === 'urgent'
                ? 'bg-orange-500 animate-pulse'
                : 'bg-current')
          )}
        />
      )}
      {children}
    </span>
  );
}
