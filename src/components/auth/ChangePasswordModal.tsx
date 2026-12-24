// =====================================================================
// NEYIMA ATHLETIC - MODAL DE CAMBIO DE CONTRASEÑA AUTENTICADO
// =====================================================================

import React, { useState } from 'react';
import { useTraining } from '../../context/TrainingContext';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { AlertBanner } from '../ui/AlertBanner';
import { PasswordInput } from './PasswordInput';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ isOpen, onClose }) => {
  const { cambiarContrasena } = useTraining();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  const resetearYcerrar = () => {
    setActual('');
    setNueva('');
    setConfirmacion('');
    setError(null);
    setExito(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setExito(null);

    if (!actual) {
      setError('Ingresá tu contraseña actual.');
      return;
    }
    if (nueva.length < 8 || !/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(nueva) || !/\d/.test(nueva)) {
      setError('La nueva contraseña debe tener al menos 8 caracteres con letras y números.');
      return;
    }
    if (nueva !== confirmacion) {
      setError('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    setGuardando(true);
    const res = await cambiarContrasena(actual, nueva);
    setGuardando(false);

    if (!res.ok) {
      setError(res.error || 'No se pudo actualizar la contraseña.');
      return;
    }

    setActual('');
    setNueva('');
    setConfirmacion('');
    setExito('Tu contraseña se actualizó correctamente.');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetearYcerrar}
      title="Cambiar contraseña"
      description="Actualizá la clave de acceso de tu cuenta NEYIMA."
      maxWidth="md"
    >
      <div className="space-y-4">
        {error && (
          <AlertBanner status="bad" message={error} onClose={() => setError(null)} />
        )}
        {exito && (
          <AlertBanner status="ok" message={exito} onClose={() => setExito(null)} />
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <PasswordInput
            id="pwd-current"
            label="Contraseña actual"
            value={actual}
            disabled={guardando}
            autoComplete="current-password"
            placeholder="Ingresá tu clave actual"
            onChange={setActual}
          />

          <PasswordInput
            id="pwd-new"
            label="Nueva contraseña"
            value={nueva}
            disabled={guardando}
            autoComplete="new-password"
            placeholder="Mínimo 8 caracteres"
            helperText="Debe combinar al menos una letra y un número."
            onChange={setNueva}
          />

          <PasswordInput
            id="pwd-confirm"
            label="Confirmar nueva contraseña"
            value={confirmacion}
            disabled={guardando}
            autoComplete="new-password"
            placeholder="Repetí la nueva contraseña"
            onChange={setConfirmacion}
          />

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={resetearYcerrar}
              disabled={guardando}
            >
              Cerrar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={guardando}
              aria-busy={guardando}
            >
              {guardando ? 'Guardando...' : 'Actualizar clave'}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
