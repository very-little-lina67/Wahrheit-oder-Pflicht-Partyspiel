# Changelog: Wahrheit oder Pflicht

Alle wesentlichen Änderungen am Projekt werden in dieser Datei präzise und technisch dokumentiert.

---


## [2.1.59] - 2027-01-01

### Verbesserungen & Fixes
- **Übersetzungs- & Textkorrekturen in DE, EN, NL und JA (`js/lang-ja.js`, `js/app.js`, `index.html`, `regelwerk.html`, `datenschutz.html`, `server.js`):** Einheitliche Formulierungen, japanische Verfeinerungen, Tippfehler-Fix im Niederländischen (`iemand wilt` → `iemand wil`), aktualisierte Beschreibungen für Glücksrad & Live-Übersetzer sowie durchgängige Bezeichnung **`🇯🇵 Japanese`** in allen Sprachauswahlen.
- **Japanische Fallback-Texte vervollständigt (`js/app.js`, `index.html`):** Fehlende `ja`-Übersetzungen ergänzt – u. a. für Live-Statistiken & Tooltips auf dem Startbildschirm, den Footer-Link `Cookie設定`, Ranglisten, Online-Spieler, Freunde & Suche, Badges, Monats-/Jahresrückblicke, E-Mail-Bestätigung, Geburtstags-/Heiligabend-Hinweise, Bewertungsfragen, Emotes, Theme-Freischaltung, Benachrichtigungen, Chat/Sticker sowie Kids-Warte- und Übersetzer-Meldungen.
- **Code-Bereinigung im Sprachwechsel (`js/app.js`):** 5 ungenutzte `getElementById`-Abfragen in `changeLanguage()` entfernt (`ui-badges-head`, `ui-mini-title`, `ui-mini-desc`, `ui-btn-players`, `ui-btn-players-label`).

### Sonstiges
- Version **2.1.59** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.59`; SW **`wop-party-v138`**.

---


## [2.1.58] - 2026-12-31

### Neue Features
- **Japanisch (`ja` · 🇯🇵 Japanese) als 4. App-Sprache (`js/lang-ja.js`, `js/app.js`, `index.html`):** Vollständige japanische Übersetzung aller UI-Texte, Menüs, Profil, Shop, Einstellungen, Glücksräder und altersgerechter Kinder-Modi (inkl. automatischem EN-Fallback für 100 % Key-Abdeckung).
- **Kids-Live-Übersetzer & Spracheingabe/TTS (`lib/kids-translate.mjs`, `index.html`, `js/app.js`):** Übersetzung, Mikrofon (`ja-JP`) und Vorlesen unterstützen jetzt auch Japanisch (`DE / EN / NL / JA`).
- **Unterseiten, Cookie-Consent & E-Mail (`js/cookie-consent.js`, `changelog.html`, `durchschnitt.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `server.js`):** Japanische Sprachauswahl (`🇯🇵 Japanese`), `ja-JP`-Zahlen-/Datumsformat, japanischer Changelog (`docs/CHANGELOG.ja.md`) und japanische Passwort-Reset-E-Mail ergänzt.

### Sonstiges
- Version **2.1.58** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.58`; SW **`wop-party-v137`**.

---


## [2.1.57] - 2026-12-31

### Verbesserungen & Fixes
- **Runden-Statistik ohne Spiel-Hintergrund (`css/style.css`):** `#round-stats-modal` nutzt jetzt dasselbe Clear-Glass-Verhalten wie Admin, Rangliste & Season Pass – die Spieloberfläche und Bottom-Nav werden dahinter ausgeblendet und nur der bestehende Hintergrund bleibt unter der transparenten Glaskarte sichtbar.
- **Mehr & spannendere Glücksrad-Challenges in jedem Modus (`js/app.js`):** Jedes Glücksrad in **DE, EN und NL** hat neue, abwechslungsreiche Challenges erhalten (**+4 pro Modus**, **+6 im Party-Extrem 18+**) – von 3-Sek.-Hot-Seat & Kategorie-Blitz über Duelle bis hin zu kreativen, altersgerechten Gruppen-Challenges in den Kids-Modi.

### Sonstiges
- Version **2.1.57** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.57`; SW **`wop-party-v136`**.

---


## [2.1.56] - 2026-12-31

### Behobene Bugs & Verbesserungen
- **Kinder-Modus Sprech-Button kompakt (`css/style.css`):** `.kids-mic-btn` überschreibt jetzt die globale `width: 100%`-Regel (`width: auto !important; flex: 0 0 auto !important;`), sodass der `🎤 Sprechen`-Button in Aufgaben- und Antwortzeilen kompakt bleibt und die Bestätigungs-Buttons (`An Spieler senden 🚀` / `✅ Antwort abschicken`) auch auf schmalen Smartphones vollständig sichtbar sind.
- **Keine Zufalls-Ideen im Party-Extrem-Modus (`js/app.js`):** Im Modus **🔥🥂 Party-Extrem (18+)** ist der `💡 Zufalls-Idee`-Button jetzt ausgeblendet und `fillTaskIdea()` blockiert, sodass alle Fragen & Pflichten komplett selbst geschrieben werden müssen (inkl. Fix, dass der Button beim Öffnen des Eingabefelds nicht mehr versehentlich für `xmas_adult` / `party_wild` wieder eingeblendet wird). Hinweise in DE/EN/NL angepasst.

### Sonstiges
- Version **2.1.56** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.56`; SW **`wop-party-v135`**.

---


## [2.1.55] - 2026-12-31

### Neue Features & Verbesserungen
- **Neuer 18+-Modus „🔥🥂 Party-Extrem“ (`lib/lobby-policy.mjs`, `database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`, `tests/seasonal.test.mjs`):**
  - Ganzjährig verfügbarer Erwachsenen-Modus (**18+**) neben dem klassischen Partymodus – in Online-Lobbys, im Offline-Modus und im Host-Wartesaal wählbar.
  - Eigene mutige Party-, Flirt- & Trinkspiel-Fragen, freche 5-Sekunden-Schauspiel-Challenges, ehrliche Status-Checks (DE/EN/NL) sowie ein eigenes 12-Felder-Extrem-Glücksrad im feurigen Rot/Gold-Look.
  - Live-Statistik-Tracking (`party_wild`) für „Beliebtester Modus heute“ und Spielzeit-Auswertung sowie neue Unit-Tests.
  - **Sicherheit & Regeln:** Der bestehende jugendfreie Inhaltsfilter (`js/content-filter.js`, `lib/content-filter.mjs`) sowie beide Kinder- & Familienmodi bleiben gemäß `AGENTS.md` vollständig unverändert.

### Sonstiges
- Version **2.1.55** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.55`; SW **`wop-party-v134`**.

---


## [2.1.54] - 2026-12-31

### Behobene Bugs
- **Geburtsdatum-Bestätigung im iFrame/Webview (`js/app.js`):** Nutzt jetzt den eigenen `customConfirm()`-Dialog der App statt des blockierbaren nativen `confirm()`-Fensters, damit das einmalige Speichern des Geburtsdatums zuverlässig funktioniert.
- **Atomarer Schutz gegen Doppel-Einlösung (`database.js`):** `claimBirthdayReward()` prüft `birthdayClaimYear` jetzt direkt atomar in der SQL-`UPDATE`-Bedingung (`changes === 0`-Prüfung), sodass gleichzeitige Anfragen kein doppeltes Geburtstagsgeschenk vergeben können.
- **Logout-Reset & Account-Wechsel (`js/app.js`):** Beim Ausloggen werden `_birthdayStatusCache`, `_birthdayDismissedInSession`, Modal, Eingabefeld und Hinweistext sauber zurückgesetzt.
- **`Escape`-Taste & Modal-Überlagerung (`js/app.js`):** `#birthday-modal` lässt sich per `Escape` schließen und blockiert wie Advent/Heiligabend überlappende Rückblick-Popups.
- **Fehlermeldung & Status-Konsistenz (`js/app.js`, `server.js`):** Netzwerkfehler beim Speichern des Geburtsdatums zeigen nun eine eigene Verbindungsfehlermeldung (DE/EN/NL); `POST /api/user/set-birthday` liefert `claimed` und `year` direkt vom Server zurück.
- **Geburtstags-Badge & Responsivität (`js/app.js`, `css/style.css`):** `🎂 Geburtstag {Jahr}` wird im Badge-Showcase angezeigt und in EN/NL übersetzt; `.birthday-modal-card` nutzt die gemeinsame `min-width: 0; max-width: 100%;`-Regel für schmale Bildschirme.

### Sonstiges
- Version **2.1.54** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.54`; SW **`wop-party-v133`**.

---


## [2.1.53] - 2026-12-31

### Neue Features & Verbesserungen
- **Halloween-Special & Valentinstag-Special (`lib/lobby-policy.mjs`, `server.js`, `database.js`, `index.html`, `css/style.css`, `js/app.js`, `tests/seasonal.test.mjs`):**
  - **🎃 Halloween-Special (`halloween`):** Jedes Jahr automatisch **nur am 31.10.** (Europe/Berlin) in Online-Lobbys, im Offline-Modus und im Host-Wartesaal verfügbar – mit eigenen gruselig-lustigen Fragen, Pflichten (DE/EN/NL), exklusivem Halloween-Glücksrad und passendem Orange/Violett-Look.
  - **💘 Valentinstag-Special (`valentine`):** Jedes Jahr automatisch **nur am 14.02.** (Europe/Berlin) verfügbar – mit charmanten Fragen, Pflichten (DE/EN/NL), exklusivem Valentinstag-Glücksrad und passendem Rosé-Look.
  - Beide Modi werden außerhalb ihres Stichtags automatisch ausgeblendet und fallen serverseitig sowie im Client sauber auf den normalen Modus zurück; inkl. Live-Statistik und Tests.
- **Einmalig speicherbares Geburtsdatum & jährliches Geburtstagsgeschenk (`database.js`, `server.js`, `lib/lobby-policy.mjs`, `index.html`, `css/style.css`, `js/app.js`):**
  - Im Profil kann das Geburtsdatum jetzt **einmalig** eingetragen werden (`POST /api/user/set-birthday`). Einmal gespeichert, ist es **dauerhaft gesperrt** und kann weder über die Oberfläche noch über die API geändert werden (`HTTP 409`).
  - Jedes Jahr am eigenen Geburtstag (29.02. in Nicht-Schaltjahren am 28.02.) wartet ein festliches Geburtstagsgeschenk (`+150 XP`, `+100 Coins`, `+1 Skip-Joker`, `+1 Force-Joker`, exklusives Badge `🎂 Geburtstag {Jahr}`).
- **Dauerhafte Jugendschutz- & Filter-Regel (`AGENTS.md`):**
  - Als verbindliche Projektregel festgehalten, dass der bestehende jugendfreie Inhaltsfilter (`js/content-filter.js`, `lib/content-filter.mjs`) sowie der Kinderschutz dauerhaft unverändert bleiben.

### Sonstiges
- Version **2.1.53** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.53`; SW **`wop-party-v132`**.

---


## [2.1.52] - 2026-12-31

### Neue Features & Verbesserungen
- **Silvester-Special Modus für Kids & Familie sowie Erwachsene 18+ (`lib/lobby-policy.mjs`, `server.js`, `database.js`, `index.html`, `css/style.css`, `js/app.js`, `tests/seasonal.test.mjs`):**
  - **🎆🧸 Silvester-Special (Kids & Familie · 29.12.–01.01.):** 100 % jugendfrei und alkoholfrei mit serverseitig erzwungenem Kinder-Schutzfilter, Live-Übersetzer, eigenen Silvester-Zufallsideen (DE/EN/NL) und Kinder-Countdown-Glücksrad.
  - **🎆🥂 Silvester-Special (nur Erwachsene 18+ · 29.12.–01.01.):** Freche, festliche Silvester-Fragen & Party-Pflichten (DE/EN/NL) plus erweitertes 18+-Silvester-Glücksrad.
  - Beide Modi sind jedes Jahr automatisch vom **29.12. bis 01.01.** in Online-Lobbys, im Offline-Modus (Pass & Play) und im Host-Wartesaal verfügbar und fallen ab **02.01.** sauber auf den normalen Modus zurück; inkl. eigener Badges, Live-Statistik und Tests.

### Sonstiges
- Version **2.1.52** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.52`; SW **`wop-party-v131`**.

---


## [2.1.51] - 2026-12-30

### Verbesserungen & Änderungen
- **Dezentes Silvester-Feuerwerk über den Karten (`css/style.css`, `js/app.js`):**
  - Das Feuerwerk liegt jetzt genau wie der Schnee sanft über den Karten (`z-index: 10055`, `pointer-events: none`, `mix-blend-mode: screen`, `opacity: 0.42`), sodass man es überall sieht, ohne dass es beim Lesen oder Tippen stört.
  - Ruhigerer Takt (alle ~2,2–4,6 Sekunden, maximal 2 Raketen gleichzeitig), kleinere, feinere Funken und weichere Lichthöfe statt greller Explosionen; alle Karten und Seiten behalten wieder ihre angenehme, gut lesbare Oberfläche.

### Sonstiges
- Version **2.1.51** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.51`; SW **`wop-party-v130`**.

---


## [2.1.50] - 2026-12-30

### Verbesserungen & Änderungen
- **Silvester-Feuerwerk deutlich heller & überall sichtbar (`css/style.css`, `js/app.js`):**
  - Die dunklen, blickdichten Overlays auf Login, Profil, Shop, Freunden & Modals (`.app-page`, `.dm-page`, `.modal-overlay`) wurden während der Silvester-Feuerwerkstage transparent geschaltet, sodass die Raketen nicht mehr dahinter verschwinden.
  - Größere, kräftigere Partikel, längere Leuchtspuren, hellere Explosions-Halos, `opacity: 1` mit `mix-blend-mode: normal`, höhere Startfrequenz und sofortige Start-Explosionen links und rechts – die Texte auf den Karten bleiben durch das dunkle Glas trotzdem super lesbar.
  - Das Feuerwerk läuft jetzt unabhängig vom Schnee-Schalter (respektiert weiterhin `prefers-reduced-motion`).

### Sonstiges
- Version **2.1.50** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.50`; SW **`wop-party-v129`**.

---


## [2.1.49] - 2026-12-30

### Verbesserungen & Änderungen
- **Fallende Silvester-Emojis entfernt (`js/app.js`, `css/style.css`):**
  - Die herabfallenden Silvester-Partikel/Emojis (`✨`, `🎆`, `🎇`, `✦`, `★`, `•` in `#wop-snow-layer`) wurden komplett abgeschaltet, sodass die Karten und Texte frei bleiben und nur noch der animierte **Feuerwerk-Hintergrund** (`#wop-fireworks-canvas`) leuchtet.
  - Der Weihnachtsschnee bleibt in der Advents-/Weihnachtszeit unverändert aktiv.

### Bugfixes
- **Feuerwerk-Synchronisierung abgesichert (`js/app.js`):** `ensureChristmasSnow()` bricht nicht mehr vorzeitig vor `syncSilvesterFireworks()` ab, damit das Silvester-Feuerwerk auf allen Geräten zuverlässig läuft.

### Sonstiges
- Version **2.1.49** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.49`; SW **`wop-party-v128`**.

---


## [2.1.48] - 2026-12-30

### Bugfixes
- **Monatsrückblick-Fenster lässt sich wieder schließen & erscheint nicht mehr leer (`css/style.css`):**
  - Eine zu hohe CSS-Spezifität bei `body.theme-silvester-default.wop-fireworks-active .modal-overlay.wop-focused-overlay` (sowie im Weihnachts-Theme) hat `.hidden` (`display: none !important`) überschrieben. Dadurch wurde das leere Rückblick-Modal dauerhaft über der App angezeigt und **✕** / **← Zurück** wirkten ohne Funktion.
  - Alle `.wop-focused-overlay`-Regeln sind jetzt sauber auf `:not(.hidden)` begrenzt und die `.hidden`-Regeln besitzen volle Spezifität – das Modal öffnet sich nur noch, wenn es wirklich angezeigt werden soll, und schließt sofort per **✕**, **← Zurück**, Hintergrund-Klick oder **Esc**.

### Sonstiges
- Version **2.1.48** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.48`; SW **`wop-party-v127`**.

---


## [2.1.47] - 2026-12-29

### Verbesserungen & Änderungen
- **Animierter Silvester-Feuerwerkshintergrund ab 29.12. bis 01.01. (`index.html`, `js/app.js`, `lib/lobby-policy.mjs`, `tests/seasonal.test.mjs`):**
  - Das animierte Silvester-Feuerwerk läuft jetzt jedes Jahr **vom 29.12. bis einschließlich 01.01.** (Europe/Berlin) – also schon ab heute – und schaltet sich pünktlich zum Wechsel auf den **02.01.** automatisch wieder ab.
  - Die Mitternachts-Prüfung (`seasonalThemeDayCheck()`) ruft beim Tageswechsel zusätzlich direkt `syncSilvesterFireworks()` auf, damit die Animation auch bei offenem Tab sofort stoppt.

### Sonstiges
- Version **2.1.47** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.47`; SW **`wop-party-v126`**.

---


## [2.1.46] - 2026-12-29

### Verbesserungen & Änderungen
- **Doppelte Jahresdurchschnitts-Box im Profil entfernt (`index.html`, `css/style.css`, `js/app.js`):**
  - Die fest eingeblendete Karte **„Dein Jahresdurchschnitt“** oberhalb der Statistik-Tabs wurde entfernt, damit das Profil direkt und aufgeräumt mit den 6 einheitlichen Buttons (**Statistiken**, **Monatsrang**, **Durchschnitt**, **Monatsrückblick**, **Jahresrückblick**, **Community**) startet.
  - Die dazugehörigen Jahresdurchschnitts- und Rückblick-Werte bleiben weiterhin über die Tabs **Durchschnitt** und **Jahresrückblick** abrufbar.

### Bugfixes
- **Offline-/Gast-Hinweis im Inline-Rückblick korrigiert (`js/app.js`):** `renderInlineProfileRecap()` prüft jetzt korrekt `data._isLocal` (zusätzlich zu `data.isOfflineFallback`), damit im Offline-/Gastmodus zuverlässig die lokale Übersicht angezeigt wird.

### Sonstiges
- Version **2.1.46** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.46`; SW **`wop-party-v125`**.

---


## [2.1.45] - 2026-12-29

### Verbesserungen & Änderungen
- **Inline-Tabs statt Extra-Fenster in den Profil-Statistiken (`index.html`, `css/style.css`, `js/app.js`):**
  - Die drei separaten Fokus-Popups für **Statistiken**, **Monatsrang** und **Durchschnitt** wurden entfernt. Stattdessen wechseln alle Bereiche direkt im Profil unter dem dauerhaft sichtbaren **📅 Jahresdurchschnitt** um – ganz ohne extra Fenster.
  - **Monatsrückblick** und **Jahresrückblick** laufen jetzt ebenfalls direkt als inline umschaltbare Tabs im Profil (`loadInlineProfileRecap()` mit 30-Sekunden-Cache, Offline-/Gast-Fallback und DE/EN/NL-Texten).
  - Das automatische Rückblick-Popup beim Login (`#recap-modal`) bleibt unverändert erhalten.
- **Einheitliches Button-Design (`css/style.css`, `index.html`):**
  - Alle 6 Statistik-Buttons (**Statistiken**, **Monatsrang**, **Durchschnitt**, **Monatsrückblick**, **Jahresrückblick**, **Community**) nutzen jetzt eine einzige einheitliche `.profile-tab-btn`-Optik in einem symmetrischen Grid (2×3 mobil, 3×2 breiter) mit klarem Aktiv-Zustand.

### Sonstiges
- Version **2.1.45** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.45`; SW **`wop-party-v124`**.

---


## [2.1.44] - 2026-12-29

### Neue Features
- **Fokussierte Vollbild-Ansichten im Profil (`#profile-section-menu`, `#profile-stats-detail-modal`, `#profile-ranks-detail-modal`, `#profile-averages-detail-modal`):**
  - **📊 Statistiken**, **🏅 Monatsrang** und **📈 Durchschnitt** öffnen jetzt jeweils über eigene Buttons mit Live-Vorschau eine aufgeräumte Vollbild-Ansicht – mit komplett blickdichtem Hintergrund, sodass nichts mehr dahinter durchscheint.
  - Auch der **Monats- & Jahresrückblick** (`#recap-modal`) nutzt dieselbe Fokusansicht. Schließen funktioniert per **✕**, **← Zurück zum Profil**, Klick außerhalb oder **Esc**.
  - Der **📅 Jahresdurchschnitt** bleibt weiterhin direkt im Profil sichtbar; auf schmalen Displays spannt eine einzelne letzte Karte (z. B. **Wahrheit / Pflicht**) symmetrisch über die volle Breite.

### Bugfixes
- **Blickdichte Kaskade für Fokus-Overlays (`css/style.css`):** Finale Stylesheet-Regeln sorgen dafür, dass weder Profil noch Dashboard, Navigation, Schnee oder Feuerwerk hinter geöffneten Fokus-Ansichten durchscheinen.
- **Kontoabhängige `localStorage`-Keys für Advent & Heiligabend (`js/app.js`):** Mehrere Accounts auf demselben Gerät blockieren sich nicht mehr gegenseitig beim Einlösen.
- **Korrekte Jahres-Coins trotz Shop-Ausgaben (`database.js`, `js/app.js`):** `getUserPeriodRecap()` summiert jetzt vorhandene Monatsdaten des Jahres und bevorzugt `monthlyCoins` / `bestMonthlyCoins` statt des aktuellen Restguthabens.
- **Unter-Modals beim Seitenwechsel schließen (`js/app.js`):** `closeAppPagesExcept()` schließt nun auch Einstellungen, Rückblick, Season Pass, Challenges und die Profil-Detail-Modals.
- **Übersetzte Fehlermeldung im Rückblick (`js/app.js`):** Ladefehler in `loadAndRenderRecap()` erscheinen korrekt in **DE / EN / NL**.
- **Advents-Modal mit „Später“-Button & In-App-Toast (`index.html`, `css/style.css`, `js/app.js`):** Schließbar per Button, Klick auf den Hintergrund oder **Esc**; Fehler/Erfolge nutzen In-App-Toasts statt `alert()`.
- **Offline-/Gast-Aktivitätstage sauber erfasst (`js/app.js`):** Speichert eindeutige aktive Tage in `wop_offline_active_days_v1`, damit Tagesdurchschnitte nach einem Streak-Reset korrekt bleiben.
- **Silvester-Feuerwerk Z-Index korrigiert (`css/style.css`):** `#wop-fireworks-canvas` liegt jetzt auf `z-index: 0` hinter Modals und Karten, ohne Overlays zu überdecken.

### Sonstiges
- Version **2.1.44** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.44`; SW **`wop-party-v123`**.

---


## [2.1.43] - 2026-12-29

### Neue Features
- **Dauerhafter Jahresdurchschnitt im Profil (`#profile-yearly-avg-grid`, `loadProfileYearlyAverage()`):**
  - Neuer Bereich **📅 Dein Jahresdurchschnitt** direkt unter den allgemeinen Durchschnitten im Profil – ganzjährig live sichtbar statt nur am Jahreswechsel.
  - Zeigt unter anderem **Ø Spielzeit / Aktivtag**, **Ø XP / Aktivtag**, **Ø Coins / Aktivtag**, **Ø Coins / Monat**, **Ø Aufgaben / Aktivtag**, **Ø Aufgaben / Sitzung**, **Aufgaben im Jahr**, **Aktive Tage** sowie die **Wahrheit / Pflicht**-Quote.
  - Mit 30-Sekunden-Cache, kleinem **↻ Aktualisieren**-Button, **DE / EN / NL**-Übersetzungen und lokalem Fallback für Offline-/Gast-Spieler.
- **Statistik-Schnellbuttons im Profil (`#profile-stats-actions`):**
  - Direkt unter den Statistiken gibt es jetzt bequeme Buttons für **📅 Monatsrückblick**, **🎆 Jahresrückblick** und **📊 Community-Durchschnitt** (`durchschnitt.html`).
  - Die Rückblick-Buttons öffnen das bestehende Rückblick-Modal direkt, ohne die automatische „gesehen“-Markierung zu verändern, und funktionieren auch im Offline-/Gast-Modus mit lokalen Werten.
- **Jährliches Silvester-Feuerwerk (`#wop-fireworks-canvas`, `syncSilvesterFireworks()`):**
  - Am **31.12. und 01.01. jedes Jahres** startet automatisch ein animierter HTML5-Canvas-Feuerwerkshintergrund im Mitternachtshimmel-Design (inklusive `prefers-reduced-motion`-Unterstützung).
- **Jährliches Weihnachtsspecial, Weihnachtsgeschenk & 4 Adventssonntage (`lib/lobby-policy.mjs`, `database.js`, `server.js`):**
  - Weihnachtsspecial und das **Heiligabend-Geschenk (24.12.)** inklusive dynamischem Jahres-Badge (**`🎄 Heiligabend JJJJ`**) wiederholen sich jetzt jedes Jahr automatisch ohne feste Jahreszahlen.
  - Alle **4 Adventssonntage** werden dynamisch pro Jahr berechnet und schalten eine kleine Belohnung (**+20 XP & +15 Coins**) mit liebevollem Adventsspruch frei.

### Verbesserungen
- **Einheitliche Saison-Hilfsfunktionen & Tests (`tests/seasonal.test.mjs`):**
  - Alle Saison-Berechnungen (Advent, Weihnachtsspecial, Heiligabend, Silvester-Feuerwerk) nutzen gemeinsame Hilfsfunktionen für wiederkehrende Jahre und sind durch automatisierte Tests abgesichert.

### Sonstiges
- Version **2.1.43** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.43`; SW **`wop-party-v122`**.

---


## [2.1.42] - 2026-12-22

### Verbesserungen
- **Doppelte Bewertungs-Option im Feedback entfernt (`#feedback-type`):**
  - Der Eintrag **„⭐ Spiel bewerten“** wurde aus dem Feedback-Dropdown entfernt, da Spiel-Bewertungen (inkl. Sterne & optionaler Fragen) jetzt direkt über den eigenen **⭐ Bewerten**-Button abgegeben werden.

### Sonstiges
- Version **2.1.42** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.42`; SW **`wop-party-v121`**.

---


## [2.1.41] - 2026-12-22

### Neue Features
- **Optionale Fragen bei Spiel-Bewertungen (`#rate-game-modal`, `#admin-ratings-box`):**
  - Das Bewertungsfenster wurde um 5 passende, optionale Fragen erweitert: **Lieblingsmodus**, **Wahrheiten & Pflichten**, **Design & Bedienung**, **Weiterempfehlung** und **Wünsche für nächste Updates** (zusätzlich zur 1–5 Sterne-Wertung und dem optionalen Kommentar).
  - Das Fenster bleibt mobil scrollbar (`max-height: 90vh`) und alle Fragen/Antworten sind in **DE / EN / NL** übersetzt.
  - Antworten werden strukturiert in `meta` gespeichert und im Admin-Panel unter **⭐ Spiel-Bewertungen** übersichtlich bei jeder Bewertung angezeigt.

### Sonstiges
- Version **2.1.41** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.41`; SW **`wop-party-v120`**.

---


## [2.1.40] - 2026-12-22

### Neue Features
- **Bewerbungsfragen-Ansicht für Admins & Master (`#admin-apply-questions-preview`, `openAdminApplyPreview()`):**
  - Im Admin-Panel unter **📋 Bewerbungen** haben **Admins und Master** jetzt Zugriff auf alle **8 Fragen**, Platzhalter-Hinweise, Zeichenlimits und die Pflicht-Bestätigung des „Als Admin/Mod bewerben“-Formulars (für Moderatoren und reguläre Spieler ausgeblendet).
  - Zwei bequeme Ansichten: direkt **aufklappbare Fragenliste** im Bewerbungen-Tab sowie eine **Formular-Vorschau im Nur-Ansicht-Modus** (Eingabefelder schreibgeschützt, Absenden-Button ausgeblendet) – auch nutzbar, wenn gerade keine Bewerbungen offen oder Bewerbungen geschlossen sind.
  - Vollständige Fragetexte stehen zusätzlich als Hover-Tooltip an den Antworten eingegangener Bewerbungen bereit (DE/EN/NL).

### Sonstiges
- Version **2.1.40** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.40`; SW **`wop-party-v119`**.

---


## [2.1.39] - 2026-12-22

### Neue Features
- **Bester Monatsrang in den Statistiken (`#profile-best-monthly-ranks-grid`, `GET /api/user/best-monthly-ranks`):**
  - Neuer Bereich **🏅 Bester Monatsrang** direkt unter den bestehenden Profil-Statistiken (alle bisherigen Karten bleiben unverändert).
  - Zeigt pro Kategorie ausschließlich das **beste jemals erreichte Monatsergebnis** inklusive Medaille, Monat (`YYYY-MM`) und Spieleranzahl: **Bester Rang gesamt**, **Coins-Rang**, **XP-Rang**, **Aufgaben-Rang**, **Spielzeit-Rang**, **Streak-Rang**, **Season-Rang** und **Ermittler-Rang**.
  - Berechnung direkt auf dem Server aus allen erfassten Monatsdaten (`user_period_stats`), der Saison-Historie (`season_history`) und aktuellen Kontodaten (ohne gesperrte Konten) sowie Auslieferung in `/api/progression/state` und `/api/user/best-monthly-ranks`.
  - Mit DE/EN/NL-Übersetzungen und Offline-/Pass-&-Play-Unterstützung.

### Sonstiges
- Version **2.1.39** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.39`; SW **`wop-party-v118`**.

---


## [2.1.38] - 2026-12-21

### Neue Features
- **Ermittler-Spieler-Ranking (`#lb-metric-detective`, `GET /api/leaderboard`):**
  - Neue Ranglisten-Kategorie **🕵️ Ermittler** (Global & Freunde) mit Sortierung nach **Ermittler-Punkten** (Tie-Break: Ausscheidungs-Siege & überlebte Runden).
  - Punkte gibt es u. a. für erledigte Aufgaben, überlebte/gewonnene Ausscheidungsrunden, abgeschlossene Challenges und bestätigte Meldungen.
