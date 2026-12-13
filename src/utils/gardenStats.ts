import type { Activity, Plant, PlantCategory } from '../types';
import { getCompletion } from './completions';

export interface NextActivity {
  plant: Plant;
  activity: Activity;
  /** Halbmonat (0–23), in dem die Aktivität beginnt. */
  startMonth: number;
  /** true, wenn der Beginn erst im Folgejahr liegt. */
  nextYear: boolean;
}

export interface GardenStats {
  plantCount: number;
  byCategory: Record<PlantCategory, number>;
  /** Aktivitäten, die im aktuellen Halbmonat laufen. */
  currentActivityCount: number;
  /** Anzahl verschiedener Pflanzen mit mindestens einer Aktivität im aktuellen Halbmonat. */
  currentPlantCount: number;
  /** Davon im gegebenen Jahr abgehakt. */
  currentDoneCount: number;
  /** Anzahl laufender Aktivitäten je Halbmonat (24 Einträge). */
  perHalfMonth: number[];
  /** Halbmonat mit den meisten Aktivitäten; null, wenn es keine Aktivitäten gibt. */
  busiestHalfMonth: number | null;
  /** Nächste Aktivität, die nach dem aktuellen Halbmonat beginnt (ggf. im Folgejahr). */
  nextActivity: NextActivity | null;
}

/**
 * Kennzahlen für die Garten-Übersicht. `plants` ist bereits gefiltert und mit
 * Garten-Zeitversatz aufbereitet (siehe `applyGardenOffset`).
 */
export function computeGardenStats(
  plants: Plant[],
  currentHalfMonth: number,
  year: number
): GardenStats {
  const byCategory: Record<PlantCategory, number> = { vegetable: 0, flower: 0, tree: 0 };
  const perHalfMonth = new Array<number>(24).fill(0);
  let currentActivityCount = 0;
  let currentPlantCount = 0;
  let currentDoneCount = 0;
  let nextActivity: NextActivity | null = null;
  let bestRank = Infinity;

  for (const plant of plants) {
    byCategory[plant.category ?? 'vegetable'] += 1;
    let plantActiveNow = false;
    for (const activity of plant.activities) {
      const start = Math.max(0, activity.startMonth);
      const end = Math.min(23, activity.endMonth);
      const runningNow = start <= currentHalfMonth && end >= currentHalfMonth;
      // Laufende Aktivitäten sind keine "nächste" Aktivität (sonst erschiene ihr Beginn als Folgejahr).
      if (start <= end && !runningNow) {
        const nextYear = start <= currentHalfMonth;
        const rank = (nextYear ? 24 : 0) + start;
        if (rank < bestRank) {
          bestRank = rank;
          nextActivity = { plant, activity, startMonth: start, nextYear };
        }
      }
      for (let i = start; i <= end; i++) perHalfMonth[i] += 1;
      if (start <= currentHalfMonth && end >= currentHalfMonth) {
        currentActivityCount += 1;
        plantActiveNow = true;
        if (getCompletion(activity, year)) currentDoneCount += 1;
      }
    }
    if (plantActiveNow) currentPlantCount += 1;
  }

  const max = Math.max(...perHalfMonth);
  return {
    plantCount: plants.length,
    byCategory,
    currentActivityCount,
    currentPlantCount,
    currentDoneCount,
    perHalfMonth,
    busiestHalfMonth: max > 0 ? perHalfMonth.indexOf(max) : null,
    nextActivity,
  };
}
