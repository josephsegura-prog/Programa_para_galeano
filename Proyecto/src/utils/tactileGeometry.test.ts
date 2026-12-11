import { describe, expect, it } from 'vitest';
import {
  extraerCentrosTactiles,
  puntosLineaBarrido,
} from './tactileGeometry';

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
