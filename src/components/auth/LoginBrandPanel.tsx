// =====================================================================
// NEYIMA ATHLETIC - PANEL EDITORIAL DE MARCA PARA LOGIN (CLARO Y OSCURO)
// Fiel a las maquetas oficiales loginb-claro y loginb-oscuro
// =====================================================================

import React from 'react';

const PILARES_METODOLOGICOS = [
  'Cargas por %1RM',
  'Sueño y HRV',
  'Progreso visible',
] as const;

export const LoginBrandPanel: React.FC = () => {
  return (
    <aside
      aria-label="Identidad NEYIMA Athletic Performance OS"
      className="hidden lg:flex lg:flex-1 bg-[var(--login-hero-bg)] relative flex-col justify-end p-12 xl:p-16 2xl:p-20 overflow-hidden select-none transition-colors"
    >
      {/* Composición geométrica oficial NEYIMA */}
      <div
        className="pointer-events-none absolute w-[520px] h-[520px] xl:w-[560px] xl:h-[560px] rounded-full bg-[var(--login-hero-circle-lg)] right-[-140px] top-[-120px] transition-colors"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute w-[300px] h-[300px] xl:w-[320px] xl:h-[320px] rounded-full bg-[var(--login-hero-circle-md)] right-[140px] top-[190px] transition-colors"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute w-[120px] h-[120px] rounded-full bg-[var(--rojo)] right-[88px] top-[148px] shadow-lg"
        aria-hidden="true"
      />

      {/* Frase rectora y pilares fisiológicos */}
      <div className="relative z-10 max-w-lg space-y-6">
        <h2 className="text-4xl font-extrabold text-[var(--login-hero-text)] tracking-[-0.025em] leading-[1.15]">
          Entrená con plan.{' '}
          <br />
          Recuperá con datos.
        </h2>

        <div className="flex flex-wrap gap-2.5">
          {PILARES_METODOLOGICOS.map((pilar) => (
            <span
              key={pilar}
              className="rounded-full bg-[var(--login-hero-pill-bg)] text-[var(--login-hero-pill-txt)] border border-[var(--login-hero-pill-bord)] font-bold text-sm px-4 py-2.5 leading-none"
            >
              {pilar}
            </span>
          ))}
        </div>
      </div>
    </aside>
  );
};
