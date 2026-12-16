import { describe, expect, it } from 'vitest';
import { avanceMod, MODULOS, unidadesDe } from './curriculum';
import type { DoneRecord, ModuloId } from '../types/camino';

const progressCases = MODULOS.flatMap(({ id }) => {
  const units = unidadesDe(id, {});
  return Array.from({ length: 1 << units.length }, (_, mask) => ({
    id,
    units,
    mask,
  }));
});

describe('module progress calculation', () => {
  it.each(progressCases)(
    'calculates exact progress for $id completion mask $mask',
    ({ id, units, mask }) => {
      const done = Object.fromEntries(
        units.flatMap((unit, index) =>
          mask & (1 << index)
            ? [[unit.id, { t: index + 1, logro: index % 2 ? 'ayuda' : 'solo' }]]
            : []
        )
      ) as Record<string, DoneRecord>;
      const completed = units.filter((_, index) => mask & (1 << index)).length;

      expect(avanceMod(id as ModuloId, done, {})).toEqual({
        h: completed,
        n: units.length,
        p: Math.round((completed * 100) / units.length),
      });
    }
  );

  it('excludes hidden lessons from progress unless requested explicitly', () => {
    const firstUnit = unidadesDe('m1', {})[0];
    const content = { [firstUnit.id]: { oculta: true } };

    expect(unidadesDe('m1', content)).toHaveLength(2);
    expect(unidadesDe('m1', content, true)).toHaveLength(3);
    expect(avanceMod('m1', {}, content).n).toBe(2);
  });

  it.each(MODULOS.map(({ id }) => id))(
    'returns zero percent for an empty completion map in %s',
    (id) => {
      expect(avanceMod(id, {}, {})).toMatchObject({ h: 0, p: 0 });
    }
  );
});
