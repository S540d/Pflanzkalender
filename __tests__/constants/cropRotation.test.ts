import { CROP_ROTATION, getCropRotation } from '../../src/constants/cropRotation';
import { DEFAULT_PLANTS } from '../../src/constants/defaultPlants';

describe('cropRotation', () => {
  it('verwendet nur Namen vordefinierter Pflanzen (Tippfehler-Schutz)', () => {
    const defaultNames = new Set(DEFAULT_PLANTS.map((p) => p.name));
    expect(Object.keys(CROP_ROTATION).filter((n) => !defaultNames.has(n))).toEqual([]);
  });

  it('liefert Familie, Nährstoffbedarf und andere Pflanzen derselben Familie', () => {
    const tomato = getCropRotation('Tomaten');
    expect(tomato).toMatchObject({ family: 'solanaceae', feeder: 'heavy' });
    expect(tomato?.sameFamily.sort()).toEqual(['Kartoffeln', 'Paprika']);
    expect(getCropRotation('Radieschen')?.feeder).toBe('light');
    expect(getCropRotation('Salat')?.feeder).toBeUndefined();
    expect(getCropRotation('Salat')?.sameFamily).toEqual([]);
  });

  it('liefert null für unbekannte oder mehrjährige Pflanzen', () => {
    expect(getCropRotation('Meine Pflanze')).toBeNull();
    expect(getCropRotation('Apfelbaum')).toBeNull();
  });

  it('löst Namen von Object.prototype-Mitgliedern nicht auf', () => {
    for (const name of ['constructor', 'toString', 'hasOwnProperty', '__proto__', 'valueOf']) {
      expect(getCropRotation(name)).toBeNull();
    }
  });
});
