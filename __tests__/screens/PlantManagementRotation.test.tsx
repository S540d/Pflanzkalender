import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { PlantManagementScreen } from '../../src/screens/PlantManagementScreen';
import { PlantProvider } from '../../src/contexts/PlantContext';
import { LanguageProvider } from '../../src/contexts/LanguageContext';

jest.mock('../../src/hooks/useTheme', () => ({
  useTheme: () => ({
    theme: {
      background: '#fff',
      text: '#000',
      textSecondary: '#666',
      border: '#ddd',
      surface: '#f5f5f5',
      primary: '#4CAF50',
      error: '#f44336',
    },
  }),
}));

const makePlant = (id: string, name: string) => ({
  id,
  name,
  activities: [],
  isDefault: false,
  userId: null,
  notes: '',
  createdAt: 1,
  updatedAt: 1,
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest
    .fn()
    .mockImplementation((key: string) =>
      key === 'language'
        ? Promise.resolve('en')
        : key === '@Pflanzkalender:plants'
          ? Promise.resolve(JSON.stringify([makePlant('p-pump', 'Kürbis')]))
          : Promise.resolve(null)
    ),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
  multiRemove: jest.fn().mockResolvedValue(undefined),
}));

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <LanguageProvider>
    <PlantProvider>{children}</PlantProvider>
  </LanguageProvider>
);

describe('PlantManagementScreen – Fruchtfolge ohne Mischkultur (EN)', () => {
  it('zeigt für Kürbis nur Fruchtfolge (keine Nachbarn) auf Englisch', async () => {
    const { findByTestId, findByText, queryByText } = await render(<PlantManagementScreen />, {
      wrapper: Wrapper,
    });
    // Kürbis hat Fruchtfolge-, aber keine Mischkultur-Daten: Toggle muss trotzdem erscheinen.
    await fireEvent.press(await findByTestId('companions-toggle-p-pump'));

    expect(await findByText(/Crop rotation:.*Gourd family.*Heavy feeder/)).toBeTruthy();
    expect(await findByText(/Same family: .*\.$/)).toBeTruthy();
    expect(queryByText(/Good neighbors/)).toBeNull();
    expect(queryByText(/Better kept apart/)).toBeNull();
  });
});
