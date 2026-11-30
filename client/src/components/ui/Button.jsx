import React from 'react';
import clsx from 'clsx';
import { Loader2 } from 'lucide-react';

export function Button({
  children,
  variant = 'primary', // 'primary' | 'secondary' | 'outline' | 'ghost' | 'sage'
  size = 'md', // 'sm' | 'md' | 'lg'
  isLoading = false,
  disabled = false,
  icon: Icon,
  iconRight: IconRight,
  className = '',
  type = 'button',
  onClick,
  ...props
}) {
  const baseClasses =
    'inline-flex items-center justify-center font-medium tracking-[0.02em] transition-all duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none focus-visible:ring-1 focus-visible:ring-thermal focus-visible:ring-offset-1 focus-visible:ring-offset-canvas disabled:opacity-40 disabled:pointer-events-none select-none rounded-[3px]';

  const sizeClasses = {
    sm: 'text-xs px-3 py-1.5 min-h-[34px] gap-1.5',
    md: 'text-xs sm:text-sm px-4 py-2 min-h-[40px] gap-2',
    lg: 'text-sm sm:text-base px-5 py-2.5 min-h-[44px] gap-2.5',
  }[size];

  // Opposite-color hover transition: Terracotta (#B85D3B) inverts to Slate-Sage (#4A6B61) on hover
  const variantClasses = {
    primary:
      'bg-thermal text-white border border-transparent hover:bg-sustainability hover:border-sustainability hover:-translate-y-0.5 shadow-sm active:translate-y-0',
    sage:
      'bg-sustainability text-white border border-transparent hover:bg-thermal hover:border-thermal hover:-translate-y-0.5 shadow-sm active:translate-y-0',
    secondary:
      'bg-card text-tprimary border border-border-subtle hover:bg-card-raised hover:border-border-strong hover:text-thermal hover:-translate-y-0.5 shadow-sm active:translate-y-0',
    outline:
      'border border-border-subtle bg-transparent text-tprimary hover:bg-card hover:border-thermal hover:text-thermal hover:-translate-y-0.5 active:translate-y-0',
    ghost:
      'text-tsecondary hover:text-tprimary hover:bg-card hover:-translate-y-0.5 active:translate-y-0',
  }[variant] || 'bg-thermal text-white hover:bg-sustainability';

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      onClick={onClick}
      className={clsx(baseClasses, sizeClasses, variantClasses, className)}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-current" />
      ) : Icon ? (
        <Icon className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5" />
      ) : null}
      <span>{children}</span>
      {!isLoading && IconRight ? (
        <IconRight className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
      ) : null}
    </button>
  );
}
