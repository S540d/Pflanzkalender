import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { SettingsModal } from '../../src/components/SettingsModal';
import { LanguageProvider } from '../../src/contexts/LanguageContext';
import { PlantProvider } from '../../src/contexts/PlantContext';

const mockSetOptIn = jest.fn().mockResolvedValue(undefined);
let mockAvailable = true;

jest.mock('../../src/services/SentryService', () => ({
  isCrashReportingAvailable: () => mockAvailable,
  getCrashReportingOptIn: () => Promise.resolve(false),
  setCrashReportingOptIn: (v: boolean) => mockSetOptIn(v),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../src/hooks/useTheme', () => ({
  useTheme: () => ({
    theme: {
      background: '#fff',
      text: '#000',
      textSecondary: '#666',
      border: '#ddd',
      surface: '#f5f5f5',
      surfaceElevated: '#fff',
      primary: '#4CAF50',
      error: '#f44336',
    },
    themeMode: 'light',
    setThemeMode: jest.fn(),
  }),
}));

const renderModal = () =>
  render(
    <LanguageProvider>
      <PlantProvider>
        <SettingsModal visible onClose={jest.fn()} />
      </PlantProvider>
    </LanguageProvider>
  );

describe('SettingsModal – Fehlerberichte (Opt-in)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAvailable = true;
  });

  it('ist standardmäßig aus und schaltet per Tap ein', async () => {
    const { getByTestId } = await renderModal();
    expect(getByTestId('crash-reporting-off').props.accessibilityState).toMatchObject({
      selected: true,
    });
    await fireEvent.press(getByTestId('crash-reporting-on'));
    expect(mockSetOptIn).toHaveBeenCalledWith(true);
    await waitFor(() =>
      expect(getByTestId('crash-reporting-on').props.accessibilityState).toMatchObject({
        selected: true,
      })
    );
  });

  it('ist ohne DSN im Build nicht sichtbar', async () => {
    mockAvailable = false;
    const { queryByTestId } = await renderModal();
    expect(queryByTestId('crash-reporting-on')).toBeNull();
  });
});
