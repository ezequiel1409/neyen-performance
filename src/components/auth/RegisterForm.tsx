// =====================================================================
// NEYIMA ATHLETIC - FORMULARIO DE REGISTRO LIBRE (COACH / ATLETA)
// =====================================================================

import React, { useState } from 'react';
import { useTraining } from '../../context/TrainingContext';
import { Button } from '../ui/Button';
import { AlertBanner } from '../ui/AlertBanner';
import { IconInterface } from '../ui/icons/IconInterface';
import { PasswordInput } from './PasswordInput';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface RegisterFormProps {
  onVolverLogin: () => void;
}

interface RegisterErrors {
  nombre?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export const RegisterForm: React.FC<RegisterFormProps> = ({ onVolverLogin }) => {
  const { registrarCuenta } = useTraining();
  const [rol, setRol] = useState<'ALUMNO' | 'COACH'>('ALUMNO');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [codigoInvitacion, setCodigoInvitacion] = useState('');
  const [cargando, setCargando] = useState(false);
  const [errores, setErrores] = useState<RegisterErrors>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorServidor(null);
    const nuevos: RegisterErrors = {};

    if (nombre.trim().length < 3) {
      nuevos.nombre = 'Ingresá tu nombre y apellido (mínimo 3 caracteres).';
    }
    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      nuevos.email = 'Ingresá un correo electrónico válido.';
    }
    if (password.length < 8 || !/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(password) || !/\d/.test(password)) {
      nuevos.password = 'Usá al menos 8 caracteres combinando letras y números.';
    }
    if (password !== confirmPassword) {
      nuevos.confirmPassword = 'Las contraseñas no coinciden.';
    }

    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    setCargando(true);
    const res = await registrarCuenta({
      nombre: nombre.trim(),
      email: email.trim(),
      password,
      rol,
      codigoInvitacion: rol === 'ALUMNO' ? codigoInvitacion.trim() || undefined : undefined,
    });
    setCargando(false);