- **Season Pass (`lib/progression.mjs`, `#season-pass-modal`, `/api/progression/season/claim`):**
  - Monatlich rotierender **Season Pass** mit **15 kostenlosen Stufen**, Season-XP-Leiste, Countdown nach `Europe/Berlin`-Zeit, einlösbaren Belohnungen (Coins, Bonus-XP, Skip-/Force-Joker, exklusive Saison-Badges) sowie **Saison-Historie** (`season_history`) für langfristige Motivation.
- **Richtiger Ausscheidungs-Modus / Last One Standing (`#elimination-mode-cb`, `#elimination-winner-modal`):**
  - Die vorhandene Leak-Mechanik wurde zu einem vollständigen **Ausscheidungs-Modus** ausgebaut (in Lobby-Setup & Wartesaal aktivierbar, live per Socket.IO synchronisiert).
  - Enthält Live-Überlebenden-Anzeige (`#elimination-survivor-bar`), schnellen **„Ich bin raus (Leak)“**-Button, automatische **Last One Standing**-Siegerehrung für die letzte nicht geleakte Person inklusive Bonus-XP, Coins, Season-XP & Ermittler-Punkten (`/api/progression/elimination-result`).
- **Tages- & Wochen-Challenges mit temporären Badges (`#challenges-modal`, `/api/progression/challenge/claim`):**
  - Deterministisch rotierende **Tages-Challenges (24h)** und **Wochen-Challenges (7 Tage)** mit Fortschrittsbalken, Reset-Countdown, Extra-XP/Coins/Season-XP und **temporären Badges** mit sichtbarer Restlaufzeit im Profil, Challenges-Fenster und in der Rangliste.
- **Erweiterte Achievement- & Saison-Logik (`#profile-modal`, `/api/progression/achievement/claim`):**
  - Neue Profil-Statistiken (**Season Lv.**, **Ermittler-Pkt.**, **Ausscheidungs-Siege**, **Runden überlebt**, **Challenges**), erweiterte Erfolgs-Kategorie *Ausscheidung, Ermittler & Saison* sowie abholbare **Bonus-Belohnungen** (Coins, XP, Season-XP) für freigeschaltete Erfolge.
  - Vollständige **Offline-/Pass-&-Play-Unterstützung** via `localStorage` sowie DE/EN/NL-Übersetzungen.
- **Design:** Alle neuen Modals folgen dem klaren Glas-Design und blenden Dashboard & Bottom-Nav dahinter aus – die **Schneeflocken / Funken bleiben unverändert**.

### Misc
- Version **2.1.38** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.38`; SW **`wop-party-v117`**.

---


## [2.1.37] - 2026-12-20

### Design & Bug Fixes
- **Dashboard & Bottom-Nav bei weiteren Menü-Buttons ausgeblendet (`css/style.css`):**
  - Genau wie beim Login-/Registrieren-Fenster werden beim Öffnen von **Admin** (`#admin-modal`), **Rangliste** (`#leaderboard-modal`), **Feedback** (`#feedback-modal`), **Als Admin/Mod bewerben** (`#admin-apply-modal`) und **Bewerten** (`#rate-game-modal`) nun sowohl das Dashboard (`.container`) als auch die untere Navigationsleiste (`.app-bottom-nav`) vollständig verborgen und Hintergrund-Scrolling deaktiviert.
  - Die Overlays dieser fünf Fenster sind komplett transparent ohne extra Blur – hinter den klaren Glas-Karten bleiben ausschließlich der saubere Theme-Hintergrund und die **unveränderten Schneeflocken / Funken** sichtbar.

### Misc
- Version **2.1.37** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.37`; SW **`wop-party-v116`**.

---


## [2.1.36] - 2026-12-20

### Design & Bug Fixes
- **Dashboard beim Login & Registrieren komplett ausgeblendet (`index.html`, `css/style.css`):**
  - Während `#auth-modal` geöffnet ist bzw. kein Konto angemeldet ist (`:not(.wop-authed)`), wird der Spiel-/Dashboard-Container (`.container`) jetzt vollständig verborgen (`visibility: hidden`, `opacity: 0`, `pointer-events: none`) und Hintergrund-Scrolling deaktiviert – auch bereits im frühen `<style>`-Block gegen kurzes Aufblitzen beim Laden.
  - Der Hintergrund des Login-Overlays (`#auth-modal.modal-overlay`) ist jetzt komplett transparent ohne zusätzlichen Blur, sodass ausschließlich der saubere Theme-Hintergrund und die **unveränderten Schneeflocken / Funken** hinter der klaren Glas-Karte sichtbar sind.

### Misc
- Version **2.1.36** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.36`; SW **`wop-party-v115`**.

---


## [2.1.35] - 2026-12-20

### Design & UI Improvements
- **Klareres Clear-Glass-Design mit deutlich sichtbarem Hintergrund (`css/style.css`, `changelog.html`):**
  - **Mehr Transparenz & Tiefe:** Hauptcontainer (`.container`), HUD-Leiste (`.hud-bar`), Karten (`.box-section`, `.shop-item`, `.player-card`, Listen), Auth-Ansichten, Chats (`#chat-messages`, DM-Bereich) und Modals (`.modal-overlay`, `.modal-content`) wurden auf leichteres, klares Milchglas mit feinen Lichtkanten und weicheren Schatten umgestellt. Dadurch schimmern alle Hintergründe (Standard, Weihnachten, Silvester, Pikachu, Galaxy, Ocean, Sunset u. a.) spürbar klarer durch, ohne dass Inhalte an Lesbarkeit verlieren.
  - **Brillante saisonale & Standard-Hintergründe:** Die Farbverläufe und Umgebungslichter von `theme-default`, `theme-christmas-default` und `theme-silvester-default` wurden leicht aufgehellt und harmonisiert; Modals in den saisonalen Themes nutzen jetzt transparente Overlays statt einer blickdichten Fläche.
  - **Schneeflocken & Funken unverändert erhalten:** Die Animationen und Layer für Schneeflocken und Silvester-Funken (`#wop-snow-layer`, `.wop-snowflake`, `.wop-sparkle`, `@keyframes wop-snow-fall`) bleiben ausdrücklich **100 % unverändert** – auch bei künftigen Design-Anpassungen.
  - **Feinschliff für Lesbarkeit & Haptik:** Dezente Textschatten für klaren Kontrast auf hellen Wallpapers, tabellarische Ziffern (`tabular-nums`) für Live-Statistiken und HUD-Werte, flüssige Hover-/Klick-Übergänge sowie abgestimmtes Clear-Glass-Design für `changelog.html`.

### Misc
- Version **2.1.35** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.35`; SW **`wop-party-v114`**.

---


## [2.1.34] - 2026-12-20

### Features & Improvements
- **Abstimmungsfenster beim Anmelden für offene Bewerbungen (`index.html`, `js/app.js`, `js/wop-socket-client.js`, `server.js`):** Sobald sich ein **Admin- oder Master-Konto** anmeldet oder die App öffnet und eine offene Admin-/Moderator-Bewerbung noch keine Stimme von diesem Konto hat, öffnet sich automatisch ein übersichtliches Abstimmungsfenster (`#application-vote-prompt-modal`) mit allen Antworten, Restlaufzeit, Stimmstand und den Buttons **Annehmen**, **Ablehnen** und **Später**. Bei einer brandneuen Bewerbung werden verbundene Admin-/Master-Konten zusätzlich live benachrichtigt. Überlappungen mit dem Einspruch-Abstimmungsfenster werden automatisch vermieden.
- **20 freie Live-Sticker-Plätze im Admin Panel (`index.html`, `css/style.css`, `js/app.js`, `js/stickers.js`, `database.js`, `server.js`):** Im neuen Admin-Tab **„🎨 Sticker“** (sichtbar und nutzbar ausschließlich für **Admin & Master**) können bis zu **20 eigene Sticker** direkt über die App hochgeladen, bearbeitet oder gelöscht werden – mit automatischer Optimierung auf Sticker-Größe (`max. 184×184 px`) und sofortiger Live-Übertragung an alle Spieler ohne Server-Neustart.

### Security & Robustness
- **Strikte Rollen- & Bildprüfung bei eigenen Stickern (`server.js`, `database.js`, `js/stickers.js`):** Upload, Änderung und Löschen sind serverseitig auf Admin/Master beschränkt; es werden ausschließlich echte PNG-, JPG- und WebP-Bilder mit Größenlimit akzeptiert (keine externen Links oder anderen Dateiformate). Im Bewerbungsfenster werden alle Angaben sicher als reiner Text dargestellt.

### Misc
- Version **2.1.34** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.34`; SW **`wop-party-v113`**.

---


## [2.1.33] - 2026-12-20

### Features & Improvements
- **7 neue Katzen-Sticker für alle Chats (`js/stickers.js`):** Das Sticker-Paket wurde von 10 auf **17 kostenlose Chat-Sticker** erweitert (**WHERE IS THE RESTROOM?!**, **URGENT!**, **EMERGENCY!**, **I GOTTA GO!**, **CAN'T HOLD IT!**, **HURRY! HURRY!**, **RIGHT NOW!**) – wieder als transparente, komprimierte WebP-Grafiken gebündelt in derselben Datei (`js/stickers.js`, ~231 KB) ohne lose Einzelbilder im Repository. Sofort nutzbar im Lobby-/Party-Chat, im Flüster-Chat und in Direktnachrichten (DM), inklusive mehrsprachiger Beschriftungen (DE/EN/NL) und Vorschau.
- **Scrollbares Sticker-Menü (`css/style.css`):** `.wop-sticker-grid` begrenzt die Höhe auf `max-height: min(46vh, 270px)` mit flüssigem vertikalem Scrollen (`overflow-y: auto`), damit alle 17 Sticker auch auf kompakten Bildschirmen und Smartphones sauber erreichbar bleiben.

### Misc
- Version **2.1.33** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.33`; SW **`wop-party-v112`**.

---


## [2.1.32] - 2026-12-20

### Features & Improvements
- **Live-Chat im Spiel leicht vergrößert (`css/style.css`):** `#chat-messages` minimal höher gemacht (`height: min(33vh, 260px)`, `min-height: 160px`, `max-height: 310px`), damit Nachrichten und Sticker während der Runde etwas angenehmer lesbar sind.

### Security & Bug Fixes
- **Datenbank & Backend-Dateien per Freigabeliste geschützt (`server.js`):** Vor `express.static(__dirname)` blockiert eine strikte Allowlist nun den direkten Download von Datenbank-, Server- und Konfigurationsdateien (`wop.sqlite*`, `server.js`, `database.js`, `package.json`, `lib/`, `scripts/`, `docs/ARCHITECTURE.md` u. a. → HTTP 404); alle echten Frontend-Dateien bleiben erreichbar.
- **DM-Absendername abgesichert (`server.js`, `js/app.js`):** `POST /api/dm/send` verwendet immer den gespeicherten Kontonamen des angemeldeten Absenders statt des Request-Bodys; `renderDmThread()` escaped Absendername, Zeitstempel und Nachrichtentext durchgängig mit `escapeHtml()`.
- **Coins, XP & Joker vor Manipulation geschützt (`server.js`):** `PUT /api/user/profile` begrenzt Zuwächse pro Speichervorgang realistisch gegen den aktuellen Datenbankstand (z. B. max. `+150` XP, `+50` Coins, `+10` Joker pro Request) mit engeren Obergrenzen – normales Spielen, Shop-Käufe und Ausgeben funktionieren unverändert.

### Misc
- Version **2.1.32** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.32`; SW **`wop-party-v111`**.

---


## [2.1.31] - 2026-12-20

### Features & Improvements
- **10 neue Chat-Sticker für alle Spieler & alle Chats (`js/stickers.js`, `index.html`, `css/style.css`, `js/app.js`, `server.js`):**
  - **Überall nutzbar:** Die neuen Sticker (**TRUTH**, **DARE**, **SPICY**, **CONFESS!**, **WILD CARD**, **PARTY TIME**, **SHOTS**, **SKIP**, **NO SKIP**, **GAME OVER**) sind ab sofort kostenlos für alle Spieler im **Lobby-/Party-Chat**, im **Flüster-Chat (Privat im Spiel)** sowie im normalen **Privat-Chat / Direktnachrichten (DM)** außerhalb einer Runde verfügbar.
  - **Direktes Senden & schöne Vorschau:** Über den neuen Sticker-Button neben dem Eingabefeld öffnet sich ein kompaktes Sticker-Menü; ein Tipp sendet den Sticker sofort (ohne bereits getippten Text im Eingabefeld zu löschen). Im DM-Posteingang, in Toasts und in Push-Benachrichtigungen erscheint eine lesbare Vorschau (`🎨 Sticker: …`).
  - **Ohne lose Bilddateien auf GitHub:** Alle 10 Sticker sind als transparente, komprimierte WebP-Grafiken gebündelt in einer einzigen Datei (`js/stickers.js`, ~152 KB) abgelegt – kein Bilder-Ordner-Ballast im Repository.
  - **Kompatibel mit allen Modi:** Sticker funktionieren im Party-, Kids-, Weihnachtsspecial-(18+)- und Offline-Modus und werden im Kindermodus nicht versehentlich übersetzt oder vorgelesen.

### Bug Fixes
- **CORS-/WebSocket-Freigabe verschärft (`server.js`):** Die pauschale Freigabe für beliebige `*.run.app`-Domains entfernt; erlaubt bleiben konfigurierte Domains, `omoflow.de`, `localhost` sowie echte Same-Origin-Anfragen.
- **Unbestätigte Konten ohne SMTP geschützt (`server.js`):** Bestehende, unbestätigte Konten können ohne Mailserver nicht mehr durch erneute Registrierung überschrieben oder direkt freigeschaltet werden.
- **`xmas_adult`-Spielzeit in Tagesstatistik (`server.js`):** `/api/user/record-playtime` zählt `xmas_adult` während der Saison jetzt korrekt in `daily_mode_stats`.
- **Feedback-Liste schneller (`js/app.js`):** Statt `container.innerHTML += ...` in einer Schleife werden die Karten gesammelt und in einem Schritt gerendert.
- **iOS-Safari Saison-Option (`js/app.js`):** Außerhalb der Saison werden die `xmas_adult`-Optionen vollständig aus dem `<select>` entfernt und während der Saison sauber wieder eingesetzt.

### Misc
- Version **2.1.31** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.31`; SW **`wop-party-v110`** (inkl. `./js/stickers.js` im Precache).

---


## [2.1.30] - 2026-12-20

### Features & Improvements
- **Neuer Spielmodus „Weihnachtsspecial (nur Erwachsene 18+)“ bis 28.12.2026 (`lib/lobby-policy.mjs`, `database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Saisonal begrenzt bis 28.12.2026 (Europe/Berlin):** Der Modus `xmas_adult` ist in der Online-Lobby, im Offline-Modus und im Wartesaal wählbar und wird ab dem 29.12.2026 automatisch ausgeblendet bzw. server- und clientseitig auf den normalen Partymodus zurückgesetzt (`isXmasAdultSeason`).
  - **Ohne Zufallsfragen (eigene Fragen & Pflichten):** Im Weihnachtsspecial (18+) ist der Button **„💡 Zufalls-Idee“** (`#ui-task-idea-btn`) ausgeblendet und `fillTaskIdea()` deaktiviert – die Runde denkt sich ihre eigenen Fragen und Pflichten aus.
  - **Erweitertes 18+-Weihnachts-Glücksrad (DE / EN / NL):** `xmasAdultWheelSectors` auf **20 spezielle Aufgaben** erweitert (kombiniert mit `xmasWheelSectors` insgesamt **38 Weihnachts-Radaufgaben**), inklusive neuer 5-Sekunden-Schauspiel- & Party-Challenges rund ums Thema „in die Hose pinkeln“ / Blasen-Check, Glühwein-Runden und Mistelzweig-Flirts.
  - **Design, Live-Statistiken & Server-Sync:** Eigenes rot-goldenes Modus-Badge (`.lobby-mode-badge--xmas-adult`), Modus-Sync in Lobbys sowie Erfassung in den täglichen Modus-Statistiken (`daily_mode_stats` / `todayModeStats`).

### Misc
- Version **2.1.30** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.30`; SW **`wop-party-v109`**.

---


## [2.1.29] - 2026-12-17

### Features & Improvements
- **Mehr Glücksrad-Aufgaben, Anti-Wiederholungs-System & neue Ideen (`js/app.js`):**
  - **Glücksrad stark erweitert (DE / EN / NL):** Der Partymodus (`wheelSectors`) wächst auf **72 Aufgaben** und der Kinder- & Familienmodus (`kidsWheelSectors`) auf **79 Aufgaben** – darunter neue lustige Pipi-/„In-die-Hose-pinkeln“-Challenges, Blasen-Checks, Zappeltänze sowie harmlose 5-Sekunden-Schauspiel-Aufgaben im Kindermodus.
  - **Anti-Wiederholungs-Logik fürs Glücksrad (`pickNextWheelSectorIndex`, `recordWheelSectorHistory`):** Kombiniert eine Lobby-Shuffle-Bag (`recentWheelSectors` / `lastWheelSectorIdx`) mit einem geräteweiten Cooldown im `localStorage`, sodass Glücksrad-Aufgaben nicht mehr kurz hintereinander doppelt erscheinen.
  - **Erweiterte Zufalls-Ideen (`kidsTruthIdeas` / `kidsDareIdeas` & Party-Ideen):** Zusätzliche spielerische „In-die-Hose-pinkeln“- und 5-Sekunden-Schauspiel-Ideen in allen drei Spielsprachen (im Kinder- & Familienmodus nun jeweils **82 Wahrheiten** und **82 Pflichten** pro Sprache; alle Kindermodus-Einträge passieren den Sicherheitsfilter beanstandungsfrei).

### Bug Fixes
- **Offline-Sitzung nach Reload repariert (`restoreOfflineSession`, `saveOfflineSession` in `js/app.js`):** Aufruf des nicht existierenden `applyLobbyState(data)` durch `applyGameStateFromFirebase(data)` ersetzt (behob einen `ReferenceError` beim Wiederherstellen von Offline- und Pass-&-Play-Runden); zudem werden Rad-Historie und Kids-Übersetzungs-Metadaten beim Offline-Reload sauber mitgespeichert.
- **Kindermodus-Inhaltsfilter vervollständigt (`js/content-filter.js`):** Fehlende Alkoholbegriffe (`bier`, `beer`, `wein`, `wine`, `vodka`, `wodka`, `schnaps`, `sekt`, `prosecco`, `champagner`, `whisky`, `whiskey`, `tequila`, `likör`, `rum`, `gin`) in `RAW_KIDS_BLOCKED_WHOLE_WORDS` ergänzt; alle 8 Filter- & Lobby-Policy-Tests (`tests/content-filter.test.mjs`) bestehen nun vollständig.
- **Sprachwechsel auf Feedback-Screen (`changeLanguage` in `js/app.js`):** Der `#next-turn-btn` behält beim Umschalten zwischen DE/EN/NL nun seinen Status („✅ Erledigt“ / „✅ Bestätigt“ / „👁️ [Zuschauer]“), statt bei laufender Abstimmung zurückgesetzt zu werden.
- **Shop-HUD-Aktualisierung (`buyItem` in `js/app.js`):** Nach dem Kauf oder Ausrüsten eines Shop-Items wird jetzt auch `updateHUD()` direkt aufgerufen, damit Münzstand und Avatar-Anzeige sofort aktuell bleiben.

### Misc
- Version **2.1.29** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.29`; SW **`wop-party-v108`**.

---


## [2.1.28] - 2026-12-16

### Features & Improvements
- **Anspruchsvolleres Button-Design, Aktivitäts- & Modus-Leiste sowie vollständige Live-Übersetzung (`database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Hochwertigere Login- & Registrieren-Buttons:** Beide Einstiegs-Buttons besitzen nun eine feine Glas-Optik mit separatem Icon-Badge, Titel, Untertitel („Konto, XP & Freunde“ / „Kostenlos starten“) und animiertem Pfeil – ausgewogen zwischen Amethyst-Violett und Teal-Cyan.
  - **Letzte Aktivität & Beliebtester Modus heute:** Unterhalb der Fortschrittsleiste zeigt das Live-Panel ab sofort zwei Echtzeit-Infos an: **🕒 Letzte Aktivität (vor X Min./Std.)** aus echten Nutzer- & Lobby-Zeitstempeln sowie **🔥 Beliebtester Modus heute (Partymodus / Kinder & Familie)** aus den heutigen Spielrunden und Lobbys (`daily_mode_stats`).
  - **Sofortige & vollständige Sprachumschaltung (DE / EN / NL):** Beim Wechsel der Sprache werden ab sofort sämtliche Buttons, Live-Statistik-Texte, relative Zeitangaben, Rechtstext-Links im Start-Modal, Status-Badges sowie alle Tooltips (`title`) unmittelbar und lückenlos mitübersetzt.

### Misc
- Version **2.1.28** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.28`; SW **`wop-party-v107`**.

---


## [2.1.27] - 2026-12-16

### Features & Improvements
- **Startbildschirm-Feinschliff, Party-Offline-Box & Discord-Support (`database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Mehr Party-Feeling im Offline-Bereich:** Das Namensfeld (`#auth-offline-name`) und der Button **„🎉 Offline auf diesem Gerät spielen“** (`#ui-btn-offline-play`) erstrahlen in einem lebendigen Party-Design mit leuchtendem Cyan-/Pink-Fokus und animiertem Farbverlauf.
  - **Ausgewogene Login- & Registrieren-Buttons:** Der **🔐 Einloggen**-Button wurde optisch etwas sanfter abgestimmt, während **✨ Registrieren** mit einem klaren Indigo-/Cyan-Akzent aufgewertet wurde, damit beide Aktionen harmonisch nebeneinander stehen.
  - **Animierte Wahrheit-/Pflicht-Fortschrittsleiste:** Ändern sich die Community-Anteile, fährt ein sanfter Licht-Impuls über die geteilte Fortschrittsleiste (`#auth-stat-split-bar`) und die Breitenübergänge gleiten flüssig.
  - **Wochentrend-Pfeile (`↑` / `↓` zur Vorwoche):** `database.js` berechnet 7-Tage-Vergleiche und speichert tägliche Community-Snapshots (`global_daily_history`); auf den Karten für Runden, erfüllte Aufgaben und Community-Spieler zeigen kompakte Trend-Pfeile direkt die Veränderung gegenüber der Vorwoche.
  - **Discord-Support direkt auf der Login-/Registrierungsseite:** Die Startseite enthält nun ebenfalls die **Discord Support**-Karte (`#discord-card-auth`) mit Live-Status-Synchronisation und direktem Profil-Link.

### Misc
- Version **2.1.27** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.27`; SW **`wop-party-v106`**.

---


## [2.1.26] - 2026-12-16

### Features & Improvements
- **Startbildschirm mit Button-gesteuertem Login/Registrieren & Live-Community-Statistik (`server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Button-gesteuertes Login-/Registrierungssystem:** Beim Öffnen der Anmeldeseite erscheinen zuerst übersichtliche Aktions-Buttons (**🔐 Einloggen**, **✨ Registrieren** sowie der **Offline Pass-&-Play-Modus**). Erst nach Klick auf einen Button öffnet sich das passende Formular (inkl. **← Zurück**-Button und direktem Modus-Wechsel-Tab zwischen Einloggen und Registrieren).
  - **Live-Aktivität & Gespielte Runden direkt auf der Startseite:** Direkt über den Buttons zeigt ein Echtzeit-Panel mit Live-Punkt (**Live-Community & Runden**) sofort an, wie viele **Spieler aktuell in Lobbys spielen**, wie viele **Online-Konten & Lobbys** aktiv sind, wie viele **Runden bisher insgesamt gespielt wurden** (inkl. laufender Spiele), wie viele **Wahrheit-/Pflicht-Aufgaben** erfüllt wurden, wie groß die **Community** inklusive **7-Tage-Aktiven** und **Gesamtspielzeit** ist sowie das Live-Verhältnis von **Wahrheit vs. Pflicht** (inkl. Direktlink zu `durchschnitt.html`).
  - **Sofortige WebSocket-Updates vor dem Login:** `server.js` erweitert `/api/global-averages` um das Live-Objekt `live` und pusht `live-stats:updated` sowie `global-averages:updated` unmittelbar bei Connect, Identify, Logout, Lobby-Erstellung/-Beitritt/-Austritt, Spielstart und Disconnect.

### Misc
- Version **2.1.26** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.26`; SW **`wop-party-v105`**.

---


## [2.1.25] - 2026-12-15

### Features & Improvements
- **Live-Sprach- & Text-Übersetzer (DE / EN / NL) im Kinder- & Familienmodus (`lib/kids-translate.mjs`, `server.js`, `index.html`, `css/style.css`, `js/app.js`, `regelwerk.html`):**
  - **Live-Textübersetzung (DE / EN / NL):** Im **Kinder- & Familienmodus** werden öffentliche und private Chat-Nachrichten, selbst geschriebene Wahrheit-/Pflicht-Aufgaben sowie Wahrheit-Antworten direkt serverseitig über `/api/kids-translate` in alle drei Spielsprachen (`de`, `en`, `nl`) übersetzt und jedem Mitspieler automatisch in seiner gewählten Sprache angezeigt (inkl. Sprach-Badge wie `🌐 NL → DE` und Umschalt-Button für den Originaltext).
  - **Live-Spracherkennung & Übersetzung (`🎤 Sprechen`):** Kinder können Fragen, Aufgaben, Antworten und Chat-Nachrichten über die Web-Speech-Erkennung des Browsers direkt einsprechen (mit wählbarer Mikrofon-Sprache `🎤 DE / EN / NL`, z. B. Niederländisch); das Gesprochene wird sofort in **Deutsch, Englisch und Niederländisch** für alle Mitspieler übersetzt.
  - **Vorlesen (`🔊 Vorlesen`):** Aufgaben, Ergebnisse, Chat-Nachrichten sowie Antworten lassen sich im Kinder- & Familienmodus wahlweise einzeln per `🔊`-Button oder automatisch (`🔊 Vorlesen: AN`) über die Browser-Sprachausgabe (`speechSynthesis`) vorlesen.
  - **Kindersicherheitsfilter bleibt unverändert:** Alle Eingaben und Übersetzungen prüfen weiterhin die bestehenden Filterregeln; `js/content-filter.js` und `lib/content-filter.mjs` bleiben vollständig unverändert. Der **Partymodus (18+)** bleibt unverändert ohne Übersetzungs-Leiste.

### Misc
- Version **2.1.25** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.25`; SW **`wop-party-v104`**.

---


## [2.1.24] - 2026-12-15

### Bug Fixes & Improvements
- **Community-Durchschnitte (`durchschnitt.html`, `server.js`, `database.js`) auf sofortige Echtzeit-Aktualisierung umgestellt:**
  - Der bisherige 60-Sekunden-Server-Cache (`GLOBAL_AVERAGES_TTL_MS`), das minütliche Hintergrund-Intervall sowie der 60-Sekunden-Client-Timer bzw. die 60-Sekunden-Drosselung in `durchschnitt.html` wurden vollständig entfernt.
  - `/api/global-averages` liefert ab sofort bei jedem Abruf frische Werte direkt aus SQLite (inkl. `Cache-Control: no-store`) und normalisiert SQLite-Zeitstempel (`lastActive`) sauber für die 7-Tage- und 30-Tage-Aktivzählung.
  - Nach jeder relevanten Konto- oder Statistikänderung (Profil-Save, Spielzeit-Erfassung, Registrierung/Verifizierung, Login, Advents-/Heiligabend-Reward, Master-XP-Vergabe, Ban/Unban/Löschung) berechnet der Server die Durchschnitte sofort neu und pusht sie per Socket.IO-Event `global-averages:updated` unmittelbar an alle geöffneten `durchschnitt.html`-Clients.
  - Die Status-Metadaten in `durchschnitt.html` zeigen in DE/EN/NL statt „Nächstes Update“ ab sofort **„⚡ Sofort (Echtzeit)“** an.
- **Persönliche Profil-Durchschnitte (`js/app.js`, `js/wop-socket-client.js`, `regelwerk.html`) repariert & live gemacht:**
  - `fillProfileStats()` rechnet nun laufende, noch nicht beendete Spielsessions (Runden-Timer & Aktivität in der aktuellen Lobby) sofort mit ein und nutzt `getLastActiveMillis(userCreatedAt)`, sodass auch SQLite-Zeitstempel in Safari/iOS korrekt geparst werden und offline erstellte Profile ein sauber persistiertes Startdatum erhalten.
  - `addRewards()` aktualisiert nun sofort `updateProfileModal()`; solange das Profil-Fenster während einer laufenden Runde geöffnet ist, ticken `Ø Spielzeit` und `Ø Spielzeit / Tag` sekündlich live mit.
  - Beim Öffnen des Profils sowie über das neue Socket-Event `user:profile_updated` synchronisiert der Client serverseitige Profilwerte und Durchschnitte ohne Verzögerung nach.

### Misc
- Version **2.1.24** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.24`; SW **`wop-party-v103`**.

---


## [2.1.23] - 2026-12-15

### Features & Improvements
- **Verständlichere Fragen & Aufgaben im Kinder- & Familienmodus (`js/app.js`, `regelwerk.html`):**
  - Bestehende Fragen (`kidsTruthIdeas`), Pflichten (`kidsDareIdeas`) und Glücksrad-Aufgaben (`kidsWheelSectors`) im **Kinder- & Familienmodus** wurden in **Deutsch, Englisch und Niederländisch** sprachlich präzisiert und mit anschaulichen Beispielen bzw. kurzen Erklärungen versehen, sodass alle Aufgaben sofort verständlich bleiben und gleichzeitig ihren gewohnten Charakter behalten.
- **Ausbau von „Wahrheit“ & „Pflicht“ im Kinder- & Familienmodus auf je 80 Ideen (`js/app.js`, `regelwerk.html`):**
  - **`💡 Zufalls-Idee` (70 → 80 Wahrheiten & 80 Pflichten pro Sprache in DE/EN/NL):**
  - **10 neue Wahrheit-Fragen:** Ehrliche Pipi-Prozent-Skala (0–100 %), wie stark die Blase gerade drückt, ob beim Lachen/Toben/Warten schon einmal fast oder wirklich ein kleines Tröpfchen in die Hose gegangen ist und woran man merkt, dass man bald aufs Klo muss.
  - **10 neue Pflicht-Aufgaben:** Lustige, harmlose Schauspiel- & Comedy-Challenges rund ums „in die Hose pinkeln“ / „Gerade noch gehalten!“ (z. B. *5 Sek. „In die Hose gepinkelt!“-Fehlalarm*, *Pfützen-Schreck-Sketch*, *Kitzel-Zeitlupe*, *10-Sek.-Lach-und-Halt-Test*, *Zehenspitzen-Balance*, *Status-Regler-Ehrlichkeitscheck*).
  - Der **Kinder- & Familienmodus-Filter (`js/content-filter.js`, `lib/content-filter.mjs`)** bleibt vollständig unverändert; alle neuen und angepassten Aufgaben passieren die Filterregeln unverändert.
- **Glücksrad in beiden Spielmodi erweitert (`js/app.js`, `regelwerk.html`):**
  - **Partymodus-Glücksrad (`wheelSectors`):** Von 42 auf **50 Aufgaben** in DE/EN/NL erweitert – u. a. *Ehrliche Pipi-Skala (0–100 %)*, *„Fast in die Hose!“-Lach-Freeze*, *Doppel-Schluck & Status-Check*, *15 Sek. Atem- & Baucheinzieh-Test*, *Party-Beichte in 1 Satz*, *Reaktions-Check*, *10 Sek. Klotür-Panik-Sprint* und *Wasser-Rettungsglas*.
  - **Kinder- & Familienmodus-Glücksrad (`kidsWheelSectors`):** Von 52 auf **60 Aufgaben** in DE/EN/NL erweitert – u. a. *Ehrliche Pipi-Zahl (0–100 %)*, *„Fast in die Hose!“-Standbild 5 Sek.*, *Kicher-Halt-Challenge 10 Sek.*, *3-Schluck-Test*, *Pinguin-Wackel-Runde 10 Sek.*, *Lieblings-Getränk im Chat*, *Superhelden-Toiletten-Sprint* und *Applaus & Status-Check*.

### Misc
- Version **2.1.23** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.23`; SW **`wop-party-v102`**.

---


## [2.1.22] - 2026-12-14

### Features & Improvements
- **Ein-Klick-Bestätigung für alle Spieler auf demselben Gerät (`js/app.js`, `regelwerk.html`):**
  - Auf einem Gerät (Offline-Einzelgerät-Modus sowie Online-Pass-&-Play mit mehreren lokalen Sitzen wie z. B. Alina & Emma) reicht ab sofort **ein einziger Klick auf „Ich bestätige“**, um sowohl am Zug-Ende (`voteNextTurn()`) als auch nach dem Glücksrad (`voteNextRound()`) alle noch unbestätigten aktiven Spieler auf diesem Gerät direkt gemeinsam zu bestätigen – kein separates Durchklicken pro lokalem Mitspieler mehr nötig.
  - Host-Logik koordiniert dabei die letzte lokale Stimme über `{ deferExecute }`, sodass `EXECUTE_NEXT_TURN` bzw. `NEXT_ROUND` erst nach Verbuchen aller lokalen Stimmen ausgelöst wird.
- **Große Emoji-Buttons für „Wahrheit“ (`🗣️`) & „Pflicht“ (`🕺🏻`) in allen Spielmodi (`index.html`, `css/style.css`, `js/app.js`, `regelwerk.html`):**
  - Sowohl im **Partymodus (18+)** als auch im **Kinder- & Familienmodus** ersetzt ein klar erkennbares Zwei-Button-Raster mit **`🗣️ Wahrheit`** (grüner Button für optimalen Kontrast zum blauen Emoji) und **`🕺🏻 Pflicht`** (in DE/EN/NL lokalisiert) das kleine Dropdown.
- **Live-Chat direkt über dem Spieler-Status (`index.html`, `css/style.css`):**
  - Der **Live-Chat** (`#chat-box-container`) steht nun direkt **über dem Status-Bereich** (`#player-status-panel`, `order: -1` entfernt) und nutzt eine kompaktere Nachrichten-Höhe (`min(28vh, 210px)`), sodass Spieler Nachrichten sofort lesen und beantworten können, ohne erst nach oben oder unten scrollen zu müssen.
- **Offline-Modus direkt als Option in der Modus-Auswahl (`index.html`, `css/style.css`, `js/app.js`):**
  - Im Spielmodus-Dropdown (`#lobby-mode-select`) steht **„📱 Offline-Modus (1 Gerät / Pass & Play)“** jetzt direkt neben **Partymodus (18+)** und **Kinder- & Familienmodus** zur Auswahl; bei gewähltem Offline-Modus erscheint darunter die Altersgruppen-Auswahl (Party/Kinder) samt direktem Offline-Start-Button, während Online-Host-/Beitritts-Buttons ausgeblendet werden.

### Misc
- Version **2.1.22** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.22`; SW **`wop-party-v101`**.

---


## [2.1.21] - 2026-12-14

### Features & Improvements
- **Vollständiger Offline-Einzelgerät-Modus (Pass & Play auf 1 Gerät ohne Internet & ohne Konto) (`index.html`, `css/style.css`, `js/app.js`, `sw.js`, `regelwerk.html`):**
  - **Direkt auf dem Login-Bildschirm & im Lobby-Setup verfügbar:** Spieler können ab sofort über **„📱 Offline auf diesem Gerät spielen“** komplett ohne Internetverbindung oder Account als Offline-Gast starten oder aus dem Setup heraus mit **„📱 Offline spielen (1 Gerät / Pass & Play)“** eine lokale Einzelgerät-Runde eröffnen – zusätzlich zu allen bestehenden Online-Multiplayer-Funktionen.
  - **Alle lokalen Features inklusive:** Pass-&-Play-Spielerverwaltung auf 1 Gerät, Wahrheit oder Pflicht, Kinder- & Familienmodus samt **`💡 Zufalls-Idee`** und Inhaltsfilter, Glücksrad nach jeder Runde, individueller Live-Status für alle lokalen Sitze, lokaler Live-Chat (sofort als gesendet markiert), Runden-Timer, In-Game-Shop, Emotes, Accessoires, Themes, Skip-/Force-Skip-Joker und Profil-Statistiken werden vollständig lokal persistiert (`wop_offline_profile_v1`, `wop_offline_session_v1`, `wop_offline_guest_v1`) und überleben Seiten-Reloads.
  - **Nahtloses Ausscheiden & Weiterspielen:** Scheidet ein lokaler Spieler über den Leak-Button aus, läuft die lokale Offline-Runde direkt auf demselben Gerät weiter, solange noch mindestens 1 aktiver Mitspieler übrig ist; erst wenn niemand mehr aktiv ist, erscheint die Runden-Statistik.
  - **Offline-PWA-Cache erweitert (`sw.js`):** Service Worker `wop-party-v100` cached zusätzlich alle Unterseiten (`changelog.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `durchschnitt.html`) und Markdown-Changelogs robust über `Promise.allSettled`.
