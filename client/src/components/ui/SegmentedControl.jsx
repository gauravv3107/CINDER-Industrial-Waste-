import React from 'react';
import clsx from 'clsx';

export function SegmentedControl({
  options = [],
  value,
  onChange,
  size = 'md',
  className = '',
}) {
  const sizeClasses = {
    sm: 'p-0.5 text-xs',
    md: 'p-1 text-xs',
    lg: 'p-1 text-sm',
  }[size];

  const itemSizeClasses = {
    sm: 'px-2.5 py-1 rounded-[6px]',
    md: 'px-3 py-1.5 rounded-[8px]',
    lg: 'px-4 py-2 rounded-[8px]',
  }[size];

  return (
    <div
      className={clsx(
        'inline-flex items-center bg-card border border-border-subtle rounded-pill select-none shadow-soft',
        sizeClasses,
        className
      )}
      role="tablist"
    >
      {options.map((opt) => {
        const optVal = typeof opt === 'object' ? opt.value : opt;
        const optLabel = typeof opt === 'object' ? opt.label : opt;
        const optIcon = typeof opt === 'object' ? opt.icon : null;
        const isSelected = value === optVal;

        return (
          <button
            key={optVal}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(optVal)}
            className={clsx(
              'flex items-center justify-center gap-1.5 font-medium transition-all duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
              itemSizeClasses,
              isSelected
                ? 'bg-ash-surface text-thermal font-semibold shadow-sm border border-stone-hairline/80'
                : 'text-tmuted hover:text-tprimary hover:bg-card-raised/60'
            )}
          >
            {optIcon}
            <span>{optLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
