import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Download,
  Edit3,
  Lock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCamino } from '../context/CaminoContext';
import {
  abierta,
  anteriorDe,
  avanceMod,
  ETAPAS,
  MODULOS,
  numEnModulo,
  pendiente,
  siguienteDe,
  unidad,
  unidadesDe,
} from '../data/curriculum';
import { UnitDef } from '../types/camino';
import { callar, hablar, SON, vozDisponible } from '../utils/audio';
import {
  descargarCartilla,
  descargarSVG,
  fecha,
  laminas,
} from '../utils/printTemplates';
import { InteractivePlate } from './InteractivePlate';
import { UnidadEditarModal } from './Modals';

interface UnidadViewProps {
  unitId: string;
}

export const UnidadView: React.FC<UnidadViewProps> = ({ unitId }) => {
  const {
    rol,
    perfil,
    done,
    checks,
    actividades,
    intentos,
    contenido,
    ajustes,
    tabUnidad,
    setTabUnidad,
    marcarPaso,
    registrarCierreUnidad,
    navegar,
    mostrarToast,
    anunciarVivo,
    soloLectura,
  } = useCamino();

  const [logroSeleccionado, setLogroSeleccionado] = useState<
    'solo' | 'ayuda' | 'aun' | ''
  >('');
  const [editando, setEditando] = useState<boolean>(false);

  const esDocente = rol === 'docente';
  const u = unidad(unitId, contenido);

  useEffect(() => {
    setLogroSeleccionado('');
  }, [unitId]);

  // Validación de acceso y desbloqueo secuencial
  useEffect(() => {
    if (!u) {
      navegar('#aula');
      return;
    }
    if (!abierta(u, rol, done, contenido)) {
      const ant = anteriorDe(u, contenido);
      mostrarToast(
        `Esta unidad se abre cuando terminen "${ant ? ant.titulo : 'la anterior'}".`
      );
      const pend = pendiente(done, contenido) || u;
      navegar(`#u-${pend.id}`);
      return;
    }
    if (!esDocente && !perfil) {
      navegar('#aula');
      mostrarToast('Primero escriba el nombre del niño.');
    }
  }, [u, rol, done, contenido, esDocente, perfil, navegar, mostrarToast]);

  if (!u || !abierta(u, rol, done, contenido) || (!esDocente && !perfil)) {
    return null;
  }

  const mod = MODULOS.find((m) => m.id === u.modulo)!;
  const listaMod = unidadesDe(mod.id, contenido);
  const avMod = avanceMod(mod.id, done, contenido);
  const numMod = numEnModulo(u, contenido);
  const tabs: Array<{ id: 'guia' | 'lamina' | 'docente'; label: string }> = [
    { id: 'guia', label: 'Guía para el acompañante' },
    { id: 'lamina', label: 'Lámina interactiva' },
    ...(esDocente ? [{ id: 'docente' as const, label: 'Para el docente' }] : []),
  ];

  const activeTab = tabs.some((t) => t.id === tabUnidad) ? tabUnidad : 'guia';
  const ch = checks[u.id] || [];
  const totalPasos = (u.pasos || []).length;
  const hechosPasos = ch.filter(Boolean).length;
  const unitDone = done[u.id];
  const sigUnidad = siguienteDe(u, contenido);
  const prevIntentos = intentos[u.id] || 0;
  const unitLaminas = laminas(u, ajustes.escala);

  const textoGuia = (unit: UnitDef) =>
    `${unit.titulo}. Objetivo: ${unit.objetivo} Paso a paso. ${(unit.pasos || [])
      .map((p, i) => `Paso ${i + 1}: ${p}`)
      .join(' ')} Cómo guiar la mano: ${unit.mano || ''} Si algo no sale: ${unit.consejo || ''}`;

  const handleCompletar = () => {
    if (!logroSeleccionado) return;
    if (logroSeleccionado === 'aun') {
      registrarCierreUnidad(u.id, 'aun');
      mostrarToast('Intento guardado. ¡Mañana lo intentan de nuevo!');
      return;
    }
    registrarCierreUnidad(u.id, logroSeleccionado);
    SON.fin();
    anunciarVivo('Unidad completada.');
    mostrarToast(
      sigUnidad
        ? `¡Unidad completada! Se abrió: ${sigUnidad.titulo}`
        : '¡Completaron todas las unidades!'
    );
    navegar(sigUnidad ? `#u-${sigUnidad.id}` : '#aula');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-8">
      {soloLectura && (
        <div
          role="status"
          className="mb-6 border border-[var(--warn)] bg-[var(--warn-soft)] rounded-[4px] p-4 text-[0.94rem]"
        >
          <strong>No se pudo sincronizar el progreso.</strong>{' '}
          Revisa la conexión y los permisos del aula; los cambios recientes
          podrían no haberse guardado.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Índice lateral del módulo */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-[var(--surface)] border border-[var(--line)] rounded-[4px] lg:sticky lg:top-24">
          <div className="p-4 border-b border-[var(--line)] space-y-2">
            <span className="block text-[0.76rem] font-bold uppercase tracking-[0.06em] text-[var(--muted)]">
              Módulo {mod.num}
            </span>
            <h2 className="font-editorial text-[1.15rem] text-[var(--ink)]">
              {mod.titulo}
            </h2>
            {esDocente ? (
              <p className="text-[0.84rem] text-[var(--muted)]">
                Vista docente: todas abiertas
              </p>
            ) : (
              <div className="space-y-1">
                <div className="h-2 rounded-[4px] bg-[var(--bg)] border border-[var(--line)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--ok)]"
                    style={{ width: `${avMod.p}%` }}
                  />
                </div>
                <p className="text-[0.84rem] text-[var(--muted)] tabular-nums">
                  {avMod.h} de {avMod.n} completadas · {avMod.p}%
                </p>
              </div>
            )}
          </div>

          <ol className="p-2 space-y-1">
            {listaMod.map((item, idx) => {
              const isDone = !!done[item.id];
              const isOpen = abierta(item, rol, done, contenido);
              const isCurrent = item.id === u.id;
              return (
                <li key={item.id}>
                  <a
                    href={`#u-${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navegar(`#u-${item.id}`);
                    }}
                    aria-current={isCurrent ? 'page' : undefined}
                    aria-label={`Unidad ${idx + 1}: ${item.titulo}${
                      isDone ? ', completada' : !isOpen ? ', bloqueada' : ''
                    }`}
                    className={`min-h-[44px] px-2.5 py-2 rounded-[4px] grid grid-cols-[28px_1fr] gap-2.5 items-center text-[0.9rem] transition-colors ${
                      isCurrent
                        ? 'bg-[var(--accent-soft)] font-bold text-[var(--ink)]'
                        : !isOpen
                          ? 'text-[var(--muted)] hover:bg-[var(--bg)]'
                          : 'text-[var(--ink)] hover:bg-[var(--bg)]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[0.76rem] font-bold border ${
                        isDone
                          ? 'bg-[var(--ok)] border-[var(--ok)] text-[var(--surface)]'
                          : !isOpen
                            ? 'bg-[var(--bg)] border-[var(--line)] text-[var(--muted)]'
                            : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]'
                      }`}
                    >
                      {isDone ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : !isOpen ? (
                        <Lock className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <span className="leading-snug">{item.titulo}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </aside>

        {/* Contenido principal de la unidad */}
        <section className="lg:col-span-8 xl:col-span-9 space-y-6">
          <div className="space-y-3">
            <a
              href="#aula"
              onClick={(e) => {
                e.preventDefault();
                navegar('#aula');
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-[0.92rem] text-[var(--ink)] underline underline-offset-4 min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Volver al aula</span>
            </a>

            <span className="block text-[0.78rem] font-bold uppercase tracking-[0.06em] text-[var(--muted)]">
              Módulo {mod.num} · Unidad {numMod.i} de {numMod.n} · Etapa:{' '}
              {ETAPAS[u.etapa] || '—'}
            </span>

            <h1 className="font-editorial text-[2rem] md:text-[2.45rem] leading-[1.15] text-[var(--ink)]">
              {u.titulo}
            </h1>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <span className="inline-flex items-center gap-1.5 text-[0.92rem] text-[var(--muted)] mr-2">
                <Clock className="w-4 h-4" aria-hidden="true" />
                <span>{u.duracion}</span>
              </span>

              {vozDisponible() && (
                <>
                  <button
                    type="button"
                    onClick={() => hablar(textoGuia(u))}
                    className="min-h-[44px] px-3.5 rounded-[4px] border border-[var(--line)] bg-[var(--surface)] text-[0.88rem] font-semibold hover:border-[var(--ink)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    <span>Escuchar la guía</span>
                  </button>
                  <button
                    type="button"
                    onClick={callar}
                    className="min-h-[44px] px-3.5 rounded-[4px] border border-[var(--line)] bg-[var(--surface)] text-[0.88rem] font-semibold hover:border-[var(--ink)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                    <span>Parar voz</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() =>
                  descargarCartilla(
                    u,
                    ajustes.escala,
                    contenido,
                    esDocente,
                    mostrarToast
                  )
                }
                className="min-h-[44px] px-3.5 rounded-[4px] border border-[var(--line)] bg-[var(--surface)] text-[0.88rem] font-semibold hover:border-[var(--ink)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Descargar cartilla</span>
              </button>

              {esDocente && (
