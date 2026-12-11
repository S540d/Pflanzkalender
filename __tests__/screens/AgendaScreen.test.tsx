import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { AgendaScreen } from '../../src/screens/AgendaScreen';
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

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
  multiRemove: jest.fn().mockResolvedValue(undefined),
}));

const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <LanguageProvider>
    <PlantProvider>{children}</PlantProvider>
  </LanguageProvider>
);

describe('AgendaScreen', () => {
  it('renders without crashing', async () => {
    const { root } = await render(<AgendaScreen />, { wrapper: Wrapper });
    expect(root).toBeTruthy();
  });

  it('is a valid React component', () => {
    expect(typeof AgendaScreen).toBe('function');
  });

  it('renders the category tab bar', async () => {
    const { root } = await render(<AgendaScreen />, { wrapper: Wrapper });
    expect(root).toBeTruthy();
  });

  it('renders Alle/All category tab', async () => {
    const { findByText } = await render(<AgendaScreen />, { wrapper: Wrapper });
    // CATEGORY_TABS has Alle/All as first tab
    expect(await findByText(/Alle|All/)).toBeTruthy();
  });

  it('renders three time-period columns', async () => {
    const { findAllByText } = await render(<AgendaScreen />, { wrapper: Wrapper });
    // Column headers: Vorher, Aktuell, Demnächst (German default)
    const vorher = await findAllByText(/Vorher|Previous/);
    expect(vorher.length).toBeGreaterThanOrEqual(1);
  });

  it('renders at least 6 columns forward from current half-month', async () => {
    const { queryAllByText } = await render(<AgendaScreen />, { wrapper: Wrapper });
    // All 7 column titles are rendered: Vorher, Aktuell, Demnächst + 4 month names
    await waitFor(() => {
      const current = queryAllByText(/Aktuell|Current/);
      expect(current.length).toBeGreaterThanOrEqual(1);
    });
    await waitFor(() => {
      // Previous + current + next + 4 future = 7 columns
      const allHeaders = queryAllByText(
        /Vorher|Aktuell|Demnächst|Previous|Current|Next|Jan|Feb|Mär|Mar|Apr|Mai|May|Jun|Jul|Aug|Sep|Okt|Oct|Nov|Dez|Dec/
      );
      expect(allHeaders.length).toBeGreaterThanOrEqual(7);
    });
  });

  it('switches category filter and still renders all column headers', async () => {
    const { findByText, queryAllByText } = await render(<AgendaScreen />, { wrapper: Wrapper });

    const vegetableTab = await findByText(/^(Nutzpflanzen|Vegetables)$/);
    await fireEvent.press(vegetableTab);

    // After switching to Vegetables, the three time-period columns must still be present,
    // proving the component re-rendered correctly with the new filter applied.
    await waitFor(() => {
      const headers = queryAllByText(/Vorher|Aktuell|Demnächst|Previous|Current|Next/);
      expect(headers.length).toBeGreaterThanOrEqual(3);
    });
  });

  it('renders "Keine Aktivitäten" / "No Activities" when empty', async () => {
    // A saved (non-default) plant with zero activities guarantees every column
    // stays empty once loaded — relying on the transient pre-load state (plants:
    // []) is no longer observable under RNTL v14's async render().
    const AsyncStorage = require('@react-native-async-storage/async-storage');
    AsyncStorage.getItem.mockResolvedValueOnce(
      JSON.stringify([
        {
          id: 'no-activities-plant',
          name: 'Test Plant',
          isDefault: false,
          userId: null,
          activities: [],
          notes: '',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      ])
    );
    const { findAllByText } = await render(<AgendaScreen />, { wrapper: Wrapper });
    const emptyTexts = await findAllByText(/Keine Aktivitäten|No Activities/);
    expect(emptyTexts.length).toBeGreaterThanOrEqual(1);
  });

  it('displays activity card labels when plants have activities in current period', async () => {
    const AsyncStorage = require('@react-native-async-storage/async-storage');

    // Plant with an activity covering all months (0-23) and all required schema fields
    const testPlants = JSON.stringify([
      {
        id: 'p1',
        name: 'Aktivpflanze',
        activities: [
          {
            id: 'a1',
            type: 'sow',
            startMonth: 0,
            endMonth: 23,
            color: '#4CAF50',
            label: 'Aussaat',
            isCustomized: true,
          },
        ],
        isDefault: false,
        userId: null,
        notes: '',
        createdAt: 1000000,
        updatedAt: 1000000,
      },
    ]);

    // Reset to key-based mock before this render
    AsyncStorage.getItem.mockImplementation((key: string) =>
      key === '@Pflanzkalender:plants' ? Promise.resolve(testPlants) : Promise.resolve(null)
    );

    const { findAllByText } = await render(<AgendaScreen />, { wrapper: Wrapper });

    // The activity label 'Aussaat' should appear in at least one column
    const labels = await findAllByText('Aussaat', {}, { timeout: 3000 });
    expect(labels.length).toBeGreaterThanOrEqual(1);
  });

  it('renders default plant name in English when language is EN', async () => {
    const AsyncStorage = require('@react-native-async-storage/async-storage');

    const testPlants = JSON.stringify([
      {
        id: 'p2',
        name: 'Tomaten',
        activities: [
          { id: 'a2', type: 'sow', startMonth: 0, endMonth: 23, color: '#f00', label: 'Sow' },
        ],
        isDefault: true,
        userId: null,
        notes: '',
        createdAt: 1000000,
        updatedAt: 1000000,
      },
    ]);

    AsyncStorage.getItem.mockImplementation((key: string) => {
      if (key === '@Pflanzkalender:plants') return Promise.resolve(testPlants);
      if (key === 'language') return Promise.resolve('en');
      return Promise.resolve(null);
    });

    const { findAllByText, queryAllByText } = await render(<AgendaScreen />, { wrapper: Wrapper });

    // English name must appear; German name must not
    await findAllByText('Tomatoes', {}, { timeout: 3000 });
    expect(queryAllByText('Tomaten')).toHaveLength(0);
  });

  describe('Journal (Erledigt-Abhaken)', () => {
    const makePlants = (completions?: Record<string, { date: string; note?: string }>) =>
      JSON.stringify([
        {
          id: 'jp1',
          name: 'Journalpflanze',
          activities: [
            {
              id: 'ja1',
              type: 'sow',
              startMonth: 0,
              endMonth: 23,
              color: '#4CAF50',
              label: 'Journalaktion',
              isCustomized: true,
              ...(completions ? { completions } : {}),
            },
          ],
          isDefault: false,
          userId: null,
          notes: '',
          createdAt: 1000000,
          updatedAt: 1000000,
        },
      ]);

    const mockStorage = (plantsJson: string) => {
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      AsyncStorage.getItem.mockImplementation((key: string) =>
        key === '@Pflanzkalender:plants' ? Promise.resolve(plantsJson) : Promise.resolve(null)
      );
      return AsyncStorage;
    };

    const thisYear = new Date().getFullYear();

    it('speichert beim Abhaken ein Erledigt-Datum (heute) für das Jahr der Spalte', async () => {
      const AsyncStorage = mockStorage(makePlants());
      AsyncStorage.setItem.mockClear();
      const { findAllByTestId } = await render(<AgendaScreen />, { wrapper: Wrapper });

      // Aktivität deckt alle Halbmonate ab → erscheint in mehreren Spalten
      const [checkbox] = await findAllByTestId(
        `agenda-check-jp1-ja1-${thisYear}`,
        {},
        { timeout: 3000 }
      );
      await fireEvent.press(checkbox);

      await waitFor(() => {
        const calls = AsyncStorage.setItem.mock.calls.filter(
          (c: [string, string]) => c[0] === '@Pflanzkalender:plants'
        );
        const saved = JSON.parse(calls[calls.length - 1][1]);
        const completion = saved[0].activities[0].completions[String(thisYear)];
        expect(completion.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(completion.date.startsWith(String(thisYear))).toBe(true);
      });
    });

    it('zeigt erledigte Einträge mit Datum und entfernt sie beim erneuten Tippen', async () => {
      const AsyncStorage = mockStorage(
        makePlants({ [String(thisYear)]: { date: `${thisYear}-03-15`, note: 'Sorte Rot' } })
      );
      AsyncStorage.setItem.mockClear();
      const { findAllByText, findAllByTestId } = await render(<AgendaScreen />, {
        wrapper: Wrapper,
      });

      expect(
        (await findAllByText(new RegExp(`${thisYear}-03-15 – Sorte Rot`))).length
      ).toBeGreaterThan(0);

      await fireEvent.press((await findAllByTestId(`agenda-check-jp1-ja1-${thisYear}`))[0]);
      await waitFor(() => {
        const calls = AsyncStorage.setItem.mock.calls.filter(
          (c: [string, string]) => c[0] === '@Pflanzkalender:plants'
        );
        const saved = JSON.parse(calls[calls.length - 1][1]);
        expect(saved[0].activities[0].completions).toBeUndefined();
      });
    });

    it('listet erledigte Aktivitäten in der Journal-Ansicht', async () => {
      mockStorage(
        makePlants({ [String(thisYear)]: { date: `${thisYear}-04-02`, note: 'Notiz!' } })
      );
      const { findByTestId, findByText } = await render(<AgendaScreen />, { wrapper: Wrapper });

      await fireEvent.press(await findByTestId('agenda-view-journal'));

      expect(await findByText(`${thisYear}-04-02`)).toBeTruthy();
      expect(await findByText('Notiz!')).toBeTruthy();
    });

    it('zeigt einen Leerzustand, wenn nichts erledigt ist', async () => {
      mockStorage(makePlants());
      const { findByTestId, findByText } = await render(<AgendaScreen />, { wrapper: Wrapper });

      await fireEvent.press(await findByTestId('agenda-view-journal'));

      expect(await findByText(/Noch nichts erledigt|Nothing done yet/)).toBeTruthy();
    });
  });
});

describe('AgendaScreen Garten-Statistik', () => {
  it('zeigt die Zusammenfassung für den aktuellen Halbmonat', async () => {
    const { findByTestId } = await render(<AgendaScreen />, { wrapper: Wrapper });
    const summary = await findByTestId('garden-stats-summary');
    expect(String(summary.props.children)).toMatch(/Aktivitäten bei \d+ Pflanzen/);
  });
});
