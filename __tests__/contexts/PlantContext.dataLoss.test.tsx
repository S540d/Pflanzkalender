import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PlantProvider, usePlants } from '../../src/contexts/PlantContext';

const KEY = '@Pflanzkalender:plants';

const plant = (id: string) => ({
  id,
  name: `Pflanze ${id}`,
  activities: [],
  isDefault: false,
  userId: null,
  notes: '',
  createdAt: 1,
  updatedAt: 1,
});

const newPlant = (name: string) => ({
  name,
  activities: [],
  isDefault: false,
  userId: null,
  notes: '',
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <PlantProvider>{children}</PlantProvider>
);

const renderLoaded = async () => {
  const { result } = await renderHook(() => usePlants(), { wrapper });
  await waitFor(() => expect(result.current.loading).toBe(false));
  return result;
};

const storedNames = async () =>
  (JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]') as { name: string }[]).map((p) => p.name);

// #388: Nutzerdaten dürfen bei Speicherfehlern nie durch Defaults ersetzt werden.
describe('PlantContext – kein Datenverlust', () => {
  beforeEach(async () => {
    jest.restoreAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await AsyncStorage.clear();
  });

  it('lässt beschädigte Daten unangetastet und meldet sie', async () => {
    await AsyncStorage.setItem(KEY, '[{"id":"1","na');
    const result = await renderLoaded();
    expect(result.current.loadError).toBe('corrupted');
    expect(await AsyncStorage.getItem(KEY)).toBe('[{"id":"1","na');
  });

  it('behält den Bestand bei einem Lesefehler und lädt ihn über reload()', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify([plant('mine')]));
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('read error'));
    const result = await renderLoaded();
    expect(result.current.loadError).toBe('read');

    await act(async () => result.current.addPlant(newPlant('Zu früh')));
    expect(await storedNames()).toEqual(['Pflanze mine']);

    await act(async () => result.current.reload());
    await waitFor(() => expect(result.current.loadError).toBeNull());
    expect(result.current.plants.map((p) => p.name)).toEqual(['Pflanze mine']);
  });

  it('resetToDefaults startet nach beschädigten Daten neu', async () => {
    await AsyncStorage.setItem(KEY, 'kaputt');
    const result = await renderLoaded();
    await act(async () => result.current.resetToDefaults());
    await waitFor(() => expect(result.current.loadError).toBeNull());
    expect(result.current.plants.length).toBeGreaterThan(0);
    expect(await AsyncStorage.getItem('@Pflanzkalender:plants:backup')).toBe('kaputt');
  });

  it('verliert bei zwei schnellen Änderungen keine davon', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify([plant('mine')]));
    const result = await renderLoaded();
    await act(async () => {
      result.current.addPlant(newPlant('A'));
      result.current.addPlant(newPlant('B'));
    });
    await waitFor(() => expect(result.current.plants).toHaveLength(3));
    expect(await storedNames()).toEqual(['Pflanze mine', 'A', 'B']);
    expect(new Set(result.current.plants.map((p) => p.id)).size).toBe(3);
  });
});
