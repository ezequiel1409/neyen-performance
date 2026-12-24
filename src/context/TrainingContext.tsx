// =====================================================================
// NEYEN ATHLETIC - CONTEXTO GLOBAL DE ENTRENAMIENTO (ESTADO REACTIVO)
// =====================================================================

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  api,
  type ApiCoachProfileDTO,
  type ApiUserDTO,
  type AuthSessionPayload,
} from '../infrastructure/api/client';
import {
  limpiarClavesAuthLegadas,
  sincronizarAtletaDeSesion,
} from './sessionHydration';
import {
  ATLETA_FEMENINA_DEMO,
  ATLETA_FEMENINA_2_DEMO,
  ATLETA_MASCULINO_DEMO,
  ATLETA_PERSONALIZADO_DEMO,
  BANCO_EJERCICIOS_INICIAL,
  CATEGORIAS_INICIALES,
  EQUIPAMIENTOS_INICIALES,
  HISTORIAL_SESIONES_DEMO,
  MACROCICLO_NEYEN_DEMO,
} from '../data/seedData';
import {
  Atleta,
  CategoriaEjercicio,
  Ejercicio,
  FeedbackEntrenamiento,
  PlanMacrociclo,
  SesionCompletadaAtleta,
  TestCapacidadFisica,
  TestFuerzaMaxima,
  TipoEquipamiento,
} from '../types';
import {
  calcularCargaInternaFoster,
  calcularUnRepeticionMaximaBrzycki,
  calcularUnRepeticionMaximaEpley,
} from '../utils/trainingMath';

interface AuthActionResult {
  ok: boolean;
  error?: string;
}

interface CrearAtletaOpciones {
  email?: string;
  passwordInicial?: string;
}

interface CrearAtletaResult {
  ok: boolean;
  passwordInicial?: string;
  passwordGeneradaAutomaticamente?: boolean;
  error?: string;
}

interface TrainingContextType {
  // Autenticación & Sesión verificada en servidor (sin selector manual de roles)
  estaAutenticado: boolean;
  verificandoSesion: boolean;
  perfilCompletado: boolean;
  usuarioActual: ApiUserDTO | null;
  perfilCoach: ApiCoachProfileDTO | null;
  usuarioEmail: string;
  rolActivo: 'COACH' | 'ALUMNO';
  iniciarSesionConCredenciales: (email: string, password: string) => Promise<AuthActionResult>;
  registrarCuenta: (datos: {
    nombre: string;
    email: string;
    password: string;
    rol: 'COACH' | 'ALUMNO';
    codigoInvitacion?: string;
  }) => Promise<AuthActionResult>;
  iniciarSesionConGoogle: (
    idToken: string,
    rolDeseado?: 'COACH' | 'ALUMNO',
    codigoInvitacion?: string
  ) => Promise<AuthActionResult>;
  cambiarContrasena: (currentPassword: string, newPassword: string) => Promise<AuthActionResult>;
  completarPerfil: (
    datosPerfil: Partial<Atleta>,
    datosBackend?: Record<string, unknown>
  ) => Promise<AuthActionResult>;
  cerrarSesion: () => Promise<void>;

  // Atleta seleccionado y Clubes
  atletaSeleccionadoId: string;
  setAtletaSeleccionadoId: (id: string) => void;
  atletaActual: Atleta;
  atletas: Atleta[];
  agregarAtleta: (atleta: Atleta, opciones?: CrearAtletaOpciones) => Promise<CrearAtletaResult>;
  clubes: string[];
  agregarClub: (nombreClub: string) => void;

  // Banco de ejercicios y tablas maestras
  ejercicios: Ejercicio[];
  categorias: CategoriaEjercicio[];
  equipamientos: TipoEquipamiento[];
  agregarEjercicio: (ejercicio: Ejercicio) => void;
  actualizarEjercicio: (ejercicio: Ejercicio) => void;
  eliminarEjercicio: (id: string) => void;
  agregarCategoria: (categoria: CategoriaEjercicio) => void;
  agregarEquipamiento: (equipamiento: TipoEquipamiento) => void;

