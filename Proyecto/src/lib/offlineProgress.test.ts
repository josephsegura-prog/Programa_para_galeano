import { describe, expect, it } from 'vitest';
import {
  areEqual,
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

describe('offline state equality and lesson merging', () => {
  it.each([
    [{}, {}, true],
    [[1, { done: true }], [1, { done: true }], true],
    [{ progress: { lesson1: true } }, { progress: { lesson1: false } }, false],
    [{ a: 1, b: 2 }, { b: 2, a: 1 }, false],
    [null, {}, false],
    [undefined, undefined, true],
  ] as const)(
    'compares serialized state %j with %j',
    (left, right, expected) => {
      expect(areEqual(left, right)).toBe(expected);
    }
  );

  const completionStates = Array.from({ length: 8 }, (_, mask) =>
    Array.from({ length: 3 }, (_, index) => Boolean(mask & (1 << index)))
  );
  const lessonMergeCases = completionStates.flatMap((localStates, localMask) =>
    completionStates.map((remoteStates, remoteMask) => [
      localMask,
      remoteMask,
      localStates,
      remoteStates,
    ] as const)
  );

  it.each(lessonMergeCases)(
    'merges three lesson completion states, local mask %i and remote mask %i',
    (_localMask, _remoteMask, localStates, remoteStates) => {
      const base = record({
        done: {
          lesson1: { t: 1, logro: 'solo' },
          lesson2: { t: 2, logro: 'ayuda' },
          lesson3: { t: 3, logro: 'solo' },
        },
      });
      const toDone = (states: boolean[]) =>
        Object.fromEntries(
          states.flatMap((completed, index) =>
            completed
              ? [[
                  `lesson${index + 1}`,
                  base.done[`lesson${index + 1}`],
                ]]
              : []
          )
        );
      const local = record({ ...base, done: toDone(localStates) });
      const remote = record({ ...base, done: toDone(remoteStates) });
      const merged = mergeOfflineProgress(base, local, remote);
      const expected = Object.fromEntries(
        localStates.flatMap((localCompleted, index) => {
          const completed = localCompleted && remoteStates[index];
          return completed
            ? [[`lesson${index + 1}`, base.done[`lesson${index + 1}`]]]
            : [];
        })
      );

      expect(merged.done).toEqual(expected);
    }
  );

  it('preserves a full local progress reset against an unchanged remote snapshot', () => {
    const base = record({
      done: {
        unit1: { t: 1, logro: 'solo' },
        unit2: { t: 2, logro: 'ayuda' },
      },
      checks: { unit1: [true, true], unit2: [true] },
      actividades: { unit1: true },
      intentos: { unit1: 3 },
    });
    const reset = record({ ...base, done: {}, checks: {}, actividades: {}, intentos: {} });

    expect(mergeOfflineProgress(base, reset, base)).toMatchObject({
      done: {},
      checks: {},
      actividades: {},
      intentos: {},
    });
  });

  it.each([
    ['Failed to fetch', true],
    ['fetch failed', true],
    ['Network error while loading', true],
    ['Network request failed', true],
    ['Load failed', true],
    ['Invalid progress request', false],
    ['', false],
  ] as const)(
    'classifies network message %j',
    (message, expected) => {
      expect(isNetworkFailure(new Error(message))).toBe(expected);
    }
  );
});
