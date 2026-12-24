// =====================================================================
// NEYIMA ATHLETIC - RUTAS DE PERFIL, ONBOARDING Y GOOGLE OAUTH
// =====================================================================

import { Hono } from 'hono';
import type { Env, RolUsuario, UsuarioAutenticado, UsuarioDbRow, Variables } from '../types';
import { createSessionToken } from '../security/jwt';
import { verifyGoogleIdToken } from '../security/googleAuth';
import {
  hashPassword,
  validarPoliticaContrasena,
  verifyPassword,
} from '../security/password';
import {
  cargarPerfilExtendido,
  mapearUsuarioDesdeDb,
  setSessionCookie,
} from '../security/sessionHelper';
import { authMiddleware } from '../middleware/authMiddleware';

export const authProfileRoutes = new Hono<{ Bindings: Env; Variables: Variables }>();

/**
 * POST /api/auth/google
 * Autenticación federada real con Google OAuth 2.0 (Google ID Token)
 */
authProfileRoutes.post('/google', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  const idToken = typeof body.idToken === 'string' ? body.idToken : '';
  const rolDeseado: RolUsuario = body.rolDeseado === 'COACH' ? 'COACH' : 'ALUMNO';
  const codigoInvitacion =
    typeof body.codigoInvitacion === 'string' ? body.codigoInvitacion.trim().toUpperCase() : '';

  if (!idToken) {
    return c.json({ error: 'Parámetro idToken requerido', mensaje: 'Token de Google requerido.' }, 400);
  }

  const googleUser = await verifyGoogleIdToken(idToken, c.env.GOOGLE_CLIENT_ID);
  if (!googleUser) {
    return c.json(
      {
        error: 'Token de Google inválido o expirado',
        mensaje: 'No fue posible verificar su identidad con Google.',
      },
      401
    );
  }

  const db = c.env.DB;
  const usuarioExistente = await db
    .prepare('SELECT * FROM usuarios WHERE google_sub = ? OR lower(email) = ?')
    .bind(googleUser.googleSub, googleUser.email.toLowerCase())
    .first<UsuarioDbRow>();

  let user: UsuarioAutenticado;

  if (usuarioExistente) {
    if (!usuarioExistente.google_sub) {
      await db
        .prepare('UPDATE usuarios SET google_sub = ?, actualizado_en = CURRENT_TIMESTAMP WHERE id = ?')
        .bind(googleUser.googleSub, usuarioExistente.id)
        .run();
    }

    user = {
      ...mapearUsuarioDesdeDb(usuarioExistente),
      avatarUrl: usuarioExistente.avatar_url || googleUser.picture || null,
    };
  } else {
    const nuevoId = `usr_${crypto.randomUUID().substring(0, 12)}`;

    await db
      .prepare(
        'INSERT INTO usuarios (id, email, nombre, avatar_url, rol, google_sub, perfil_completado) VALUES (?, ?, ?, ?, ?, ?, 0)'
      )
      .bind(nuevoId, googleUser.email, googleUser.name, googleUser.picture || null, rolDeseado, googleUser.googleSub)
      .run();

    if (rolDeseado === 'COACH') {
      const codigoCoach = `COACH-NEYIMA-${Math.floor(1000 + Math.random() * 9000)}`;
      await db
        .prepare('INSERT INTO coaches (id_usuario, codigo_invitacion) VALUES (?, ?)')
        .bind(nuevoId, codigoCoach)
        .run();
    } else {
      let idCoachAsociado: string | null = null;
      if (codigoInvitacion) {
        const coachEncontrado = await db
          .prepare('SELECT id_usuario FROM coaches WHERE upper(codigo_invitacion) = ?')
          .bind(codigoInvitacion)
          .first<{ id_usuario: string }>();

        if (coachEncontrado) {
          idCoachAsociado = coachEncontrado.id_usuario;
        }
      }

      await db
        .prepare('INSERT INTO atletas (id_usuario, id_coach, genero, deporte) VALUES (?, ?, ?, ?)')
        .bind(nuevoId, idCoachAsociado, 'OTRO', 'General')
        .run();
    }

    user = {
      id: nuevoId,
      email: googleUser.email,
      nombre: googleUser.name,
      rol: rolDeseado,
      avatarUrl: googleUser.picture || null,
      perfilCompletado: false,
    };
  }

  const perfil = await cargarPerfilExtendido(db, user);
  const token = await createSessionToken(user, c.env.JWT_SECRET);
  setSessionCookie(c, token);

  return c.json({
    token,
    user,
    ...perfil,
    mensaje: 'Autenticación con Google exitosa',
  });
});

/**
 * POST /api/auth/onboarding
 * Completa el perfil respetando estrictamente el rol de la cuenta autenticada.
 */
