import { computeGardenStats } from '../../src/utils/gardenStats';
import type { Plant } from '../../src/types';

const plant = (
  id: string,
  category: Plant['category'],
  acts: [number, number, string?][]
): Plant => ({
  id,
  name: id,
  isDefault: false,
  userId: null,
  notes: '',
  category,
  createdAt: 0,
  updatedAt: 0,
  activities: acts.map(([s, e, done], i) => ({
    id: `${id}-${i}`,
    type: 'sowing',
    startMonth: s,
    endMonth: e,
    color: '#000',
    label: 'x',
    completions: done ? { '2026': { date: done } } : undefined,
  })),
});

describe('computeGardenStats', () => {
  it('liefert Nullwerte ohne Pflanzen', () => {
    const s = computeGardenStats([], 8, 2026);
    expect(s.plantCount).toBe(0);
    expect(s.currentActivityCount).toBe(0);
    expect(s.perHalfMonth).toHaveLength(24);
    expect(s.busiestHalfMonth).toBeNull();
  });

  it('zählt Kategorien, aktuelle Aktivitäten, Pflanzen und erledigte', () => {
    const plants = [
      plant('a', 'vegetable', [
        [6, 10, '2026-04-20'],
        [20, 22],
      ]),
      plant('b', 'flower', [[8, 8]]),
      plant('c', undefined, [[0, 2]]),
      plant('d', 'tree', []),
    ];
    const s = computeGardenStats(plants, 8, 2026);
    expect(s.plantCount).toBe(4);
    expect(s.byCategory).toEqual({ vegetable: 2, flower: 1, tree: 1 });
    expect(s.currentActivityCount).toBe(2);
    expect(s.currentPlantCount).toBe(2);
    expect(s.currentDoneCount).toBe(1);
  });

  it('bestimmt den aktivsten Halbmonat (erster bei Gleichstand)', () => {
    const plants = [plant('a', 'vegetable', [[3, 5]]), plant('b', 'vegetable', [[4, 6]])];
    const s = computeGardenStats(plants, 0, 2026);
    expect(s.perHalfMonth[4]).toBe(2);
    expect(s.perHalfMonth[2]).toBe(0);
    expect(s.busiestHalfMonth).toBe(4);
  });

  it('begrenzt Bereiche außerhalb von 0–23', () => {
    const s = computeGardenStats([plant('a', 'tree', [[-2, 30]])], 23, 2026);
    expect(s.perHalfMonth.every((n) => n === 1)).toBe(true);
    expect(s.currentActivityCount).toBe(1);
  });

  it('findet die nächste beginnende Aktivität, sonst die erste des Folgejahrs', () => {
    const plants = [
      plant('a', 'vegetable', [
        [3, 5],
        [12, 14],
      ]),
      plant('b', 'flower', [[10, 11]]),
    ];
    const s = computeGardenStats(plants, 4, 2026);
    expect(s.nextActivity?.plant.id).toBe('b');
    expect(s.nextActivity?.startMonth).toBe(10);
    expect(s.nextActivity?.nextYear).toBe(false);
    const late = computeGardenStats(plants, 20, 2026);
    expect(late.nextActivity?.startMonth).toBe(3);
    expect(late.nextActivity?.nextYear).toBe(true);
    expect(computeGardenStats([], 4, 2026).nextActivity).toBeNull();
  });

  it('wertet laufende Aktivitäten nicht als nächste Aktivität (kein falsches „nächstes Jahr“)', () => {
    const running = computeGardenStats([plant('a', 'vegetable', [[3, 5]])], 4, 2026);
    expect(running.nextActivity).toBeNull();
    const withLater = computeGardenStats(
      [plant('a', 'vegetable', [[3, 5]]), plant('b', 'flower', [[12, 14]])],
      4,
      2026
    );
    expect(withLater.nextActivity?.plant.id).toBe('b');
    expect(withLater.nextActivity?.nextYear).toBe(false);
  });
});
