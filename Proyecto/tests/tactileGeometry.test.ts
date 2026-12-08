/// <reference types="node" />
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  distanciaEuclidianaMm,
  evaluarDistanciaEuclidianaTactil,
  extraerCentrosTactiles,
  obtenerTooltipWcagPoint,
} from '../src/utils/tactileGeometry.ts';
import type { TallerElemento } from '../src/types/camino.ts';

// Crea un elemento mínimo del lienzo para las pruebas.
function elemento(
  id: string,
  tipo: TallerElemento['tipo'],
  xMm: number,
  yMm: number,
  extra: Partial<TallerElemento> = {}
): TallerElemento {
  return { id, tipo, xMm, yMm, ...extra } as TallerElemento;
}

describe('distanciaEuclidianaMm', () => {
  it('calcula la hipotenusa entre dos centros', () => {
    assert.equal(distanciaEuclidianaMm(0, 0, 3, 4), 5);
  });

  it('da el mismo resultado en ambos sentidos', () => {
    assert.equal(
      distanciaEuclidianaMm(1, 2, 7, 9),
      distanciaEuclidianaMm(7, 9, 1, 2)
    );
  });
});

describe('extraerCentrosTactiles', () => {
  it('asigna el radio según el tipo de punto', () => {
    const centros = extraerCentrosTactiles([
      elemento('a', 'dot-std', 0, 0),
      elemento('b', 'dot-macro', 10, 0),
    ]);
    assert.deepEqual(centros.map((c) => c.r), [0.8, 1.25]);
  });

  it('ubica los puntos activos de una celdilla Braille', () => {
    const centros = extraerCentrosTactiles([
      elemento('c', 'braille-cell', 10, 20, { dots: [1, 6] }),
    ]);
    assert.deepEqual(
      centros.map((c) => [c.key, c.x, c.y]),
      [
        ['c-dot-1', 10, 20],
        ['c-dot-6', 12.5, 25],
      ]
    );
  });

  it('ignora números de punto que no existen en la celdilla', () => {
    const centros = extraerCentrosTactiles([
      elemento('c', 'braille-cell', 0, 0, { dots: [0, 7] }),
    ]);
    assert.equal(centros.length, 0);
  });
});

describe('evaluarDistanciaEuclidianaTactil', () => {
  it('cumple la norma cuando hay un solo punto', () => {
    const r = evaluarDistanciaEuclidianaTactil([elemento('a', 'dot-std', 0, 0)]);
    assert.equal(r.cumpleNorma, true);
    assert.equal(r.minGapMm, null);
  });

  it('acepta exactamente 2.5 mm entre centros', () => {
    const r = evaluarDistanciaEuclidianaTactil([
      elemento('a', 'dot-std', 0, 0),
      elemento('b', 'dot-std', 2.5, 0),
    ]);
    assert.equal(r.cumpleNorma, true);
    assert.equal(r.minGapMm, 2.5);
  });

  it('marca los dos puntos que están demasiado cerca', () => {
    const r = evaluarDistanciaEuclidianaTactil([
      elemento('a', 'dot-std', 0, 0),
      elemento('b', 'dot-std', 2, 0),
      elemento('c', 'dot-std', 20, 0),
    ]);
    assert.equal(r.cumpleNorma, false);
    assert.equal(r.paresEnConflicto.length, 1);
    assert.deepEqual([...r.elementosEnConflicto].sort(), ['a', 'b']);
  });

  it('no genera conflictos dentro de una celdilla completa', () => {
    const r = evaluarDistanciaEuclidianaTactil([
      elemento('c', 'braille-cell', 0, 0, { dots: [1, 2, 3, 4, 5, 6] }),
    ]);
    assert.equal(r.cumpleNorma, true);
  });
});

describe('obtenerTooltipWcagPoint', () => {
  it('informa que un punto está aislado', () => {
    const r = evaluarDistanciaEuclidianaTactil([elemento('a', 'dot-std', 0, 0)]);
    const info = obtenerTooltipWcagPoint('a', r);
    assert.equal(info.cumple, true);
    assert.equal(info.distanciaMm, null);
  });

  it('informa el incumplimiento con la distancia medida', () => {
    const r = evaluarDistanciaEuclidianaTactil([
      elemento('a', 'dot-std', 0, 0),
      elemento('b', 'dot-std', 1, 0),
    ]);
    const info = obtenerTooltipWcagPoint('a', r);
    assert.equal(info.cumple, false);
    assert.equal(info.distanciaMm, 1);
  });
});