  // Tests del atleta
  testsFuerza: TestFuerzaMaxima[];
  agregarOActualizarTestFuerza: (test: Omit<TestFuerzaMaxima, 'identificadorTest' | 'unaRepeticionMaximaEstimadaEpley' | 'unaRepeticionMaximaEstimadaBrzycki' | 'unaRepeticionMaximaEfectiva'>) => void;
  testsFisicos: TestCapacidadFisica[];

  // Planificación
  macrociclo: PlanMacrociclo;
  actualizarMacrociclo: (macro: PlanMacrociclo) => void;

  // Historial de sesiones y feedback
  historialSesiones: SesionCompletadaAtleta[];
  finalizarSesionEntrenamiento: (params: {
    identificadorSesionOriginal: string;
    duracionRealMinutos: number;
    feedback: FeedbackEntrenamiento;
  }) => void;

  // Fisiología Femenina
  reportarRetrasoMenstrual: (atletaId: string) => void;
  resetearRetrasoMenstrual: (atletaId: string) => void;
  actualizarPreferenciasCiclo: (
    atletaId: string,
    preferencias: {
      aplicarAjusteHormonalAutomatico?: boolean;
      compartirCicloConCoach?: boolean;
    }
  ) => void;

  // MLP
  agregarFotoProgreso: (atletaId: string, urlFoto: string, tipoVista: 'FRENTE' | 'PERFIL' | 'ESPALDA', observaciones?: string) => void;
  sincronizarSmartwatchMock: (atletaId: string) => void;
}

const TrainingContext = createContext<TrainingContextType | null>(null);

const STORAGE_KEY = 'neyen_performance_state_v3';

