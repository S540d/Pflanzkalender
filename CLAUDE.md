# CLAUDE.md – Pflanzkalender Projektgedächtnis

Dieses Dokument ist die primäre Wissensquelle für Claude Code Sessions. Immer zuerst lesen.

**Weiterführende Dokumente:**

- [Architecture](docs/ARCHITECTURE.md) – Verzeichnisstruktur, Kernentscheidungen, Datenfluss
- [Changelog](CHANGELOG.md) – Nutzer-relevante Änderungen (Keep-a-Changelog-Format)
- [Vorfallsarchiv & Session-Historie](docs/private/INCIDENTS.md) – Diagnose-Verläufe, PR-für-PR-Historie (gitignored, lokal)
- [TWA vs. PWA](docs/twa-vs-pwa.md) – Entscheidung für Trusted Web Activity

---

## Projektübersicht

**Pflanzkalender** ist eine PWA zur Verwaltung von Gartenaktivitäten mit halber Monatsauflösung (24 Halbmonate).
Live: https://s540d.github.io/Pflanzkalender/
Repo: https://github.com/s540d/Pflanzkalender

---

## Tech Stack

Expo `^58.0.22`, React `19.3.1`, React Native `0.88.1`, React Native Web `~0.21.4`,
TypeScript `~6.0.3`, expo-router `~58.0.29`, AsyncStorage `^3.1.1`.
Build: `expo export --platform web` → Metro Bundler. Deploy: GitHub Pages via
`gh-pages` unter `/Pflanzkalender/`.

Versions-Stellen (immer alle drei synchron halten, sonst schlägt CI fehl):
`package.json`, `app.json`, `twa-manifest.template.json`. `SettingsScreen.tsx`
liest die Version dynamisch aus `package.json`, kein manuelles Sync nötig.
`twa-manifest.template.json` trägt zusätzlich `appVersionCode` (reiner
Android-Build-Zähler, unabhängig vom Semver-`version`-String) – bei jedem
neuen Play-Store-Upload hochzählen, auch ohne Feature-Release.

---

## Datenmodell

```typescript
Plant {
  id, name, isDefault, userId?,
  location?: 'sun' | 'partial-shade' | 'shade',
  category?: 'vegetable' | 'flower' | 'tree',
  activities: Activity[],
  notes?: string
}

Activity {
  id, type, startMonth, endMonth,  // 0-23 (Halbmonate: 0 = Jan 1. Hälfte, 23 = Dez 2. Hälfte)
  color, label,
  isCustomized?: boolean            // true = vom Nutzer verändert; schützt vor künftigen Default-Updates
}
```

---

## CI/CD

**GitHub Actions** (`ci-cd.yml`) läuft bei Push/PR auf `main` und `testing`:

| Job                      | Was wird geprüft                                                                |
| ------------------------ | ------------------------------------------------------------------------------- |
| Code Quality & Linting   | `npm ci`, console.log in App.tsx, window.\* ohne Platform-Check, `tsc --noEmit` |
| Build Web                | `expo export --platform web`                                                    |
| Platform Compatibility   | Versions-Konsistenz (package.json/app.json/SettingsScreen), UX Guidelines       |
| Security Audit           | `npm audit`, Secret-Scan                                                        |
| Release Readiness Report | Nur bei Push auf main                                                           |

`Build Web` und `Release Readiness Report` hängen von `Code Quality` ab
(`needs: code-quality`). **Lint & Format Check prüft beides:** `npm run lint`
(ESLint) **und** `npm run format:check` (`prettier --check .`) – lokal nur
`eslint .` laufen zu lassen reicht nicht, Prettier hat eigene Regeln.

**Pre-Commit Hooks** (Husky): console.log, window.\*, localStorage, Versions-Inkonsistenz.

---

## Bekannte Stolperfallen

### package-lock.json

`npm ci` in CI ist streng – der Lockfile muss exakt mit package.json übereinstimmen. **Nie manuell bearbeiten.** Nach Dependency-Änderungen immer `npm install --package-lock-only --ignore-scripts` laufen lassen und den resultierenden Lockfile committen.

