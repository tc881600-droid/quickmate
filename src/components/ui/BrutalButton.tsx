import React from 'react';
import { Link, LinkProps } from 'react-router-dom';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface BrutalButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  active?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#0A0A0A] text-[#F5F4F0] border-[#0A0A0A] dark:bg-[#F4F4F0] dark:text-[#0B0B0C] dark:border-[#F4F4F0] hover:bg-[#FF3B1D] hover:border-[#0A0A0A] hover:text-white dark:hover:bg-[#FF3B1D] dark:hover:text-white dark:hover:border-[#FF3B1D] brutal-shadow-sm',
  accent:
    'bg-[#FF3B1D] text-white border-[#0A0A0A] dark:border-[#FF3B1D] hover:bg-[#E02E12] brutal-shadow-sm',
  secondary:
    'bg-white text-[#0A0A0A] border-[#0A0A0A] dark:bg-[#141416] dark:text-[#F4F4F0] dark:border-[#34343B] hover:bg-[#EAE8E1] dark:hover:bg-[#1E1E24] brutal-shadow-sm',
  ghost:
    'bg-transparent text-[#0A0A0A] border-transparent dark:text-[#F4F4F0] hover:bg-[#EAE8E1] dark:hover:bg-[#1C1C20]',
  danger:
    'bg-white text-[#DC2626] border-[#DC2626] dark:bg-[#141416] dark:text-[#F87171] dark:border-[#F87171] hover:bg-[#DC2626] hover:text-white',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs min-h-[34px] gap-1.5',
  md: 'px-4 py-2 text-sm min-h-[40px] gap-2',
  lg: 'px-5 py-2.5 text-sm min-h-[44px] gap-2',
};

function getButtonClasses(variant: ButtonVariant, size: ButtonSize, active?: boolean, className = '') {
  return [
    'inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 border-[1.5px] rounded-[8px] cursor-pointer select-none brutal-interactive',
    'disabled:opacity-45 disabled:pointer-events-none',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    active ? 'ring-2 ring-[#FF3B1D] ring-offset-1 dark:ring-offset-[#0B0B0C]' : '',
    className,
  ].join(' ');
}

export function BrutalButton({
  variant = 'secondary',
  size = 'md',
  icon,
  active,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}: BrutalButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={getButtonClasses(variant, size, active, className)}
      {...rest}
    >
      {icon && <span className="shrink-0 inline-flex items-center">{icon}</span>}
      {children}
    </button>
  );
}

interface BrutalLinkButtonProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
}

export function BrutalLinkButton({
  variant = 'secondary',
  size = 'md',
  icon,
  className = '',
  children,
  ...rest
}: BrutalLinkButtonProps) {
  return (
    <Link className={getButtonClasses(variant, size, false, className)} {...rest}>
      {icon && <span className="shrink-0 inline-flex items-center">{icon}</span>}
      {children}
    </Link>
  );
}
