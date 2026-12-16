import { describe, expect, it } from 'vitest';
import {
  evaluarDistanciaEuclidianaTactil,
  extraerCentrosTactiles,
  obtenerTooltipWcagPoint,
  puntosLineaBarrido,
} from './tactileGeometry';
import type { TallerElemento } from '../types/camino';

describe('líneas táctiles', () => {
  it('convierte una línea en puntos espaciados y los incluye en la validación', () => {
    const linea = {
      id: 'linea',
      tipo: 'scan-line' as const,
      xMm: 40,
      yMm: 60,
      x2Mm: 60,
      y2Mm: 60,
      etiqueta: 'Línea de puntos',
    };

    const puntos = puntosLineaBarrido(linea);

    expect(puntos).toHaveLength(5);
    expect(puntos[0]).toEqual({ x: 40, y: 60 });
    expect(puntos[4]).toEqual({ x: 60, y: 60 });
    expect(
      extraerCentrosTactiles([linea]).map(({ x, y }) => [x, y])
    ).toEqual(puntos.map(({ x, y }) => [x, y]));
  });
});

const lineLengths = Array.from({ length: 41 }, (_, index) => index / 2);

describe('geometría para coordenadas límite', () => {
  it.each(lineLengths)(
    'distribuye una línea de longitud %s mm en puntos finitos sin exceder el espaciado',
    (length) => {
      const line: TallerElemento = {
        id: `line-${length}`,
        tipo: 'scan-line',
        xMm: -10.5,
        yMm: 4.25,
        x2Mm: -10.5 + length,
        y2Mm: 4.25,
      };
      const points = puntosLineaBarrido(line);

      expect(points.length).toBe(length < 1 ? 1 : Math.ceil(length / 5) + 1);
      expect(points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)))
        .toBe(true);
      expect(points[0]).toEqual({ x: -10.5, y: 4.25 });
      if (length >= 1) {
        expect(points.at(-1)).toEqual({ x: -10.5 + length, y: 4.25 });
        for (let index = 1; index < points.length; index += 1) {
          expect(Math.hypot(
            points[index].x - points[index - 1].x,
            points[index].y - points[index - 1].y
          )).toBeLessThanOrEqual(5);
        }
      }
    }
  );

  it.each(
    [-12.5, -1, 0, 0.25, 2.5, 50].flatMap((x) =>
      [-8, -0.5, 0, 0.75, 4.5, 25].map((y) => [x, y] as const)
    )
  )('extracts a finite standard point at (%s, %s)', (x, y) => {
    const [center] = extraerCentrosTactiles([
      { id: 'dot', tipo: 'dot-std', xMm: x, yMm: y },
    ]);

    expect(center).toMatchObject({ x, y, r: 0.8, elementId: 'dot' });
    expect(Number.isFinite(center.x) && Number.isFinite(center.y)).toBe(true);
  });

  it.each(
    [-3, -2.5, -1, 0, 1, 2.5, 3].flatMap((dx) =>
      [-3, -2.5, -1, 0, 1, 2.5, 3].map((dy) => [dx, dy] as const)
    )
  )('detects overlap and WCAG spacing for offset (%s, %s)', (dx, dy) => {
    const distance = Math.hypot(dx, dy);
    const result = evaluarDistanciaEuclidianaTactil([
      { id: 'a', tipo: 'dot-std', xMm: -2.5, yMm: -4.25 },
      { id: 'b', tipo: 'dot-macro', xMm: -2.5 + dx, yMm: -4.25 + dy },
    ]);
    const conflict = distance < 2.5 - 1e-6;

    expect(result.minGapMm).toBe(Math.round(distance * 10) / 10);
    expect(result.cumpleNorma).toBe(!conflict);
    expect(result.paresEnConflicto).toHaveLength(conflict ? 1 : 0);
    expect([...result.centros].every(
      ({ x, y }) => Number.isFinite(x) && Number.isFinite(y)
    )).toBe(true);
    expect(obtenerTooltipWcagPoint('a', result).cumple).toBe(!conflict);
  });

  const brailleCellMasks = Array.from({ length: 63 }, (_, index) => index + 1);
  it.each(brailleCellMasks)(
    'extracts only selected Braille dots for mask %i',
    (mask) => {
      const dots = Array.from({ length: 6 }, (_, index) => index + 1)
        .filter((dot) => mask & (1 << (dot - 1)));
      const centers = extraerCentrosTactiles([{
        id: `cell-${mask}`,
        tipo: 'braille-cell',
        xMm: -7.25,
        yMm: 1.5,
        dots,
      }]);

      expect(centers).toHaveLength(dots.length);
      expect(centers.map(({ key }) => key)).toEqual(
        dots.map((dot) => `cell-${mask}-dot-${dot}`)
      );
      expect(centers.map(({ x, y }) => [x, y])).toEqual(
        dots.map((dot) => [
          -7.25 + ([0, 0, 0, 2.5, 2.5, 2.5][dot - 1]),
          1.5 + ([0, 2.5, 5, 0, 2.5, 5][dot - 1]),
        ])
      );
    }
  );

  it.each([0, 0.5, 2.5, 10, -1])(
    'applies custom minimum spacing threshold %s without non-finite results',
    (threshold) => {
      const result = evaluarDistanciaEuclidianaTactil([
        { id: 'left', tipo: 'dot-std', xMm: 0, yMm: 0 },
        { id: 'right', tipo: 'dot-std', xMm: 1, yMm: 0 },
      ], threshold);

      expect(result.paresEnConflicto).toHaveLength(
        1 < threshold - 1e-6 ? 1 : 0
      );
      expect(result.minGapMm).toBe(1);
      expect(Number.isFinite(result.minGapMm)).toBe(true);
    }
  );
});