**`--legacy-peer-deps` nötig:** Der bestehende Dependency-Baum hat einen ungelösten Peer-Konflikt (expo-router / @react-navigation). Jeder `npm install <pkg>` schlägt mit `ERESOLVE` fehl, **außer** mit `--legacy-peer-deps`. CI nutzt durchgängig `npm ci --legacy-peer-deps`. Neue Pakete immer `npm install <pkg> --save --legacy-peer-deps` installieren. Achtung: das schreibt den Lockfile ohne Peer-Pakete neu (~1300 Zeilen Diff, u. a. `react-native-reanimated` raus) – minimaler Diff stattdessen mit `npm install <pkg> --save --package-lock-only --ignore-scripts --force`, danach `npm ci --legacy-peer-deps` zur Kontrolle.

### Dialoge: nie `Alert.alert` direkt

`Alert.alert` ist in React Native Web ein No-Op (kein Dialog, `onPress` läuft nie) – im Web (PWA/TWA) wären Bestätigungen und Meldungen unsichtbar. Immer `const { alert } = useDialog()` aus `src/contexts/DialogContext.tsx` nutzen (gleiche Signatur, im Web eigener Dialog, nativ `Alert.alert`). In Tests ohne Provider fällt `alert` auf `Alert.alert` zurück (`jest.spyOn(Alert, 'alert')` funktioniert).

### Platform Safety

`window.*`, `document.*`, `localStorage`, `Blob`, `FileReader` nur mit `Platform.OS === 'web'` Guard oder Kommentar `// platform-safe`. Für `document.*` zusätzlich `typeof document !== 'undefined'` prüfen – auch mit `Platform.OS === 'web'` kann `document` in SSR/Test-Umgebungen undefined sein. DOM-Typen (`Event`, `HTMLInputElement` etc.) müssen explizit in `eslint.config.js` unter `src/**/*.{ts,tsx}` globals eingetragen sein.

### Routen und Tabs

