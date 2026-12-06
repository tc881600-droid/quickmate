import React from 'react';

interface BrutalCardProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  subtle?: boolean;
  padded?: boolean;
}

export function BrutalCard({
  children,
  className = '',
  interactive = false,
  subtle = false,
  padded = true,
}: BrutalCardProps) {
  return (
    <div
      className={[
        'border-[1.5px] rounded-[10px] border-[#0A0A0A] dark:border-[#2E2E34]',
        subtle
          ? 'bg-[#EAE8E1] dark:bg-[#141416]'
          : 'bg-white dark:bg-[#141416]',
        interactive ? 'brutal-shadow brutal-interactive' : '',
        padded ? 'p-5' : '',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  );
}
