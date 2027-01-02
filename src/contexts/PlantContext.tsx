import React, {
  createContext,
  useCallback,
  useContext,
  useState,
  useEffect,
  useRef,
  ReactNode,
} from 'react';
import { Plant, Activity, ActivityCompletion } from '../types';
import { storageService } from '../services/storage';
import { DEFAULT_PLANTS } from '../constants/defaultPlants';
import { withStorageError } from '../utils/storageError';

/** `read`: Speicher nicht lesbar (evtl. vorübergehend), `corrupted`: Inhalt unbrauchbar. */
export type PlantLoadError = 'read' | 'corrupted';

interface PlantContextType {
  plants: Plant[];
  loading: boolean;
  loadError: PlantLoadError | null;
  reload: () => void;
  addPlant: (plant: Omit<Plant, 'id' | 'createdAt' | 'updatedAt'>) => void;
  appendPlants: (newPlants: Omit<Plant, 'id' | 'createdAt' | 'updatedAt'>[]) => void;
  updatePlant: (id: string, updates: Partial<Plant>) => void;
  deletePlant: (id: string) => void;
  addActivity: (plantId: string, activity: Omit<Activity, 'id'>) => void;
  updateActivity: (plantId: string, activityId: string, updates: Partial<Activity>) => void;
  deleteActivity: (plantId: string, activityId: string) => void;
  setActivityCompletion: (
    plantId: string,
    activityId: string,
    year: number,
    completion: ActivityCompletion | null
  ) => void;
  resetToDefaults: () => void;
  replacePlants: (plants: Plant[]) => void;
}

// Zähler, damit zwei Einträge in derselben Millisekunde nicht dieselbe ID bekommen
let idCounter = 0;
const uniqueId = (prefix: string) => `${prefix}-${Date.now()}-${idCounter++}`;