Startseite ist `app/index.tsx` → `NowScreen` („Jetzt im Garten", Tab „Jetzt"); der Jahreskalender liegt unter `app/calendar.tsx`. `agenda` (Mehrspalten-Agenda + Journal) und `settings` sind per `HIDDEN_TAB` (`tabBarItemStyle: { display: 'none' }`, `tabBarButton: () => null`) aus der Tab-Leiste ausgeblendet, aber als Routen erreichbar – **nicht `href: null`**: seit expo-router 58 macht das den Tab `hidden`, Navigation und Deep-Links landen dann auf der Startseite (#340) (`router.push('/agenda')`; Einstellungen über das ⋮ im `ScreenHeader`). Aufgabenkarte (`ActivityCard`), Aufgabenlogik (`utils/agendaActivities.ts`) und Abhak-/Editor-Hook (`useCompletionEditor`) teilen sich `NowScreen` und `AgendaScreen`.

### Designsprache (gemeinsam mit Safe my plants)

Farben nur über `useTheme()`; Werte kommen aus `src/constants/brandPalette.ts` – **wertgleich mit Safe my plants halten**. Überschriften über `AppText` (`h1–h3` = Fraunces), Icons nur über `ui/Icon` (Outline-Glyphen), Screen-Köpfe über `components/ScreenHeader` (enthält das ⋮ für die Einstellungen). Aktivitätsfarben immer über `getActivityColor()` lesen, nicht `activity.color`.

### PlantLocation / PlantCategory Typen

**Nie** `as PlantLocation` oder `as PlantCategory` casten. Neue Werte nur in `src/constants/plantMetadata.ts` (PLANT_LOCATION_METADATA / PLANT_CATEGORY_METADATA) und `src/types/index.ts` ergänzen.

### withStorageError – Fehlerbehandlung für AsyncStorage

Alle AsyncStorage-Operationen in `useTheme`, `LanguageContext` und `PlantContext` laufen über `withStorageError(label, op)` aus `src/utils/storageError.ts`. Neue Storage-Operationen ebenfalls damit wrappen, statt try-catch zu duplizieren.

**Ausnahme Pflanzenbestand (#388):** `storageService.loadPlants()` wirft bei Lesefehlern und beschädigten Daten (Rohdaten landen in `@Pflanzkalender:plants:backup`), `[]` heißt nur „nichts gespeichert". Nie mit Fallback `[]` abfangen, sonst überschreiben die Standardpflanzen den Bestand. Änderungen im `PlantContext` immer über `changePlants((current) => …)`, nicht über den `plants`-State. Bei `loadError` ersetzt `PlantLoadErrorGate` die App.

`PlantContext.replacePlants(plants)` ersetzt den gesamten Pflanzenbestand. Im Storage-Mock für Tests immer `savePlants: jest.fn().mockResolvedValue(undefined)` mit angeben.

### Tests – AsyncStorage-Mocking

Mehrere Contexts rufen `AsyncStorage.getItem` auf. Bei Tests mit beiden Providern (`LanguageProvider` + `PlantProvider`), **nie `mockResolvedValueOnce`** – stattdessen key-basiertes `mockImplementation`:

```typescript
AsyncStorage.getItem.mockImplementation((key: string) =>
  key === '@Pflanzkalender:plants'
    ? Promise.resolve(JSON.stringify(testPlants))
    : Promise.resolve(null)
);
```

Jedes Test-Pflanzenobjekt braucht **alle** Pflichtfelder aus `PlantSchema` (inkl. `notes: ''`), sonst schlägt die Zod-Validierung lautlos fehl. `addPlant()` ruft `savePlants()` async auf – nach `act()` mit `waitFor` statt direktem `expect()` prüfen. Tests, die auf async Effekte warten, nutzen `waitFor` statt `act + setTimeout`.

### Expo Router + GitHub Pages

- Entry-Point ist `expo-router/entry`. Kein `App.tsx`/`index.ts`; Routen sind Dateien in `app/`.
- GitHub-Pages-Subpfad kommt von `experiments.baseUrl` in `app.config.js` (`/Pflanzkalender`) – **nicht** von `scripts/fix-paths.js` (dessen Regex-Rewrites laufen leer, nicht „reparieren").
- `web.output: 'single'` (SPA). Deep-Links funktionieren auf GitHub Pages nur, weil `dist/index.html` im Deploy nach `dist/404.html` kopiert wird – diesen Copy-Schritt nie entfernen.
- Settings-Tab-Icon ist `⋮` (U+22EE), nicht das Zahnrad-Emoji – CI bricht sonst ab.

### Tests – expo-router globaler Mock

`__mocks__/expo-router.js` liefert no-op-Implementierungen für expo-router-Hooks/-Komponenten (useFocusEffect, useRouter, Tabs, …). Jest lädt das automatisch – kein `jest.mock('expo-router', ...)` in einzelnen Test-Dateien nötig. Per-Datei-Overrides bleiben möglich und haben Vorrang.

### Android: `android/` ist generiert, nicht im Repo (Bubblewrap/TWA)

Das native Android-Projekt wird **nicht** im Repo geführt (gitignored,
„generated native folders"). Es entsteht lokal aus
`twa-manifest.template.json` via **Bubblewrap CLI** (siehe
`docs/twa-vs-pwa.md`). Play-Store-relevante Änderungen (API-Level,
Edge-to-Edge, R8) lassen sich daher **nicht** über einen Commit erledigen,
nur im lokalen Build-Schritt.

**`bubblewrap build` nach dem Patchen NICHT mehr verwenden** – regeneriert
das Android-Projekt und verwirft dabei alle Patches. Drei Fallstricke dabei
gelernt: Bubblewrap überschreibt das gleichnamige expo-router-Verzeichnis
`app/` (Routen verschwinden aus dem Arbeitsbaum), `startUrl` muss relativ
sein (sonst baut `app/build.gradle` eine Doppel-URL), BSD-sed kennt kein `\b`
in Patch-Skripten (macOS-sed ersetzt sonst lautlos nichts). Vollständige
Reihenfolge, Verifikationsbefehle und Standard-Runbook für einen reinen
Play-Store-Build: [`docs/TWA-BUILD.md`](docs/TWA-BUILD.md).

### Merge-Methode: Merge-Commit (kein Squash)

Squash-Merges sind im Repository bewusst deaktiviert; PRs (Feature → `testing` und Release `testing → main`) werden per **Merge-Commit** gemergt. Hintergrund: Squash erzeugt neue Commits, die Git nicht als inhaltsgleich erkennt – stehengebliebene Branches und Release-PRs liefen dadurch in add/add-Konflikte (Fälle in [`docs/private/INCIDENTS.md`](docs/private/INCIDENTS.md)). Feature-Branches trotzdem nach dem Merge löschen.

---

## Branch-Strategie

```
main (production) ← testing ← feature/issue-XXX
```

| Branch              | Zweck                                            |
| ------------------- | ------------------------------------------------ |
| `main`              | Production                                       |
| `testing`           | Integration (kein eigenes Deployment)            |
| `feature/issue-XXX` | Feature-Branches (kurzlebig, nach Merge löschen) |

Workflow: `feature/issue-XXX` → PR auf `testing` → CI grün → Merge-Commit + Branch löschen → PR `testing → main`.

**Deploy-Trigger:** `deploy-production.yml` bei Push auf `main` (+ `workflow_dispatch`). `scripts/add-service-worker.js` injiziert die SW-Registrierung im Production-Deploy – nicht deaktivieren, sonst sehen Nutzer mit altem SW immer die gecachte Version.

---

## Roadmap & offene Issues

Vollständige Roadmap: https://github.com/S540d/Pflanzkalender/issues/47
(Phasen 1–5 abgeschlossen). Aktueller Stand offener/zurückgestellter Issues:
im GitHub-Issue-Tracker nachsehen (Label `maybe later` für bewusst
zurückgestellte Features), nicht hier pflegen – der Tracker ist die
Quelle der Wahrheit, ein manuell gepflegter Duplikat-Stand veraltet
zuverlässig.

---

## Bekannte CI-Probleme

Keine aktuell offenen. Historische, bereits gelöste CI-Probleme (toter
`settings.version`-Key, ESLint-Warnings-Bereinigung) stehen in
[`docs/private/INCIDENTS.md`](docs/private/INCIDENTS.md).

<!-- GLOBAL POLICY:START -->

## Backup-Modell (Testphase seit 2026-12-17) – hier später weitermachen

Synology Drive soll den Projektordner (inkl. `node_modules`) künftig **nicht** mehr
synchronisieren. Gesichert wird nur noch, was nicht in Git liegt (Keystore, credentials,
`aab-archive/`, `docs/private/`, Store-Assets): unter `private/` – ein gitignorter Symlink auf
`~/Documents/Programmierung/_private/<Repo>/`, den Drive sichert.

- **Stand:** Pilot nur in EnergyPriceGermany (PR #584). Dieses Repo ist **noch nicht** umgestellt.
  Signing-Keystores liegen bereits zentral in `_private/Keystore/`; `Projects/Keystore` ist ein
  Symlink darauf, bestehende Pfade funktionieren weiter.
- **Weiter erst nach** dem nächsten erfolgreichen Android-Build über die neuen Pfade. Dann:
  Regel in project-templates, Skript `link-private.sh`, dieses Repo umstellen (Pfade in
  CLAUDE.md/Skripten/Skills auf `private/…`), zuletzt `/Programmierung/Projects` in Drive abwählen.
- **Fallstrick:** Einen von Drive synchronisierten Ordner nie in einem Schritt durch einen
  gleichnamigen Symlink ersetzen – Drive legt dann eine `…_Conflict`-Kopie an und holt den leeren
  Ordner zurück. Erst verschieben, Drive-Sync abwarten, dann Symlink setzen.

## [GLOBAL POLICY]

> Automatisch synchronisiert aus project-templates (Issue #7). Nicht manuell editieren –
> Änderungen hier werden beim nächsten Sync überschrieben. Quelle anpassen statt lokal.

- PRs immer gegen `testing`, nie direkt gegen `staging` oder `main`
- Merge auf `main` nur mit expliziter schriftlicher Freigabe
- `--delete-branch` nur für Feature-Branches (nie staging/testing)
- **Lokales Branch-Cleanup:** `main` und `testing` NIE löschen — auch nicht beim Bulk-Delete verwaister `[gone]`-Branches. Ein fehlender `origin/main`/`origin/testing` ist ein **wiederherzustellender Defekt** (lokal behalten, nach origin zurückpushen), kein Aufräum-Signal.
- `--no-verify` nur auf explizite Bitte
- **Vor jedem Push: lokale Tests ausführen** (`npm test` bzw. projektspezifischer Test-Befehl) – kein Push ohne grüne lokale Tests
- **Kein Merge bei CI-Fail** – Branch Protection erzwingt das technisch; nie mit `--admin` umgehen außer auf explizite Bitte
- **Zugehöriges Issue beim Merge schließen** (Issue #111): `Closes #X` im PR-Body greift nur beim Merge in den Default-Branch (`main`) — bei PRs nach `testing` also **nie**. Das Issue nach dem Merge manuell schließen (`gh issue close <N> -c "Umgesetzt in #<PR>, gemergt nach \`testing\`."`), sonst bleiben erledigte Issues offen liegen. Ausnahme: Sammel-/Meta-Issues, die ein Teil-PR nur anteilig abarbeitet — die bleiben offen. `Closes #X` trotzdem im PR-Body lassen: es erzeugt die sichtbare Verknüpfung.
- **Vor dem Start an einem offenen Issue** (Issue #152): prüfen, ob ein Branch/PR `feature/issue-<N>-*` existiert und bereits in `testing` gemergt ist (`gh pr list --state all --search "issue-<N>"`). Offene Checkboxen ≠ offene Arbeit — sonst wird Erledigtes doppelt umgesetzt.

## [ANDROID BUILD – PFLICHTREGELN]

- **Neue Node-Major-Version (#195):** Vor dem ersten Release-AAB auf einer neuen Node-Major-Version (z. B. Wechsel von `.nvmrc` 22 → 26) zuerst ein **Test-AAB** bauen – lokal, ohne Upload, auf dem Gerät installieren und durchklicken. Erst danach das reguläre Release-AAB.
- **Git-Tag** nach jedem Play-Store-Upload setzen: `git tag vX.Y.Z && git push origin vX.Y.Z` – der Tag markiert den tatsächlich veröffentlichten Stand und dient als Changelog-Baseline für den nächsten Build
- **EAS Local Build (DrawFromMemory):** Workingdir vor jedem Build leeren: `rm -rf ~/tmp/eas-build && mkdir -p ~/tmp/eas-build` – ein nicht-leeres Verzeichnis bricht den Build sofort ab
- **Disk-Check vor jedem Android-Build: mind. 20 GB frei**, sonst abbrechen. Der Gradle-Cache wird nach jedem Build geleert (siehe nächster Punkt), der Build lädt ~7 GB Abhängigkeiten neu und braucht zusätzlich Platz für native Builds (Skia/CMake, EAS-Arbeitskopie ~6 GB). 16 GB Start-Puffer reichten am 2026-12-15 nur knapp. Freigegeben ohne Rückfrage: `npm cache clean --force && rm -rf ~/.npm/_npx`; alles andere (Docker, `node_modules`, SDK-Teile) nur nach Rückfrage
- **Build-Caches nach erfolgreichem Release-Build freigeben:** Releases kommen ca. 1×/Monat oder seltener – `~/.gradle/caches`, EAS-Arbeitskopie und generierte `android/`-/`build/`-Ordner nach Build + Archivierung löschen (`~/.gradle/wrapper`, Keystores, `aab-archive/` bleiben). Bei fehlgeschlagenem Build Caches behalten. Im Android-SDK nur die tatsächlich genutzte NDK-Version behalten (je ~2,4 GB). Ablauf: `build-android`-Skill, Schritt 11
- **JAVA_HOME** für EAS/Expo-Builds explizit auf Android Studio JBR setzen: `export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"`
- **Gradle-Lock nach Absturz:** Bei "Cannot lock file hash cache"-Fehler Daemons stoppen: `pkill -f GradleDaemon`, dann Workingdir leeren und neu starten
- **AAB-Archiv:** Gebaute Release-AABs in einem **gitignored** `aab-archive/`-Verzeichnis im Repo-Root ablegen (in `.gitignore` aufnehmen – AABs sind 3–110 MB und gehören nie in die Git-History). Benennung: `<Projekt>-vX.Y.Z-vc<versionCode>-YYYY-MM-DD.aab`. **Retention: max. 2 Dateien** (aktuelles Release + ein Vorgänger für schnelles Rollback); ältere AABs löschen. Der Git-Tag `vX.Y.Z` ist die eigentliche Release-Baseline – ältere AABs lassen sich daraus jederzeit neu bauen.

## [CLAUDE.MD-WARTUNG]

- **CLAUDE.md bleibt bei maximal 300 Zeilen** (Issue #160): Sie wird bei jeder Session vollständig in den Kontext geladen. Beschreibt ein Abschnitt einen konkreten Vorfall, gehören maximal 2-3 Zeilen (Kernregel + kurzer Auslöser-Kontext) + ein Link auf `docs/private/INCIDENTS.md` hinein; aktuell gültiges Architektur-/Prozesswissen, das kein Vorfall ist, aber zu ausführlich für CLAUDE.md, gehört in versionierte `docs/*.md`-Dateien (z. B. `docs/ARCHITECTURE.md`). Die Schwelle ist ein Prüf-Auslöser, kein Zwang, bewusst dort gehaltenes, aktuelles Architekturwissen aus CLAUDE.md zu verdrängen. Aktiv gekürzt wird erst ab 500 Zeilen; Dateien zwischen 300 und 500 Zeilen werden im Turnus nicht angefasst. Ausführlicher Prozess, Checkliste und Stand pro Projekt: https://github.com/S540d/project-templates/blob/main/dev-standards/claude-md-maintenance.md
- **`docs/private/INCIDENTS.md` ist bewusst gitignored** — reine lokale Gedächtnisstütze wie Memory, kein Teil des geteilten Repo-Zustands. In jedem Projekt mit dieser Datei muss `.gitignore` einen Eintrag `docs/private/` enthalten; existiert die Datei bereits versioniert (z. B. als `docs/INCIDENTS.md`), gehört sie nach `docs/private/` verschoben und per `git rm --cached` aus dem Tracking genommen.
- **Regelmäßig `/simplify` auf CLAUDE.md ausführen**, nicht nur einmalig beim Überschreiten der Schwelle — Ziel ist dauerhaft niedriger Token-Verbrauch pro Session statt zyklischem Anwachsen und Zurückkürzen in großen Sprüngen.

## [CODE HEALTH AUDIT]

- **Wiederkehrendes Code-Health-Audit** (Ballast/Architektur: God Components, Boilerplate-Duplikation, toter Code, Dependency-Bloat, Test-Integrität, Design-Konsistenz, Bundle-Größe) alle ~3 Monate oder ~15 gemergte Feature-PRs (je nachdem was zuerst eintritt). Checkliste + Ablauf: https://github.com/S540d/project-templates/blob/main/dev-standards/code-health-audit.md — Ergebnis ist immer ein Issue im jeweiligen Projekt-Repo, nie in project-templates.

## [SIMPLIFY-AUDIT]

- **Wiederkehrender `/simplify`-Durchlauf auf den Quellcode** (Reuse, Simplification, Efficiency, Altitude) alle ~3 Monate oder ~15 gemergte Feature-PRs (je nachdem was zuerst eintritt), gleiche Kadenz wie das Code-Health-Audit. Anders als dieses wendet er die Fixes direkt an: Ergebnis ist ein PR gegen den projektüblichen Ziel-Branch, nur kleine, verhaltensneutrale Refactorings (bei Unsicherheit Finding auslassen). Ablauf: https://github.com/S540d/project-templates/blob/main/dev-standards/simplify-audit.md

## [ÜBER-ABSCHNITT]

- **Einheitlicher „Über"-Abschnitt im Settingsmenü** (Issue #150): Jedes Web-Projekt zeigt „Über" als Eintrag in einem `⋮`-Settingsmenü (kein Footer — wird bei Bedarf neu angelegt, auch für aktuell menülose Projekte). Fester Vollausbau: App-Name, Version, Impressum, Datenschutz, Quellcode, Play Store, Feedback — nicht zutreffende Felder werden weggelassen, nie umsortiert. Spezifikation: https://github.com/S540d/project-templates/blob/main/dev-standards/about-section.md — Umsetzung ist immer ein Issue im jeweiligen Projekt-Repo, nie in project-templates.

## [CI – CACHE-CLEANUP]

- **Cache-Cleanup-Workflow** (`.github/workflows/cache-cleanup.yml`) in jedem Repo mit GitHub-Actions-Caches: löscht wöchentlich (So 03:00 UTC) bzw. on-demand alle Action-Caches älter als der jeweils letzte Lauf. GitHub-Limit ist 10 GB pro Repo – ohne Cleanup laufen Build-Caches (node_modules, Gradle, Expo) voll und verdrängen frische Einträge. Vorlage: `cache-cleanup.yml` in project-templates.

## [COMMUNITY-STANDARDS]

- **Einheitliche Community-Dateien** (Issue #196): `CODE_OF_CONDUCT.md` und `CONTRIBUTING.md` liegen **zentral** in `S540d/.github` und gelten für alle Repos ohne eigene Datei — keine projekteigenen Kopien anlegen. `SECURITY.md` (Vorlage `automation-templates/SECURITY.md`) und `LICENSE` liegen je Repo. Lizenz-Standard ist **PolyForm Noncommercial 1.0.0** (`package.json`: `PolyForm-Noncommercial-1.0.0`); Drittinhalte mit eigener Lizenz separat ausweisen.
- **Keine Issue-/PR-Templates** (`.github/ISSUE_TEMPLATE/`, `PULL_REQUEST_TEMPLATE*`): werden nicht genutzt und nicht angelegt. Checklisten gehören nach `docs/`, nicht nach `.github/ISSUE_TEMPLATE/`.
- **Repo-Description** (GitHub-Einstellung) ist gesetzt und enthält **nur funktionale Hinweise für Anwender** (eine Zeile, kein Tech-Stack, keine Setup-/Clone-Hinweise).

<!-- GLOBAL POLICY:END -->