    if (!res.ok) {
      setErrorServidor(res.error || 'No pudimos crear tu cuenta.');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <button
          type="button"
          onClick={onVolverLogin}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--mut)] hover:text-[var(--txt)] transition mb-4 cursor-pointer min-h-[36px]"
        >
          <IconInterface name="back" size={16} strokeWidth={2.2} aria-hidden="true" />
          <span>Volver a iniciar sesión</span>
        </button>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--txt)] tracking-[-0.025em] leading-tight">
          Creá tu cuenta
        </h1>
        <p className="text-base text-[var(--mut)] font-medium mt-2">
          Elegí tu perfil inicial; luego tu sesión recordará automáticamente tu rol.
        </p>
      </div>

      {/* Selección de tipo de cuenta solo durante el alta */}
      <div
        role="group"
        aria-label="Tipo de cuenta a crear"
        className="grid grid-cols-2 gap-2.5"
      >
        <button
          type="button"
          onClick={() => setRol('ALUMNO')}
          aria-pressed={rol === 'ALUMNO'}
          className={`min-h-[48px] rounded-xl px-4 py-2.5 text-sm font-bold border-2 transition cursor-pointer ${
            rol === 'ALUMNO'
              ? 'bg-[var(--navbg)] text-[var(--navon)] border-[var(--navbg)]'
              : 'bg-transparent text-[var(--link)] border-[var(--link)] hover:bg-[var(--surf)]'
          }`}
        >
          Soy Atleta
        </button>
        <button
          type="button"
          onClick={() => setRol('COACH')}
          aria-pressed={rol === 'COACH'}
          className={`min-h-[48px] rounded-xl px-4 py-2.5 text-sm font-bold border-2 transition cursor-pointer ${
            rol === 'COACH'
              ? 'bg-[var(--navbg)] text-[var(--navon)] border-[var(--navbg)]'
              : 'bg-transparent text-[var(--link)] border-[var(--link)] hover:bg-[var(--surf)]'
          }`}
        >
          Soy Coach
        </button>
      </div>

      {errorServidor && (
        <AlertBanner
          status="bad"
          message={errorServidor}
          onClose={() => setErrorServidor(null)}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="reg-nombre" className="block text-sm font-bold text-[var(--txt)]">
            Nombre y apellido
          </label>
          <input
            id="reg-nombre"
            type="text"
            autoComplete="name"
            disabled={cargando}
            value={nombre}
            aria-invalid={Boolean(errores.nombre)}
            onChange={(e) => {
              setNombre(e.target.value);
              if (errores.nombre) setErrores((p) => ({ ...p, nombre: undefined }));
            }}
            placeholder="Ej. Martina Silva"
            className={`w-full min-h-[48px] rounded-xl border-2 bg-[var(--surf)] px-3.5 py-2.5 text-base text-[var(--txt)] placeholder-[var(--mut)] focus:outline-none transition ${
              errores.nombre
                ? 'border-[var(--estado-bad-texto)]'
                : 'border-[var(--field)] focus:border-[var(--focus)]'
            }`}
          />
          {errores.nombre && (
            <span role="alert" className="flex items-center gap-1.5 text-xs font-bold text-[var(--estado-bad-texto)]">
              <IconInterface name="alert" size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>{errores.nombre}</span>
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reg-email" className="block text-sm font-bold text-[var(--txt)]">
            Correo electrónico
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            disabled={cargando}
            value={email}
            aria-invalid={Boolean(errores.email)}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errores.email) setErrores((p) => ({ ...p, email: undefined }));
            }}
            placeholder="nombre@correo.com"
            className={`w-full min-h-[48px] rounded-xl border-2 bg-[var(--surf)] px-3.5 py-2.5 text-base text-[var(--txt)] placeholder-[var(--mut)] focus:outline-none transition ${
              errores.email
                ? 'border-[var(--estado-bad-texto)]'
                : 'border-[var(--field)] focus:border-[var(--focus)]'
            }`}
          />
          {errores.email && (
            <span role="alert" className="flex items-center gap-1.5 text-xs font-bold text-[var(--estado-bad-texto)]">
              <IconInterface name="alert" size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>{errores.email}</span>
            </span>
          )}
        </div>

        <PasswordInput
          id="reg-password"
          label="Contraseña"
          value={password}
          disabled={cargando}
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          helperText="Incluí al menos una letra y un número."
          error={errores.password}
          onChange={(val) => {
            setPassword(val);
            if (errores.password) setErrores((p) => ({ ...p, password: undefined }));
          }}
        />

        <PasswordInput
          id="reg-password-confirm"
          label="Confirmar contraseña"
          value={confirmPassword}
          disabled={cargando}
          autoComplete="new-password"
          placeholder="Repetí tu contraseña"
          error={errores.confirmPassword}
          onChange={(val) => {
            setConfirmPassword(val);
            if (errores.confirmPassword) setErrores((p) => ({ ...p, confirmPassword: undefined }));
          }}
        />

        {rol === 'ALUMNO' && (
          <div className="space-y-1.5">
            <label htmlFor="reg-codigo" className="block text-sm font-bold text-[var(--txt)]">
              Código de invitación del coach{' '}
              <span className="font-medium text-[var(--mut)]">(opcional)</span>
            </label>
            <input
              id="reg-codigo"
              type="text"
              disabled={cargando}
              value={codigoInvitacion}
              onChange={(e) => setCodigoInvitacion(e.target.value.toUpperCase())}
              placeholder="Ej. COACH-NEYIMA-77"
              className="w-full min-h-[48px] rounded-xl border-2 border-[var(--field)] bg-[var(--surf)] px-3.5 py-2.5 text-base font-mono tracking-wider text-[var(--txt)] placeholder-[var(--mut)] placeholder:font-sans placeholder:tracking-normal focus:outline-none focus:border-[var(--focus)] transition"
            />
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          disabled={cargando}
          aria-busy={cargando}
          className="font-extrabold text-base min-h-[52px]"
        >
          {cargando ? 'Creando cuenta...' : 'Crear cuenta y continuar'}
        </Button>
      </form>
    </div>
  );
};
