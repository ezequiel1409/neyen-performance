// =====================================================================
// NEYIMA ATHLETIC - CAMPO DE CONTRASEÑA ACCESIBLE CON VER / OCULTAR
// =====================================================================

import React, { useState } from 'react';
import { IconInterface } from '../ui/icons/IconInterface';

export interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  error?: string;
  helperText?: string;
  disabled?: boolean;
  labelRight?: React.ReactNode;
}

export const PasswordInput: React.FC<PasswordInputProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder = 'Tu contraseña',
  autoComplete = 'current-password',
  error,
  helperText,
  disabled = false,
  labelRight,
}) => {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-bold text-[var(--txt)]">
          {label}
        </label>
        {labelRight}
      </div>

      <div className="relative flex items-center">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full min-h-[48px] rounded-xl border-2 bg-[var(--surf)] pl-3.5 pr-12 py-2.5 text-base text-[var(--txt)] placeholder-[var(--mut)] focus:outline-none transition disabled:opacity-60 ${
            error
              ? 'border-[var(--estado-bad-texto)] focus:border-[var(--estado-bad-texto)]'
              : 'border-[var(--field)] focus:border-[var(--focus)]'
          }`}
        />

        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          className="absolute right-1 inline-flex items-center justify-center w-11 h-11 rounded-lg text-[var(--mut)] hover:text-[var(--txt)] hover:bg-[var(--bg)]/60 transition cursor-pointer disabled:opacity-50"
        >
          <IconInterface
            name={visible ? 'eye-off' : 'eye'}
            size={18}
            strokeWidth={2.2}
            aria-hidden="true"
          />
        </button>
      </div>

      {helperText && !error && (
        <p id={helperId} className="text-xs text-[var(--mut)] leading-relaxed">
          {helperText}
        </p>
      )}

      {error && (
        <span
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-xs font-bold text-[var(--estado-bad-texto)]"
        >
          <IconInterface name="alert" size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>{error}</span>
        </span>
      )}
    </div>
  );
};
