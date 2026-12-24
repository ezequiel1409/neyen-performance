// =====================================================================
// NEYIMA ATHLETIC - RESOLUCIÓN DE PERFIL DE ATLETA DESDE SESIÓN AUTENTICADA
// Vincula el usuario autenticado de D1 con su ficha de entrenamiento local
// =====================================================================

import type { ApiAthleteProfileDTO, ApiUserDTO } from '../infrastructure/api/client';
import type { Atleta } from '../types';

const SEED_EMAIL_TO_ATHLETE_ID: Record<string, string> = {
  'sofia@neyima.com': 'AL0001',
  'lucas@neyima.com': 'AL0002',
  'valentina@neyima.com': 'AL0003',
  'martin@neyima.com': 'AL0004',
};

function calcularEdadDesdeFecha(fechaNacimiento?: string | null): number {
  if (!fechaNacimiento) return 24;
  const nacimiento = new Date(fechaNacimiento);
  if (Number.isNaN(nacimiento.getTime())) return 24;
  const hoy = new Date();
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const mesDiff = hoy.getMonth() - nacimiento.getMonth();
  if (mesDiff < 0 || (mesDiff === 0 && hoy.getDate() < nacimiento.getDate())) {
    edad -= 1;
  }
  return Math.max(12, Math.min(90, edad));
}

function normalizarNivel(
  raw?: string | null
): 'Inicial' | 'Intermedio' | 'Avanzado' | 'Competitivo' {
  if (raw === 'Inicial' || raw === 'Intermedio' || raw === 'Avanzado' || raw === 'Competitivo') {
    return raw;
  }
  return 'Competitivo';
}

/**
 * Resuelve o crea la ficha de Atleta correspondiente a la sesión autenticada
 * para que al iniciar sesión con cualquier cuenta de alumno se cargue su perfil real.
 */
