import { Minus, Plus } from 'lucide-react';

interface NumberStepperProps {
  value: number | undefined;
  onChange: (next: number | undefined) => void;
  step?: number;
  min?: number;
  max?: number;
  inputMode?: 'decimal' | 'numeric';
  placeholder?: string;
  ariaLabel: string;
  id?: string;
  compact?: boolean;
}

export function NumberStepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = 9999,
  inputMode = 'numeric',
  placeholder = '0',
  ariaLabel,
  id,
  compact = false,
}: NumberStepperProps) {
  const handleStep = (delta: number) => {
    const base = value ?? 0;
    const raw = Math.round((base + delta) * 100) / 100;
    const clamped = Math.min(max, Math.max(min, raw));
    onChange(clamped);
  };

  return (
    <div className="flex items-center rounded-xl bg-obsidian-950 border border-white/10 overflow-hidden">
      <button
        type="button"
        onClick={() => handleStep(-step)}
        aria-label={`Decrease ${ariaLabel}`}
        className={`${
          compact ? 'min-w-[36px] min-h-[44px]' : 'min-w-[44px] min-h-[44px]'
        } flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 active:bg-white/15 transition-colors`}
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value === undefined ? '' : String(value)}
        onChange={(e) => {
          const raw = e.target.value.trim();
          if (raw === '') {
            onChange(undefined);
            return;
          }
          // Allow partial decimal typing like "3."
          const normalized = raw.replace(',', '.');
          const parsed = Number(normalized);
          if (!Number.isNaN(parsed) && parsed >= min && parsed <= max) {
            onChange(parsed);
          }
        }}
        className="w-full min-w-[42px] bg-transparent text-center font-mono text-base font-semibold text-white tabular-nums focus:outline-none py-2 px-1"
      />
      <button
        type="button"
        onClick={() => handleStep(step)}
        aria-label={`Increase ${ariaLabel}`}
        className={`${
          compact ? 'min-w-[36px] min-h-[44px]' : 'min-w-[44px] min-h-[44px]'
        } flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 active:bg-white/15 transition-colors`}
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
