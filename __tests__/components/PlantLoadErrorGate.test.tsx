import React from 'react';
import { Alert, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PlantLoadErrorGate } from '../../src/components/PlantLoadErrorGate';

const mockPlants = {
  loadError: null as 'read' | 'corrupted' | null,
  reload: jest.fn(),
  resetToDefaults: jest.fn(),
};
jest.mock('../../src/contexts/PlantContext', () => ({ usePlants: () => mockPlants }));
jest.mock('../../src/contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'de' }),
}));

const renderGate = () =>
  render(
    <PlantLoadErrorGate>
      <Text>App</Text>
    </PlantLoadErrorGate>
  );

describe('PlantLoadErrorGate', () => {
  beforeEach(() => jest.clearAllMocks());

  it('zeigt ohne Ladefehler die App', async () => {
    mockPlants.loadError = null;
    await renderGate();
    expect(screen.getByText('App')).toBeTruthy();
  });

  it('bietet bei einem Lesefehler nur das erneute Laden an', async () => {
    mockPlants.loadError = 'read';
    await renderGate();
    expect(screen.queryByText('App')).toBeNull();
    expect(screen.queryByTestId('plant-load-reset')).toBeNull();
    await fireEvent.press(screen.getByTestId('plant-load-retry'));
    expect(mockPlants.reload).toHaveBeenCalledTimes(1);
  });

  it('startet bei beschädigten Daten erst nach Bestätigung neu', async () => {
    mockPlants.loadError = 'corrupted';
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderGate();
    await fireEvent.press(screen.getByTestId('plant-load-reset'));
    expect(mockPlants.resetToDefaults).not.toHaveBeenCalled();
    alert.mock.calls[0][2]?.find((b) => b.style === 'destructive')?.onPress?.();
    expect(mockPlants.resetToDefaults).toHaveBeenCalledTimes(1);
  });
});
