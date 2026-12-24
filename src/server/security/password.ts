// =====================================================================
// NEYIMA ATHLETIC - SERVICIO DE CONTRASEÑAS SEGURAS (PBKDF2-SHA256)
// 100% compatible con Web Crypto API (Cloudflare Workers & Node 20+)
// =====================================================================

const PBKDF2_PREFIX = 'pbkdf2_sha256';
// Máximo soportado por el runtime Web Crypto de Cloudflare Workers
const DEFAULT_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const DERIVED_KEY_BITS = 256;

const AMBIGUOUS_FREE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const AMBIGUOUS_FREE_DIGITS = '23456789';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const buffer = new ArrayBuffer(hex.length / 2);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function derivePbkdf2Bits(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number
): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    DERIVED_KEY_BITS
  );

  return new Uint8Array(derived);
}

/**
 * Valida la política mínima de seguridad para crear o cambiar contraseñas.
 * Retorna null si es válida, o un mensaje legible en español si no cumple.
 */
export function validarPoliticaContrasena(password: string): string | null {
  if (!password || password.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }
  if (password.length > 128) {
    return 'La contraseña no puede superar los 128 caracteres.';
  }
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(password) || !/\d/.test(password)) {
    return 'La contraseña debe incluir al menos una letra y un número.';
  }
  return null;
}

/**
 * Genera un hash seguro PBKDF2-SHA256 con salt aleatorio por usuario.
 */
export async function hashPassword(password: string): Promise<string> {
  const saltBuffer = new ArrayBuffer(SALT_BYTES);
  const salt = new Uint8Array(saltBuffer);
  crypto.getRandomValues(salt);

  const derived = await derivePbkdf2Bits(password, salt, DEFAULT_ITERATIONS);
  return `${PBKDF2_PREFIX}$${DEFAULT_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(derived)}`;
}

/**
 * Verifica una contraseña contra su hash almacenado en tiempo constante.
 */
export async function verifyPassword(
  password: string,
  storedHash: string | null | undefined
): Promise<boolean> {
  if (!password || !storedHash || typeof storedHash !== 'string') {
    return false;
  }

  const parts = storedHash.split('$');
  if (parts.length !== 4) return false;

  const [prefix, iterStr, saltHex, expectedHex] = parts;
  if (prefix !== PBKDF2_PREFIX) return false;

  const iterations = Number.parseInt(iterStr, 10);
  if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 100_000) {
    return false;
  }

  const salt = hexToBytes(saltHex);
  const expected = hexToBytes(expectedHex);
  if (!salt || !expected || salt.length < 8 || expected.length !== DERIVED_KEY_BITS / 8) {
    return false;
  }

  try {
    const derived = await derivePbkdf2Bits(password, salt, iterations);
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/**
 * Genera una contraseña temporal legible y segura (cumple política mínima)
 * para que el Coach la entregue al dar de alta a un atleta.
 */
export function generarContrasenaTemporal(): string {
  const randomBytes = new Uint8Array(8);
  crypto.getRandomValues(randomBytes);

  const bloqueLetras = Array.from(randomBytes.slice(0, 4), (b) =>
    AMBIGUOUS_FREE_LETTERS[b % AMBIGUOUS_FREE_LETTERS.length]
  ).join('');
  const bloqueNumeros = Array.from(randomBytes.slice(4, 8), (b) =>
    AMBIGUOUS_FREE_DIGITS[b % AMBIGUOUS_FREE_DIGITS.length]
  ).join('');

  return `Nym-${bloqueLetras}-${bloqueNumeros}`;
}
