// =====================================================================
// NEYIMA ATHLETIC PERFORMANCE OS - PANTALLA DE LOGIN AUTENTICADO
// Fiel a maquetas loginb-claro / loginb-oscuro, sin selector de rol
// =====================================================================

import React, { useCallback, useState } from 'react';
import { useTraining } from '../../context/TrainingContext';
import { NeyimaLogo } from '../ui/NeyimaLogo';
import { Button } from '../ui/Button';
import { AlertBanner } from '../ui/AlertBanner';
import type { StatusType } from '../ui/IndicatorStatus';
import { IconInterface } from '../ui/icons/IconInterface';
import { LoginBrandPanel } from './LoginBrandPanel';
import { PasswordInput } from './PasswordInput';
import { GoogleAuthButton } from './GoogleAuthButton';
import { RegisterForm } from './RegisterForm';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface LoginViewProps {
  esModoOscuro: boolean;
  onAlternarTema: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  esModoOscuro,
  onAlternarTema,
}) => {
  const { iniciarSesionConCredenciales, iniciarSesionConGoogle } = useTraining();
  const [modo, setModo] = useState<'LOGIN' | 'REGISTRO'>('LOGIN');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [cargando, setCargando] = useState<boolean>(false);
  const [errores, setErrores] = useState<{ email?: string; password?: string }>({});
  const [alerta, setAlerta] = useState<{ status: StatusType; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nuevosErrores: { email?: string; password?: string } = {};

    if (!email.trim()) {
      nuevosErrores.email = 'Ingresá tu correo electrónico.';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      nuevosErrores.email = 'Ingresá un correo electrónico válido.';
    }

    if (!password) {
      nuevosErrores.password = 'Ingresá tu contraseña.';
    }

    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      setAlerta(null);
      return;
    }

    setAlerta(null);
    setCargando(true);
    const resultado = await iniciarSesionConCredenciales(email.trim(), password);
    setCargando(false);

    if (!resultado.ok) {
      setAlerta({
        status: 'bad',
        message: resultado.error || 'Correo o contraseña incorrectos.',
      });
    }
  };

  const handleGoogleCredential = useCallback(
    async (idToken: string) => {
      setAlerta(null);
      setCargando(true);
      const resultado = await iniciarSesionConGoogle(idToken);
      setCargando(false);
      if (!resultado.ok) {
        setAlerta({
          status: 'bad',
          message: resultado.error || 'No fue posible iniciar sesión con Google.',
        });
      }
    },
    [iniciarSesionConGoogle]
  );

  const handleGoogleError = useCallback((mensaje: string) => {
    setAlerta({ status: 'warn', message: mensaje });
  }, []);

  return (
    <div className="min-h-[100dvh] w-full flex flex-col lg:flex-row bg-[var(--bg)] text-[var(--txt)] transition-colors">
      {/* Columna Izquierda: Formulario de acceso (safe-area aplicado aquí, nunca sobre el panel derecho) */}
      <main className="flex-1 lg:flex-none w-full lg:w-[47%] lg:min-w-[460px] lg:max-w-[640px] shrink-0 flex flex-col justify-between px-6 sm:px-10 lg:px-14 xl:px-20 pb-8 safe-area-pt lg:pt-10">
        {/* Cabecera de marca + cambio rápido de tema */}
        <header className="w-full max-w-[440px] mx-auto flex items-center justify-between gap-3 pt-2 lg:pt-0">
          <NeyimaLogo size="md" variant="emblema" subtitle="Alto rendimiento" />
          <button
            type="button"
            onClick={onAlternarTema}
            aria-label={esModoOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={esModoOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-[var(--bord)] bg-[var(--surf)] text-[var(--txt)] hover:bg-[var(--okbg)]/60 transition cursor-pointer"
          >
            <IconInterface
              name={esModoOscuro ? 'sun' : 'moon'}
              size={18}
              strokeWidth={2.2}
              aria-hidden="true"
            />
          </button>
        </header>

        {/* Cuerpo central del formulario */}
        <div className="w-full max-w-[440px] mx-auto my-auto py-8 sm:py-10">
          {modo === 'REGISTRO' ? (
            <RegisterForm onVolverLogin={() => setModo('LOGIN')} />
          ) : (
            <div className="space-y-6">
              <div>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--txt)] tracking-[-0.025em] leading-tight">
                  Bienvenido de nuevo
                </h1>
                <p className="text-base text-[var(--mut)] font-medium mt-2 leading-relaxed">
                  Ingresá con tu cuenta para abrir tu panel de entrenamiento.
                </p>
              </div>

              {alerta && (
                <AlertBanner
                  status={alerta.status}
                  message={alerta.message}
                  onClose={() => setAlerta(null)}
                />
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="space-y-1.5">
                  <label htmlFor="correo" className="block text-sm font-bold text-[var(--txt)]">
                    Correo electrónico
                  </label>
                  <input
                    id="correo"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    disabled={cargando}
                    value={email}
                    aria-invalid={Boolean(errores.email)}
                    aria-describedby={errores.email ? 'correo-error' : undefined}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errores.email) setErrores((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder="nombre@correo.com"
                    className={`w-full min-h-[48px] rounded-xl border-2 bg-[var(--surf)] px-3.5 py-2.5 text-base text-[var(--txt)] placeholder-[var(--mut)] focus:outline-none transition disabled:opacity-60 ${
                      errores.email
                        ? 'border-[var(--estado-bad-texto)] focus:border-[var(--estado-bad-texto)]'
                        : 'border-[var(--field)] focus:border-[var(--focus)]'
                    }`}
                  />
                  {errores.email && (
                    <span
                      id="correo-error"
                      role="alert"
                      className="flex items-center gap-1.5 text-xs font-bold text-[var(--estado-bad-texto)]"
                    >
                      <IconInterface name="alert" size={14} strokeWidth={2.2} aria-hidden="true" />
                      <span>{errores.email}</span>
                    </span>
                  )}
                </div>

                <div>
                  <PasswordInput
                    id="password"
                    label="Contraseña"
                    value={password}
                    disabled={cargando}
                    autoComplete="current-password"
                    error={errores.password}
                    onChange={(val) => {
                      setPassword(val);
                      if (errores.password) setErrores((prev) => ({ ...prev, password: undefined }));
                    }}
                  />
                  <div className="flex justify-end pt-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setAlerta({
                          status: 'proc',
                          message:
                            'Si olvidaste tu contraseña, solicitá a tu Coach el restablecimiento o un nuevo acceso desde tu perfil.',
                        })
                      }
                      className="text-sm font-bold text-[var(--link)] hover:underline underline-offset-4 py-1 cursor-pointer"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={cargando}
                  aria-busy={cargando}
                  className="font-extrabold text-base min-h-[52px]"
                >
                  {cargando ? 'Verificando acceso...' : 'Ingresar'}
                </Button>
              </form>

              <GoogleAuthButton
                esModoOscuro={esModoOscuro}
                onCredential={handleGoogleCredential}
                onError={handleGoogleError}
              />

              <p className="text-sm text-[var(--mut)] text-center flex items-center justify-center flex-wrap gap-1.5 pt-1">
                <span>¿Primera vez en NEYIMA?</span>
                <button
                  type="button"
                  onClick={() => {
                    setAlerta(null);
                    setErrores({});
                    setModo('REGISTRO');
                  }}
                  className="font-bold text-[var(--link)] underline underline-offset-4 hover:opacity-80 cursor-pointer"
                >
                  Creá tu cuenta
                </button>
              </p>
            </div>
          )}
        </div>

        {/* Pie institucional discreto */}
        <footer className="w-full max-w-[440px] mx-auto text-xs text-[var(--mut)] text-center">
          NEYIMA Athletic Performance OS
        </footer>
      </main>

      {/* Columna Derecha: Panel editorial de marca a altura y ancho completos */}
      <LoginBrandPanel />
    </div>
  );
};
