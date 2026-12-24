// =====================================================================
// NEYIMA ATHLETIC - GOOGLE IDENTITY SERVICES (SOLO SI HAY CLIENT ID REAL)
// No renderiza ningún botón simulado si VITE_GOOGLE_CLIENT_ID no existe
// =====================================================================

import React, { useEffect, useRef, useState } from 'react';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdentityApi {
  accounts?: {
    id?: {
      initialize: (config: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
      }) => void;
      renderButton: (
        parent: HTMLElement,
        options: {
          type?: 'standard' | 'icon';
          theme?: 'outline' | 'filled_blue' | 'filled_black';
          size?: 'large' | 'medium' | 'small';
          shape?: 'rectangular' | 'pill' | 'circle' | 'square';
          text?: 'signin_with' | 'signup_with' | 'continue_with';
          locale?: string;
          width?: number;
        }
      ) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityApi;
  }
}

export interface GoogleAuthButtonProps {
  esModoOscuro: boolean;
  onCredential: (idToken: string) => void;
  onError: (mensaje: string) => void;
}

const GOOGLE_CLIENT_ID = (
  (import.meta.env?.VITE_GOOGLE_CLIENT_ID as string | undefined) || ''
).trim();

export const GoogleAuthButton: React.FC<GoogleAuthButtonProps> = ({
  esModoOscuro,
  onCredential,
  onError,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    let cancelado = false;

    const inicializarGoogle = () => {
      if (cancelado || !window.google?.accounts?.id || !containerRef.current) return;

      containerRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          if (response.credential) {
            onCredential(response.credential);
          } else {
            onError('No se recibió el token de verificación de Google.');
          }
        },
      });

      const ancho = Math.min(400, Math.max(280, containerRef.current.clientWidth || 360));
      window.google.accounts.id.renderButton(containerRef.current, {
        type: 'standard',
        theme: esModoOscuro ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'rectangular',
        text: 'continue_with',
        locale: 'es',
        width: ancho,
      });
      setListo(true);
    };

    if (window.google?.accounts?.id) {
      inicializarGoogle();
      return;
    }

    const scriptExistente = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );

    if (scriptExistente) {
      scriptExistente.addEventListener('load', inicializarGoogle);
      return () => {
        cancelado = true;
        scriptExistente.removeEventListener('load', inicializarGoogle);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = inicializarGoogle;
    script.onerror = () => {
      if (!cancelado) {
        onError('No se pudo cargar Google Identity Services. Ingresá con tu correo y contraseña.');
      }
    };
    document.head.appendChild(script);

    return () => {
      cancelado = true;
    };
  }, [esModoOscuro, onCredential, onError]);

  if (!GOOGLE_CLIENT_ID) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="relative flex items-center justify-center">
        <div className="border-t border-[var(--bord)] w-full" />
        <span className="bg-[var(--bg)] px-3 text-xs font-bold text-[var(--mut)] uppercase tracking-wider absolute">
          o continuá con
        </span>
      </div>

      <div
        ref={containerRef}
        className={`w-full flex justify-center min-h-[44px] transition-opacity ${
          listo ? 'opacity-100' : 'opacity-60'
        }`}
      />
    </div>
  );
};
