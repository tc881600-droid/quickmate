import React from 'react';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel = 'Mode selector',
  className = '',
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center border-[1.5px] rounded-[8px] border-[#0A0A0A] dark:border-[#34343B] bg-[#EAE8E1] dark:bg-[#141416] p-0.5 gap-0.5 ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={[
              'px-3 py-1.5 text-xs font-semibold rounded-[6px] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-120 min-h-[32px]',
              active
                ? 'bg-[#0A0A0A] text-[#F5F4F0] dark:bg-[#F4F4F0] dark:text-[#0B0B0C]'
                : 'text-[#52524E] dark:text-[#A1A19A] hover:text-[#0A0A0A] dark:hover:text-[#F4F4F0]',
            ].join(' ')}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
