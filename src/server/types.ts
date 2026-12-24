// =====================================================================
// NEYIMA ATHLETIC - SERVER BINDINGS & CONTEXT TYPES
// =====================================================================

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  JWT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  ENVIRONMENT?: string;
}

export type RolUsuario = 'COACH' | 'ALUMNO';

export interface UsuarioAutenticado {
  id: string;
  email: string;
  nombre: string;
  rol: RolUsuario;
  avatarUrl?: string | null;
  perfilCompletado: boolean;
}

export interface UsuarioDbRow {
  id: string;
  email: string;
  nombre: string;
  password_hash: string | null;
  avatar_url: string | null;
  rol: RolUsuario;
  google_sub: string | null;
  perfil_completado: number;
}

export interface CoachPerfilDTO {
  institucion: string | null;
  especialidad: string | null;
  biografia: string | null;
  codigoInvitacion: string;
}

export interface AtletaPerfilDTO {
  idCoach: string | null;
  club: string | null;
  genero: 'M' | 'F' | 'OTRO';
  fechaNacimiento: string | null;
  deporte: string;
  posicion: string | null;
  nivelRendimiento: string | null;
  diasSemana: number;
  pesoKg: number | null;
  alturaCm: number | null;
  monitoreoCicloActivo: boolean;
  fum: string | null;
  duracionCicloDias: number;
  compartirCicloCoach: boolean;
}

export interface Variables {
  user: UsuarioAutenticado;
}
