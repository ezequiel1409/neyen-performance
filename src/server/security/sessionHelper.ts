// =====================================================================
// NEYIMA ATHLETIC - HELPERS DE SESIÓN, COOKIES HTTPONLY Y PERFILES D1
// =====================================================================

import type { Context } from 'hono';
import type {
  AtletaPerfilDTO,
  CoachPerfilDTO,
  Env,
  UsuarioAutenticado,
  UsuarioDbRow,
  Variables,
} from '../types';

export type AppContext = Context<{ Bindings: Env; Variables: Variables }>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizarEmail(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

export function esEmailValido(email: string): boolean {
  return EMAIL_REGEX.test(email) && email.length <= 254;
}

export function mapearUsuarioDesdeDb(row: UsuarioDbRow): UsuarioAutenticado {
  return {
    id: row.id,
    email: row.email,
    nombre: row.nombre,
    rol: row.rol,
    avatarUrl: row.avatar_url || null,
    perfilCompletado: Boolean(row.perfil_completado),
  };
}

function esEntornoSeguro(c: AppContext): boolean {
  return c.env.ENVIRONMENT === 'production' || c.req.url.startsWith('https://');
}

export function setSessionCookie(c: AppContext, token: string): void {
  const isSecure = esEntornoSeguro(c);
  const cookieOptions = [
    `neyima_session=${token}`,
    'HttpOnly',
    'Path=/',
    'Max-Age=604800', // 7 días
    'SameSite=Lax',
    isSecure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');

  c.header('Set-Cookie', cookieOptions);
}

export function clearSessionCookie(c: AppContext): void {
  const isSecure = esEntornoSeguro(c);
  const cookieOptions = [
    'neyima_session=',
    'HttpOnly',
    'Path=/',
    'Max-Age=0',
    'SameSite=Lax',
    isSecure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');

  c.header('Set-Cookie', cookieOptions);
}

interface CoachDbRow {
  institucion: string | null;
  especialidad: string | null;
  biografia: string | null;
  codigo_invitacion: string;
}

interface AtletaDbRow {
  id_coach: string | null;
  club: string | null;
  genero: 'M' | 'F' | 'OTRO';
  fecha_nacimiento: string | null;
  deporte: string;
  posicion: string | null;
  nivel_rendimiento: string | null;
  dias_semana: number | null;
  peso_kg: number | null;
  altura_cm: number | null;
  monitoreo_ciclo_activo: number;
  fum: string | null;
  duracion_ciclo_dias: number | null;
  compartir_ciclo_coach: number;
}

export async function cargarPerfilExtendido(
  db: D1Database,
  user: UsuarioAutenticado
): Promise<{ coach?: CoachPerfilDTO | null; atleta?: AtletaPerfilDTO | null }> {
  if (user.rol === 'COACH') {
    const row = await db
      .prepare(
        'SELECT institucion, especialidad, biografia, codigo_invitacion FROM coaches WHERE id_usuario = ?'
      )
      .bind(user.id)
      .first<CoachDbRow>();

    return {
      coach: row
        ? {
            institucion: row.institucion,
            especialidad: row.especialidad,
            biografia: row.biografia,
            codigoInvitacion: row.codigo_invitacion,
          }
        : null,
    };
  }

  const row = await db
    .prepare(
      `SELECT id_coach, club, genero, fecha_nacimiento, deporte, posicion,
              nivel_rendimiento, dias_semana, peso_kg, altura_cm,
              monitoreo_ciclo_activo, fum, duracion_ciclo_dias, compartir_ciclo_coach
       FROM atletas WHERE id_usuario = ?`
    )
    .bind(user.id)
    .first<AtletaDbRow>();

  return {
    atleta: row
      ? {
          idCoach: row.id_coach,
          club: row.club,
          genero: row.genero,
          fechaNacimiento: row.fecha_nacimiento,
          deporte: row.deporte,
          posicion: row.posicion,
          nivelRendimiento: row.nivel_rendimiento,
          diasSemana: row.dias_semana ?? 4,
          pesoKg: row.peso_kg,
          alturaCm: row.altura_cm,
          monitoreoCicloActivo: Boolean(row.monitoreo_ciclo_activo),
          fum: row.fum,
          duracionCicloDias: row.duracion_ciclo_dias ?? 28,
          compartirCicloCoach: Boolean(row.compartir_ciclo_coach),
        }
      : null,
  };
}