- **Kinder- & Familienmodus am Glücksrad und bei `💡 Zufalls-Idee` erneut ausgebaut (`js/app.js`, `regelwerk.html`):**
  - **Glücksrad im Kindermodus (`kidsWheelSectors`):** Von 42 auf **52 Aufgaben** pro Sprache (**Deutsch, Englisch, Niederländisch**) erweitert – mit 10 neuen alkoholfreien **`[TRINKEN]`**- und spielerischen **2-Sekunden-„Pipi in die Hose“-/Halt-Aufgaben** (z. B. *2-Sekunden-Pipi-Halt-Freeze*, *Wasser-Turbo-Schluck*, *Fast-Pipi-Wackler*, *Saft-Mini-Prost*, *Blitz-Klo-Check*, *Kakao-Schnurrbart-Schluck*).
  - **`💡 Zufalls-Idee` im Kindermodus:** `kidsTruthIdeas` und `kidsDareIdeas` wachsen von je 60 auf je **70 Wahrheiten und 70 Pflichten** pro Sprache (DE, EN, NL) mit 10 neuen Trink- & 2-Sekunden-Pipi-Ideen je Kategorie – komplett unter-18-/familienfreundlich und zu 100 % vom Kinder-Filter geprüft.

### Bug Fixes
- **Inhaltsfilter-Lücken & Test-Fehler behoben (`js/content-filter.js`, `tests/content-filter.test.mjs`):**
  - Fehlende Alkohol-Wortstämme (`alkohol`, `alcohol`, `glühwein`, `gluhwein`) sowie Einzelwörter (`bier`, `beer`, `vodka`, u. a.) im Kinder- & Familienfilter ergänzt; alle **8/8 Content-Filter-Tests** bestehen wieder.
- **Offline-Netzwerk-Guards, Syntax-Bereinigung & Niederländisch-Vervollständigung (`js/app.js`):**
  - Überflüssiges doppeltes Semikolon in `mergeCloudWithBackup()` entfernt und fehlende niederländische (`nl`) Übersetzungen in HUD, Profil-XP-Leiste, Runden-Statistik, Pass-&-Play-Statusleiste und Ausscheidungs-Dialogen ergänzt.
  - Cloud-, Präsenz-, Discord-Status-, Ranglisten-, Freundes-, DM-, Feedback- und IP-Tracking-Aufrufe fangen Offline-Zustände und den Offline-Gast-Modus sauber lokal ab.

### Misc
- Version **2.1.21** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.21`; SW **`wop-party-v100`**.

---


## [2.1.20] - 2026-12-14

### Features & Improvements
- **Glücksrad nach jeder Runde um Pipi-/Toiletten- & Trink-Aufgaben erweitert (`js/app.js`, `regelwerk.html`):**
  - Das reguläre Partymodus-Glücksrad (`wheelSectors`) sowie das Kinder- & Familienmodus-Glücksrad (`kidsWheelSectors`) wurden in **Deutsch, Englisch und Niederländisch** von 36 auf jeweils **42 Aufgaben** ausgebaut.
  - **Neu im Partymodus:** 3 zusätzliche Pipi-/Toiletten-Aktionen (*Pipi-Check & Ehrlichkeits-Schluck*, *Toiletten-Tür-Challenge*, *Pipi-Pinguin-Gang*) sowie 3 neue **`[TRINKEN]`**-Aktionen (*Wasserfall-Countdown*, *Durst- & Glas-Check*, *Prost mit Augenkontakt*).
  - **Neu im Kinder- & Familienmodus:** 3 spielerische, komplett jugendfreie Pipi-Aufgaben (*Pipi-Pinguin-Tanz*, *Toiletten-Klopf-Spaß*, *Pipi-Anzeige & Plätscher-Test*) sowie 3 alkoholfreie **`[TRINKEN]`**-Aufgaben mit Wasser, Saft, Tee oder Kakao (*Wasser- & Saft-Wasserfall*, *Linke-Hand-Schluck*, *Erfrischungs-Prost*).
- **`💡 Zufalls-Idee` im Kinder- & Familienmodus um alkoholfreie Trink-Fragen & -Aufgaben erweitert (`js/app.js`, `regelwerk.html`):**
  - `kidsTruthIdeas` und `kidsDareIdeas` wachsen von je 52 auf je **60 Wahrheiten und 60 Pflichten** pro Sprache (DE, EN, NL).
  - Je **8 neue Trink-Fragen** (z. B. Lieblingssaft-Mix, tägliche Trinkmenge, Hirnfrost, Kakao-Schnurrbart) und **8 neue Trink-Aufgaben** (z. B. Trinken mit der schwächeren Hand, Flamingo-Balance-Schluck, Königliche Teeparty, TV-Werbespot fürs Getränk, Durst-Status im Chat teilen) – streng jugendfrei, alkoholfrei und zu 100 % vom Kinder-Filter zugelassen.
- **Erweiterte „Als Admin / Moderator bewerben“-Bewerbung (`index.html`, `js/app.js`):**
  - Das Bewerbungsformular und die Admin-Abstimmungsansicht wurden in **Deutsch, Englisch und Niederländisch** auf **8 ausführliche Fragen** erweitert.
  - Bewerber teilen nun neben Motivation, Spielaktivität, Moderationserfahrung und Konfliktlösung zusätzlich ihre **Programmier- & Technikkenntnisse** (z. B. JS, HTML/CSS, Node.js, SQL, Python, Git, Testing), **bisherige Projekte bzw. technische/inhaltliche Unterstützungsmöglichkeiten**, **persönliche Stärken, gesprochene Sprachen & Über-mich-Vorstellung** sowie **Verfügbarkeit samt optionalem Discord-Namen** mit.
  - Im Admin-Panel unter **📋 Bewerbungen** werden alle neuen Antworten sauber lokalisiert angezeigt (rückwärtskompatibel zu bestehenden Bewerbungen).

### Bug Fixes
- **Saubere UI-Rücksetzung bei blockierter Custom-Aufgabe (`js/app.js`):**
  - In `sendCustomTask()` wird `#active-task-area` beim `res.blocked`-Fallback nun zusätzlich explizit ausgeblendet, sodass im Pass-&-Play-Modus bei blockierten Eingaben keine halbverdeckte Aufgabenansicht sichtbar bleibt.

### Misc
- Version **2.1.20** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.20`; SW **`wop-party-v99`**.

---


## [2.1.19] - 2026-12-14

### Features & Improvements
- **Kinder- & Familienmodus bei `💡 Zufalls-Idee` um lustige, familienfreundliche Pipi-/Pinkeln-Fragen & -Aufgaben erweitert (`js/app.js`, `regelwerk.html`):**
  - Die Kinder-Pools (`kidsTruthIdeas` und `kidsDareIdeas`) wurden von je 40 auf je **52 Wahrheiten und 52 Pflichten** in **Deutsch, Englisch und Niederländisch** ausgebaut.
  - Die 12 neuen Wahrheits-Fragen und 12 neuen Pflicht-Aufgaben pro Sprache drehen sich spielerisch und ausdrücklich **unter-18- / familienfreundlich** (ohne 18+-, Alkohol- oder unangemessene Inhalte) ums **Pinkeln, Pipi-Anhalten und Toiletten-Abenteuer** – z. B. Pipi-Alarm bei spannenden Filmen oder Autofahrten, ehrlicher Pipi-Meter-Check, schneller Flur-Sprint zur nächsten Toilette, „Besetzt!“-Pantomime, Pinguin-Watscheln und Wasserhahn-Geräuschtest.
  - Passend für **Online-Mehrgeräte-Runden** und **lokales Pass & Play**; im `regelwerk.html` wurden die Zähler in DE, EN und NL auf **52 / 52** aktualisiert (`datenschutz.html` unverändert).

### Bug Fixes
- **Gameplay-Softlock & falsche Belohnung bei blockierten Eingaben behoben (`js/app.js`):**
  - Wenn der Server-Inhaltsfilter in `sendCustomTask()` eine Aufgabe (`SHOW_TASK`) ablehnt (`blocked: true`), wird die Zugansicht nicht mehr gesperrt: `currentTaskText` wird geleert, die Ersteller-Eingabe erneut geöffnet (`setupCreatorUI`) und der vorherige Entwurf im Eingabefeld wiederhergestellt.
  - Wenn `submitAnswer()` (`SHOW_RESULT`) serverseitig blockiert wird, werden keine Phantom-Coins/XP mehr vergeben (`finishTaskAndReward` erst nach Bestätigung bzw. Fallback-Timeout), die Ergebnisansicht zurückgesetzt und `#active-task-area` samt vorheriger Antwort wieder geöffnet.
- **Veraltete Runden-/Zugdaten & Eingabe-Entwürfe bereinigt (`js/app.js`):**
  - `START_GAME`, `START_WHEEL`, `executeProceedToNextTurn()`, `nextRound()` und `kickEliminatedPlayerToSetup()` setzen `currentSharedResultKey`, `lastWheelResult`, `currentTaskCreator` sowie `value` und `dataset` (`activeTarget` / `activeChoice`) von `#custom-task-input` zuverlässig zurück, damit bei 2-Spieler-Runden oder Rundenwechseln keine alten Entwürfe wieder auftauchen.
- **Live-Synchronisierung der „Weiter“-Bestätigungen (`js/app.js`):**
  - `applyGameStateFromFirebase()` synchronisiert nun auch `nextTurnVotedPlayers` inklusive lokaler Pass-&-Play-Stimmen live auf `#next-votes-count`, `#next-votes-total` und `#next-turn-btn`.
- **Race-Conditions bei Joker-Bestätigungen & Host-Zugwechsel verhindert (`js/app.js`):**
  - `useSkipJoker()` und `useForceSkipJoker()` prüfen Spielphase, aktiven Spieler, fehlendes Ergebnis und Joker-Bestand nach `await customConfirm(...)` erneut; der Host ignoriert verspätete/doppelte `SUBMIT_CHOICE`- und `FORCE_SKIP`-Events für bereits abgeschlossene oder fremde Züge.
- **Zug-Zeiger bei austretenden Zuschauern korrigiert (`js/app.js`):**
  - `handlePlayerLeaving()` passt `currentPlayerIndex` sauber an, falls ein Zuschauer-Eintrag noch vor dem aktuellen Spieler im `players`-Array stand.

### Misc
- Version **2.1.19** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.19`; SW **`wop-party-v98`**.

---


## [2.1.18] - 2026-12-13

### Features & Improvements
- **Admin/Master-Steuerung für beide Inhaltsfilter im Admin-Panel unter „Tools“ (`index.html`, `js/app.js`, `js/wop-socket-client.js`, `server.js`, `database.js`, `lib/lobby-policy.mjs`, `js/content-filter.js`, `regelwerk.html`):**
  - Im **Admin-Panel → 🛠️ Tools** können Accounts mit Rolle **Admin** oder **Master** jetzt sowohl den **🛡️ Beleidigungsfilter** als auch den **🧸 Kinder- & Familienfilter** (Alkohol, Drogen & 18+) einzeln ein- und ausschalten.
  - Der Tab **🛠️ Tools** wird ausschließlich für **Admin** und **Master** angezeigt; serverseitig prüfen `/api/admin/content-filters` (`requireAdmin`) sowie die Socket-Events (`CHAT_FILTER_SET`, `KIDS_FILTER_SET`, `CONTENT_FILTERS_SET`) die Rolle direkt gegen die Datenbank.
  - Änderungen werden dauerhaft in SQLite (`server_settings` → `content_filter_settings`) gespeichert, automatisch auf alle aktiven Lobbys angewendet und per Socket.IO (`filters:updated`) sowie beim Login (`/api/auth/me`, `/api/content-filters`) live in **Deutsch, Englisch und Niederländisch** synchronisiert.
  - Beide Filter-Schalter greifen durchgängig für Chat-Nachrichten, Privatnachrichten/DMs, eigene Fragen/Pflichten und Antworten.
- **Präziser, manipulationssicherer Kinder- & Familien- und Beleidigungsfilter (`js/content-filter.js`, `lib/content-filter.mjs`, `lib/lobby-policy.mjs`, `server.js`, `tests/content-filter.test.mjs`):**
  - **Wortgrenzen & Token-Stämme statt Substring-Suche:** Die Kinder-Stammliste prüft nun auf Token-Ebene mit `word.startsWith(stem)`, und Schimpfwörter werden per Ganzwort-Abgleich geprüft – dadurch gehören Fehlalarme bei harmlosen Wörtern wie *Marsch*, *Barsch*, *thorny*, *Scunthorpe*, *Sextant*, *weinen*, *Cockpit*, *Brustschwimmen* oder *Condominium* der Vergangenheit an.
  - **Einmalig normalisierte Blocklisten ohne Redundanz:** Alle Blocklisten werden beim Modulstart genau einmal normalisiert (`ä → ae`, `ö → oe`, `ü → ue`, `ß → ss`, Diakritika) und bereinigt, sodass doppelte Wort/Stamm-Einträge vermieden werden.
  - **Erweiterte Obfuskations- & Homoglyph-Normalisierung:** Erkennt verdeckte Schreibweisen über Trennzeichen (`s.e.x`, `a-l-k-o-h-o-l`, `s e x`), Zero-Width-/Steuerzeichen, kyrillische/griechische/Fullwidth-/Circled-Homoglyphen, wiederholte Buchstaben (`fuuuuck`, `seeeex`) sowie erweitertes Leetspeak (`@`, `$`, `€`, `£`, `!`, `|`, `+`, Ziffern).
  - **Serverseitige Lobby-Policy & Unit-Tests:** `evaluateLobbyDataPolicy()` und `sanitizeLobbyStateForPolicy()` setzen Kinder-Modus-Regeln, Status-Bereinigung (`horny: 0`, `alcohol: 0`) und Filter-Schalter direkt auf dem Server durch, sodass Manipulationen an `localStorage` oder `lobby:state_sync` wirkungslos bleiben; abgesichert durch automatisierte Tests (`npm test`).
  - **Regelwerk aktualisiert (`regelwerk.html`):** Abschnitt 9 in DE, EN und NL beschreibt nun beide standardmäßig aktiven Filter inklusive Admin/Master-Steuerung unter **Admin-Panel → Tools** (`datenschutz.html` blieb unverändert).

### Misc
- Version **2.1.18** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.18`; SW **`wop-party-v97`**.

---


## [2.1.17] - 2026-12-13

### Features & Improvements
- **Kinder- & Familienmodus deutlich spannender & für Mehrgeräte-Runden aus der Ferne optimiert (`js/app.js`, `regelwerk.html`):**
  - **Mehr Zufalls-Ideen (`💡 Zufalls-Idee`) exklusiv im Kinder- & Familienmodus:** Die Kinder-Pools (`kidsTruthIdeas` und `kidsDareIdeas`) wurden von je 15 auf je **40 abwechslungsreiche Wahrheiten & Pflichten** in **Deutsch, Englisch und Niederländisch** ausgebaut – ideal für **Online-Lobbys über mehrere Geräte aus der Ferne** (z. B. Gegenstand-Sprints im eigenen Zimmer, Zaubersprüche, Astronautenschritte, Wetterbericht- und Sportkommentator-Challenges) bei vollem Erhalt des **lokalen Pass-&-Play-Modus** auf einem Gerät.
  - **Wiederholungsschutz bei Zufalls-Ideen:** `fillTaskIdea()` merkt sich zuletzt gezogene Kinder-Ideen (`_recentKidsIdeaPicks`), sodass beim mehrfachen Klicken auf **💡 Zufalls-Idee** keine direkten Wiederholungen auftreten, bis der Pool durchrotiert ist.
  - **Erweitertes Kinder-Glücksrad (36 Basis- + je 12 Saison-Aufgaben):** `kidsWheelSectors` wurde von 24 auf **36 Sektoren** erweitert (u. a. *Raketenstart-Sprung*, *Piraten-Kapitän 2 Runden*, *Luftgitarren-Solo 15 Sek.*, *Gegenstand-Sprint 20 Sek.*, *3-Sekunden-Gefühl*, *Unsichtbarer Luftballon 15 Sek.*, *Spiegel-Challenge 15 Sek.*, *Unsichtbare-Box-Pantomime*, *Dino-Stampfen 15 Sek.*, *Superhelden-Standbild*, *Turbo-Lob-Runde* und *Zungenbrecher-Duell*); `kidsXmasWheelSectors` und `kidsSilvesterWheelSectors` wuchsen von je 8 auf je **12 alkoholfreie Saison-Aufgaben** in DE, EN und NL, mit klarer Ausrichtung auf Online-Mehrgeräte-Spiel und lokales Pass & Play.
  - **Klare Aufgaben-Zuweisung (`setupCreatorUI()`):** Im Aufgaben-Header wird zusätzlich der Ersteller (`· von <Name>`) angezeigt, und `modeHintKids` / `kidsSubtitle` beschreiben nun explizit das Zusammenspiel aus Online-Geräten aus der Ferne und lokalem Pass & Play.
  - **Party-Zufalls-Ideen komplett entfernt:** `partyTruthIdeas` und `partyDareIdeas` wurden aus allen Sprachen in `js/app.js` restlos entfernt – Zufalls-Ideen existieren ausschließlich im Kinder- & Familienmodus.
  - **Regelwerk aktualisiert (`regelwerk.html`):** Zahlen und Beschreibungen für das erweiterte Kinder-Glücksrad (36 / 12 / 12) und die 40/40 Zufalls-Ideen in DE, EN und NL angepasst (`datenschutz.html` blieb unverändert).

### Bug Fixes
- **Vollständige Text-Sichtbarkeit bei längeren Fragen, Pflichten & Antworten (`index.html`, `css/style.css`, `js/app.js`):**
  - Das Eingabefeld für Fragen und Pflichten (`#custom-task-input`) wurde von einem einzeiligen `<input>` auf ein mehrzeiliges `<textarea>` mit automatischem Zeilenumbruch (`white-space: pre-wrap; overflow-wrap: anywhere`) und dynamischer Höhenanpassung (`autoResizeTaskField()`) umgestellt.
  - Auch das Antwortfeld (`#player-answer-input`) wächst nun beim Tippen sowie beim Einfügen von Zufalls-Ideen automatisch mit, sodass längere Texte komplett sichtbar bleiben und nichts abgeschnitten wird oder seitlich verschwindet.

### Misc
- Version **2.1.17** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.17`; SW **`wop-party-v96`**.

---


## [2.1.16] - 2026-12-13

### Features & Improvements
- **Button „💡 Zufalls-Idee“ nur noch im Kinder- & Familienmodus (`index.html`, `js/app.js`, `regelwerk.html`):**
  - Im **Erwachsenen- / Partymodus (18+)** wird der Button **💡 Zufalls-Idee** (`#ui-task-idea-btn`) ausgeblendet und in `fillTaskIdea()` deaktiviert, sodass das Aufgaben-Erstellen wieder exakt im gewohnten klassischen Layout mit Textfeld und breitem Senden-Button erscheint.
  - Ausschließlich im **Kinder- & Familienmodus (`isKidsMode()`)** bleibt der Button **💡 Zufalls-Idee** sichtbar und liefert passende Kinder-Ideen.
  - Das **Regelwerk (`regelwerk.html`)** wurde in DE, EN und NL entsprechend präzisiert (`datenschutz.html` blieb unverändert).

### Misc
- Version **2.1.16** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.16`; SW **`wop-party-v95`**.

---


## [2.1.15] - 2026-12-13

### Features & Improvements
- **Kinder- & Familienmodus (FSK 0 / ab 6 Jahren) neben dem Partymodus (18+) (`index.html`, `css/style.css`, `js/app.js`):**
  - Hosts können jetzt direkt beim Lobby-Erstellen oder im Warteraum zwischen **🎉 Partymodus (Erwachsene 18+)** und **🧸 Kinder- & Familienmodus (FSK 0 / ab 6 Jahren · ohne Alkohol & 18+)** wechseln; der gewählte Modus wird per Socket.IO/Server/Storage live an alle Mitspieler sowie beim Reload synchronisiert und im Header sowie auf der Rad-Karte per Badge angezeigt.
  - **Eigenes Kinderrad & alkoholfreie Saison-Varianten (DE/EN/NL):** Im Kinder- & Familienmodus verwendet das Glücksrad **24 kindgerechte Spaß- und Kreativaufgaben** (`kidsWheelSectors`) sowie jeweils **8 alkoholfreie Weihnachts- und Silvester-Kinderaufgaben** (`kidsXmasWheelSectors`, `kidsSilvesterWheelSectors`) in Deutsch, Englisch und Niederländisch.
  - **Kindgerechter Status & Zufalls-Ideen (`💡 Zufalls-Idee`):** Die Statusregler und Anzeigen für *Horny* und *Alkohol* werden im Kindermodus komplett ausgeblendet; beim Aufgaben-Erstellen liefert der neue Button **💡 Zufalls-Idee** direkt passende altersgerechte Wahrheiten/Pflichten aus getrennten Kinder- und Party-Pools.
  - **Erweiterter Schutzfilter für Aufgaben & Lobby-Chat:** Im Kinder- & Familienmodus blockiert ein zweistufiger Wort- & Stammfilter zusätzlich zu Schimpfwörtern konsequent Alkohol-, Drogen- und 18+-Begriffe in eigenen Aufgaben sowie im Lobby-Chat.
- **Regelwerk vollständig aktualisiert (`regelwerk.html`):**
  - Das Regelwerk wurde in **Deutsch, Englisch und Niederländisch** auf den aktuellen Stand gebracht (Kinder- & Familienmodus vs. Partymodus 18+, inklusives Kleidungswechsel-Rad, Zufalls-Ideen, angepasste Statusanzeigen, verschärfter Kinder-Schutzfilter, Feedback-Verwaltung sowie Community-Durchschnittswerte). Die Datenschutzerklärung (`datenschutz.html`) blieb unverändert.
- **Community-Gesamtwerte zeigen jetzt auch den Wahrheit- vs. Pflicht-Anteil in % (`database.js`, `durchschnitt.html`):**
  - `getOrComputeDailyGlobalAverages()` berechnet `truthSharePct` und `dareSharePct` im `totals`-Objekt; `durchschnitt.html` zeigt die prozentuale Verteilung inklusive Split-Balken in DE/EN/NL direkt im Bereich **Community-Gesamtwerte** an.

### Bug Fixes
- **Admin-Feedback: Erledigte Vorschläge werden sauber nach „✅ Erledigt“ verschoben (`js/app.js`):**
  - In `renderAdminFeedbackList()` werden Einträge im Tab **Vorschläge** (`improvement`) jetzt nach `status !== "resolved"` gefiltert. Sobald ein Vorschlag auf **✅ Erledigt** gesetzt wird, verschwindet er sofort aus **Vorschläge** und erscheint ausschließlich unter **✅ Erledigt** (inkl. sicherer lokaler Cache-Aktualisierung in `setAdminFeedbackStatus()`).

### Misc
- Version **2.1.15** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.15`; SW **`wop-party-v94`**.

---


## [2.1.14] - 2026-12-13

