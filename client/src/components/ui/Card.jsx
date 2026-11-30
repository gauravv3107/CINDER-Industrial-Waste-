import React from 'react';
import clsx from 'clsx';

export function Card({
  children,
  className = '',
  variant = 'default', // 'default' | 'raised' | 'tinted-amber' | 'tinted-mint' | 'outline' | 'ash'
  padding = 'default', // 'none' | 'sm' | 'default' | 'lg'
  onClick,
  ...props
}) {
  const variantClasses = {
    default: 'bg-card border border-border-subtle shadow-soft',
    raised: 'bg-card-raised border border-border-strong shadow-soft',
    ash: 'bg-ash-surface border border-stone-hairline text-tprimary shadow-soft',
    'tinted-amber':
      'bg-thermal-tint border border-thermal/30 text-tprimary',
    'tinted-mint':
      'bg-sustainability-tint border border-sustainability/30 text-tprimary',
    outline:
      'bg-transparent border border-border-subtle',
  }[variant] || 'bg-card border border-border-subtle shadow-soft';

  const paddingClasses = {
    none: 'p-0',
    sm: 'p-3 sm:p-4',
    default: 'p-4 sm:p-5 md:p-6',
    lg: 'p-5 sm:p-6 md:p-8',
  }[padding];

  return (
    <div
      onClick={onClick}
      className={clsx(
        'rounded-[3px] transition-all duration-200 z-10 relative',
        variantClasses,
        paddingClasses,
        onClick && 'cursor-pointer hover-editorial-lift',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
