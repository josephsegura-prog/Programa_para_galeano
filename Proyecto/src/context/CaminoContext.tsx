import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AjustesUsuario,
  DoneRecord,
  ModoPersistencia,
  PerfilAcompanamiento,
  RolUsuario,
  RutaApp,
  StudentRecord,
  UnitDef,
} from '../types/camino';
import { callar } from '../utils/audio';
import { supabase } from '../lib/supabase';
import { ENABLE_INTERACTIVE_SHEET } from '../config/features';
import {
  areEqual,
  isNetworkFailure,
  mergeOfflineProgress,
} from '../lib/offlineProgress';
import type { PendingProgressChange } from '../lib/offlineProgress';

/* =========================================================
   LOCALSTORAGE WRAPPER
   ========================================================= */
export const LS = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem(k);
      return v ? (JSON.parse(v) as T) : d;
    } catch (error) {
      console.error(`Could not read browser data (${k}):`, error);
      return d;
    }
  },
  set(k: string, v: unknown): boolean {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch (error) {
      console.error(`Could not persist browser data (${k}):`, error);
      return false;
    }
  },
};

const KEY_ALUMNOS = 'ct-alumnos';
const KEY_ACTIVO = 'ct-activo';
const KEY_CONTENIDO = 'ct-contenido';

type PendingCurriculumChanges = Record<string, Partial<UnitDef> | null>;
type PendingProgressChanges = Record<string, PendingProgressChange>;

function contenidoCacheKey(userId?: string): string {
  return userId ? `${KEY_CONTENIDO}:${userId}` : KEY_CONTENIDO;
}

function alumnosCacheKey(userId: string): string {
  return `${KEY_ALUMNOS}:${userId}`;
}

function activoCacheKey(userId: string): string {
  return `${KEY_ACTIVO}:${userId}`;
}

function progresoBaseKey(userId: string): string {
  return `ct-progreso-base:${userId}`;
}

function progresoPendienteKey(userId: string): string {
  return `ct-progreso-pendiente:${userId}`;
}

function contenidoPendingKey(userId: string): string {
  return `${KEY_CONTENIDO}-pendiente:${userId}`;
}

function guardarLocal<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Could not persist offline data (${key}):`, error);
    return false;
  }
}

function guardarRosterAutenticado(
  userId: string,
  records: StudentRecord[],
  activeId: string | null
): boolean {
  const recordsSaved = guardarLocal(alumnosCacheKey(userId), records);
  const activeIdSaved = guardarLocal(activoCacheKey(userId), activeId);
  return recordsSaved && activeIdSaved;
}

function guardarRegistroBase(userId: string, record: StudentRecord): boolean {
  const records = LS.get<Record<string, StudentRecord>>(
    progresoBaseKey(userId),
    {}
  );
  records[record.id] = record;
  return guardarLocal(progresoBaseKey(userId), records);
}

function encolarProgreso(
  userId: string,
  record: StudentRecord
): boolean {
  const key = progresoPendienteKey(userId);
  const pending = LS.get<PendingProgressChanges>(key, {});
  const baseById = LS.get<Record<string, StudentRecord>>(
    progresoBaseKey(userId),
    {}
  );
  pending[record.id] = {
    base: pending[record.id]?.base ?? baseById[record.id] ?? null,
    current: record,
  };
  return guardarLocal(key, pending);
}

function finalizarProgresoPendiente(
  userId: string,
  sentRecord: StudentRecord,
  syncedRecord: StudentRecord
): StudentRecord {
  guardarRegistroBase(userId, syncedRecord);
  const key = progresoPendienteKey(userId);
  const pending = LS.get<PendingProgressChanges>(key, {});
  const latest = pending[sentRecord.id];
  let currentRecord = syncedRecord;

  if (latest && !areEqual(latest.current, sentRecord)) {
    pending[sentRecord.id] = { base: syncedRecord, current: latest.current };
    currentRecord = latest.current;
  } else {
    delete pending[sentRecord.id];
  }

  guardarLocal(key, pending);
  const records = LS.get<StudentRecord[]>(
    alumnosCacheKey(userId),
    []
  );
  if (records.some(({ id }) => id === sentRecord.id)) {
    guardarRosterAutenticado(
      userId,
      records.map((record) =>
        record.id === sentRecord.id ? currentRecord : record
      ),
      LS.get<string | null>(activoCacheKey(userId), null)
    );
  }
  return currentRecord;
}

interface ProgresoGuardado {
  perfil?: PerfilAcompanamiento | null;
  done?: Record<string, DoneRecord>;
  checks?: Record<string, boolean[]>;
  actividades?: Record<string, boolean>;
  intentos?: Record<string, number>;
  notaDocente?: string;
}

function nuevoIdAlumno(): string {
  return `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function registroDesde(
  id: string,
  perfil: PerfilAcompanamiento,
  prog?: ProgresoGuardado | null
): StudentRecord {
  return {
    id,
    perfil,
    done: prog?.done || {},
    checks: prog?.checks || {},
    actividades: prog?.actividades || {},
    intentos: prog?.intentos || {},
    notaDocente: prog?.notaDocente || '',
    actualizado: Date.now(),
  };
}

function cargarRoster(): { alumnos: StudentRecord[]; activoId: string | null } {
  let alumnos = LS.get<StudentRecord[]>(KEY_ALUMNOS, []).filter((a) => !!a?.perfil);
  let activoId = LS.get<string | null>(KEY_ACTIVO, null);

  if (!alumnos.length) {
    const prog = LS.get<ProgresoGuardado | null>('ct-progreso', null);
    if (prog?.perfil) {
      const id = nuevoIdAlumno();
      alumnos = [registroDesde(id, prog.perfil, prog)];
      activoId = id;
      LS.set(KEY_ALUMNOS, alumnos);
      LS.set(KEY_ACTIVO, id);
    }
  }

  if (!alumnos.some((a) => a.id === activoId)) {
    activoId = alumnos[0]?.id ?? null;
    LS.set(KEY_ACTIVO, activoId);
  }

  return { alumnos, activoId };
}

/* =========================================================
   TIPOS DE CONECTOR CLOUD (window.claude.use)
   ========================================================= */
interface CloudUser {
  id: () => Promise<string>;
  canEdit: () => Promise<boolean>;
  isOwner: () => Promise<boolean>;
}
interface DocSnap {
  exists: boolean;
  metadata: { hasPendingWrites: boolean; fromCache: boolean };
  data: () => Record<string, unknown>;
}
interface ColSnap {
  docs: Array<{ id: string; data: () => Record<string, unknown> }>;
}
interface CloudDocRef {
  path: string;
  set: (d: unknown) => Promise<void>;
  update: (d: unknown) => Promise<void>;
  delete: () => Promise<void>;
  onSnapshot: (
    cb: (sn: DocSnap) => void,
    err?: (e: unknown) => void
  ) => () => void;
}
interface CloudDB {
  doc: (path: string) => CloudDocRef;
  collection: (path: string) => {
    onSnapshot: (
      cb: (sn: ColSnap) => void,
      err?: (e: unknown) => void
    ) => () => void;
  };
}

