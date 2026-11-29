# Sentry-Absturzberichte (Issue #334)

## Funktionsweise

Der Play-Store-Build ist eine TWA um die gehostete PWA, deshalb kommt das
Browser-SDK `@sentry/browser` zum Einsatz (nicht `@sentry/react-native`).
Der Code liegt in `src/services/SentryService.ts`.

Gemeldet wird nur, wenn **beide** Bedingungen erfüllt sind:

1. Der Build wurde mit `EXPO_PUBLIC_SENTRY_DSN` erzeugt (Secret `SENTRY_DSN` im
   Workflow `deploy-production.yml`). Ohne DSN ist alles ein No-op, die
   Einstellung ist unsichtbar (Dev, Tests, Forks).
2. Der Nutzer hat unter Einstellungen → Fehlerberichte zugestimmt (Opt-in,
   Standard: aus, jederzeit widerrufbar; Speicherschlüssel
   `@Pflanzkalender:crashReporting`).

Konfiguration: `tracesSampleRate: 0`, kein Replay, keine Breadcrumbs,
`beforeSend` entfernt `user` und `request`, `release` = `pflanzkalender@<Version>`.
Erfasst werden Fehler der ErrorBoundary und unbehandelte Fehler/Promise-Rejections.

Die CSP (`scripts/add-pwa-meta-tags.js`) erlaubt den Ingest-Host des DSN
automatisch in `connect-src`, nur wenn der DSN beim Build gesetzt ist.

## Aktivierung (nicht Teil des Codes)

- [ ] Sentry-Projekt anlegen (Plattform „Browser JavaScript"), Region/AVV prüfen,
      im Projekt „Prevent Storing of IP Addresses" aktivieren
- [ ] `SENTRY_DSN` als GitHub-Actions-Secret hinterlegen (nie committen)
- [ ] Datenschutzerklärung anpassen (`PRIVACY_POLICY.md`, `public/privacy.html`):
      aktuell steht dort „keine Drittanbieter-SDKs"/„keine Weitergabe". Neu:
      freiwillige Fehlerberichte an Sentry, Zweck, Datenarten, Speicherdauer, Region
- [ ] Play Console → Data Safety: „Absturzprotokolle"/„Diagnosedaten" angeben
- [ ] Testbuild mit DSN: Fehler absichtlich auslösen, im Sentry-Dashboard prüfen
- [ ] Erst danach Produktions-Release mit gesetztem DSN

## Offen / bewusst nicht umgesetzt

- Source-Map-Upload (optional, braucht `SENTRY_AUTH_TOKEN` und ein Upload-Plugin).
- `dist` (versionCode) wird nicht gesetzt: die Web-App kennt den TWA-versionCode nicht.
- Das SDK-Bundle wird für alle Web-Nutzer geladen, aktiv wird es nur bei Zustimmung.