authProfileRoutes.post('/onboarding', authMiddleware, async (c) => {
  const currentUser = c.get('user');
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  const db = c.env.DB;

  const nombreActualizado =
    typeof body.nombre === 'string' && body.nombre.trim().length >= 3
      ? body.nombre.trim()
      : currentUser.nombre;

  if (currentUser.rol === 'COACH') {
    const institucion = typeof body.institucion === 'string' ? body.institucion.trim() || null : null;
    const especialidad = typeof body.especialidad === 'string' ? body.especialidad.trim() || null : null;
    const biografia = typeof body.biografia === 'string' ? body.biografia.trim() || null : null;

    await db
      .prepare(
        'UPDATE coaches SET institucion = ?, especialidad = ?, biografia = ?, actualizado_en = CURRENT_TIMESTAMP WHERE id_usuario = ?'
      )
      .bind(institucion, especialidad, biografia, currentUser.id)
      .run();
  } else {
    const genero =
      body.genero === 'F' || body.genero === 'M' || body.genero === 'OTRO' ? body.genero : 'OTRO';
    const fechaNacimiento = typeof body.fechaNacimiento === 'string' ? body.fechaNacimiento || null : null;
    const deporte = typeof body.deporte === 'string' && body.deporte.trim() ? body.deporte.trim() : 'Fuerza';
    const posicion = typeof body.posicion === 'string' ? body.posicion.trim() || null : null;
    const club = typeof body.club === 'string' ? body.club.trim() || null : null;
    const diasSemana = Number(body.diasSemana) > 0 ? Math.min(7, Math.max(1, Number(body.diasSemana))) : 4;
    const pesoKg = body.pesoKg ? Number(body.pesoKg) : null;
    const alturaCm = body.alturaCm ? Number(body.alturaCm) : null;
    const monitorearCiclo = Boolean(body.monitorearCiclo) && genero === 'F';
    const fum = monitorearCiclo && typeof body.fum === 'string' ? body.fum || null : null;
    const duracionCiclo = body.duracionCiclo ? Number.parseInt(String(body.duracionCiclo), 10) : 28;
    const compartirCiclo = body.compartirCiclo !== false;
    const codigoCoach =
      typeof body.codigoCoach === 'string' ? body.codigoCoach.trim().toUpperCase() : '';

    let idCoach: string | null = null;
    if (codigoCoach) {
      const coach = await db
        .prepare('SELECT id_usuario FROM coaches WHERE upper(codigo_invitacion) = ?')
        .bind(codigoCoach)
        .first<{ id_usuario: string }>();
      if (coach) idCoach = coach.id_usuario;
    }

    await db
      .prepare(
        `UPDATE atletas SET
          club = COALESCE(?, club),
          genero = ?,
          fecha_nacimiento = ?,
          deporte = ?,
          posicion = ?,
          dias_semana = ?,
          peso_kg = ?,
          altura_cm = ?,
          monitoreo_ciclo_activo = ?,
          fum = ?,
          duracion_ciclo_dias = ?,
          compartir_ciclo_coach = ?,
          id_coach = COALESCE(?, id_coach),
          actualizado_en = CURRENT_TIMESTAMP
        WHERE id_usuario = ?`
      )
      .bind(
        club,
        genero,
        fechaNacimiento,
        deporte,
        posicion,
        diasSemana,
        pesoKg,
        alturaCm,
        monitorearCiclo ? 1 : 0,
        fum,
        Number.isFinite(duracionCiclo) ? duracionCiclo : 28,
        compartirCiclo ? 1 : 0,
        idCoach,
        currentUser.id
      )
      .run();
  }

  await db
    .prepare('UPDATE usuarios SET nombre = ?, perfil_completado = 1, actualizado_en = CURRENT_TIMESTAMP WHERE id = ?')
    .bind(nombreActualizado, currentUser.id)
    .run();

  const updatedUser: UsuarioAutenticado = {
    ...currentUser,
    nombre: nombreActualizado,
    perfilCompletado: true,
  };

  const perfil = await cargarPerfilExtendido(db, updatedUser);
  const newToken = await createSessionToken(updatedUser, c.env.JWT_SECRET);
  setSessionCookie(c, newToken);

  return c.json({
    token: newToken,
    user: updatedUser,
    ...perfil,
    mensaje: 'Perfil configurado exitosamente',
  });
});

/**
 * POST /api/auth/change-password
 * Permite al usuario autenticado actualizar su propia contraseña.
 */
authProfileRoutes.post('/change-password', authMiddleware, async (c) => {
  const currentUser = c.get('user');
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  const errorPolitica = validarPoliticaContrasena(newPassword);
  if (errorPolitica) {
    return c.json({ error: 'Contraseña inválida', mensaje: errorPolitica }, 400);
  }

  const db = c.env.DB;
  const dbUser = await db
    .prepare('SELECT password_hash FROM usuarios WHERE id = ?')
    .bind(currentUser.id)
    .first<{ password_hash: string | null }>();

  if (!dbUser) {
    return c.json({ error: 'Usuario no encontrado', mensaje: 'No pudimos verificar tu cuenta.' }, 404);
  }

  if (dbUser.password_hash) {
    if (!currentPassword) {
      return c.json(
        { error: 'Contraseña actual requerida', mensaje: 'Ingresá tu contraseña actual.' },
        400
      );
    }
    const coincide = await verifyPassword(currentPassword, dbUser.password_hash);
    if (!coincide) {
      return c.json(
        { error: 'Contraseña actual incorrecta', mensaje: 'La contraseña actual no coincide.' },
        401
      );
    }
  }

  const nuevoHash = await hashPassword(newPassword);
  await db
    .prepare('UPDATE usuarios SET password_hash = ?, actualizado_en = CURRENT_TIMESTAMP WHERE id = ?')
    .bind(nuevoHash, currentUser.id)
    .run();

  return c.json({
    success: true,
    mensaje: 'Contraseña actualizada correctamente.',
  });
});