const createDefaultPlants = (): Plant[] =>
  DEFAULT_PLANTS.map((p, index) => ({
    ...p,
    id: `default-${index}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }));

const PlantContext = createContext<PlantContextType | undefined>(undefined);

export const usePlants = () => {
  const context = useContext(PlantContext);
  if (!context) {
    throw new Error('usePlants must be used within a PlantProvider');
  }
  return context;
};

interface PlantProviderProps {
  children: ReactNode;
}

export const PlantProvider: React.FC<PlantProviderProps> = ({ children }) => {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<PlantLoadError | null>(null);

  // Laden und Speichern laufen strikt nacheinander, jede Änderung setzt auf dem zuletzt
  // gespeicherten Stand auf. `null` = (noch) nicht geladen: dann wird nichts geschrieben,
  // sonst würde ein unbekannter Bestand überschrieben (#388).
  const storedPlants = useRef<Plant[] | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());

  const enqueue = useCallback((op: () => Promise<void>): Promise<void> => {
    queue.current = queue.current.then(op);
    return queue.current;
  }, []);

  const store = useCallback(async (newPlants: Plant[]) => {
    await storageService.savePlants(newPlants);
    storedPlants.current = newPlants;
    setPlants(newPlants);
  }, []);

  // Initialisierung: Lade Pflanzen oder setze Standardpflanzen
  const reload = useCallback(() => {
    void enqueue(async () => {
      setLoading(true);
      try {
        const savedPlants = await storageService.loadPlants();
        let loaded: Plant[];

        if (savedPlants.length === 0) {
          // Erste Nutzung: Standardpflanzen laden
          loaded = createDefaultPlants();
        } else {
          // Migration: Default-Pflanzen ohne category/location mit aktuellen Metadaten anreichern
          loaded = savedPlants.map((plant) => {
            if (!plant.isDefault) return plant;
            const match = /^default-(\d+)$/.exec(plant.id);
            if (!match) return plant;
            const source = DEFAULT_PLANTS[parseInt(match[1], 10)];
            if (!source) return plant;
            let changed = false;
            const updates: Partial<Plant> = {};
            if (plant.category === undefined && source.category !== undefined) {
              updates.category = source.category;
              changed = true;
            }
            if (plant.location === undefined && source.location !== undefined) {
              updates.location = source.location;
              changed = true;
            }
            return changed ? { ...plant, ...updates } : plant;
          });
        }
        storedPlants.current = loaded;
        setPlants(loaded);
        setLoadError(null);
        if (loaded.some((p, i) => p !== savedPlants[i])) {
          await withStorageError('Error saving plants:', () => store(loaded));
        }
      } catch (error) {
        const corrupted = error instanceof Error && error.message === 'STORAGE_CORRUPTED';
        console.error('Error initializing plants:', error);
        storedPlants.current = null;
        setPlants([]);
        setLoadError(corrupted ? 'corrupted' : 'read');
      } finally {
        setLoading(false);
      }
    });
  }, [enqueue, store]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Bestand ausgehend vom aktuellen Stand ändern und speichern
  const changePlants = (change: (current: Plant[]) => Plant[]) =>
    enqueue(() =>
      withStorageError('Error saving plants:', async () => {
        if (!storedPlants.current) throw new Error('Plants not loaded, change discarded');
        await store(change(storedPlants.current));
      })
    );

  // Bestand bewusst komplett ersetzen – auch nach einem Ladefehler erlaubt
  const overwritePlants = (newPlants: Plant[]) =>
    enqueue(() =>
      withStorageError('Error saving plants:', async () => {
        await store(newPlants);
        setLoadError(null);
      })
    );

  const addPlant = (plant: Omit<Plant, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newPlant: Plant = {
      ...plant,
      id: uniqueId('plant'),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    changePlants((current) => [...current, newPlant]);
  };

  const appendPlants = (newPlants: Omit<Plant, 'id' | 'createdAt' | 'updatedAt'>[]) => {
    const now = Date.now();
    const plantsToAdd: Plant[] = newPlants.map((plant) => ({
      ...plant,
      id: uniqueId('plant'),
      createdAt: now,
      updatedAt: now,
    }));
    changePlants((current) => [...current, ...plantsToAdd]);
  };

  const updatePlant = (id: string, updates: Partial<Plant>) => {
    changePlants((current) =>
      current.map((plant) =>
        plant.id === id ? { ...plant, ...updates, updatedAt: Date.now() } : plant
      )
    );
  };

  const deletePlant = (id: string) => {
    changePlants((current) => current.filter((plant) => plant.id !== id));
  };

  const addActivity = (plantId: string, activity: Omit<Activity, 'id' | 'isCustomized'>) => {
    const newActivity: Activity = {
      ...activity,
      id: uniqueId('activity'),
      isCustomized: true,
    };

    changePlants((current) =>
      current.map((plant) =>
        plant.id === plantId
          ? {
              ...plant,
              activities: [...plant.activities, newActivity],
              updatedAt: Date.now(),
            }
          : plant
      )
    );
  };

  const updateActivity = (plantId: string, activityId: string, updates: Partial<Activity>) => {
    changePlants((current) =>
      current.map((plant) =>
        plant.id === plantId
          ? {
              ...plant,
              activities: plant.activities.map((act) =>
                act.id === activityId ? { ...act, ...updates, isCustomized: true } : act
              ),
              updatedAt: Date.now(),
            }
          : plant
      )
    );
  };

  const deleteActivity = (plantId: string, activityId: string) => {
    changePlants((current) =>
      current.map((plant) =>
        plant.id === plantId
          ? {
              ...plant,
              activities: plant.activities.filter((act) => act.id !== activityId),
              updatedAt: Date.now(),
            }
          : plant
      )
    );
  };

  // Journal-Eintrag setzen/entfernen. Bewusst OHNE isCustomized-Flag: Abhaken
  // verändert die Aktivität nicht inhaltlich und darf Default-Updates nicht sperren.
  const setActivityCompletion = (
    plantId: string,
    activityId: string,
    year: number,
    completion: ActivityCompletion | null
  ) => {
    const key = String(year);
    changePlants((current) =>
      current.map((plant) =>
        plant.id === plantId
          ? {
              ...plant,
              activities: plant.activities.map((act) => {
                if (act.id !== activityId) return act;
                const { [key]: _removed, ...rest } = act.completions ?? {};
                const completions = completion ? { ...rest, [key]: completion } : rest;
                const { completions: _old, ...base } = act;
                return Object.keys(completions).length > 0 ? { ...base, completions } : base;
              }),
              updatedAt: Date.now(),
            }
          : plant
      )
    );
  };

  const resetToDefaults = async () => {
    await overwritePlants(createDefaultPlants());
  };

  const replacePlants = (newPlants: Plant[]) => {
    void overwritePlants(newPlants);
  };

  return (
    <PlantContext.Provider
      value={{
        plants,
        loading,
        loadError,
        reload,
        addPlant,
        appendPlants,
        updatePlant,
        deletePlant,
        addActivity,
        updateActivity,
        deleteActivity,
        setActivityCompletion,
        resetToDefaults,
        replacePlants,
      }}
    >
      {children}
    </PlantContext.Provider>
  );
};
