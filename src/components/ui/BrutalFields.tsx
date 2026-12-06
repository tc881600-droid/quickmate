import React, { useId } from 'react';

interface BaseFieldProps {
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
}

interface BrutalInputProps
  extends BaseFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className'> {
  mono?: boolean;
}

export function BrutalInput({
  label,
  hint,
  error,
  mono = false,
  className = '',
  id,
  ...rest
}: BrutalInputProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="text-xs font-semibold text-[#0A0A0A] dark:text-[#F4F4F0] flex items-center justify-between gap-2"
        >
          <span>{label}</span>
          {hint && (
            <span className="font-normal text-[#52524E] dark:text-[#A1A19A] font-mono tabular-nums">
              {hint}
            </span>
          )}
        </label>
      )}
      <input
        id={fieldId}
        className={[
          'w-full min-h-[40px] px-3 py-2 text-sm bg-white dark:bg-[#0F0F12] text-[#0A0A0A] dark:text-[#F4F4F0]',
          'border-[1.5px] rounded-[8px] border-[#0A0A0A] dark:border-[#34343B] placeholder:text-[#787872] dark:placeholder:text-[#6B6B73]',
          'transition-colors duration-150 focus:border-[#FF3B1D] dark:focus:border-[#FF3B1D]',
          mono ? 'font-mono tabular-nums' : '',
          error ? 'border-[#DC2626] dark:border-[#F87171]' : '',
        ].join(' ')}
        {...rest}
      />
      {error && (
        <p className="text-xs font-medium text-[#DC2626] dark:text-[#F87171]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface BrutalTextareaProps
  extends BaseFieldProps,
    Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> {
  mono?: boolean;
}

export function BrutalTextarea({
  label,
  hint,
  error,
  mono = true,
  className = '',
  id,
  rows = 8,
  ...rest
}: BrutalTextareaProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="text-xs font-semibold text-[#0A0A0A] dark:text-[#F4F4F0] flex items-center justify-between gap-2"
        >
          <span>{label}</span>
          {hint && (
            <span className="font-normal text-[#52524E] dark:text-[#A1A19A] font-mono tabular-nums">
              {hint}
            </span>
          )}
        </label>
      )}
      <textarea
        id={fieldId}
        rows={rows}
        className={[
          'w-full p-3 text-sm leading-relaxed bg-white dark:bg-[#0F0F12] text-[#0A0A0A] dark:text-[#F4F4F0]',
          'border-[1.5px] rounded-[8px] border-[#0A0A0A] dark:border-[#34343B] placeholder:text-[#787872] dark:placeholder:text-[#6B6B73]',
          'resize-y transition-colors duration-150 focus:border-[#FF3B1D] dark:focus:border-[#FF3B1D]',
          mono ? 'font-mono text-[13px]' : '',
          error ? 'border-[#DC2626] dark:border-[#F87171]' : '',
        ].join(' ')}
        {...rest}
      />
      {error && (
        <p className="text-xs font-medium text-[#DC2626] dark:text-[#F87171]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface BrutalSelectProps
  extends BaseFieldProps,
    Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'className'> {
  options: { value: string; label: string }[];
}

export function BrutalSelect({
  label,
  hint,
  options,
  className = '',
  id,
  ...rest
}: BrutalSelectProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="text-xs font-semibold text-[#0A0A0A] dark:text-[#F4F4F0] flex items-center justify-between gap-2"
        >
          <span>{label}</span>
          {hint && <span className="font-normal text-[#52524E] dark:text-[#A1A19A]">{hint}</span>}
        </label>
      )}
      <select
        id={fieldId}
        className="w-full min-h-[40px] px-3 py-2 text-sm bg-white dark:bg-[#0F0F12] text-[#0A0A0A] dark:text-[#F4F4F0] border-[1.5px] rounded-[8px] border-[#0A0A0A] dark:border-[#34343B] cursor-pointer"
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface BrutalSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  className?: string;
}

export function BrutalSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  className = '',
}: BrutalSliderProps) {
  const fieldId = useId();
  const numId = `${fieldId}-num`;
  const clamp = (n: number) => {
    const clamped = Math.min(max, Math.max(min, n));
    const decimals = (String(step).split('.')[1] ?? '').length;
    return Number(clamped.toFixed(decimals));
  };

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={fieldId} className="font-semibold text-[#0A0A0A] dark:text-[#F4F4F0]">
          {label}
        </label>
        <span className="font-mono tabular-nums font-medium text-[#0A0A0A] dark:text-[#F4F4F0]">
          {value}
          {unit}
        </span>
      </div>

      {/* Desktop slider bar */}
      <input
        id={fieldId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="brutal-range hidden md:block w-full"
      />

      {/* Mobile tap stepper (no sliding bar on mobile screens) */}
      <div className="flex md:hidden items-center gap-1.5" data-testid="mobile-stepper">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={value <= min}
          onClick={() => onChange(clamp(value - step))}
          className="w-10 h-10 shrink-0 rounded-[8px] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] bg-white dark:bg-[#141416] text-base font-bold disabled:opacity-40 cursor-pointer"
        >
          −
        </button>
        <input
          id={numId}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (!Number.isNaN(parsed)) onChange(clamp(parsed));
          }}
          className="flex-1 min-w-0 h-10 px-3 text-center font-mono text-sm tabular-nums rounded-[8px] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] bg-white dark:bg-[#0F0F12] text-[#0A0A0A] dark:text-[#F4F4F0]"
        />
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={value >= max}
          onClick={() => onChange(clamp(value + step))}
          className="w-10 h-10 shrink-0 rounded-[8px] border-[1.5px] border-[#0A0A0A] dark:border-[#34343B] bg-white dark:bg-[#141416] text-base font-bold disabled:opacity-40 cursor-pointer"
        >
          +
        </button>
      </div>
    </div>
  );
}

interface BrutalCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}

export function BrutalCheckbox({ label, checked, onChange, className = '' }: BrutalCheckboxProps) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={`inline-flex items-center gap-2.5 text-sm font-medium text-[#0A0A0A] dark:text-[#F4F4F0] cursor-pointer select-none min-h-[36px] ${className}`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-[#FF3B1D] cursor-pointer"
      />
      <span>{label}</span>
    </label>
  );
}