### Features & Improvements
- **Inklusive Kleidungswechsel-Radaufgaben für Männer, Frauen, Divers/Alle & Kinder (`js/app.js`):**
  - Das Standard-Glücksrad (`wheelSectors`) wurde von 30 auf **36 Aufgaben** erweitert – neu dabei sind 6 abwechslungsreiche **Kleidungswechsel-Aktionen** (*Oberteil-Tausch*, *Socken- & Schuh-Mix*, *Jacken- & Pulli-Tausch*, *Hut-, Schal- & Accessoire-Tausch*, *Party- & Flirt-Look* sowie *Kompletter Doppel-Tausch*) in **Deutsch, Englisch und Niederländisch**.
  - Auch die bestehende Aufgabe *Kleidungsstück lockern (Für alle)* wurde überarbeitet, sodass **jede Kleidungsaufgabe** explizit passende Optionen für **Männer**, **Frauen**, **Divers / Alle** (falls jemand weder Mann noch Frau ist) sowie **optionale, rein harmlose Varianten für Kinder** (nur falls Kinder mitspielen) enthält.

### Misc
- Version **2.1.14** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.14`; SW **`wop-party-v93`**.

---


## [2.1.13] - 2026-12-13

### Features & Improvements
- **12 neue freche & flirty / Horny-Radaufgaben in allen Sprachen (`js/app.js`):**
  - Das Standard-Glücksrad (`wheelSectors`) wurde von 18 auf **30 Aufgaben** erweitert – neu dabei sind 12 abgestimmte Party-/Flirt- und Horny-Aktionen (z. B. *Blickkontakt 15 Sek.*, *Luftkuss-Runde*, *Heißes Kompliment*, *Nacken- oder Schlüsselbein-Kribbeln*, *Letzter heißer Gedanke*, *Lippenbiss-Challenge*, *Flirt-Voting*, *Horny-Check*, *Slow-Motion Body-Roll*, *Verführerisches Flüstern*, *Kleidungsstück lockern* und *Geheime Schwäche*), vollständig lokalisiert in **Deutsch, Englisch und Niederländisch**.

### Bug Fixes
- **Radaufgaben & Glücksrad-UI in allen Sprachen (DE/EN/NL) korrigiert (`js/app.js`):**
  - `resolveWheelSector()` + `findWheelSectorIndexByTitle()` lösen gespeicherte Rad-Ergebnisse (`lastWheelResult`) jetzt immer anhand des `sectorIndex` in der **eigenen gewählten Sprache** des Spielers auf – auch nach Reload, Reconnect oder wenn Host und Mitspieler unterschiedliche Sprachen eingestellt haben.
  - Beim Wechsel der Sprache über `changeLanguage()` werden angezeigte Radaufgaben (`#wheel-action-title`, `#wheel-action-desc`), Rad-Status (`ERGEBNIS!` / `RESULT!` / `RESULTAAT!`, `Rad bereit!` / `Wheel ready!` / `Rad is klaar!`) sowie alle Rad-Buttons (`#spin-btn`, `#next-round-btn`) sofort in die gewählte Sprache aktualisiert.
  - Fehlende niederländische UI-Übersetzungen in der Rad-Phase sowie gemischtsprachige Begriffe in den Weihnachts-/Silvester- und Standard-Radsektoren wurden bereinigt.

### Misc
- Version **2.1.13** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.13`; SW **`wop-party-v92`**.

---


## [2.1.12] - 2026-12-13

### Features & Improvements
- **Spieler-Durchschnitt & Community-Gesamtwerte werden jetzt jede Minute aktualisiert (`database.js`, `server.js`, `durchschnitt.html`):**
  - `getOrComputeDailyGlobalAverages()` nutzt nun einen 60-Sekunden-Cache (`refreshSchedule: 'minute'`) statt eines täglichen Snapshots und wird zusätzlich per Hintergrund-Intervall im Server jede Minute automatisch neu berechnet.
  - `GET /api/global-averages` liefert sekundengenaue Zeitstempel nach deutscher Zeit (`Europe/Berlin`) inkl. `nextRefreshAt`, `nextRefreshAtBerlin` und `refreshIntervalSeconds: 60`.
  - `durchschnitt.html` aktualisiert die Ansicht alle 60 Sekunden (sowie beim Zurückkehren in den Tab) automatisch und flimmerfrei im Hintergrund; die DE/EN/NL-Hinweistexte wurden entsprechend auf die minütliche Aktualisierung angepasst.

### Misc
- Version **2.1.12** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.12`; SW **`wop-party-v91`**.

---


## [2.1.11] - 2026-12-12

