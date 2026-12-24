// =====================================================================
// NEYIMA ATHLETIC - ONBOARDING Y PERSONALIZACIÓN DE PERFIL
// Respeta estrictamente el rol (COACH / ALUMNO) de la sesión autenticada
// =====================================================================

import React, { useState } from 'react';
import { useTraining } from '../../context/TrainingContext';
import { NeyimaLogo } from '../ui/NeyimaLogo';
import { Button } from '../ui/Button';
import { AlertBanner } from '../ui/AlertBanner';
import { IconInterface } from '../ui/icons/IconInterface';
import { IconDiscipline, type DisciplineName } from '../ui/icons/IconDiscipline';

interface OnboardingProps {
  onFinalizado?: () => void;
}

const DISCIPLINA_LABELS: Record<DisciplineName, string> = {
  running: 'Running',
  fuerza: 'Fuerza',
  natacion: 'Natación',
  equipo: 'Básquetbol',
};

export const OnboardingView: React.FC<OnboardingProps> = ({ onFinalizado }) => {
  const {
    rolActivo,
    completarPerfil,
    usuarioActual,
    perfilCoach,
    atletaActual,
    usuarioEmail,
    cerrarSesion,
  } = useTraining();

  const [nombre, setNombre] = useState(usuarioActual?.nombre || atletaActual?.nombreCompleto || '');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Datos de Alumno
  const [deporte, setDeporte] = useState<DisciplineName>('equipo');
  const [club, setClub] = useState('');
  const [posicion, setPosicion] = useState('');
  const [genero, setGenero] = useState<'F' | 'M' | 'OTRO'>('F');
  const [fechaNacimiento, setFechaNacimiento] = useState('2002-03-15');
  const [peso, setPeso] = useState(68);
  const [altura, setAltura] = useState(175);
  const [diasEntreno, setDiasEntreno] = useState(4);
  const [codigoCoach, setCodigoCoach] = useState('');

  // Ciclo Menstrual (opcional si F)
  const [monitorearCiclo, setMonitorearCiclo] = useState(true);
  const [fum, setFum] = useState(
    () => new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [duracionCiclo, setDuracionCiclo] = useState(28);
  const [compartirCiclo, setCompartirCiclo] = useState(true);

  // Datos de Coach
  const [institucion, setInstitucion] = useState(perfilCoach?.institucion || '');
  const [especialidad, setEspecialidad] = useState(
    perfilCoach?.especialidad || 'Preparación Física y Fuerza'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (nombre.trim().length < 3) {
      setError('Ingresá tu nombre y apellido completo (mínimo 3 caracteres).');
      return;
    }

    setGuardando(true);
    const res =
      rolActivo === 'ALUMNO'
        ? await completarPerfil(
            {
              nombreCompleto: nombre.trim(),
              deportePracticado: DISCIPLINA_LABELS[deporte],
              posicionEnElCampoDeJuego: posicion.trim() || 'Atleta activo',
              identificadorEquipoPerteneciente: club.trim() || undefined,
              generoAtleta: genero,
              fechaNacimiento,
              pesoCorporalKilogramos: Number(peso),
              alturaCentimetros: Number(altura),
              diasDisponiblesParaEntrenarPorSemana: Number(diasEntreno),
              datosCicloMenstrual:
                genero === 'F' && monitorearCiclo
                  ? {
                      activo: true,
                      fechaUltimaMenstruacion: fum,
                      duracionPromedioCicloDias: Number(duracionCiclo),
                      duracionPromedioMenstruacionDias: 5,
                      enRetrasoMenstrual: false,
                      compartirCicloConCoach: compartirCiclo,
                      aplicarAjusteHormonalAutomatico: true,
                    }
                  : undefined,
            },
            {
              codigoCoach: codigoCoach.trim() || undefined,
            }
          )
        : await completarPerfil(
            { nombreCompleto: nombre.trim() },
            {
              institucion: institucion.trim() || undefined,
              especialidad: especialidad.trim() || undefined,
            }
          );

    setGuardando(false);

    if (!res.ok) {
      setError(res.error || 'No pudimos guardar tu perfil. Intentá de nuevo.');
      return;
    }

    if (onFinalizado) {
      onFinalizado();
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--bg)] text-[var(--txt)] flex flex-col justify-center items-center py-10 px-4 sm:px-6 safe-area-pt">
      <div className="w-full max-w-xl bg-[var(--surf)] border border-[var(--bord)] rounded-3xl p-6 sm:p-8 shadow-sm">
        {/* Encabezado */}
        <div className="flex flex-col items-center text-center mb-6">
          <NeyimaLogo size="md" variant="emblema" roleTag={rolActivo} />
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-4 tracking-tight">
            Completá tu perfil
          </h1>
          <p className="text-sm text-[var(--mut)] mt-1">
            Sesión autenticada como <strong className="text-[var(--txt)]">{usuarioEmail}</strong>
          </p>
        </div>

        {error && (
          <div className="mb-4">
            <AlertBanner status="bad" message={error} onClose={() => setError(null)} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nombre completo */}
          <div>
            <label
              htmlFor="onb-nombre"
              className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-1"
            >
              Nombre y apellido
            </label>
            <input
              id="onb-nombre"
              type="text"
              required
              disabled={guardando}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full h-12 px-3.5 rounded-xl border-2 border-[var(--field)] bg-[var(--bg)] text-[var(--txt)] font-medium text-sm focus:border-[var(--focus)] focus:outline-none"
            />
          </div>

          {rolActivo === 'COACH' ? (
            <div className="space-y-3.5 pt-3 border-t border-[var(--bord)]">
              <div>
                <label
                  htmlFor="onb-inst"
                  className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-1"
                >
                  Institución o club
                </label>
                <input
                  id="onb-inst"
                  type="text"
                  disabled={guardando}
                  value={institucion}
                  onChange={(e) => setInstitucion(e.target.value)}
                  placeholder="Ej. Club Atlético, Centro de Alto Rendimiento..."
                  className="w-full h-12 px-3.5 rounded-xl border-2 border-[var(--field)] bg-[var(--bg)] text-[var(--txt)] font-medium text-sm focus:border-[var(--focus)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="onb-esp"
                  className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-1"
                >
                  Especialidad deportiva
                </label>
                <input
                  id="onb-esp"
                  type="text"
                  disabled={guardando}
                  value={especialidad}
                  onChange={(e) => setEspecialidad(e.target.value)}
                  placeholder="Ej. Fuerza y Potencia, Deportes de Equipo..."
                  className="w-full h-12 px-3.5 rounded-xl border-2 border-[var(--field)] bg-[var(--bg)] text-[var(--txt)] font-medium text-sm focus:border-[var(--focus)] focus:outline-none"
                />
              </div>

              {perfilCoach?.codigoInvitacion && (
                <div className="p-4 rounded-2xl bg-[var(--bg)] border border-[var(--bord)]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                    Tu código de invitación para atletas
                  </span>
                  <p className="text-base font-extrabold font-mono text-[var(--txt)] mt-1 tracking-wider">
                    {perfilCoach.codigoInvitacion}
                  </p>
                  <p className="text-xs text-[var(--mut)] mt-1">
                    Compartí este código con tus atletas cuando se registren para vincularlos a tu panel.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3.5 pt-3 border-t border-[var(--bord)]">
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-1.5">
                  Disciplina principal
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {(['running', 'fuerza', 'natacion', 'equipo'] as DisciplineName[]).map((disc) => (
                    <button
                      key={disc}
                      type="button"
                      onClick={() => setDeporte(disc)}
                      className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border-2 transition cursor-pointer ${
                        deporte === disc
                          ? 'border-[var(--navbg)] bg-[var(--bg)] font-bold text-[var(--txt)]'
                          : 'border-[var(--bord)] bg-transparent text-[var(--mut)] hover:text-[var(--txt)]'
                      }`}
                    >
                      <IconDiscipline discipline={disc} size={22} />
                      <span className="text-xs font-bold capitalize mt-1">{disc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="onb-club"
                    className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-1"
                  >
                    Club / Modalidad (opcional)
                  </label>
                  <input
                    id="onb-club"
                    type="text"
                    value={club}
                    onChange={(e) => setClub(e.target.value)}
                    placeholder="Dejá vacío si es 1 a 1"
                    className="w-full h-11 px-3 rounded-xl border-2 border-[var(--field)] bg-[var(--bg)] text-[var(--txt)] text-sm focus:border-[var(--focus)] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="onb-pos"
                    className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-1"
                  >
                    Posición / Prueba
                  </label>
                  <input
                    id="onb-pos"
                    type="text"
                    value={posicion}
                    onChange={(e) => setPosicion(e.target.value)}
                    placeholder="Ej. Alera, 5K, Mediocampista"
                    className="w-full h-11 px-3 rounded-xl border-2 border-[var(--field)] bg-[var(--bg)] text-[var(--txt)] text-sm focus:border-[var(--focus)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="onb-gen"
                    className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-1"
                  >
                    Sexo biológico
                  </label>
                  <select
                    id="onb-gen"
                    value={genero}
                    onChange={(e) => setGenero(e.target.value as 'F' | 'M' | 'OTRO')}
                    className="w-full h-11 px-3 rounded-xl border-2 border-[var(--field)] bg-[var(--bg)] text-[var(--txt)] text-sm focus:border-[var(--focus)] focus:outline-none"
                  >
                    <option value="F">Femenino</option>
                    <option value="M">Masculino</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="onb-fn"
                    className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-1"
                  >
                    Fecha de nacimiento
                  </label>
                  <input
                    id="onb-fn"
                    type="date"
                    value={fechaNacimiento}
                    onChange={(e) => setFechaNacimiento(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border-2 border-[var(--field)] bg-[var(--bg)] text-[var(--txt)] text-sm focus:border-[var(--focus)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="onb-peso"
                    className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-1"
                  >
                    Peso (kg)
                  </label>
                  <input
                    id="onb-peso"
                    type="number"
                    step="0.5"
                    value={peso}
                    onChange={(e) => setPeso(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-xl border-2 border-[var(--field)] bg-[var(--bg)] text-[var(--txt)] text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="onb-alt"
                    className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-1"
                  >
                    Altura (cm)
                  </label>
                  <input
                    id="onb-alt"
                    type="number"
                    value={altura}
                    onChange={(e) => setAltura(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-xl border-2 border-[var(--field)] bg-[var(--bg)] text-[var(--txt)] text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="onb-dias"
                    className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-1"
                  >
                    Días / sem
                  </label>
                  <input
                    id="onb-dias"
                    type="number"
                    min="1"
                    max="7"
                    value={diasEntreno}
                    onChange={(e) => setDiasEntreno(Number(e.target.value))}
                    className="w-full h-11 px-3 rounded-xl border-2 border-[var(--field)] bg-[var(--bg)] text-[var(--txt)] text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="onb-coachcode"
                  className="block text-xs font-bold uppercase tracking-wider text-[var(--mut)] mb-1"
                >
                  Código de vinculación con tu coach (opcional)
                </label>
                <input
                  id="onb-coachcode"
                  type="text"
                  value={codigoCoach}
                  onChange={(e) => setCodigoCoach(e.target.value.toUpperCase())}
                  placeholder="Ej. COACH-NEYIMA-77"
                  className="w-full h-11 px-3.5 rounded-xl border-2 border-[var(--field)] bg-[var(--bg)] text-[var(--txt)] text-sm font-mono focus:outline-none"
                />
              </div>

              {genero === 'F' && (
                <div className="p-3.5 rounded-2xl bg-[var(--bg)] border border-[var(--bord)] space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-[var(--txt)]">
                        Monitoreo fisiológico del ciclo
                      </span>
                      <p className="text-xs text-[var(--mut)]">
                        Ajuste automático de cargas (−7,5 % en fase lútea)
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={monitorearCiclo}
                      onChange={(e) => setMonitorearCiclo(e.target.checked)}
                      aria-label="Activar monitoreo fisiológico del ciclo"
                      className="h-5 w-5 rounded accent-[var(--navbg)] cursor-pointer"
                    />
                  </div>

                  {monitorearCiclo && (
                    <div className="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-[var(--bord)]">
                      <div>
                        <label htmlFor="onb-fum" className="block text-xs font-bold text-[var(--mut)] mb-1">
                          Última menstruación
                        </label>
                        <input
                          id="onb-fum"
                          type="date"
                          value={fum}
                          onChange={(e) => setFum(e.target.value)}
                          className="w-full h-10 px-2.5 rounded-lg border border-[var(--bord)] bg-[var(--surf)] text-xs text-[var(--txt)]"
                        />
                      </div>
                      <div>
                        <label htmlFor="onb-dur" className="block text-xs font-bold text-[var(--mut)] mb-1">
                          Duración promedio (días)
                        </label>
                        <input
                          id="onb-dur"
                          type="number"
                          min={21}
                          max={38}
                          value={duracionCiclo}
                          onChange={(e) => setDuracionCiclo(Number(e.target.value))}
                          className="w-full h-10 px-2.5 rounded-lg border border-[var(--bord)] bg-[var(--surf)] text-xs text-[var(--txt)]"
                        />
                      </div>
                      <div className="col-span-2 pt-1 flex items-center justify-between">
                        <span className="text-xs text-[var(--mut)] font-bold">
                          Compartir resumen con mi entrenador
                        </span>
                        <input
                          type="checkbox"
                          checked={compartirCiclo}
                          onChange={(e) => setCompartirCiclo(e.target.checked)}
                          aria-label="Compartir ciclo con mi entrenador"
                          className="h-4 w-4 rounded accent-[var(--navbg)] cursor-pointer"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="pt-2 space-y-2.5">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={guardando}
              aria-busy={guardando}
              icon={<IconInterface name="check" size={18} strokeWidth={2.4} />}
            >
              {guardando ? 'Guardando perfil...' : 'Completar perfil y comenzar'}
            </Button>

            <button
              type="button"
              onClick={() => void cerrarSesion()}
              className="w-full py-2 text-xs font-bold text-[var(--mut)] hover:text-[var(--txt)] transition cursor-pointer"
            >
              Cerrar sesión y volver al acceso
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
