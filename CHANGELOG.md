# Changelog

Alle wesentlichen Änderungen an diesem Projekt werden in dieser Datei dokumentiert.

Das Format basiert auf [Keep a Changelog](https://keepachangelog.com/de/1.0.0/),
und dieses Projekt folgt [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.7.1] - 2027-01-02

Reines Web-Release. Die Android-App lädt die Web-App und zeigt die Änderungen ohne neues AAB (weiterhin 1.7.0 / vc20).

### Behoben

- Datenverlust (#388): Ist der Gerätespeicher beim Start nicht lesbar oder beschädigt, ersetzt die App deinen Pflanzenbestand nicht mehr durch die Standardpflanzen. Stattdessen erscheint eine Fehlerseite mit „Erneut versuchen"; beschädigte Daten werden vorher gesichert. Zwei schnell aufeinanderfolgende Änderungen überschreiben sich nicht mehr gegenseitig.
- Sicherheit: Abhängigkeiten mit bekannten Schwachstellen aktualisiert.

## [1.7.0] - 2026-12-16

### Hinzugefügt

- Klimaregionen als Voreinstellung für „Mein Garten": Mitteleuropa, Mittelmeerraum (−3 Halbmonate) und Nordeuropa (+2); der Zeitversatz reicht jetzt bis ±3 Halbmonate (6 Wochen) (#48)
- Fruchtfolge-Hinweise pro Nutzpflanze in der Pflanzenverwaltung (ausklappbar neben der Mischkultur): botanische Familie, Starkzehrer/Schwachzehrer bei eindeutigen Fällen, Pflanzen derselben Familie und Anbaupause; Orientierungswerte aus gängigen Tabellen, keine Garantie (#9)
- Garten-Statistik in der Agenda: Zusammenfassung des laufenden Halbmonats (Aktivitäten, Pflanzen, davon erledigt), Pflanzen je Kategorie, die nächste anstehende Aktivität (mit Hinweis, wenn sie erst im Folgejahr beginnt) und ein Balkendiagramm der Aktivitäten über die 24 Halbmonate mit Hinweis auf die aktivste Zeit; folgt Kategoriefilter und Garten-Zeitversatz (#94)
- Freiwillige Fehlerberichte (Opt-in, Standard aus): Einstellungen → Fehlerberichte sendet bei Abstürzen anonyme technische Daten an Sentry. Nur aktiv in Builds mit gesetztem `SENTRY_DSN`; ohne DSN unsichtbar und wirkungslos. Aktivierungs-Checkliste in `docs/SENTRY.md` (#334)
- Neue Startseite „Jetzt im Garten": die Aufgaben des laufenden Halbmonats zum Abhaken (mit Zähler im Kopf), darunter erledigte Aufgaben und eine Vorschau auf den nächsten Halbmonat; ohne Aufgaben erscheint „Gerade ist Gartenruhe". Der Jahreskalender ist jetzt der zweite Tab; Mehrspalten-Agenda und Journal erreicht man über „Alle anstehenden Aufgaben & Journal".
- Kalender-Export (.ics): Alle Aktivitäten des laufenden Jahres lassen sich als Ganztagstermine mit Erinnerung (09:00 am Starttag) in Google-, Apple- oder Outlook-Kalender importieren (Vorlagen → Exportieren) (#301)
- Erledigt-Journal: Aktivitäten in der Agenda pro Jahr abhaken (mit Datum und Notiz), neue Ansicht „Journal" für die erledigten Aktivitäten; die Einträge sind Teil von Export/Import (#302)
- Einstellung „Mein Garten": Zeitversatz von 1 Monat früher bis 1 Monat später für Kalender und Agenda – wirkt nur auf die Darstellung, gespeicherte Daten bleiben unverändert (#303); der .ics-Export berücksichtigt den Versatz ebenfalls (#305)
- Mischkultur-Hinweise (gute/schlechte Nachbarn) pro Pflanze in der Pflanzenverwaltung; Orientierungswerte aus gängigen Mischkultur-Tabellen, keine Garantie (#304)

### Behoben

- Sicherheit (#349): Der Web-Build setzt eine Content-Security-Policy (keine fremden Hosts, `object-src 'none'`). Der manuelle Deploy (`npm run deploy`) liefert keine Debug-Overlays mehr aus (Failsafe-Banner, Mobile-Debug, Loading-Diagnostics, Force-Cache-Clear) und baut jetzt mit denselben Schritten wie der CI-Deploy, inklusive des bisher fehlenden `rename-node-modules-assets`.
- Dialoge funktionieren jetzt im Web (PWA/Android-App): Beim Löschen einer Pflanze oder Aktivität, beim Import (anhängen/ersetzen) und bei allen Erfolgs- und Fehlermeldungen passierte bisher nichts, weil `Alert.alert` im Web wirkungslos ist. Ein eigener Dialog übernimmt das im Web.

### Geändert

- Kalender: Schmale Aktivitätsbalken zeigen nur noch das Icon statt eines abgeschnittenen Namens („D…", „Pf…"); eine Legende der Aktivitätstypen steht über dem Raster
- Pflanzenverwaltung: „Pflanze löschen" steht jetzt im Bearbeiten-Dialog (mit Rückfrage) statt als roter Knopf in jeder Zeile
- Neues Erscheinungsbild, gemeinsam mit Safe my plants: warme Markenpalette (Papierweiß, Waldgrün, Ocker), Serifenschrift Fraunces für Überschriften, einheitliche Outline-Icons, gedämpfte Aktivitäts- und Kategoriefarben (gelten auch für bestehende Aktivitäten)
- Einheitlicher Seitenkopf auf allen Screens; die Einstellungen öffnen sich jetzt über das ⋮ im Kopf statt über einen eigenen Tab (5 statt 6 Tabs)
- Datenschutzerklärung (App und `privacy.html`, DE/EN) um die freiwilligen Fehlerberichte ergänzt: Datenarten, Empfänger Sentry (EU-Region), 90 Tage Speicherdauer, Widerruf in den Einstellungen (#334)
- `appVersionCode` 19 → 20 (Play-Store-Upload 1.7.0)
- Android: Mindestversion Android 7.0 (API 24) statt 6.0 (API 23) – Voraussetzung für den automatischen Schutz von Google Play; Patch-Skript und `twa-manifest.template.json` heben `minSdkVersion` auf 24

## [1.6.1] - 2026-07-22

### Hinzugefügt

- Erfolgs-Animation (Checkmark-Puls + Haptic-Feedback) beim Speichern/Löschen einer Aktivität (`EditActivityModal`) sowie beim Hinzufügen (`AddActivityModal`), neue wiederverwendbare `ui/SuccessOverlay`-Komponente

### Geändert

- `appVersionCode` 13 → 14 (Vorbereitung für Play-Store-Upload mit `targetSdkVersion 36`)
- CLAUDE.md: Anleitung ergänzt, wie das Android Target API Level (Play-Store-Pflicht ab 31.08.2026: API 36 / Android 16) über die lokal generierte Bubblewrap-Hülle angehoben wird, da `android/` nicht im Repo geführt wird

## [1.5.3] - 2026-06-26

### Geändert

- TWA-vs-PWA-Entscheidung dokumentiert
- CI-Workflow bereinigt: Android-Kompatibilität verbessert (#173)

### Dependencies

- `@typescript-eslint/eslint-plugin` 8.59.3 → 8.62.0
- `@typescript-eslint/parser` 8.59.3 → 8.62.0
- `eslint-plugin-prettier` 5.5.5 → 5.5.6
- `expo` 54.0.34 → 54.0.35
- `expo-router` 6.0.23 → 6.0.24
- `firebase` 12.13.0 → 12.15.0
- `prettier` 3.8.3 → 3.8.4
- `react-native-safe-area-context` 5.7.0 → 5.8.0
- `react-native-screens` 4.25.0 → 4.25.2

## [1.5.2] - 2026-06-24

### Geändert

- README vereinfacht: kein Setup, kein App-Store-Link, Features aktuell
- Prettier-Formatierung auf `aufräumen.md` angewendet

## [1.5.1] - 2026-06-13

### Geändert

- CI/Review-Workflow auf Review-Modell v2 umgestellt: kostenloses Merge-Gate (GitHub-Mergeability) statt API-gebundenem Gate; KI-Review nur noch on-demand via Label (#178)
- `pr-review.yml` Berechtigungen korrigiert (`contents: read`, Autofix-Job entfernt) und staging-Referenzen entfernt (#175, #177)

## [1.3.0] - 2026-05-10

### Hinzugefügt

- **PWA-Features** (Phase 2):
  - Web App Manifest (`manifest.json`) mit vollständiger PWA-Konfiguration
  - Icons in mehreren Größen (192x192, 512x512) und maskable Varianten für modernes OS-Styling
  - Meta-Tags für Apple Mobile Web App (iOS Standalone-Modus)
  - Theme-Color-Integration für Status-Bar (#4CAF50 Grün)
  - Service Worker Upgrade mit erweiterter Asset-Caching-Strategie
  - Web Asset Links (`.well-known/assetlinks.json`) für Trusted Web Activity Verifizierung
  - Post-Build-Script (`add-pwa-meta-tags.js`) für dynamische Meta-Tag-Injection
- **Offline-Unterstützung & Installation**:
  - App kann jetzt zu Home-Screen installiert werden (Chrome, Firefox, Safari, Edge)
  - Volle Offline-Funktionalität mit Progressive Enhancement
  - Automatische Cache-Invalidation bei neuen Deployments
- **Test-Suite Erweiterung** (Phase 3):
  - Umfassende Jest-Tests (123 Tests, 14 Test-Suites)
  - Context-Tests für PlantContext und LanguageContext (mit waitFor, nicht hardcoded timeouts)
  - Hook-Tests für useTheme mit echtem Behavior-Testing
  - Component-Rendering-Tests für AddPlantModal, ActivityBar
  - Constants-Tests mit Type-Safety für categoryTabs
  - Service Worker und Storage-Tests mit 95%+ Coverage

### Geändert

- Build-Prozess: Post-Build-Scripts für PWA Meta-Tags und Asset-Verarbeitung
- Service Worker: Erweiterte Asset-Caching-Strategie (Manifest, Icons)
- app.json: Web-Konfiguration mit PWA-Support (`viewportFit: cover`, `themeColor`)
- package.json: Build-Script integrated mit `add-pwa-meta-tags.js`

## [1.2.0] - 2025-10-26

### Hinzugefügt

- **Pflanzen-Verwaltungs-Screen**: Dedizierte Ansicht zum Verwalten aller Pflanzen
  - Neue Navigation über 🌱 Button im Header
  - Liste aller Pflanzen mit Name, Notizen und Aktivitätsanzahl
  - "Neue Pflanze hinzufügen" Button
  - Löschen-Funktion für einzelne Pflanzen
- **Mehrsprachigkeit (i18n)**:
  - Vollständige Deutsch/English Unterstützung
  - LanguageContext für zentrales Übersetzungsmanagement
  - Sprachumschalter in den Einstellungen
  - Automatische Speicherung der Sprachpräferenz in AsyncStorage
  - Übersetzungen für Settings- und Agenda-Screen

### Geändert

- **Agenda-Ansicht optimiert**:
  - Spaltenbreite von 250px auf 160px reduziert
  - Horizontales Scrolling aktiviert für bessere Übersicht
  - Mehrsprachige Überschriften (Vorher/Previous, Aktuell/Current, Demnächst/Next)
- **Navigation erweitert**: 4-Tab-Layout (Kalender, Agenda, Pflanzen, Einstellungen)
- **Support-Link**: Von Footer in Einstellungen verschoben
- **Settings-Screen**: Übersetzt und übersichtlicher gestaltet

### Entfernt

- **Footer**: Sticky Footer entfernt, um mehr Platz zu schaffen und Verdeckungsproblem zu lösen
- **Metrik-Feature**: Aus Einstellungen entfernt für klarere UI
- **"Neue Pflanze" Button**: Am Ende der Kalenderansicht entfernt (ersetzt durch Pflanzen-Screen)
- Ungenutzte AddPlantModal Imports und State aus CalendarScreen

### Behoben

- Translation-Funktion in LanguageContext korrigiert (flache Key-Struktur statt verschachtelt)
- Sichtbarkeitsproblem der "Neue Pflanze" Taste durch Bounce-Back

## [1.1.0] - 2025-10-06

### Hinzugefügt

- Fixierte Pflanzennamen-Spalte beim horizontalen Scrollen
- Einheitliches Farbschema für Aktivitätstypen
- Tooltips für Aktivitätsbalken (Web) mit Zeitraum-Info
- Hervorhebung des aktuellen Halbmonats (grauer Hintergrund)
- Pflanzen-Verwaltung in Einstellungen mit Löschen-Funktion
- Einstellungen als Modal-Popup

### Behoben

- Aktivitätsbalken-Klicks funktionieren jetzt konsistent
- Doppelte Pflanzennamen-Anzeige entfernt
- Scrolling auf Mobile und Desktop optimiert

## [1.0.0] - 2025-10-06

### Hinzugefügt

- Pflanzkalender-Grid mit 24 Halbmonaten
- Responsive Layout (Desktop: 24 Halbmonate, Mobile: 6 Halbmonate mit Navigation)
- 20 vordefinierte, recherchierte Pflanzen mit typischen Aktivitäten
- Kompaktes Aktivitäten-Layout
- Interaktive Aktivitäten (Bearbeiten/Löschen)
- Agenda-Ansicht mit 3-Spalten-Layout
- Dark/Light/System Theme Support
- Lokale Datenspeicherung via AsyncStorage
- Navigation im Header (Kalender/Agenda/Einstellungen)
- PWA-Unterstützung mit Service Worker
- GitHub Pages Deployment mit automatischem Cache-Busting
- Farbcodierte Aktivitätstypen
- Tooltips auf Web für Aktivitäten

[1.2.0]: https://github.com/s540d/Pflanzkalender/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/s540d/Pflanzkalender/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/s540d/Pflanzkalender/releases/tag/v1.0.0
