import { describe, expect, it } from 'vitest';
import {
  isNetworkFailure,
  mergeOfflineProgress,
} from './offlineProgress';
import type { StudentRecord } from '../types/camino';

function record(
  values: Partial<StudentRecord> = {}
): StudentRecord {
  return {
    id: 'student-1',
    perfil: { nino: 'Ana', acompanante: 'Luis', relacion: 'Padre' },
    done: {},
    checks: {},
    actividades: {},
    intentos: {},
    notaDocente: '',
    ...values,
  };
}

describe('offline progress synchronization', () => {
  it('applies local field changes while preserving unrelated remote changes', () => {
    const base = record({
      done: { unit1: { t: 1, logro: 'solo' } },
      checks: { unit1: [false, false] },
      intentos: { unit1: 1 },
    });
    const local = record({
      ...base,
      checks: { unit1: [true, false] },
    });
    const remote = record({
      ...base,
      checks: { unit1: [false, true] },
      actividades: { unit1: true },
      notaDocente: 'Seguimiento remoto',
    });

    expect(mergeOfflineProgress(base, local, remote)).toMatchObject({
      checks: { unit1: [true, true] },
      actividades: { unit1: true },
      notaDocente: 'Seguimiento remoto',
      done: base.done,
    });
  });

  it('gives local pending values precedence for conflicting fields', () => {
    const base = record({
      checks: { unit1: [false, false] },
      perfil: { nino: 'Ana', acompanante: 'Luis', relacion: 'Padre' },
    });
    const local = record({
      ...base,
      checks: { unit1: [true, false] },
      perfil: { nino: 'Ana', acompanante: 'Marta', relacion: 'Padre' },
    });
    const remote = record({
      ...base,
      checks: { unit1: [false, true] },
      perfil: { nino: 'Ana', acompanante: 'Luis', relacion: 'Tutor' },
    });

    expect(mergeOfflineProgress(base, local, remote)).toMatchObject({
      checks: { unit1: [true, true] },
      perfil: { nino: 'Ana', acompanante: 'Marta', relacion: 'Tutor' },
    });
  });

  it('preserves local deletions while retaining unrelated remote entries', () => {
    const base = record({
      done: {
        unit1: { t: 1, logro: 'solo' },
        unit2: { t: 2, logro: 'ayuda' },
      },
    });
    const local = record({
      ...base,
      done: { unit2: { t: 2, logro: 'ayuda' } },
    });
    const remote = record({
      ...base,
      done: {
        ...base.done,
        unit3: { t: 3, logro: 'solo' },
      },
    });

    expect(mergeOfflineProgress(base, local, remote).done).toEqual({
      unit2: { t: 2, logro: 'ayuda' },
      unit3: { t: 3, logro: 'solo' },
    });
  });
});

describe('offline connectivity detection', () => {
  it('recognizes fetch failures but not application errors', () => {
    expect(isNetworkFailure(new TypeError('Failed to fetch'))).toBe(true);
    expect(isNetworkFailure(new Error('Invalid progress request'))).toBe(
      false
    );
  });
});
