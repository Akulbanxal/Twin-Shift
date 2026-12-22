import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconLeft?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-graphite text-surface border border-graphite hover:bg-vermilion hover:border-vermilion',
  secondary:
    'bg-surface text-graphite border border-warmborder hover:border-graphite hover:bg-porcelain/60',
  ghost:
    'bg-transparent text-graphite/80 border border-transparent hover:text-graphite hover:bg-porcelain',
  danger:
    'bg-vermilion text-surface border border-vermilion hover:bg-graphite hover:border-graphite',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-2.5 py-1.5 text-[11px]',
  md: 'px-4 py-2 text-xs',
  lg: 'px-5 py-2.5 text-xs',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  iconLeft,
  disabled,
  children,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-mono uppercase tracking-wider transition-colors disabled:opacity-45 disabled:pointer-events-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
      ) : iconLeft ? (
        <span aria-hidden="true">{iconLeft}</span>
      ) : null}
      <span>{children}</span>
    </button>
  );
}