export function sincronizarAtletaDeSesion(
  atletasActuales: Atleta[],
  user: ApiUserDTO,
  atletaDto?: ApiAthleteProfileDTO | null
): { atletasActualizados: Atleta[]; atletaId: string } {
  const emailNorm = user.email.trim().toLowerCase();
  const mappedSeedId = SEED_EMAIL_TO_ATHLETE_ID[emailNorm];

  const existente =
    atletasActuales.find((a) => a.identificadorAtleta === user.id) ||
    (mappedSeedId ? atletasActuales.find((a) => a.identificadorAtleta === mappedSeedId) : undefined) ||
    atletasActuales.find(
      (a) => a.nombreCompleto.trim().toLowerCase() === user.nombre.trim().toLowerCase()
    );

  if (existente) {
    const actualizado: Atleta = {
      ...existente,
      nombreCompleto: user.nombre || existente.nombreCompleto,
      fotoPerfilUrl: user.avatarUrl || existente.fotoPerfilUrl,
      generoAtleta: atletaDto?.genero || existente.generoAtleta,
      fechaNacimiento: atletaDto?.fechaNacimiento || existente.fechaNacimiento,
      edadCronologicaAnios: atletaDto?.fechaNacimiento
        ? calcularEdadDesdeFecha(atletaDto.fechaNacimiento)
        : existente.edadCronologicaAnios,
      deportePracticado: atletaDto?.deporte || existente.deportePracticado,
      posicionEnElCampoDeJuego: atletaDto?.posicion || existente.posicionEnElCampoDeJuego,
      pesoCorporalKilogramos: atletaDto?.pesoKg ?? existente.pesoCorporalKilogramos,
      alturaCentimetros: atletaDto?.alturaCm ?? existente.alturaCentimetros,
      diasDisponiblesParaEntrenarPorSemana:
        atletaDto?.diasSemana ?? existente.diasDisponiblesParaEntrenarPorSemana,
      identificadorEquipoPerteneciente:
        atletaDto && atletaDto.club !== undefined
          ? atletaDto.club || undefined
          : existente.identificadorEquipoPerteneciente,
      datosCicloMenstrual:
        (atletaDto?.genero || existente.generoAtleta) === 'F'
          ? {
              activo: atletaDto?.monitoreoCicloActivo ?? existente.datosCicloMenstrual?.activo ?? true,
              fechaUltimaMenstruacion:
                atletaDto?.fum ||
                existente.datosCicloMenstrual?.fechaUltimaMenstruacion ||
                new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              duracionPromedioCicloDias:
                atletaDto?.duracionCicloDias ??
                existente.datosCicloMenstrual?.duracionPromedioCicloDias ??
                28,
              duracionPromedioMenstruacionDias:
                existente.datosCicloMenstrual?.duracionPromedioMenstruacionDias ?? 5,
              enRetrasoMenstrual: existente.datosCicloMenstrual?.enRetrasoMenstrual ?? false,
              diasDeRetraso: existente.datosCicloMenstrual?.diasDeRetraso ?? 0,
              compartirCicloConCoach:
                atletaDto?.compartirCicloCoach ??
                existente.datosCicloMenstrual?.compartirCicloConCoach ??
                true,
              aplicarAjusteHormonalAutomatico:
                existente.datosCicloMenstrual?.aplicarAjusteHormonalAutomatico ?? true,
              historialRetrasosReportados:
                existente.datosCicloMenstrual?.historialRetrasosReportados ?? [],
            }
          : undefined,
    };

    return {
      atletaId: existente.identificadorAtleta,
      atletasActualizados: atletasActuales.map((a) =>
        a.identificadorAtleta === existente.identificadorAtleta ? actualizado : a
      ),
    };
  }

  const genero = atletaDto?.genero || 'OTRO';
  const fechaNac = atletaDto?.fechaNacimiento || '2000-01-01';
  const nuevoAtleta: Atleta = {
    identificadorAtleta: user.id,
    nombreCompleto: user.nombre,
    fotoPerfilUrl: user.avatarUrl || undefined,
    generoAtleta: genero,
    fechaNacimiento: fechaNac,
    edadCronologicaAnios: calcularEdadDesdeFecha(fechaNac),
    alturaCentimetros: atletaDto?.alturaCm ?? 172,
    pesoCorporalKilogramos: atletaDto?.pesoKg ?? 68,
    deportePracticado: atletaDto?.deporte || 'Fuerza',
    posicionEnElCampoDeJuego: atletaDto?.posicion || 'Atleta activo',
    nivelRendimientoDeportivo: normalizarNivel(atletaDto?.nivelRendimiento),
    objetivoPrincipalEntrenamiento: 'Fuerza, potencia y prevención de lesiones',
    diasDisponiblesParaEntrenarPorSemana: atletaDto?.diasSemana ?? 4,
    historialLesiones: [],
    formulaCalculoRepeticionMaximaPreferida: 'EPLEY',
    identificadorEquipoPerteneciente: atletaDto?.club || undefined,
    datosCicloMenstrual:
      genero === 'F' && (atletaDto?.monitoreoCicloActivo ?? true)
        ? {
            activo: true,
            fechaUltimaMenstruacion:
              atletaDto?.fum ||
              new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            duracionPromedioCicloDias: atletaDto?.duracionCicloDias ?? 28,
            duracionPromedioMenstruacionDias: 5,
            enRetrasoMenstrual: false,
            diasDeRetraso: 0,
            compartirCicloConCoach: atletaDto?.compartirCicloCoach ?? true,
            aplicarAjusteHormonalAutomatico: true,
            historialRetrasosReportados: [],
          }
        : undefined,
  };

  return {
    atletaId: nuevoAtleta.identificadorAtleta,
    atletasActualizados: [nuevoAtleta, ...atletasActuales],
  };
}

export function limpiarClavesAuthLegadas(): void {
  const keys = [
    'neyen_auth_session',
    'neyen_auth_role',
    'neyen_auth_email',
    'neyen_auth_athlete_id',
    'neyen_profile_completed',
    'neyima_auth_token',
  ];
  try {
    for (const k of keys) {
      localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}
