import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Sentry from '@sentry/browser';
import packageJson from '../../package.json';
import { withStorageError, withStorageErrorFallback } from '../utils/storageError';

/**
 * Dünner Wrapper um Sentry (Issue #334). Die Play-Store-App ist eine TWA um die
 * gehostete PWA, daher läuft das Browser-SDK – kein @sentry/react-native.
 *
 * Datenschutz: Standardmäßig passiert nichts. Gemeldet wird nur, wenn
 *  1. beim Build EXPO_PUBLIC_SENTRY_DSN gesetzt war UND
 *  2. der Nutzer in den Einstellungen aktiv zugestimmt hat (Opt-in).
 * Ohne DSN (Dev, Tests, Forks) ist jede Funktion hier ein No-op.
 */

export const CRASH_REPORTING_STORAGE_KEY = '@Pflanzkalender:crashReporting';

const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

let initialized = false;

/** true, wenn dieser Build Absturzberichte überhaupt anbieten kann. */
export function isCrashReportingAvailable(): boolean {
  return Platform.OS === 'web' && !!DSN; // platform-safe
}

export async function getCrashReportingOptIn(): Promise<boolean> {
  return withStorageErrorFallback(
    'Failed to load crash reporting setting:',
    async () => (await AsyncStorage.getItem(CRASH_REPORTING_STORAGE_KEY)) === 'true',
    false
  );
}

function start(): void {
  if (initialized || !isCrashReportingAvailable()) return;
  Sentry.init({
    dsn: DSN,
    release: `pflanzkalender@${packageJson.version}`,
    environment: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    tracesSampleRate: 0,
    // Keine Breadcrumbs (würden Klicks, Konsole und URLs mitschicken); die globalen
    // Fehler-Handler bleiben aktiv und fangen auch Fehler außerhalb der ErrorBoundary.
    integrations: (defaults) => defaults.filter((i) => i.name !== 'Breadcrumbs'),
    beforeSend(event) {
      delete event.user;
      delete event.request;
      return event;
    },
  });
  initialized = true;
}

async function stop(): Promise<void> {
  if (!initialized) return;
  initialized = false;
  await Sentry.close();
}

/** Beim App-Start aufrufen: initialisiert Sentry nur bei erteilter Zustimmung. */
export async function initCrashReporting(): Promise<void> {
  if (!isCrashReportingAvailable()) return;
  if (await getCrashReportingOptIn()) start();
}

/** Speichert die Entscheidung und schaltet Sentry sofort ein bzw. aus. */
export async function setCrashReportingOptIn(enabled: boolean): Promise<void> {
  await withStorageError('Failed to save crash reporting setting:', () =>
    AsyncStorage.setItem(CRASH_REPORTING_STORAGE_KEY, String(enabled))
  );
  if (enabled) start();
  else await stop();
}

/** Meldet einen Fehler; No-op ohne Build-DSN oder Zustimmung. */
export function captureException(error: unknown, context?: Record<string, unknown>): void {
  if (!initialized) return;
  Sentry.captureException(error, context ? { extra: context } : undefined);
}
