import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-amberfit-500 text-obsidian-950 font-bold hover:bg-amberfit-400 active:scale-[0.98] shadow-sm shadow-amberfit-500/20',
  secondary:
    'bg-obsidian-800 text-slate-100 font-semibold border border-white/10 hover:bg-obsidian-700 active:scale-[0.98]',
  ghost:
    'bg-transparent text-slate-300 font-medium hover:bg-white/5 hover:text-white active:scale-[0.98]',
  danger:
    'bg-red-500/15 text-red-300 font-semibold border border-red-500/30 hover:bg-red-500/25 active:scale-[0.98]',
  success:
    'bg-emeraldset-500 text-obsidian-950 font-bold hover:bg-emeraldset-400 active:scale-[0.98]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-3.5 text-sm rounded-xl',
  md: 'min-h-[46px] px-4 text-sm rounded-xl',
  lg: 'min-h-[52px] px-5 text-base rounded-2xl',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  fullWidth = false,
  className = '',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      disabled={disabled}
      className={[
        'inline-flex items-center justify-center gap-2 transition-all duration-150 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amberfit-400/70 disabled:opacity-45 disabled:pointer-events-none',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