declare global {
  interface Window {
    claude?: {
      use?: (name: 'user' | 'db' | 'tts' | 'downloads') => Promise<unknown>;
    };
  }
}

function rutaInicialAutenticada(role: RolUsuario): RutaApp {
  return role === 'docente' ? { vista: 'docente' } : { vista: 'aula' };
}

export function parseHash(hash: string): RutaApp {
  const h = (hash || '').replace(/^#/, '');
  if (!h || h === 'landing') return { vista: 'landing' };
  if (h === 'login') return { vista: 'login' };
  if (h === 'aula') return { vista: 'aula' };
  if (h === 'docente') return { vista: 'docente' };
  if (h === 'taller') return { vista: 'taller' };
  if (h === 'evaluacion') return { vista: 'evaluacion' };
  if (h.startsWith('evaluacion/')) {
    return { vista: 'evaluacion', alumnoId: decodeURIComponent(h.slice('evaluacion/'.length)) };
  }

  if (h.startsWith('u-')) return { vista: 'unidad', unitId: h.slice(2) };
  return { vista: 'aula' };
}

interface CaminoContextValue {
  ruta: RutaApp;
  navegar: (hash: string) => void;
  modo: ModoPersistencia;
  rol: RolUsuario;
  setRol: (rol: RolUsuario) => void;
  puedeDocente: boolean;
  uid: string | null;
  soloLectura: boolean;
  cargando: boolean;
  perfil: PerfilAcompanamiento | null;
  setPerfil: (p: PerfilAcompanamiento) => void;
  done: Record<string, DoneRecord>;
  checks: Record<string, boolean[]>;
  actividades: Record<string, boolean>;
  intentos: Record<string, number>;
  notaDocente: string;
  setNotaLocal: (nota: string) => void;
  contenido: Record<string, Partial<UnitDef>>;
  contenidoSincronizado: boolean;
  alumnos: StudentRecord[];
  activoId: string | null;
  refrescarDatos: () => void;
  crearAlumno: (perfil: PerfilAcompanamiento) => void;
  seleccionarAlumno: (id: string) => void;
  eliminarAlumno: (id: string) => void;
  ajustes: AjustesUsuario;
  actualizarAjustes: (patch: Partial<AjustesUsuario>) => void;
  tabUnidad: 'guia' | 'lamina' | 'docente';
  setTabUnidad: (tab: 'guia' | 'lamina' | 'docente') => void;
  marcarPaso: (unitId: string, idx: number, checked: boolean) => void;
  completarActividadDigital: (unitId: string) => void;
  registrarCierreUnidad: (unitId: string, logro: 'solo' | 'ayuda' | 'aun') => void;
  guardarContenido: (id: string, obj: Partial<UnitDef> | null) => void;
  guardarNotaAlumnoCloud: (alumnoId: string, nota: string) => Promise<void>;
  reiniciarAvanceAlumno: (alumnoId: string, perfilAlumno: PerfilAcompanamiento, notaPrev?: string) => Promise<void>;
  toastMsg: string | null;
  mostrarToast: (msg: string) => void;
  anunciarVivo: (msg: string) => void;
  vivoText: string;
  modalAjustesAbierto: boolean;
  setModalAjustesAbierto: (open: boolean) => void;
  modalPerfilAbierto: boolean;
  setModalPerfilAbierto: (open: boolean) => void;
}

const CaminoContext = createContext<CaminoContextValue | null>(null);

const DEFAULT_AJUSTES: AjustesUsuario = {
  voz: true,
  grande: false,
  contraste: false,
  escala: 1,
};

interface CaminoProviderProps {
  children: React.ReactNode;
  authUserId?: string;
  authRole?: RolUsuario;
  authDisplayName?: string | null;
}

export const CaminoProvider: React.FC<CaminoProviderProps> = ({
  children,
  authUserId,
  authRole = 'acompanante',
  authDisplayName,
}) => {
  const autenticado = !!authUserId;
  const rosterInicial = autenticado
    ? { alumnos: [] as StudentRecord[], activoId: null }
    : cargarRoster();
  const sesionInicial =
    rosterInicial.alumnos.find((a) => a.id === rosterInicial.activoId) || null;

  const [ruta, setRuta] = useState<RutaApp>(() => {
    if (authUserId) {
      const parsed = parseHash(window.location.hash);
      if (
        !window.location.hash ||
        parsed.vista === 'landing' ||
        parsed.vista === 'login'
      ) {
        const principal = rutaInicialAutenticada(authRole);
        window.history.replaceState(
          null,
          '',
          principal.vista === 'docente' ? '#docente' : '#aula'
        );
        return principal;
      }
    }
    return parseHash(window.location.hash);
  });
  const [modo, setModo] = useState<ModoPersistencia>(
    autenticado ? 'nube' : 'local'
  );
  const [rol, setRolState] = useState<RolUsuario>(
    autenticado ? authRole : LS.get<RolUsuario>('ct-rol', 'acompanante')
  );
  const [puedeDocente, setPuedeDocente] = useState<boolean>(false);
  const [uid, setUid] = useState<string | null>(authUserId || null);
  const [soloLectura, setSoloLectura] = useState<boolean>(false);
  const [cargando, setCargando] = useState<boolean>(autenticado);

  const [perfil, setPerfilState] = useState<PerfilAcompanamiento | null>(
    sesionInicial?.perfil || null
  );
  const [done, setDone] = useState<Record<string, DoneRecord>>(
    sesionInicial?.done || {}
  );
  const [checks, setChecks] = useState<Record<string, boolean[]>>(
    sesionInicial?.checks || {}
  );
  const [actividades, setActividades] = useState<Record<string, boolean>>(
    sesionInicial?.actividades || {}
  );
  const [intentos, setIntentos] = useState<Record<string, number>>(
    sesionInicial?.intentos || {}
  );
  const [notaDocente, setNotaDocente] = useState<string>(
    sesionInicial?.notaDocente || ''
  );

  const [contenido, setContenido] = useState<Record<string, Partial<UnitDef>>>(
    () =>
      LS.get<Record<string, Partial<UnitDef>>>(
        contenidoCacheKey(authUserId),
        {}
      )
  );
  const [contenidoSincronizado, setContenidoSincronizado] =
    useState<boolean>(!autenticado);
  const [alumnos, setAlumnos] = useState<StudentRecord[]>(rosterInicial.alumnos);
  const [activoId, setActivoId] = useState<string | null>(rosterInicial.activoId);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [ajustes, setAjustes] = useState<AjustesUsuario>(() => ({
    ...DEFAULT_AJUSTES,
    ...LS.get<Partial<AjustesUsuario>>('ct-ajustes', {}),
  }));
  const [tabUnidad, setTabUnidad] = useState<'guia' | 'lamina' | 'docente'>('guia');

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [vivoText, setVivoText] = useState<string>('');
  const [modalAjustesAbierto, setModalAjustesAbierto] = useState<boolean>(false);
  const [modalPerfilAbierto, setModalPerfilAbierto] = useState<boolean>(false);

  const alumnosRef = useRef<StudentRecord[]>(rosterInicial.alumnos);
  const activoRef = useRef<string | null>(rosterInicial.activoId);
  const dbRef = useRef<CloudDB | null>(null);
  const existeRef = useRef<boolean>(false);
  const pendienteRef = useRef<boolean>(false);
  const soloLecturaRef = useRef<boolean>(false);
  const tGuardarRef = useRef<number | null>(null);
  const colasRef = useRef<Record<string, Promise<unknown>>>({});
  const toastTimerRef = useRef<number | null>(null);

  const stateSnapshotRef = useRef({
    perfil,
    done,
    checks,
    actividades,
    intentos,
    notaDocente,
    modo,
    uid,
  });

  useEffect(() => {
    stateSnapshotRef.current = {
      perfil,
      done,
      checks,
      actividades,
      intentos,
      notaDocente,
      modo,
      uid,
    };
  }, [perfil, done, checks, actividades, intentos, notaDocente, modo, uid]);

  const mostrarToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const anunciarVivo = useCallback((msg: string) => {
    setVivoText(msg);
  }, []);
  const refrescarDatos = useCallback(() => {
    setRefreshVersion((version) => version + 1);
  }, []);

  const guardarRegistroRemoto = useCallback(
    async (
      record: StudentRecord,
      notificar = true
    ): Promise<StudentRecord | null> => {
      if (!authUserId || !supabase) return null;

      const queued = encolarProgreso(authUserId, record);
      if (!navigator.onLine) {
        soloLecturaRef.current = false;
        setSoloLectura(false);
        if (notificar) {
          mostrarToast(
            queued
              ? 'Sin Internet. El progreso quedó guardado en este dispositivo y se sincronizará al reconectar.'
              : 'No se pudo guardar el cambio offline en este dispositivo.'
          );
        }
        return null;
      }

      const client = supabase;
      const path = `progress:${authUserId}:${record.id}`;
      const savePending = async (): Promise<StudentRecord | null> => {
        const pending = LS.get<PendingProgressChanges>(
          progresoPendienteKey(authUserId),
          {}
        );
        const change = pending[record.id];
        if (!change) {
          if (!queued) {
            throw new Error('The offline progress change could not be saved.');
          }
          const base = LS.get<Record<string, StudentRecord>>(
            progresoBaseKey(authUserId),
            {}
          );
          return base[record.id] || record;
        }

        try {
          const { data: progress, error: progressError } = await client
            .from('student_progress')
            .select(
              'student_id, student_profile, done, checks, activities, attempts, updated_at'
            )
            .eq('student_id', record.id)
            .maybeSingle();
          if (progressError) throw progressError;

          let remoteNote = change.base?.notaDocente || '';
          if (authRole === 'docente') {
            const { data: note, error: noteError } = await client
              .from('student_teacher_notes')
              .select('note')
              .eq('student_id', record.id)
              .maybeSingle();
            if (noteError) throw noteError;
            remoteNote = note?.note || '';
          }

          const savedProfile = progress?.student_profile as
            | Partial<PerfilAcompanamiento>
            | null;
          const remoteRecord: StudentRecord = {
            id: record.id,
            perfil: {
              nino:
                savedProfile?.nino ||
                change.base?.perfil.nino ||
                change.current.perfil.nino,
              acompanante:
                savedProfile?.acompanante ||
                change.base?.perfil.acompanante ||
                change.current.perfil.acompanante,
              relacion:
                savedProfile?.relacion ||
                change.base?.perfil.relacion ||
                change.current.perfil.relacion,
            },
            done: (progress?.done as Record<string, DoneRecord>) || {},
            checks: (progress?.checks as Record<string, boolean[]>) || {},
            actividades:
              (progress?.activities as Record<string, boolean>) || {},
            intentos: (progress?.attempts as Record<string, number>) || {},
            notaDocente: remoteNote,
            actualizado: progress?.updated_at
              ? new Date(progress.updated_at).getTime()
              : undefined,
          };
          const merged = mergeOfflineProgress(
            change.base,
            change.current,
            remoteRecord
          );
          const { error } = await client.rpc('save_student_progress', {
            p_student_id: merged.id,
            p_payload: {
              profile: merged.perfil,
              done: merged.done || {},
              checks: merged.checks || {},
              activities: merged.actividades || {},
              attempts: merged.intentos || {},
              teacher_note: merged.notaDocente || '',
            },
          });
          if (error) throw error;

          const currentRecord = finalizarProgresoPendiente(
            authUserId,
            change.current,
            merged
          );
          const nextRoster = alumnosRef.current.map((student) =>
            student.id === currentRecord.id ? currentRecord : student
          );
          alumnosRef.current = nextRoster;
          setAlumnos(nextRoster);
          if (activoRef.current === currentRecord.id) {
            setPerfilState(currentRecord.perfil);
            setDone(currentRecord.done);
            setChecks(currentRecord.checks || {});
            setActividades(currentRecord.actividades || {});
            setIntentos(currentRecord.intentos || {});
            setNotaDocente(currentRecord.notaDocente || '');
          }
          soloLecturaRef.current = false;
          setSoloLectura(false);
          return currentRecord;
        } catch (error) {
          if (!isNetworkFailure(error)) throw error;

          const stillQueued = LS.get<PendingProgressChanges>(
            progresoPendienteKey(authUserId),
            {}
          )[record.id];
          soloLecturaRef.current = false;
          setSoloLectura(false);
          if (notificar) {
            mostrarToast(
              stillQueued
                ? 'No hay conexión con Supabase. El cambio quedó guardado localmente y se sincronizará al reconectar.'
                : 'No se pudo guardar el cambio offline en este dispositivo.'
            );
          }
          if (!stillQueued) throw error;
          return null;
        }
      };

      const previous = colasRef.current[path] || Promise.resolve();
      const task = previous.catch(() => undefined).then(savePending);
      colasRef.current[path] = task;
      try {
        return await task;
      } finally {
        if (colasRef.current[path] === task) delete colasRef.current[path];
      }
    },
    [authRole, authUserId, mostrarToast]
  );

  useEffect(() => {
    if (!authUserId) return;
    const client = supabase;
    const cacheKey = contenidoCacheKey(authUserId);
    const pendingKey = contenidoPendingKey(authUserId);
    let active = true;

    if (!client) {
      setContenido(LS.get<Record<string, Partial<UnitDef>>>(cacheKey, {}));
      setContenidoSincronizado(false);
      mostrarToast(
        'Supabase no está disponible. Se está usando la copia local del currículo.'
      );
      return;
    }

    const cargarCurriculo = async () => {
      try {
        const pending = LS.get<PendingCurriculumChanges>(pendingKey, {});
        for (const [unitId, unitData] of Object.entries(pending)) {
          if (unitData === null) {
            const { error } = await client
              .from('curriculum_units')
              .delete()
              .eq('teacher_id', authUserId)
              .eq('unit_id', unitId);
            if (error) throw error;
          } else {
            const { error } = await client.from('curriculum_units').upsert(
              {
                teacher_id: authUserId,
                unit_id: unitId,
                unit_data: unitData,
              },
              { onConflict: 'teacher_id,unit_id' }
            );
            if (error) throw error;
          }

          delete pending[unitId];
          LS.set(pendingKey, pending);
        }

        const { data, error } = await client.rpc('get_curriculum_units');
        if (error) throw error;
        if (!active) return;

        const remoteContent = Object.fromEntries(
          (data || []).map(
            (row: { unit_id: string; unit_data: unknown }) => [
            row.unit_id,
            row.unit_data as Partial<UnitDef>,
            ]
          )
        );
        setContenido(remoteContent);
        LS.set(cacheKey, remoteContent);
        setContenidoSincronizado(Object.keys(pending).length === 0);
      } catch (error) {
        console.error('Could not synchronize curriculum units:', error);
        if (!active) return;
        setContenidoSincronizado(false);
        if (isNetworkFailure(error)) {
          setContenido(
            LS.get<Record<string, Partial<UnitDef>>>(cacheKey, {})
          );
          mostrarToast(
            'Sin conexión. Se usa la copia local del currículo y los cambios pendientes se sincronizarán al reconectar.'
          );
        } else {
          mostrarToast(
            'Supabase rechazó la sincronización del currículo. Verifica los permisos del aula.'
          );
        }
      }
    };

    const onOnline = () => void cargarCurriculo();
    const onFocus = () => void cargarCurriculo();
    void cargarCurriculo();
    window.addEventListener('online', onOnline);
    window.addEventListener('focus', onFocus);
    const channel = client
      .channel(`curriculum-units:${authUserId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'curriculum_units' },
        () => void cargarCurriculo()
      )
      .subscribe();

    return () => {
      active = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('focus', onFocus);
      void client.removeChannel(channel);
    };
  }, [authUserId, mostrarToast]);

  useEffect(() => {
    if (!authUserId) return;
    const client = supabase;
    const cacheKey = alumnosCacheKey(authUserId);
    if (!client) {
      setSoloLectura(true);
      setCargando(false);
      setToastMsg('No se pudo conectar con Supabase. Revisa la configuración.');
      return;
    }

    let active = true;
    const aplicarRegistros = (
      records: StudentRecord[],
      offline: boolean
    ) => {
      const cachedActiveId = LS.get<string | null>(
        activoCacheKey(authUserId),
        null
      );
      const selected =
        records.find((record) => record.id === cachedActiveId) ||
        records.find((record) => record.id === activoRef.current) ||
        records[0];
      alumnosRef.current = records;
      activoRef.current = selected?.id || null;
      setAlumnos(records);
      setActivoId(selected?.id || null);
      setPerfilState(selected?.perfil || null);
      setDone(selected?.done || {});
      setChecks(selected?.checks || {});
      setActividades(selected?.actividades || {});
      setIntentos(selected?.intentos || {});
      setNotaDocente(selected?.notaDocente || '');
      setUid(authUserId);
      setRolState(authRole);
      setModo('nube');
      soloLecturaRef.current = false;
      setSoloLectura(false);
      setCargando(false);

      if (!guardarRosterAutenticado(authUserId, records, selected?.id || null)) {
        setToastMsg(
          'No se pudo actualizar la copia offline de los datos en este dispositivo.'
        );
      } else if (offline) {
        const pending = LS.get<PendingProgressChanges>(
          progresoPendienteKey(authUserId),
          {}
        );
        setToastMsg(
          Object.keys(pending).length
            ? 'Sin Internet. Puedes continuar; los cambios pendientes se sincronizarán al reconectar.'
            : 'Sin Internet. Se está usando la última copia guardada en este dispositivo.'
        );
      }
    };

    const cargarDatosRemotos = async () => {
      setCargando(true);
      if (!navigator.onLine) {
        const cached = LS.get<StudentRecord[]>(cacheKey, []).filter(
          (record) => !!record?.perfil
        );
        if (!active) return;
        if (cached.length) {
          aplicarRegistros(cached, true);
        } else {
          setSoloLectura(true);
          setCargando(false);
          setToastMsg(
            'Sin Internet y sin datos guardados previamente. Conéctate una vez para cargar el aula y habilitar el modo offline.'
          );
        }
        return;
      }

      try {
        let studentIds = authRole === 'estudiante' ? [authUserId] : [];

        if (authRole === 'docente') {
          const { data: classrooms, error: classroomsError } = await client
            .from('classrooms')
            .select('id')
            .eq('teacher_id', authUserId);
          if (classroomsError) throw classroomsError;

          const classroomIds = (classrooms || []).map((row) => row.id);
          if (classroomIds.length) {
            const { data: memberships, error: membershipsError } = await client
              .from('classroom_students')
              .select('student_id')
              .in('classroom_id', classroomIds);
            if (membershipsError) throw membershipsError;
            studentIds = (memberships || []).map((row) => row.student_id);
          }
        } else if (authRole === 'acompanante') {
          const { data: links, error: linksError } = await client
            .from('student_guardians')
            .select('student_id')
            .eq('guardian_id', authUserId);
          if (linksError) throw linksError;
          studentIds = (links || []).map((row) => row.student_id);
        }

        const uniqueStudentIds = [...new Set(studentIds)];
        if (!uniqueStudentIds.length) {
          if (!active) return;
          alumnosRef.current = [];
          activoRef.current = null;
          setAlumnos([]);
          setActivoId(null);
          setPerfilState(null);
          setDone({});
          setChecks({});
          setActividades({});
          setIntentos({});
          setNotaDocente('');
          setUid(authUserId);
          setRolState(authRole);
          setModo('nube');
          soloLecturaRef.current = false;
          setSoloLectura(false);
          setCargando(false);
          const pending = LS.get<PendingProgressChanges>(
            progresoPendienteKey(authUserId),
            {}
          );
          if (Object.keys(pending).length) {
            setToastMsg(
              'Los cambios offline se conservaron, pero no se sincronizaron porque esta cuenta no tiene estudiantes vinculados actualmente.'
            );
          } else {
            guardarRosterAutenticado(authUserId, [], null);
            guardarLocal(progresoBaseKey(authUserId), {});
          }
          return;
        }

        const [
          { data: studentProfiles, error: profilesError },
          { data: progressRows, error: progressError },
        ] = await Promise.all([
          client
            .from('profiles')
            .select('id, display_name')
            .in('id', uniqueStudentIds),
          client
            .from('student_progress')
            .select(
              'student_id, student_profile, done, checks, activities, attempts, updated_at'
            )
            .in('student_id', uniqueStudentIds),
        ]);
        if (profilesError) throw profilesError;
        if (progressError) throw progressError;

        let noteRows: Array<{ student_id: string; note: string }> = [];
        let guardianRows: Array<{ student_id: string; guardian_id: string }> = [];
        let guardianProfiles: Array<{ id: string; display_name: string | null }> =
          [];
        if (authRole === 'docente') {
          const { data: notes, error: notesError } = await client
            .from('student_teacher_notes')
            .select('student_id, note')
            .in('student_id', uniqueStudentIds);
          if (notesError) throw notesError;
          noteRows = notes || [];

          const { data: guardians, error: guardiansError } = await client
            .from('student_guardians')
            .select('student_id, guardian_id')
            .in('student_id', uniqueStudentIds);
          if (guardiansError) throw guardiansError;
          guardianRows = guardians || [];
          const guardianIds = [...new Set(guardianRows.map((row) => row.guardian_id))];
          if (guardianIds.length) {
            const { data: linkedProfiles, error: linkedProfilesError } =
              await client
                .from('profiles')
                .select('id, display_name')
                .in('id', guardianIds);
            if (linkedProfilesError) throw linkedProfilesError;
            guardianProfiles = linkedProfiles || [];
          }
        }
        if (!active) return;

        const profileById = new Map(
          (studentProfiles || []).map((row) => [row.id, row.display_name])
        );
        const progressById = new Map(
          (progressRows || []).map((row) => [row.student_id, row])
        );
        const noteById = new Map(
          noteRows.map((row) => [row.student_id, row.note])
        );
        const guardianNameById = new Map(
          guardianProfiles.map((row) => [row.id, row.display_name])
        );
        const guardianNameByStudent = new Map<string, string>();
        guardianRows.forEach((row) => {
          const name = guardianNameById.get(row.guardian_id);
          if (name && !guardianNameByStudent.has(row.student_id)) {
            guardianNameByStudent.set(row.student_id, name);
          }
        });
        let records: StudentRecord[] = uniqueStudentIds.map((studentId) => {
          const progress = progressById.get(studentId);
          const savedProfile = progress?.student_profile as
            | Partial<PerfilAcompanamiento>
            | null;
          return {
            id: studentId,
            perfil: {
              nino:
                savedProfile?.nino ||
                profileById.get(studentId) ||
                (studentId === authUserId ? authDisplayName : null) ||
                'Estudiante',
              acompanante:
                savedProfile?.acompanante ||
                guardianNameByStudent.get(studentId) ||
                '',
              relacion: savedProfile?.relacion || '',
            },
            done: (progress?.done as Record<string, DoneRecord>) || {},
            checks: (progress?.checks as Record<string, boolean[]>) || {},
            actividades:
              (progress?.activities as Record<string, boolean>) || {},
            intentos: (progress?.attempts as Record<string, number>) || {},
            notaDocente: noteById.get(studentId) || '',
            actualizado: progress?.updated_at
              ? new Date(progress.updated_at).getTime()
              : undefined,
          };
        });
        for (const record of records) {
          guardarRegistroBase(authUserId, record);
        }

        let syncRejected = false;
        const pending = LS.get<PendingProgressChanges>(
          progresoPendienteKey(authUserId),
          {}
        );
        for (const change of Object.values(pending)) {
          if (!uniqueStudentIds.includes(change.current.id)) continue;
          try {
            const synced = await guardarRegistroRemoto(
              change.current,
              false
            );
            if (synced) {
              records = records.map((record) =>
                record.id === synced.id ? synced : record
              );
            }
          } catch (error) {
            console.error('Could not synchronize pending student progress:', error);
            if (!isNetworkFailure(error)) syncRejected = true;
          }
        }

        if (!active) return;
        const pendingAfterSync = LS.get<PendingProgressChanges>(
          progresoPendienteKey(authUserId),
          {}
        );
        records = records.map((record) => {
          const change = pendingAfterSync[record.id];
          return change
            ? mergeOfflineProgress(change.base, change.current, record)
            : record;
        });
        aplicarRegistros(records, false);
        if (syncRejected) {
          soloLecturaRef.current = true;
          setSoloLectura(true);
          setToastMsg(
            'Hay cambios offline que Supabase no aceptó. Se conservaron en este dispositivo; revisa permisos o conflictos antes de volver a sincronizar.'
          );
        } else if (Object.keys(pendingAfterSync).length) {
          setToastMsg(
            'Hay cambios locales pendientes de sincronización. Se conservaron en este dispositivo y se reintentarán al recuperar conexión.'
          );
        }
      } catch (error) {
        if (!active) return;
        console.error('Could not load authorized student progress:', error);
        if (isNetworkFailure(error)) {
          const cached = LS.get<StudentRecord[]>(cacheKey, []).filter(
            (record) => !!record?.perfil
          );
          if (cached.length) aplicarRegistros(cached, true);
          else {
            setSoloLectura(true);
            setCargando(false);
            setToastMsg(
              'No hay conexión ni una copia offline de este aula. Conéctate para cargar los datos.'
            );
          }
        } else {
          setSoloLectura(true);
          setCargando(false);
          setToastMsg(
            'No se pudo cargar el progreso. Verifica las migraciones y los vínculos del aula.'
          );
        }
      }
    };

    void cargarDatosRemotos();
    const onOnline = () => setRefreshVersion((version) => version + 1);
    window.addEventListener('online', onOnline);
    return () => {
      active = false;
      window.removeEventListener('online', onOnline);
    };
  }, [
    authDisplayName,
    authRole,
    authUserId,
    guardarRegistroRemoto,
    refreshVersion,
  ]);

  // Aplicar clases funcionales html.grande y :root.contraste
  useEffect(() => {
    const r = document.documentElement;
    r.classList.toggle('grande', !!ajustes.grande);
    r.classList.toggle('contraste', !!ajustes.contraste);
    LS.set('ct-ajustes', ajustes);
  }, [ajustes]);

  const actualizarAjustes = useCallback((patch: Partial<AjustesUsuario>) => {
    setAjustes((prev) => {
      const next = { ...prev, ...patch };
      if (patch.voz === false) callar();
      return next;
    });
  }, []);

  const errorDb = useCallback(
    (e: unknown) => {
      const c = (e as { code?: string } | null)?.code;
      if (c === 'invalid_argument' && !soloLecturaRef.current) {
        soloLecturaRef.current = true;
        setSoloLectura(true);
        mostrarToast(
          'No se pudo guardar en la nube. El avance queda guardado en este dispositivo.'
        );
      } else if (c === 'quota_exceeded') {
        mostrarToast('La base de datos está llena. Avísale al docente.');
      } else if (c === 'unavailable') {
        mostrarToast('Sin conexión por ahora. Intentaremos de nuevo.');
      }
    },
    [mostrarToast]
  );

  const enCola = useCallback(
    (path: string, fn: () => Promise<unknown>) => {
      const colas = colasRef.current;
      colas[path] = (colas[path] || Promise.resolve())
        .then(fn)
        .catch((e) => errorDb(e));
      return colas[path];
    },
    [errorDb]
  );

  const persistirProgreso = useCallback(
    (override?: {
      perfil?: PerfilAcompanamiento | null;
      done?: Record<string, DoneRecord>;
      checks?: Record<string, boolean[]>;
      actividades?: Record<string, boolean>;
      intentos?: Record<string, number>;
      notaDocente?: string;
    }) => {
      const cur = stateSnapshotRef.current;
      const payload = {
        perfil: override?.perfil !== undefined ? override.perfil : cur.perfil,
        done: override?.done !== undefined ? override.done : cur.done,
        checks: override?.checks !== undefined ? override.checks : cur.checks,
        actividades:
          override?.actividades !== undefined
            ? override.actividades
            : cur.actividades,
        intentos:
          override?.intentos !== undefined ? override.intentos : cur.intentos,
        notaDocente:
          override?.notaDocente !== undefined
            ? override.notaDocente
            : cur.notaDocente,
        actualizado: Date.now(),
      };

      const idActivo = activoRef.current;
      const perfilActual = payload.perfil;
      let updatedRecord: StudentRecord | null = null;
      if (idActivo && perfilActual) {
        const next = alumnosRef.current.map((a) =>
          a.id === idActivo
            ? {
                ...a,
                perfil: perfilActual,
                done: payload.done || {},
                checks: payload.checks || {},
                actividades: payload.actividades || {},
                intentos: payload.intentos || {},
                notaDocente: payload.notaDocente || '',
                actualizado: payload.actualizado,
              }
            : a
        );
        alumnosRef.current = next;
        updatedRecord = next.find((record) => record.id === idActivo) || null;
        if (authUserId) {
          if (!guardarRosterAutenticado(authUserId, next, idActivo)) {
            mostrarToast(
              'No se pudo guardar una copia offline de este progreso.'
            );
          }
        } else {
          LS.set(KEY_ALUMNOS, next);
          LS.set('ct-progreso', payload);
        }
        setAlumnos(next);
      }

      if (
        cur.modo !== 'nube' ||
        !idActivo ||
        !authUserId ||
        !updatedRecord
      ) {
        return;
      }

      if (!encolarProgreso(authUserId, updatedRecord)) {
        mostrarToast('No se pudo guardar el cambio pendiente en este dispositivo.');
      }

      const recordToSave = updatedRecord;
      pendienteRef.current = true;
      if (tGuardarRef.current) window.clearTimeout(tGuardarRef.current);
      tGuardarRef.current = window.setTimeout(async () => {
        try {
          await guardarRegistroRemoto(recordToSave);
        } catch (error) {
          console.error('Could not save student progress:', error);
          soloLecturaRef.current = true;
          setSoloLectura(true);
          mostrarToast(
            'No se pudo guardar en Supabase. Revisa la conexión y los permisos del aula.'
          );
        } finally {
          pendienteRef.current = false;
        }
      }, 500);
    },
    [authUserId, guardarRegistroRemoto, mostrarToast]
  );

  // El conector window.claude permanece en pausa; Supabase gestiona el progreso autenticado.

  // Hash routing listener
  useEffect(() => {
    const onHashChange = () => {
      callar();
      let parsed = parseHash(window.location.hash);
      if (
        authUserId &&
        (parsed.vista === 'landing' || parsed.vista === 'login')
      ) {
        parsed = rutaInicialAutenticada(authRole);
        window.history.replaceState(
          null,
          '',
          parsed.vista === 'docente' ? '#docente' : '#aula'
        );
      }
      if (
        parsed.vista === 'unidad' &&
        (parsed.unitId as string | undefined) &&
        window.location.hash.startsWith('#u-')
      ) {
        setTabUnidad('guia');
      }
      if (parsed.vista === 'unidad') {
        setTabUnidad('guia');
      }
      if (
        parsed.vista === 'unidad' &&
        !ENABLE_INTERACTIVE_SHEET
      ) {
        setTabUnidad('guia');
      }
      setRuta(parsed);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [authRole, authUserId]);

  const navegar = useCallback((hash: string) => {
    const clean = hash.startsWith('#') ? hash : `#${hash}`;
    if (authUserId && (clean === '#landing' || clean === '#login')) {
      const principal = rutaInicialAutenticada(authRole);
      const principalHash = principal.vista === 'docente' ? '#docente' : '#aula';
      if (window.location.hash === principalHash) {
        setRuta(principal);
      } else {
        window.location.hash = principalHash;
      }
      window.scrollTo(0, 0);
      return;
    }
    if (window.location.hash === clean) {
      setRuta(parseHash(clean));
      window.scrollTo(0, 0);
    } else {
      window.location.hash = clean;
    }
  }, [authRole, authUserId]);

  const setRol = useCallback(
    (nextRol: RolUsuario) => {
      if (authUserId) return;
      setRolState(nextRol);
      LS.set('ct-rol', nextRol);
      if (nextRol !== 'docente' && window.location.hash === '#docente') {
        navegar('#aula');
      }
    },
    [authUserId, navegar]
  );

  const cargarEnSesion = useCallback((a: StudentRecord) => {
    activoRef.current = a.id;
    setActivoId(a.id);
    if (authUserId) {
      guardarLocal(activoCacheKey(authUserId), a.id);
      guardarRosterAutenticado(
        authUserId,
        alumnosRef.current,
        a.id
      );
    } else {
      LS.set(KEY_ACTIVO, a.id);
    }
    setPerfilState(a.perfil);
    setDone({ ...(a.done || {}) });
    setChecks({ ...(a.checks || {}) });
    setActividades({ ...(a.actividades || {}) });
    setIntentos({ ...(a.intentos || {}) });
    setNotaDocente(a.notaDocente || '');
    if (!authUserId) {
      LS.set('ct-progreso', {
        perfil: a.perfil,
        done: a.done || {},
        checks: a.checks || {},
        actividades: a.actividades || {},
        intentos: a.intentos || {},
        notaDocente: a.notaDocente || '',
      });
    }
  }, [authUserId]);

  const setPerfil = useCallback(
    (p: PerfilAcompanamiento) => {
      if (authUserId && !activoRef.current) {
        mostrarToast('Pídele al docente que vincule un estudiante a esta cuenta.');
        return;
      }
      if (authUserId && authRole === 'estudiante') {
        mostrarToast('El perfil del estudiante lo administra el docente.');
        return;
      }
      setPerfilState(p);
      if (!activoRef.current) {
        const rec = registroDesde(nuevoIdAlumno(), p);
        const next = [...alumnosRef.current, rec];
        alumnosRef.current = next;
        LS.set(KEY_ALUMNOS, next);
        setAlumnos(next);
        cargarEnSesion(rec);
        return;
      }
      persistirProgreso({ perfil: p });
    },
    [authRole, authUserId, cargarEnSesion, mostrarToast, persistirProgreso]
  );

  const crearAlumno = useCallback(
    (p: PerfilAcompanamiento) => {
      if (authUserId) {
        mostrarToast(
          'Para crear un estudiante en la nube, el administrador debe provisionar su cuenta y vincularla al aula.'
        );
        return;
      }
      if (activoRef.current) persistirProgreso();
      const rec = registroDesde(nuevoIdAlumno(), p);
      const next = [...alumnosRef.current, rec];
      alumnosRef.current = next;
      LS.set(KEY_ALUMNOS, next);
      setAlumnos(next);
      cargarEnSesion(rec);
      mostrarToast(`Camino de ${p.nino} listo. Empiecen por la Unidad 1.`);
    },
    [authUserId, cargarEnSesion, mostrarToast, persistirProgreso]
  );

  const seleccionarAlumno = useCallback(
    (id: string) => {
      if (id === activoRef.current) return;
      if (activoRef.current) persistirProgreso();
      const found = alumnosRef.current.find((a) => a.id === id);
      if (!found) return;
      cargarEnSesion(found);
      mostrarToast(`Ahora el aula es de ${found.perfil.nino}.`);
    },
    [cargarEnSesion, mostrarToast, persistirProgreso]
  );

  const eliminarAlumno = useCallback(
    (id: string) => {
      if (authUserId) {
        mostrarToast('El vínculo del estudiante se administra desde Supabase.');
        return;
      }
      const next = alumnosRef.current.filter((a) => a.id !== id);
      alumnosRef.current = next;
      LS.set(KEY_ALUMNOS, next);
      setAlumnos(next);
      if (activoRef.current === id) {
        const otro = next[0];
        if (otro) {
          cargarEnSesion(otro);
        } else {
          activoRef.current = null;
          setActivoId(null);
          LS.set(KEY_ACTIVO, null);
          setPerfilState(null);
          setDone({});
          setChecks({});
          setActividades({});
          setIntentos({});
          setNotaDocente('');
          LS.set('ct-progreso', null);
        }
      }
      mostrarToast('Niño quitado de este dispositivo.');
    },
    [authUserId, cargarEnSesion, mostrarToast]
  );

  const setNotaLocal = useCallback(
    (nota: string) => {
      setNotaDocente(nota);
      persistirProgreso({ notaDocente: nota });
    },
    [persistirProgreso]
  );

  const marcarPaso = useCallback(
    (unitId: string, idx: number, checked: boolean) => {
      setChecks((prev) => {
        const arr = (prev[unitId] || []).slice();
        arr[idx] = checked;
        const next = { ...prev, [unitId]: arr };
        persistirProgreso({ checks: next });
        return next;
      });
    },
    [persistirProgreso]
  );

  const completarActividadDigital = useCallback(
    (unitId: string) => {
      setActividades((prev) => {
        if (prev[unitId]) return prev;
        const next = { ...prev, [unitId]: true };
        persistirProgreso({ actividades: next });
        return next;
      });
    },
    [persistirProgreso]
  );

  const registrarCierreUnidad = useCallback(
    (unitId: string, logro: 'solo' | 'ayuda' | 'aun') => {
      if (logro === 'aun') {
        setIntentos((prev) => {
          const next = { ...prev, [unitId]: (prev[unitId] || 0) + 1 };
          persistirProgreso({ intentos: next });
          return next;
        });
        return;
      }
      setDone((prev) => {
        const next: Record<string, DoneRecord> = {
          ...prev,
          [unitId]: { t: Date.now(), logro },
        };
        persistirProgreso({ done: next });
        return next;
      });
    },
    [persistirProgreso]
  );

  const guardarContenido = useCallback(
    (id: string, obj: Partial<UnitDef> | null) => {
      if (authUserId && authRole !== 'docente') {
        mostrarToast('Solo el docente puede modificar el currículo del aula.');
        return;
      }

      const cacheKey = contenidoCacheKey(authUserId);
      const previousUnit = contenido[id];
      const restaurarCambio = () => {
        setContenido((current) => {
          const stillCurrent =
            obj === null
              ? !Object.hasOwn(current, id)
              : areEqual(current[id], obj);
          if (!stillCurrent) return current;
          const next = { ...current };
          if (previousUnit === undefined) delete next[id];
          else next[id] = previousUnit;
          LS.set(cacheKey, next);
          return next;
        });
      };
      setContenido((prev) => {
        const next = { ...prev };
        if (obj === null) delete next[id];
        else next[id] = obj;
        LS.set(cacheKey, next);
        return next;
      });

      if (modo !== 'nube' || !authUserId) return;
      const client = supabase;
      if (!client) {
        restaurarCambio();
        mostrarToast('Supabase no está configurado; no se guardó el cambio.');
        return;
      }

      const guardarPendiente = () => {
        const pending = LS.get<PendingCurriculumChanges>(
          contenidoPendingKey(authUserId),
          {}
        );
        pending[id] = obj;
        return LS.set(contenidoPendingKey(authUserId), pending);
      };

      if (!navigator.onLine) {
        const queued = guardarPendiente();
        setContenidoSincronizado(false);
        mostrarToast(
          queued
            ? 'Sin Internet. El cambio quedó guardado localmente y se sincronizará al reconectar.'
            : 'No se pudo guardar el cambio pendiente en este dispositivo.'
        );
        return;
      }

      void (async () => {
        try {
          if (obj === null) {
            const { error } = await client
              .from('curriculum_units')
              .delete()
              .eq('teacher_id', authUserId)
              .eq('unit_id', id);
            if (error) throw error;
          } else {
            const { error } = await client.from('curriculum_units').upsert(
              {
                teacher_id: authUserId,
                unit_id: id,
                unit_data: obj,
              },
              { onConflict: 'teacher_id,unit_id' }
            );
            if (error) throw error;
          }

          const pending = LS.get<PendingCurriculumChanges>(
            contenidoPendingKey(authUserId),
            {}
          );
          delete pending[id];
          LS.set(contenidoPendingKey(authUserId), pending);
          setContenidoSincronizado(Object.keys(pending).length === 0);
        } catch (error) {
          console.error('Could not save curriculum unit:', error);
          setContenidoSincronizado(false);
          if (isNetworkFailure(error)) {
            const queued = guardarPendiente();
            mostrarToast(
              queued
                ? 'Sin conexión con Supabase. El cambio quedó guardado localmente y se sincronizará al reconectar.'
                : 'No se pudo guardar el cambio pendiente en este dispositivo.'
            );
          } else {
            restaurarCambio();
            mostrarToast(
              'Supabase rechazó el cambio del currículo. Verifica los permisos del aula.'
            );
          }
        }
      })();
    },
    [authRole, authUserId, contenido, modo, mostrarToast]
  );

  const guardarNotaAlumnoCloud = useCallback(
    async (alumnoId: string, nota: string) => {
      const next = alumnosRef.current.map((a) =>
        a.id === alumnoId
          ? { ...a, notaDocente: nota, actualizado: Date.now() }
          : a
      );
      alumnosRef.current = next;
      if (authUserId) {
        if (!guardarRosterAutenticado(authUserId, next, activoRef.current)) {
          mostrarToast('No se pudo guardar una copia offline de la nota.');
          return;
        }
      } else {
        LS.set(KEY_ALUMNOS, next);
      }
      setAlumnos(next);
      if (activoRef.current === alumnoId) {
        setNotaLocal(nota);
        mostrarToast(
          navigator.onLine
            ? 'Nota guardada.'
            : 'Nota guardada localmente; se sincronizará al recuperar conexión.'
        );
        return;
      } else if (authUserId) {
        const record = next.find((a) => a.id === alumnoId);
        if (record) {
          try {
            const synced = await guardarRegistroRemoto(record);
            mostrarToast(
              synced
                ? 'Nota guardada.'
                : 'Nota guardada localmente; se sincronizará al recuperar conexión.'
            );
          } catch {
            mostrarToast('No se pudo guardar la nota en Supabase.');
            return;
          }
          return;
        }
      }
      mostrarToast('Nota guardada.');
    },
    [authUserId, guardarRegistroRemoto, mostrarToast, setNotaLocal]
  );

  const reiniciarAvanceAlumno = useCallback(
    async (
      alumnoId: string,
      perfilAlumno: PerfilAcompanamiento,
      notaPrev = ''
    ) => {
      const vacio = {
        done: {} as Record<string, DoneRecord>,
        checks: {} as Record<string, boolean[]>,
        actividades: {} as Record<string, boolean>,
        intentos: {} as Record<string, number>,
      };
      const next = alumnosRef.current.map((a) =>
        a.id === alumnoId
          ? {
              ...a,
              perfil: perfilAlumno,
              notaDocente: notaPrev,
              ...vacio,
              actualizado: Date.now(),
            }
          : a
      );
      alumnosRef.current = next;
      if (authUserId) {
        if (
          !guardarRosterAutenticado(authUserId, next, activoRef.current)
        ) {
          mostrarToast('No se pudo guardar una copia offline del avance.');
          return;
        }
      } else {
        LS.set(KEY_ALUMNOS, next);
      }
      setAlumnos(next);
      if (activoRef.current === alumnoId) {
        setPerfilState(perfilAlumno);
        setDone({});
        setChecks({});
        setActividades({});
        setIntentos({});
        setNotaDocente(notaPrev);
        persistirProgreso({
          ...vacio,
          perfil: perfilAlumno,
          notaDocente: notaPrev,
        });
        mostrarToast(
          navigator.onLine
            ? 'Avance reiniciado.'
            : 'El reinicio quedó guardado localmente y se sincronizará al reconectar.'
        );
        return;
      } else if (authUserId) {
        const record = next.find((a) => a.id === alumnoId);
        if (record) {
          try {
            const synced = await guardarRegistroRemoto(record);
            mostrarToast(
              synced
                ? 'Avance reiniciado.'
                : 'El reinicio quedó guardado localmente y se sincronizará al reconectar.'
            );
          } catch {
            mostrarToast('No se pudo reiniciar el avance en Supabase.');
            return;
          }
          return;
        }
      }
      mostrarToast('Avance reiniciado.');
    },
    [authUserId, guardarRegistroRemoto, mostrarToast, persistirProgreso]
  );

  return (
    <CaminoContext.Provider
      value={{
        ruta,
        navegar,
        modo,
        rol,
        setRol,
        puedeDocente,
        uid,
        soloLectura,
        cargando,
        perfil,
        setPerfil,
        done,
        checks,
        actividades,
        intentos,
        notaDocente,
        setNotaLocal,
        contenido,
        contenidoSincronizado,
        alumnos,
        activoId,
        refrescarDatos,
        crearAlumno,
        seleccionarAlumno,
        eliminarAlumno,
        ajustes,
        actualizarAjustes,
        tabUnidad,
        setTabUnidad,
        marcarPaso,
        completarActividadDigital,
        registrarCierreUnidad,
        guardarContenido,
        guardarNotaAlumnoCloud,
        reiniciarAvanceAlumno,
        toastMsg,
        mostrarToast,
        anunciarVivo,
        vivoText,
        modalAjustesAbierto,
        setModalAjustesAbierto,
        modalPerfilAbierto,
        setModalPerfilAbierto,
      }}
    >
      {autenticado && cargando ? (
        <main
          className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--ink)]"
          role="status"
          aria-live="polite"
        >
          Cargando el aula y el progreso…
        </main>
      ) : (
        children
      )}
    </CaminoContext.Provider>
  );
};

export function useCamino(): CaminoContextValue {
  const ctx = useContext(CaminoContext);
  if (!ctx) throw new Error('useCamino debe usarse dentro de CaminoProvider');
  return ctx;
}
