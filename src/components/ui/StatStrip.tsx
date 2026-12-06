import React from 'react';

export interface StatItem {
  label: string;
  value: string | number;
  accent?: boolean;
}

interface StatStripProps {
  items: StatItem[];
  className?: string;
}

export function StatStrip({ items, className = '' }: StatStripProps) {
  return (
    <div
      className={`grid border-[1.5px] rounded-[10px] overflow-hidden border-[#0A0A0A] dark:border-[#2E2E34] bg-white dark:bg-[#141416] divide-y sm:divide-y-0 sm:divide-x divide-[#0A0A0A]/15 dark:divide-[#2E2E34] ${className}`}
      style={{ gridTemplateColumns: `repeat(auto-fit, minmax(120px, 1fr))` }}
    >
      {items.map((item) => (
        <div key={item.label} className="px-4 py-3 flex flex-col gap-0.5 min-w-0">
          <span className="text-xs text-[#52524E] dark:text-[#A1A19A] truncate">{item.label}</span>
          <span
            className={[
              'font-mono tabular-nums text-lg font-bold truncate',
              item.accent
                ? 'text-[#FF3B1D]'
                : 'text-[#0A0A0A] dark:text-[#F4F4F0]',
            ].join(' ')}
          >
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
