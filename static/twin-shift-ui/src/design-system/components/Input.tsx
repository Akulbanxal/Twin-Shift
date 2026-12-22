import React from 'react';

interface BaseFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  mono?: boolean;
}

export interface TextInputProps
  extends BaseFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'> {}

export function TextInput({
  id,
  label,
  hint,
  error,
  mono = false,
  className = '',
  ...props
}: TextInputProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-mono text-[11px] uppercase tracking-wider text-graphite/80">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={`w-full px-3 py-2 bg-porcelain border text-sm text-graphite placeholder:text-graphite/40 transition-colors ${
          error ? 'border-vermilion' : 'border-warmborder focus:border-graphite'
        } ${mono ? 'font-mono' : ''} ${className}`}
        {...props}
      />
      {error ? (
        <p id={`${id}-err`} className="text-xs font-mono text-vermilion">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-graphite/60">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface TextAreaProps
  extends BaseFieldProps,
    Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {}

export function TextArea({
  id,
  label,
  hint,
  error,
  mono = false,
  className = '',
  ...props
}: TextAreaProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-mono text-[11px] uppercase tracking-wider text-graphite/80">
        {label}
      </label>
      <textarea
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={`w-full px-3 py-2 bg-porcelain border text-sm text-graphite placeholder:text-graphite/40 transition-colors ${
          error ? 'border-vermilion' : 'border-warmborder focus:border-graphite'
        } ${mono ? 'font-mono' : ''} ${className}`}
        {...props}
      />
      {error ? (
        <p id={`${id}-err`} className="text-xs font-mono text-vermilion">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-graphite/60">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface SelectInputProps
  extends BaseFieldProps,
    Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  options: Array<{ value: string; label: string }>;
}

export function SelectInput({
  id,
  label,
  hint,
  error,
  options,
  className = '',
  ...props
}: SelectInputProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-mono text-[11px] uppercase tracking-wider text-graphite/80">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        className={`w-full px-3 py-2 bg-porcelain border text-sm text-graphite transition-colors ${
          error ? 'border-vermilion' : 'border-warmborder focus:border-graphite'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="text-xs font-mono text-vermilion">{error}</p>
      ) : hint ? (
        <p className="text-xs text-graphite/60">{hint}</p>
      ) : null}
    </div>
  );
}