### Bug Fixes
- **Online- & Präsenz-Status dauerhaft korrigiert (`server.js`, `database.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - `GET /api/user/profile` überschreibt den gespeicherten Präsenz-Status beim eigenen Laden vor dem WebSocket-Connect nicht mehr mit `offline`; dadurch bleiben Nutzer nach einem Neuladen korrekt als `online` (bzw. `away` / `dnd`) sichtbar statt dauerhaft auf `offline` zurückzufallen.
  - `auth:identify` liest den gewünschten Präsenz-Status jetzt autoritativ aus SQLite und sendet `auth:identified` zurück, sodass veralteter `localStorage`-Status (z. B. nach Kontowechsel oder Reload) den echten Status nicht mehr überschreibt; beim Logout wird `wop_presence_status_v1` sauber zurückgesetzt.
  - `PUT /api/user/profile` lehnt `isOnline` und `presenceStatus` ab und Hintergrund-Speicherungen (`saveUserDataToCloud()`, `setLobbyPresence()`, `updateOnlineStatus()`) überschreiben keinen manuell gewählten Status mehr.
  - `hasLiveSocket()` bereinigt getrennte Socket-IDs sofort in allen Online-, Such-, Freundes-, Admin- und DM-Endpunkten; `user:heartbeat` und `user:setPresence` stellen fehlende Socket-Zuordnungen samt Echtzeit-Presence wieder her, `pageshow` erneuert die Präsenz bei Rückkehr aus dem Zurück-Cache.
  - Das DM-Postfach (`GET /api/dm/conversations` + `renderDmInbox()`) zeigt nun den tatsächlichen Live-Status (`online`, `away`, `dnd`, `offline`) statt veralteter Datenbank-Flags und aktualisiert sich live bei Statuswechseln; doppelte Online-Abfragen und fehlerhafte Selbst-Ausschlüsse in den Online-Listen wurden behoben.

### Misc
- Version **2.1.11** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.11`; SW **`wop-party-v90`**.

---


## [2.1.10] - 2026-12-12

### Features & Improvements
- **Öffentliche Spieler-Durchschnitt-Seite für alle Nutzer (`durchschnitt.html`, `server.js`, `index.html`, `js/app.js`, `changelog.html`, `impressum.html`, `regelwerk.html`):**
  - Der generelle Spieler-Durchschnitt wurde aus dem Admin-Panel (`#admin-stats-box` / Tab „📊 Durchschnitt“) ausgelagert und ist jetzt als eigene Seite (`durchschnitt.html`) in DE/EN/NL für **alle Nutzer** (auch direkt ab der Login-Seite) abrufbar.
  - Neuer öffentlicher Endpunkt `GET /api/global-averages` (ersetzt `GET /api/admin/global-averages`) liefert täglich nach deutscher Zeit (`Europe/Berlin`) aktualisierte, rein aggregierte Community-Durchschnitte und -Gesamtwerte ohne personenbezogene Daten oder interne Moderationszahlen.
  - Der Link **„Durchschnitt“** steht nun direkt neben **Changelog** in den Rechtliche-/Footer-Leisten (Login-Fenster, Haupt-Footer sowie Unterseiten).

### Misc
- Version **2.1.10** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.10`; SW **`wop-party-v89`**.

---


## [2.1.9] - 2026-12-12

### Bug Fixes
- **Cloud-Sync, Profil-Validierung & saubere Kontolöschung (`database.js`, `server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - `saveUserDataToCloud()` bricht vor der initialen Hydration jetzt tatsächlich ab (`return;`), statt Standardwerte in die Cloud zu schreiben, und übernimmt beim Konflikt-Merge auch `bestMonthlyCoins` sowie noch nicht geladene Kontowerte.
  - `PUT /api/user/profile` und `updateUserProfile()` blocken nun zusätzlich serververwaltete Zeitstempel/Recap-Felder, begrenzen numerische Werte sinnvoll und bereinigen Item-/Badge-/Theme-/Emote-Listen; `DocumentReference.set()` meldet fehlgeschlagene Profil-Updates sauber als Fehler.
  - `deleteOwnAccount()` verlässt vorher aktiv eine laufende Lobby und löscht zusätzlich Fortschritts-Backup, Lobby-Session, Chat-Caches sowie Recap-Marker, sodass bei erneuter Registrierung kein alter Spielstand wiederhergestellt wird; `deleteUser()` bereinigt in SQLite nun auch `user_reports`, `ban_appeals`, `appeal_votes`, `admin_applications`, `application_votes` und `user_period_stats`.
- **Multiplayer-Ablauf, Glücksrad & Reconnects stabilisiert (`js/app.js`, `js/wop-socket-client.js`, `server.js`):**
  - Doppelte Auslieferung von `SHOW_TASK` (die getippte Antworten leeren konnte) und `FORCE_SKIP` über WebSocket wurde behoben.
  - Lädt der Host während der Glücksrad-Phase (`lastWheelResult === null`) neu, stößt `applyGameStateFromFirebase()` das Drehen automatisch wieder an; zudem setzt `nextRound()` den Text auf `#wheel-container` wieder sauber zurück.
  - Scheidet der aktuelle Aufgaben-Ersteller durch Leak oder Kick aus, weist `applyEliminationSideEffects()` automatisch einen neuen Ersteller zu; scheidet der Host aus, wird sauber `LOBBY_CLOSED` gesendet.
  - `joinGame()` setzt `restoringLobby` auch im Fehlerfall zurück, `serializePlayersForSync()` / `normalizePlayerEntry()` behalten Spieler-E-Mails bei, und bei Host-Reconnects verbindet `wop-socket-client.js` direkt per `lobby:create` (`restoring: true`) mit aktualisierter `hostSocketId`.
- **Service Worker, Online-Liste & Changelog-Renderer gefixt (`sw.js`, `js/app.js`, `changelog.html`):**
  - `sw.js` cached keine HTTP-Fehlerantworten (`!res.ok`) mehr, findet versionierte Assets offline per `ignoreSearch` und liefert bei fehlgeschlagenen Skript-/Asset-Abrufen kein `index.html` als Fallback aus.
  - Live-Presence-Updates aktualisieren bei Bedarf nun auch `#online-players-list`, wenn `#friends-online-list` nicht sichtbar ist.
  - `changelog.html` rendert eingerückte Unterpunkte jetzt korrekt als verschachtelte Listen und escaped Markdown-Texte vor dem Formatieren gegen HTML-Injection.

### Misc
- Version **2.1.9** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.9`; SW **`wop-party-v88`**.

---


## [2.1.8] - 2026-12-12

### Bug Fixes
- **Dauerhafte 24/7-Anmeldung ohne unerwartetes Ausloggen (`database.js`, `server.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - `getOrInitSessionSecret()` speichert den Session-Signaturschlüssel nun dauerhaft in SQLite (`server_settings`), sodass bestehende Logins bei Server-Neustarts oder Deployments nicht mehr ungültig werden.
  - Session-Cookies und -Tokens wurden auf **400 Tage** Gültigkeit (`Max-Age` + `Expires`) erweitert und werden durch **Sliding Session Renewal** in `requireAuth` sowie `GET /api/auth/me` bei Aktivität automatisch verlängert – aktive Konten bleiben 24/7 eingeloggt, bis sie sich selbst abmelden.
  - `loadUserDataFromCloud()` loggt bei vorübergehenden Server-, Proxy- oder Netzwerkfehlern (`5xx`, `429`, Offline-Zustand) nicht mehr aus, sondern erhält die Sitzung mit lokalem Backup (`hydrateStateFromLocalBackup()`) aufrecht und synchronisiert automatisch im Hintergrund nach (`scheduleCloudProfileRetry()`).
  - Bei einem Neuladen der Seite wird das In-Memory-Session-Token über `/api/auth/me` wiederhergestellt und automatisch an `wopIdentify` / Socket.IO weitergereicht; außerdem löst `trackUserIp()` nur noch bei tatsächlichem Konto-/IP-Bann (`data.banned`) einen Logout aus.

### Misc
- Version **2.1.8** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.8`; SW **`wop-party-v87`**.

---


## [2.1.7] - 2026-12-11

### Features & Improvements
- **Automatischer Monats- & Jahresrückblick jeweils beim ersten Login (`server.js`, `database.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - Der **Jahresrückblick** wird nun ausschließlich einmalig pro Jahr ab dem **1.1.** beim **ersten Login im neuen Jahr** für das abgeschlossene Vorjahr angezeigt.
  - Der **Monatsrückblick** folgt exakt demselben Prinzip und erscheint jeweils einmalig beim **ersten Login im neuen Monat** (ab dem 1.) für den abgeschlossenen Vormonat.
  - Beide Rückblick-Buttons wurden aus dem Profil (`#profile-modal`) sowie die manuellen Tab-/Zeitraum-Schalter aus dem Rückblick-Fenster (`#recap-modal`) entfernt.
  - Die persönlichen Durchschnittswerte (**„📈 Deine Durchschnitte“**) bleiben weiterhin jederzeit im Profil sichtbar, und der tägliche Gesamt-Durchschnitt für Admins/Master bleibt unverändert im Admin-Panel verfügbar.
  - `checkRecapPopups()` startet nun zuverlässig nach dem vollständigen Login (`showLoggedInState()`), sodass das Rückblick-Popup direkt beim ersten Login sichtbar erscheint.

### Misc
- Version **2.1.7** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.7`; SW **`wop-party-v84`**.
- `datenschutz.html` blieb gemäß Vorgabe vollständig unverändert.

---


## [2.1.6] - 2026-12-11

### Features & Improvements
- **Monats- & Jahresrückblicke mit Durchschnittswerten (`database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - Neue SQLite-Tabelle `user_period_stats` protokolliert fortlaufend monatliche (`YYYY-MM`) und jährliche (`YYYY`) Spielaktivitäten (verdiente XP, verdiente Coins, Wahrheiten, Pflichten, Spielzeit, Sitzungen, aktive Tage, genutzte Joker und höchste Streak).
  - Neue Endpunkte `GET /api/user/recap-status`, `GET /api/user/recap` und `POST /api/user/recap/seen` liefern persönliche Rückblicke inklusive Durchschnittswerten (pro aktivem Tag, pro Sitzung, pro Monat sowie Wahrheit/Pflicht-Verhältnis).
  - Am Monatsende bzw. zum Jahreswechsel (am 1.1. automatisch für das vorherige Jahr) erscheint einmalig ein Rückblick-Fenster (`#recap-modal`); zusätzlich lässt sich jeder Zeitraum jederzeit im Profil per Button öffnen.
- **Persönliche Durchschnitte im Profil (`index.html`, `js/app.js`):**
  - Neuer Bereich **„📈 Deine Durchschnitte“** im Profil zeigt `Ø Spielzeit / Tag`, `Ø XP / Sitzung`, `Ø XP / Tag`, `Ø Coins / Sitzung`, `Ø Coins / Tag`, `Ø Coins / Monat`, `Ø Aufgaben / Sitzung`, `Ø Aufgaben / Tag` und das `Wahrheit / Pflicht`-Verhältnis auf einen Blick.
- **Täglicher Gesamt-Durchschnitt für Admins & Master (`database.js`, `server.js`, `index.html`, `js/app.js`):**
  - Neuer Endpunkt `GET /api/admin/global-averages` (streng auf Rollen `admin` und `master` beschränkt) berechnet einmal täglich nach deutscher Zeit (`Europe/Berlin`) den Durchschnitt über alle nicht gebannten Spieler und speichert ihn als Tages-Snapshot in `server_settings`.
  - Im Admin-Panel steht dafür der neue Tab **„📊 Durchschnitt“** (`#admin-stats-box`) mit Community-Durchschnitten, Aktivitätszahlen und Gesamtwerten bereit.

### Misc
- Version **2.1.6** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.6`; SW **`wop-party-v83`**.
- `datenschutz.html` blieb gemäß Vorgabe vollständig unverändert.

---


## [2.1.5] - 2026-12-11

### Features & Improvements
- **iPhone- & Mobile-Design umfassend verbessert (`index.html`, `css/style.css`, `js/app.js`, `js/cookie-consent.js`, `changelog.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`):**
  - `viewport-fit=cover`, Safe-Area-Abstände (`env(safe-area-inset-*)`), `100dvh`-Modal- und Vollseitenhöhen sowie globales `overflow-x: hidden` verhindern abgeschnittene Ränder und verschluckte Modals auf dem iPhone (Notch & Dynamic Island).
  - Durchgängiges `overflow-wrap: anywhere` / `word-break: break-word` sowie `min-width: 0` und `flex-wrap: wrap` verhindern, dass lange Texte, Lobby-Codes, Aufgabenkarten, Einladungen, Bann-Gründe, Sileo-Toasts, Cookie-Dialoge oder Chat-Eingaben seitlich aus dem Bildschirm ragen.
  - Die untere Navigationsleiste (`.app-bottom-nav`), Freunde-Tabs (2×2-Raster auf schmalen iPhones), Admin-Tabs, Rangliste, Online-/Freundeslisten, Pass-&-Play-Steuerung und die Rechts-/Changelog-Seiten passen nun sauber in schmale iPhone-Displays (ab 320px).

### Misc
- Version **2.1.5** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.5`; SW **`wop-party-v82`**.

---


## [2.1.4] - 2026-12-11

### Bug Fixes
- **Freundschaftsanfragen-Absturz behoben (`js/app.js`):**
  - `renderFriendRequests()` konvertiert numerische SQLite-Anfrage-IDs nun sicher in Strings, bevor Attribute escaped werden – ein `TypeError: req.id.replace is not a function` bei offenen Freundschaftsanfragen wird dadurch verhindert.
- **Pass-&-Play & Rundenwechsel stabilisiert (`js/app.js`):**
  - Nicht-Host-Clients können selbst hinzugefügte lokale Pass-&-Play-Sitze vor Spielstart wieder zuverlässig entfernen, ohne dass der nächste Server-Sync sie wiederherstellt.
  - Wenn ein lokaler Sitz eine Aufgabe stellt, wird in `sendCustomTask()` nun der tatsächliche Aufgabensteller (`currentTaskCreator`) statt fälschlicherweise immer der Host-/Gerätename angezeigt.
  - Beim Start einer neuen Runde (`startOnlineGame()`, `START_GAME`) und beim Beenden in die Lobby (`endRoundToLobby()`) wird der `eliminated`-Status aller Spieler inklusive lokaler Sitze sauber zurückgesetzt.
- **Lobby-Verlassen, Zug-Sync & Glücksrad-Abstimmung gefixt (`js/app.js`, `server.js`):**
  - `handlePlayerLeaving()` prüft Namen nun case-insensitiv, korrigiert `currentPlayerIndex`, entfernt ausstehende Stimmen des gegangenen Spielers und setzt blockierte Züge/Rundenabstimmungen oder Creator-Zuweisungen automatisch fort.
  - `cleanupAndResetLobby()` bereinigt gespeicherte Lobby-Chat-Einträge nun anhand des vorherigen Lobby-Codes vor dem Zurücksetzen der Session.
  - Doppeltes `lobby:create` beim Erstellen/Wiederherstellen einer Lobby wurde entfernt und `server.js` bewahrt laufende Lobby-Daten bei einem Host-Reconnect (`restoring`).
  - Tippfehler bei der Glücksrad-Gesamtstimmen-ID (`round-votes-total`) sowie case-sensitive Namensvergleiche in `applyEliminationSideEffects()` und `performPlayerElimination()` behoben.
- **Moderation, Hinweise & Sicherheit (`js/app.js`, `js/wop-socket-client.js`, `index.html`):**
  - Bann- und Konto-Löschhinweise (`auth:banned`, `auth:deleted`, `trackUserIp` 403) warten nun auf die Bestätigung des Hinweises (`customAlert`), bevor abgemeldet bzw. neu geladen wird.
  - Doppelte Übersetzungsschlüssel bereinigt (`de`/`en`), fehlende/tote Handler entfernt und Nutzernamen sowie Lobby-Codes in dynamischem HTML durchgängig escaped.

### Misc
- Version **2.1.4** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.4`; SW **`wop-party-v81`**.

---


## [2.1.3] - 2026-12-11

### Features & Improvements
- **Pflichtangabe eines Bann-Grundes für Admins/Master & Übernahme beim Einspruch (`server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - `POST /api/admin/user/ban` verlangt nun zwingend einen aussagekräftigen Bann-Grund (mind. 5 Zeichen) ohne stillen Standard-Fallback; auch IP-Bann-Antworten beim Login liefern den gespeicherten `banReason` direkt mit.
  - Neues mehrsprachiges Bann-Fenster (`#admin-ban-modal` in DE / EN / NL) im Admin-Panel mit Schnellwahl-Vorlagen, Pflichtfeld-Validierung, IP-Sperr-Option und Anzeige des Bann-Grundes direkt in der Admin-Benutzerliste.
  - Gebannte Spieler sehen im Einspruchs-Dialog (`#ban-appeal-modal`) ihren Bann-Grund hervorgehoben und können ihn per Klick über **„📋 Grund in Einspruch übernehmen“** direkt in ihre Begründung einfügen.

### Misc
- Version **2.1.3** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.3`; SW **`wop-party-v80`**.

---


## [2.1.2] - 2026-12-11

### Features & UI
- **Versionsnummer bereits vor Anmeldung oder Kontoerstellung sichtbar (`index.html`):**
  - Die App-Version (`#auth-version`) wird nun auch direkt im Fußbereich des Login-/Registrierungsfensters (`#auth-modal`) neben „Cookies“ angezeigt, sodass man sie bereits sieht, bevor man ein Konto erstellt oder sich einloggt.

### Misc
- Version **2.1.2** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.2`; SW **`wop-party-v79`**.

---


## [2.1.1] - 2026-12-11

### Bug Fixes
- **Kurzes Aufblitzen des Login-Dialogs beim Neuladen behoben (`index.html`, `js/app.js`):**
  - Die Early-Auth-CSS-Regel (`#wop-early-auth-hide`) greift nun bereits auf `html.wop-authed` sowie `body.wop-authed`, und die Klasse `wop-authed` wird direkt nach dem Öffnen von `<body>` synchron gesetzt – noch bevor `#auth-modal` geparst oder `js/app.js` geladen wird.
  - Die Session-Erkennung beim Start prüft nun zuverlässig auf eine gespeicherte `wop_user_email_v6` (auch ohne gesetzten Namen), blendet `#auth-modal` sofort aus, fängt transiente Ladefehler ab und entfernt `wop-authed` sauber beim Löschen des eigenen Kontos.

### Misc
- Version **2.1.1** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.1`; SW **`wop-party-v78`**.

---


## [2.1.0] - 2026-12-08

### Bug Fixes & Improvements
- **Benachrichtigungen außerhalb der App zuverlässig repariert (`server.js`, `sw.js`, `js/wop-socket-client.js`, `js/app.js`, `index.html`):**
  - `isUserActiveInApp()` in `server.js` prüft nun nicht mehr nur auf eine offene Socket-Verbindung, sondern explizit `userInfo.isVisible === true`, sodass Web-Push-Benachrichtigungen auch bei minimierter App, Tab-Wechsel oder nicht fokussiertem Fenster gesendet werden.
  - `js/wop-socket-client.js` und `js/app.js` melden Sichtbarkeit und Fensterfokus (`visibilitychange`, `focus`, `blur`, `pagehide`, `beforeunload`) präzise an Server und Service Worker.
  - `sw.js` unterdrückt Push-Benachrichtigungen nicht mehr fälschlich bei geschlossener App oder über ein 15-Sekunden-Zeitfenster nach dem Verlassen; per `recentShownTags` werden doppelte Hinweise sauber dedupliziert.
  - Eingehende **Direktnachrichten**, **Lobby-Einladungen**, **Freundschaftsanfragen** (inkl. serverseitigem Web-Push in `/api/social/friend-request`) und **Feedback-Status-Updates** lösen außerhalb des Vordergrunds System-Benachrichtigungen aus; offene DM-Chats werden im Hintergrund nicht mehr vorab als gelesen markiert.
  - `registerPushSubscription()` erneuert vorhandene Push-Subscriptions automatisch bei geändertem VAPID-Schlüssel und `NOTIFICATION_CLICK` navigiert gezielt zu DMs, Freundschaftsanfragen oder Feedback.

### Misc
- Version **2.1.0** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.1.0`; SW **`wop-party-v77`**.

---


## [2.0.99] - 2026-12-08

### Features & Bug Fixes
- **Admin-Panel Feedback-Filter überarbeitet (`index.html`, `js/app.js`):**
  - Der Filter-Button **„Alle“** (`#admin-fb-filter-all`) sowie die zugehörigen Übersetzungsschlüssel (`msgFbFilterAll`) wurden in allen Sprachen (DE / EN / NL) entfernt; standardmäßig ist nun direkt **„Bugs“** aktiv.
  - Als **„✅ Erledigt“** markierte Bugs werden in der Ansicht **„Bugs“** ausgeblendet (`t === "bug" && st !== "resolved"`) und erscheinen nur noch unter **„✅ Erledigt“**, sobald ihr Status entsprechend gesetzt wurde.

### Misc
- Version **2.0.99** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.99`; SW **`wop-party-v76`**.

---


## [2.0.98] - 2026-12-08

### Features & Improvements
- **Kategorie-Fragebogen beim Spieler-Melden in allen Sprachen (`index.html`, `css/style.css`, `js/app.js`, `server.js`):**
  - Im Melden-Dialog (`#report-user-modal`) erscheint je nach gewählter Kategorie (**Belästigung / Beleidigung**, **Betrug / Manipulation**, **Spam / Werbung**, **Unangemessenes Verhalten**, **Sonstiges**) ein passender, mehrsprachiger Fragebogen (DE / EN / NL) mit gezielten Rückfragen (Ort, Art, Häufigkeit bzw. Ablauf).
  - Die Antworten werden vor dem Absenden geprüft und strukturiert mit den optionalen Freitext-Details gespeichert (`details`-Limit auf 2000 Zeichen erweitert), sodass Admins im Moderations-Tab sofort den genauen Hintergrund der Meldung nachvollziehen können.

### Misc
- Version **2.0.98** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.98`; SW **`wop-party-v75`**.

---


## [2.0.97] - 2026-12-08

### Bug Fixes
- **Melden-Dialog öffnet sofort über „Freunde & Online“ (`css/style.css`):**
  - `#report-user-modal.modal-overlay` erhält `z-index: 10070 !important`, sodass das Melden-Fenster beim Klick auf „🚩 Melden“ direkt über `.app-page`-Ansichten (wie Freunde & Online) sichtbar aufgeht und nicht erst beim Verlassen der Seite erscheint.

### Misc
- Version **2.0.97** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.97`; SW **`wop-party-v74`**.

---


## [2.0.96] - 2026-12-08

### Bug Fixes & Privacy
- **E-Mail-Adresse im Melden-Dialog ausgeblendet (`js/app.js`):**
  - `openReportUserModal()` zeigt in `#ui-report-target` ausschließlich den Spielernamen an – die E-Mail-Adresse wird beim Melden eines Spielers nicht mehr angezeigt.

### Misc
- Version **2.0.96** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.96`; SW **`wop-party-v73`**.

---


## [2.0.95] - 2026-12-08

### Bug Fixes & UI
- **Abstand im Profil zwischen „Einstellungen“ und „Statistiken“ korrigiert (`index.html`, `css/style.css`):**
  - Überschriebenes `margin-top: 0` auf dem Statistik-Kasten (`#profile-stats-box`) entfernt und explizite vertikale Abstände (`margin-bottom: 12px` auf `#profile-settings-entry`, `margin-top: 12px` auf `#profile-stats-box`) ergänzt, sodass die Boxen sauber voneinander getrennt sind statt direkt aneinanderzuliegen.

### Misc
- Version **2.0.95** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.95`; SW **`wop-party-v72`**.

---


## [2.0.94] - 2026-12-08

### Bug Fixes
- **Zuschauer beim Verlassen komplett unsichtbar (`server.js`, `js/app.js`):**
  - Zuschauer senden beim Verlassen der Lobby kein `LEAVE_LOBBY` mehr und markieren sich in `lobby:leave` mit `isSpectator: true`.
  - `server.js` unterdrückt bei reinen Zuschauern sowohl beim Beitritt (`lobby:join`) als auch beim Verlassen (`lobby:leave`) sämtliche `lobby:player_joined`-, `lobby:player_left`-, `lobby:players_updated`- und `social:presence`-Lobby-Broadcasts, sodass keine Systemmeldung „hat die Lobby verlassen“ mehr im Chat erscheint.
- **In-Game-Chat & Sendestatus repariert (`js/app.js`, `server.js`, `css/style.css`):**
  - Fehlerhafte Doppel-Deduplizierung über `chatSeenIds` mit permanentem `sender|text`-Key entfernt (`chatSeenIds` prüft nun ausschließlich eindeutige `msgId`s); eigene, eingehende sowie wiederholte Nachrichten erscheinen zuverlässig im Chat.
  - Sendestatus-Anzeige (`⏳` beim Senden → `✓` per Server-Ack auf `lobby:data` → `⚠️` bei fehlender Verbindung/Timeout) sowie klare Hervorhebung eigener und System-Nachrichten ergänzt.
  - Chat-Filter in `server.js` (`lobby:data`) prüft zusätzlich `socketUsers`-E-Mail, `hostEmail` und Raum-Mitgliedschaft (`socket.rooms`), damit legitime Nachrichten nie still verworfen werden.

### Improvements
- **Schnelleres Umschalten bei Antworten/Aufgaben & allgemeine Performance (`js/app.js`, `css/style.css`):**
  - `submitAnswer()`, `submitDareDone()`, `sendCustomTask()`, `sendData()` und `handleNextTurnVote()` senden das WebSocket-Update und schalten die UI sofort um; `finishTaskAndReward()` / `saveUserDataToCloud()` laufen entkoppelt und koalesziert im Hintergrund.
  - Inkrementelles Chat-Merging (`mergeIncomingLobbyChatHistory()`) in `applyGameStateFromFirebase()` verhindert wiederholtes 100-faches `localStorage`-Parsen und komplette `#chat-messages`-Neubauten; `updatePlayerList()` und `renderPlayerStatuses()` überspringen unveränderte DOM-Updates, und `scheduleSaveGameState()` nutzt einen 40ms-Debounce.
  - O(1) DOM-Append im Chat statt `innerHTML +=`, weniger animierte Schneeflocken/Funken (`contain: strict`, ohne `drop-shadow`-Filter), Entfernung von `background-attachment: fixed` auf Vollbild-Overlays sowie Pausieren des Sekundencountdowns bei verstecktem Tab (`document.hidden`).

### Misc
- Version **2.0.94** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.94`; SW **`wop-party-v71`**.

---


## [2.0.93] - 2026-12-06

### Features & Seasonal Events
- **Heiligabend-Special ausschließlich am 24.12.2026 (`database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Exklusives Tages-Special (24.12.2026, Europe/Berlin):** Einmaliges Heiligabend-Geschenk, spezieller Heiligabend-Modal & Banner-Button im Saisonbalken (`#xmas-season-bar.heiligabend-mode`), sowie ganztägige Spielboni (**2× XP** und **+5 Bonus-Coins** pro Aufgabe in `addRewards()`, **+50 XP** statt +25 XP beim Glücksrad-Dreh in `runWheelAnimation()`). Ab dem `25.12.2026` deaktiviert sich das Special automatisch wieder.
- **Feedback-Status „In Bearbeitung“ & Nutzer-Benachrichtigungen (`database.js`, `server.js`, `js/wop-socket-client.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - Admins und Master können Feedback-Einträge nun gezielt auf **Offen (`open`)**, **🛠️ In Bearbeitung (`in_progress`)** oder **✅ Erledigt (`resolved`)** setzen und im Admin-Panel nach Status filtern.
  - Sobald Feedback auf `in_progress` gesetzt wird, erhält der Einsender sofort eine Benachrichtigung (Live-Toast über WebSocket, Hintergrund-WebPush über VAPID und serverseitig gespeicherte Benachrichtigung bei Offline-Status für den nächsten Login).
  - Im Feedback-Dialog sehen Spieler nun unter **„Mein Feedback & Status“** jederzeit den aktuellen Bearbeitungsstand ihrer eigenen Einsendungen inklusive Badge-Zähler (`#hud-fb-badge`).

### Bug Fixes & Improvements
- **Durchschnittliche Spielzeit (`Ø Spielzeit`) für alle Runden-Teilnehmer korrigiert (`server.js`, `database.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - Einheitliches atomares Speichern über `/api/user/record-playtime` (`keepalive: true`) und Zwischensicherung in `wop_pending_playtime_v1` beim plötzlichen Schließen (`pagehide`), sodass die gespielte Dauer zuverlässig bei **allen** aktiven Teilnehmern (Host und Clients) beim Verlassen, Leak/Kick, Schließen der Lobby, Rundenende zurück zur Lobby, Neustart einer Runde sowie nach Browser-Reload gezählt wird.
- **Datenschutz & Regelwerk aktualisiert (`datenschutz.html`, `regelwerk.html`):**
  - Alle Sprachversionen (DE/EN/NL) auf den aktuellen Stand inkl. Heiligabend-Special, Feedback-Bearbeitungsstatus & -Benachrichtigungen sowie Spielzeit-Tracking (`wop_heiligabend_claimed`, `wop_pending_playtime_v1`) angepasst.

### Misc
- Version **2.0.93** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.93`; SW **`wop-party-v70`**.

---


## [2.0.92] - 2026-12-06

### Features & Seasonal Events
- **Silvester-Countdown, Silvester-Edition & Silvester-Hintergrund (`index.html`, `css/style.css`, `js/app.js`):**
  - **Silvester-Countdown (25.12.2026–01.01.2027):** Sobald der **25.12.2026** (Europe/Berlin) beginnt, startet exakt an der Stelle des Weihnachts-Countdowns (`#xmas-season-bar`) der Silvester-Countdown bis zum `01.01.2027 00:00:00` (inkl. Neujahrsgruß am `01.01.2027`).
  - **Silvester-Edition & Silvester-Hintergrund (29.12.2026–01.01.2027):** Aktiviert den eigenen Mitternachts-/Feuerwerks-Hintergrund (`theme-silvester-default`), animierte Feuerwerk-Funken (`.wop-sparkle`), angepasste DE/EN/NL-Titel-/Lobby-Texte, 12 Silvester-Glücksrad-Sektoren sowie 10 Silvester-Shop-Emojis (`🎆`–`🎈`).
  - **Automatische Rückkehr ab 02.01.2027:** Mit Start des `02.01.2027` schaltet die App (inkl. Pre-Boot-Script in `index.html` und laufendem Tageswechsel-Check) automatisch wieder auf die reguläre Standard-Version vor der Weihnachts-Edition zurück.

### Bug Fixes & Improvements
- **Ursprüngliche SQLite-Datenbankverbindung wiederhergestellt (`database.js`, `package.json`):**
  - `database.js` nutzt wieder direkt die ursprüngliche **SQLite-Datenbank (`wop.sqlite` / `DATABASE_PATH`)** im WAL-Modus (alle 16 Tabellen inkl. automatischer Spalten-Migrationen für bestehende Datenbanken, primär über `sqlite3` mit nahtlosem `node:sqlite`-Fallback).
  - Verbesserte Benutzername-Anmeldung (`getUsersByEmailOrName()`): Löst auch bei gleichnamigen Accounts über den passenden Passwort-Hash eindeutig auf (oder meldet bei Mehrdeutigkeit gezielt den Hinweis auf die E-Mail-Adresse).
- **Datenschutz & Regelwerk aktualisiert (`datenschutz.html`, `regelwerk.html`):**
  - Auf den aktuellen Stand angepasst (SQLite-Datenbank, Anmeldung per E-Mail oder Benutzername, Spieler-Meldungen, Bann-Einsprüche, Admin-Bewerbungen sowie saisonale Weihnachts-/Silvester-Editionen und Effekt-Schalter in DE/EN/NL).

### Misc
- Version **2.0.92** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.92`; SW **`wop-party-v69`**.

---


## [2.0.90] - 2026-12-06

### Bug Fixes
- **Login- & Registrierungs-Flow stabilisiert (`js/app.js`, `server.js`, `database.js`):**
  - **Session-Restore-Race-Condition behoben:** `loadUserDataFromCloud()` liefert nun sauber einen Boolean zurück und wartet auf `logoutUser()`; abgelaufene oder fehlende Profile führen beim Laden nicht mehr durch nachträgliches `showLoggedInState()` in einen halb eingeloggten Zustand.
  - **Anmeldung per E-Mail oder Benutzername:** Neues `getUserByEmailOrName()` in `database.js` erlaubt den Login sowohl mit E-Mail-Adresse als auch eindeutigem Benutzernamen (`loginUser()` übernimmt anschließend die kanonische E-Mail-Adresse).
  - **Registrierung & E-Mail-Prüfung ohne SMTP/DNS-Blockade:** Unbestätigte Konten werden bei fehlendem SMTP beim erneuten Registrieren oder Einloggen direkt freigeschaltet (`needsVerification: false`); `domainCanReceiveEmail()` blockiert bei temporären DNS-Timeouts keine gültigen Domains mehr.
  - **UX & Zustandshygiene:** Doppelklick-Schutz (`_loginInFlight`) mit Ladeanzeige beim Login, Enter-Tasten-Unterstützung in den Auth-Feldern, konsistentes `.trim()` bei Passwort-Änderung/-Reset sowie vollständiges Zurücksetzen von Modals/Status beim `logoutUser()`.

### Misc
- Version **2.0.90** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.90`; SW **`wop-party-v67`**.

---


## [2.0.89] - 2026-12-06

### Bug Fixes
- **502 Bad Gateway unter Nginx/PM2 behoben (`server.js`, `package.json`, `ecosystem.config.cjs`):**
  - `server.js` wertet `process.env.PORT` (z. B. `3002` im Produktivbetrieb hinter Nginx auf Ubuntu) nun wieder regulär aus und weicht nur noch bei direkter Port-Kollision mit `NGINX_PORT` auf `DEFAULT_APP_PORT` aus.
  - Hartes `PORT=3000` aus den `start`-/`dev`-Skripten in `package.json` entfernt, sodass `.env` und PM2-Umgebungsvariablen korrekt greifen.
  - `ecosystem.config.cjs` setzt für PM2 nun zusätzlich `WOP_PORT: 3002` neben `PORT: 3002`.

### Misc
- Version **2.0.89** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.89`; SW **`wop-party-v66`**.

---


## [2.0.88] - 2026-12-06

### Bug Fixes
- **WebSocket-Trennung (`io server disconnect`) behoben (`js/wop-socket-client.js`, `server.js`, `js/app.js`):**
  - `pagehide`-Offline-Beacon übermittelt nun gezielt die eigene `socketId` und überspringt `bfcache`-Freeze (`event.persisted`), sodass Reloads oder parallele Tabs keine aktiven Verbindungen mehr schließen.
  - `/api/user/offline` entfernt ausschließlich den gemeldeten Socket und hält den Benutzer online, solange weitere aktive Sockets bestehen.
  - `updateOnlineStatus(false)` meldet beim Ausloggen sauber über `auth:logout` ab statt erneut `auth:identify` auszulösen; der periodische Socket-Bereinigungs-Sweep behält laufende Lobbys bei.
- **WebSocket `transport error` & Verbindungsstabilität (`js/wop-socket-client.js`, `server.js`):**
  - Socket.IO-Server nutzt kürzeres Keepalive (`pingInterval: 20000`, `pingTimeout: 45000`), `httpCompression: false` sowie CORS-Credentials (`credentials: true`); `.js`/`.css`-Dateien werden mit `Cache-Control: no-cache, must-revalidate` ausgeliefert.
  - Client aktiviert `withCredentials: true`, fängt `upgradeError` sowie wiederholte `websocket`-Verbindungs-/Transportfehler automatisch auf HTTP-Long-Polling auf und unterdrückt irreführende Warnungen bei automatischem Reconnect.
- **Sicherheit (`/api/users/online`):** Sensible Benutzerfelder werden vor der Ausgabe über `stripSensitiveUserFields()` entfernt.

### Misc
- Version **2.0.88** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.88`; SW **`wop-party-v65`**.

---


## [2.0.87] - 2026-12-06

### Improvements
- **Sprachauswahl vereinheitlicht (`index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`):** Die niederländische Sprachoption heißt in allen Sprachauswahl-Menüs und -Buttons nun einheitlich **`🇳🇱 Netherlands`** (zuvor `🇳🇱 Nederlands`).

### Misc
- Version **2.0.87** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.87`; SW **`wop-party-v63`**.

---


## [2.0.86] - 2026-12-05

### Bug Fixes
- **Admin-Bewerbung: Mehrfach-Abstimmung (`database.js`, `js/app.js`):** Entscheidung erst, wenn **alle** Admins/Masters abgestimmt haben (oder nach 3-Tage-Frist). Frühere Sofort-Entscheidung bei Gewicht ≥ 2 (ein Master allein) entfernt. Nach Frist: Mehrheit der Gewichtungen, sonst Ablehnung.
- **Bewerber-E-Mail ausgeblendet:** API liefert keine Bewerber-/Voter-E-Mails mehr an Clients; UI zeigt nur den Namen und Fortschritt (x/y abgestimmt).

### Misc
- Version **2.0.86**; `?v=2.0.86`; SW **`wop-party-v62`**.

---

## [2.0.85] - 2026-12-05

### Bug Fixes
- **Regelwerk DE – Rollen-Tabelle (`regelwerk.html`):** Die Rechte von Admin und Master standen im deutschen Sprachblock noch auf Englisch („invisible spectator mode“, „grant/remove XP“ usw.). Vollständig ins Deutsche übersetzt; englische Rollen-Tabelle parallel vervollständigt (Admin und Master getrennt, inkl. Melden/Einspruch).

### Misc
- Version **2.0.85**; `?v=2.0.85`; SW **`wop-party-v61`**.

---

## [2.0.84] - 2026-12-05

### Bug Fixes
- **Spieler-Status erreichbar (`index.html`, `css/style.css`):** Das Panel **📊 Spieler-Status** (Pipi/Blase, Horny, Alkohol, Durst, Energie) lag unter dem Chat und war auf dem Handy kaum erreichbar. Panel steht jetzt **über dem Live-Chat**. Status-Einstellungs-Modal mit höherem `z-index` (10085), Scrollbarkeit und besserer Positionierung.
- **Doppelte Chat-Nachrichten in Lobbies (`js/app.js`):** Bei aktivem WebSocket verarbeitet der Host Lobby-Messages nicht mehr zusätzlich über den alten Firebase-/Shim-Pfad. Host-`sendData` ruft für `CHAT_MSG`/`PRIVATE_MSG` kein zweites `handleIncomingData` mehr auf (Nachricht wurde schon lokal gerendert). Deduplizierung über `chatSeenIds` gehärtet.

### Misc
- Version **2.0.84**; `?v=2.0.84`; SW **`wop-party-v60`**.

---

## [2.0.83] - 2026-12-05

### Bug Fixes
- **Feedback-Senden repariert (`js/app.js`):** `submitFeedback()` nutzte noch den alten Firebase-Pfad (`db.collection("feedback").add`). Umgestellt auf `POST /api/feedback` (SQLite). Firebase-Fallback in `renderAdminFeedbackList` und `deleteFeedback` entfernt – nur noch REST/SQLite.

### New Features
- **Admin-Bewerbungsverfahren:**
  - Eingeloggte Nutzer (nicht Admin/Master, nicht gebannt) können sich über ein Formular mit mehreren Fragen als **Admin** bewerben.
  - Fragen (DE/EN/NL): Motivation, Spielerfahrung, Moderationserfahrung, Umgang mit toxischen Spielern, Verfügbarkeit, Regelakzeptanz.
  - Neue DB-Tabellen: `admin_applications`, `application_votes`.
  - API: `POST /api/admin/applications`, `GET /api/admin/applications`, `GET /api/admin/applications/pending`, `POST /api/admin/applications/vote`.
  - **Abstimmung** durch bestehende Admins und Masters (Master-Stimme Gewicht 2, Admin Gewicht 1).
  - Umfrage läuft **3 Tage** oder **bis alle** Admins/Masters abgestimmt haben – danach automatische Entscheidung (Mehrheit; bei Gleichstand Ablehnung).
  - Bei Annahme wird die Rolle des Bewerbers automatisch auf `admin` gesetzt.
  - Admin-Panel: neuer Tab **Bewerbungen**; Prompt für offene Stimmen analog zu Einsprüchen.

### Misc
- Version **2.0.83**; `?v=2.0.83`; SW **`wop-party-v59`**.

---

## [2.0.82] - 2026-12-05

### Bug Fixes
- **E-Mail-Bestätigungsfenster (`#email-verify-overlay`) über Weihnachts-/Auth-Modal sichtbar:** `body.theme-christmas-default .modal-overlay` setzte `z-index: 10040 !important` mit deckendem Hintergrund, sodass `#email-verify-overlay` (`z-index: 10000`) unsichtbar hinter `#auth-modal` lag. `#email-verify-overlay` nutzt nun `z-index: 10090 !important` (über `#wop-snow-layer` `10055`), besitzt einen Abbrechen-Button, Auto-Fokus + Enter-Absenden und vollständige DE/EN/NL-Texte. Ebenfalls angehoben: `#badge-detail-overlay` (`10080 !important`) sowie `#forgot-password-modal` / `#ban-appeal-modal` (`10070 !important`).
- **WebSocket `transport error`-Reconnect-Schleife behoben:**
  - Doppelte manuelle `socket.connect()`-Aufrufe bei `transport error`, `transport close` und `ping timeout` aus [wop-socket-client.js](file:///Users/christianheinrich/Projekts/Wahrheit-oder-Pflicht-Partyspiel/js/wop-socket-client.js) entfernt (manueller Reconnect nur noch bei `io server disconnect`, wenn kein Bann/Löschung vorliegt); `reportVisibility()` prüft zusätzlich `!socket.active` gegen parallele Reconnect-Kollisionen.
  - Automatischer Sitzungs-Fallback auf stabiles HTTP Long-Polling bei wiederholtem `transport error` innerhalb von 25 Sekunden.
  - Serverseitige `io.engine` `connection_error`-Diagnose in [server.js](file:///Users/christianheinrich/Projekts/Wahrheit-oder-Pflicht-Partyspiel/server.js) sowie `map $http_upgrade $connection_upgrade` (`proxy_set_header Connection $connection_upgrade;`) in [nginx-wop.conf](file:///Users/christianheinrich/Projekts/Wahrheit-oder-Pflicht-Partyspiel/nginx-wop.conf) ergänzt.

### Misc
- Version **2.0.82**; `?v=2.0.82`; SW **`wop-party-v58`**.

---

## [2.0.81] - 2026-12-05

### Bug Fixes
- **Admin Delete / Ban HTTP 500 behoben (`broadcastPresence`):** Fehlende Helper-Funktion `broadcastPresence(email, isOnline, presenceStatus)` in `server.js` ergänzt. `DELETE /api/admin/user` und `POST /api/admin/user/ban` senden das `social:presence`-Event nun sauber ohne `ReferenceError` und antworten zuverlässig mit HTTP 200 statt HTTP 500 nach der SQLite-Mutation.
- **Registrierungs-Schleife (`HTTP 409`) & Double-Submit behoben:**
  - Unbestätigte Konten (`emailVerified = 0`, nicht gebannt) blockieren erneute Registrierungsversuche auf `POST /api/auth/register` nicht mehr mit HTTP 409, sondern aktualisieren Name, Passwort-Hash sowie einen frischen 6-stelligen Verifizierungscode (`resumed: true`, HTTP 200) und versenden diesen erneut.
  - `registerUser()` im Frontend (`js/app.js`) besitzt nun einen In-Flight-Lock (`_registerInFlight`), deaktiviert die Auth-Buttons (`#ui-btn-register`, `#ui-btn-login`) während der Anfrage und entfernt den redundanten `PUT /api/user/profile`-Aufruf nach der Registrierung.
  - Explizite SMTP-Timeouts (8s Connect/Greeting, 10s Socket) in `nodemailer` und `sendRawTlsEmail` verhindern hängende Registrierungs-Requests.
- **Wiederauferstehung gelöschter Konten verhindert:** `PUT /api/user/profile` legt bei fehlendem Benutzer (`!user`) keine Platzhalter-Konten (`auth_pass_placeholder`) mehr an, sondern liefert HTTP 404 und bereinigt sensible Felder aus der Antwort.
- **Admin-Benutzerliste stabilisiert:** `renderAdminUserList()` nutzt nun einen monotonen Request-Sequence-Guard gegen Race Conditions, rendert per einmaligem `innerHTML` und zeigt ein `Unverifiziert`-Badge (`emailVerified === false`) an.

### Misc
- Version **2.0.81**; `?v=2.0.81`; SW **`wop-party-v57`**.

---

## [2.0.80] - 2026-12-04

### Improvements
- **Einspruch-Abstimmung 1 Tag:** Jeder Bann-Einspruch ist **24 Stunden** ab Einreichung abstimmbar; danach läuft er ab und der **Bann bleibt**.
- **Login-Aufforderung Admin/Master:** Beim Login (und Session-Restore) werden Admin/Master bei offenen Einsprüchen, bei denen sie noch nicht abgestimmt haben, mit einem **Abstimmungs-Dialog** aufgefordert (Texte in DE/EN/NL).
- Anzeige der **verbleibenden Zeit** in der Einspruchs-Liste und im Prompt.

### Misc
- Version **2.0.80**; `?v=2.0.80`; SW **`wop-party-v56`**.

---

## [2.0.79] - 2026-12-04

### New Features
- **Spieler melden:** Im Freunde-/Online-Bereich können eingeloggte Nutzer andere Accounts melden (Grund + Details). Admin-Panel → Tab **Meldungen**.
- **Bann-Einspruch:** Bei Login mit gesperrtem Konto erscheint ein Einspruchs-Dialog. Begründung wird an Admin/Master gesendet.
- **Abstimmung über Einsprüche:** Admin/Master stimmen im Tab **Einsprüche** ab (**Entsperren** / **Gebannt lassen**). Master-Stimme zählt doppelt; ab Gewicht 2 wird entschieden (bei Entsperren automatisches Unban).
- **Sprachabhängige Umfrage:** Alle Texte der Meldungs- und Einspruchs-Oberfläche folgen der aktuellen Spielsprache (DE/EN/NL).

### Misc
- Version **2.0.79**; `?v=2.0.79`; SW **`wop-party-v55`**.

---

## [2.0.78] - 2026-12-04

### Improvements
- **Profil-Reihenfolge:** Online-Status → **Einstellungen** → Statistiken → Badges (Einstellungen **über** den Statistiken).
- **Regelwerk & Datenschutz** auf Stand **v2.0.78** gebracht (Ø Spielzeit, Master-XP-Vergabe, Einstellungsfenster, gespeicherte Spielsessions).

### Misc
- Version **2.0.78**; `?v=2.0.78`; SW **`wop-party-v54`**.

---

## [2.0.77] - 2026-12-04

### Improvements
- **Online-Status im Profil oben:** Der Block **„🟢 Online-Status“** steht jetzt **über den Statistiken** (direkt unter Avatar/Name).

### Misc
- Version **2.0.77**; `?v=2.0.77`; SW **`wop-party-v53`**.

---

## [2.0.76] - 2026-12-04

### New Features
- **Ø Spielzeit im Profil (`js/app.js`, `database.js`, `index.html`):**
  - Neue Statistik **„Ø Spielzeit“** in den Profil-Statistiken.
  - Pro beendeter Spielsession (≥ 15 s) werden Dauer und Session-Zähler gespeichert (`totalPlaySeconds`, `playSessionCount`).
  - Anzeige als Durchschnitt (mm:ss bzw. h:mm).

### Improvements
- **Einstellungen als eigenes Fenster:**
  - Button **„⚙️ Einstellungen“** direkt unter den Statistiken.
  - Öffnet ein **eigenes Modal** (nicht mehr als aufklappbares Panel im Profil).
  - **Benachrichtigungen an/aus** sind in die Einstellungen verschoben (zusammen mit Schnee & Passwort ändern).

### Misc
- Version **2.0.76**; `?v=2.0.76`; SW **`wop-party-v52`**.

---

## [2.0.75] - 2026-12-04

### New Features
- **Master: XP an Spieler vergeben (`js/app.js`, `server.js`, `database.js`):**
  - Im Admin-Panel (Benutzerliste) können **Master-Accounts** einzelnen Spielern XP gutschreiben oder abziehen.
  - Pro Benutzer: Eingabefeld + Button **„XP +“**; Bestätigung vor der Vergabe.
  - Serverseitig: `POST /api/admin/user/grant-xp` (nur Master; max. ±100 000 XP pro Aktion; XP fällt nie unter 0).
  - Neue DB-Hilfsfunktion `grantUserXp()`.
  - Aktueller XP-Stand wird in der Benutzerliste angezeigt.
  - Admins und Moderatoren haben **keinen** Zugriff auf diese Aktion.

### Misc
- Version **2.0.75**; `?v=2.0.75`; SW **`wop-party-v51`**.

---

## [2.0.74] - 2026-12-03

### Improvements
- **Weihnachts-Glücksrad: bisherige Sektoren bleiben drin (`js/app.js`):**
  - In der Weihnachts-Saison (`isChristmasDefaultSeason`, bis einschl. **28.12.2026**, Europe/Berlin) werden die **normalen Rad-Sektoren und die Weihnachts-Sektoren kombiniert** (`wheelSectors` + `xmasWheelSectors`).
  - Weihnachts-Sektoren erscheinen **nur** in diesem Zeitraum; danach nur noch die Standard-Sektoren.
  - Wahrheit-/Pflicht-Aufgaben weiterhin unverändert.
  - `getActiveWheelSectors()` liefert die gemischte Liste bzw. nur die Basis-Liste.

### Misc
- Version **2.0.74**; `?v=2.0.74`; SW **`wop-party-v50`**.

---

## [2.0.73] - 2026-12-03

### New Features
- **Weihnachts-Glücksrad bis 28.12.2026 (`js/app.js`):**
  - Während der Weihnachts-Saison (`isChristmasDefaultSeason`, Europe/Berlin, bis einschl. 28.12.2026) nutzt das Rad **eigene Weihnachts-Sektoren** (`xmasWheelSectors`).
  - **Wahrheit-/Pflicht-Aufgaben bleiben unverändert** – nur die Rad-Inhalte sind weihnachtlich.
  - 18 neue Sektoren (DE / EN / NL): Glühwein-Schlucke, Ho-Ho-Ho-Runde, Rentier-Hüpfen, Wichtel-Tausch, Plätzchen-Pantomime, Schneeball-Gesten, Stern-/Tannenbaum-Posen, stille Elfen, Advents-Kniebeugen u. a.
  - Auswahl über `getActiveWheelSectors()` in `spinWheel()` und `runWheelAnimation()`.
  - Nach dem 28.12.2026 greifen wieder automatisch die normalen Rad-Sektoren.

### Misc
- Version **2.0.73**; `?v=2.0.73`; SW **`wop-party-v49`**.

---

## [2.0.72] - 2026-12-02

### Improvements
- **Einheitliche UI-Sprache (`index.html`, `js/app.js`):**
  - HTML-Standardtexte der Spielphase und des Rads waren teils Englisch („Current Turn“, „Submit Answer“, „Send to player“, „WHEEL MODE“ usw.) und blitzten vor dem i18n-Lauf auf.
  - Defaults in `index.html` auf **Deutsch** gestellt; EN/NL weiterhin über die bestehenden Übersetzungskeys.
  - Auth- und Chat-Platzhalter ebenfalls auf Deutsch vereinheitlicht.
- **Lobby-Code kopieren (`index.html`, `js/app.js`):**
  - Lobby-Code größer und klarer dargestellt (größere Schrift, Letter-Spacing).
  - Neuer Button **„📋 Code kopieren“** neben dem Code (DE/EN/NL: `copyCodeBtn` / `copyCodeDone` / `copyCodeFail`).
  - Kopiert in die Zwischenablage (`navigator.clipboard`, Fallback `document.execCommand`); kurzes Erfolgs-Feedback am Button.
- **Doppelklick-Schutz bei Wahrheit/Pflicht (`js/app.js`):**
  - `submitWopChoice()` sperrt die Auswahl ~1,2 s (`_wopChoiceLockUntil`), deaktiviert den Button und setzt `pointer-events`/`opacity`.
  - Beim erneuten Anzeigen der Auswahl wird der Button zuverlässig wieder freigegeben.
- **Version im Footer (`index.html`):**
  - Anzeige **`v2.0.72`** im Legal-Footer (`#ui-footer-version`) neben Regelwerk, Impressum, Datenschutz, Changelog und Cookies.

### Misc
- Version **2.0.72**; `?v=2.0.72`; SW **`wop-party-v48`**.

---

## [2.0.71] - 2026-12-02

### New Features
- **Level-Rang-System (`js/app.js`, `css/style.css`, `index.html`, `database.js`):**
  - Jeder Account erhält einen **Rang** basierend auf dem Level (aus XP): 🌱 Anfänger (1–4) → 🎉 Partygänger (5–9) → 🔥 Stammspieler (10–19) → ⭐ Profi (20–34) → 💎 Veteran (35–49) → 👑 Legende (50–74) → 🌟 Mythos (75–99) → 🏆 Unsterblich (100+).
  - Der Rang wird **neben dem Namen** angezeigt und ist für alle sichtbar (Lobby-Spielerliste, Freundesliste, Online-User, Leaderboard, Profil, Status-Panel) – auch ohne laufende Runde.
  - Farbige Rang-Badges (`.wop-rank-badge`) mit Tooltip (Rang + Level).
  - Spieler-Sync (`normalizePlayerEntry` / `serializePlayersForSync`) überträgt `xp` und `level`, damit Mitspieler den Rang der anderen sehen.
- **Bestes Monatsergebnis im Profil:**
  - Neue Felder `bestMonthlyCoins` und `bestMonthlyMonth` in SQLite (`users`).
  - Beim Monatswechsel wird der aktuelle Monats-Coin-Stand mit dem persönlichen Rekord verglichen und bei Bedarf als Bestwert gespeichert.
  - Profil zeigt „Bestes Monatsergebnis“ (Coins + Monat, z. B. `420 (2026-11)`).

### Misc
- Version **2.0.71**; `?v=2.0.71`; SW **`wop-party-v47`**.
- Regelwerk um kurzen Abschnitt zu Rängen ergänzt.

---

## [2.0.70] - 2026-12-01

### New Features
- **„Passwort vergessen?“-Funktion auf der Login-Seite (`index.html`, `css/style.css`, `js/app.js`, `server.js`, `database.js`):**
  - Neuer Button **„Passwort vergessen?“** unter den Login-/Registrierungs-Buttons öffnet ein zweistufiges Modal (`#forgot-password-modal`) in **Deutsch, Englisch und Niederländisch**.
  - **Schritt 1 (Code anfordern):** `POST /api/auth/forgot-password` sendet bei existierendem, ungesperrtem Konto einen zufälligen 6-stelligen Einmal-Code (15 Minuten gültig) per SMTP; Rate-Limiting (60 Sek./E-Mail, 5 Anfragen/15 Min. pro IP) und generische 200-Antwort für unbekannte E-Mails (Anti-Enumeration).
  - **Schritt 2 (Neues Passwort setzen):** `POST /api/auth/reset-password` prüft den SHA-256-gehashten Code per `crypto.timingSafeEqual` (max. 5 Fehlversuche bis zur automatischen Ungültigmachung), speichert den neuen `passHash` in SQLite (`completePasswordReset`) und schaltet `emailVerified = 1` frei.
  - Zentrale Bereinigung sensibler Felder (`passHash`, `pass`, `verificationCode`, `resetCode`, `resetExpires`, `resetAttempts`) in API-Antworten sowie Ergänzung von `datenschutz.html` (DE/EN/NL) um den Hinweis zum E-Mail-Versand für Passwort-Resets.

### Misc
- Version **2.0.70**; `?v=2.0.70`; SW **`wop-party-v46`**.

---

## [2.0.69] - 2026-12-01

### Bugfixes
- **Login/Registrierung repariert:** Login über `POST /api/auth/login` (serverseitige Passwortprüfung).
- **`loginUser` / `registerUser`** an `window` gebunden (onclick).
- **Registrierung bei SMTP-Problemen:** Account bleibt bestehen; Code erneut senden möglich (kein Rollback mehr).
- **Profil-API** liefert keine Passwort-Hashes mehr.
- **WebSocket:** `polling` vor `websocket` (stabiler auf Android).

### Misc
- Version **2.0.69**; `?v=2.0.69`; SW **`wop-party-v45`**.

---

## [2.0.68] - 2026-12-01

### Bugfixes
- **Einstellungen:** Hinweistext korrigiert – „Schnee & Musik …“ → **„Schnee nur in der Weihnachtszeit …“** (es gibt keine Musik-Funktion im Spiel).

### Misc
- Version **2.0.68**; `?v=2.0.68`; SW **`wop-party-v44`**.

---

## [2.0.67] - 2026-12-01

### Neue Funktionen
- **Community-Durchschnitt sichtbar:** Am Button „⭐ Bewerten“ und im Bewertungs-Dialog wird der **Durchschnitt aller Sterne-Bewertungen** angezeigt (z. B. `4.20 ★ (12)`).
- **Eine Bewertung pro Account:** Sterne-Bewertungen sind an die **E-Mail / den Account** gebunden, nicht mehr an `localStorage` pro Gerät. Server prüft Duplikate (`409 ALREADY_RATED`).

### API
- `GET /api/ratings/summary` → `{ average, count }`
- `GET /api/ratings/me?email=` → `{ rated }`

### Misc
- Version **2.0.67**; `?v=2.0.67`; SW **`wop-party-v43`**.

---

## [2.0.66] - 2026-12-01

### Bugfixes
- **Admin → Bewertungen: Löschen-Button** für Admin/Master ergänzt (Sterne-Einträge können wie Feedback gelöscht werden). Nach dem Löschen werden Feedback- und Bewertungsliste aktualisiert.
- **Feedback-Liste:** lädt primär über REST `/api/admin/feedback` (SQLite); Firebase-Shim nur noch Fallback. Löschen nutzt weiterhin die Admin-API und refresht beide Tabs.
- **WebSocket-Timeouts (Android/5G):** Client-Timeout auf 45s, Reconnect-Backoff erhöht; Server `pingInterval` 30s / `pingTimeout` 60s; Nginx WebSocket-Location mit `proxy_buffering off`, `proxy_connect_timeout 60s`. Reduziert `timeout` / `websocket error` (z. B. WOP-ERR-SOCKET-*).

### Regelwerk
- Versionsstand im Regelwerk auf **v2.0.66** aktualisiert (vorher fälschlich v2.0.41).
- Hinweis: Passwort kann in den Einstellungen geändert werden (DE/EN/NL).

### Misc
- Version **2.0.66**; `?v=2.0.66`; SW **`wop-party-v42`**.

---

## [2.0.65] - 2026-11-30

### New Features
- **Passwort ändern in den Profileinstellungen (`index.html`, `css/style.css`, `js/app.js`, `server.js`, `database.js`):**
  - Neuer Bereich **„🔑 Passwort ändern“** im aufklappbaren Einstellungs-Panel (`#profile-settings-panel`) mit aktuellem Passwort, neuem Passwort, Bestätigung und Passwort-anzeigen-Umschalter (`DE` / `EN` / `NL`).
  - Clientseitiges SHA-256-Hashing via `hashPassword()` sowie neuer Endpunkt `POST /api/auth/change-password` zur Prüfung des aktuellen Hashes und sicheren Aktualisierung in SQLite.
- **Dreispachiger DSGVO-Cookie-Consent-Banner (`js/cookie-consent.js`, `index.html`, `js/app.js`):**
  - Eigenständiges Consent-Modul mit nativem `<dialog>` in **Deutsch, Englisch und Niederländisch** inkl. Sprachumschalter im Banner.
  - Bietet gleichwertige Auswahl zwischen **„Nur notwendige Cookies“** und **„Alle akzeptieren“** sowie jederzeit änderbare Einstellungen über den Footer-Link `Cookies` bzw. in `datenschutz.html`.
  - Bei Wahl „Nur notwendige Cookies“ werden optionale Komfort-Speicherungen (`wop_active_page_v2`, `wop_progress_backup_v1`, `wop_snow_enabled_v1`) sowie externe Abfragen an die Discord-Lanyard-API (`api.lanyard.rest`) blockiert.
- **Erweiterte Datenschutzerklärung & aktualisierte Kontaktdaten (`datenschutz.html`, `impressum.html`):**
  - Verantwortliche für den Inhalt (§ 18 Abs. 2 MStV) in allen 3 Sprachen auf **Lina Ulrich** (`lu2239934@gmail.com`) aktualisiert; Verweise auf `§ 5 DDG` und aktuelle EU-Schlichtungsstelle angepasst.
  - `datenschutz.html` in DE/EN/NL gründlich um vollständige Cookie-/LocalStorage-/SessionStorage-/Cache-Tabellen inkl. Klassifizierung (`Technisch notwendig` vs. `Optional / Komfort & externe Dienste`), Rechtsgrundlagen (`§ 25 TDDDG`, `Art. 6 DSGVO`), Abschnitt zu Nginx-/Reverse-Proxy-Server-Logdateien (`Art. 6 Abs. 1 lit. f DSGVO`, 14 Tage Log-Rotation), Web-Push-VAPID, E-Mail-Verifizierung, Fehlerdiagnose-Telemetrie, 14-Tage-IP-Historie und Beschwerderecht bei der Aufsichtsbehörde (Art. 77 DSGVO) ergänzt.

### Bug Fixes
- **Admin-Panel blendet IP-Adressen konsequent aus (`server.js`, `js/app.js`, `database.js`):**
  - `GET /api/admin/users`, `POST /api/admin/user/ban` und `GET /api/admin/ip/:ip` entfernen `lastIp`, `ipHistory` und rohe IP-Strings aus den API-Antworten; im Admin-Panel entfallen IP-Historie und IP-Anzeige.
  - Die Moderationserkennung „Selbe IP wie …“ bleibt serverseitig erhalten, ohne IP-Adressen oder IP-Hashes im Frontend darzustellen; `deleteUser()` löscht zudem `user_ip_history` mit.

### Misc
- Version **2.0.65**; `?v=2.0.65`; SW **`wop-party-v41`**.

---

## [2.0.64] - 2026-11-30

### Bugfixes / Verbesserungen
- **Status-Modal:** kein Hintergrund-Scrollen mehr; bei mehreren Spielern auf einem Gerät Status **pro Name** wählbar (Dropdown).
- **Reload mitten im Spiel:** Setup/„Lobby erstellen“ erscheint nicht mehr; Session speichert `gameStarted`/`phase`, Restore setzt die laufende Runde fort.
- **Chat:** Doppelte Nachrichten nach Reload reduziert (Dedupe + sauberer Restore).

### Misc
- Version **2.0.64**; `?v=2.0.64`; SW **`wop-party-v40`**.

---


## [2.0.63] - 2026-11-30

### Neue Funktionen
- **Admin: Letzter App-Neustart** inkl. Laufzeit (Server-Startzeit, deutsche Anzeige).
- **IP-Historie 14 Tage:** Jeder Login speichert die IP; Einträge älter als 14 Tage werden automatisch gelöscht. Im Admin sichtbar (maskiert) + „Selbe IP wie …“.
- **Admin-Tab „⭐ Bewertungen“:** eigene Seite für Sterne-Bewertungen (nicht mehr unter Feedback/Vorschläge); Durchschnitt + Karten.
- **Countdown:** alles zentriert; Tannenbaum neben „Bis Heiligabend“.

### Misc
- Version **2.0.63**; `?v=2.0.63`; SW **`wop-party-v39`**.

---


## [2.0.62] - 2026-11-30

### Bugfixes
- **Einstellungen öffnen:** fehlende `toggleProfileSettingsPanel` wiederhergestellt.
- **Schneeflocken:** `isSnowEnabled` / `ensureChristmasSnow` / Toggle wieder angebunden.
- **Countdown:** `updateSnowToggleUI` blendet die Saison-Leiste wieder ein; Countdown läuft erneut live.

### Misc
- Version **2.0.62**; `?v=2.0.62`; SW **`wop-party-v38`**.

---


## [2.0.61] - 2026-11-30

### Verbesserungen
- **Countdown bis Heiligabend:** Anzeige von **Tagen, Stunden, Minuten und Sekunden** (live, jede Sekunde).
- Hinweis in DE/EN/NL: Berechnung nach **deutscher Zeit (Europe/Berlin)**.

### Misc
- Version **2.0.61**; `?v=2.0.61`; SW **`wop-party-v37`**.

---


## [2.0.60] - 2026-11-30

### Entfernt
- **Weihnachtsmusik komplett entfernt** (Playlist, Auto-Start, Musik an/aus, nächster Titel, Spotify-Link).

### Misc
- Version **2.0.60**; `?v=2.0.60`; SW **`wop-party-v36`**.

---


## [2.0.59] - 2026-11-30

### Verbesserungen
- **Weihnachts-Playlist stark erweitert (23 Titel)** – nur **Public-Domain / freie** klassische Weihnachtslieder (Internet Archive *Christmas_Hymns*, PD Mark 1.0), z. B. Silent Night, Joy To The World, Hark the Herald, O Holy Night, The First Noel, Good King Wenceslas, …
- Moderne geschützte Hits entfernt (z. B. Hallelujah/Cohen, Have Yourself A Merry Little Christmas).

### Misc
- Version **2.0.59**; `?v=2.0.59`; SW **`wop-party-v35`**.

---


## [2.0.58] - 2026-11-30

### Verbesserungen
- **Weihnachts-Playlist erweitert** (15 freie Titel, Internet Archive) – Spotify-Hits der Filtr-Playlist können rechtlich nicht als MP3 im Spiel laufen; Link „Auf Spotify öffnen“ ergänzt.
- **Musik startet beim App-Start**, wenn Musik an ist (Standard in der Weihnachtszeit: an). Zusätzlich Start beim ersten Tippen (Browser-Autoplay-Regeln).
- Dauerschleife der Playlist bis Saisonende.

### Misc
- Version **2.0.58**; `?v=2.0.58`; SW **`wop-party-v34`**.

---


## [2.0.57] - 2026-11-30

### Verbesserungen
- **Einstellungen im Profil:** Nur noch Button **„⚙️ Einstellungen“** – Optionen (Schnee, Musik, nächster Titel) erscheinen erst nach dem Öffnen; beim Schließen des Profils wieder eingeklappt.

### Misc
- Version **2.0.57**; `?v=2.0.57`; SW **`wop-party-v33`**.

---


## [2.0.56] - 2026-11-30

### Bugfixes / Verbesserungen
- **Weihnachtsmusik funktioniert jetzt mit echter Playlist:** HTML5-Audio mit freien Weihnachtstiteln (Internet Archive / Public Domain) statt synthetischer Töne.
- **Kein Spotify-Embed** (nicht zuverlässig steuerbar, Login/Werbung) – dafür werbefreie MP3-Playlist mit Auto-Weiter und „Nächster Titel“.
- Anzeige des aktuellen Titels unter den Einstellungen.

### Misc
- Version **2.0.56**; `?v=2.0.56`; SW **`wop-party-v32`**.

---


## [2.0.55] - 2026-11-30

### Bugfixes
- **Weihnachtsmusik:** AudioContext wird nach Tipp korrekt per `resume()` gestartet (Mobile), lautere stabile Noten, zuverlässiger Loop – Musik läuft nach „Musik an“.

### Misc
- Version **2.0.55**; `?v=2.0.55`; SW **`wop-party-v31`**.

---


## [2.0.54] - 2026-11-30

### Neue Funktionen
- **Spiel bewerten:** Sterne 1–5 + optionaler Kommentar (HUD-Button „⭐ Bewerten“); Speicherung als Feedback-Typ `rating` im Admin; einmal pro Gerät/Browser.
- **Weihnachts-Profil-Emojis im Shop** (🎄🎅🤶🦌⛄🎁🍪🔔❄️🌟) nur **30.11.–28.12.2026** (Europe/Berlin) kaufbar; Besitz bleibt danach nutzbar.
- **Weihnachtsmusik** an/aus (Web-Audio-Melodie, keine externe Datei).
- **Einstellungen im Profil:** Schnee an/aus und Musik an/aus (Schnee-Button nicht mehr beim Countdown).

### Misc
- Version **2.0.54**; Cache-Busting `?v=2.0.54`; Service-Worker **`wop-party-v30`**.

---

## [2.0.52] - 2026-11-30

### Neue Funktionen / Feinschliff Weihnachten
- **Countdown bis Heiligabend** auf dem Home-Screen (bis 24.12.2026).
- **Festliche Texte** (Titel, Untertitel, Lobby-Hinweis) nur bis **24.12.2026** – ab 25.12. wieder normale Texte.
- **Schnee an/aus** per Button; stärkerer Schneefall; sichtbar solange Weihnachts-Hintergrund (bis 28.12.).

### Misc
- Version **2.0.52**; `?v=2.0.52`; SW **`wop-party-v28`**.

---


## [2.0.52] - 2026-11-30

### Neue Funktionen (Weihnachten)
- **Countdown bis Heiligabend** auf dem Home-Screen (Europe/Berlin), bis inkl. 26.12. sichtbar.
- **Saisonale UI-Texte** (DE/EN/NL): Titel, Untertitel, Lobby-Hinweis, Begrüßung „Frohe Weihnachten…“ solange Weihnachts-Saison (bis 28.12.2026).
- **Schnee an/aus**: Button in der Weihnachts-Leiste; Einstellung bleibt im `localStorage` (`wop_snow_enabled_v1`).

### Misc
- Version **2.0.52**; `?v=2.0.52`; SW **`wop-party-v28`**.

---


## [2.0.51] - 2026-11-29

### Verbesserungen
- **Weihnachts-Hintergrund überall bis 28.12.2026:** Solange kein Shop-Theme aktiv ist (`theme-christmas-default`), gelten Weihnachtsfarben und Schneeflocken auch auf Freunde, Chat, Shop, Profil und anderen Vollbild-Seiten – nicht nur auf dem Home-Screen.

### Misc
- Version **2.0.51**; `?v=2.0.51`; SW **`wop-party-v27`**.

---


## [2.0.50] - 2026-11-29

### Bugfixes
- **Freunde-Seite wieder Vollbild (`css/style.css`):** Der Weihnachts-Schnee hatte `position: relative` auf `.app-page` gesetzt – dadurch wirkten Freunde/Profil/Shop wie ein kleines Overlay. App-Seiten und DM-Seiten behalten wieder `position: fixed` und decken den Bildschirm ab.

### Misc
- Version **2.0.50**; `?v=2.0.50`; SW **`wop-party-v26`**.

---


## [2.0.49] - 2026-11-29

### Verbesserungen
- **Bewegte Schneeflocken** auf dem Weihnachts-Standard-Hintergrund (`theme-christmas-default`): leichte CSS-Animation, nur bei aktivem Weihnachts-Standard, respektiert `prefers-reduced-motion`.

### Misc
- Version **2.0.49**; `?v=2.0.49`; SW **`wop-party-v25`**.

---


## [2.0.48] - 2026-11-29

### Verbesserungen
- **Theme ablegen per Tipp:** Ist ein Shop-Theme aktiv, zeigt der Button **„Ablegen (Standard)“**. Erneutes Tippen legt es ab und wechselt zum Standard-Hintergrund (saisonal Weihnachten bis 28.12.2026).

### Misc
- Version **2.0.48**; `?v=2.0.48`; SW **`wop-party-v24`**.

---


## [2.0.47] - 2026-11-29

### Neue Funktionen
- **Themes ablegen / Standard-Hintergrund (`js/app.js`, `index.html`):**
  - Im Shop-Tab Themes: Button **„Standard-Hintergrund“** – legt das ausgerüstete Shop-Theme ab und aktiviert wieder den kostenlosen Standard (inkl. saisonalem Weihnachts-Look bis 28.12.2026).
  - Freigeschaltete Themes bleiben gekauft; Buttons zeigen **Freischalten** / **Ausrüsten** / **Ausgerüstet**.
  - Auswahl wird in der Cloud gespeichert.

### Misc
- Version **2.0.47**; Cache-Busting `?v=2.0.47`; Service-Worker **`wop-party-v23`**.

---


## [2.0.46] - 2026-11-29

### Verbesserungen
- **Weihnachts-Standard-Hintergrund bis 28.12.2026 (`js/app.js`):**
  - Der kostenlose Standard-Hintergrund (`theme-default`) ist bis einschließlich **28.12.2026** (Europe/Berlin) der Weihnachts-Look (`theme-christmas-default`).
  - Ab **29.12.2026** automatisch wieder der normale Standard – **keine Shop-Themes** betroffen.
  - Tageswechsel wird geprüft, falls die App über Mitternacht offen bleibt.

### Misc
- Version **2.0.46**; Cache-Busting `?v=2.0.46`; Service-Worker **`wop-party-v22`**.

---


## [2.0.46] - 2026-11-29

### Neue Funktionen
- **Saisonaler Weihnachts-Standard-Hintergrund (`css/style.css`, `js/app.js`, `index.html`):**
  - Vom **29.11.2026 bis 02.01.2027** (5 Wochen, Europe/Berlin) ersetzt der **kostenlose Standard-Hintergrund** ein weihnachtliches Rot/Grün/Gold-Design.
  - **Shop-Themes bleiben unberührt** – nur wer den normalen Standard nutzt, sieht Weihnachten.
  - Ab dem **03.01.2027** automatisch wieder der bisherige Standard (`theme-default`).
  - In der Cloud wird weiterhin `theme-default` gespeichert (kein festes Weihnachts-Theme im Profil).

### Misc
- Version **2.0.46**; Cache-Busting `?v=2.0.46`; Service-Worker **`wop-party-v22`**.

---


## [2.0.45] - 2026-11-29

### Verbesserungen
- **Deutsche Zeit in Fehlern & Feedback (`js/app.js`, `server.js`):**
  - Fehler- und Server-Logs nutzen jetzt **Europe/Berlin** (MEZ/MESZ), z.&nbsp;B. `29.11.2026 15:03:12` statt UTC aus `toISOString()`.
  - Anzeige im Admin-Feedback (Serverfehler / Konsolenfehler) formatiert die Uhrzeit korrekt auf Deutsch.
  - Ältere ISO-Zeitstempel werden beim Anzeigen nach Berlin umgerechnet.

### Misc
- Version **2.0.45**; Cache-Busting `?v=2.0.45`; Service-Worker **`wop-party-v21`**.

---


## [2.0.44] - 2026-11-29

### Bugfixes
- **Feedback-Spam „Lobby nicht gefunden“ / WebSocket-Timeout (`js/app.js`, `js/wop-socket-client.js`, `server.js`):**
  - Beendete Lobbies (Host weg) blieben in der Session → Endlos-Reconnect mit HTTP 404 und WS-Timeouts im Feedback.
  - Bei 404 / „Lobby nicht gefunden“: Session löschen, Reconnect stoppen, `activeLobbyCode` leeren.
  - Reconnect prüft vorher per API, ob die Lobby noch existiert (max. 12 Versuche).
  - Fetch-Interceptor loggt erwartete Antworten nicht mehr als Serverfehler: Lobby-404, Register-409, Auth-401.
  - WebSocket: aggressiveres Reconnect, Connect-Error-Logs max. 1×/30s; bei Join-Fehler „nicht gefunden“ Session clearen.

### Misc
- Version **2.0.44**; Cache-Busting `?v=2.0.44`; Service-Worker **`wop-party-v20`**.

---


## [2.0.43] - 2026-11-29

### Bugfixes
- **Spiel hängt nach Start in „Warte auf Mitspieler / Aufgabe…“ (`js/app.js`):**
  - Ursache: Beim Start (`START_GAME` / `startOnlineGame`) wurden `pendingChoice`, `currentTaskText` und `currentTaskCreator` nicht geleert. Reste vom vorherigen Spiel führten sofort in den Warte-Zustand.
  - Beim Spielstart werden Zug-Felder jetzt zurückgesetzt; Host startet die UI nicht mehr doppelt.
  - `assignTaskCreator` setzt die Creator-UI lokal beim Host und broadcastet separat (Socket schließt den Sender aus).
  - Host leitet `SHOW_TASK` von Clients an alle weiter (`_fromRelay`), damit alle Clients die Aufgabe sehen.
  - `namesEqual` vergleicht zusätzlich case-insensitive.

### Misc
- Version **2.0.43**; Cache-Busting `?v=2.0.43`; Service-Worker **`wop-party-v19`**.

---


## [2.0.42] - 2026-11-29

### Neue Funktionen
- **Adventssonntag-Geschenk (`server.js`, `database.js`, `js/app.js`, `index.html`, `css/style.css`):**
  - An den **vier Adventssonntagen 2026** (29.11., 06.12., 13.12., 20.12., Zeitzone Europe/Berlin) erscheint beim ersten Login/App-Start des Tages ein weihnachtliches Popup mit Adventsspruch.
  - Bestätigung mit Button → **+20 XP** (serverseitig einmal pro Adventssonntag, Feld `adventClaimDate`).
  - Weihnachtliches Design (rot/grün/Gold, Schnee-Effekt); Texte DE/EN/NL.
  - Nur an Adventssonntagen aktiv – nicht an Werktagen.

### Misc
- Version **2.0.42**; Cache-Busting `?v=2.0.42`; Service-Worker **`wop-party-v18`**.

---


## [2.0.41] - 2026-11-28

### Bugfixes
- **IP-Tracking funktionierte nicht (Admin zeigte „keine IP“) (`server.js`, `js/app.js`):**
  - Ursache: IP wurde nur beim klassischen Login-POST gesetzt; Session-Restore über Socket `auth:identify` aktualisierte `lastIp` nicht. Zusätzlich fehlte `trust proxy` für korrekte Client-IP hinter Nginx.
  - Fix: `app.set('trust proxy', true)`; IP bei jedem `auth:identify` über Socket-Handshake/`X-Forwarded-For` speichern; neues Endpoint `POST /api/user/track-ip` wird beim App-Start/Reload und nach Identify aufgerufen.
  - Admin-UI zeigt **keine Roh-IP** mehr, sondern „IP erfasst“ und bei Übereinstimmung z. B. **„Selbe IP wie Michelle“** (Namen, keine Adresse).

### Misc
- Version **2.0.41**; Cache-Busting `?v=2.0.41`; Service-Worker **`wop-party-v17`**.

---


## [2.0.40] - 2026-11-28

### Neue Funktionen
- **Admin/Master: Verwarnen & Bannen (`server.js`, `database.js`, `js/app.js`):**
  - Im Admin-Panel pro User: **Verwarnen**, **Bannen**, **Entbannen**.
  - Verwarnungen werden mit Grund, Admin und Zeitstempel gespeichert (`warnCount` / `warnNotes`).
  - Bann sperrt Login und trennt aktive Sockets (`auth:banned`).
  - Beim Bannen wird standardmäßig auch die **letzte IP** gesperrt (`ip_bans`) – neue Registrierungen von derselben IP werden abgelehnt.
  - **IP-Tracking:** Bei Login/Registrierung wird `lastIp` gespeichert (über `X-Forwarded-For` / Proxy).
  - Admin-Liste zeigt IP, Bann-Status, Verwarnungsanzahl und **Accounts mit gleicher IP** (Same-IP-Tracking).
  - Master/Admin-Schutz: Master-Accounts und (für normale Admins) andere Admins können nicht verwarnt/gebannt werden.

### Misc
- Version **2.0.40**; Cache-Busting `?v=2.0.40`; Service-Worker **`wop-party-v16`**.

---


## [2.0.39] - 2026-11-28

### Bugfixes
- **WebSocket-Timeout auf Mobilgeräten (WOP-ERR-SOCKET / `timeout`) behoben (`server.js`, `js/wop-socket-client.js`):**
  - Server: `pingInterval` von 8s auf **25s**, `pingTimeout` von 5s auf **20s** erhöht; `connectTimeout: 20000` gesetzt. Zu aggressive Heartbeats haben auf Android (Tab im Hintergrund / kurze Netzaussetzer) zu häufigen Disconnects und `connect_error: timeout` geführt.
  - Client: `transports: ["websocket", "polling"]`, längere Reconnect-Fenster (30 Versuche, Delay max 8s), `timeout: 25000`, `secure` bei HTTPS.
  - `connect_error`-Logging nutzt jetzt `wss://` unter HTTPS (vorher fälschlich `ws://` in Diagnosen).
  - Disconnect-Handler reconnectet auch bei `ping timeout` und `transport error`.

### Misc
- Version **2.0.39** (inkl. NL-Fixes aus 2.0.38).

---


## [2.0.38] - 2026-11-28

### Bugfixes / Verbesserungen
- **Niederländische Übersetzungen vervollständigt und Fallbacks korrigiert (`js/app.js`):**
  - Zahlreiche UI-Strings in `translations.nl`, die noch auf Englisch waren (Lobby, Runde, Rad, Chat, Shop, Mini-Game, Leaderboard, Status, Feedback u. a.), auf korrektes Niederländisch gesetzt.
  - Fehlenden Key `footerDiscordHint` für NL (und EN) ergänzt.
  - Viele `currentLang === "de" ? … : …`-Fallbacks in `changeLanguage` und weiteren Stellen um NL-Zweige erweitert (Profil, Stats, Discord-Status, Buttons, Rangliste, Freunde, Chat, Status-UI).
  - `discordStatusLabel` unterstützt jetzt NL (Afwezig / Niet storen / Status onbekend).
  - `msg()`-Kommentar auf DE/EN/NL aktualisiert; NL nutzt weiterhin die vollständigen `translations.nl`-Einträge.

### Misc
- Version **2.0.38**; Cache-Busting `?v=2.0.38`; Service-Worker-Cache **`wop-party-v14`**.

---


## [2.0.37] - 2026-11-26

### New Features / Improvements
- **Niederländische Sprache (NL) hinzugefügt (`js/app.js`, `index.html`):**
  - Vollständige UI-Übersetzungen für Niederländisch (`translations.nl`) inklusive Rad-Sektoren, Auth, Lobby, Shop, Status, Feedback und Admin-Texte.
  - Sprachauswahl um Option „🇳🇱 Nederlands“ erweitert (Auth-Select und App-Select).
  - `changeLanguage` / LocalStorage akzeptieren jetzt `nl`; Legal-Footer-Labels für NL ergänzt.
  - Titel und Fallbacks angepasst, sodass Lobby starten und normales Spielen weiterhin stabil funktionieren.

### Misc
- Version **2.0.37**; Cache-Busting `?v=2.0.37`; Service-Worker-Cache **`wop-party-v13`**.

---

## [2.0.36] - 2026-11-06

### New Features / Improvements
- **Kompakter Diagnose-Hinweis im Feedback-Popup (`index.html`, `js/app.js`):**
  - Im Feedback-Eingabe-Popup für Spieler wird anstelle technischer Log-Dumps und Zähler nur noch ein dezenter Hinweis angezeigt, dass Fehler- und Systemberichte zur Fehleranalyse automatisch im Hintergrund mitgesendet werden.
  - Die konkreten Diagnosedaten (Konsolenfehler, HTTP-/Serverfehler, Stacktraces und Laufzeitfehler) werden wie gewünscht erst und ausschließlich dem Admin im Feedback-Inspektionsbereich des Admin-Panels aufgeschlüsselt dargestellt.

### Misc
- Version **2.0.36**; Cache-Busting `?v=2.0.36`; Service-Worker-Cache **`wop-party-v12`**.

---

## [2.0.35] - 2026-11-06

### Bug Fixes
- **Glücksrad-Bestätigung springt nicht mehr auf unbestätigt zurück (`js/app.js`):**
  - Ursache: `voteNextRound()` registrierte die eigene Bestätigung auf Nicht-Host-Clients nicht sofort lokal via `handleIncomingData`, sondern sendete sie nur über Socket an den Raum. Da Socket.io-Raumbroadcasts den Absender ausschließen, fehlte der eigene Name im lokalen Array `nextRoundVotedPlayers`. Sobald ein anderer Spieler bestätigte, prüfte `handleNextRoundVote` fälschlicherweise auf offene Sitze und setzte `disabled = false`.
  - Eigene Bestätigung wird in `voteNextRound()` nun sofort lokal verarbeitet (`handleIncomingData`), analog zu `voteNextTurn()`.
  - Button-Status zeigt nach Bestätigung explizit `✅ Bestätigt (Warte auf Mitspieler…)` bzw. `✅ Confirmed (Waiting for players…)`.
  - In `applyGameStateFromFirebase` werden lokale Stimmen mit eingehenden Serverdaten gemergt, um Race-Conditions bei State-Syncs zu verhindern. Auch `runWheelAnimation` und `updateLanguage` synchronisieren Zähler und Buttonstatus korrekt.

### New Features / Improvements
- **Erweiterter Force-Skip-Joker vor Aufgabenwahl & im Creator-Screen (`js/app.js`, `index.html`):**
  - Der Force-Skip-Joker kann nun vorab eingesetzt werden, **bevor** der aktive Spieler Wahrheit oder Pflicht wählt oder während der Aufgabensteller noch tippt.
  - Verhindert, dass Mitspieler eine Frage oder Aufgabe formulieren und absenden müssen, die anschließend vergeblich übersprungen wird („umsonst gestellt“).
  - Neuer Force-Skip-Button direkt im Creator-Screen (`#creator-joker-force-box`) sowie in der Wartebox für alle nicht-steuernden Mitspieler.
  - Abgestimmte Systemmeldung und Feedback-Bildschirm mit Hinweis `Vor Aufgabenwahl mit Force-Skip ausgesetzt`.
- **Umfassende Telemetrie & Fehlerdiagnose für Feedback/Bugs (`js/app.js`, `server.js`, `index.html`, `js/wop-socket-client.js`):**
  - Automatische Erfassung von Konsolenfehlern (`console.error`), HTTP-/Netzwerkfehlern (Fetch/REST/WebSocket) und Server-Errors im 30-Elemente-Ringpuffer.
  - Backend-Fehlerpuffer in `server.js` (bis zu 50 Serverfehler) korreliert serverseitig aufgetretene 4xx/5xx-Fehler anhand von Benutzer-E-Mail und Zeitfenster bei `POST /api/feedback`.
  - Erweiterte Heuristik `analyzeBugReport`: Bestimmt den Fehlerbereich und Error-Code (`WOP-ERR-*`) nun kombiniert aus Beschreibung, Konsolenfehlern, Serverfehlern und Runtime-Exceptions.
  - Live-Diagnosevorschau im Feedback-Modal (`#feedback-diagnostics-box`) mit einklappbaren Details vor dem Absenden.
  - Vollständige Anzeige aller erfassten Konsolen- und Serverfehler mit Zeitstempel, HTTP-Status, URL, Meldung und Stacktrace in den Details der Feedback-Liste im Admin-Bereich (`renderAdminFeedbackList`).

### Misc
- Versionsnummer auf **2.0.35** angehoben; Cache-Busting `?v=2.0.35`; Service-Worker-Cache **`wop-party-v11`**.

---

## [2.0.34] - 2026-11-06

### Bug Fixes
- **Gekickte Spieler zurück zum Startbildschirm (`js/app.js`):**
  - `closeRoundStatsModal` behandelte nur `"leave"` und `"leak"` – **`"kick"`** fehlte, daher blieben Gekickte nach dem Stats-Dialog oft in der Runden-UI hängen.
  - Admin/Master-Kick setzt jetzt `_roundStatsPendingAction = "kick"` und nach „OK“ auf der Runden-Statistik läuft `kickEliminatedPlayerToSetup()` (Setup/Startbild wie bei Leak).
- **Admin/Master sehen alle Lobby-Spieler inkl. Pass-&-Play (`js/app.js`):**
  - Kick-/Leak-Auswahl listet aktive Spieler **inklusive lokaler Sitze** (mit Geräte-/Owner-Hinweis).
  - Namenssuche strippt optionale `[…]`-Zusätze und matcht Display-Namen.
  - Beim Anwenden des Lobby-States behalten Admin/Master (auch als Zuschauer) bekannte `isLocal`-Sitze, damit Pass-&-Play-Namen nicht verschwinden.

### Misc
- Version **2.0.34**; Cache-Busting `?v=2.0.34`; Service-Worker **`wop-party-v10`**.

---

## [2.0.33] - 2026-11-06

### New Features / Improvements
- **Kick-Texte klar von Leak getrennt (`js/app.js`):**
  - System-Chat bei Admin/Master-Kick: „wurde von Admin/Master/Moderation wegen eines Regelverstoßes aus der Runde entfernt (kein Leak)“.
  - Runden-Statistik und Alert für den betroffenen Spieler: Entfernung wegen Regelverstoß, **kein** Leak-Ausscheiden; Tages-Streak bleibt erhalten.
  - Leak-Formulierungen unverändert für den echten Leak-Flow.
- **Admin/Master-Zuschauer bei laufender Runde (`js/app.js`, `server.js`):**
  - Beitritt als Zuschauer nutzt Socket-`lobby:join` mit Callback sowie `/api/lobby/:code` mit einheitlichem `hostEmail`.
  - Kein pauschales „Lobbycode nicht gefunden“, wenn die Lobby auf dem Server oder per Socket aktiv ist – auch mitten in der Runde.
  - Host-E-Mail-Fallbacks (API, Socket, Firestore) und Platzhalter nur für Zuschauer, damit State geladen werden kann.

### Misc
- Versionsnummer auf **2.0.33** angehoben; Cache-Busting `?v=2.0.33`; Service-Worker-Cache **`wop-party-v9`**.

---

## [2.0.32] - 2026-11-06

### Bug Fixes
- **Erfolge-Zähler zeigt weiterhin 19/20 statt 26 (`js/app.js`, `index.html`, `sw.js`):**
  - Ursache: Der Katalog enthielt bereits 26 Erfolge (inkl. Platin), Clients luden aber noch eine gecachte `app.js` unter `?v=2.0.30` bzw. Service-Worker-Cache `wop-party-v7`.
  - Cache-Busting in `index.html` auf **`?v=2.0.32`** angehoben (`app.js`, `wop-socket-client.js`, `style.css`, `sileo-bundle.js/css`).
  - Service-Worker-Cache von `wop-party-v7` auf **`wop-party-v8`** angehoben; alte Caches werden beim Activate verworfen.
  - `toggleBadgeShowcase()` ruft `renderBadgeShowcase()` nun **immer** auf (auch beim Zuklappen), damit der Kopfzeilen-Zähler (z. B. `19 / 26`) zuverlässig dem Katalog entspricht und nicht an einem veralteten Wert hängen bleibt.

### Misc
- Versionsnummer auf **2.0.32** angehoben.

---

## [2.0.31] - 2026-11-06

### New Features
- **Unsichtbarer Zuschauer-Modus für Admin/Master (`regelwerk.html`):**
  - Regelwerk präzisiert: Nur Accounts mit Rolle Admin oder Master können über „Als Zuschauer beitreten“ einer Lobby beitreten.
  - Zuschauer haben keinen eigenen Zug, nehmen nicht an Abstimmungen teil und erhalten keine Coins/XP aus Zügen.
  - Der Beitritt ist **unsichtbar**: Andere Spieler sehen weder Eintrag in der Spielerliste noch eine Benachrichtigung. Nur der Admin/Master selbst sieht den Badge „👁️ ZUSCHAUER“.
  - Kick-Rechte bleiben im unsichtbaren Zuschauer-Modus erhalten, ohne die Anwesenheit zu verraten.
  - Rollen-Tabelle und Abschnitte Lobby/Ausscheiden (DE + EN) entsprechend angepasst.
- **Erfolge bis Platin erweitert (`js/app.js`, `regelwerk.html`):**
  - Alle Fortschritts-Reihen gehen jetzt bis **Platin** (vorher endeten die meisten bei Gold).
  - Neue Platin-Erfolge:
    - 🔥 **100 Pflichten** / 100 Dares
    - 💡 **100 Wahrheiten** / 100 Truths
    - ⚡ **Streak-Gott** / Streak God (Spiel-Streak 50)
    - 🎯 **250 Aufgaben** / 250 Tasks
    - 🏆 **Partystufe 100** / Party Level 100
    - 💰 **Coin-Imperator** / Coin Emperor (2500 Coins)
  - Einzel-Erfolge unverändert: **Erste Schritte** bleibt Bronze; **Party-Animal** bleibt Platin.
  - Gesamtzahl der Erfolge: **26** (vorher 20).
  - `getBadgeCatalog()` und `checkBadges()` freischalten die neuen Stufen automatisch beim Erreichen der Ziele.
  - Regelwerk-Tabellen und Hinweise (DE + EN) an die neue Struktur angepasst; Zähler-Hinweis z. B. 26/26.

### Misc
- Versionsnummer auf **2.0.31** angehoben.

---

## [2.0.30] - 2026-11-06

### Bug Fixes
- **Pixel-perfekte vertikale Zentrierung & kompaktes Pill-Layout für Sileo Toasts auf Android & Mobile (`src/sileo-entry.js`, `js/sileo-bundle.js`):**
  - Problem behoben, bei dem der Inhalt der Toast-Benachrichtigung auf Android nach unten verschoben angezeigt wurde und oben eine störende Lücke ("Forehead-Gap") aufwies.
  - Sileo Toaster auf 42px Höhe, `autopilot: false` und nahtlose Ein-Zeilen-Pill umgestellt: Vermeidet unvollständige oder verformte 90px-Accordion-Zustände.
  - Der Toast kombiniert nun links ein elegantes lila Icon-Badge (`💬` oder `🎮`), in der Mitte Absendername in Weiß und Nachrichten-Vorschau in hellem Schiefergrau sowie rechts einen gut sichtbaren, abgerundeten „Antworten ➔“-Pill-Button.
  - Verdecktes Standard-Badge von Sileo (`[data-sileo-badge] { display: none !important; }`), wodurch das blaue Pfeil-Icon und Konflikte mit dem Text vollständig eliminiert wurden.
  - Reines Tiefschwarz (`#000000`) für Hintergrund und SVG-Canvas mit dezentem Schatten und Border (`rgba(255, 255, 255, 0.15)`).
- **Unterdrückung doppelter System-Benachrichtigungen auf iOS bei geöffneter App (`server.js`, `sw.js`, `js/app.js`):**
  - Problem behoben, bei dem auf iOS Safari / PWA beim Empfang einer Nachricht sowohl der In-App-Toast als auch ein iOS-System-Banner angezeigt wurden.
  - **Server-seitige WebPush-Sperre (`server.js`):** `isUserActiveInApp` prüft, ob für den Empfänger mindestens ein Socket aktiv und verbunden ist. Ist der Nutzer in der App aktiv, wird die WebPush-Zustellung unterdrückt, da die Nachricht latenzfrei per WebSocket (`dm:incoming`) als In-App-Toast ausgeliefert wird.
  - **Client-zu-Service-Worker Synchronisation (`js/app.js`, `sw.js`):** Kontinuierlicher Sichtbarkeits-Heartbeat via `BroadcastChannel("wop_visibility_channel")` und `postMessage`. `sw.js` unterdrückt eingehende Push-Events verlässlich, wenn der Client innerhalb der letzten 15 Sekunden aktiv war oder `clients.matchAll` sichtbare Fenster meldet.
  - Service-Worker-Cache auf `wop-party-v7` angehoben.

### Misc
- Versionsnummer auf **2.0.30** angehoben und alle Cache-Busting-Parameter aktualisiert.

---

## [2.0.29] - 2026-11-06

### New Features
- **Persistenter Seiten-State & automatische View-Wiederherstellung bei Neuladen (`js/app.js`, `index.html`):**
  - Wurde eine Unterseite (z. B. Freunde, Shop, Profil, Chat-Postfach, 1:1 Privatnachricht, Rangliste, Feedback oder Admin-Panel) geöffnet und die Seite neu geladen, wird ab sofort exakt diese Seite inklusive Unter-Tabs und Chat-Partner wiederhergestellt, anstatt immer zur Startseite zurückzufallen.
  - Dedizierter Page-State-Manager (`wop_active_page_v2` in `sessionStorage` und `localStorage`) trackt aktive Screens (`home`, `friends`, `shop`, `profile`, `messages`, `chat`, `leaderboard`, `feedback`, `admin`) sowie aktive Tabs (`tab: "online"`, `tab: "jokers"`, etc.) und Chat-Partner (`targetEmail`).
  - Schließen eines Modals oder Rückkehr per Zurück-Pfeil (`←`) setzt den Zustand sauber auf die übergeordnete Ansicht bzw. Startseite zurück.
  - Nahtlose Koexistenz mit laufenden Lobbies: Befindet sich der Nutzer in einer aktiven Spielrunde, reconnectet die Lobby im Hintergrund, während die aktive Seite im Vordergrund angezeigt bleibt.

### Misc
- Versionsnummer auf **2.0.29** angehoben und alle Cache-Busting-Parameter aktualisiert.

---

## [2.0.28] - 2026-11-06

### New Features
- **Autonomes Drehen des Glücksrads & Re-Spin-Sperre (`js/app.js`):**
  - Beim Phasenwechsel zu `wheel` dreht der Host das Glücksrad nach kurzer Übergangsverzögerung (500 ms) automatisch für alle Spieler.
  - Der Drehen-Button (`#spin-btn`) wird dauerhaft deaktiviert und signalisiert den automatischen Drehstatus (`"🎡 Glücksrad dreht sich automatisch..."`), sodass kein Spieler das Rad manuell oder mehrfach hintereinander auslösen kann.

### Bug Fixes
- **Balancierte Aufgabensteller-Zufallslogik bei mehr als 3 Spielern (`js/app.js`):**
  - Problem behoben, bei dem für Wahrheit und Pflicht häufig immer dieselben Spieler als Aufgabensteller zugewiesen wurden.
  - Einführung eines gewichteten, historienbasierten Zuweisungsverfahrens:
    - Ausschluss des vorherigen Erstellers für denselben Zielspieler (`lastCreatorForTarget`) und für dieselbe Aufgabenart (`lastCreatorByTargetAndChoice`).
    - Ausschluss des unmittelbar vorherigen globalen Erstellers (`recentTaskCreators`).
    - Gleichmäßige Aufgabenverteilung über `creatorCounts`: Bei mehreren wählbaren Spielern werden stets die Mitspieler mit den bisher wenigsten zugewiesenen Aufgaben bevorzugt (bei Gleichstand Zufallsauswahl).
    - Synchronisation des Creator-Zustands (`creatorCounts`, `lastCreatorByTargetAndChoice`) im Lobby-State-Payload.
- **Lobby-Verbleib & Reconnect-Stabilität bei App-Wechsel / Hintergrundmodus (`server.js`, `database.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - Kritisches Problem behoben, bei dem Spieler beim Minimieren der App, Sperren des Bildschirms oder Wechsel zu einer anderen App aus der Lobby flogen und nicht mehr beitreten konnten.
  - `pagehide`-Beacon unterdrückt: Wenn ein Spieler sich in einer aktiven Lobby befindet (`window.activeLobbyCode`), sendet `pagehide` keinen hart trennenden `/api/user/offline`-Request.
  - `/api/user/offline` im Backend sichert aktive Lobby-Mitglieder ab: Keine Trennung via `s.disconnect(true)` und kein Zurücksetzen von `currentLobby`, wenn der Nutzer sich in einer aktiven Lobby befindet.
  - `database.js`: `setOnlineStatus` überschreibt `currentLobby` nicht mehr mit einem leeren String, wenn kein expliziter Lobby-Parameter übergeben wurde.
  - Automatischer Socket-Reconnect bei `io server disconnect` und Reconnect-Trigger bei `visibilitychange`, `pageshow` und `focus`.
- **Zuverlässige Chat-Wiederherstellung bei Neuladen (`js/app.js`):**
  - `applyGameStateFromFirebase` stellt den Chat-Verlauf (`restoreLobbyChat`) nun auch bei laufenden Runden (`wop` und `wheel`) und Mid-Game-Joins unmittelbar wieder her.
  - Initialer Restore beim Laden der Seite (`DOMContentLoaded`) und bei `joinGame`.
- **Behebung von Button-Verschiebungen & verschwindenden Aufgaben/Status bei Orientierungswechsel und Scrollen (`js/app.js`, `css/style.css`, `index.html`):**
  - Problem behoben, bei dem beim Drehen des Smartphones (Portrait <-> Landscape) oder beim Scrollen der Status oder die aktuelle Frage/Pflicht verschwand und die Aktionsbuttons in die Mitte des Bildschirms rutschten.
  - Ursache: `applyGameStateFromFirebase` rief `updateWopTurn()` bisher nur auf, wenn `turnStateChanged` wahr war. Nach Reconnects oder State-Updates blieb der Aufgabenbereich daher unsichtbar (Höhe 0px), wodurch der Container kollabierte und Buttons nach oben in die Bildschirmmitte zogen.
  - `applyGameStateFromFirebase` ruft `updateWopTurn()` in der `wop`-Phase nun verlässlich auf und stellt die Sichtbarkeit des aktiven Tasks (`#active-task-area`), Eingabebereichs oder Wartebereichs sicher.
  - `setupCreatorUI`: Kein unbegründetes Leeren von `custom-task-input.value` bei Re-Renders.
  - CSS & Viewport: `min-height: 100dvh` auf `body`, Viewport-Meta mit `viewport-fit=cover` ergänzt.

### Misc
- Versionsnummer auf **2.0.28** angehoben und alle Cache-Busting-Parameter aktualisiert.

---

## [2.0.27] - 2026-11-05

### Bug Fixes
- **Lobby-Chat-Persistenz bei Neuladen der Seite (`server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - Chatnachrichten (öffentlich sowie privat) werden nun parallel in `sessionStorage` und `localStorage` unter `wop_lobby_chat_v1_<code.toLowerCase()>` zwischengespeichert und beim Reload (`showLobbyUI`, `startGameUI`) sofort wiederhergestellt.
  - Serverseitige Chat-Historie: `activeLobbies` speichert die letzten 100 Nachrichten und sendet sie beim Beitreten oder Reconnecten via `lobby:chat_history` automatisch an den Client.
  - Beim manuellen Verlassen der Lobby wird der lokale Chat-Speicher für diesen Raum sauber gelöscht.
- **Sofortige Offline-Erkennung & Bereinigung von Geister-Online-Status (`server.js`, `database.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - Beendete Apps (Taskmanager-Kill / Schließen): Socket.io Heartbeat-Intervalle auf `pingInterval: 8000` und `pingTimeout: 5000` optimiert, sodass tote Sockets innerhalb von 8–13 Sekunden verlässlich getrennt werden.
  - `pagehide`-Offline-Beacon: Beim Schließen des Tabs oder App-Wechsel wird via `navigator.sendBeacon('/api/user/offline')` ein sofortiger Offline-Status gemeldet.
  - Kritischer Fehler in `/api/user/profile` behoben: Der statische Datenbank-Wert `Boolean(user.isOnline)` wurde zuvor fälschlicherweise geleakt (`userSockets.has(user.email) || Boolean(...)`). Der Status spiegelt nun strikt die tatsächliche Live-Verbindung wider.
  - `formatLastOnline`-Korrektur in `js/app.js`: Offline-Nutzer wurden zuvor durch `ONLINE_TIMEOUT_MS` (2,5 Min.) fälschlicherweise als "Jetzt online" gerendert. Wenn das Online-Flag false ist, wird der Nutzer nun sofort als offline mit genauer Verweildauer ("Zuletzt online: vor X Min.") dargestellt.
  - Periodischer Server-Sweep (alle 15 Sek.) bereinigt zombifizierte Sockets und sendet `social:presence`-Broadcasts.
  - Server-Startup-Reset: Bei Initialisierung der SQLite-Datenbank werden alle Nutzer auf `isOnline = 0, currentLobby = ''` zurückgesetzt.

### Misc
- Versionsnummer auf **2.0.27** angehoben und alle Cache-Busting-Parameter aktualisiert.

---

## [2.0.26] - 2026-11-05

### New Features
- **Strikt alternierende Aufgabenstellung bei 3 Spielern (`js/app.js`):**
  - In Lobbies mit 3 aktiven Spielern stellen die beiden verbleibenden Spieler die Fragen oder Pflichten für den aktuell aktiven Spieler nun streng abwechselnd: Hat in Runde N Mitspieler A für den Zielspieler die Aufgabe gestellt, ist in Runde N+1 zwingend Mitspieler B an der Reihe.
  - Niemand wird mehr durch reinen Zufallsentscheid übergangen oder mehrfach hintereinander gewählt; jeder Spieler beantwortet und stellt in jedem Durchgang genau eine Aufgabe.
  - Zustandsüberwachung via `lastCreatorForTarget`: Der Wechsel-Status wird persistent im Lobby-Payload festgehalten und über `applyGameStateFromFirebase` für alle Clients synchronisiert.

### Misc
- Versionsnummer auf **2.0.26** angehoben und alle Cache-Busting-Parameter aktualisiert.

---

## [2.0.25] - 2026-11-05

### Bug Fixes
- **ReferenceError `dbRun is not defined` bei Lobby-Operationen behoben (`server.js`, `database.js`):**
  - Fehlende Importe behoben: `dbRun`, `dbGet` und `dbAll` wurden aus `./database.js` in `server.js` importiert, wodurch der Laufzeitfehler `ReferenceError: dbRun is not defined` bei `lobby:create` (Host-Initialisierung), `lobby:join` (Mitspieler-Beitritt) und `lobby:leave` (Lobby-Verlassen/Schließen) vollständig behoben wurde.
  - Saubere Datenkapselung (DRY & Modulare Architektur): Dedizierte Datenbank-Hilfsfunktionen `setUserCurrentLobby(email, lobbyCode)` und `clearLobbyForUsers(lobbyCode)` in `database.js` implementiert und in den Socket.io-Lobby-Handlern von `server.js` angebunden.
  - Automatisierte Socket- und SQLite-Integrationstests verifizieren den fehlerfreien Lifecycle von Lobbies (Erstellen, Beitreten, Verlassen, Host-Exit).

### Misc
- Versionsnummer auf **2.0.25** angehoben und alle Cache-Busting-Parameter aktualisiert.

---

## [2.0.24] - 2026-11-05

### Bug Fixes
- **Sileo Toast vertikale Ausrichtung auf Android & iOS behoben (`src/sileo-entry.js`, `js/sileo-bundle.js`, `js/sileo-bundle.css`):**
  - Vertikaler Versatz nach unten ("Forehead Gap") auf Android-Geräten restlos beseitigt: Durch strikte CSS-Regeln (`height: var(--sileo-height, 40px) !important; top: 0 !important; bottom: auto !important; line-height: 1 !important; display: flex !important; align-items: center !important`) sind Header, Badge und Titel mathematisch exakt auf der Y=20px Mittellinie des SVG-Pills zentriert.
  - SVG-Baseline-Descent Shift behoben: `[data-sileo-canvas]` mit `line-height: 0` und `<svg data-sileo-svg>` mit `display: block; vertical-align: top` verhindern Browser-Baseline-Verschiebungen in Chromium- und WebKit-Engines.
  - Integrierter "Antworten"-Button (`.sileo-reply-pill`): Der Antworten-Button wird als abgerundetes violettes Pill-Badge direkt im Header neben dem Namen gerendert und berechnet dynamisch die Toast-Pill-Breite mit.
  - Tiefschwarzer Hintergrund (`#000000`) für alle Shapes beibehalten mit edlem Drop-Shadow.
  - Universeller Klick-Handler: Klicks auf den Antworten-Button oder den gesamten Toast öffnen sofort den privaten Chat mit dem Absender.
- **Unterdrückung doppelter System-Benachrichtigungen auf iOS (`server.js`, `sw.js`, `js/wop-socket-client.js`):**
  - Serverseitiger Aktivitäts-Check in `isUserActiveInApp` verifiziert via Socket-Instanz (`io.sockets.sockets.get(sId)?.connected`), ob der Empfänger die App im Vordergrund geöffnet hat.
  - Ist der Empfänger in der App aktiv, wird der Web-Push via Apple APNs vollständig unterdrückt, sodass ausschließlich der flüssige Sileo-In-App-Toast angezeigt wird und kein störendes OS-System-Banner über der App erscheint.
  - Automatischer Heartbeat im WebSocket-Client (`user:heartbeat` alle 25 Sekunden) stellt sicher, dass der Aktivitätsstatus des Nutzers auf dem Server unterbrechungsfrei aktuell bleibt.

### Misc
- Versionsnummer auf **2.0.24** angehoben und alle Cache-Busting-Parameter aktualisiert.

---

## [2.0.23] - 2026-11-05

### Bug Fixes
- **Lobby-Beitritt & Host-Sync stabilisiert (`js/app.js`, `server.js`):**
  - Kritischen Bug in `showLobbyUI` behoben: Beitretende Clients sendeten beim Öffnen der Lobby fälschlicherweise `lobby:create`, wodurch bestehende Lobbies auf dem Server überschrieben und Spieler sofort wieder herausgeworfen wurden. `lobby:create` wird nun strikt nur noch vom Host ausgeführt.
  - Case-Insensitive Lobby-Code-Prüfung (`normalizeLobbyCode`) in `startHostFirestoreLobby` und `startClientFirestoreLobby` implementiert, um Abweichungen durch Groß-/Kleinschreibung zu eliminieren.
  - Spieler-Preservation: `startHostFirestoreLobby` behält bereits beigetretene Spieler auch im Pre-Game-Zustand (`!gameStarted`) bei und droppt sie nicht mehr bei asynchronen Firestore-Snapshots.
- **Automatisches Schließen von Lobbies beim Verlassen des Hosts (`server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - Wenn der Host eine Lobby verlässt (`lobby:leave` mit `isHost: true` oder Host-E-Mail), wird die gesamte Lobby geschlossen, mit `lobby:closed` an alle Teilnehmer signalisiert und aus dem Arbeitsspeicher sowie SQLite bereinigt.
  - Verbleibende Clients erhalten einen Hinweis und werden sauber zur Spielauswahl zurückgeführt.
- **Flackern der Freundesliste behoben (`js/app.js`):**
  - `renderFriendsList` überschreibt `container.innerHTML` bei Re-Renders nicht mehr vorab mit `"Lade Freunde..."`, sondern tauscht die DOM-Knoten erst aus, wenn die Daten vorliegen.
  - Nutzung des optimierten Backend-Endpoints `/api/social/friends?email=...` (Single-Query mit Socket-Presence) statt N sequentieller `getUserProfile`-Aufrufe.
  - Debouncing für Live-Presence-Events (`wop:presence`) hinzugefügt.
- **Echtzeit-Synchronisation der Lobby-Anzeige im Admin-Panel (`server.js`, `js/app.js`):**
  - Neuer Server-Helper `findLiveLobbyForUser` gleicht die aktive Lobby direkt mit der In-Memory-Map `activeLobbies` ab, sodass der im Admin-Panel angezeigte Lobby-Code immer absolut synchron mit dem tatsächlichen Spielzustand ist.
  - Bei `wop:presence` wird die Admin-Benutzerliste bei geöffnetem Modal automatisch debounced und flackerfrei aktualisiert.

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.23** angehoben.

---

## [2.0.22] - 2026-11-05

### Bug Fixes
- **Kontolöschung für Administratoren und Master wiederhergestellt (`server.js`, `js/app.js`, `js/wop-socket-client.js`, `database.js`):**
  - Autorisierungslogik in `DELETE /api/admin/user` grundlegend korrigiert: Vorher blockierte ein zu strikter Check (`!isMasterEmail(requester)`) ausnahmslos alle Administratoren sowie Master-Accounts, deren E-Mail nicht in der statischen `MASTER_EMAILS`-Liste stand.
  - Rollenhierarchie implementiert: Master-Accounts dürfen alle Konten (außer unveränderliche feste Master-Accounts) löschen; Administratoren dürfen reguläre Nutzer und Moderatoren löschen (jedoch keine anderen Admins oder Master).
  - Eigenkontolöschung (`deleteOwnAccount`) freigegeben: Authentifizierte Nutzer dürfen ihr eigenes Konto über die API eigenständig löschen.
  - Vollständige Kaskadierung in `database.js`: Beim Löschen eines Nutzers werden nun auch `push_subscriptions` und gehostete Lobbies (`lobbies`) rückstandslos bereinigt.
  - Sofortiger Sitzungsabbruch: Aktive WebSocket-Verbindungen des gelöschten Benutzers werden mit dem Event `auth:deleted` sofort serverseitig getrennt und sein Präsenzstatus aktualisiert.
  - Client-Fehlerbehandlung: `DocumentReference.prototype.delete` und `deleteUser` prüfen nun HTTP-Statuscodes und melden Fehler transparent im Frontend zurück.

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.22** angehoben.

---

## [2.0.21] - 2026-11-05

### Bug Fixes
- **Robuster E-Mail-Versand mit Direct-TLS SMTPS Fallback (`server.js`):**
  - Implementierung eines nativen Node.js `tls`-SMTP-Clients auf Port 465, der vollkommen ohne externe npm-Pakete auskommt.
  - Automatischer Fallback auf Direct-TLS, falls `nodemailer` auf dem Server nicht in `node_modules` installiert ist.
  - Auto-Korrektur für Bash-Variablen-Ersetzung: Verhindert Authentifizierungsfehler, falls beim Erstellen der `.env` das Zeichen `$6` als leere Shell-Variable interpretiert wurde (`F44l6ee` → `F44l$66ee`).
  - `.env`-Pfade werden nun absolut zur Server-Datei aufgelöst, um PM2-Startprobleme bei abweichendem Arbeitsverzeichnis zu verhindern.
  - Anleitung für Lina um `npm install` ergänzt.

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.21** angehoben.

---

## [2.0.20] - 2026-11-05

### Bug Fixes
- **Automatischer Online-Status beim App-Start (`server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - Beim Trennen einer Verbindung (z. B. Standby/Schließen) wird `presenceStatus` in SQLite nicht mehr mit `offline` überschrieben. Dadurch bleibt die Nutzer-Präferenz erhalten.
  - Beim Öffnen der App bzw. beim WebSocket-Connect (`auth:identify`) setzt sich der Status automatisch auf `online` (außer bei explizit gewähltem `dnd`).
  - `loadUserDataFromCloud()` und `wop:presence` überschreiben den lokalen Status nicht mehr fälschlicherweise auf `offline`, wenn die App aktiv im Vordergrund läuft.
- **Verhinderung doppelter Chat-Nachrichten in der Lobby (`js/wop-socket-client.js`, `js/app.js`):**
  - Doppelte Event-Verarbeitung behoben: `socket.on("lobby:data")` leitet nun exklusiv an `window.handleIncomingData` weiter und triggert nicht mehr parallel den Snapshot-Listener `listeners.lobbyHost`.
  - Nachrichten-Deduplizierung per eindeutiger ID (`chatSeenIds`) und case-insensitivem Namensabgleich (`namesEqual`) verhindert jegliches doppeltes Rendern.
- **Schutz vor unbeabsichtigtem Rausfliegen von Spielern (`server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - `startHostFirestoreLobby` behält während einer laufenden Runde (`gameStarted === true`) alle bestehenden Mitspieler im Zustand und droppt diese nicht mehr bei temporären Snapshot-Lücken.
  - Veralteter PeerJS-Check (`!hostConnection || !hostConnection.open`) bei Sichtbarkeitswechseln entfernt, welcher zuvor bei jedem App-/Tab-Wechsel fälschlicherweise `scheduleLobbyReconnect` auslöste.
  - Beim Wiederverbinden des WebSockets (`socket.on("connect")`) tritt der Client der aktiven Lobby automatisch wieder bei (`lobby:join`).
  - Kicking/Elimination-Schutz: Ausgeschiedene oder gekickte Spieler können nicht mehr in der Lobby chatten (`sendChatMessage` und Server `lobby:data` prüfen Berechtigung), und `kickEliminatedPlayerToSetup` trennt die Socket-Lobby-Verbindung sauber via `lobby:leave`.

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.20** angehoben.

---

## [2.0.19] - 2026-11-05

### Bug Fixes
- **Lobby-Einladungen (`server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - Fehlende Absender-E-Mail (`fromEmail`) in `sendGameInvite` behoben, wodurch der Server-Endpoint `/api/social/invite` zuvor mit HTTP 400 abbrach.
  - Client-Adapter wirft nun bei Fehlern kontrollierte Exceptions, statt ungültige Einladungs-IDs zu fingieren.
  - Server prüft nun gezielt auf den Status `dnd` (Bitte nicht stören) und blockiert Einladungen nicht mehr fälschlicherweise bei kurzzeitigen Socket-Neuverbindungen.
  - Eingehende Einladungen lösen nun sowohl das Einladungs-Modal als auch einen interaktiven Sileo-Toast mit direktem „Beitreten“-Button aus.
  - Wenn der Empfänger nicht im Vordergrund aktiv ist, wird zusätzlich ein Web-Push mit Tag `invite-{id}` ausgelöst.
- **Lobby-Beitritt per Code & Host-Ermittlung (`js/app.js`, `js/wop-socket-client.js`):**
  - Direkte Abfrage des Endpoints `/api/lobby/:code` in `joinGame` integriert, wodurch die Host-E-Mail zuverlässig aus dem Server-/SQLite-Zustand bezogen wird.
  - `CollectionReference.prototype.get` im Socket-Client unterstützt nun Filterabfragen nach `currentLobby` und liefert korrekte Dokumentenschnappschüsse für Host und Mitspieler.
  - `DocumentReference.prototype.get` für `lobbies` führt Spielzustand (`state`) und Metadaten (`hostEmail`, `players`) zusammen.
  - `socket.on("lobby:players_updated")` aktualisiert nun sofort die Spielerliste im laufenden Spiel über `handleIncomingData({ type: "UPDATE_PLAYERS" })`.
- **E-Mail-Verifikation & SMTP-Zustellung (`server.js`, `package.json`):**
  - Abhängigkeit `nodemailer` in `package.json` ergänzt und registriert.
  - Automatische SSL-Aktivierung (`secure: true`) für Port 465 implementiert.
  - Unterstützung für Netcup SMTP (`mxe8db.netcup.net:465`) mit TLS-Konfiguration und formatierter Absenderadresse.
- **Benachrichtigungen & Sileo Toast UX (`src/sileo-entry.js`, `server.js`, `js/wop-socket-client.js`):**
  - Doppelte Benachrichtigungen auf iOS behoben: Web-Push wird vom Server unterdrückt, solange eine aktive WebSocket-Verbindung für den Nutzer besteht.
  - Sileo Toast Titel-Berechnung korrigiert: String-basierte Titel verhindern das fehlerhafte Abschneiden und die Verschiebung der schwarzen Toast-Pill auf hochauflösenden Android-Displays.
  - Automatisches Öffnen des Chats beim Antippen des Sileo Toasts oder des Antwort-Buttons.

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.19** angehoben.

---

## [2.0.18] - 2026-11-05

### Fixes
- **Erfolge:** Wieder die klassischen, erreichbaren Namen (Erste Schritte, 10/25/50 Pflichten, Wahrheiten, Streaks, Aufgaben, Partystufe, Coins, Party-Animal). Ribbon-UI und Stufen bleiben. Ziele sind spielbar (nicht unerreichbar).

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.18** angehoben.

---

## [2.0.17] - 2026-11-05

### Fixes / UX
- **E-Mail-Code nur per Mail:** Bestätigungscode wird **nicht** in der App angezeigt. Nur „Code an deine E-Mail gesendet“. Erneut senden ebenfalls nur per Mail (SMTP erforderlich).
- **Online-Status im Profil:** Pill zeigt den aktuellen Status (Online / Abwesend / Bitte nicht stören / Offline), Auswahl bleibt aktiv und wird lokal gespeichert.
- **Erfolge (Ribbon-UI):** Trophäen-Grid standardmäßig eingeklappt, öffnen per Button, Klick zeigt Fortschritt bis zur Freischaltung (Bronze / Silber / Gold / Platin).

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.17** angehoben.

---

## [2.0.16] - 2026-11-05

### New Features
- **Erfolge / Badges mit Stufen (Bronze → Silber → Gold → Platin) (`js/app.js`, `css/style.css`):**
  - Badges haben eine Stufe und farbige Hervorhebung.
  - Klick auf einen Erfolg öffnet ein Detail-Overlay mit Fortschrittsbalken und Hinweis zur nächsten Stufe.
- **Kompakter Online-Status-Pill (`index.html`, `css/style.css`, `js/app.js`):**
  - Status-Auswahl als kleines Pill-Dropdown (Dot + Label + Chevron) statt großem 2×2-Grid.
  - Ausgewählter Status bleibt sichtbar und aktiv, bis man ihn ändert.
- **Echte E-Mail-Pflicht + Bestätigungscode (`server.js`, `database.js`, `js/app.js`):**
  - Registrierung nur mit gültiger E-Mail (Format-Check).
  - Wegwerf-/Spaß-Domains werden blockiert.
  - Domain muss existieren (MX-/DNS-Prüfung) – fiktive Adressen werden abgelehnt.
  - Neuer Account erhält 6-stelligen Bestätigungscode (30 Min. gültig); Login erst nach Bestätigung.
  - Endpoints: `POST /api/auth/verify-email`, `POST /api/auth/resend-code`.
  - Bestehende Accounts bleiben verifiziert (Migration `emailVerified DEFAULT 1`).
  - Optional SMTP (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`).

### UX
- Badge-Tiles klickbar und mit Tier-Label; Profile zeigt „Erfolge“-Gesamtzahl.
- Presence-Pill schließt sich nach Auswahl und bei Klick außerhalb.
- Verifizierungs-Overlay nach Registrierung bzw. Login ohne bestätigte E-Mail.

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.16** angehoben.

---

## [2.0.15] - 2026-11-05

### UX
- **Online-Status UI vollständig DE/EN (`js/app.js`):**
  - Titel, Beschreibung, Button-Labels (Online / Abwesend / Bitte nicht stören / Offline) und Hinweistexte folgen der Sprachwahl.
  - Beim Umschalten Deutsch ↔ English werden alle Presence-Texte aktualisiert (kein gemischter DE/EN-Text mehr).

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.15** angehoben.

---

## [2.0.14] - 2026-11-05

### New Features
- **Erweiterter Online-Status (Presence) im Profil (`index.html`, `js/app.js`, `server.js`, `database.js`):**
  - Neuer Status: **Online**, **Abwesend**, **Bitte nicht stören**, **Offline** (im Profil wählbar).
  - Status wird live per WebSocket (`social:presence` / `user:setPresence`) und `PUT /api/user/presence` verteilt.
  - Neues DB-Feld `presenceStatus` (Migration per `ALTER TABLE`).
- **Sofortiges Offline beim Disconnect (`server.js`):**
  - Beim letzten Socket-Disconnect wird der Nutzer **sofort** als offline markiert und an alle Clients gesendet (keine 5‑Sekunden-Grace-Period mehr) – analog zum Chat-Verhalten.
- **Einladungs-Regeln nach Status (`server.js`, `js/app.js`):**
  - Spieleinladungen nur an Status **Online** oder **Abwesend**.
  - Bei **Bitte nicht stören** und **Offline** werden Einladungen serverseitig und clientseitig blockiert.

### UX
- **Discord-Support-Karte Layout (`index.html`, `css/style.css`):**
  - Text „Fragen zum Spiel? Schreib mir auf Discord.“ steht oberhalb des Status-Badges (nicht mehr gequetscht daneben).
  - Status-Badge und Button klar gestapelt (`.discord-contact-card--stacked`).

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.14** angehoben.

---

## [2.0.13] - 2026-11-05

### Bug Fixes
- **Chat-Nachrichten bleiben nach Reload erhalten (`js/app.js`, `js/wop-socket-client.js`, `database.js`):**
  - `sendDirectMessage` speichert Nachrichten verbindlich über `POST /api/dm/send` in SQLite und prüft `res.ok` (kein stiller Erfolg mehr nur im lokalen Cache).
  - Nach dem Neuladen der App/Website lädt `loadDmThread` die Historie zuverlässig über `/api/dm/history` (bis 100 Nachrichten).
  - `getDirectMessages` holt die neuesten Nachrichten korrekt (`ORDER BY datetime(createdAt) DESC` + anschließende aufsteigende Sortierung).
  - WebSocket-Handler `dm:incoming` aktualisiert offenen Thread, Badge und Inbox; doppelte Anzeige wird über `dmSeenIds` verhindert.
  - `CollectionReference.add` für `directMessages` wirft bei API-Fehler statt eine Fake-ID zurückzugeben.

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.13** angehoben.

---

## [2.0.12] - 2026-11-05

### New Features
- **Vollständiger englischer Changelog (`docs/CHANGELOG.en.md`, `changelog.html`):**
  - Bei Sprachwahl **English** wird der komplette Changelog aus `docs/CHANGELOG.en.md` geladen – alle Versionen vollständig übersetzt, nicht nur eine Zusammenfassung.
  - Bei **Deutsch** weiterhin `docs/CHANGELOG.md`.
  - Umschalter und UI wie bei Regelwerk / Impressum (Titel, Footer, Ladehinweis, Versions-Badge).

### UX
- **Footer-Link „Changelog“ statt Versionszahl (`index.html`):**
  - Im Legal-Footer und im Login-Modal lautet der Link-Text **Changelog** (keine Versionsnummer mehr im Link).
  - Die aktuelle Version bleibt nur im Badge oben auf der Changelog-Seite sichtbar (z. B. „Aktuell: v2.0.12“).
  - DE/EN-Labels für den Link gemeinsam mit Regelwerk, Impressum und Datenschutz.

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.12** angehoben.

---

## [2.0.11] - 2026-11-05

### New Features
- **Sprachumschalter Deutsch / English auf der Changelog-Seite (`changelog.html`):**
  - Gleicher Umschalter-Stil wie bei Regelwerk und Impressum (🇩🇪 Deutsch / 🇬🇧 English).
  - UI-Texte (Titel, Untertitel, Zurück-Link, Footer-Links, Ladehinweis, Versions-Badge) werden vollständig übersetzt.
  - Englisch lädt den **kompletten** englischen Changelog aus `docs/CHANGELOG.en.md` (alle Versionen vollständig übersetzt, nicht nur eine Zusammenfassung).
  - Sprachwahl wird in `localStorage` (`wop_changelog_lang`) gespeichert und orientiert sich sonst an der App-Sprache bzw. Browser-Sprache.

### UX
- **Footer-Link zeigt „Changelog“ statt der Versionsnummer (`index.html`):**
  - Im Legal-Footer und im Login-Modal lautet der Link-Text **Changelog** (keine Versionszahl mehr im Link).
  - Die aktuelle Version bleibt nur im Versions-Badge oben auf der Changelog-Seite sichtbar (z. B. „Aktuell: v2.0.11“).
  - DE/EN-Umschaltung der Footer-/Login-Labels gemeinsam mit Regelwerk, Impressum und Datenschutz.

### Misc
- Versionsnummer und Cache-Busting-Query-Parameter auf **2.0.11** angehoben.

---

## [2.0.10] - 2026-11-05

### New Features
- **Versions-Link im Spiel-Footer (`index.html`, `changelog.html`):**
  - Im unteren Legal-Footer (neben Regelwerk · Impressum · Datenschutz) erscheint nun die klickbare Versionsnummer **2.0.10**.
  - Klick auf **2.0.10** öffnet `changelog.html`, die den Inhalt von `docs/CHANGELOG.md` im gleichen Glassmorphism-/Dark-Theme-Stil wie Regelwerk, Impressum und Datenschutz darstellt.
  - Auch im Login-/Registrierungs-Modal wurde die Versionsnummer **2.0.10** als Link ergänzt, damit der Changelog vor dem Einloggen erreichbar ist.
  - Cache-Busting-Query-Parameter auf 2.0.10 angehoben.

### UX
- **Redundanten Changelog-Link auf der Changelog-Seite entfernt (`changelog.html`):**
  - Im Footer von `changelog.html` erscheint nicht mehr der Link „Changelog“, da man sich bereits auf dieser Seite befindet.
  - Footer dort: **Spiel · Regelwerk · Impressum · Datenschutz**.

---

## [2.0.9] - 2026-11-05 (Branch: `feat/ws-server`)

### New Features
- **Master kann Master-Rollen vergeben (`js/app.js`, `server.js`):**
  - Im Admin-Panel erscheint für Accounts mit Rolle `master` im Rollen-Dropdown zusätzlich die Option **Master** (neben User, Mod und Admin).
  - `changeUserRole` erlaubt das Setzen von `role: "master"` ausschließlich, wenn der ausführende Nutzer selbst `master` ist; Admin und Moderator behalten ihre bisherigen Rechte unverändert (nur User / Mod / Admin).
  - Feste Master-Accounts aus `MASTER_EMAILS` (z. B. `master@vibe.party`, `christian.heinrich@omoflow.de`) bleiben unveränderlich und können weder herabgestuft noch gelöscht werden.
  - Vom Master vergebene Master-Rollen an andere E-Mails können vom Master später wieder geändert oder entzogen werden.

### Bug Fixes
- **Server-seitige Absicherung der Rollenvergabe (`server.js`):**
  - `PUT /api/admin/user/role` prüft nun strikt: feste Master-E-Mails sind gesperrt; nur ein Master-Requester darf `master` setzen; Admins sind auf `user` / `moderator` / `admin` beschränkt.
  - Verhindert, dass über den API-Fallback eine Master-Rolle von Nicht-Masters vergeben werden konnte.

---

## [2.0.8] - 2026-11-05 (Branch: `feat/ws-server`)

### New Features
- **Direkter Antworten-Button in der Toast-Pill (`src/sileo-entry.js`, `js/sileo-bundle.js`):**
  - Ein kompakter, violetter „Antworten“-Button (`.sileo-reply-btn`) wird nun direkt im Titel-Kopf der Pill gerendert, sodass der Empfänger sofort und ohne manuelles Aufklappen des Toasts mit einem Klick in den Chat wechseln kann.

### Bug Fixes
- **Vertikale Text- & Icon-Verschiebung auf Android / Mobile behoben (`src/sileo-entry.js`, `js/sileo-bundle.js`):**
  - Globales `box-sizing: border-box !important` und Margin-Reset auf allen Elementen innerhalb von `[data-sileo-viewport]` erzwungen.
  - Das native `padding: 0.5rem` auf `[data-sileo-header]` bei `content-box` hatte zuvor den Inhalt nach unten gegen den Pill-Rand verschoben; durch feste Zentrierung (`display: flex; align-items: center; height: var(--sileo-height); padding: 0 14px`) sitzt der gesamte Inhalt nun exakt vertikal zentriert.
  - SVG-Hintergrundform (`rect` und `path`) mit `fill: #000000 !important` tiefschwarz fixiert.
- **Vollständige Unterdrückung von iOS-System-Benachrichtigungen bei aktiver App (`server.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - WebKit auf iOS führt Push-Events im Service Worker in isolierten Prozessen aus, bei denen `clients.matchAll()` stets ein leeres Array liefert und ein Apple-Zustellbanner erzwungen wird.
  - Die Unterdrückung wurde server-seitig gelöst: `js/wop-socket-client.js` meldet die App-Sichtbarkeit (`visibilitychange`) an den Server.
  - In `server.js` prüft `/api/dm/send` über `isUserActiveInApp(toEmail)`, ob der Empfänger gerade mit sichtbarer App im Vordergrund online ist. Ist dies der Fall, wird kein Web Push an APNs versendet, wodurch das System-Banner auf iOS vollständig entfällt und nur der Sileo In-App-Toast erscheint.
  - In `js/app.js` redundanten `showAppNotification`-Aufruf innerhalb von `showDmToast` entfernt.
  - Service Worker Cache auf `wop-party-v6` angehoben.

---

## [2.0.7] - 2026-11-05 (Branch: `feat/ws-server`)

### New Features
- **Sileo Toast Tiefschwarz & Antworten-Button (`src/sileo-entry.js`, `js/sileo-bundle.js`, `js/app.js`):**
  - Toast-Hintergrund auf reines Tiefschwarz (`#000000`, SVG fill `#000000`) mit abgedunkeltem Schlagschatten umgestellt.
  - Interaktiver „Antworten“-Button (`[data-sileo-button]`) mit Gradient-Styling und Hover-Effekt integriert, der direkt den jeweiligen Privatchat mit dem Absender öffnet.
  - Klick-Handler auf der gesamten Toast-Komponente (`[data-sileo-toast]`) registriert, der den Chat auch bei Antippen des Inhalts öffnet.

### Bug Fixes
- **Unterdrückung doppelter System-Benachrichtigungen bei geöffneter App (`js/app.js`, `sw.js`):**
  - In `showDmToast` (`js/app.js`) wird `showAppNotification` nur noch ausgeführt, wenn `document.visibilityState !== "visible"` ist.
  - Im Service Worker (`sw.js`) prüft der `push`-Event-Handler via `clients.matchAll({ type: "window" })`, ob mindestens ein Client `visibilityState === "visible"` aufweist. Ist die PWA im Vordergrund aktiv, wird `self.registration.showNotification` unterdrückt, sodass ausschließlich der flüssige Sileo-In-App-Toast erscheint.
  - Service Worker Cache auf `wop-party-v5` angehoben.

---

## [2.0.6] - 2026-11-05 (Branch: `feat/ws-server`)

### New Features
- **Sileo Toast (React-basierte In-App Benachrichtigungen) (`src/sileo-entry.js`, `js/sileo-bundle.js`, `js/app.js`):**
  - Vollständige Integration der fluiden React-Toast-Komponente `sileo` mit federbasierten Spring-Physics-Animationen und dunklem Glassmorphism-Design.
  - Vorkompiliertes, autarkes Bundle (`js/sileo-bundle.js` & `js/sileo-bundle.css`) ohne CDN-Latenzen für 100% Offline-Fähigkeit in der PWA.
  - Eingehende Direktnachrichten blenden bei aktiver App sofort eine interaktive Sileo-Action-Pill am oberen Bildschirmrand ein (`💬 Name: Text...`) mit direktem „Öffnen“-Button, der nahtlos in den Chat wechselt.
  - Service Worker Precache um das Sileo-Bundle erweitert.
- **Automatisiertes SQLite-Backup-Skript (`scripts/backup-db.sh`):**
  - Konsistentes Online-Backup für SQLite im WAL-Modus (`.backup` bzw. `VACUUM INTO`) mit automatischer Gzip-Komprimierung und Rotation alter Backups (> 14 Tage).

---

## [2.0.5] - 2026-11-05 (Branch: `feat/ws-server`)

### New Features
- **Echte Web-Push-Benachrichtigungen (`server.js`, `database.js`, `sw.js` & `app.js`):**
  - Vollständige Integration des standardkonformen W3C Web-Push-Protokolls mit automatischer VAPID-Schlüsselverwaltung in SQLite (`server_settings`).
  - Neue Tabelle `push_subscriptions` zur Speicherung von Browser-Endpunkten und Verschlüsselungsschlüsseln (`p256dh`, `auth`).
  - Eingehende Direktnachrichten werden über `sendWebPushNotification` nun auch dann zuverlässig auf dem Smartphone zugestellt, wenn die App komplett geschlossen ist oder das Gerät im Standby ist.
  - Klick auf die System-Push-Benachrichtigung öffnet die PWA und navigiert direkt in den betreffenden Chat.

### Bug Fixes
- **Echtzeit-Aktualisierung von Chat-Badge & Posteingang behoben (`js/wop-socket-client.js`, `js/app.js` & `server.js`):**
  - `CollectionReference` um die fehlende Methode `orderBy` ergänzt, deren Fehlen zuvor einen `TypeError` geworfen und die Registrierung des Echtzeit-Listeners verhindert hatte.
  - Direkten WebSocket-Event-Hook auf `dm:incoming` hinzugefügt, sodass das Ungelesen-Badge (`#hud-dm-badge`) und die Liste der Konversationen sofort live aktualisiert werden, ohne dass zuvor auf das Icon geklickt werden muss.
  - `socket.join('user:<email>')` auf dem Server hinzugefügt für zuverlässige Adressierung der Benutzer-Räume.

---

## [2.0.4] - 2026-11-04 (Branch: `feat/ws-server`)

### Bug Fixes
- **Chat-Badge & Ungelesen-Zähler korrigiert (`js/app.js`, `js/wop-socket-client.js`):**
  - Das Badge am Chat-Icon in der unteren Menüleiste (`#hud-dm-badge`) spiegelt nicht mehr fälschlicherweise die Gesamtzahl der offenen Chat-Konversationen wider, sondern zählt exakt die Anzahl der tatsächlich ungelesenen Nachrichten über den dedizierten `/api/dm/unread-count` Endpunkt.
  - Sobald alle Nachrichten gelesen sind (0 ungelesen), wird das Badge am Menü-Icon vollständig ausgeblendet (`display: none`).
  - In der Chat-Übersicht (`dm-inbox-list`) zeigt jede Konversation ein separates rotes Badge mit der Anzahl der ungelesenen Nachrichten dieses spezifischen Kontakts.
  - Beim Öffnen eines Chats werden Nachrichten über `POST /api/dm/mark-read` in der SQLite-Datenbank als gelesen markiert (`read = 1`), woraufhin der Zähler der Konversation und das Menü-Badge unmittelbar verschwinden.

---

## [2.0.3] - 2026-11-04 (Branch: `feat/ws-server`)

### New Features
- **Optimierter Spiel- und Bestätigungsablauf (`js/app.js`):**
  - Wer eine Wahrheits-Antwort abgeschickt hat oder eine Pflicht als erfüllt markiert hat, muss sein eigenes Ergebnis auf dem Feedback-Bildschirm nicht mehr redundant bestätigen („Ich bestätige“ / „Weiter“).
  - Der aktive Spieler wird für die Rundenbestätigung automatisch als bereits bestätigt gewertet (`nextTurnVotedPlayers = [targetPlayer]`).
  - Der Bestätigungs-Button zeigt dem aktiven Spieler direkt `✅ Erledigt (Warte auf Mitspieler…)` an und wartet ausschließlich auf die Bestätigungen der übrigen Mitspieler, die das Ergebnis einsehen.

---

## [2.0.2] - 2026-11-04 (Branch: `feat/ws-server`)

### New Features
- **Direktnachrichten-Posteingang & Chat-Übersicht (`server.js`, `database.js` & `app.js`):**
  - Implementierung von `getDmConversations(email)` und des neuen Endpunkts `/api/dm/conversations`.
  - Der Chat-Tab zeigt ab sofort alle bisherigen und neuen Konversationen sortiert nach Datum mit Profil-Avatar, Live-Online-Status, Text-Vorschau und Ungelesen-Zähler an.
  - Chats können direkt per Klick auf die Konversation oder den „Öffnen“-Button gestartet und fortgesetzt werden.

### Bug Fixes
- **Dialog-Popup im Seitenfluss behoben (`index.html`, `css/style.css` & `js/wop-socket-client.js`):**
  - Das benutzerdefinierte Dialog-Modal (`#wop-custom-dialog-overlay`) ist standardmäßig strikt auf `display: none;` gesetzt, wodurch es nicht mehr fehlerhaft am unteren Seitenende hinter der Navigationsleiste gerendert wird.
- **Datenschutz & Impressum bereinigt (`impressum.html`):**
  - Persönlicher Discord-Profil-Link von Lina aus den Kontaktangaben im deutschen und englischen Impressum entfernt.
- **Admin-Leitfaden erweitert (`docs/ADMIN_LINA_GUIDE.md`):**
  - Anleitung für die Erstellung des Linux-Benutzers `lina` mit erzwungener Passwortänderung beim Erst-Login (`sudo passwd -e lina`).
  - Sudoers-Konfiguration mit `NOPASSWD:` für `pm2 restart wop-server`, damit Lina den Dienst passwortfrei ohne Christians Kennwort steuern kann.
  - Schritt-für-Schritt-Anleitung für SSH-Zugriff auf Android-Smartphones via Termius / JuiceSSH inkl. 1-Klick-Snippet-Automatisierung.

---

## [2.0.1] - 2026-11-04 (Branch: `feat/ws-server`)

### Bug Fixes
- **Freundschaftslisten-Synchronisation behoben (`database.js` & `wop-socket-client.js`):**
  - `getUserByEmail(email)` lädt ab sofort alle bestehenden Freundschaftsbeziehungen aus der SQLite-Tabelle `friends` und hängt sie als `friends: [...]`-Array an das User-Objekt an. Dadurch initialisiert das Frontend (`app.js`) `myFriends` korrekt.
  - `DocumentReference.set` in `wop-socket-client.js` leitet `arrayUnion` und `arrayRemove`-Operationen auf Freundschaften nun unmittelbar an die REST- und WebSocket-Endpunkte weiter.
- **Bidirektionale Freundschaftsspeicherung (`scripts/migrate-from-firebase.js` & `database.js`):**
  - Migration und Freundschaftsoperationen (`addFriendPair`) speichern Freundschaften jetzt strikt bidirektional ab (`(email, friendEmail)` sowie `(friendEmail, email)`), sodass beide Beteiligten sich gegenseitig in ihren Listen sehen.
- **Präsenz- und Zeitstempel-Erkennung korrigiert ("Noch nie online" behoben, `js/app.js`):**
  - `getLastActiveMillis` unterstützte vormals nur Firestore-Timestamp-Objekte und ignorierte SQLite-ISO/DateTime-Strings (Rückgabe von `0`). Nun werden sowohl ISO-8601-Strings als auch SQLite-Datetime-Formate sauber geparst.
  - `formatLastOnline` stuft Nutzer mit aktivem Live-Flag `isOnline` oder frischer Aktivität nun zuverlässig als "Jetzt online" ein, anstatt "Noch nie online" anzuzeigen.
- **Live-Socket-Online-Status im Admin-Panel & Spielerübersicht (`server.js`):**
  - Die Endpunkte `/api/admin/users`, `/api/user/profile` und `/api/users/online` reichern Nutzerdaten jetzt in Echtzeit mit der aktiven Socket-Map (`userSockets`) an.
  - `window.wopIdentify` triggert die Socket-Identifikation sofort beim Login, bei Registrierung sowie bei Reconnects, ohne auf einen Page-Reload angewiesen zu sein.

---

## [2.0.0] - 2026-11-04 (Branch: `feat/ws-server`)

### New Features
- **Node.js & Express Backend:** Dedizierter Backend-Dienst auf Port `3002` ersetzt die bisherige serverlose Firebase-Architektur vollständig.
- **Echtzeit-WebSockets mit Socket.io:**
  - Implementierung eines In-Memory- und Raum-basierten Event-Busses (`lobby:*`, `dm:*`, `social:*`).
  - Latenzzeiten für Lobbys, Züge, Rad-Drehungen und Chat von ~1.000–3.000 ms auf unter 15 ms gesenkt.
  - Automatisches Verbindungs- und Disconnect-Handling mit nativer Online-Präsenzerkennung ohne Heartbeat-Polling.
- **SQLite Persistenzschicht (`wop.sqlite`):**
  - Etablierung einer SQLite-Datenbank im Write-Ahead-Logging-Modus (`WAL`) für maximale Schreib-/Lese-Performance und Crash-Resistenz.
  - Tabellen für `users`, `friends`, `friend_requests`, `direct_messages`, `invites`, `feedback` und `lobbies`.
  - Vollständige Absicherung gegen SQL-Injection durch parametrisierte Prepared Statements.
- **Produktions-Deployment-Konfiguration:**
  - `nginx-wop.conf`: Vollständige Nginx Reverse-Proxy-Konfiguration für `www.wop.omoflow.de` mit WebSocket-Upgrade (`$http_upgrade`) und Let's Encrypt SSL-Support.
  - `ecosystem.config.cjs`: PM2-Konfiguration im `fork`-Modus mit Memory-Limits (`450M`) und Production-Environment-Flags.
- **Custom Design Dialog Popup:**
  - Vollständiger Ersatz aller nativen Browser-Popups (`alert` & `confirm`) durch ein animiertes, hochmodernes Glassmorphism-Design-Popup mit dynamischen Kontext-Icons.
- **Rechtliche Links auf Login-Maske:**
  - Impressum, Datenschutz und Regelwerk sind ab sofort direkt im Login-/Registrierungs-Modal vor der Authentifizierung aufrufbar.
- **Server- & Admin-Leitfaden für Lina:**
  - Detaillierte Dokumentation unter `docs/ADMIN_LINA_GUIDE.md` für Benutzerverwaltung, Berechtigungen und Server-Bedienung.

### Bug Fixes
- **Beseitigung von Firestore Quota- und Latency-Lags:** Das Schreiben von Spielaktionen in Cloud-Firestore-Dokumente (`hostMessage`, `lobbyMessage`) wurde durch native Socket.io-Raum-Broadcasts ersetzt.
- **Behebung von Geister-Online-Zuständen:** Spieler bleiben nicht länger fälschlicherweise als `isOnline: true` markiert, wenn Tabs geschlossen werden oder Verbindungen abbrechen; der Server aktualisiert den Präsenzstatus direkt über Socket-Disconnect-Hooks.
- **Verstecken der unteren Menüleiste vor dem Login:** Die Hauptmenüleiste (`#app-bottom-nav`) wird für nicht eingeloggte Nutzer ausgeblendet und erscheint erst nach erfolgreicher Authentifizierung.
- **Optimierte PWA-Ressourcennutzung:** Entfernung der schweren Firebase-Client-Bibliotheken (`firebase-app-compat.js`, `firebase-firestore-compat.js`) aus dem Frontend, wodurch Ladezeiten und Bundle-Größen signifikant reduziert werden.

