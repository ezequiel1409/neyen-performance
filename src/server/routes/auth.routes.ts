// =====================================================================
// NEYIMA ATHLETIC - RUTAS CORE DE AUTENTICACIÓN (LOGIN, REGISTRO, SESIÓN)
// =====================================================================

import { Hono } from 'hono';
import type { Env, RolUsuario, UsuarioAutenticado, UsuarioDbRow, Variables } from '../types';
import { createSessionToken } from '../security/jwt';
import {
  hashPassword,
  validarPoliticaContrasena,
  verifyPassword,
} from '../security/password';
import {
  cargarPerfilExtendido,
  clearSessionCookie,
  esEmailValido,
  mapearUsuarioDesdeDb,
  normalizarEmail,
  setSessionCookie,
} from '../security/sessionHelper';
import { authMiddleware } from '../middleware/authMiddleware';
import { authProfileRoutes } from './authProfile.routes';

export const authRoutes = new Hono<{ Bindings: Env; Variables: Variables }>();

/**
 * POST /api/auth/login
 * Autenticación real con correo electrónico y contraseña PBKDF2-SHA256.
 * Resuelve automáticamente el rol (COACH o ALUMNO) desde la cuenta autenticada.
 */
authRoutes.post('/login', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  const email = normalizarEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!esEmailValido(email) || !password) {
    return c.json(
      {
        error: 'Credenciales incompletas',
        mensaje: 'Ingresá tu correo electrónico y contraseña para continuar.',
      },
      400
    );
  }

  const db = c.env.DB;
  const dbUser = await db
    .prepare('SELECT * FROM usuarios WHERE lower(email) = ?')
    .bind(email)
    .first<UsuarioDbRow>();

  if (!dbUser) {
    return c.json(
      {
        error: 'Credenciales inválidas',
        mensaje: 'Correo o contraseña incorrectos.',
      },
      401
    );
  }

  if (!dbUser.password_hash) {
    return c.json(
      {
        error: 'Acceso sin contraseña configurada',
        mensaje: 'Esta cuenta no tiene contraseña configurada. Ingresá con Google o pedí un restablecimiento a tu coach.',
      },
      401
    );
  }

  const esValida = await verifyPassword(password, dbUser.password_hash);
  if (!esValida) {
    return c.json(
      {
        error: 'Credenciales inválidas',
        mensaje: 'Correo o contraseña incorrectos.',
      },
      401
    );
  }

  const user = mapearUsuarioDesdeDb(dbUser);
  const perfil = await cargarPerfilExtendido(db, user);
  const token = await createSessionToken(user, c.env.JWT_SECRET);
  setSessionCookie(c, token);

  return c.json({
    token,
    user,
    ...perfil,
    mensaje: 'Sesión iniciada correctamente',
  });
});

/**
 * POST /api/auth/register
 * Registro libre de cuenta (Coach o Atleta con código de invitación opcional).
 */
authRoutes.post('/register', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : '';
  const email = normalizarEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';
  const rol: RolUsuario = body.rol === 'COACH' ? 'COACH' : 'ALUMNO';
  const codigoInvitacion =
    typeof body.codigoInvitacion === 'string' ? body.codigoInvitacion.trim().toUpperCase() : '';

  if (nombre.length < 3) {
    return c.json(
      { error: 'Nombre inválido', mensaje: 'Ingresá tu nombre y apellido (mínimo 3 caracteres).' },
      400
    );
  }

  if (!esEmailValido(email)) {
    return c.json(
      { error: 'Correo inválido', mensaje: 'Ingresá un correo electrónico válido.' },
      400
    );
  }

  const errorClave = validarPoliticaContrasena(password);
  if (errorClave) {
    return c.json({ error: 'Contraseña débil', mensaje: errorClave }, 400);
  }

  const db = c.env.DB;
  const existente = await db
    .prepare('SELECT id FROM usuarios WHERE lower(email) = ?')
    .bind(email)
    .first<{ id: string }>();

  if (existente) {
    return c.json(
      {
        error: 'Correo ya registrado',
        mensaje: 'Ya existe una cuenta registrada con ese correo electrónico. Iniciá sesión con tu clave.',
      },
      409
    );
  }

  let idCoachAsociado: string | null = null;
  if (rol === 'ALUMNO' && codigoInvitacion) {
    const coachEncontrado = await db
      .prepare('SELECT id_usuario FROM coaches WHERE upper(codigo_invitacion) = ?')
      .bind(codigoInvitacion)
      .first<{ id_usuario: string }>();

    if (!coachEncontrado) {
      return c.json(
        {
          error: 'Código de coach inválido',
          mensaje: 'No encontramos un preparador físico con ese código de invitación. Verificalo con tu coach o dejalo vacío.',
        },
        400
      );
    }
    idCoachAsociado = coachEncontrado.id_usuario;
  }

  const nuevoId = `usr_${crypto.randomUUID().substring(0, 12)}`;
  const passwordHash = await hashPassword(password);

  await db
    .prepare(
      'INSERT INTO usuarios (id, email, nombre, password_hash, rol, perfil_completado) VALUES (?, ?, ?, ?, ?, 0)'
    )
    .bind(nuevoId, email, nombre, passwordHash, rol)
    .run();

  if (rol === 'COACH') {
    const codigoCoach = `COACH-NEYIMA-${Math.floor(1000 + Math.random() * 9000)}`;
    await db
      .prepare('INSERT INTO coaches (id_usuario, codigo_invitacion) VALUES (?, ?)')
      .bind(nuevoId, codigoCoach)
      .run();
  } else {
    await db
      .prepare('INSERT INTO atletas (id_usuario, id_coach, genero, deporte) VALUES (?, ?, ?, ?)')
      .bind(nuevoId, idCoachAsociado, 'OTRO', 'General')
      .run();
  }

  const user: UsuarioAutenticado = {
    id: nuevoId,
    email,
    nombre,
    rol,
    avatarUrl: null,
    perfilCompletado: false,
  };

  const perfil = await cargarPerfilExtendido(db, user);
  const token = await createSessionToken(user, c.env.JWT_SECRET);
  setSessionCookie(c, token);

  return c.json(
    {
      token,
      user,
      ...perfil,
      mensaje: 'Cuenta creada exitosamente',
    },
    201
  );
});

/**
 * GET /api/auth/me
 * Valida la sesión activa contra D1 y devuelve el perfil completo.
 */
authRoutes.get('/me', authMiddleware, async (c) => {
  const tokenUser = c.get('user');
  const db = c.env.DB;

  const dbUser = await db
    .prepare('SELECT * FROM usuarios WHERE id = ?')
    .bind(tokenUser.id)
    .first<UsuarioDbRow>();

  if (!dbUser) {
    clearSessionCookie(c);
    return c.json(
      { error: 'Sesión inválida', mensaje: 'La cuenta ya no se encuentra activa.' },
      401
    );
  }

  const user = mapearUsuarioDesdeDb(dbUser);
  const perfil = await cargarPerfilExtendido(db, user);

  return c.json({
    user,
    ...perfil,
  });
});

/**
 * POST /api/auth/logout
 * Cierre seguro de sesión invalidando la cookie HttpOnly.
 */
authRoutes.post('/logout', (c) => {
  clearSessionCookie(c);
  return c.json({ success: true, mensaje: 'Sesión finalizada correctamente' });
});

// Rutas secundarias: /google, /onboarding y /change-password
authRoutes.route('/', authProfileRoutes);
