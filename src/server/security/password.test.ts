import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generarContrasenaTemporal,
  hashPassword,
  validarPoliticaContrasena,
  verifyPassword,
} from './password.ts';

describe('Seguridad de contraseñas PBKDF2-SHA256', () => {
  it('genera hashes distintos con salt único para la misma contraseña y los verifica', async () => {
    const hash1 = await hashPassword('Atleta2026!');
    const hash2 = await hashPassword('Atleta2026!');

    assert.notEqual(hash1, hash2);
    assert.ok(hash1.startsWith('pbkdf2_sha256$100000$'));
    assert.equal(await verifyPassword('Atleta2026!', hash1), true);
    assert.equal(await verifyPassword('Atleta2026!', hash2), true);
  });

  it('rechaza contraseñas incorrectas, vacías o hashes malformados', async () => {
    const hash = await hashPassword('Coach2026!');

    assert.equal(await verifyPassword('Coach2026', hash), false);
    assert.equal(await verifyPassword('otraClave99', hash), false);
    assert.equal(await verifyPassword('', hash), false);
    assert.equal(await verifyPassword('Coach2026!', null), false);
    assert.equal(await verifyPassword('Coach2026!', 'formato-invalido'), false);
    assert.equal(await verifyPassword('Coach2026!', 'pbkdf2_sha256$100000$zz$aa'), false);
  });

  it('aplica la política mínima de seguridad de contraseñas', () => {
    assert.notEqual(validarPoliticaContrasena('1234567'), null);
    assert.notEqual(validarPoliticaContrasena('sololetras'), null);
    assert.notEqual(validarPoliticaContrasena('12345678'), null);
    assert.equal(validarPoliticaContrasena('Atleta2026'), null);
  });

  it('genera contraseñas temporales válidas según la política', () => {
    const temp1 = generarContrasenaTemporal();
    const temp2 = generarContrasenaTemporal();

    assert.equal(validarPoliticaContrasena(temp1), null);
    assert.equal(validarPoliticaContrasena(temp2), null);
    assert.notEqual(temp1, temp2);
  });
});
