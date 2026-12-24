// =====================================================================
// NEYIMA ATHLETIC - CLIENTE HTTP DE API (INFRAESTRUCTURA)
// Comunicación segura con Cloudflare Workers & D1 (Web + Android APK/Capacitor)
// =====================================================================

const PROD_API_URL = 'https://neyen-performance.facuezedrive.workers.dev/api';
const BEARER_STORAGE_KEY = 'neyima_native_bearer';
const LEGACY_TOKEN_KEY = 'neyima_auth_token';

/**
 * Detecta si la app corre dentro de un contenedor nativo Android (Capacitor / WebView)
 * para dirigir las llamadas al backend de Cloudflare Workers en lugar de localhost.
 */
export function isNativeAndroidOrCapacitor(): boolean {
  if (typeof window === 'undefined') return false;
  const { protocol, hostname, port } = window.location;
  const isCapacitorProtocol = protocol === 'capacitor:' || protocol === 'file:';
  const isLocalWebView = hostname === 'localhost' && (!port || port === '80' || port === '443');
  const hasCapacitorGlobal = 'Capacitor' in window;
  return isCapacitorProtocol || isLocalWebView || hasCapacitorGlobal;
}

function isStaticGithubPages(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.endsWith('.github.io');
}

function getApiBase(): string {
  const envUrl = import.meta.env?.VITE_API_BASE_URL as string | undefined;
  if (envUrl) return envUrl.replace(/\/$/, '');
  if (isNativeAndroidOrCapacitor() || isStaticGithubPages()) return PROD_API_URL;
  return '/api';
}

function isCrossOriginApi(): boolean {
  if (typeof window === 'undefined') return false;
  const base = getApiBase();
  if (!base.startsWith('http://') && !base.startsWith('https://')) {
    return false;
  }
  try {
    return new URL(base).origin !== window.location.origin;
  } catch {
    return false;
  }
}

export interface ApiUserDTO {
  id: string;
  email: string;
  nombre: string;
  rol: 'COACH' | 'ALUMNO';
  avatarUrl?: string | null;
  perfilCompletado: boolean;
}

export interface ApiCoachProfileDTO {
  institucion: string | null;
  especialidad: string | null;
  biografia: string | null;
  codigoInvitacion: string;
}