export const TrainingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [usuarioActual, setUsuarioActual] = useState<ApiUserDTO | null>(null);
  const [perfilCoach, setPerfilCoach] = useState<ApiCoachProfileDTO | null>(null);
  const [verificandoSesion, setVerificandoSesion] = useState<boolean>(true);
  const [atletaSeleccionadoId, setAtletaSeleccionadoId] = useState<string>('AL0001');

  const estaAutenticado = Boolean(usuarioActual);
  const perfilCompletado = Boolean(usuarioActual?.perfilCompletado);
  const usuarioEmail = usuarioActual?.email || '';
  const rolActivo: 'COACH' | 'ALUMNO' = usuarioActual?.rol || 'ALUMNO';

  const [atletas, setAtletas] = useState<Atleta[]>([
    ATLETA_FEMENINA_DEMO,
    ATLETA_MASCULINO_DEMO,
    ATLETA_FEMENINA_2_DEMO,
    ATLETA_PERSONALIZADO_DEMO,
  ]);

  const [clubesBase, setClubesBase] = useState<string[]>([
    'Club Atlético Obras',
    'Club Atlético River Plate',
    'NEYIMA Running Club',
  ]);

  const clubes = Array.from(
    new Set([
      ...clubesBase,
      ...atletas
        .map((a) => a.identificadorEquipoPerteneciente)
        .filter((c): c is string => Boolean(c && c.trim())),
    ])
  );

  const agregarClub = (nombreClub: string) => {
    const limpio = nombreClub.trim();
    if (!limpio) return;
    setClubesBase((prev) => (prev.includes(limpio) ? prev : [...prev, limpio]));
  };

  const aplicarSesionAutenticada = useCallback((payload: AuthSessionPayload) => {
    limpiarClavesAuthLegadas();
    setUsuarioActual(payload.user);
    setPerfilCoach(payload.coach || null);

    if (payload.user.rol === 'ALUMNO') {
      setAtletas((prev) => {
        const { atletasActualizados, atletaId } = sincronizarAtletaDeSesion(
          prev,
          payload.user,
          payload.atleta
        );
        setAtletaSeleccionadoId(atletaId);
        return atletasActualizados;
      });
    }
  }, []);

  // Hidratar sesión real verificada por servidor al cargar la aplicación
  useEffect(() => {
    let cancelado = false;
    limpiarClavesAuthLegadas();

    api
      .getMe()
      .then((res) => {
        if (cancelado) return;
        if (res.data?.user) {
          aplicarSesionAutenticada(res.data);
        } else {
          setUsuarioActual(null);
          setPerfilCoach(null);
        }
      })
      .finally(() => {
        if (!cancelado) setVerificandoSesion(false);
      });

    return () => {
      cancelado = true;
    };
  }, [aplicarSesionAutenticada]);

  const iniciarSesionConCredenciales = async (
    email: string,
    password: string
  ): Promise<AuthActionResult> => {
    const res = await api.login(email.trim(), password);
    if (res.error || !res.data?.user) {
      return { ok: false, error: res.error || 'No se pudo iniciar sesión.' };
    }
    aplicarSesionAutenticada(res.data);
    return { ok: true };
  };

  const registrarCuenta = async (datos: {
    nombre: string;
    email: string;
    password: string;
    rol: 'COACH' | 'ALUMNO';
    codigoInvitacion?: string;
  }): Promise<AuthActionResult> => {
    const res = await api.register(datos);
    if (res.error || !res.data?.user) {
      return { ok: false, error: res.error || 'No se pudo crear la cuenta.' };
    }
    aplicarSesionAutenticada(res.data);
    return { ok: true };
  };

  const iniciarSesionConGoogle = async (
    idToken: string,
    rolDeseado?: 'COACH' | 'ALUMNO',
    codigoInvitacion?: string
  ): Promise<AuthActionResult> => {
    const res = await api.loginWithGoogle(idToken, rolDeseado, codigoInvitacion);
    if (res.error || !res.data?.user) {
      return { ok: false, error: res.error || 'No se pudo verificar tu cuenta de Google.' };
    }
    aplicarSesionAutenticada(res.data);
    return { ok: true };
  };

  const cambiarContrasena = async (
    currentPassword: string,
    newPassword: string
  ): Promise<AuthActionResult> => {
    const res = await api.changePassword(currentPassword, newPassword);
    if (res.error || !res.data?.success) {
      return { ok: false, error: res.error || 'No se pudo actualizar la contraseña.' };
    }
    return { ok: true };
  };

  const cerrarSesion = async (): Promise<void> => {
    await api.logout().catch(() => {});
    limpiarClavesAuthLegadas();
    setUsuarioActual(null);
    setPerfilCoach(null);
  };
  const [ejercicios, setEjercicios] = useState<Ejercicio[]>(BANCO_EJERCICIOS_INICIAL);
  const [categorias, setCategorias] = useState<CategoriaEjercicio[]>(CATEGORIAS_INICIALES);
  const [equipamientos, setEquipamientos] = useState<TipoEquipamiento[]>(EQUIPAMIENTOS_INICIALES);
  const [macrociclo, setMacrociclo] = useState<PlanMacrociclo>(MACROCICLO_NEYEN_DEMO);
  const [historialSesiones, setHistorialSesiones] = useState<SesionCompletadaAtleta[]>(HISTORIAL_SESIONES_DEMO);

  // Tests iniciales de fuerza de Sofía Rodríguez (AL0001) basados en la planilla
  const [testsFuerza, setTestsFuerza] = useState<TestFuerzaMaxima[]>([
    {
      identificadorTest: 'TEST-F-01',
      identificadorAtleta: 'AL0001',
      identificadorEjercicioBase: 'EX0001', // Sentadilla trasera
      nombreEjercicioEvaluado: 'Sentadilla Trasera con barra',
      pesoLevantadoKilogramos: 90,
      repeticionesRealizadas: 3,
      unaRepeticionMaximaEstimadaEpley: 99.0,
      unaRepeticionMaximaEstimadaBrzycki: 95.3,
      unaRepeticionMaximaEfectiva: 99.0,
      fechaEvaluacion: '2026-09-15',
      faseCicloMenstrualMomentoEvaluacion: 'FOLICULAR',
    },
    {
      identificadorTest: 'TEST-F-02',
      identificadorAtleta: 'AL0001',
      identificadorEjercicioBase: 'EX0006', // Press plano
      nombreEjercicioEvaluado: 'Press de Pecho Plano con barra',
      pesoLevantadoKilogramos: 125,
      repeticionesRealizadas: 4,
      unaRepeticionMaximaEstimadaEpley: 141.7,
      unaRepeticionMaximaEstimadaBrzycki: 136.4,
      unaRepeticionMaximaEfectiva: 141.7,
      fechaEvaluacion: '2026-09-16',
      faseCicloMenstrualMomentoEvaluacion: 'FOLICULAR',
    },
    {
      identificadorTest: 'TEST-F-03',
      identificadorAtleta: 'AL0001',
      identificadorEjercicioBase: 'EX0004', // Peso muerto
      nombreEjercicioEvaluado: 'Peso Muerto Convencional',
      pesoLevantadoKilogramos: 240,
      repeticionesRealizadas: 3,
      unaRepeticionMaximaEstimadaEpley: 264.0,
      unaRepeticionMaximaEstimadaBrzycki: 254.1,
      unaRepeticionMaximaEfectiva: 264.0,
      fechaEvaluacion: '2026-09-17',
      faseCicloMenstrualMomentoEvaluacion: 'OVULATORIA',
    },
    {
      identificadorTest: 'TEST-F-04',
      identificadorAtleta: 'AL0001',
      identificadorEjercicioBase: 'EX0005', // Hip Thrust
      nombreEjercicioEvaluado: 'Empuje de Cadera / Hip Thrust',
      pesoLevantadoKilogramos: 160,
      repeticionesRealizadas: 5,
      unaRepeticionMaximaEstimadaEpley: 186.7,
      unaRepeticionMaximaEstimadaBrzycki: 180.0,
      unaRepeticionMaximaEfectiva: 186.7,
      fechaEvaluacion: '2026-09-18',
    },
    {
      identificadorTest: 'TEST-F-05',
      identificadorAtleta: 'AL0002',
      identificadorEjercicioBase: 'EX0001',
      nombreEjercicioEvaluado: 'Sentadilla Trasera con barra',
      pesoLevantadoKilogramos: 120,
      repeticionesRealizadas: 4,
      unaRepeticionMaximaEstimadaEpley: 136.0,
      unaRepeticionMaximaEstimadaBrzycki: 130.9,
      unaRepeticionMaximaEfectiva: 136.0,
      fechaEvaluacion: '2026-10-05',
    },
    {
      identificadorTest: 'TEST-F-06',
      identificadorAtleta: 'AL0002',
      identificadorEjercicioBase: 'EX0006',
      nombreEjercicioEvaluado: 'Press de Pecho Plano con barra',
      pesoLevantadoKilogramos: 95,
      repeticionesRealizadas: 3,
      unaRepeticionMaximaEstimadaEpley: 104.5,
      unaRepeticionMaximaEstimadaBrzycki: 100.6,
      unaRepeticionMaximaEfectiva: 104.5,
      fechaEvaluacion: '2026-10-06',
    },
    {
      identificadorTest: 'TEST-F-07',
      identificadorAtleta: 'AL0003',
      identificadorEjercicioBase: 'EX0001',
      nombreEjercicioEvaluado: 'Sentadilla Trasera con barra',
      pesoLevantadoKilogramos: 78,
      repeticionesRealizadas: 4,
      unaRepeticionMaximaEstimadaEpley: 88.4,
      unaRepeticionMaximaEstimadaBrzycki: 85.1,
      unaRepeticionMaximaEfectiva: 85.1,
      fechaEvaluacion: '2026-10-12',
      faseCicloMenstrualMomentoEvaluacion: 'FOLICULAR',
    },
  ]);

  const [testsFisicos] = useState<TestCapacidadFisica[]>([
    {
      identificadorTest: 'TEST-FIS-01',
      identificadorAtleta: 'AL0001',
      fechaEvaluacion: '2026-09-20',
      saltoContramovimientoCentimetros: 38.5, // CMJ
      saltoDesdeSentadillaCentimetros: 34.0, // SJ
      velocidadSprintDiezMetrosSegundos: 1.75,
      velocidadSprintVeinteMetrosSegundos: 3.05,
      velocidadSprintTreintaMetrosSegundos: 4.25,
      resistenciaPlanchaIsometricaSegundos: 150,
      testResistenciaAerobicaCooperMetros: 2650,
    },
  ]);

  // Cargar estado inicial persistido si existe
  useEffect(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      if (guardado) {
        const parsed = JSON.parse(guardado);
        if (parsed.atletas) setAtletas(parsed.atletas);
        if (parsed.ejercicios) setEjercicios(parsed.ejercicios);
        if (parsed.categorias) setCategorias(parsed.categorias);
        if (parsed.equipamientos) setEquipamientos(parsed.equipamientos);
        if (parsed.testsFuerza) setTestsFuerza(parsed.testsFuerza);
        if (parsed.macrociclo) setMacrociclo(parsed.macrociclo);
        if (parsed.historialSesiones) setHistorialSesiones(parsed.historialSesiones);
      }
    } catch {
      console.warn('No se pudo cargar el estado guardado, usando seed data.');
    }
  }, []);

  // Guardar en localStorage ante cambios
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          atletas,
          ejercicios,
          categorias,
          equipamientos,
          testsFuerza,
          macrociclo,
          historialSesiones,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [atletas, ejercicios, categorias, equipamientos, testsFuerza, macrociclo, historialSesiones]);

  const atletaActual = atletas.find((a) => a.identificadorAtleta === atletaSeleccionadoId) || atletas[0];

  const agregarAtleta = async (
    nuevo: Atleta,
    opciones?: CrearAtletaOpciones
  ): Promise<CrearAtletaResult> => {
    const emailFinal =
      opciones?.email?.trim().toLowerCase() ||
      `${nuevo.identificadorAtleta.toLowerCase()}@neyima.com`;

    const res = await api.createAthlete({
      nombre: nuevo.nombreCompleto,
      email: emailFinal,
      passwordInicial: opciones?.passwordInicial,
      deporte: nuevo.deportePracticado,
      genero: nuevo.generoAtleta,
      club: nuevo.identificadorEquipoPerteneciente,
      nivel: nuevo.nivelRendimientoDeportivo,
      pesoKg: nuevo.pesoCorporalKilogramos,
      alturaCm: nuevo.alturaCentimetros,
      fum: nuevo.datosCicloMenstrual?.fechaUltimaMenstruacion,
      duracionCiclo: nuevo.datosCicloMenstrual?.duracionPromedioCicloDias,
    });

    if (res.error || !res.data?.success) {
      return {
        ok: false,
        error: res.error || 'No se pudo registrar el atleta en el servidor.',
      };
    }

    const atletaConIdBackend: Atleta = {
      ...nuevo,
      identificadorAtleta: res.data.atleta.id || nuevo.identificadorAtleta,
    };
    setAtletas((prev) => [atletaConIdBackend, ...prev]);

    return {
      ok: true,
      passwordInicial: res.data.passwordInicial,
      passwordGeneradaAutomaticamente: res.data.passwordGeneradaAutomaticamente,
    };
  };

  const completarPerfil = async (
    datosPerfil: Partial<Atleta>,
    datosBackend?: Record<string, unknown>
  ): Promise<AuthActionResult> => {
    const payloadBackend: Record<string, unknown> = {
      nombre: datosPerfil.nombreCompleto || usuarioActual?.nombre,
      genero: datosPerfil.generoAtleta,
      fechaNacimiento: datosPerfil.fechaNacimiento,
      deporte: datosPerfil.deportePracticado,
      posicion: datosPerfil.posicionEnElCampoDeJuego,
      club: datosPerfil.identificadorEquipoPerteneciente,
      diasSemana: datosPerfil.diasDisponiblesParaEntrenarPorSemana,
      pesoKg: datosPerfil.pesoCorporalKilogramos,
      alturaCm: datosPerfil.alturaCentimetros,
      monitorearCiclo: Boolean(datosPerfil.datosCicloMenstrual?.activo),
      fum: datosPerfil.datosCicloMenstrual?.fechaUltimaMenstruacion,
      duracionCiclo: datosPerfil.datosCicloMenstrual?.duracionPromedioCicloDias,
      compartirCiclo: datosPerfil.datosCicloMenstrual?.compartirCicloConCoach,
      ...datosBackend,
    };

    const res = await api.submitOnboarding(payloadBackend);
    if (res.error || !res.data?.user) {
      return { ok: false, error: res.error || 'No se pudo guardar tu perfil.' };
    }

    aplicarSesionAutenticada(res.data);

    if (rolActivo === 'ALUMNO' && Object.keys(datosPerfil).length > 0) {
      setAtletas((prev) =>
        prev.map((a) =>
          a.identificadorAtleta === atletaSeleccionadoId || a.identificadorAtleta === res.data?.user.id
            ? { ...a, ...datosPerfil }
            : a
        )
      );
    }

    return { ok: true };
  };

  const agregarEjercicio = (nuevo: Ejercicio) => {
    setEjercicios((prev) => [nuevo, ...prev]);
  };

  const actualizarEjercicio = (actualizado: Ejercicio) => {
    setEjercicios((prev) =>
      prev.map((e) => (e.identificadorEjercicio === actualizado.identificadorEjercicio ? actualizado : e))
    );
  };

  const eliminarEjercicio = (id: string) => {
    setEjercicios((prev) => prev.filter((e) => e.identificadorEjercicio !== id));
  };

  const agregarCategoria = (nueva: CategoriaEjercicio) => {
    setCategorias((prev) => [...prev, nueva]);
  };

  const agregarEquipamiento = (nuevo: TipoEquipamiento) => {
    setEquipamientos((prev) => [...prev, nuevo]);
  };

  const agregarOActualizarTestFuerza = (
    testData: Omit<TestFuerzaMaxima, 'identificadorTest' | 'unaRepeticionMaximaEstimadaEpley' | 'unaRepeticionMaximaEstimadaBrzycki' | 'unaRepeticionMaximaEfectiva'>
  ) => {
    const epley = calcularUnRepeticionMaximaEpley(testData.pesoLevantadoKilogramos, testData.repeticionesRealizadas);
    const brzycki = calcularUnRepeticionMaximaBrzycki(testData.pesoLevantadoKilogramos, testData.repeticionesRealizadas);
    const efectiva = atletaActual.formulaCalculoRepeticionMaximaPreferida === 'BRZYCKI' ? brzycki : epley;

    const nuevoTest: TestFuerzaMaxima = {
      ...testData,
      identificadorTest: `TEST-F-${Date.now()}`,
      unaRepeticionMaximaEstimadaEpley: epley,
      unaRepeticionMaximaEstimadaBrzycki: brzycki,
      unaRepeticionMaximaEfectiva: efectiva,
    };

    setTestsFuerza((prev) => {
      // Reemplaza si ya existe para este ejercicio y atleta o agrega
      const filtrados = prev.filter(
        (t) => !(t.identificadorAtleta === testData.identificadorAtleta && t.identificadorEjercicioBase === testData.identificadorEjercicioBase)
      );
      return [nuevoTest, ...filtrados];
    });

    api
      .submit1rmEvaluation({
        idAtleta: 'usr_atleta_demo',
        idEjercicioBase: testData.identificadorEjercicioBase,
        pesoLevantadoKg: testData.pesoLevantadoKilogramos,
        repeticionesRealizadas: testData.repeticionesRealizadas,
        formulaPreferida: atletaActual.formulaCalculoRepeticionMaximaPreferida || 'EPLEY',
      })
      .catch(() => {});
  };

  const actualizarMacrociclo = (macro: PlanMacrociclo) => {
    setMacrociclo(macro);
  };

  const finalizarSesionEntrenamiento = ({
    identificadorSesionOriginal,
    duracionRealMinutos,
    feedback,
  }: {
    identificadorSesionOriginal: string;
    duracionRealMinutos: number;
    feedback: FeedbackEntrenamiento;
  }) => {
    const cargaUA = calcularCargaInternaFoster(feedback.esfuerzoPercibidoSesion, duracionRealMinutos);

    const nuevaSesion: SesionCompletadaAtleta = {
      identificadorRegistro: `REG-${Date.now()}`,
      identificadorAtleta: atletaSeleccionadoId,
      identificadorSesionOriginal,
      fechaYHoraFinalizacion: new Date().toISOString(),
      duracionRealMinutos,
      ejerciciosEjecutados: [],
      feedbackEntrenamiento: feedback,
      cargaInternaUnidadesArbitrarias: cargaUA,
    };

    setHistorialSesiones((prev) => [nuevaSesion, ...prev]);

    // Persistir en backend D1 y disparar recálculo de ACWR y alertas si hay dolor
    api
      .finishWorkout({
        idSesionPlanificada: identificadorSesionOriginal,
        duracionRealMinutos,
        srpeFoster: feedback.esfuerzoPercibidoSesion,
        fatigaPercibida: feedback.nivelFatigaPercibida,
        presentaDolor: Boolean(feedback.presentaDolorOMolestia),
        zonaDolor: feedback.zonaCorporalMolestia,
        comentarios: feedback.comentariosDelAtleta,
      })
      .catch(console.warn);
  };

  const reportarRetrasoMenstrual = (atletaId: string) => {
    // Notificar al backend D1 (dispara alerta ámbar al coach si comparte datos)
    api.reportCycleDelay().catch(console.warn);

    setAtletas((prev) =>
      prev.map((atleta) => {
        if (atleta.identificadorAtleta === atletaId && atleta.datosCicloMenstrual) {
          const diasRetrasoActual = (atleta.datosCicloMenstrual.diasDeRetraso || 0) + 1;
          const fechaHoy = new Date().toISOString().split('T')[0];
          return {
            ...atleta,
            datosCicloMenstrual: {
              ...atleta.datosCicloMenstrual,
              enRetrasoMenstrual: true,
              diasDeRetraso: diasRetrasoActual,
              fechaReporteRetraso: fechaHoy,
              historialRetrasosReportados: [
                ...(atleta.datosCicloMenstrual.historialRetrasosReportados || []),
                { fechaReporte: fechaHoy, diasDeRetraso: diasRetrasoActual },
              ],
            },
          };
        }
        return atleta;
      })
    );
  };

  const resetearRetrasoMenstrual = (atletaId: string) => {
    setAtletas((prev) =>
      prev.map((atleta) => {
        if (atleta.identificadorAtleta === atletaId && atleta.datosCicloMenstrual) {
          return {
            ...atleta,
            datosCicloMenstrual: {
              ...atleta.datosCicloMenstrual,
              enRetrasoMenstrual: false,
              diasDeRetraso: 0,
              fechaUltimaMenstruacion: new Date().toISOString().split('T')[0],
            },
          };
        }
        return atleta;
      })
    );
  };

  const actualizarPreferenciasCiclo = (
    atletaId: string,
    preferencias: {
      aplicarAjusteHormonalAutomatico?: boolean;
      compartirCicloConCoach?: boolean;
    }
  ) => {
    setAtletas((prev) =>
      prev.map((atleta) => {
        if (atleta.identificadorAtleta === atletaId && atleta.datosCicloMenstrual) {
          return {
            ...atleta,
            datosCicloMenstrual: {
              ...atleta.datosCicloMenstrual,
              ...preferencias,
            },
          };
        }
        return atleta;
      })
    );
  };

  const agregarFotoProgreso = (
    atletaId: string,
    urlFoto: string,
    tipoVista: 'FRENTE' | 'PERFIL' | 'ESPALDA',
    observaciones?: string
  ) => {
    setAtletas((prev) =>
      prev.map((atleta) => {
        if (atleta.identificadorAtleta === atletaId) {
          const nuevaFoto = {
            identificadorFoto: `FOTO-${Date.now()}`,
            fechaRegistro: new Date().toISOString().split('T')[0],
            urlFoto,
            tipoVista,
            pesoRegistradoKg: atleta.pesoCorporalKilogramos,
            observaciones,
          };
          return {
            ...atleta,
            galeriaFotosProgreso: [nuevaFoto, ...(atleta.galeriaFotosProgreso || [])],
          };
        }
        return atleta;
      })
    );
  };

  const sincronizarSmartwatchMock = (atletaId: string) => {
    setAtletas((prev) =>
      prev.map((atleta) => {
        if (atleta.identificadorAtleta === atletaId) {
          const nuevoRegistro = {
            identificadorRegistro: `SUE-${Date.now()}`,
            fechaNoche: new Date().toISOString().split('T')[0],
            horasSuenioTotal: 7.9,
            porcentajeSuenioRem: 22,
            porcentajeSuenioProfundo: 20,
            frecuenciaCardiacaReposoLpm: 48,
            variabilidadFrecuenciaCardiacaHrvMs: 82,
            calidadSubjetivaDescanso: 5 as const,
            fuenteWearable: 'WHOOP' as const,
          };
          return {
            ...atleta,
            registrosDescanso: [nuevoRegistro, ...(atleta.registrosDescanso || [])],
          };
        }
        return atleta;
      })
    );
  };

  return (
    <TrainingContext.Provider
      value={{
        estaAutenticado,
        verificandoSesion,
        perfilCompletado,
        usuarioActual,
        perfilCoach,
        usuarioEmail,
        rolActivo,
        iniciarSesionConCredenciales,
        registrarCuenta,
        iniciarSesionConGoogle,
        cambiarContrasena,
        completarPerfil,
        cerrarSesion,
        atletaSeleccionadoId,
        setAtletaSeleccionadoId,
        atletaActual,
        atletas,
        agregarAtleta,
        clubes,
        agregarClub,
        ejercicios,
        categorias,
        equipamientos,
        agregarEjercicio,
        actualizarEjercicio,
        eliminarEjercicio,
        agregarCategoria,
        agregarEquipamiento,
        testsFuerza,
        agregarOActualizarTestFuerza,
        testsFisicos,
        macrociclo,
        actualizarMacrociclo,
        historialSesiones,
        finalizarSesionEntrenamiento,
        reportarRetrasoMenstrual,
        resetearRetrasoMenstrual,
        actualizarPreferenciasCiclo,
        agregarFotoProgreso,
        sincronizarSmartwatchMock,
      }}
    >
      {children}
    </TrainingContext.Provider>
  );
};

export const useTraining = () => {
  const context = useContext(TrainingContext);
  if (!context) {
    throw new Error('useTraining debe usarse dentro de un TrainingProvider');
  }
  return context;
};

