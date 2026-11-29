import AsyncStorage from '@react-native-async-storage/async-storage';

const mockInit = jest.fn();
const mockClose = jest.fn().mockResolvedValue(true);
const mockCapture = jest.fn();

jest.mock('@sentry/browser', () => ({
  init: (...args: unknown[]) => mockInit(...args),
  close: () => mockClose(),
  captureException: (...args: unknown[]) => mockCapture(...args),
}));

// SentryService nutzt nur Platform.OS; Sentry läuft ausschließlich im Web (TWA/PWA).
jest.mock('react-native', () => ({ Platform: { OS: 'web' } }));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
}));

const DSN = 'https://abc123@o1.ingest.de.sentry.io/42';

function loadService(dsn?: string) {
  if (dsn) process.env.EXPO_PUBLIC_SENTRY_DSN = dsn;
  else delete process.env.EXPO_PUBLIC_SENTRY_DSN;
  let svc!: typeof import('../../src/services/SentryService');
  jest.isolateModules(() => {
    svc = require('../../src/services/SentryService');
  });
  return svc;
}

describe('SentryService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
  });

  afterAll(() => {
    delete process.env.EXPO_PUBLIC_SENTRY_DSN;
  });

  it('ist ohne DSN komplett inaktiv', async () => {
    const svc = loadService();
    expect(svc.isCrashReportingAvailable()).toBe(false);
    await svc.setCrashReportingOptIn(true);
    svc.captureException(new Error('x'));
    expect(mockInit).not.toHaveBeenCalled();
    expect(mockCapture).not.toHaveBeenCalled();
  });

  it('initialisiert mit DSN nicht ohne Zustimmung', async () => {
    const svc = loadService(DSN);
    expect(svc.isCrashReportingAvailable()).toBe(true);
    await svc.initCrashReporting();
    svc.captureException(new Error('x'));
    expect(mockInit).not.toHaveBeenCalled();
    expect(mockCapture).not.toHaveBeenCalled();
  });

  it('initialisiert beim Start, wenn der Nutzer zugestimmt hat', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('true');
    const svc = loadService(DSN);
    await svc.initCrashReporting();
    expect(mockInit).toHaveBeenCalledTimes(1);
    expect(mockInit.mock.calls[0][0]).toMatchObject({
      dsn: DSN,
      tracesSampleRate: 0,
    });
  });

  it('beforeSend entfernt Nutzer- und Request-Daten', async () => {
    const svc = loadService(DSN);
    await svc.setCrashReportingOptIn(true);
    const { beforeSend } = mockInit.mock.calls[0][0];
    const out = beforeSend({
      message: 'm',
      user: { ip_address: '1.2.3.4' },
      request: { url: 'u' },
    });
    expect(out).toEqual({ message: 'm' });
  });

  it('Opt-in speichert, startet einmalig und meldet Fehler; Opt-out beendet', async () => {
    const svc = loadService(DSN);
    await svc.setCrashReportingOptIn(true);
    await svc.setCrashReportingOptIn(true);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(svc.CRASH_REPORTING_STORAGE_KEY, 'true');
    expect(mockInit).toHaveBeenCalledTimes(1);

    const err = new Error('boom');
    svc.captureException(err, { componentStack: 'stack' });
    expect(mockCapture).toHaveBeenCalledWith(err, { extra: { componentStack: 'stack' } });

    await svc.setCrashReportingOptIn(false);
    expect(mockClose).toHaveBeenCalled();
    svc.captureException(err);
    expect(mockCapture).toHaveBeenCalledTimes(1);
  });
});
