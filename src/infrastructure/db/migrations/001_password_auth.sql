-- =====================================================================
-- MIGRACIÓN 001: AUTENTICACIÓN CON CONTRASEÑA (PBKDF2-SHA256) Y CLUB
-- Ejecutar sobre bases D1 ya inicializadas antes de actualizar el Worker:
--   npx wrangler d1 execute neyen-performance-db --remote --file=src/infrastructure/db/migrations/001_password_auth.sql
-- =====================================================================

ALTER TABLE usuarios ADD COLUMN password_hash TEXT;
ALTER TABLE atletas ADD COLUMN club TEXT;
ALTER TABLE atletas ADD COLUMN nivel_rendimiento TEXT DEFAULT 'Competitivo';
ALTER TABLE atletas ADD COLUMN dias_semana INTEGER DEFAULT 4;
