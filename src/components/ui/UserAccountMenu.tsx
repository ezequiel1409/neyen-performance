// =====================================================================
// NEYIMA ATHLETIC - MENÚ DE CUENTA ESTILO TWITTER/X (DROPDOWN DE PERFIL)
// Muestra la identidad autenticada, código del coach y cambio de clave
// =====================================================================

import React, { useEffect, useRef, useState } from 'react';
import { useTraining } from '../../context/TrainingContext';
import { IconInterface } from './icons/IconInterface';
import { ChangePasswordModal } from '../auth/ChangePasswordModal';

interface UserAccountMenuProps {
  esModoOscuro: boolean;
  onAlternarTema: () => void;
  variant?: 'sidebar' | 'compact';
}

function obtenerIniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'NY';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export const UserAccountMenu: React.FC<UserAccountMenuProps> = ({
  esModoOscuro,
  onAlternarTema,
  variant = 'sidebar',
}) => {
  const {
    rolActivo,
    usuarioActual,
    perfilCoach,
    atletaActual,
    usuarioEmail,
    clubes,
    atletas,
    cerrarSesion,
  } = useTraining();
  const [abierto, setAbierto] = useState(false);
  const [modalClaveAbierto, setModalClaveAbierto] = useState(false);
  const [codigoCopiado, setCodigoCopiado] = useState(false);
  const [urlImagenFallida, setUrlImagenFallida] = useState<string | null>(null);
  const contenedorRef = useRef<HTMLDivElement>(null);

  const esCoach = rolActivo === 'COACH';
  const nombreMostrado = usuarioActual?.nombre || (esCoach ? 'Coach NEYIMA' : atletaActual.nombreCompleto);
  const primerNombre = nombreMostrado.split(' ')[0] || (esCoach ? 'Coach' : 'Atleta');
  const subtitulo = esCoach
    ? perfilCoach?.institucion || usuarioEmail
    : atletaActual.identificadorEquipoPerteneciente || 'Personalizado (1 a 1)';

  const fotoCandidata = usuarioActual?.avatarUrl || (!esCoach ? atletaActual.fotoPerfilUrl : undefined);
  const fotoUrl = fotoCandidata && urlImagenFallida !== fotoCandidata ? fotoCandidata : undefined;
  const iniciales = obtenerIniciales(nombreMostrado);

  useEffect(() => {
    if (!abierto) return;

    const handleClickAfuera = (event: MouseEvent) => {
      if (contenedorRef.current && !contenedorRef.current.contains(event.target as Node)) {
        setAbierto(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAbierto(false);
      }
    };

    document.addEventListener('mousedown', handleClickAfuera);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickAfuera);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [abierto]);

  const handleCopiarCodigo = async () => {
    if (!perfilCoach?.codigoInvitacion) return;
    try {
      await navigator.clipboard.writeText(perfilCoach.codigoInvitacion);
      setCodigoCopiado(true);
      setTimeout(() => setCodigoCopiado(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const renderAvatar = (tamano: 'sm' | 'md' | 'lg') => {
    const clasesTamano =
      tamano === 'sm'
        ? 'w-7 h-7 text-xs'
        : tamano === 'lg'
          ? 'w-12 h-12 text-sm'
          : 'w-10 h-10 text-xs';

    if (fotoUrl) {
      return (
        <img
          src={fotoUrl}
          alt={nombreMostrado}
          onError={() => setUrlImagenFallida(fotoUrl)}
          className={`${clasesTamano} rounded-full object-cover shrink-0 border border-[var(--bord)]`}
        />
      );
    }

    return (
      <div
        className={`${clasesTamano} rounded-full bg-[var(--navbg)] text-[var(--navon)] flex items-center justify-center font-extrabold shrink-0`}
        aria-hidden="true"
      >
        {iniciales}
      </div>
    );
  };

  return (
    <>
      <div ref={contenedorRef} className="relative">
        {/* Popover / Dropdown */}
        {abierto && (
          <div
            role="menu"
            aria-label="Menú de cuenta y configuraciones"
            className={`absolute z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--bord)] bg-[var(--surf)] text-[var(--txt)] shadow-xl overflow-hidden ${
              variant === 'sidebar' ? 'bottom-full left-0 mb-2.5' : 'top-full right-0 mt-2'
            }`}
          >
            {/* Cabecera del perfil */}
            <div className="p-4 border-b border-[var(--bord)] space-y-3">
              <div className="flex items-center gap-3">
                {renderAvatar('lg')}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-[var(--txt)] truncate">
                    {nombreMostrado}
                  </p>
                  <p className="text-xs text-[var(--mut)] truncate">{usuarioEmail}</p>
                </div>
              </div>

              {esCoach ? (
                <div className="rounded-xl bg-[var(--bg)] border border-[var(--bord)]/70 p-2.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--mut)] font-semibold">Rol</span>
                    <span className="font-bold text-[var(--txt)]">Preparador Físico</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--mut)] font-semibold">Gestión</span>
                    <span className="font-bold text-[var(--txt)]">
                      {clubes.length} clubes · {atletas.length} atletas
                    </span>
                  </div>
                  {perfilCoach?.codigoInvitacion && (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--bord)]/70">
                      <span className="text-[var(--mut)] font-semibold">Código</span>
                      <button
                        type="button"
                        onClick={() => void handleCopiarCodigo()}
                        className="inline-flex items-center gap-1 font-mono font-bold text-[var(--link)] hover:underline cursor-pointer"
                        title="Copiar código de invitación para atletas"
                      >
                        <span>{codigoCopiado ? 'Copiado' : perfilCoach.codigoInvitacion}</span>
                        <IconInterface name={codigoCopiado ? 'check' : 'copy'} size={13} />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl bg-[var(--bg)] border border-[var(--bord)]/70 p-2.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--mut)] font-semibold">Club</span>
                    <span className="font-bold text-[var(--txt)] truncate text-right">
                      {atletaActual.identificadorEquipoPerteneciente || 'Personalizado (1 a 1)'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--mut)] font-semibold">Deporte</span>
                    <span className="font-bold text-[var(--txt)] truncate text-right">
                      {atletaActual.deportePracticado}
                      {atletaActual.posicionEnElCampoDeJuego
                        ? ` · ${atletaActual.posicionEnElCampoDeJuego}`
                        : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--mut)] font-semibold">Perfil</span>
                    <span className="font-bold text-[var(--txt)]">
                      {atletaActual.generoAtleta === 'F'
                        ? 'Femenino (F)'
                        : atletaActual.generoAtleta === 'M'
                          ? 'Masculino (M)'
                          : 'Atleta'}{' '}
                      · {atletaActual.nivelRendimientoDeportivo}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Configuraciones y seguridad */}
            <div className="p-2 border-b border-[var(--bord)] space-y-0.5">
              <p className="px-2.5 pt-1 pb-1.5 text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                Cuenta y apariencia
              </p>

              <button
                type="button"
                role="menuitem"
                onClick={onAlternarTema}
                className="w-full flex items-center justify-between gap-3 px-2.5 py-2.5 rounded-xl text-xs font-bold text-[var(--txt)] hover:bg-[var(--bg)] transition cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <IconInterface name={esModoOscuro ? 'sun' : 'moon'} size={16} />
                  <span>Apariencia: {esModoOscuro ? 'Modo oscuro' : 'Modo claro'}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={`w-9 h-5 rounded-full transition-colors relative shrink-0 ${
                    esModoOscuro ? 'bg-[var(--navbg)]' : 'bg-[var(--bord)]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-4 h-4 rounded-full transition-all ${
                      esModoOscuro
                        ? 'right-0.5 bg-[var(--navon)]'
                        : 'left-0.5 bg-[var(--surf)]'
                    }`}
                  />
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAbierto(false);
                  setModalClaveAbierto(true);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl text-xs font-bold text-[var(--txt)] hover:bg-[var(--bg)] transition cursor-pointer"
              >
                <IconInterface name="lock" size={16} strokeWidth={2.2} />
                <span>Cambiar contraseña</span>
              </button>
            </div>

            {/* Cierre de sesión */}
            <div className="p-2">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAbierto(false);
                  void cerrarSesion();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl text-xs font-extrabold text-[var(--acc)] hover:bg-[var(--estado-bad-fondo)]/60 transition cursor-pointer"
              >
                <IconInterface name="logout" size={16} strokeWidth={2.2} />
                <span className="truncate">Cerrar sesión ({primerNombre})</span>
              </button>
            </div>
          </div>
        )}

        {/* Botón disparador */}
        {variant === 'sidebar' ? (
          <button
            type="button"
            onClick={() => setAbierto((prev) => !prev)}
            aria-expanded={abierto}
            aria-haspopup="menu"
            aria-label={`Abrir menú de cuenta de ${nombreMostrado}`}
            className={`w-full flex items-center gap-3 p-2.5 rounded-full transition cursor-pointer text-left border ${
              abierto
                ? 'bg-[var(--surf)] border-[var(--bord)] shadow-xs'
                : 'border-transparent hover:bg-[var(--surf)] hover:border-[var(--bord)]/70'
            }`}
          >
            {renderAvatar('md')}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-[var(--txt)] truncate leading-tight">
                {nombreMostrado}
              </p>
              <p className="text-xs text-[var(--mut)] truncate leading-tight mt-0.5">
                {subtitulo}
              </p>
            </div>
            <IconInterface
              name="more"
              size={18}
              className="text-[var(--mut)] mr-1"
              aria-hidden="true"
            />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setAbierto((prev) => !prev)}
            aria-expanded={abierto}
            aria-haspopup="menu"
            aria-label={`Abrir menú de cuenta de ${nombreMostrado}`}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-[var(--bord)] bg-[var(--bg)] hover:bg-[var(--surf)] transition cursor-pointer"
          >
            {renderAvatar('sm')}
            <span className="text-xs font-extrabold text-[var(--txt)] max-w-[110px] truncate">
              {primerNombre}
            </span>
            <IconInterface name="more" size={15} className="text-[var(--mut)]" aria-hidden="true" />
          </button>
        )}
      </div>

      <ChangePasswordModal
        isOpen={modalClaveAbierto}
        onClose={() => setModalClaveAbierto(false)}
      />
    </>
  );
};