export interface ApiAthleteProfileDTO {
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

export interface AuthSessionPayload {
  token?: string;
  user: ApiUserDTO;
  coach?: ApiCoachProfileDTO | null;
  atleta?: ApiAthleteProfileDTO | null;
  mensaje?: string;
}

export interface CreateAthleteResponse {
  success: boolean;
  atleta: {
    id: string;
    nombre: string;
    email: string;
    deporte: string;
    club?: string | null;
  };
  passwordInicial: string;
  passwordGeneradaAutomaticamente: boolean;
  mensaje: string;
}

function purgeLegacyLocalToken(): void {
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

function getBearerToken(): string | null {
  purgeLegacyLocalToken();
  if (!isCrossOriginApi() && !isNativeAndroidOrCapacitor()) {
    // En web same-origin la sesión se gestiona exclusivamente con cookie HttpOnly
    return null;
  }
  try {
    const store = isNativeAndroidOrCapacitor() ? localStorage : sessionStorage;
    return store.getItem(BEARER_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setBearerToken(token: string | null): void {
  purgeLegacyLocalToken();
  const useCrossOriginToken = isCrossOriginApi() || isNativeAndroidOrCapacitor();
  try {
    if (!useCrossOriginToken) {
      localStorage.removeItem(BEARER_STORAGE_KEY);
      sessionStorage.removeItem(BEARER_STORAGE_KEY);
      return;
    }
    const store = isNativeAndroidOrCapacitor() ? localStorage : sessionStorage;
    if (token) {
      store.setItem(BEARER_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(BEARER_STORAGE_KEY);
      sessionStorage.removeItem(BEARER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restrictions
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ data?: T; error?: string; status?: number }> {
  const token = getBearerToken();
  const headers = new Headers(options.headers || {});

  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    const res = await fetch(`${getApiBase()}${endpoint}`, {
      ...options,
      headers,
      credentials: 'include',
    });

    const contentType = res.headers.get('content-type') || '';
    const json = contentType.includes('application/json')
      ? ((await res.json().catch(() => ({}))) as Record<string, unknown>)
      : {};

    if (!res.ok) {
      if (res.status === 401) {
        setBearerToken(null);
      }
      const errorMsg =
        (typeof json.mensaje === 'string' && json.mensaje) ||
        (typeof json.error === 'string' && json.error) ||
        (res.status === 404 || res.status >= 502
          ? 'No pudimos conectar con el servidor de autenticación. Verificá tu conexión o levantá el servidor API (npm run dev:api).'
          : `Error HTTP ${res.status}`);
      return { error: errorMsg, status: res.status };
    }

    return { data: json as T, status: res.status };
  } catch {
    return {
      error:
        'Sin conexión con el servidor NEYIMA. Verificá tu red o iniciá la API local con npm run dev:api.',
      status: 0,
    };
  }
}

export const api = {
  // Autenticación real
  async login(email: string, password: string) {
    const res = await request<AuthSessionPayload>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.data?.token) {
      setBearerToken(res.data.token);
    }
    return res;
  },

  async register(datos: {
    nombre: string;
    email: string;
    password: string;
    rol: 'COACH' | 'ALUMNO';
    codigoInvitacion?: string;
  }) {
    const res = await request<AuthSessionPayload>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(datos),
    });
    if (res.data?.token) {
      setBearerToken(res.data.token);
    }
    return res;
  },

  async loginWithGoogle(idToken: string, rolDeseado?: 'COACH' | 'ALUMNO', codigoInvitacion?: string) {
    const res = await request<AuthSessionPayload>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken, rolDeseado, codigoInvitacion }),
    });
    if (res.data?.token) {
      setBearerToken(res.data.token);
    }
    return res;
  },

  async getMe() {
    return request<AuthSessionPayload>('/auth/me');
  },

  async submitOnboarding(datos: Record<string, unknown>) {
    const res = await request<AuthSessionPayload>('/auth/onboarding', {
      method: 'POST',
      body: JSON.stringify(datos),
    });
    if (res.data?.token) {
      setBearerToken(res.data.token);
    }
    return res;
  },

  async changePassword(currentPassword: string, newPassword: string) {
    return request<{ success: boolean; mensaje: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  async logout() {
    setBearerToken(null);
    return request<{ success: boolean }>('/auth/logout', { method: 'POST' });
  },

  // Alumno
  async getAthleteToday() {
    return request<Record<string, unknown>>('/athlete/today');
  },

  async submitWellness(datos: {
    suenio: number;
    fatiga: number;
    dolorMuscular: number;
    estres: number;
    animo: number;
  }) {
    return request<{
      success: boolean;
      scorePorcentaje: number;
      estadoLabel: string;
      fecha: string;
    }>('/athlete/wellness', {
      method: 'POST',
      body: JSON.stringify(datos),
    });
  },

  async finishWorkout(datos: {
    idSesionPlanificada?: string;
    duracionRealMinutos: number;
    srpeFoster: number;
    fatigaPercibida: number;
    presentaDolor: boolean;
    zonaDolor?: string | null;
    comentarios?: string | null;
    seriesCompletadas?: unknown[];
  }) {
    return request<Record<string, unknown>>('/athlete/workout/finish', {
      method: 'POST',
      body: JSON.stringify(datos),
    });
  },

  async reportCycleDelay() {
    return request<{ success: boolean; mensaje: string }>('/athlete/cycle/delay', {
      method: 'POST',
    });
  },

  async getAthleteHistory() {
    return request<{ sesiones: Record<string, unknown>[] }>('/athlete/history');
  },

  async getAthleteSleep() {
    return request<{ registros: Record<string, unknown>[] }>('/athlete/sleep');
  },

  async submitSleep(datos: Record<string, unknown>) {
    return request<{ success: boolean }>('/athlete/sleep', {
      method: 'POST',
      body: JSON.stringify(datos),
    });
  },

  // Coach
  async getCoachDashboard() {
    return request<Record<string, unknown>>('/coach/dashboard');
  },

  async getCoachAthletes() {
    return request<{ atletas: Record<string, unknown>[] }>('/coach/athletes');
  },

  async getCoachAthleteProfile(id: string) {
    return request<Record<string, unknown>>(`/coach/athletes/${id}`);
  },

  async createAthlete(datos: {
    nombre: string;
    email: string;
    passwordInicial?: string;
    deporte: string;
    genero: 'F' | 'M' | 'OTRO';
    club?: string;
    nivel?: string;
    pesoKg: number;
    alturaCm: number;
    fum?: string;
    duracionCiclo?: number;
  }) {
    return request<CreateAthleteResponse>('/coach/athletes', {
      method: 'POST',
      body: JSON.stringify(datos),
    });
  },

  async getCoachAlerts() {
    return request<{ alertas: Record<string, unknown>[] }>('/coach/alerts');
  },

  async resolveAlert(id: string) {
    return request<{ success: boolean }>(`/coach/alerts/${id}/resolve`, { method: 'PUT' });
  },

  async submit1rmEvaluation(datos: Record<string, unknown>) {
    return request<Record<string, unknown>>('/coach/evaluations/1rm', {
      method: 'POST',
      body: JSON.stringify(datos),
    });
  },

  // Catálogo
  async getExercises() {
    return request<{ ejercicios: Record<string, unknown>[] }>('/catalog/exercises');
  },

  async getCategories() {
    return request<{ categorias: Record<string, unknown>[] }>('/catalog/categories');
  },

  async getEquipment() {
    return request<{ equipamientos: Record<string, unknown>[] }>('/catalog/equipment');
  },
};
