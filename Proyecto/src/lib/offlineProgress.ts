import type { StudentRecord } from '../types/camino';

export interface PendingProgressChange {
  base: StudentRecord | null;
  current: StudentRecord;
}

export function areEqual(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function mergeChangedValue(
  base: unknown,
  local: unknown,
  remote: unknown
): unknown {
  if (areEqual(base, local)) return remote;

  if (isRecord(local) && isRecord(remote)) {
    const baseRecord = isRecord(base) ? base : {};
    const merged = { ...remote };
    for (const key of new Set([
      ...Object.keys(baseRecord),
      ...Object.keys(local),
    ])) {
      const hadBaseValue = Object.hasOwn(baseRecord, key);
      const hasLocalValue = Object.hasOwn(local, key);
      if (!hadBaseValue && !hasLocalValue) continue;
      if (
        hadBaseValue &&
        hasLocalValue &&
        areEqual(baseRecord[key], local[key])
      ) {
        continue;
      }
      if (hasLocalValue) {
        merged[key] = mergeChangedValue(
          hadBaseValue ? baseRecord[key] : undefined,
          local[key],
          remote[key]
        );
      } else {
        delete merged[key];
      }
    }
    return merged;
  }

  if (Array.isArray(base) && Array.isArray(local) && Array.isArray(remote)) {
    const merged = [...remote];
    const sharedLength = Math.min(base.length, local.length);
    for (let index = 0; index < sharedLength; index += 1) {
      if (!areEqual(base[index], local[index])) {
        merged[index] = mergeChangedValue(
          base[index],
          local[index],
          remote[index]
        );
      }
    }
    for (let index = base.length; index < local.length; index += 1) {
      merged[index] = local[index];
    }
    if (local.length < base.length && areEqual(base, remote)) {
      return local;
    }
    return merged;
  }

  if (base === undefined && isRecord(local) && isRecord(remote)) {
    return { ...remote, ...local };
  }

  return local;
}

function mergeChangedMap<T>(
  base: Record<string, T> | undefined,
  local: Record<string, T> | undefined,
  remote: Record<string, T> | undefined
): Record<string, T> {
  const merged = { ...(remote || {}) };
  const baseMap = base || {};
  const localMap = local || {};

  for (const key of new Set([
    ...Object.keys(baseMap),
    ...Object.keys(localMap),
  ])) {
    const hadBaseValue = Object.hasOwn(baseMap, key);
    const hasLocalValue = Object.hasOwn(localMap, key);
    const changed = hadBaseValue
      ? hasLocalValue !== hadBaseValue ||
        (hasLocalValue && !areEqual(localMap[key], baseMap[key]))
      : hasLocalValue;

    if (!changed) continue;
    if (hasLocalValue) {
      merged[key] = mergeChangedValue(
        hadBaseValue ? baseMap[key] : undefined,
        localMap[key],
        merged[key]
      ) as T;
    }
    else delete merged[key];
  }

  return merged;
}

export function mergeOfflineProgress(
  base: StudentRecord | null,
  local: StudentRecord,
  remote: StudentRecord
): StudentRecord {
  const profile = { ...remote.perfil };
  for (const key of ['nino', 'acompanante', 'relacion'] as const) {
    if (!base || local.perfil[key] !== base.perfil[key]) {
      profile[key] = local.perfil[key];
    }
  }

  return {
    ...remote,
    id: local.id,
    perfil: profile,
    done: mergeChangedMap(base?.done, local.done, remote.done),
    checks: mergeChangedMap(base?.checks, local.checks, remote.checks),
    actividades: mergeChangedMap(
      base?.actividades,
      local.actividades,
      remote.actividades
    ),
    intentos: mergeChangedMap(base?.intentos, local.intentos, remote.intentos),
    notaDocente:
      !base || local.notaDocente !== base.notaDocente
        ? local.notaDocente
        : remote.notaDocente,
    actualizado: Math.max(
      local.actualizado || 0,
      remote.actualizado || 0
    ),
  };
}

export function isNetworkFailure(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }
  if (error instanceof TypeError) return true;

  const details =
    error && typeof error === 'object'
      ? (error as { message?: unknown; context?: unknown })
      : null;
  const message =
    error instanceof Error
      ? error.message
      : typeof details?.message === 'string'
        ? details.message
        : '';

  return (
    details?.context instanceof TypeError ||
    /failed to fetch|fetch failed|network error|network request failed|load failed/i.test(
      message
    )
  );
}
