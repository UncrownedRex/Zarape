import { describe, expect, it } from 'vitest';
import { distanceKm, sortByDistance } from './geo.js';

const leon = { latitude: 21.1221, longitude: -101.6827 };
const guanajuato = { latitude: 21.019, longitude: -101.2574 };

describe('distanceKm', () => {
  it('es cero en el mismo punto', () => {
    expect(distanceKm(leon, leon)).toBe(0);
  });

  it('León a Guanajuato: unos 45 km en línea recta', () => {
    expect(distanceKm(leon, guanajuato)).toBeGreaterThan(43);
    expect(distanceKm(leon, guanajuato)).toBeLessThan(47);
  });
});

describe('sortByDistance (RF19)', () => {
  it('ordena de la más cercana a la más lejana', () => {
    const sorted = sortByDistance(
      [
        { name: 'lejos', ...guanajuato },
        { name: 'cerca', latitude: 21.13, longitude: -101.68 },
      ],
      leon,
    );
    expect(sorted.map((place) => place.name)).toEqual(['cerca', 'lejos']);
    expect(sorted[0]!.distanceKm).toBeLessThan(2);
  });
});
