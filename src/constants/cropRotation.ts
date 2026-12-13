/**
 * Fruchtfolge-Hinweise für die vordefinierten Nutzpflanzen (Issue #9, nur statische Daten).
 *
 * WICHTIG – Datenqualität: Aufgenommen sind nur Angaben, in denen sich gängige
 * Fruchtfolge-Tabellen einig sind (botanische Familie; Nährstoffbedarf nur bei eindeutigen
 * Fällen). Mehrjährige Pflanzen, Zierpflanzen und Bäume haben keine Fruchtfolge. Im Zweifel
 * weglassen statt raten. Die Anbaupause ist ein Orientierungswert, keine Garantie.
 *
 * Schlüssel sind die deutschen Standard-Pflanzennamen aus `defaultPlants.ts`
 * (`__tests__/constants/cropRotation.test.ts` stellt das sicher).
 */

export type PlantFamily =
  | 'solanaceae'
  | 'cucurbitaceae'
  | 'brassicaceae'
  | 'apiaceae'
  | 'amaryllidaceae'
  | 'asteraceae'
  | 'amaranthaceae'
  | 'lamiaceae';

export type FeederLevel = 'heavy' | 'light';

export interface CropRotationInfo {
  family: PlantFamily;
  /** Nur gesetzt, wenn die gängigen Tabellen eindeutig sind. */
  feeder?: FeederLevel;
}

const ROTATION: Record<string, CropRotationInfo> = {
  Tomaten: { family: 'solanaceae', feeder: 'heavy' },
  Paprika: { family: 'solanaceae', feeder: 'heavy' },
  Kartoffeln: { family: 'solanaceae' },
  Gurken: { family: 'cucurbitaceae', feeder: 'heavy' },
  Zucchini: { family: 'cucurbitaceae', feeder: 'heavy' },
  Kürbis: { family: 'cucurbitaceae', feeder: 'heavy' },
  Radieschen: { family: 'brassicaceae', feeder: 'light' },
  Karotten: { family: 'apiaceae' },
  Petersilie: { family: 'apiaceae' },
  Zwiebeln: { family: 'amaryllidaceae' },
  Knoblauch: { family: 'amaryllidaceae' },
  Schnittlauch: { family: 'amaryllidaceae' },
  Salat: { family: 'asteraceae' },
  Spinat: { family: 'amaranthaceae' },
  Basilikum: { family: 'lamiaceae' },
};

export const CROP_ROTATION = ROTATION;

export interface CropRotation extends CropRotationInfo {
  /** Andere vordefinierte Pflanzen derselben Familie (nicht direkt nacheinander anbauen). */
  sameFamily: string[];
}

/** Namen sind deutsche Standardnamen; unbekannte (eigene) Pflanzen liefern null. */
export function getCropRotation(plantName: string): CropRotation | null {
  // Nur eigene Schlüssel: Namen wie "constructor" oder "toString" dürfen nicht auf
  // Object.prototype-Mitglieder auflösen.
  if (!Object.prototype.hasOwnProperty.call(ROTATION, plantName)) return null;
  const info = ROTATION[plantName];
  const sameFamily = Object.keys(ROTATION).filter(
    (name) => name !== plantName && ROTATION[name].family === info.family
  );
  return { ...info, sameFamily };
}
