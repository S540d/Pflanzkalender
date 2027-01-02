import AsyncStorage from '@react-native-async-storage/async-storage';
import { Plant } from '../types';
import { PlantSchema, parseImportData } from '../schemas/plant';
import { withStorageError, withStorageErrorFallback } from '../utils/storageError';

const STORAGE_KEYS = {
  PLANTS: '@Pflanzkalender:plants',
  PLANTS_BACKUP: '@Pflanzkalender:plants:backup',
  IS_GUEST: '@Pflanzkalender:isGuest',
};

export const storageService = {
  // Pflanzen speichern
  async savePlants(plants: Plant[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PLANTS, JSON.stringify(plants));
    } catch (error) {
      console.error('Error saving plants:', error);
      throw error;
    }
  },

  // Pflanzen laden. `[]` heißt ausschließlich „nichts gespeichert": Lesefehler und
  // beschädigte Daten werden geworfen, damit niemand sie mit Defaults überschreibt (#388).
  async loadPlants(): Promise<Plant[]> {
    let data: string | null;
    try {
      data = await AsyncStorage.getItem(STORAGE_KEYS.PLANTS);
    } catch (error) {
      console.error('Error loading plants:', error);
      throw new Error('STORAGE_READ_FAILED', { cause: error });
    }
    if (!data) return [];

    let parsed: unknown = null;
    try {
      parsed = JSON.parse(data);
    } catch (error) {
      console.error('Error parsing plants:', error);
    }
    const items: unknown[] | null = Array.isArray(parsed) ? parsed : null;
    const valid: Plant[] = [];
    for (const item of items ?? []) {
      const result = PlantSchema.safeParse(item);
      if (result.success) {
        valid.push(result.data);
      } else {
        console.error(
          'Skipping corrupt plant entry:',
          result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')
        );
      }
    }

    if (!items || valid.length < items.length) {
      // Rohdaten sichern, bevor das nächste Speichern die verworfenen Einträge überschreibt.
      await withStorageError('Error backing up corrupt plants:', () =>
        AsyncStorage.setItem(STORAGE_KEYS.PLANTS_BACKUP, data)
      );
    }
    if (!items || (valid.length === 0 && items.length > 0)) {
      throw new Error('STORAGE_CORRUPTED');
    }
    return valid;
  },

  // Guest-Status speichern
  async setGuestMode(isGuest: boolean): Promise<void> {
    return withStorageError('Error setting guest mode:', () =>
      AsyncStorage.setItem(STORAGE_KEYS.IS_GUEST, JSON.stringify(isGuest))
    );
  },

  // Guest-Status laden
  async isGuestMode(): Promise<boolean> {
    return withStorageErrorFallback(
      'Error checking guest mode:',
      async () => {
        const data = await AsyncStorage.getItem(STORAGE_KEYS.IS_GUEST);
        return data ? JSON.parse(data) : true; // Default: Guest mode
      },
      true
    );
  },

  // Alle Daten löschen
  async clearAll(): Promise<void> {
    return withStorageError('Error clearing storage:', async () => {
      await Promise.all([
        AsyncStorage.removeItem(STORAGE_KEYS.PLANTS),
        AsyncStorage.removeItem(STORAGE_KEYS.PLANTS_BACKUP),
        AsyncStorage.removeItem(STORAGE_KEYS.IS_GUEST),
      ]);
    });
  },

  // Import plants from JSON (delegates validation to parseImportData)
  async importPlants(jsonString: string): Promise<Plant[]> {
    try {
      return parseImportData(jsonString);
    } catch (error) {
      console.error('Error importing plants:', error);
      throw error;
    }
  },
};
