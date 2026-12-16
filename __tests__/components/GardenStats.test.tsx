import React from 'react';
import { render } from '@testing-library/react-native';
import { GardenStats } from '../../src/components/GardenStats';
import { LanguageProvider } from '../../src/contexts/LanguageContext';
import { computeGardenStats } from '../../src/utils/gardenStats';
import type { Plant } from '../../src/types';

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
  }),
}));

const plant = (id: string, start: number, end: number): Plant => ({
  id,
  name: id,
  isDefault: false,
  userId: null,
  notes: '',
  category: 'vegetable',
  createdAt: 0,
  updatedAt: 0,
  activities: [
    { id: `${id}-0`, type: 'sowing', startMonth: start, endMonth: end, color: '#000', label: 'x' },
  ],
});

const renderStats = (plants: Plant[], currentHalfMonth: number) =>
  render(
    <LanguageProvider>
      <GardenStats
        stats={computeGardenStats(plants, currentHalfMonth, 2026)}
        currentHalfMonth={currentHalfMonth}
      />
    </LanguageProvider>
  );

describe('GardenStats – Halbmonat-Beschriftungen', () => {
  it('zeigt den Halbmonat der nächsten Aktivität (Index 0–23) korrekt an', async () => {
    const { findByTestId } = await renderStats([plant('a', 4, 5)], 0);
    // Halbmonat 4 = Mär 1-15 (agenda.months hat bereits 24 Halbmonat-Einträge)
    expect((await findByTestId('garden-stats-next')).props.children).toContain('ab Mär 1-15');
  });

  it('zeigt Halbmonate im zweiten Jahreshälfte-Bereich (Index > 11) nicht als undefined', async () => {
    const { findByTestId } = await renderStats([plant('a', 23, 23)], 0);
    const next = (await findByTestId('garden-stats-next')).props.children as string;
    expect(next).toContain('ab Dez 16-31');
    expect(next).not.toContain('undefined');
  });

  it('weist auf das Folgejahr hin, wenn die nächste Aktivität erst im nächsten Jahr beginnt', async () => {
    const { findByTestId } = await renderStats([plant('a', 3, 5)], 20);
    const next = (await findByTestId('garden-stats-next')).props.children as string;
    expect(next).toContain('Folgejahr');
    expect(next).toContain('Feb 16-28');
  });

  it('lässt den Folgejahr-Hinweis weg, wenn die Aktivität noch dieses Jahr beginnt', async () => {
    const { findByTestId } = await renderStats([plant('a', 10, 11)], 4);
    expect((await findByTestId('garden-stats-next')).props.children).not.toContain('Folgejahr');
  });
});
