# Changelog: Waarheid of Durven Partyspel

Alle belangrijke wijzigingen aan dit project worden in dit bestand vastgelegd.

---


## [2.1.59] - 2027-01-01

### Verbeteringen & Fixes
- **Vertaal- & tekstfixes in DE, EN, NL en JA (`js/lang-ja.js`, `js/app.js`, `index.html`, `regelwerk.html`, `datenschutz.html`, `server.js`):** Formuleringen verfijnd, Japanse vertalingen verbeterd, Nederlandse typefout opgelost (`iemand wilt` → `iemand wil`), beschrijvingen van het rad en de live-vertaler bijgewerkt en **`🇯🇵 Japanese`** overal consequent in de taalkeuze gezet.
- **Japanse fallbackteksten aangevuld (`js/app.js`, `index.html`):** Ontbrekende `ja`-vertalingen toegevoegd voor live-statistieken & tooltips op het startscherm, de footerlink `Cookie設定`, ranglijsten, online spelers, vrienden & zoeken, badges, maand-/jaaroverzichten, e-mailbevestiging, verjaardag-/kerstavondmeldingen, beoordelingsvragen, emotes, thema-ontgrendeling, meldingen, chat/stickers en Kids wacht-/vertalermeldingen.
- **Opschoning bij taalwissel (`js/app.js`):** 5 ongebruikte `getElementById`-aanroepen in `changeLanguage()` verwijderd (`ui-badges-head`, `ui-mini-title`, `ui-mini-desc`, `ui-btn-players`, `ui-btn-players-label`).

### Overig
- Versie **2.1.59** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.59`; SW **`wop-party-v138`**.

---


## [2.1.58] - 2026-12-31

### Nieuwe functies
- **Japans (`ja` · 🇯🇵 Japanese) als 4e app-taal (`js/lang-ja.js`, `js/app.js`, `index.html`):** Volledige Japanse vertaling voor UI, profiel, shop, instellingen, alle wielen en kindvriendelijke Kids-modi (met automatische EN-fallback voor 100% dekking).
- **Kids Live-vertaler & Spraak/TTS (`lib/kids-translate.mjs`, `index.html`, `js/app.js`):** Live vertaling, spraakherkenning (`ja-JP`) en voorlezen ondersteunen nu ook Japans naast DE, EN en NL.
- **Subpagina’s, Cookie-consent & E-mail (`js/cookie-consent.js`, `changelog.html`, `durchschnitt.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `server.js`):** Japanse taalknop (`🇯🇵 Japanese`), `ja-JP`-opmaak, `docs/CHANGELOG.ja.md` en Japanse wachtwoordreset-e-mail toegevoegd.

### Overig
- Versie **2.1.58** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.58`; SW **`wop-party-v137`**.

---


## [2.1.57] - 2026-12-31

### Verbeteringen & Fixes
- **Rondestatistieken zonder spel-achtergrond (`css/style.css`):** `#round-stats-modal` gebruikt nu dezelfde Clear-Glass-weergave als Admin, Ranglijst & Season Pass – de spelinterface en bottom-nav worden erachter verborgen zodat alleen de bestaande achtergrond zichtbaar blijft.
- **Meer & spannendere rad-challenges in elke modus (`js/app.js`):** Elk rad in **DE, EN & NL** is uitgebreid met nieuwe uitdagingen (**+4 per modus**, **+6 in Party-Extrem 18+**), zoals 3-sec. hot seats, categorieflitsen, duels en veilige groepsopdrachten in de kindermodi.

### Overig
- Versie **2.1.57** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.57`; SW **`wop-party-v136`**.

---


## [2.1.56] - 2026-12-31

### Opgeloste bugs & Verbeteringen
- **Compacte spreekknop in Kindermodus (`css/style.css`):** `.kids-mic-btn` overschrijft nu de globale `width: 100%`-regel (`width: auto !important; flex: 0 0 auto !important;`), zodat de `🎤 Sprechen`-knop compact blijft en de bevestigingsknoppen ook op smalle schermen goed zichtbaar zijn.
- **Geen willekeurige ideeën in Party-Extrem (`js/app.js`):** De knop `#ui-task-idea-btn` is verborgen, de `party_wild`-ideeënlijsten zijn verwijderd en `fillTaskIdea()` is geblokkeerd zodat spelers alles zelf schrijven (ook opgelost dat de knop bij het openen van het invoerveld weer zichtbaar werd in `xmas_adult` / `party_wild`). Hints in DE/EN/NL bijgewerkt.

### Overig
- Versie **2.1.56** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.56`; SW **`wop-party-v135`**.

---


## [2.1.55] - 2026-12-31

### Nieuwe functies & Verbeteringen
- **Nieuwe 18+-modus „🔥🥂 Party-Extrem“ (`lib/lobby-policy.mjs`, `database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`, `tests/seasonal.test.mjs`):**
  - Het hele jaar door beschikbare modus voor volwassenen (**18+**) naast de klassieke Partymodus – beschikbaar in online lobby's, Offline Modus en de host-wachtruimte.
  - Met eigen gedurfde party-, flirt- & drankvragen, speelse 5-seconden-acteeropdrachten, eerlijke status-checks (DE/EN/NL) en een eigen 12-delig rad in warme rood/goud-stijl.
  - Livestatistieken (`party_wild`) voor de populairste modus van vandaag, speeltijdregistratie en nieuwe unit-tests.
  - **Veiligheid & Beleid:** Het bestaande inhoudsfilter (`js/content-filter.js`, `lib/content-filter.mjs`) en beide Kinder- & Familiemodi blijven volgens `AGENTS.md` volledig ongewijzigd.

### Overig
- Versie **2.1.55** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.55`; SW **`wop-party-v134`**.

---


## [2.1.54] - 2026-12-31

### Opgeloste bugs
- **Bevestiging geboortedatum in iFrames/WebViews (`js/app.js`):** Gebruikt nu de ingebouwde `customConfirm()`-dialoog in plaats van het native `confirm()`-venster, zodat eenmalig opslaan overal betrouwbaar werkt.
- **Atomische beveiliging tegen dubbel claimen (`database.js`):** `claimBirthdayReward()` controleert `birthdayClaimYear` nu direct in de SQL-`UPDATE`-voorwaarde (`changes === 0`), zodat gelijktijdige verzoeken geen dubbele beloning geven.
- **Opruimen bij uitloggen (`js/app.js`):** `logoutUser()` wist voortaan `_birthdayStatusCache`, `_birthdayDismissedInSession`, de modal, het invoerveld en de statusmelding.
- **`Escape`-toets & overlappende pop-ups (`js/app.js`):** `#birthday-modal` sluit nu met `Escape` en voorkomt overlappende terugblik-pop-ups in `checkRecapPopups()`.
- **Foutmelding & serversynchronisatie (`js/app.js`, `server.js`):** Verbindingsfouten tonen nu een duidelijke netwerkfoutmelding (DE/EN/NL) en `POST /api/user/set-birthday` geeft `claimed` en `year` direct vanaf de server terug.
- **Verjaardagsbadge & responsive weergave (`js/app.js`, `css/style.css`):** `🎂 Geburtstag {jaar}` staat nu in de badge-showcase met EN/NL-vertaling en `.birthday-modal-card` is toegevoegd aan de gedeelde `min-width: 0; max-width: 100%;`-regel.

### Overig
- Versie **2.1.54** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.54`; SW **`wop-party-v133`**.

---


## [2.1.53] - 2026-12-31

### Nieuwe functies & Verbeteringen
- **Halloween-special & Valentijnsdag-special (`lib/lobby-policy.mjs`, `server.js`, `database.js`, `index.html`, `css/style.css`, `js/app.js`, `tests/seasonal.test.mjs`):**
  - **🎃 Halloween-special (`halloween`):** Elk jaar automatisch **alleen op 31 okt** (Europe/Berlin) beschikbaar in online lobby's, Offline Modus en de host-wachtruimte – met griezelig-leuke vragen & opdrachten (DE/EN/NL), een eigen Halloween-rad en bijpassende oranje/paarse styling.
  - **💘 Valentijnsdag-special (`valentine`):** Elk jaar automatisch **alleen op 14 feb** (Europe/Berlin) beschikbaar – met lieve vragen & opdrachten (DE/EN/NL), een eigen Valentijnsrad en warme roze styling.
  - Buiten hun datum worden beide modi automatisch verborgen en vallen ze op client en server netjes terug; incl. livestatistieken en tests.
- **Eenmalige vaste geboortedatum & jaarlijks verjaardagscadeau (`database.js`, `server.js`, `lib/lobby-policy.mjs`, `index.html`, `css/style.css`, `js/app.js`):**
  - Spelers kunnen hun geboortedatum **eenmalig** invullen in hun profiel (`POST /api/user/set-birthday`). Daarna is deze **definitief vergrendeld** en kan niet meer worden gewijzigd via de app of API (`HTTP 409`).
  - Elk jaar op hun verjaardag (29 feb wordt in niet-schrikkeljaren op 28 feb gevierd) wacht een verjaardagscadeau (`+150 XP`, `+100 Munten`, `+1 Skip-joker`, `+1 Force-joker`, exclusieve badge `🎂 Geburtstag {jaar}`).
- **Permanente inhoudsfilter-regel (`AGENTS.md`):**
  - Vastgelegd als permanente projectregel dat het bestaande kindvriendelijke inhoudsfilter (`js/content-filter.js`, `lib/content-filter.mjs`) en de kinderbescherming blijvend ongewijzigd blijven.

### Overig
- Versie **2.1.53** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.53`; SW **`wop-party-v132`**.

---


## [2.1.52] - 2026-12-31

### Nieuwe functies & Verbeteringen
- **Oud & Nieuw-special modus voor Kids & Familie en Volwassenen 18+ (`lib/lobby-policy.mjs`, `server.js`, `database.js`, `index.html`, `css/style.css`, `js/app.js`, `tests/seasonal.test.mjs`):**
  - **🎆🧸 Oud & Nieuw-special (Kids & Familie · 29 dec–1 jan):** 100% kindvriendelijk en alcoholvrij met server-side kindveiligheidsfilter, live-vertaler, eigen nieuwjaarsideeën (DE/EN/NL) en het kinder-aftelrad.
  - **🎆🥂 Oud & Nieuw-special (alleen volwassenen 18+ · 29 dec–1 jan):** Pittige, feestelijke nieuwjaarsvragen en feestopdrachten (DE/EN/NL) plus een uitgebreid 18+-vuurwerkrad.
  - Beide modi zijn elk jaar automatisch beschikbaar van **29 dec t/m 1 jan** in online lobby's, Offline Modus (Pass & Play) en de host-wachtruimte, en vallen op **2 jan** netjes terug op de normale modus; incl. feestelijke badges, livestatistieken en tests.

### Overig
- Versie **2.1.52** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.52`; SW **`wop-party-v131`**.

---


## [2.1.51] - 2026-12-30

### Verbeteringen & Wijzigingen
- **Subtiel oud-en-nieuwvuurwerk over de kaarten (`css/style.css`, `js/app.js`):**
  - Het vuurwerk ligt nu net als de sneeuw rustig over de kaarten heen (`z-index: 10055`, `pointer-events: none`, `mix-blend-mode: screen`, `opacity: 0.42`), zodat het zichtbaar is zonder te irriteren of de leesbaarheid te verstoren.
  - Rustiger tempo (~2,2–4,6 s tussen lanceringen, maximaal 2 vuurpijlen tegelijk), kleinere en fijnere vonken en zachtere flitsen; alle kaarten en pagina's behouden weer hun prettige, goed leesbare achtergrond.

### Overig
- Versie **2.1.51** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.51`; SW **`wop-party-v130`**.

---


## [2.1.50] - 2026-12-30

### Verbeteringen & Wijzigingen
- **Duidelijker & overal zichtbaar oud-en-nieuwvuurwerk (`css/style.css`, `js/app.js`):**
  - De dekkende donkere overlays op Login, Profiel, Shop, Vrienden en modals (`.app-page`, `.dm-page`, `.modal-overlay`) zijn tijdens de vuurwerkdagen transparant gemaakt zodat het vuurwerk helder achter elk scherm te zien is.
  - Grotere en fellere vonken, langere lichtsporen, sterkere flitsen, hogere vuurwerksnelheid, `opacity: 1` met `mix-blend-mode: normal` en directe openingsexplosies; kaarten blijven goed leesbaar door het donkere glas.
  - Losgekoppeld van de sneeuwschakelaar (respecteert nog steeds `prefers-reduced-motion`).

### Overig
- Versie **2.1.50** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.50`; SW **`wop-party-v129`**.

---


## [2.1.49] - 2026-12-30

### Verbeteringen & Wijzigingen
- **Vallende Silvester-emoji's verwijderd (`js/app.js`, `css/style.css`):**
  - De vallende oud-en-nieuwsymbolen (`✨`, `🎆`, `🎇`, `✦`, `★`, `•` in `#wop-snow-layer`) zijn uitgeschakeld zodat kaarten en tekst helemaal rustig blijven en alleen de geanimeerde **vuurwerkachtergrond** (`#wop-fireworks-canvas`) zichtbaar is.
  - De kerstsneeuw blijft tijdens de kerstperiode gewoon actief.

### Opgeloste Bugs
- **Betrouwbare vuurwerksynchronisatie (`js/app.js`):** `ensureChristmasSnow()` keert niet meer vroegtijdig terug vóór `syncSilvesterFireworks()`, zodat de vuurwerkachtergrond altijd betrouwbaar draait.

### Overig
- Versie **2.1.49** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.49`; SW **`wop-party-v128`**.

---


## [2.1.48] - 2026-12-30

### Opgeloste Bugs
- **Vastzittend maandoverzicht-venster opgelost (`css/style.css`):**
  - Hogere CSS-specificiteit op `body.theme-silvester-default.wop-fireworks-active .modal-overlay.wop-focused-overlay` (en het kerstthema) overschreef `.hidden` (`display: none !important`), waardoor het lege overzicht steeds open bleef staan en **✕** en **← Terug** niet reageerden.
  - Alle `.wop-focused-overlay`-regels gebruiken nu `:not(.hidden)` en de `.hidden`-regels hebben volledige specificiteit, zodat sluiten meteen werkt via **✕**, **← Terug**, achtergrondklik of **Esc**.

### Overig
- Versie **2.1.48** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.48`; SW **`wop-party-v127`**.

---


## [2.1.47] - 2026-12-29

### Verbeteringen & Wijzigingen
- **Geanimeerd oud-en-nieuwvuurwerk van 29 dec. t/m 1 jan. (`index.html`, `js/app.js`, `lib/lobby-policy.mjs`, `tests/seasonal.test.mjs`):**
  - De geanimeerde Silvester-vuurwerkachtergrond draait nu elk jaar van **29 december t/m 1 januari** (Europe/Berlin) en stopt automatisch zodra het **2 januari** wordt.
  - De middernachtcontrole (`seasonalThemeDayCheck()`) roept bij de datumwissel ook direct `syncSilvesterFireworks()` aan, zodat de animatie meteen stopt als de tab open blijft staan.

### Overig
- Versie **2.1.47** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.47`; SW **`wop-party-v126`**.

---


## [2.1.46] - 2026-12-29

### Verbeteringen & Wijzigingen
- **Dubbel jaargemiddelde-blok in profiel verwijderd (`index.html`, `css/style.css`, `js/app.js`):**
  - De vast getoonde kaart **„Jouw jaargemiddelde“** boven de statistiektabs is verwijderd, zodat het profiel direct en overzichtelijk start met de 6 uniforme knoppen (**Statistieken**, **Maandrang**, **Gemiddelden**, **Maandoverzicht**, **Jaaroverzicht**, **Community**).
  - Gemiddelden en jaaroverzicht blijven gewoon bereikbaar via de tabbladen **Gemiddelden** en **Jaaroverzicht**.

### Opgeloste Bugs
- **Offline-/gastmelding in inline overzicht hersteld (`js/app.js`):** `renderInlineProfileRecap()` controleert nu ook `data._isLocal` zodat offline-/gastspelers altijd de lokale overzichtstekst zien.

### Overig
- Versie **2.1.46** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.46`; SW **`wop-party-v125`**.

---


## [2.1.45] - 2026-12-29

### Verbeteringen & Wijzigingen
- **Inline tabbladen in plaats van extra vensters in profielstatistieken (`index.html`, `css/style.css`, `js/app.js`):**
  - De drie aparte detail-popups voor **Statistieken**, **Maandrang** en **Gemiddelden** zijn verwijderd. Elk onderdeel wisselt nu direct inline in het profiel onder het altijd zichtbare **📅 Jaargemiddelde** – zonder extra vensters.
  - **Maandoverzicht** en **Jaaroverzicht** openen nu eveneens als inline tabbladen in het profiel (`loadInlineProfileRecap()` met 30-secondencache, offline-/gastfallback en DE/EN/NL-vertalingen).
  - De automatische overzicht-popup bij inloggen (`#recap-modal`) blijft ongewijzigd behouden.
- **Uniform knopontwerp (`css/style.css`, `index.html`):**
  - Alle 6 statistiekknoppen (**Statistieken**, **Maandrang**, **Gemiddelden**, **Maandoverzicht**, **Jaaroverzicht**, **Community**) gebruiken nu exact dezelfde `.profile-tab-btn`-stijl in een symmetrisch raster (2×3 mobiel, 3×2 breder) met een duidelijke actieve status.

### Overig
- Versie **2.1.45** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.45`; SW **`wop-party-v124`**.

---


## [2.1.44] - 2026-12-29

### Nieuwe Functies
- **Gerichte volledige-schermweergaven in het profiel (`#profile-section-menu`, `#profile-stats-detail-modal`, `#profile-ranks-detail-modal`, `#profile-averages-detail-modal`):**
  - **📊 Statistieken**, **🏅 Maandrang** en **📈 Gemiddelden** zijn nu strakke menuknoppen met live voorbeeldtekst die een volledig dekkende weergave openen zonder dat er iets op de achtergrond doorschijnt.
  - Ook het **Maand- en Jaaroverzicht** (`#recap-modal`) gebruikt dezelfde focusweergave. Sluiten kan via **✕**, **← Terug naar profiel**, tik buiten de kaart of **Esc**.
  - Het **📅 Jaargemiddelde** blijft direct zichtbaar in het profiel; een enkele laatste kaart in 2-koloms mobiele weergave (zoals **Waarheid / Durven**) vult netjes de hele breedte.

### Opgeloste Bugs
- **Volledig dekkende CSS-cascade voor focus-overlays (`css/style.css`):** Voorkomt dat profiel, dashboard, navigatie, sneeuw of vuurwerk achter geopende focusweergaven zichtbaar blijven in elk thema.
- **Accountgebonden `localStorage`-sleutels voor Advent & Kerstavond (`js/app.js`):** Meerdere accounts op één apparaat blokkeren elkaar niet meer.
- **Nauwkeurige jaarlijkse verdiende coins (`database.js`, `js/app.js`):** `getUserPeriodRecap()` telt maandrijen van het jaar op en verkiest `monthlyCoins` / `bestMonthlyCoins` boven het huidige saldo na shop-aankopen.
- **Sub-modals sluiten bij navigatie (`js/app.js`):** `closeAppPagesExcept()` sluit nu ook Instellingen, Overzicht, Season Pass, Challenges en de profiel-detailmodals.
- **Vertaalde foutmelding in overzicht (`js/app.js`):** Laadfouten in `loadAndRenderRecap()` worden nu in **DE / EN / NL** getoond.
- **Adventsmodal met „Later“-knop & in-app meldingen (`index.html`, `css/style.css`, `js/app.js`):** Sluitbaar via knop, achtergrondklik of **Esc**; gebruikt in-app toasts in plaats van `alert()`.
- **Offline-/gast actieve dagen bijhouden (`js/app.js`):** Slaat unieke actieve dagen op in `wop_offline_active_days_v1` zodat daggemiddelden ook na een streak-reset kloppen.
- **Z-index vuurwerk gecorrigeerd (`css/style.css`):** `#wop-fireworks-canvas` staat nu op `z-index: 0` achter modals en kaarten zodat vonken overlays niet overlappen.

### Overig
- Versie **2.1.44** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.44`; SW **`wop-party-v123`**.

---


## [2.1.43] - 2026-12-29

### Nieuwe Functies
- **Altijd zichtbaar jaargemiddelde in het profiel (`#profile-yearly-avg-grid`, `loadProfileYearlyAverage()`):**
  - Nieuwe sectie **📅 Jouw jaargemiddelde** direct onder de algemene gemiddelden in het profiel – het hele jaar door live zichtbaar.
  - Toont **Gem. speeltijd / actieve dag**, **Gem. XP / actieve dag**, **Gem. coins / actieve dag**, **Gem. coins / maand**, **Gem. taken / actieve dag**, **Gem. taken / sessie**, **Taken dit jaar**, **Actieve dagen** en de **Waarheid / Durven**-verhouding.
  - Voorzien van een cache van 30 seconden, compacte **↻ Vernieuwen**-knop, volledige **DE / EN / NL**-vertalingen en lokale fallback voor offline-/gastspelers.
- **Snelle statistiekknoppen in het profiel (`#profile-stats-actions`):**
  - Direct onder de statistieken staan nu knoppen voor **📅 Maandoverzicht**, **🎆 Jaaroverzicht** en **📊 Community-gemiddelden** (`durchschnitt.html`).
  - De overzichtsknoppen openen het modal direct zonder de automatische „gezien“-markering te beïnvloeden en werken ook in offline-/gastmodus met lokale gegevens.
- **Jaarlijks oud-en-nieuwvuurwerk (`#wop-fireworks-canvas`, `syncSilvesterFireworks()`):**
  - Op **31 december en 1 januari van elk jaar** start automatisch een geanimeerde HTML5-canvas vuurwerkachtergrond met middernachthemel en `prefers-reduced-motion`-ondersteuning.
- **Jaarlijkse kerstspecial, kerstcadeau & 4 adventszondagen (`lib/lobby-policy.mjs`, `database.js`, `server.js`):**
  - De kerstspecial en het **kerstavondcadeau (24 december)** inclusief dynamische jaarbadge (**`🎄 Heiligabend JJJJ`**) keren voortaan elk jaar automatisch terug zonder vaste jaartallen.
  - Alle **4 adventszondagen** worden jaarlijks dynamisch berekend en ontgrendelen een kleine beloning (**+20 XP & +15 Coins**) met een warme adventsspreuk.

### Verbeteringen
- **Gedeelde seizoenshulpfuncties & tests (`tests/seasonal.test.mjs`):**
  - Alle berekeningen voor advent, kerst, kerstavond en oud-en-nieuwvuurwerk gebruiken gedeelde jaarlijkse hulpfuncties en zijn afgedekt met automatische tests.

### Overig
- Versie **2.1.43** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.43`; SW **`wop-party-v122`**.

---


## [2.1.42] - 2026-12-22

### Verbeteringen
- **Dubbele beoordelingsoptie uit Feedback verwijderd (`#feedback-type`):**
  - De optie **„⭐ Beoordeel het spel“** is uit het feedback-menu gehaald omdat beoordelingen (incl. sterren & optionele vragen) nu rechtstreeks via de eigen **⭐ Beoordelen**-knop worden verstuurd.

### Overig
- Versie **2.1.42** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.42`; SW **`wop-party-v121`**.

---


## [2.1.41] - 2026-12-22

### Nieuwe Functies
- **Optionele vragen bij Spelbeoordelingen (`#rate-game-modal`, `#admin-ratings-box`):**
  - Het beoordelingsvenster is uitgebreid met 5 passende optionele vragen: **Favoriete modus**, **Waarheden & Opdrachten**, **Design & Gebruiksgemak**, **Aanraden aan vrienden** en **Wensen voor de volgende update** (naast de 1–5 sterrenbeoordeling en optionele opmerking).
  - Mobiel scrollbaar (`max-height: 90vh`) met volledige **DE / EN / NL**-vertalingen.
  - Antwoorden worden netjes opgeslagen in `meta` en overzichtelijk getoond bij elke kaart in het Admin-panel onder **⭐ Spelbeoordelingen**.

### Overig
- Versie **2.1.41** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.41`; SW **`wop-party-v120`**.

---


## [2.1.40] - 2026-12-22

### Nieuwe Functies
- **Overzicht van sollicitatievragen voor Admins & Master (`#admin-apply-questions-preview`, `openAdminApplyPreview()`):**
  - In het Admin-panel onder **📋 Sollicitaties** hebben **Admins en Master** nu toegang tot alle **8 vragen**, voorbeeldteksten, tekenlimieten en de verplichte regelbevestiging van het sollicitatieformulier (verborgen voor moderators en gewone spelers).
  - Bevat zowel een **uitklapbare vragenlijst** in het tabblad als een **alleen-lezen formuliervoorbeeld** (velden uitgeschakeld, verzendknop verborgen) – ook beschikbaar als er geen open sollicitaties zijn of sollicitaties gesloten zijn.
  - Volledige vraagteksten zijn ook als tooltip zichtbaar op de antwoordlabels van ingezonden sollicitaties (DE/EN/NL).

### Overig
- Versie **2.1.40** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.40`; SW **`wop-party-v119`**.

---


## [2.1.39] - 2026-12-22

### Nieuwe Functies
- **Beste maandrang in Statistieken (`#profile-best-monthly-ranks-grid`, `GET /api/user/best-monthly-ranks`):**
  - Nieuwe sectie **🏅 Beste maandrang** direct onder de bestaande profielstatistieken (alle bestaande kaarten blijven ongewijzigd).
  - Toont per categorie uitsluitend het **beste ooit behaalde maandresultaat** met medaille, maand (`YYYY-MM`) en aantal spelers: **Beste rang totaal**, **Munten-rang**, **XP-rang**, **Opdrachten-rang**, **Speeltijd-rang**, **Streak-rang**, **Seizoen-rang** en **Speurder-rang**.
  - Server-side berekend over alle vastgelegde maanden (`user_period_stats`), seizoensgeschiedenis (`season_history`) en actuele accountdata (zonder geblokkeerde accounts), beschikbaar via `/api/progression/state` en `/api/user/best-monthly-ranks`.
  - Volledige DE/EN/NL-vertalingen en offline/Pass-&-Play-ondersteuning.

### Overig
- Versie **2.1.39** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.39`; SW **`wop-party-v118`**.

---


## [2.1.38] - 2026-12-21

### Nieuwe Functies
- **Speurders-ranking (`#lb-metric-detective`, `GET /api/leaderboard`):**
  - Nieuwe ranglijstcategorie **🕵️ Speurder** (Globaal & Vrienden) gesorteerd op **speurderspunten** (tie-break: eliminatie-zeges & overleefde rondes), verdiend via opdrachten, overleven/winnen van eliminatierondes, challenges en bevestigde meldingen.
- **Seizoenspas (`lib/progression.mjs`, `#season-pass-modal`, `/api/progression/season/claim`):**
  - Maandelijks roterende **Seizoenspas** met **15 gratis niveaus**, seizoens-XP-balk, countdown op `Europe/Berlin`-tijd, claimbare beloningen (munten, bonus-XP, Skip-/Force-jokers, exclusieve seizoensbadges) en **Seizoensgeschiedenis** (`season_history`).
- **Volledige Eliminatiemodus / Last One Standing (`#elimination-mode-cb`, `#elimination-winner-modal`):**
  - Het lek-mechanisme is uitgebreid naar een echte **Eliminatiemodus** (instelbaar in setup & wachtkamer, live gesynchroniseerd via Socket.IO).
  - Bevat live overlevenden-teller (`#elimination-survivor-bar`), snelle **„Ik lig eruit (Lek)“**-knop en automatische **Last One Standing**-winnaarshuldiging met bonus-XP, munten, seizoens-XP & speurderspunten (`/api/progression/elimination-result`).
- **Dag- & Week-challenges met tijdelijke badges (`#challenges-modal`, `/api/progression/challenge/claim`):**
  - Roterende **Dag- (24u)** en **Week-challenges (7d)** met voortgangsbalken, reset-timer, extra XP/munten/seizoens-XP en **tijdelijke badges** met resterende tijd in Profiel, Challenges en Ranglijst.
- **Verbeterde prestatie- & seizoenslogica (`#profile-modal`, `/api/progression/achievement/claim`):**
  - Nieuwe profielstatistieken (**Seizoen Lv.**, **Speurder-Ptn**, **Eliminatie-Zeges**, **Rondes Overleefd**, **Challenges**), uitgebreide categorie *Eliminatie, Speurder & Seizoen* en claimbare **bonusbeloningen** voor vrijgespeelde prestaties.
  - Volledige **offline / Pass-&-Play** `localStorage`-ondersteuning en DE/EN/NL-vertalingen.
- **Design:** Alle nieuwe vensters volgen het heldere glasontwerp en verbergen dashboard & onderbalk erachter – de **sneeuwvlokken / vonkjes blijven ongewijzigd**.

### Overig
- Versie **2.1.38** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.38`; SW **`wop-party-v117`**.

---


## [2.1.37] - 2026-12-20

### Design & Bugfixes
- **Dashboard & onderbalk verborgen bij menuknoppen (`css/style.css`):**
  - Net als bij het inlog-/registratiescherm worden bij het openen van **Admin** (`#admin-modal`), **Ranglijst** (`#leaderboard-modal`), **Feedback** (`#feedback-modal`), **Solliciteren als Admin/Mod** (`#admin-apply-modal`) en **Beoordelen** (`#rate-game-modal`) nu zowel het dashboard (`.container`) als de onderste navigatiebalk (`.app-bottom-nav`) volledig verborgen en wordt scrollen op de achtergrond uitgezet.
  - De overlays van deze vijf vensters zijn volledig transparant zonder extra blur, zodat alleen de schone thema-achtergrond en de **ongewijzigde sneeuwvlokken / vonkjes** achter de heldere glaskaarten zichtbaar zijn.

### Overig
- Versie **2.1.37** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.37`; SW **`wop-party-v116`**.

---


## [2.1.36] - 2026-12-20

### Design & Bugfixes
- **Dashboard volledig verborgen achter inlog- & registratiescherm (`index.html`, `css/style.css`):**
  - Zolang `#auth-modal` geopend is of er niemand is ingelogd (`:not(.wop-authed)`), blijft de onderliggende spel-/dashboardcontainer (`.container`) nu volledig verborgen (`visibility: hidden`, `opacity: 0`, `pointer-events: none`) en wordt scrollen op de achtergrond uitgezet – ook al in het vroege inline `<style>`-blok om kort flitsen bij het laden te voorkomen.
  - `#auth-modal.modal-overlay` is nu volledig transparant zonder extra blur, zodat alleen de schone thema-achtergrond en de **ongewijzigde sneeuwvlokken / vonkjes** achter de heldere glaskaart zichtbaar zijn.

### Overig
- Versie **2.1.36** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.36`; SW **`wop-party-v115`**.

---


## [2.1.35] - 2026-12-20

### Design & UI-verbeteringen
- **Helderder Clear-Glass-ontwerp met beter zichtbare achtergrond (`css/style.css`, `changelog.html`):**
  - **Meer transparantie en diepte:** De hoofdcontainer (`.container`), HUD-balk (`.hud-bar`), kaarten (`.box-section`, `.shop-item`, `.player-card`, lijsten), inlogpanelen, chats (`#chat-messages`, DM-weergave), navigatieknoppen en modals (`.modal-overlay`, `.modal-content`) gebruiken nu lichter, helder glas met fijne randen en subtiele glans. Daardoor blijven alle achtergronden (Standaard, Kerst, Oud & Nieuw, Pikachu, Galaxy, Ocean, Sunset e.a.) veel duidelijker zichtbaar.
  - **Levendigere seizoens- & standaardachtergronden:** De kleurovergangen en gloed van `theme-default`, `theme-christmas-default` en `theme-silvester-default` zijn licht verhelderd; seizoensmodals gebruiken nu een doorschijnende overlay in plaats van een dekkende achtergrond.
  - **Sneeuwvlokken & vonkjes ongewijzigd behouden:** De sneeuwvlokken en Oud-&-Nieuw-vonkjes (`#wop-snow-layer`, `.wop-snowflake`, `.wop-sparkle`, `@keyframes wop-snow-fall`) blijven uitdrukkelijk **100 % ongewijzigd**.
  - **Leesbaarheid & afwerking:** Subtiele tekstschaduwen voor hoog contrast op lichte thema's, `tabular-nums` voor livestatistieken en HUD-waarden, vloeiende hover-/klik-overgangen en een bijpassend transparant ontwerp voor `changelog.html`.

### Overig
- Versie **2.1.35** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.35`; SW **`wop-party-v114`**.

---


## [2.1.34] - 2026-12-20

### Functies & Verbeteringen
- **Stemvenster bij inloggen voor openstaande sollicitaties (`index.html`, `js/app.js`, `js/wop-socket-client.js`, `server.js`):** Zodra een **Admin- of Master-account** inlogt of de app opent en er nog een openstaande Admin-/Moderator-sollicitatie zonder stem van dat account is, opent automatisch een overzichtelijk stemvenster (`#application-vote-prompt-modal`) met alle antwoorden, resterende tijd, stemstand en knoppen voor **Goedkeuren**, **Afwijzen** en **Later**. Verbonden Admins/Masters krijgen bij een nieuwe sollicitatie direct live bericht en het venster wacht netjes als er nog een bezwaarvenster openstaat.
- **20 vrije live stickerplekken in het Admin Panel (`index.html`, `css/style.css`, `js/app.js`, `js/stickers.js`, `database.js`, `server.js`):** In het nieuwe tabblad **„🎨 Stickers“** (alleen voor **Admin & Master**) kunnen tot **20 eigen chatstickers** direct via de app worden geüpload, aangepast of verwijderd – met automatische optimalisatie (`max. 184×184 px`) en directe live-synchronisatie voor alle spelers zonder serverherstart.

### Beveiliging & Stabiliteit
- **Strenge rol- & afbeeldingcontrole (`server.js`, `database.js`, `js/stickers.js`):** Het beheren van stickers is op de server strikt beperkt tot Admin/Master en accepteert alleen echte PNG-, JPG- en WebP-afbeeldingen binnen de maximale grootte (geen externe links of andere bestandsformaten). Alle sollicitatiegegevens worden veilig als platte tekst weergegeven.

### Overig
- Versie **2.1.34** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.34`; SW **`wop-party-v113`**.

---


## [2.1.33] - 2026-12-20

### Functies & Verbeteringen
- **7 nieuwe kattenstickers voor alle chats (`js/stickers.js`):** Het stickerpakket is uitgebreid van 10 naar **17 gratis chatstickers** (**WHERE IS THE RESTROOM?!**, **URGENT!**, **EMERGENCY!**, **I GOTTA GO!**, **CAN'T HOLD IT!**, **HURRY! HURRY!**, **RIGHT NOW!**), opnieuw gebundeld als gecomprimeerde transparante WebP-afbeeldingen in hetzelfde bestand (`js/stickers.js`, ~231 KB) zonder losse afbeeldingsbestanden in de repository. Direct te gebruiken in de lobby-/partychat, fluisterberichten en privéberichten (DM's) met DE/EN/NL-labels en duidelijke voorvertoning.
- **Scrollbaar stickermenu (`css/style.css`):** `.wop-sticker-grid` heeft nu `max-height: min(46vh, 270px)` met verticaal scrollen (`overflow-y: auto`), zodat alle 17 stickers ook op kleinere schermen en telefoons overzichtelijk blijven.

### Overig
- Versie **2.1.33** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.33`; SW **`wop-party-v112`**.

---


## [2.1.32] - 2026-12-20

### Functies & Verbeteringen
- **Live-chat tijdens het spel iets groter (`css/style.css`):** `#chat-messages` iets hoger gemaakt (`height: min(33vh, 260px)`, `min-height: 160px`, `max-height: 310px`), zodat berichten en stickers tijdens een ronde fijner leesbaar zijn.

### Beveiliging & Bugfixes
- **Database & backend-bestanden beschermd met vaste toelatingslijst (`server.js`):** Vóór `express.static(__dirname)` blokkeert een strikte allowlist nu de directe download van database-, server- en configuratiebestanden (`wop.sqlite*`, `server.js`, `database.js`, `package.json`, `lib/`, `scripts/`, `docs/ARCHITECTURE.md` e.a. → HTTP 404), terwijl alle frontendbestanden bereikbaar blijven.
- **DM-afzendernaam beveiligd (`server.js`, `js/app.js`):** `POST /api/dm/send` gebruikt altijd de opgeslagen accountnaam uit de database in plaats van de aanvraagdata; `renderDmThread()` escapet naam, tijdstip en berichttekst met `escapeHtml()`.
- **Munten, XP & jokers beschermd tegen manipulatie (`server.js`):** `PUT /api/user/profile` begrenst verhogingen per opslagactie realistisch tegenover de huidige databasewaarde (bijv. max. `+150` XP, `+50` munten, `+10` jokers per verzoek) met strakkere limieten, terwijl normaal spelen en winkelaankopen gewoon blijven werken.

### Overig
- Versie **2.1.32** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.32`; SW **`wop-party-v111`**.

---


## [2.1.31] - 2026-12-20

### Functies & Verbeteringen
- **10 nieuwe chatstickers voor iedereen in elke chat (`js/stickers.js`, `index.html`, `css/style.css`, `js/app.js`, `server.js`):**
  - **Overal te gebruiken:** De nieuwe stickers (**TRUTH**, **DARE**, **SPICY**, **CONFESS!**, **WILD CARD**, **PARTY TIME**, **SHOTS**, **SKIP**, **NO SKIP**, **GAME OVER**) zijn nu gratis voor iedereen beschikbaar in de **lobby-/partychat**, in **fluisterberichten tijdens het spel** en in gewone **privéberichten (DM's)** buiten een spel.
  - **Direct versturen & duidelijke voorvertoning:** Met de stickerknop naast het invoerveld opent een compact menu; tikken verstuurt de sticker direct zonder getypte tekst te wissen. In de DM-inbox, toasts en pushmeldingen verschijnt een leesbare voorvertoning (`🎨 Sticker: …`).
  - **Geen losse afbeeldingsbestanden op GitHub:** Alle 10 stickers zijn als gecomprimeerde transparante WebP-afbeeldingen gebundeld in één bestand (`js/stickers.js`, ~152 KB) voor een opgeruimde repository.
  - **Werkt in elke modus:** Stickers werken in Party-, Kids-, Kerstspecial-(18+)- en offline modus en slaan vertaling/voorlezen in de kindermodus over.

### Bugfixes
- **Strakkere CORS-/WebSocket-controle (`server.js`):** De algemene vrijgave voor willekeurige `*.run.app`-domeinen is verwijderd; alleen geconfigureerde domeinen, `omoflow.de`, `localhost` en echte same-origin verzoeken zijn toegestaan.
- **Onbevestigde accounts zonder SMTP beschermd (`server.js`):** Bestaande onbevestigde accounts kunnen zonder mailserver niet meer worden overschreven of direct geactiveerd.
- **`xmas_adult`-speeltijd in dagstatistieken (`server.js`):** `/api/user/record-playtime` telt `xmas_adult` tijdens het seizoen nu correct mee in `daily_mode_stats`.
- **Snellere feedbacklijst (`js/app.js`):** Kaarten worden verzameld en in één keer in `container.innerHTML` gezet in plaats van `+=` in een lus.
- **iOS Safari seizoensoptie (`js/app.js`):** Buiten het seizoen worden de `xmas_adult`-opties echt uit de `<select>` verwijderd en tijdens het seizoen netjes teruggeplaatst.

### Overig
- Versie **2.1.31** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.31`; SW **`wop-party-v110`** (inclusief `./js/stickers.js` in de precache).

---


## [2.1.30] - 2026-12-20

### Functies & Verbeteringen
- **Nieuwe spelmodus „Kerstspecial (alleen volwassenen 18+)“ t/m 28-12-2026 (`lib/lobby-policy.mjs`, `database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Tijdelijk beschikbaar t/m 28-12-2026 (Europe/Berlin):** Als `xmas_adult` te kiezen in de online lobby, offline modus en wachtkamer; wordt vanaf 29-12-2026 automatisch verborgen en op client en server teruggezet naar Partymodus (`isXmasAdultSeason`).
  - **Zonder willekeurige vragen (eigen opdrachten):** In de Kerstspecial (18+) is de knop **„💡 Willekeurig idee“** (`#ui-task-idea-btn`) verborgen en `fillTaskIdea()` uitgeschakeld, zodat spelers hun eigen vragen en opdrachten bedenken.
  - **Uitgebreid 18+-kerstrad (DE / EN / NL):** `xmasAdultWheelSectors` uitgebreid naar **20 feestelijke 18+-opdrachten** (samen met `xmasWheelSectors` **38 kerstrad-opdrachten** in totaal), inclusief nieuwe 5-seconden-toneelopdrachten rond „bijna in de broek plassen“, blaaschecks, glühwein-toosts en maretak-flirts.
  - **Design, Live-statistieken & Lobby-sync:** Rood-gouden modusbadge (`.lobby-mode-badge--xmas-adult`), volledige realtime lobbysynchronisatie en telling in `daily_mode_stats` / `todayModeStats`.

### Overig
- Versie **2.1.30** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.30`; SW **`wop-party-v109`**.

---


## [2.1.29] - 2026-12-17

### Functies & Verbeteringen
- **Uitgebreide Radopdrachten, Anti-herhalingssysteem & Nieuwe Ideeën (`js/app.js`):**
  - **Rad van fortuin flink uitgebreid (DE / EN / NL):** Partymodus (`wheelSectors`) gegroeid naar **72 opdrachten** en Kinder- & familiemodus (`kidsWheelSectors`) naar **79 opdrachten** – met o.a. speelse „in de broek plassen“-challenges, blaas-checks, wiebeldansjes en onschuldige 5-seconden-toneelopdrachten in de kindermodus.
  - **Anti-herhalingslogica voor het rad (`pickNextWheelSectorIndex`, `recordWheelSectorHistory`):** Combineert een lobby-shuffle-bag (`recentWheelSectors` / `lastWheelSectorIdx`) met een apparaat-cooldown in `localStorage`, zodat radopdrachten niet snel opnieuw verschijnen.
  - **Extra Willekeurige Ideeën (`kidsTruthIdeas` / `kidsDareIdeas` & Party-ideeën):** Extra speelse waarheidsvragen en 5-seconden-toneelopdrachten rond in de broek plassen in alle drie de talen (Kinder- & familiemodus heeft nu **82 waarheden** en **82 opdrachten** per taal; alle teksten voldoen netjes aan het kindveiligheidsfilter).

### Bugfixes
- **Herstel van Offline-sessie na herladen opgelost (`restoreOfflineSession`, `saveOfflineSession` in `js/app.js`):** Het niet-bestaande `applyLobbyState(data)` vervangen door `applyGameStateFromFirebase(data)` (lost een `ReferenceError` op bij het herladen van offline-/Pass-&-Play-sessies) en radgeschiedenis plus vertaalmetadata bewaard.
- **Kindermodus-alcoholfilter aangevuld (`js/content-filter.js`):** Ontbrekende alcoholwoorden (`bier`, `beer`, `wein`, `wine`, `vodka`, `wodka`, `schnaps`, `sekt`, `prosecco`, `champagner`, `whisky`, `whiskey`, `tequila`, `likör`, `rum`, `gin`) toegevoegd aan `RAW_KIDS_BLOCKED_WHOLE_WORDS`; alle 8 tests in `tests/content-filter.test.mjs` slagen nu.
- **Bevestigingsknop behouden bij taalwissel (`changeLanguage` in `js/app.js`):** `#next-turn-btn` behoudt op het resultaatscherm voortaan zijn status („✅ Klaar“ / „✅ Bevestigd“ / „👁️ [Toeschouwer]“) bij het wisselen van taal.
- **HUD direct bijwerken na winkelaankoop (`buyItem` in `js/app.js`):** Bij het kopen of uitrusten van een accessoire wordt voortaan ook direct `updateHUD()` aangeroepen zodat het muntensaldo en de avatar meteen kloppen.

### Overig
- Versie **2.1.29** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.29`; SW **`wop-party-v108`**.

---


## [2.1.28] - 2026-12-16

### Functies & Verbeteringen
- **Verfijnde Inlog-/Registreerknoppen, Activiteits- & Modusbalk en Volledige Live-Vertaling (`database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Verfijnde Inloggen- & Registreren-knoppen:** Beide startknoppen hebben nu een luxe glas-design met subtiel icoon-medaillon, titel + ondertitel en een vloeiend bewegende pijl bij hover.
  - **Laatste Activiteit & Populairste Modus Vandaag:** Onder de voortgangsbalk toont het paneel nu live **🕒 Laatste activiteit (X min geleden)** op basis van echte gebruikers-/lobbytijdstempels en **🔥 Populairste modus vandaag (Partymodus / Kinderen & Familie)** via `daily_mode_stats`.
  - **Directe & Volledige Taalwissel (DE / EN / NL):** Bij het wisselen van taal worden alle knoppen, live statistieken, voettekstlinks, statusmeldingen en tooltips (`title`) op het startscherm meteen volledig vertaald.

### Overig
- Versie **2.1.28** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.28`; SW **`wop-party-v107`**.

---


## [2.1.27] - 2026-12-16

### Functies & Verbeteringen
- **Startscherm-afwerking, Party Offline-vak & Discord-ondersteuning (`database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Meer party-gevoel voor Offline-invoer & -knop:** Het naamveld (`#auth-offline-name`) en de knop **„🎉 Offline op dit apparaat spelen“** (`#ui-btn-offline-play`) hebben nu een feestelijk neon-kleurverloop en opvallende focusgloed.
  - **Gebalanceerde Inloggen- & Registreren-knoppen:** De dominante roze-paarse **🔐 Inloggen**-knop is subtieler gemaakt en **✨ Registreren** is opgewaardeerd met een helder cyaan-indigo accent voor een betere balans.
  - **Geanimeerde Waarheid-/Opdracht-voortgangsbalk:** `#auth-stat-split-bar` animeert voortaan vloeiend met een glanseffect en overgang zodra de verhouding of aantallen wijzigen.
  - **Wekelijkse trendpijlen (`↑` / `↓` t.o.v. vorige week):** `database.js` en `/api/global-averages` houden dagelijkse snapshots (`global_daily_history`) en 7-daagse vergelijkingen bij en tonen compacte trendpijlen naast Ronden, Taken en Community-spelers.
  - **Discord Support op de login-/registratiepagina:** De kaart **Discord Support** (`#discord-card-auth`) met live-statusindicator en directe link is nu ook zichtbaar op het startscherm.

### Overig
- Versie **2.1.27** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.27`; SW **`wop-party-v106`**.

---


## [2.1.26] - 2026-12-16

### Functies & Verbeteringen
- **Startscherm met knopgestuurd inloggen/registreren & Live Community-statistieken (`server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Knopgestuurde Login- & Registratiestroom:** Het startscherm toont eerst overzichtelijke actieknoppen (**🔐 Inloggen**, **✨ Registreren** en **Offline Pass & Play**). Pas na een klik op Inloggen of Registreren opent het bijbehorende formulier, inclusief **← Terug**-knop en tabbladen om direct te wisselen.
  - **Live Activiteit & Gespeelde Ronden op het Startscherm:** Boven de knoppen toont het paneel **Live Community & Ronden** direct hoeveel **spelers er nu in lobby’s spelen**, hoeveel **online accounts en lobby’s** actief zijn, het totaal aantal **gespeelde ronden** tot nu toe (inclusief actieve spellen), het aantal **voltooide Waarheid-/Opdracht-taken**, de **communitygrootte / 7-daagse activiteit / speeltijd** en de live verhouding **Waarheid vs. Opdracht** (met link naar `durchschnitt.html`).
  - **Directe Socket.IO-updates vóór het inloggen:** `server.js` voegt het live-object `live` toe aan `/api/global-averages` en verstuurt `live-stats:updated` en `global-averages:updated` direct bij verbinden, identificeren, uitloggen, lobby-aanmaak/-deelname/-vertrek, spelstart en disconnect.

### Overig
- Versie **2.1.26** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.26`; SW **`wop-party-v105`**.

---


## [2.1.25] - 2026-12-15

### Functies & Verbeteringen
- **Live Spraak- & Tekstvertaler (DE / EN / NL) in de Kinder- & familiemodus (`lib/kids-translate.mjs`, `server.js`, `index.html`, `css/style.css`, `js/app.js`, `regelwerk.html`):**
  - **Live Tekstvertaling (DE / EN / NL):** In de **Kinder- & familiemodus** worden openbare en privé-chatberichten, zelfbedachte Waarheid-/Opdracht-taken en Waarheid-antwoorden direct via `/api/kids-translate` naar alle drie de talen (`de`, `en`, `nl`) vertaald en automatisch getoond in de eigen gekozen taal van elke speler (incl. taalbadge zoals `🌐 NL → DE` en een knop voor het origineel).
  - **Live Spraakherkenning & Spraakvertaling (`🎤 Spreken`):** Kinderen kunnen vragen, opdrachten, antwoorden en chatberichten rechtstreeks inspreken via de spraakherkenning van de browser (met keuze uit `🎤 DE / EN / NL`, bijv. Nederlands) en direct laten vertalen naar **Duits, Engels en Nederlands** voor alle medespelers.
  - **Voorlezen (`🔊 Voorlezen`):** Taken, resultaten en chatberichten kunnen in de eigen gekozen taal worden voorgelezen via de browser (`speechSynthesis`) met de `🔊`-knop of de optionele schakelaar `🔊 Voorlezen: AAN`.
  - **Kindveiligheidsfilter blijft ongewijzigd:** Alle invoer en vertalingen worden gecontroleerd door het bestaande veiligheidsfilter; `js/content-filter.js` en `lib/content-filter.mjs` blijven volledig onaangeroerd. De **Partymodus (18+)** blijft ongewijzigd.

### Overig
- Versie **2.1.25** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.25`; SW **`wop-party-v104`**.

---


## [2.1.24] - 2026-12-15

### Bugfixes & Verbeteringen
- **Community-gemiddelden (`durchschnitt.html`, `server.js`, `database.js`) omgezet naar directe realtime-updates:**
  - De eerdere servercache van 60 seconden (`GLOBAL_AVERAGES_TTL_MS`), het achtergrondinterval van 1 minuut en de client-polling/-beperking van 60 seconden in `durchschnitt.html` zijn verwijderd.
  - `GET /api/global-averages` berekent voortaan bij elk verzoek direct verse waarden uit SQLite (met `Cache-Control: no-store`) en normaliseert SQLite-tijdstempels (`lastActive`) correct voor de telling van actieve spelers (7d/30d).
  - Direct na elke relevante account- of statistiekwijziging (profiel opslaan, speeltijd registreren, registratie/verificatie, login, Advents-/Kerstavond-beloning, Master-XP-toekenning, ban/verwijdering) herberekent de server meteen alle gemiddelden en pusht het Socket.IO-event `global-averages:updated` naar alle openstaande `durchschnitt.html`-pagina’s.
  - De statusbalk van `durchschnitt.html` toont in DE/EN/NL nu **„⚡ Direct (Realtime)“** in plaats van een minuut-countdown.
- **Persoonlijke profielgemiddelden (`js/app.js`, `js/wop-socket-client.js`, `regelwerk.html`) hersteld en live gemaakt:**
  - `fillProfileStats()` telt voortaan de lopende speeltijd en activiteit van het huidige actieve potje direct mee en verwerkt `userCreatedAt` via `getLastActiveMillis()` (lost Safari/iOS-datumfouten op en bewaart `createdAt` ook in back-ups/offline profielen).
  - `addRewards()` roept nu meteen `updateProfileModal()` aan; zolang het profielvenster openstaat tijdens een lopend potje, worden `Gem. speeltijd` en `Gem. speeltijd / dag` elke seconde live bijgewerkt.
  - Bij het openen van het profiel en via het nieuwe Socket.IO-event `user:profile_updated` worden servergegevens en profielgemiddelden direct gesynchroniseerd.

### Overig
- Versie **2.1.24** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.24`; SW **`wop-party-v103`**.

---


## [2.1.23] - 2026-12-15

### Functies & Verbeteringen
- **Duidelijker uitgelegde vragen & opdrachten in de Kinder- & familiemodus (`js/app.js`, `regelwerk.html`):**
  - Bestaande vragen (`kidsTruthIdeas`), opdrachten (`kidsDareIdeas`) en radopdrachten (`kidsWheelSectors`) in de **Kinder- & familiemodus** zijn in het **Duits, Engels en Nederlands** duidelijker geformuleerd en aangevuld met heldere voorbeelden, met behoud van de oorspronkelijke onderwerpen.
- **Waarheid & Opdracht in de Kinder- & familiemodus uitgebreid naar elk 80 ideeën (`js/app.js`, `regelwerk.html`):**
  - **`💡 Willekeurig idee` (70 → 80 waarheden & 80 opdrachten per taal in DE/EN/NL):**
  - **10 nieuwe Waarheid-vragen:** Eerlijke plas-schaal (0–100%), hoe vol de blaas nu aanvoelt, of er bij lachen/spelen/wachten wel eens bijna of echt een klein druppeltje in de broek ging en waaraan je als eerste merkt dat je moet plassen.
  - **10 nieuwe Opdracht-uitdagingen:** Grappige, kindvriendelijke toneel- en komedieopdrachten rond „in je broek plassen“ / „net op tijd opgehouden“ (o.a. *5-sec. „In mijn broek geplast!“-schrik*, *Plasje-op-de-vloer-grap*, *Kietel-slow-motion*, *10-sec. lach-en-ophoud-test*, *Tenen-balanstest*, *Water-check + eerlijkheid*).
  - Het **Kinder- & familiemodus-filter (`js/content-filter.js`, `lib/content-filter.mjs`)** blijft volledig onaangeroerd; alle teksten voldoen ongewijzigd aan het filter.
- **Rad van fortuin in beide spelmodi uitgebreid (`js/app.js`, `regelwerk.html`):**
  - **Partymodus-rad (`wheelSectors`):** Uitgebreid van 42 naar **50 opdrachten** in DE/EN/NL—met o.a. *Eerlijke plas-schaal (0–100%)*, *„Bijna in mijn broek!“-lach-freeze*, *Dubbele slok & status-check*, *15 sec. adem- & buikinhoud-test*, *Party-biecht in 1 zin*, *Reactiesnelheid-check*, *10 sec. wc-deur-panieksprint* en *Reddingsglas water*.
  - **Kinder- & familierad (`kidsWheelSectors`):** Uitgebreid van 52 naar **60 opdrachten** in DE/EN/NL—met o.a. *Eerlijk plas-cijfer (0–100%)*, *„Bijna in mijn broek!“ standbeeld 5 sec.*, *Giechel-ophoud-challenge 10 sec.*, *3-slokken-blaastest*, *Pinguïn-waggelronde 10 sec.*, *Lievelingsdrankje in de chat*, *Superhelden-wc-sprint* en *Groepsapplaus & status-check*.

### Overig
- Versie **2.1.23** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.23`; SW **`wop-party-v102`**.

---


## [2.1.22] - 2026-12-14

### Functies & Verbeteringen
- **Eén-klik-bevestiging voor alle spelers op hetzelfde apparaat (`js/app.js`, `regelwerk.html`):**
  - Op één apparaat (zowel in de Offline Modus als bij online Pass & Play met meerdere lokale spelers zoals Alina & Emma) is voortaan **één enkele klik op „Ik bevestig“** voldoende om aan het einde van een beurt (`voteNextTurn()`) én na het Rad van fortuin (`voteNextRound()`) alle lokale actieve spelers op dat apparaat direct samen te bevestigen.
  - De host-logica stelt het doorstarten via `{ deferExecute }` uit tot de laatste lokale speler uit de batch is verwerkt.
- **Duidelijke emoji-knoppen voor Waarheid (`🗣️`) & Opdracht (`🕺🏻`) in alle spelmodi (`index.html`, `css/style.css`, `js/app.js`, `regelwerk.html`):**
  - Zowel in de **Partymodus (18+)** als in de **Kinder- & familiemodus** vervangt een overzichtelijk raster met **`🗣️ Waarheid`** (groene knop voor duidelijk contrast met de emoji) en **`🕺🏻 Opdracht`** (in DE/EN/NL) in dezelfde kleuren het keuzemenu.
- **Live-chat direct boven de Spelerstatus (`index.html`, `css/style.css`):**
  - De **Live-chat** (`#chat-box-container`) staat nu direct **boven het statuspaneel** (`#player-status-panel`, `order: -1` verwijderd) met een compactere berichtenhoogte (`min(28vh, 210px)`), zodat je niet steeds op en neer hoeft te scrollen om de chat te lezen.
- **Offline Modus direct als keuze in de Spelmodus-selectie (`index.html`, `css/style.css`, `js/app.js`):**
  - In het keuzemenu (`#lobby-mode-select`) staat **„📱 Offline Modus (1 apparaat / Pass & Play)“** nu direct naast **Partymodus (18+)** en **Kinder- & familiemodus**; zodra Offline Modus is gekozen, verschijnt de keuze voor Party/Kindermodus met de offline startknop en worden de online host-/codeknoppen netjes verborgen.

### Overig
- Versie **2.1.22** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.22`; SW **`wop-party-v101`**.

---


## [2.1.21] - 2026-12-14

### Functies & Verbeteringen
- **Volledige Offline Modus voor 1 Apparaat (Pass & Play zonder internet & zonder account) (`index.html`, `css/style.css`, `js/app.js`, `sw.js`, `regelwerk.html`):**
  - **Direct vanaf inlogscherm & setup:** Spelers kunnen nu via **„📱 Offline op dit apparaat spelen“** zonder internetverbinding of account als offline gast starten, of vanuit het setup-scherm via **„📱 Offline spelen (1 apparaat / Pass & Play)“** een lokale ronde op 1 apparaat starten – naast alle bestaande online multiplayer-functies.
  - **Alle functies lokaal inbegrepen:** Pass & Play-spelersbeheer op 1 apparaat, Waarheid of Opdracht, Kinder- & familiemodus inclusief **`💡 Willekeurig idee`** en lokaal inhoudsfilter, Rad van fortuin na elke ronde, status-schuiven voor alle lokale spelers, lokale live-chat (meteen als verzonden gemarkeerd), rondetimer, in-game shop, emotes, accessoires, thema’s, Skip-/Force-Skip-jokers en lokale statistieken blijven bewaard in `localStorage` (`wop_offline_profile_v1`, `wop_offline_session_v1`, `wop_offline_guest_v1`).
  - **Soepele uitschakeling op 1 apparaat:** Als een lokale speler via de lekknop uitvalt, gaat het offline potje op hetzelfde apparaat gewoon door zolang er nog minstens 1 actieve speler over is.
  - **Uitgebreide offline PWA-cache (`sw.js`):** Service Worker `wop-party-v100` cachet nu ook alle informatiepagina’s (`changelog.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `durchschnitt.html`) en Markdown-changelogs betrouwbaar via `Promise.allSettled`.
- **Kinder- & familiemodus aan het rad en bij `💡 Willekeurig idee` uitgebreid (`js/app.js`, `regelwerk.html`):**
  - **Kinderrad (`kidsWheelSectors`):** Uitgebreid van 42 naar **52 opdrachten** per taal (**Duits, Engels, Nederlands**) met 10 nieuwe alcoholvrije **`[DRINKEN]`**-uitdagingen en speelse **2-seconden-„bijna in de broek geplast“-/ophoudopdrachten** (*2-Seconden-Ophoud-Freeze*, *Water-Turbo-Slok*, *Bijna-Plas-Wiebel*, *Mini-Sap-Proost*, *Bliksem-Wc-Check*, *Chocomelsnor-Slok*).
  - **`💡 Willekeurig idee` in de kindermodus:** `kidsTruthIdeas` en `kidsDareIdeas` groeien van 60 naar **70 waarheden en 70 opdrachten** per taal (DE, EN, NL) met 10 nieuwe drink- & 2-seconden-ophoudideeën per categorie – 100% kindvriendelijk en gecontroleerd door het kinderfilter.

### Bugfixes
- **Inhoudsfilter & tests hersteld (`js/content-filter.js`, `tests/content-filter.test.mjs`):**
  - Ontbrekende alcoholstammen (`alkohol`, `alcohol`, `glühwein`, `gluhwein`) en woorden (`bier`, `beer`, `vodka`, e.d.) hersteld in het kinderfilter; alle **8/8 tests** slagen weer.
- **Offline netwerkbescherming, dubbele puntkomma & Nederlandse teksten (`js/app.js`):**
  - Overbodige dubbele puntkomma in `mergeCloudWithBackup()` verwijderd en ontbrekende Nederlandse (`nl`) teksten aangevuld in HUD, XP-balk, rondestatistieken, Pass & Play-beurtmeldingen en uitschakeling.
  - Cloudsync, online status, Discord-status, ranglijsten, vrienden, privéberichten, feedback en IP-tracking vangen offline situaties en de offline gastmodus netjes af.

### Overig
- Versie **2.1.21** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.21`; SW **`wop-party-v100`**.

---


## [2.1.20] - 2026-12-14

### Functies & Verbeteringen
- **Rad van fortuin na elke ronde uitgebreid met plas- & drinkopdrachten (`js/app.js`, `regelwerk.html`):**
  - Zowel het Partymodus-rad (`wheelSectors`) als het Kinder- & familiemodus-rad (`kidsWheelSectors`) is in het **Duits, Engels en Nederlands** uitgebreid van 36 naar **42 opdrachten**.
  - **Nieuw in de Partymodus:** 3 nieuwe plas-/wc-opdrachten (*Plas-check & Eerlijkheidsslok*, *Toiletdeur-challenge*, *Plas-pinguïnloopje*) en 3 nieuwe **`[DRINKEN]`**-opdrachten (*Waterval-countdown*, *Dorst- & glas-check*, *Proost met oogcontact*).
  - **Nieuw in de Kinder- & familiemodus:** 3 speelse, strikt kindvriendelijke plasopdrachten (*Plaspauze-pinguïndans*, *Toilet-klop-grap*, *Plasmeter & waterval-test*) en 3 alcoholvrije **`[DRINKEN]`**-opdrachten met water, sap, thee of chocomel (*Water- & sap-waterval*, *Zwakke-hand-slok*, *Verfrissings-proost*).
- **`💡 Willekeurig idee` in Kinder- & familiemodus uitgebreid met alcoholvrije drinkvragen en -opdrachten (`js/app.js`, `regelwerk.html`):**
  - `kidsTruthIdeas` en `kidsDareIdeas` groeien van 52 naar **60 waarheden en 60 opdrachten** per taal (DE, EN, NL).
  - Bevat **8 nieuwe drinkvragen** (favoriete sapmix, dagelijkse glazen water, slush-brainfreeze, chocomel-snor) en **8 nieuwe drinkopdrachten** (drinken met zwakkere hand, flamingo-balans-slok, chique theekransje-slok, tv-reclame voor je drankje, dorstmeter bijwerken + slok) – 100% onder-18/alcoholvrij en volledig goedgekeurd door het kinderfilter.
- **Uitgebreide sollicitatie voor „Admin / Moderator“ (`index.html`, `js/app.js`):**
  - Het sollicitatieformulier en het overzicht in het Adminpaneel zijn in het **Duits, Engels en Nederlands** uitgebreid naar **8 uitgebreide vragen**.
  - Naast motivatie, spelervaring, moderatieachtergrond en omgang met toxische spelers vullen kandidaten nu ook hun **programmeer- & technische kennis** (bijv. JS, HTML/CSS, Node.js, SQL, Python, Git, testen), **eerdere projecten of technische/creatieve bijdragen**, **persoonlijke sterke punten, gesproken talen & korte voorstelling** en **beschikbaarheid met optionele Discord-naam** in.
  - Alle nieuwe velden worden overzichtelijk en meertalig weergegeven bij **📋 Sollicitaties** (volledig compatibel met oudere sollicitaties).

### Bugfixes
- **Schone UI-reset bij geblokkeerde eigen opdracht (`js/app.js`):**
  - `sendCustomTask()` verbergt `#active-task-area` nu expliciet in de `res.blocked`-afhandeling, zodat in Pass & Play geen oud opdrachtpaneel zichtbaar blijft.

### Overig
- Versie **2.1.20** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.20`; SW **`wop-party-v99`**.

---


## [2.1.19] - 2026-12-14

### Functies & Verbeteringen
- **Kinder- & Familiemodus bij `💡 Willekeurig idee` uitgebreid met grappige, gezinsvriendelijke plas- & wc-vragen en -opdrachten (`js/app.js`, `regelwerk.html`):**
  - De kinderpools (`kidsTruthIdeas` en `kidsDareIdeas`) zijn uitgebreid van 40 naar **52 waarheden en 52 opdrachten** in het **Duits, Engels en Nederlands**.
  - De 12 nieuwe waarheden en 12 nieuwe opdrachten per taal draaien op een luchtige, strikt **onder-18- / gezinsvriendelijke** manier (zonder 18+-, alcohol- of ongepaste inhoud) om **plassen, ophouden en wc-avonturen** – zoals ophouden tijdens een spannende film of autorit, een eerlijke plasmeter-check, een gangsprint naar de dichtstbijzijnde wc, „Bezet!“-pantomime, pinguïnpasjes en een stromend-water-test.
  - Geschikt voor zowel **online potjes op meerdere apparaten** als **lokaal Pass & Play**; in `regelwerk.html` zijn de aantallen in DE, EN en NL bijgewerkt naar **52 / 52** (`datenschutz.html` ongewijzigd).

### Bugfixes
- **Beurt-softlocks & onterechte beloningen bij geblokkeerde invoer opgelost (`js/app.js`):**
  - Als het serverfilter een eigen opdracht in `sendCustomTask()` afwijst (`blocked: true`), loopt de beurt niet meer vast: `currentTaskText` wordt gewist, `setupCreatorUI()` heropent het invoerscherm en de eerdere tekst blijft behouden.
  - Als `submitAnswer()` wordt geblokkeerd (`blocked: true`), wordt `finishTaskAndReward()` geannuleerd zodat er geen spookmunten/-XP worden toegekend, wordt de resultaatstatus gereset en opent `#active-task-area` opnieuw met het vorige antwoord intact.
- **Verouderde beurt-/rondestatus & concepttekst opgeschoond (`js/app.js`):**
  - `START_GAME`, `START_WHEEL`, `executeProceedToNextTurn()`, `nextRound()` en `kickEliminatedPlayerToSetup()` resetten nu betrouwbaar `currentSharedResultKey`, `lastWheelResult`, `currentTaskCreator` en de `value`/`dataset` (`activeTarget` / `activeChoice`) van `#custom-task-input`, zodat bij 2-spelerpotjes of nieuwe rondes geen oude invoer blijft hangen.
- **Live-synchronisatie van „Volgende beurt“-bevestigingen (`js/app.js`):**
  - `applyGameStateFromFirebase()` synchroniseert voortaan ook `nextTurnVotedPlayers` (inclusief lokale Pass & Play-stemmen) live naar `#next-votes-count`, `#next-votes-total` en `#next-turn-btn`.
- **Race-conditions bij joker-bevestigingen & host-beurtwissels voorkomen (`js/app.js`):**
  - `useSkipJoker()` en `useForceSkipJoker()` controleren spelmodus, beurtspeler, resultaatstatus en jokeraantal opnieuw na `await customConfirm(...)`; de host negeert verlate/dubbele `SUBMIT_CHOICE`- en `FORCE_SKIP`-events waarvan de beurt al voorbij is.
- **Beurtindex bij vertrekkende toeschouwers hersteld (`js/app.js`):**
  - `handlePlayerLeaving()` verlaagt `currentPlayerIndex` correct als een vertrekkende toeschouwer nog vóór de actieve speler in `players[]` stond.

### Overig
- Versie **2.1.19** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.19`; SW **`wop-party-v98`**.

---


## [2.1.18] - 2026-12-13

### Functies & Verbeteringen
- **Admin/Master-bediening voor beide inhoudsfilters in Adminpaneel → Tools (`index.html`, `js/app.js`, `js/wop-socket-client.js`, `server.js`, `database.js`, `lib/lobby-policy.mjs`, `js/content-filter.js`, `regelwerk.html`):**
  - Onder **Adminpaneel → 🛠️ Tools** kunnen accounts met de rol **Admin** of **Master** nu zowel het **🛡️ Scheldwoordenfilter** als het **🧸 Kinder- & familiefilter** (alcohol, drugs & 18+) afzonderlijk aan- en uitzetten.
  - Het tabblad **🛠️ Tools** wordt uitsluitend voor **Admin** en **Master** weergegeven; de server controleert zowel bij `/api/admin/content-filters` (`requireAdmin`) als bij Socket-events (`CHAT_FILTER_SET`, `KIDS_FILTER_SET`, `CONTENT_FILTERS_SET`) autoritatief de rol in de database.
  - Wijzigingen worden blijvend opgeslagen in SQLite (`server_settings` → `content_filter_settings`), direct toegepast op alle actieve lobby's en live via Socket.IO (`filters:updated`), `/api/auth/me` en `/api/content-filters` gesynchroniseerd in het **Duits, Engels en Nederlands**.
  - Beide filterschakelaars werken consequent voor lobbychat, privéberichten/DM's, eigen opdrachten en antwoorden.
- **Verbeterd kinder- & familie- en scheldwoordenfilter + server-side afdwinging (`js/content-filter.js`, `lib/content-filter.mjs`, `lib/lobby-policy.mjs`, `server.js`, `tests/content-filter.test.mjs`):**
  - **Token- & hele-woordcontrole in plaats van substring-matches:** De kinderstammen controleren nu op woordniveau met `word.startsWith(stem)` en scheldwoorden worden op hele woorden gecontroleerd, waardoor onterechte blokkades bij normale woorden zoals *Marsch*, *thorny*, *Scunthorpe*, *Sextant*, *weinen*, *Cockpit*, *Brustschwimmen* en *condominium* verdwijnen.
  - **Eenmalig genormaliseerde blokkeerlijsten:** Alle lijsten worden bij opstarten één keer genormaliseerd (`ä → ae`, `ö → oe`, `ü → ue`, `ß → ss`, diakritische tekens) en ontdubbeld.
  - **Uitgebreide obfuscatie- & homogliefherkenning:** Herkent omzeilingspogingen met scheidingstekens (`s.e.x`, `a-l-k-o-h-o-l`, `s e x`), onzichtbare tekens, Cyrillische/Griekse/fullwidth-/omcirkelde homogliefen, herhaalde letters en uitgebreid leetspeak (`@`, `$`, `€`, `£`, `!`, `|`, `+`, cijfers).
  - **Server-side lobbybeleid & unit-tests:** `evaluateLobbyDataPolicy()` en `sanitizeLobbyStateForPolicy()` dwingen kindermodus-regels, statuslimieten (`horny: 0`, `alcohol: 0`) en filterschakelaars op de server af tegen manipulatie van `localStorage` of `lobby:state_sync`; getest via `npm test`.
  - **Spelregels bijgewerkt (`regelwerk.html`):** Sectie 9 in DE, EN en NL beschrijft nu beide standaard actieve filters en de aan-/uit-bediening door Admin/Master onder **Adminpaneel → Tools** (`datenschutz.html` is ongewijzigd gebleven).

### Overig
- Versie **2.1.18** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.18`; SW **`wop-party-v97`**.

---


## [2.1.17] - 2026-12-13

### Functies & Verbeteringen
- **Kinder- & Familiemodus veel spannender & geoptimaliseerd voor meerdere apparaten op afstand (`js/app.js`, `regelwerk.html`):**
  - **Meer Willekeurige ideeën (`💡 Willekeurig idee`) exclusief in de Kinder- & Familiemodus:** `kidsTruthIdeas` en `kidsDareIdeas` zijn uitgebreid van 15 naar **40 waarheden en 40 opdrachten** in het **Duits, Engels en Nederlands** – boordevol actieve challenges voor **online lobby's op meerdere apparaten op afstand** (voorwerp-sprints in je kamer, toverspreuken, astronautenstappen, kamer-weerberichten en sportcommentator-opdrachten) terwijl **lokaal Pass & Play** op één apparaat precies zo blijft werken.
  - **Geen directe herhalingen bij Willekeurig idee:** `fillTaskIdea()` onthoudt onlangs gekozen kinderideeën (`_recentKidsIdeaPicks`), zodat herhaaldelijk klikken op **💡 Willekeurig idee** steeds verse opdrachten oplevert.
  - **Uitgebreid Kinderrad (36 basis- + telkens 12 seizoensopdrachten):** `kidsWheelSectors` is gegroeid van 24 naar **36 vakken** (o.a. *Raketlancering-sprong*, *Piratenkapitein 2 beurten*, *Luchtgitaar-solo 15 sec.*, *Voorwerp-sprint 20 sec.*, *3-seconden-emotie*, *Onzichtbare ballon 15 sec.*, *Spiegel-challenge 15 sec.*, *Onzichtbare-doos pantomime*, *Dino-gestamp 15 sec.*, *Superhelden-standbeeld*, *Turbo-complimentenchat* en *Tongbreker-duel*); `kidsXmasWheelSectors` en `kidsSilvesterWheelSectors` zijn uitgebreid van 8 naar **12 alcoholvrije seizoensopdrachten** in DE, EN en NL, afgestemd op zowel online spelen op afstand als lokaal samen spelen.
  - **Duidelijkere afzender & modus-uitleg:** `setupCreatorUI()` toont nu ook de bedenker (`· van <Naam>`) en `modeHintKids` / `kidsSubtitle` benadrukken zowel het spelen op meerdere apparaten op afstand als lokaal Pass & Play.
  - **Party-ideeën volledig verwijderd:** `partyTruthIdeas` en `partyDareIdeas` zijn in alle talen uit `js/app.js` verwijderd – willekeurige ideeën bestaan nu uitsluitend nog in de Kinder- & Familiemodus.
  - **Spelregels bijgewerkt (`regelwerk.html`):** De aantallen voor het Kinderrad (36 / 12 / 12) en de 40/40 willekeurige ideeën zijn in DE, EN en NL bijgewerkt (`datenschutz.html` is ongewijzigd gebleven).

### Bugfixes
- **Volledige tekstzichtbaarheid bij langere vragen, opdrachten & antwoorden (`index.html`, `css/style.css`, `js/app.js`):**
  - Het invoerveld voor vragen en opdrachten (`#custom-task-input`) is omgezet van een enkelregelige `<input>` naar een meerregelige `<textarea>` met automatische regelterugloop (`white-space: pre-wrap; overflow-wrap: anywhere`) en automatische hoogte-aanpassing (`autoResizeTaskField()`).
  - Ook `#player-answer-input` groeit nu automatisch mee tijdens het typen en bij het invullen van willekeurige ideeën, zodat langere teksten volledig zichtbaar blijven zonder dat er iets wegvalt.

### Overig
- Versie **2.1.17** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.17`; SW **`wop-party-v96`**.

---


## [2.1.16] - 2026-12-13

### Functies & Verbeteringen
- **Knop „💡 Willekeurig idee“ voortaan alleen in Kinder- & Familiemodus (`index.html`, `js/app.js`, `regelwerk.html`):**
  - In de **Partymodus (Volwassenen 18+)** wordt de knop **💡 Willekeurig idee** (`#ui-task-idea-btn`) nu verborgen en in `fillTaskIdea()` uitgeschakeld, zodat het invoeren van opdrachten weer exact werkt zoals voorheen zonder ideeënknop.
  - Alleen in de **Kinder- & Familiemodus (`isKidsMode()`)** blijft de knop **💡 Willekeurig idee** zichtbaar en actief voor kindvriendelijke ideeën.
  - De **Spelregels (`regelwerk.html`)** zijn in DE, EN en NL dienovereenkomstig bijgewerkt (`datenschutz.html` is ongewijzigd gebleven).

### Overig
- Versie **2.1.16** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.16`; SW **`wop-party-v95`**.

---


## [2.1.15] - 2026-12-13

### Functies & Verbeteringen
- **Kinder- & Familiemodus (Alle leeftijden / vanaf 6 jaar) naast Partymodus (18+) (`index.html`, `css/style.css`, `js/app.js`):**
  - Hosts kunnen bij het aanmaken van de lobby of in de wachtkamer kiezen tussen **🎉 Partymodus (Volwassenen 18+)** en **🧸 Kinder- & Familiemodus (6+ · geen alcohol & 18+)**; de modus synchroniseert live via Socket.IO/server/opslag met alle spelers, blijft behouden bij herladen en toont badges in de header en op de radkaart.
  - **Eigen Kinderrad & Alcoholvrije Seizoensvarianten (DE/EN/NL):** In de Kinder- & Familiemodus schakelt het rad automatisch over op **24 kindvriendelijke opdrachten** (`kidsWheelSectors`) en **8 alcoholvrije kerst- en 8 alcoholvrije oud-&-nieuw-opdrachten voor kinderen** (`kidsXmasWheelSectors`, `kidsSilvesterWheelSectors`) in het Duits, Engels en Nederlands.
  - **Kindvriendelijke status & Willekeurig idee (`💡 Willekeurig idee`):** De sliders en balkjes voor *Horny* en *Alcohol* worden in de kindermodus volledig verborgen; bij het maken van opdrachten vult de nieuwe knop **💡 Willekeurig idee** direct passende waarheden/durven in uit aparte kinder- en partylijsten.
  - **Streng kinderfilter voor opdrachten & lobbychat:** In de Kinder- & Familiemodus blokkeert een woord- en stamfilter naast scheldwoorden ook consequent alcohol-, drugs- en 18+-termen in eigen opdrachten en de lobbychat.
- **Spelregels bijgewerkt naar de nieuwste versie (`regelwerk.html`):**
  - De spelregels zijn in het **Duits, Engels en Nederlands** bijgewerkt (Kinder- & Familiemodus vs. Partymodus 18+, inclusieve kledingwissel-opdrachten, ideeënknop, aangepaste statusbalken, kinderfilter, feedbackstatus en community-gemiddelden). `datenschutz.html` is ongewijzigd gebleven.
- **Community-totalen tonen nu ook het percentage Waarheid vs. Durven (`database.js`, `durchschnitt.html`):**
  - `getOrComputeDailyGlobalAverages()` berekent `truthSharePct` en `dareSharePct` in `totals`; `durchschnitt.html` toont deze verdeling inclusief split-balk in DE/EN/NL direct bij **Community-totalen**.

### Bugfixes
- **Admin-feedback: Afgeronde suggesties verhuizen netjes naar „✅ Afgerond“ (`js/app.js`):**
  - `renderAdminFeedbackList()` filtert bij `improvement` nu op `status !== "resolved"`, zodat suggesties die op **✅ Afgerond** worden gezet direct uit **Suggesties** verdwijnen en alleen nog onder **✅ Afgerond** staan (met betrouwbare cache-update in `setAdminFeedbackStatus()`).

### Overig
- Versie **2.1.15** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.15`; SW **`wop-party-v94`**.

---


## [2.1.14] - 2026-12-13

### Functies & Verbeteringen
- **Inclusieve kledingwissel-radopdrachten voor Mannen, Vrouwen, Anders/Iedereen & Kinderen (`js/app.js`):**
  - Het standaard rad (`wheelSectors`) is uitgebreid van 30 naar **36 opdrachten** met 6 nieuwe **kledingwissel- en stijlacties** (*Bovenstuk ruilen*, *Sokken- & schoenenmix*, *Jassen- & truienruil*, *Pet-, sjaal- & accessoireruil*, *Party- & flirtstijl* en *Dubbele kledingruil*), volledig vertaald in het **Duits, Engels en Nederlands**.
  - Ook *Kledingstuk losser maken (Voor iedereen)* is bijgewerkt zodat **elke kledingopdracht** expliciet opties biedt voor **Mannen**, **Vrouwen**, **Anders / Iedereen** (voor wie zich niet als man of vrouw identificeert) en **optionele, volledig onschuldige varianten als kinderen meespelen**.

### Overig
- Versie **2.1.14** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.14`; SW **`wop-party-v93`**.

---


## [2.1.13] - 2026-12-13

### Functies & Verbeteringen
- **12 nieuwe spannende, flirterige & horny radopdrachten in alle talen (`js/app.js`):**
  - Het standaard rad (`wheelSectors`) is uitgebreid van 18 naar **30 opdrachten**, met 12 nieuwe pikante/flirterige groepsacties (o.a. *Oogcontact 15 sec.*, *Handkus-ronde*, *Spannend compliment*, *Nek- of sleutelbeen-kriebel*, *Laatste hete gedachte*, *Lipbijt-challenge*, *Flirt-keuze*, *Geilheids-check*, *Slow-motion body-roll*, *Verleidelijk fluisteren*, *Kledingstuk iets losser* en *Geheime zwakke plek*), volledig vertaald in het **Duits, Engels en Nederlands**.

### Bugfixes
- **Radopdrachten & rad-interface in alle talen (DE/EN/NL) gecorrigeerd (`js/app.js`):**
  - `resolveWheelSector()` en `findWheelSectorIndexByTitle()` zetten opgeslagen radresultaten (`lastWheelResult`) nu altijd om naar de **eigen gekozen taal** van elke speler – ook na herladen, opnieuw verbinden of wanneer host en spelers verschillende talen gebruiken.
  - Bij het wisselen van taal via `changeLanguage()` worden getoonde radopdrachten (`#wheel-action-title`, `#wheel-action-desc`), radstatus (`ERGEBNIS!` / `RESULT!` / `RESULTAAT!`, `Rad bereit!` / `Wheel ready!` / `Rad is klaar!`) en alle radknoppen direct in de gekozen taal bijgewerkt.
  - Ontbrekende Nederlandse vertalingen in de radfase en gemengde taalresten in seizoens- en standaardradopdrachten zijn opgeschoond.

### Overig
- Versie **2.1.13** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.13`; SW **`wop-party-v92`**.

---


## [2.1.12] - 2026-12-13

### Functies & Verbeteringen
- **Spelersgemiddelden & community-totalen worden nu elke minuut bijgewerkt (`database.js`, `server.js`, `durchschnitt.html`):**
  - `getOrComputeDailyGlobalAverages()` gebruikt voortaan een cache van 60 seconden (`refreshSchedule: 'minute'`) in plaats van een dagelijkse snapshot, aangevuld met een automatische achtergrondvernieuwing elke minuut op de server.
  - `GET /api/global-averages` levert tijdstempels op de seconde nauwkeurig in `Europe/Berlin` inclusief `nextRefreshAt`, `nextRefreshAtBerlin` en `refreshIntervalSeconds: 60`.
  - `durchschnitt.html` ververst automatisch elke 60 seconden (en bij terugkeer naar het tabblad wanneer nodig) zonder flikkering, met bijgewerkte DE/EN/NL-teksten voor minuut-updates.

### Overig
- Versie **2.1.12** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.12`; SW **`wop-party-v91`**.

---


## [2.1.11] - 2026-12-12

### Bugfixes
- **Online- en aanwezigheidsstatus structureel opgelost (`server.js`, `database.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - `GET /api/user/profile` overschrijft de opgeslagen `presenceStatus` bij het laden van het eigen profiel vóór de WebSocket-verbinding niet meer met `offline`, zodat spelers na herladen niet onterecht op `offline` blijven staan.
  - `auth:identify` gebruikt nu de opgeslagen waarde in SQLite als autoritatieve bron en stuurt `auth:identified` terug naar de client, zodat verouderde `localStorage`-waarden (ook bij wisselen van account) de status niet overschrijven; bij uitloggen wordt `wop_presence_status_v1` gewist.
  - `PUT /api/user/profile` weigert `isOnline` en `presenceStatus`, en achtergrond-syncs (`saveUserDataToCloud()`, `setLobbyPresence()`, `updateOnlineStatus()`) overschrijven geen handmatige status meer.
  - `hasLiveSocket()` schoont verbroken sockets direct op in online-, zoek-, vrienden-, DM- en admin-endpoints; `user:heartbeat` en `user:setPresence` herstellen ontbrekende socketregistraties met live updates en `pageshow` herstelt de status bij terugnavigeren via bfcache.
  - De DM-inbox (`GET /api/dm/conversations` + `renderDmInbox()`) toont nu de echte live status (`online`, `away`, `dnd`, `offline`) in plaats van verouderde database-vlaggen en werkt live bij; dubbele ophaalacties en hoofdlettergevoelige zelf-filtering in de onlinelijst zijn verholpen.

### Overig
- Versie **2.1.11** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.11`; SW **`wop-party-v90`**.

---


## [2.1.10] - 2026-12-12

### Functies & Verbeteringen
- **Openbare pagina voor spelersgemiddelden voor alle gebruikers (`durchschnitt.html`, `server.js`, `index.html`, `js/app.js`, `changelog.html`, `impressum.html`, `regelwerk.html`):**
  - Het algemene spelersgemiddelde is verplaatst vanuit het adminpaneel (`#admin-stats-box` / tabblad „📊 Gemiddelde“) naar een eigen zelfstandige pagina (`durchschnitt.html`, DE/EN/NL) die voor **alle gebruikers** (ook direct vanaf het inlogscherm) toegankelijk is.
  - Het nieuwe openbare endpoint `GET /api/global-averages` (vervangt `GET /api/admin/global-averages`) levert dagelijks (`Europe/Berlin`) geaggregeerde community-gemiddelden en -totalen zonder persoonsgegevens of interne moderatiecijfers.
  - De link **„Gemiddelden“** staat nu direct naast **Changelog** in de voettekstlinks (inlogvenster, hoofdvoettekst en informatiepagina's).

### Overig
- Versie **2.1.10** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.10`; SW **`wop-party-v89`**.

---


## [2.1.9] - 2026-12-12

### Bugfixes
- **Cloud-sync, profielvalidatie & volledige accountverwijdering (`database.js`, `server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - `saveUserDataToCloud()` stopt nu daadwerkelijk vóór de eerste hydratie (`return;`) in plaats van standaardwaarden naar de cloud te schrijven, en behoudt `bestMonthlyCoins` en nog niet geladen profielwaarden bij conflicten.
  - `PUT /api/user/profile` en `updateUserProfile()` blokkeren nu ook door de server beheerde tijdstempels/overzichtsvelden, begrenzen numerieke waarden en schonen `items`/`themes`/`badges`/`emotes`-lijsten op; `DocumentReference.set()` meldt mislukte profielupdates als fout.
  - `deleteOwnAccount()` verlaat eerst netjes een actieve lobby en wist voortgangsback-ups, lobbysessies, chatcaches en overzichtsmarkeringen zodat herregistratie geen oude voortgang herstelt; `deleteUser()` verwijdert in SQLite nu ook `user_reports`, `ban_appeals`, `appeal_votes`, `admin_applications`, `application_votes` en `user_period_stats`.
- **Multiplayer-beurten, rad & herverbindingen gestabiliseerd (`js/app.js`, `js/wop-socket-client.js`, `server.js`):**
  - Dubbele WebSocket-aflevering voor `SHOW_TASK` (waardoor getypte antwoorden konden verdwijnen) en `FORCE_SKIP` opgelost.
  - Als de host herlaadt tijdens de radfase zonder resultaat (`lastWheelResult === null`), start `applyGameStateFromFirebase()` de draai automatisch opnieuw en reset `nextRound()` de tekst van `#wheel-container`.
  - Als de huidige opdrachtmaker uitvalt door een leak of kick, wijst `applyEliminationSideEffects()` automatisch een nieuwe maker toe; als de host uitvalt, wordt netjes `LOBBY_CLOSED` verzonden.
  - `joinGame()` reset `restoringLobby` ook bij een fout, `serializePlayersForSync()` / `normalizePlayerEntry()` behouden speler-e-mails en host-reconnects gebruiken `lobby:create` (`restoring: true`) met bijgewerkte `hostSocketId`.
- **Service Worker, onlinelijst & changelog-weergave (`sw.js`, `js/app.js`, `changelog.html`):**
  - `sw.js` cached geen foutieve HTTP-antwoorden (`!res.ok`) meer, herkent geversioneerde bestanden offline via `ignoreSearch` en gebruikt `index.html` alleen nog als fallback voor navigatieverzoeken.
  - Live presence-updates werken nu ook `#online-players-list` bij wanneer `#friends-online-list` verborgen is.
  - `changelog.html` toont ingesprongen subitems nu correct als geneste lijsten en escaped HTML vóór de opmaak van markdown-regels.

### Overig
- Versie **2.1.9** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.9`; SW **`wop-party-v88`**.

---


## [2.1.8] - 2026-12-12

### Bugfixes
- **Blijvend 24/7 ingelogd zonder onverwacht uitloggen (`database.js`, `server.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - `getOrInitSessionSecret()` slaat de ondertekeningssleutel voor sessies nu permanent op in SQLite (`server_settings`), zodat herstarts of updates van de server actieve logins niet meer ongeldig maken.
  - Sessiecookies en -tokens zijn verlengd naar **400 dagen** (`Max-Age` + `Expires`) met automatische **sliding session renewal** in `requireAuth` en `GET /api/auth/me`, zodat spelers 24/7 ingelogd blijven totdat ze zelf uitloggen.
  - `loadUserDataFromCloud()` logt bij tijdelijke server-, proxy- of netwerkfouten (`5xx`, `429`, offline) niet meer uit, behoudt de sessie via lokale back-up (`hydrateStateFromLocalBackup()`) en synchroniseert automatisch opnieuw op de achtergrond (`scheduleCloudProfileRetry()`).
  - Na het herladen van de pagina wordt het sessietoken via `/api/auth/me` hersteld voor Socket.IO en API-verzoeken, en `trackUserIp()` logt alleen nog uit bij een daadwerkelijke account- of IP-ban (`data.banned`).

### Overig
- Versie **2.1.8** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.8`; SW **`wop-party-v87`**.

---


## [2.1.7] - 2026-12-11

### Functies & Verbeteringen
- **Automatisch maand- & jaaroverzicht bij de eerste login (`server.js`, `database.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - Het **jaaroverzicht** verschijnt nu eenmaal per jaar vanaf **1 januari** bij de **eerste login in het nieuwe jaar** voor het afgelopen jaar.
  - Het **maandoverzicht** werkt precies hetzelfde en verschijnt eenmaal per maand vanaf de **1e van de nieuwe maand** bij de **eerste login** voor de afgelopen maand.
  - Beide overzichtsknoppen zijn uit het profiel (`#profile-modal`) verwijderd, en de handmatige tabbladen en periodekeuze zijn uit `#recap-modal` gehaald.
  - Persoonlijke gemiddelden (**„📈 Jouw gemiddelden“**) blijven beschikbaar in het profiel en het dagelijkse spelersgemiddelde blijft beschikbaar voor Admins & Masters.
  - `checkRecapPopups()` wordt nu aangeroepen vanuit `showLoggedInState()` zodat het overzicht direct na het inloggen betrouwbaar verschijnt.

### Overig
- Versie **2.1.7** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.7`; SW **`wop-party-v84`**.
- `datenschutz.html` is volgens afspraak volledig ongewijzigd gebleven.

---


## [2.1.6] - 2026-12-11

### Functies & Verbeteringen
- **Maand- & jaaroverzichten met gemiddelden (`database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - Nieuwe SQLite-tabel `user_period_stats` houdt per maand (`YYYY-MM`) en jaar (`YYYY`) verdiende XP, munten, waarheden, opdrachten, speeltijd, sessies, actieve dagen, gebruikte jokers en hoogste reeks bij.
  - Nieuwe endpoints `GET /api/user/recap-status`, `GET /api/user/recap` en `POST /api/user/recap/seen` leveren persoonlijke terugblikken inclusief gemiddelden (per actieve dag, per sessie, per maand en Waarheid/Opdracht-verhouding).
  - Aan het einde van de maand en rond 1 januari (voor het afgelopen jaar) verschijnt automatisch een eenmalig overzichtsvenster (`#recap-modal`); daarnaast is elk overzicht altijd op te vragen via het profiel.
- **Persoonlijke gemiddelden in het profiel (`index.html`, `js/app.js`):**
  - Nieuwe sectie **„📈 Jouw gemiddelden“** in het profiel toont gemiddelde speeltijd per dag, XP/munten/taken per sessie en per dag, munten per maand en de Waarheid/Opdracht-verhouding.
- **Dagelijks spelersgemiddelde voor Admins & Masters (`database.js`, `server.js`, `index.html`, `js/app.js`):**
  - Nieuw endpoint `GET /api/admin/global-averages` (alleen toegankelijk voor `admin` en `master`) berekent één keer per dag (`Europe/Berlin`) het gemiddelde over alle niet-geblokkeerde spelers en slaat deze op in `server_settings`.
  - Nieuw tabblad **„📊 Gemiddelde“** (`#admin-stats-box`) in het Admin-paneel toont het dagelijkse spelersgemiddelde, activiteitscijfers en community-totalen.

### Overig
- Versie **2.1.6** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.6`; SW **`wop-party-v83`**.
- `datenschutz.html` is volgens afspraak volledig ongewijzigd gebleven.

---


## [2.1.5] - 2026-12-11

### Functies & Verbeteringen
- **iPhone- & mobiele vormgeving uitgebreid verbeterd (`index.html`, `css/style.css`, `js/app.js`, `js/cookie-consent.js`, `changelog.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`):**
  - `viewport-fit=cover`, Safe-Area marges (`env(safe-area-inset-*)`), `100dvh`-hoogtes voor modals/subpagina's en wereldwijde `overflow-x: hidden` voorkomen dat randen of bovenkanten van vensters op een iPhone worden afgesneden.
  - Consistente `overflow-wrap: anywhere`, `min-width: 0` en `flex-wrap: wrap` zorgen dat lange teksten, lobbycodes, opdrachtkaarten, ban-redenen, Sileo-meldingen, cookiedialogen en dynamische Vrienden-/Online-/Admin-/Ranglijst-rijen altijd volledig binnen het scherm blijven.
  - De onderste navigatiebalk (`.app-bottom-nav`), Vrienden-tabs (2×2-raster op smalle iPhones), Admin-tabs, Pass & Play-invoer, chatbalk en juridische/changelogpagina's sluiten nu netjes aan op smalle iPhone-schermen (320px–430px).

### Overig
- Versie **2.1.5** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.5`; SW **`wop-party-v82`**.

---


## [2.1.4] - 2026-12-11

### Bugfixes
- **Crash bij vriendschapsverzoeken verholpen (`js/app.js`):**
  - `renderFriendRequests()` zet numerieke SQLite-ID's nu eerst om naar strings voordat HTML-attributen worden ge-escaped, wat een `TypeError: req.id.replace is not a function` voorkomt.
- **Pass & Play & rondestatus opgelost (`js/app.js`):**
  - Niet-host clients kunnen eigen lokale Pass & Play-stoelen vóór de start nu betrouwbaar verwijderen zonder dat de volgende spelerupdate ze terugzet.
  - `sendCustomTask()` gebruikt nu `currentTaskCreator` zodat opdrachten van een lokale Pass & Play-speler de juiste maker tonen.
  - `startOnlineGame()`, `START_GAME` en `endRoundToLobby()` resetten nu de `eliminated`-status van alle spelers (inclusief lokale stoelen) voor de volgende ronde.
- **Lobby verlaten, beurt-sync & rad-stemming gefixt (`js/app.js`, `server.js`):**
  - `handlePlayerLeaving()` vergelijkt namen nu hoofdletterongevoelig, corrigeert `currentPlayerIndex`, verwijdert stemmen van vertrekkende spelers en voorkomt vastlopers als een actieve speler of opdrachtmaker midden in het spel vertrekt.
  - `cleanupAndResetLobby()` wist opgeslagen lobbychat nu via de vorige lobbycode voordat `activeLobbyCode` wordt leeggemaakt.
  - Dubbele `lobby:create`-aanroep verwijderd en `server.js` behoudt nu bestaande lobbygegevens wanneer de host herverbindt (`restoring`).
  - Typfout in DOM-ID voor totale rad-stemmen (`round-votes-total`) en hoofdlettergevoelige naamcontroles in `applyEliminationSideEffects()` en `performPlayerElimination()` verholpen.
- **Meldingen, vertalingen & HTML-escaping (`js/app.js`, `js/wop-socket-client.js`, `index.html`):**
  - Meldingen bij verbanning of accountverwijdering (`auth:banned`, `auth:deleted`, `trackUserIp` 403) wachten nu op `customAlert` voordat wordt uitgelogd of herladen.
  - Dubbele/ontbrekende vertaalsleutels opgeschoond (`de`/`en`), dode handler verwijderd en dynamische spelersnamen en lobbycodes veilig ge-escaped.

### Overig
- Versie **2.1.4** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.4`; SW **`wop-party-v81`**.

---


## [2.1.3] - 2026-12-11

### Functies & Verbeteringen
- **Verplichte ban-reden voor Admins/Masters & opname in bezwaar (`server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - `POST /api/admin/user/ban` vereist nu verplicht een duidelijke ban-reden (minimaal 5 tekens) zonder stille standaardwaarde; ook IP-banmeldingen bij het inloggen sturen nu `banReason` mee.
  - Nieuw meertalig ban-venster (`#admin-ban-modal` in DE / EN / NL) in het Admin-paneel met snelle keuzeknoppen, verplichte invoercontrole, IP-blokkeeroptie en weergave van de ban-reden in de Admin-gebruikerslijst.
  - Gebande spelers zien hun ban-reden duidelijk in `#ban-appeal-modal` en kunnen deze met één klik via **„📋 Reden in bezwaar opnemen“** direct in hun bezwaartekst invoegen.

### Overig
- Versie **2.1.3** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.3`; SW **`wop-party-v80`**.

---


## [2.1.2] - 2026-12-11

### Functies & UI
- **App-versienummer al zichtbaar vóór inloggen of account aanmaken (`index.html`):**
  - Het versienummer (`#auth-version`) staat nu ook direct in de voettekst van het inlog-/registratievenster (`#auth-modal`) naast „Cookies“, zodat het al zichtbaar is voordat een account wordt aangemaakt of ingelogd.

### Overig
- Versie **2.1.2** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.2`; SW **`wop-party-v79`**.

---


## [2.1.1] - 2026-12-11

### Bugfixes
- **Kort oplichten van het inlogscherm bij herladen verholpen (`index.html`, `js/app.js`):**
  - De CSS-regel in `#wop-early-auth-hide` matcht nu zowel `html.wop-authed` als `body.wop-authed`, en de klasse `wop-authed` wordt direct na het openen van `<body>` synchroon gezet – nog vóór `#auth-modal` wordt geparsed of `js/app.js` is geladen.
  - Sessieherkenning bij opstarten controleert nu op een opgeslagen `wop_user_email_v6` (ook als `wop_user_name_v6` leeg is), verbergt `#auth-modal` direct, vangt tijdelijke laadfouten op zonder leeg scherm en verwijdert `wop-authed` netjes bij het verwijderen van een account.

### Overig
- Versie **2.1.1** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.1`; SW **`wop-party-v78`**.

---


## [2.1.0] - 2026-12-08

### Bugfixes & Verbeteringen
- **Meldingen buiten de app betrouwbaar gemaakt (`server.js`, `sw.js`, `js/wop-socket-client.js`, `js/app.js`, `index.html`):**
  - `isUserActiveInApp()` in `server.js` controleert nu naast een actieve socketverbinding ook op `userInfo.isVisible === true`, zodat Web Push-meldingen ook worden verstuurd bij geminimaliseerde app, tabbladwissel of een niet-gefocust venster.
  - `js/wop-socket-client.js` en `js/app.js` geven voorgrondstatus en vensterfocus (`visibilitychange`, `focus`, `blur`, `pagehide`, `beforeunload`) nauwkeurig door aan server en Service Worker.
  - `sw.js` onderdrukt pushmeldingen niet langer ten onrechte wanneer de app gesloten is of binnen een venster van 15 seconden na vertrek, en ontdubbelt meldingen via `recentShownTags`.
  - Inkomende **privéberichten**, **lobby-uitnodigingen**, **vriendschapsverzoeken** (inclusief Web Push vanaf de server in `/api/social/friend-request`) en **feedback-statusupdates** tonen nu systeemmeldingen buiten de voorgrond, en geopende DM-chats worden op de achtergrond niet meer automatisch als gelezen gemarkeerd.
  - `registerPushSubscription()` vernieuwt bestaande subscriptions automatisch bij een gewijzigde VAPID-sleutel en `NOTIFICATION_CLICK` opent direct DMs, vriendschapsverzoeken of feedback.

### Overig
- Versie **2.1.0** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.1.0`; SW **`wop-party-v77`**.

---


## [2.0.99] - 2026-12-08

### Functies & Bugfixes
- **Feedback-filters in het Admin-paneel vernieuwd (`index.html`, `js/app.js`):**
  - De filterknop **„Alles“** (`#admin-fb-filter-all`) en de bijbehorende vertalingen (`msgFbFilterAll`) zijn in alle talen (DE / EN / NL) verwijderd; het overzicht opent nu standaard op **„Bugs“**.
  - Bugs die als **„✅ Afgehandeld“** zijn gemarkeerd verdwijnen uit de weergave **„Bugs“** (`t === "bug" && st !== "resolved"`) en verschijnen pas onder **„✅ Afgehandeld“** zodra hun status op afgehandeld is gezet.

### Overig
- Versie **2.0.99** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.99`; SW **`wop-party-v76`**.

---


## [2.0.98] - 2026-12-08

### Functies & Verbeteringen
- **Categorie-vragenlijst bij speler melden in alle talen (`index.html`, `css/style.css`, `js/app.js`, `server.js`):**
  - Het meldingsvenster (`#report-user-modal`) toont nu voor elke meldcategorie (**Intimidatie / belediging**, **Valsspelen / manipulatie**, **Spam / reclame**, **Ongepast gedrag**, **Overig**) een bijpassende meertalige vragenlijst (DE / EN / NL) met gerichte vragen over o.a. locatie, soort en frequentie.
  - Antwoorden worden vóór verzending gevalideerd en overzichtelijk opgeslagen samen met eventuele extra details (limiet uitgebreid naar 2000 tekens), zodat admins direct de precieze aanleiding van een melding begrijpen.

### Overig
- Versie **2.0.98** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.98`; SW **`wop-party-v75`**.

---


## [2.0.97] - 2026-12-08

### Bugfixes
- **Meldingsvenster opent direct boven „Vrienden & Online“ (`css/style.css`):**
  - `#report-user-modal.modal-overlay` heeft nu `z-index: 10070 !important`, zodat het meldingsvenster bij het klikken op „🚩 Melden“ meteen zichtbaar boven `.app-page`-pagina's (zoals Vrienden & Online) verschijnt in plaats van pas na het verlaten ervan.

### Overig
- Versie **2.0.97** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.97`; SW **`wop-party-v74`**.

---


## [2.0.96] - 2026-12-08

### Bugfixes & Privacy
- **E-mailadres verborgen in het meldingsvenster (`js/app.js`):**
  - `openReportUserModal()` toont in `#ui-report-target` voortaan alleen nog de spelersnaam – het e-mailadres is niet langer zichtbaar bij het melden van een speler.

### Overig
- Versie **2.0.96** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.96`; SW **`wop-party-v73`**.

---


## [2.0.95] - 2026-12-08

### Bugfixes & UI
- **Ruimte tussen „Instellingen“ en „Statistieken“ in het profiel hersteld (`index.html`, `css/style.css`):**
  - De `margin-top: 0`-overschrijving op het statistiekenvak (`#profile-stats-box`) verwijderd en duidelijke verticale tussenruimte (`margin-bottom: 12px` op `#profile-settings-entry`, `margin-top: 12px` op `#profile-stats-box`) toegevoegd zodat de secties niet meer tegen elkaar aan geplakt zitten.

### Overig
- Versie **2.0.95** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.95`; SW **`wop-party-v72`**.

---


## [2.0.94] - 2026-12-08

### Bugfixes
- **Toeschouwers volledig onzichtbaar bij betreden en verlaten (`server.js`, `js/app.js`):**
  - Toeschouwers sturen bij het verlaten van de lobby geen `LEAVE_LOBBY` meer en geven `isSpectator: true` mee aan `lobby:leave`.
  - `server.js` onderdrukt `lobby:player_joined`, `lobby:player_left`, `lobby:players_updated` en lobby-`social:presence` voor toeschouwers, zodat er geen systeemmelding „heeft de lobby verlaten“ meer in de chat verschijnt.
- **In-game chat gerepareerd & verzendstatus toegevoegd (`js/app.js`, `server.js`, `css/style.css`):**
  - Dubbele deduplicatie op `sender|text` in `chatSeenIds` verwijderd (nu strikt op uniek `msgId`), zodat eigen, ontvangen en herhaalde berichten altijd direct zichtbaar zijn.
  - Verzendstatus-indicator (`⏳` verzenden → `✓` bevestigd via server-ack op `lobby:data` → `⚠️` mislukt/offline) en eigen berichtstijl toegevoegd.
  - Chat-validatie in `server.js` (`lobby:data`) controleert nu ook `socketUsers`-e-mail, `hostEmail` en room-lidmaatschap (`socket.rooms`).

### Verbeteringen
- **Sneller wisselen bij bevestigen & betere prestaties (`js/app.js`, `css/style.css`):**
  - `submitAnswer()`, `submitDareDone()`, `sendCustomTask()`, `sendData()` en `handleNextTurnVote()` versturen WebSocket-events en schakelen de UI direct om, terwijl `finishTaskAndReward()` / `saveUserDataToCloud()` asynchroon en gebundeld op de achtergrond draaien.
  - Incrementele chat-synchronisatie (`mergeIncomingLobbyChatHistory()`) in `applyGameStateFromFirebase()`, DOM-render-overslaan bij ongewijzigde spelers-/statuslijsten en snellere 40ms `scheduleSaveGameState()`-debounce.
  - O(1) DOM-toevoeging in chat, lichtere sneeuw-/vonkeffecten (`contain: strict`, zonder `drop-shadow`), `background-attachment: fixed` op vaste overlays verwijderd en pauzeren van countdown-ticks bij verborgen tabblad.

### Overig
- Versie **2.0.94** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.94`; SW **`wop-party-v71`**.

---


## [2.0.93] - 2026-12-06

### Nieuwe functies & seizoensevents
- **Kerstavond-special exclusief op 24-12-2026 (`database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Ééndags-event (24-12-2026, Europe/Berlin):** Eenmalig kerstavondcadeau, feestelijke `.heiligabend-mode`-bannerknop en -modal, plus spelbonussen gedurende de hele dag (**2× XP** en **+5 bonusmunten** per opdracht in `addRewards()`, **+50 XP** i.p.v. +25 XP bij het rad van fortuin in `runWheelAnimation()`). Schakelt op `25-12-2026` automatisch weer uit.
- **Feedbackstatus „In behandeling“ & gebruikersmeldingen (`database.js`, `server.js`, `js/wop-socket-client.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - Admins en Masters kunnen feedback zetten op **Open (`open`)**, **🛠️ In behandeling (`in_progress`)** of **✅ Afgerond (`resolved`)** en in het adminpaneel op status filteren.
  - Zodra feedback op `in_progress` wordt gezet, ontvangt de speler direct een melding (live WebSocket-toast, Web Push op de achtergrond en offline wachtrij bij het eerstvolgende inloggen).
  - Spelers zien in het feedbackvenster onder **„Mijn feedback & status“** live de status van hun eigen inzendingen met een meldingsbadge (`#hud-fb-badge`).

### Bugfixes & verbeteringen
- **Gemiddelde speeltijd (`Ø Speeltijd`) voor alle deelnemers opgelost (`server.js`, `database.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - Atomaire opslag via `/api/user/record-playtime` (`keepalive: true`) en noodopslag via `wop_pending_playtime_v1` bij `pagehide`, zodat sessieduur betrouwbaar wordt bijgehouden voor **alle** actieve deelnemers (host én spelers) bij verlaten, lek/kick, sluiten van de lobby, terugkeer naar de lobby, herstart van een ronde, herladen en sluiten van het tabblad.
- **Privacyverklaring & Spelregels bijgewerkt (`datenschutz.html`, `regelwerk.html`):**
  - Alle taalversies (DE/EN/NL) bijgewerkt met de kerstavond-special, feedbackstatus & -meldingen, speeltijd-tracking en `wop_heiligabend_claimed` / `wop_pending_playtime_v1`.

### Overig
- Versie **2.0.93** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.93`; SW **`wop-party-v70`**.

---


## [2.0.92] - 2026-12-06

### Nieuwe functies & seizoensevents
- **Oudejaars-countdown, Oudejaarseditie & Oud-en-nieuw-achtergrond (`index.html`, `css/style.css`, `js/app.js`):**
  - **Oudejaars-countdown (25-12-2026 t/m 01-01-2027):** Zodra **25-12-2026** (Europe/Berlin) begint, start precies op de plek van de kerstcountdown (`#xmas-season-bar`) de countdown tot `01-01-2027 00:00:00` (inclusief nieuwjaarsgroet op `01-01-2027`).
  - **Oudejaarseditie & achtergrond (29-12-2026 t/m 01-01-2027):** Activeert de speciale middernacht-/vuurwerkachtergrond (`theme-silvester-default`), geanimeerde vonkjes (`.wop-sparkle`), oud-en-nieuwteksten in DE/EN/NL, 12 nieuwjaars-radsectoren en 10 oudejaars-emoji's (`🎆`–`🎈`).
  - **Automatische terugkeer vanaf 02-01-2027:** Zodra `02-01-2027` aanbreekt, schakelt de app (zowel bij opstarten in `index.html` als live bij datumwissel) automatisch terug naar de normale standaardversie.

### Bugfixes & verbeteringen
- **Oorspronkelijke SQLite-databaseverbinding hersteld (`database.js`, `package.json`):**
  - `database.js` maakt weer rechtstreeks verbinding met de oorspronkelijke **SQLite-database (`wop.sqlite` / `DATABASE_PATH`)** in WAL-modus voor alle 16 tabellen met automatische kolom-migraties (primair via `sqlite3` met een naadloze `node:sqlite`-fallback).
  - Verbeterde login via gebruikersnaam (`getUsersByEmailOrName()`): herkent bij meerdere accounts met dezelfde naam het bijpassende wachtwoord (of vraagt gericht om het e-mailadres bij gelijke combinaties).
- **Privacy & Regels bijgewerkt (`datenschutz.html`, `regelwerk.html`):**
  - Bijgewerkt naar de actuele stand in DE/EN/NL (SQLite-database, inloggen met e-mail of gebruikersnaam, meldingen, banbezwaren, admin-sollicitaties en de kerst-/oudejaarsedities inclusief effectenschakelaar).

### Overig
- Versie **2.0.92** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.92`; SW **`wop-party-v69`**.

---


## [2.0.90] - 2026-12-06

### Bugfixes
- **Login- en registratieflow opgelost (`js/app.js`, `server.js`, `database.js`):**
  - **Session-restore race condition verholpen:** `loadUserDataFromCloud()` wacht nu op `logoutUser()` en geeft een boolean terug, zodat ontbrekende of verlopen profielen niet langer via `showLoggedInState()` in een half ingelogde toestand belanden.
  - **Inloggen met e-mail of gebruikersnaam:** `getUserByEmailOrName()` toegevoegd in `database.js` zodat spelers met zowel e-mailadres als unieke gebruikersnaam kunnen inloggen (`loginUser()` gebruikt vervolgens het canonieke e-mailadres).
  - **Registratie & verificatie zonder SMTP/DNS-blokkade:** Onbevestigde accounts worden bij hervatte registratie of login automatisch geactiveerd als SMTP niet geconfigureerd is (`needsVerification: false`); `domainCanReceiveEmail()` blokkeert geldige domeinen niet meer bij tijdelijke DNS-timeouts.
  - **UX & opschoning:** Dubbelklik-beveiliging (`_loginInFlight`) met laadstatus bij inloggen, Enter-ondersteuning in de invoervelden, consistent `.trim()` bij wachtwoord wijzigen/resetten en volledige opschoning van modals/status bij `logoutUser()`.

### Overig
- Versie **2.0.90** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.90`; SW **`wop-party-v67`**.

---


## [2.0.89] - 2026-12-06

### Bugfixes
- **502 Bad Gateway onder Nginx/PM2 opgelost (`server.js`, `package.json`, `ecosystem.config.cjs`):**
  - `server.js` respecteert nu weer `process.env.PORT` (bijv. `3002` achter Nginx op Ubuntu) en wijkt alleen bij een directe poortbotsing met `NGINX_PORT` uit naar `DEFAULT_APP_PORT`.
  - Hardcoded `PORT=3000` verwijderd uit de `start`-/`dev`-scripts in `package.json`, zodat `.env` en PM2-poortinstellingen correct worden toegepast.
  - `ecosystem.config.cjs` stelt voor PM2 nu naast `PORT: 3002` ook `WOP_PORT: 3002` in.

### Overig
- Versie **2.0.89** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.89`; SW **`wop-party-v66`**.

---


## [2.0.88] - 2026-12-06

### Bugfixes
- **WebSocket-verbreking (`io server disconnect`) opgelost (`js/wop-socket-client.js`, `server.js`, `js/app.js`):**
  - `pagehide`-offlinebeacon stuurt nu specifiek de eigen `socketId` mee en slaat `bfcache`-freeze (`event.persisted`) over, zodat herladen of extra tabbladen geen actieve verbindingen meer sluiten.
  - `/api/user/offline` verwijdert alleen de gemelde socket en houdt de gebruiker online zolang er andere actieve sockets bestaan.
  - `updateOnlineStatus(false)` meldt bij uitloggen netjes af via `auth:logout` in plaats van opnieuw `auth:identify` te sturen; de periodieke socket-opschoning behoudt lopende lobby's.
- **WebSocket `transport error` & verbindingsstabiliteit (`js/wop-socket-client.js`, `server.js`):**
  - Server gebruikt snellere keepalive (`pingInterval: 20000`, `pingTimeout: 45000`), `httpCompression: false` en CORS-credentials (`credentials: true`); `.js`/`.css`-bestanden worden met `Cache-Control: no-cache, must-revalidate` geserveerd.
  - Client gebruikt `withCredentials: true`, vangt `upgradeError` en herhaalde `websocket`-verbindings-/transportfouten automatisch op met HTTP long-polling en voorkomt onnodige waarschuwingen bij automatisch opnieuw verbinden.
- **Beveiliging (`/api/users/online`):** Gevoelige gebruikersvelden worden via `stripSensitiveUserFields()` verwijderd.

### Overig
- Versie **2.0.88** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.88`; SW **`wop-party-v65`**.

---


## [2.0.87] - 2026-12-06

### Verbeteringen
- **Taalkeuze-label geünificeerd (`index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`):** De Nederlandse taaloptie heet in alle taalselectors en taalknoppen nu overal **`🇳🇱 Netherlands`** (voorheen `🇳🇱 Nederlands`).

### Overig
- Versie **2.0.87** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.87`; SW **`wop-party-v63`**.

---


## [2.0.86] - 2026-12-05

### Bugfixes
- **Admin-sollicitatie meervoudige stemming (`database.js`, `js/app.js`):** Beslissing pas als **alle** Admins/Masters gestemd hebben (of na de 3-dagen-termijn). Vroege beslissing bij gewicht ≥ 2 (één Master) verwijderd. Na termijn: meerderheid op gewicht, anders afwijzing.
- **E-mail sollicitant verborgen:** API stuurt geen sollicitant-/stemmer-e-mails meer naar clients; UI toont alleen naam en voortgang (x/y gestemd).

### Overig
- Versie **2.0.86**; `?v=2.0.86`; SW **`wop-party-v62`**.

---

## [2.0.85] - 2026-12-05

### Bugfixes
- **Regelwerk DE – rollentabel (`regelwerk.html`):** Admin- en Master-rechten in het Duitse taalblok stonden nog in het Engels (“invisible spectator mode”, “grant/remove XP” enz.). Volledig naar het Duits vertaald; Engelse rollentabel parallel aangevuld (Admin en Master gescheiden, inclusief melden/bezwaar).

### Overig
- Versie **2.0.85**; `?v=2.0.85`; SW **`wop-party-v61`**.

---

## [2.0.84] - 2026-12-05

### Bugfixes
- **Spelerstatus bereikbaar:** Statuspaneel verplaatst **boven** de live-chat; instellingen-modal met hoger z-index en scrollbaar (pipi/blaas, energie enz. weer selecteerbaar op mobiel).
- **Dubbele chatberichten in lobbies:** Met actieve WebSocket verwerkt de host lobby-berichten niet meer via het oude Firebase/shim-pad; host-`sendData` slaat tweede `handleIncomingData` over voor lokaal al getoonde chat.

### Overig
- Versie **2.0.84**; SW **`wop-party-v60`**.

---

## [2.0.83] - 2026-12-05

### Bugfixes
- **Feedback verzenden gerepareerd (`js/app.js`):** `submitFeedback()` gebruikte nog het oude Firebase-pad (`db.collection("feedback").add`). Omgezet naar `POST /api/feedback` (SQLite). Firebase-fallback in `renderAdminFeedbackList` en `deleteFeedback` verwijderd – alleen nog REST/SQLite.

### Nieuwe functies
- **Admin-sollicitatieprocedure:**
  - Ingelogde gebruikers (geen Admin/Master, niet verbannen) kunnen via een formulier met meerdere vragen solliciteren als **Admin**.
  - Vragen (DE/EN/NL): motivatie, speelervaring, moderatie-ervaring, omgaan met toxische spelers, beschikbaarheid, regels accepteren.
  - Nieuwe DB-tabellen: `admin_applications`, `application_votes`.
  - API: `POST /api/admin/applications`, `GET /api/admin/applications`, `GET /api/admin/applications/pending`, `POST /api/admin/applications/vote`.
  - **Stemming** door bestaande Admins en Masters (Master-stem gewicht 2, Admin gewicht 1).
  - Peiling loopt **3 dagen** of **tot alle** Admins/Masters hebben gestemd – daarna automatische beslissing (meerderheid; bij gelijke stand afwijzing).
  - Bij goedkeuring wordt de rol van de sollicitant automatisch op `admin` gezet.
  - Admin-panel: nieuw tabblad **Sollicitaties**; prompt voor openstaande stemmen vergelijkbaar met bezwaarschriften.

### Overig
- Versie **2.0.83**; `?v=2.0.83`; SW **`wop-party-v59`**.

---

## [2.0.82] - 2026-12-05

### Bugfixes
- **E-mailverificatievenster (`#email-verify-overlay`) zichtbaar boven Kerst-/Auth-modals:** `body.theme-christmas-default .modal-overlay` zette `z-index: 10040 !important` met een dekkende achtergrond, waardoor `#email-verify-overlay` (`z-index: 10000`) verborgen bleef achter `#auth-modal`. Verhoogd naar `z-index: 10090 !important` (boven `#wop-snow-layer` `10055`), voorzien van een Annuleer-knop, autofocus & Enter-bevestiging en volledige DE/EN/NL-teksten. Ook verhoogd: `#badge-detail-overlay` (`10080 !important`) en `#forgot-password-modal` / `#ban-appeal-modal` (`10070 !important`).
- **WebSocket `transport error`-herverbindingslus opgelost:**
  - Conflicterende handmatige `socket.connect()`-aanroepen bij `transport error`, `transport close` en `ping timeout` verwijderd (handmatige reconnect alleen nog bij `io server disconnect` indien niet verbannen/verwijderd) en `reportVisibility()` beveiligd met `!socket.active`.
  - Automatische sessie-fallback naar stabiele HTTP long-polling toegevoegd bij herhaalde `transport error`-meldingen binnen 25s.
  - Server-side `io.engine` `connection_error`-logging en `map $http_upgrade $connection_upgrade` (`proxy_set_header Connection $connection_upgrade;`) in `nginx-wop.conf` toegevoegd.

### Overig
- Versie **2.0.82**; `?v=2.0.82`; SW **`wop-party-v58`**.

---

## [2.0.81] - 2026-12-05

### Bugfixes
- **Admin Delete / Ban HTTP 500 opgelost (`broadcastPresence`):** Ontbrekende helper `broadcastPresence(email, isOnline, presenceStatus)` toegevoegd in `server.js`, zodat `DELETE /api/admin/user` en `POST /api/admin/user/ban` het `social:presence`-event zonder `ReferenceError` verzenden en HTTP 200 teruggeven.
- **Registratie-lus (`HTTP 409`) & dubbel verzenden opgelost:**
  - Niet-geverifieerde accounts (`emailVerified = 0`, niet verbannen) blokkeren `POST /api/auth/register` niet langer permanent met HTTP 409, maar hervatten de registratie (`resumed: true`, HTTP 200) met bijgewerkte gegevens en een nieuwe verificatiecode.
  - In-flight vergrendeling (`_registerInFlight`) en uitgeschakelde knoppen (`#ui-btn-register`, `#ui-btn-login`) toegevoegd aan `registerUser()` (`js/app.js`), en de overbodige `PUT /api/user/profile`-aanroep na registratie verwijderd.
  - Expliciete SMTP-timeouts (8s connect/greeting, 10s socket) toegevoegd aan `nodemailer` en `sendRawTlsEmail`.
- **Herrijzenis van verwijderde accounts voorkomen:** `PUT /api/user/profile` geeft nu HTTP 404 terug als een account niet bestaat (geen automatische aanmaak van placeholder-accounts meer) en verwijdert gevoelige velden uit het antwoord.
- **Admin-gebruikerslijst gestabiliseerd:** `renderAdminUserList()` gebruikt een monotone request-sequence-guard tegen race-conditions, schrijft de DOM in één keer en toont een badge `Niet geverifieerd` bij `emailVerified === false`.

### Overig
- Versie **2.0.81**; `?v=2.0.81`; SW **`wop-party-v57`**.

---

## [2.0.80] - 2026-12-04

### Verbeteringen
- **Bezwaar-stemming 1 dag:** Elk ban-bezwaar is **24 uur** stembaar na indiening; daarna verloopt het en **blijft de ban**.
- **Login-prompt Admin/Master:** Bij login (en sessie-herstel) zien Admin/Master met openstaande stemmen een **stemdialog** (DE/EN/NL).
- **Resterende tijd** in de lijst en prompt.

### Overig
- Versie **2.0.80**; `?v=2.0.80`; SW **`wop-party-v56`**.

---

## [2.0.79] - 2026-12-04

### Nieuwe functies
- **Spelers melden:** Ingelogde gebruikers kunnen anderen melden via Vrienden/Online. Adminpaneel → tab **Meldingen**.
- **Ban-bezwaar:** Login met geblokkeerd account opent bezwaardialoog voor Admin/Master.
- **Stemming over bezwaren:** Admin/Master stemmen **Deblokkeren** / **Gebanned houden**. Master-stem telt dubbel; beslissing bij gewicht 2.
- **Taalafhankelijke UI:** Teksten volgen de huidige speltal (DE/EN/NL).

### Overig
- Versie **2.0.79**; `?v=2.0.79`; SW **`wop-party-v55`**.

---

## [2.0.78] - 2026-12-04

### Verbeteringen
- **Profiellayout:** Online-status → **Instellingen** → Statistieken → Badges (Instellingen **boven** de statistieken).
- **Regels & Privacy** bijgewerkt naar **v2.0.78** (gem. speeltijd, Master-XP, instellingenvenster, opgeslagen sessies).

### Overig
- Versie **2.0.78**; `?v=2.0.78`; SW **`wop-party-v54`**.

---

## [2.0.77] - 2026-12-04

### Verbeteringen
- **Online-status bovenaan in profiel:** Het blok **„🟢 Online-status“** staat nu **boven de statistieken** (direct onder avatar/naam).

### Overig
- Versie **2.0.77**; `?v=2.0.77`; SW **`wop-party-v53`**.

---

## [2.0.76] - 2026-12-04

### Nieuwe functies
- **Gemiddelde speeltijd in profiel (`js/app.js`, `database.js`, `index.html`):**
  - Nieuwe statistiek **„Gem. speeltijd“** in de profielstatistieken.
  - Per afgeronde sessie (≥ 15 s) worden duur en sessieteller opgeslagen (`totalPlaySeconds`, `playSessionCount`).
  - Weergave als gemiddelde (mm:ss of h:mm).

### Verbeteringen
- **Instellingen als eigen venster:**
  - Knop **„⚙️ Instellingen“** direct onder de statistieken.
  - Opent een **eigen modal** (niet meer als inklapbaar paneel in het profiel).
  - **Meldingen aan/uit** verplaatst naar Instellingen (samen met sneeuw & wachtwoord wijzigen).

### Overig
- Versie **2.0.76**; `?v=2.0.76`; SW **`wop-party-v52`**.

---

## [2.0.75] - 2026-12-04

### Nieuwe functies
- **Master: XP aan spelers geven (`js/app.js`, `server.js`, `database.js`):**
  - In het Admin-paneel (gebruikerslijst) kunnen **Master-accounts** XP toekennen of aftrekken bij individuele spelers.
  - Per gebruiker: invoerveld + knop **„XP +“**; bevestiging vóór de actie.
  - Server: `POST /api/admin/user/grant-xp` (alleen Master; max. ±100.000 XP per actie; XP daalt nooit onder 0).
  - Nieuwe DB-hulpfunctie `grantUserXp()`.
  - Huidige XP wordt in de gebruikerslijst getoond.
  - Admins en moderators hebben **geen** toegang tot deze actie.

### Overig
- Versie **2.0.75**; `?v=2.0.75`; SW **`wop-party-v51`**.

---

## [2.0.74] - 2026-12-03

### Verbeteringen
- **Kerst-rad behoudt bestaande sectoren (`js/app.js`):**
  - Tijdens het kerstseizoen (`isChristmasDefaultSeason`, t/m **28-12-2026**, Europe/Berlin) gebruikt het rad **normale sectoren plus kerstsectoren** (`wheelSectors` + `xmasWheelSectors`).
  - Kerstsectoren alleen in die periode; daarna weer alleen de standaardsectoren.
  - Waarheid-/opdracht-taken ongewijzigd.
  - `getActiveWheelSectors()` levert de gemengde of alleen de basislijst.

### Overig
- Versie **2.0.74**; `?v=2.0.74`; SW **`wop-party-v50`**.

---

## [2.0.73] - 2026-12-03

### Nieuwe functies
- **Kerst-rad tot 28-12-2026 (`js/app.js`):**
  - Tijdens het kerstseizoen (`isChristmasDefaultSeason`, Europe/Berlin, t/m 28-12-2026) gebruikt het rad speciale **kerstsectoren** (`xmasWheelSectors`).
  - **Waarheid-/opdracht-taken blijven ongewijzigd** – alleen de rad-inhoud is seizoensgebonden.
  - 18 nieuwe sectoren (DE / EN / NL): glühwein-slokken, Ho-Ho-Ho-ronde, rendier-huppelen, cadeau-wissel, koekje-pantomime, sneeuwbal-gebaren, ster-/boomhoudingen, stille elfjes, Advent-squats e.a.
  - Selectie via `getActiveWheelSectors()` in `spinWheel()` en `runWheelAnimation()`.
  - Na 28-12-2026 gelden weer automatisch de normale radsectoren.

### Overig
- Versie **2.0.73**; `?v=2.0.73`; SW **`wop-party-v49`**.

---

## [2.0.72] - 2026-12-02

### Improvements
- **Consistente UI-taal (`index.html`, `js/app.js`):**
  - Standaard-HTML-teksten voor beurtfase en rad waren deels Engels (“Current Turn”, “Submit Answer”, “Send to player”, “WHEEL MODE”, enz.) en flitsten vóór i18n.
  - Defaults in `index.html` op **Duits** gezet; EN/NL blijven via de bestaande vertaalsleutels.
  - Auth- en chat-placeholders ook op Duitse defaults gezet.
- **Lobbycode kopiëren (`index.html`, `js/app.js`):**
  - Lobbycode groter en duidelijker (groter lettertype, letter-spacing).
  - Nieuwe knop **“📋 Code kopiëren”** naast de code (DE/EN/NL: `copyCodeBtn` / `copyCodeDone` / `copyCodeFail`).
  - Kopieert naar klembord (`navigator.clipboard`, fallback `document.execCommand`) met korte succesfeedback op de knop.
- **Dubbelklik-bescherming bij Waarheid/Opdracht (`js/app.js`):**
  - `submitWopChoice()` blokkeert de keuze ~1,2 s (`_wopChoiceLockUntil`), schakelt de knop uit en zet `pointer-events`/`opacity`.
  - Bij opnieuw tonen van de keuze-UI wordt de knop betrouwbaar weer vrijgegeven.
- **Versie in de footer (`index.html`):**
  - Toont **`v2.0.72`** in de legal footer (`#ui-footer-version`) naast Regels, Colofon, Privacy, Changelog en Cookies.

### Misc
- Versie **2.0.72**; `?v=2.0.72`; SW **`wop-party-v48`**.

---

## [2.0.71] - 2026-12-02

### New Features
- **Level-rangsysteem (`js/app.js`, `css/style.css`, `index.html`, `database.js`):**
  - Elk account krijgt een **rang** op basis van level (uit XP): 🌱 Beginner (1–4) → 🎉 Feestganger (5–9) → 🔥 Stamgast (10–19) → ⭐ Pro (20–34) → 💎 Veteraan (35–49) → 👑 Legende (50–74) → 🌟 Mythisch (75–99) → 🏆 Onsterfelijk (100+).
  - De rang staat **naast de naam** en is voor iedereen zichtbaar (lobby-spelerslijst, vrienden, online gebruikers, ranglijst, profiel, statuspaneel) – ook zonder lopende ronde.
  - Gekleurde rang-badges (`.wop-rank-badge`) met tooltip (rang + level).
  - Speler-sync (`normalizePlayerEntry` / `serializePlayersForSync`) stuurt `xp` en `level` mee zodat anderen rangen zien.
- **Beste maandresultaat in het profiel:**
  - Nieuwe velden `bestMonthlyCoins` en `bestMonthlyMonth` in SQLite (`users`).
  - Bij maandwissel wordt de huidige maandmunten vergeleken met het persoonlijke record en zo nodig opgeslagen.
  - Profiel toont “Beste maandresultaat” (munten + maand, bijv. `420 (2026-11)`).

### Misc
- Versie **2.0.71**; `?v=2.0.71`; SW **`wop-party-v47`**.
- Reglement aangevuld met een kort stuk over rangen.

---

## [2.0.70] - 2026-12-01

### Nieuwe functies
- **„Wachtwoord vergeten?“-functie op het inlogscherm (`index.html`, `css/style.css`, `js/app.js`, `server.js`, `database.js`):**
  - Nieuwe knop **„Wachtwoord vergeten?“** onder Inloggen/Registreren opent een tweestaps-modal (`#forgot-password-modal`) in **Duits, Engels en Nederlands**.
  - **Stap 1 (Code aanvragen):** `POST /api/auth/forgot-password` verstuurt voor bestaande, niet-geblokkeerde accounts een willekeurige 6-cijferige code (15 min. geldig) via SMTP met rate-limiting (60s/e-mail, 5 aanvragen/15 min. per IP) en generiek `200`-antwoord voor onbekende e-mailadressen.
  - **Stap 2 (Nieuw wachtwoord instellen):** `POST /api/auth/reset-password` verifieert de met SHA-256 gehashte code via `crypto.timingSafeEqual` (max. 5 mislukte pogingen), slaat de nieuwe `passHash` op in SQLite (`completePasswordReset`) en zet `emailVerified = 1`.
  - Gevoelige velden (`passHash`, `pass`, `verificationCode`, `resetCode`, `resetExpires`, `resetAttempts`) centraal verwijderd uit API-antwoorden en `datenschutz.html` (DE/EN/NL) uitgebreid met vermelding van wachtwoord-reset-e-mails.

### Overig
- Versie **2.0.70**; `?v=2.0.70`; SW **`wop-party-v46`**.

---

## [2.0.69] - 2026-12-01

### Bugfixes
- **Login/Registratie hersteld:** `POST /api/auth/login`.
- **`loginUser` / `registerUser`** op `window`.
- **SMTP-fout:** account blijft; code opnieuw sturen.
- **Profiel-API** zonder wachtwoordhashes.
- **WebSocket:** polling daarna websocket.

### Overig
- Versie **2.0.69**; `?v=2.0.69`; SW **`wop-party-v45`**.

---

## [2.0.68] - 2026-12-01

### Bugfixes
- **Instellingen:** Hinttekst noemt geen muziek meer (er is geen muziekfunctie); alleen sneeuw in de kerstperiode.

### Overig
- Versie **2.0.68**; `?v=2.0.68`; SW **`wop-party-v44`**.

---

## [2.0.67] - 2026-12-01

### Nieuwe functies
- **Community-gemiddelde zichtbaar:** Op de knop „⭐ Beoordelen“ en in het dialoogvenster wordt het **gemiddelde van alle sterren** getoond (bijv. `4.20 ★ (12)`).
- **Eén beoordeling per account:** Sterren zijn gekoppeld aan **e-mail / account**, niet meer aan `localStorage` per apparaat. Server weigert duplicaten (`409 ALREADY_RATED`).

### API
- `GET /api/ratings/summary` → `{ average, count }`
- `GET /api/ratings/me?email=` → `{ rated }`

### Overig
- Versie **2.0.67**; `?v=2.0.67`; SW **`wop-party-v43`**.

---

## [2.0.66] - 2026-12-01

### Bugfixes
- **Admin → Beoordelingen: Verwijderknop** voor Admin/Master (sterren kunnen zoals feedback worden verwijderd). Beide lijsten worden na verwijderen vernieuwd.
- **Feedbacklijst:** laadt primair via REST `/api/admin/feedback` (SQLite); Firebase-shim alleen als fallback.
- **WebSocket-timeouts (Android/5G):** client-timeout 45s, langere reconnect-backoff; server `pingInterval` 30s / `pingTimeout` 60s; Nginx socket-location zonder buffering en met 60s connect-timeout. Minder `timeout` / `websocket error`.

### Regels
- Regelboekversie op **v2.0.66** gezet (stond nog op v2.0.41).
- Tip: wachtwoord kan in de instellingen worden gewijzigd (DE/EN/NL).

### Overig
- Versie **2.0.66**; `?v=2.0.66`; SW **`wop-party-v42`**.

---

## [2.0.65] - 2026-11-30

### Nieuwe functies
- **Wachtwoord wijzigen in profielinstellingen (`index.html`, `css/style.css`, `js/app.js`, `server.js`, `database.js`):**
  - Nieuw formulier **„🔑 Wachtwoord wijzigen“** in `#profile-settings-panel` (huidig wachtwoord, nieuw wachtwoord, bevestiging, wachtwoord-tonen-schakelaar, volledig DE/EN/NL).
  - Client-side SHA-256-hashing en nieuw eindpunt `POST /api/auth/change-password` voor verificatie en veilige opslag in SQLite.
- **Drietalige AVG-cookiebanner (`js/cookie-consent.js`, `index.html`, `js/app.js`):**
  - Native `<dialog>` consent-banner in het **Duits, Engels en Nederlands** met taalkeuze in de banner en `Cookies`-link in de voettekst en privacyverklaring.
  - Gelijkwaardige knoppen voor **„Alleen noodzakelijke cookies“** en **„Alles accepteren“**; bij alleen noodzakelijk worden optionele opslag en externe Discord Lanyard-API-aanvragen (`api.lanyard.rest`) geblokkeerd.
- **Uitgebreide AVG-privacyverklaring & bijgewerkte contactgegevens (`datenschutz.html`, `impressum.html`):**
  - Verantwoordelijke voor de inhoud (§ 18 Abs. 2 MStV) in alle 3 talen bijgewerkt naar **Lina Ulrich** (`lu2239934@gmail.com`).
  - `datenschutz.html` (DE/EN/NL) uitgebreid met een volledig overzicht van alle cookies, `localStorage`/`sessionStorage`-sleutels en PWA-caches inclusief classificatie (`Technisch noodzakelijk` vs. `Optioneel / comfort & externe diensten`), rechtsgronden, sectie over Nginx-/reverse-proxy-serverlogbestanden (`Art. 6 lid 1 lit. f AVG`, 14 dagen logrotatie), Web Push, e-mailverificatie, foutdiagnose, 14-dagen-IP-historie en klachtrecht (art. 77 AVG).

### Bugfixes
- **Admin-paneel verbergt IP-adressen consequent (`server.js`, `js/app.js`, `database.js`):**
  - `lastIp`, `ipHistory` en ruwe IP-velden verwijderd uit de Admin-API-antwoorden en het IP-overzicht uit de Admin-UI gehaald; alleen de melding „Zelfde IP als …“ blijft behouden.
  - `deleteUser()` verwijdert nu ook `user_ip_history`.

### Overig
- Versie **2.0.65**; `?v=2.0.65`; SW **`wop-party-v41`**.

---

## [2.0.64] - 2026-11-30

### Bugfixes
- Status-modal zonder achtergrondscroll; status per speler op één apparaat; herladen hervat het spel; chat zonder dubbele berichten.

### Overig
- Versie **2.0.64**; SW **`wop-party-v40`**.

---


## [2.0.63] - 2026-11-30

### Functies
- Admin laatste herstart; IP-historie 14 dagen; tab Beoordelingen; gecentreerde aftelling.

### Overig
- Versie **2.0.63**; SW **`wop-party-v39`**.

---


## [2.0.62] - 2026-11-30

### Bugfixes
- Instellingen, sneeuwvlokken en aftelling hersteld.

### Overig
- Versie **2.0.62**; SW **`wop-party-v38`**.

---


## [2.0.61] - 2026-11-30

### Verbeteringen
- Aftelling toont **dagen, uren, minuten, seconden**; vermelding dat het **Duitse tijd (Europe/Berlin)** gebruikt in alle talen.

### Overig
- Versie **2.0.61**; SW **`wop-party-v37`**.

---


## [2.0.60] - 2026-11-30

### Verwijderd
- **Kerstmuziek volledig verwijderd** (playlist, auto-start, knoppen, Spotify-link).

### Overig
- Versie **2.0.60**; SW **`wop-party-v36`**.

---


## [2.0.59] - 2026-11-30

### Verbeteringen
- **23 publiek-domein kerstliederen** (veilig te gebruiken); moderne beschermde hits verwijderd.

### Overig
- Versie **2.0.59**; SW **`wop-party-v35`**.

---


## [2.0.58] - 2026-11-30

### Verbeteringen
- Grotere gratis kerstplaylist; Spotify-hits niet in te bedden – link naar Spotify; start bij app-open als muziek aan staat.

### Overig
- Versie **2.0.58**; SW **`wop-party-v34`**.

---


## [2.0.57] - 2026-11-30

### Verbeteringen
- **Profielinstellingen:** inklapbare knop „Instellingen“; opties pas na openen zichtbaar.

### Overig
- Versie **2.0.57**; SW **`wop-party-v33`**.

---


## [2.0.56] - 2026-11-30

### Bugfixes / Verbeteringen
- **Kerstmuziek:** echte HTML5-playlist (publiek domein, Internet Archive), volgende track, nu-spelen-label. Geen Spotify-embed.

### Overig
- Versie **2.0.56**; SW **`wop-party-v32`**.

---


## [2.0.55] - 2026-11-30

### Bugfixes
- **Kerstmuziek:** AudioContext hervat na tik; luider stabiel loop bij „Muziek aan“.

### Overig
- Versie **2.0.55**; SW **`wop-party-v31`**.

---


## [2.0.54] - 2026-11-30

### Functies
- **Spel beoordelen:** 1–5 sterren + optionele opmerking (HUD); opgeslagen als feedback-type `rating`; één keer per apparaat/browser.
- **Kerst-profiel-emoji's in de shop** (🎄🎅🤶🦌⛄🎁🍪🔔❄️🌟) alleen koopbaar **30-11 t/m 28-12-2026**; gekochte blijven bruikbaar.
- **Kerstmuziek** aan/uit (Web Audio).
- **Instellingen in profiel:** sneeuw aan/uit en muziek aan/uit (niet meer bij de aftelling).

### Overig
- Versie **2.0.54**; `?v=2.0.54`; SW **`wop-party-v30`**.

---

## [2.0.52] - 2026-11-30

### Functies
- Aftelling tot kerstavond; feestelijke teksten tot 24-12; sneeuw aan/uit met dichtere sneeuw (thema tot 28-12).

### Overig
- Versie **2.0.52**; SW **`wop-party-v28`**.

---


## [2.0.52] - 2026-11-30

### Nieuw (Kerst)
- Countdown tot kerstavond, seizoensteksten, sneeuw aan/uit.

### Overig
- Versie **2.0.52**; `?v=2.0.52`; SW **`wop-party-v28`**.

---


## [2.0.51] - 2026-11-29

### Verbeteringen
- **Kerstachtergrond overal tot 28-12-2026** als geen shop-thema actief is (vrienden, chat, shop, profiel + sneeuw).

### Overig
- Versie **2.0.51**; `?v=2.0.51`; SW **`wop-party-v27`**.

---


## [2.0.50] - 2026-11-29

### Bugfixes
- **Vriendenpagina weer volledig scherm:** kerstsneeuw-CSS verbreekt `.app-page` niet meer.

### Overig
- Versie **2.0.50**; `?v=2.0.50`; SW **`wop-party-v26`**.

---


## [2.0.49] - 2026-11-29

### Verbeteringen
- **Bewegende sneeuwvlokken** op de kerst-standaardachtergrond; respecteert reduced-motion.

### Overig
- Versie **2.0.49**; `?v=2.0.49`; SW **`wop-party-v25`**.

---


## [2.0.48] - 2026-11-29

### Verbeteringen
- **Tik op uitgerust thema om af te leggen:** terug naar standaardachtergrond.

### Overig
- Versie **2.0.48**; `?v=2.0.48`; SW **`wop-party-v24`**.

---


## [2.0.47] - 2026-11-29

### Nieuwe functies
- **Thema's afleggen / standaardachtergrond:** knop in de shop om terug te gaan naar de gratis standaard; gekochte thema's blijven ontgrendeld.

### Overig
- Versie **2.0.47**; `?v=2.0.47`; SW **`wop-party-v23`**.

---


## [2.0.46] - 2026-11-29

### Verbeteringen
- **Kerst-standaardachtergrond tot 28-12-2026:** alleen gratis standaard; shop-thema's ongewijzigd; daarna automatisch terug.

### Overig
- Versie **2.0.46**; `?v=2.0.46`; SW **`wop-party-v22`**.

---


## [2.0.46] - 2026-11-29

### Nieuwe functies
- **Seizoensgebonden kerst-standaardachtergrond** (29-11-2026 – 02-01-2027): alleen gratis standaard; shop-thema’s ongewijzigd; daarna automatisch terug.

### Overig
- Versie **2.0.46**; `?v=2.0.46`; SW **`wop-party-v22`**.

---


## [2.0.45] - 2026-11-29

### Verbeteringen
- **Duitse tijd in fouten & feedback:** Europe/Berlin in plaats van UTC in logs en adminweergave.

### Overig
- Versie **2.0.45**; `?v=2.0.45`; SW **`wop-party-v21`**.

---


## [2.0.44] - 2026-11-29

### Bugfixes
- **Feedback-spam „Lobby niet gevonden“ / WebSocket-timeout:** dode lobby-sessies wissen, reconnect-loops stoppen, verwachte 404/409 niet als serverfout loggen.

### Overig
- Versie **2.0.44**; `?v=2.0.44`; SW **`wop-party-v20`**.

---


## [2.0.43] - 2026-11-29

### Bugfixes
- **Spel blijft na start hangen op „Wachten op spelers / taak…” (`js/app.js`):**
  - Oorzaak: `pendingChoice` / creator-velden werden bij `START_GAME` niet gewist.
  - Reset bij start; host start UI niet dubbel; creator-UI lokaal op host; host relayt `SHOW_TASK`; namen case-insensitive.

### Overig
- Versie **2.0.43**; cache-busting `?v=2.0.43`; Service Worker **`wop-party-v19`**.

---


## [2.0.42] - 2026-11-29

### Nieuwe functies
- **Adventszondag-cadeau (`server.js`, `database.js`, `js/app.js`, `index.html`, `css/style.css`):**
  - Op de **vier adventszondagen 2026** (29-11, 06-12, 13-12, 20-12, Europe/Berlin) verschijnt bij de eerste login/app-start van die dag een kerstpopup met adventsspreuk.
  - Bevestigen met knop → **+20 XP** (één keer per adventszondag server-side, `adventClaimDate`).
  - Kerststyling; teksten DE/EN/NL. Alleen actief op adventszondagen.

### Overig
- Versie **2.0.42**; cache-busting `?v=2.0.42`; Service Worker **`wop-party-v18`**.

---


## [2.0.41] - 2026-11-28

### Bugfixes
- **IP-tracking werkte niet (admin toonde „geen IP“) (`server.js`, `js/app.js`):**
  - Oorzaak: IP alleen bij login-POST; session-restore via socket `auth:identify` werkte `lastIp` niet bij. Ook `trust proxy` ontbrak achter Nginx.
  - Fix: `app.set('trust proxy', true)`; IP bij elke `auth:identify` opslaan; nieuw endpoint `POST /api/user/track-ip` bij app-start/reload.
  - Admin-UI toont geen ruwe IP meer, wel „IP geregistreerd“ en bij match **„Zelfde IP als Michelle“**.

### Overig
- Versie **2.0.41**; cache-busting `?v=2.0.41`; Service Worker **`wop-party-v17`**.

---


## [2.0.40] - 2026-11-28

### Nieuwe functies
- **Admin/Master: Waarschuwen & Bannen (`server.js`, `database.js`, `js/app.js`):**
  - In het admin-paneel per gebruiker: **Waarschuwen**, **Bannen**, **Ban opheffen**.
  - Waarschuwingen met reden, admin en tijdstempel (`warnCount` / `warnNotes`).
  - Ban blokkeert login en verbreekt actieve sockets (`auth:banned`).
  - Bij bannen wordt standaard ook het **laatste IP** geblokkeerd (`ip_bans`) – nieuwe registraties vanaf dat IP worden geweigerd.
  - **IP-tracking:** `lastIp` bij login/registratie (via `X-Forwarded-For` / proxy).
  - Adminlijst toont IP, ban-status, aantal waarschuwingen en **accounts met hetzelfde IP**.
  - Bescherming: master-accounts (en voor normale admins andere admins) kunnen niet worden gewaarschuwd/geband.

### Overig
- Versie **2.0.40**; cache-busting `?v=2.0.40`; Service Worker **`wop-party-v16`**.

---


## [2.0.39] - 2026-11-28

### Bugfixes
- **WebSocket-timeout op mobiel (WOP-ERR-SOCKET / `timeout`) opgelost (`server.js`, `js/wop-socket-client.js`):**
  - Server: `pingInterval` van 8s naar **25s**, `pingTimeout` van 5s naar **20s**; `connectTimeout: 20000` gezet. Te agressieve heartbeats veroorzaakten op Android (tab op de achtergrond / korte netwerkhickups) veel disconnects en `connect_error: timeout`.
  - Client: `transports: ["websocket", "polling"]`, langer reconnect-venster (30 pogingen, max delay 8s), `timeout: 25000`, `secure` bij HTTPS.
  - `connect_error`-logging gebruikt nu `wss://` onder HTTPS (voorheen ten onrechte `ws://` in diagnoses).
  - Disconnect-handler reconnect ook bij `ping timeout` en `transport error`.

### Overig
- Versie **2.0.39** (inclusief NL-fixes uit 2.0.38).

---


## [2.0.38] - 2026-11-28

### Bugfixes / Verbeteringen
- **Nederlandse vertalingen voltooid en fallbacks gecorrigeerd (`js/app.js`):**
  - Veel UI-teksten in `translations.nl` die nog Engels waren (lobby, beurt, rad, chat, shop, minigame, ranglijst, status, feedback e.d.) op correct Nederlands gezet.
  - Ontbrekende key `footerDiscordHint` voor NL (en EN) toegevoegd.
  - Veel `currentLang === "de" ? … : …`-fallbacks in `changeLanguage` en elders uitgebreid met NL-takken (profiel, stats, Discord-status, knoppen, ranglijst, vrienden, chat, status-UI).
  - `discordStatusLabel` ondersteunt nu NL (Afwezig / Niet storen / Status onbekend).
  - Commentaar bij `msg()` bijgewerkt voor DE/EN/NL; NL blijft de volledige `translations.nl`-items gebruiken.

### Overig
- Versie **2.0.38**; cache-busting `?v=2.0.38`; Service Worker-cache **`wop-party-v14`**.

---


## [2.0.37] - 2026-11-26

### Nieuwe functies / Verbeteringen
- **Nederlandse taal (NL) toegevoegd (`js/app.js`, `index.html`):**
  - Volledige UI-vertalingen voor het Nederlands (`translations.nl`), inclusief radsectoren, auth, lobby, shop, status, feedback en admin-teksten.
  - Taalkeuze uitgebreid met optie „🇳🇱 Nederlands“ (auth-select en app-select).
  - `changeLanguage` / localStorage accepteren nu `nl`; legal-footerlabels voor NL toegevoegd.
  - Titel en fallbacks aangepast zodat een lobby starten en normaal spelen stabiel blijven werken.

### Overig
- Versie **2.0.37**; cache-busting `?v=2.0.37`; Service Worker-cache **`wop-party-v13`**.

---

## [2.0.36] - 2026-11-06

### Nieuwe functies / Verbeteringen
- **Compacte diagnose-hint in het feedback-popup (`index.html`, `js/app.js`):**
  - In het feedback-invoervenster voor spelers worden in plaats van technische log-dumps en tellers alleen nog een discrete hint getoond dat fout- en systeemrapporten automatisch op de achtergrond worden meegestuurd voor analyse.
  - De concrete diagnoses (consolefouten, HTTP-/serverfouten, stacktraces en runtimefouten) worden zoals gewenst pas en uitsluitend aan de admin in het feedback-inspectiegebied van het adminpaneel uitgesplitst getoond.

### Overig
- Versie **2.0.36**; cache-busting `?v=2.0.36`; Service Worker-cache **`wop-party-v12`**.

---

## [2.0.35] - 2026-11-06

### Bugfixes
- **Bevestiging van het rad springt niet meer terug naar onbevestigd (`js/app.js`):**
  - Oorzaak: `voteNextRound()` registreerde de eigen bevestiging op non-host-clients niet meteen lokaal via `handleIncomingData`, maar stuurde die alleen via de socket naar de room. Omdat Socket.io-room-broadcasts de afzender uitsluiten, ontbrak de eigen naam in de lokale array `nextRoundVotedPlayers`. Zodra een andere speler bevestigde, controleerde `handleNextRoundVote` ten onrechte op open plaatsen en zette `disabled = false`.
  - Eigen bevestiging wordt in `voteNextRound()` nu meteen lokaal verwerkt (`handleIncomingData`), analoog aan `voteNextTurn()`.
  - Knopstatus toont na bevestiging expliciet `✅ Bevestigd (Wachten op medespeler…)` resp. `✅ Confirmed (Waiting for players…)`.
  - In `applyGameStateFromFirebase` worden lokale stemmen met binnenkomende serverdata gemerged om race conditions bij state-syncs te voorkomen. Ook `runWheelAnimation` en `updateLanguage` synchroniseren tellers en knopstatus correct.

### Nieuwe functies / Verbeteringen
- **Uitgebreide Force-Skip-Joker vóór taakkeuze & in het creator-scherm (`js/app.js`, `index.html`):**
  - De Force-Skip-Joker kan nu vooraf worden ingezet, **voordat** de actieve speler Waarheid of Opdracht kiest of terwijl de taaksteller nog typt.
  - Voorkomt dat medespelers een vraag of taak moeten formuleren en versturen die daarna alsnog wordt overgeslagen („voor niets gesteld”).
  - Nieuwe Force-Skip-knop direct in het creator-scherm (`#creator-joker-force-box`) en in de wachtbox voor alle niet-sturende medespelers.

### Overig
- Versie **2.0.35**.

---

## [2.0.34] - 2026-11-06

### Bugfixes
- **Kicked players returned to the start screen (`js/app.js`):**
  - `closeRoundStatsModal` only handled `"leave"` and `"leak"` – **`"kick"`** was missing, so kicked players often stayed in the in-round UI after the stats dialog.
  - Admin/Master kicks now set `_roundStatsPendingAction = "kick"` and after “OK” on round stats call `kickEliminatedPlayerToSetup()` (setup/start screen like leak).
- **Admin/Master see all lobby players including Pass & Play (`js/app.js`):**
  - Kick/leak picker lists active players **including local seats** (with device/owner hint).
  - Name lookup strips optional `[…]` suffixes and matches display names.
  - When applying lobby state, Admin/Master (including spectators) keep known `isLocal` seats so Pass & Play names do not disappear.

### Overig
- Versie **2.0.34**; cache-busting `?v=2.0.34`; Service Worker **`wop-party-v10`**.

---

## [2.0.33] - 2026-11-06

### Nieuwe functies / Verbeteringen
- **Kick copy clearly separated from leak (`js/app.js`):**
  - System chat on Admin/Master kick: removed by Admin/Master/moderation for a rule violation (not a leak).
  - Round stats and alert for the affected player: removal for a rule violation, **not** a leak elimination; daily streak stays.
  - Leak wording unchanged for the real leak flow.
- **Admin/Master spectators joining an in-progress round (`js/app.js`, `server.js`):**
  - Spectator join uses socket `lobby:join` with callback plus `/api/lobby/:code` with a consistent `hostEmail`.
  - No blanket “Lobby code not found” when the lobby is active on the server or via socket – including mid-round.
  - Host-email fallbacks (API, socket, Firestore) and a spectator-only placeholder so state can load.

### Overig
- Versie verhoogd naar **2.0.33**; cache-busting `?v=2.0.33`; Service Worker-cache **`wop-party-v9`**.

---

## [2.0.32] - 2026-11-06

### Bugfixes
- **Achievements counter still showed 19/20 instead of 26 (`js/app.js`, `index.html`, `sw.js`):**
  - Root cause: the catalog already listed 26 achievements (including Platinum), but clients still loaded a cached `app.js` via `?v=2.0.30` / Service Worker-cache `wop-party-v7`.
  - Raised cache-busting query strings in `index.html` to **`?v=2.0.32`** (`app.js`, `wop-socket-client.js`, `style.css`, `sileo-bundle.js/css`).
  - Bumped Service Worker-cache name from `wop-party-v7` to **`wop-party-v8`**; old caches are dropped on activate.
  - `toggleBadgeShowcase()` now always calls `renderBadgeShowcase()` (including when collapsing) so the header counter (e.g. `19 / 26`) stays in sync with the catalog instead of a stale value.

### Overig
- Versie verhoogd naar **2.0.32**.

---

## [2.0.31] - 2026-11-06

### New Features
- **Invisible spectator mode for Admin/Master (`regelwerk.html`):**
  - Rules clarified: only accounts with role Admin or Master can join a lobby via “Join as Spectator”.
  - Spectators have no own turn, do not take part in confirmations and earn no coins/XP from turns.
  - Joining is **invisible**: other players see neither a player-list entry nor a notification. Only the Admin/Master themselves see the “👁️ SPECTATOR” badge.
  - Kick rights remain available in invisible spectator mode without revealing presence.
  - Roles table and Lobby/Elimination sections updated (DE + EN).
- **Achievements extended to Platinum (`js/app.js`, `regelwerk.html`):**
  - All progress series now go up to **Platinum** (most previously stopped at Gold).
  - New Platinum achievements:
    - 🔥 **100 Dares** / 100 Pflichten
    - 💡 **100 Truths** / 100 Wahrheiten
    - ⚡ **Streak God** / Streak-Gott (game streak 50)
    - 🎯 **250 Tasks** / 250 Aufgaben
    - 🏆 **Party Level 100** / Partystufe 100
    - 💰 **Coin Emperor** / Coin-Imperator (2500 coins)
  - One-offs unchanged: **First Steps** stays Bronze; **Party-Animal** stays Platinum.
  - Total achievements: **26** (was 20).
  - `getBadgeCatalog()` and `checkBadges()` unlock the new tiers automatically when targets are reached.
  - Rulebook tables and notes (DE + EN) updated to match; counter hint e.g. 26/26.

### Overig
- Versie verhoogd naar **2.0.31**.

---

## [2.0.30] - 2026-11-06

### Bugfixes
- **Pixel-Perfect Vertical Centering & Compact Pill Layout for Sileo Toasts on Android & Mobile (`src/sileo-entry.js`, `js/sileo-bundle.js`):**
  - Resolved visual alignment defect on Android where toast content was pushed downwards creating an empty gap ("forehead gap") above the text.
  - Refactored Sileo Toaster to a unified 42px single-row pill (`autopilot: false`), eliminating awkward 90px accordion states and deformed SVG blobs.
  - Unified toast structure into a sleek black pill containing a circular badge on the left (`💬` or `🎮`), bold sender name with preview text, and an interactive "Reply ➔" ("Antworten ➔") button on the right.
  - Suppressed Sileo's internal default action badge (`[data-sileo-badge] { display: none !important; }`) to eliminate the conflicting blue arrow circle.
  - Pure deep black background (`#000000`) with subtle outer glow and high-contrast readable typography across all screen densities.
- **Suppression of Duplicate System Push Notifications on iOS with App Open (`server.js`, `sw.js`, `js/app.js`):**
  - Resolved an issue on iOS Safari / PWA where users received both the in-app toast and an iOS system banner notification simultaneously while using the app.
  - **Backend WebPush Gatekeeper (`server.js`):** Updated `isUserActiveInApp` to check for active, connected WebSocket connections. If the user is actively connected to the server, system Web Push is bypassed since real-time WebSocket delivery (`dm:incoming`) triggers the in-app toast directly.
  - **Client-to-Worker Visibility Heartbeat (`js/app.js`, `sw.js`):** Bi-directional visibility sync via `BroadcastChannel("wop_visibility_channel")` and `postMessage`. Service Worker push event listener suppresses system notification banners whenever the web application was visible within the last 15 seconds.
  - Service Worker-cache upgraded to `wop-party-v7`.

### Overig
- Versie verhoogd naar **2.0.30** with updated cache-busting query strings across assets.

---

## [2.0.29] - 2026-11-06

### New Features
- **Persistent Page State & Automatic View Restoration on Page Reload (`js/app.js`, `index.html`):**
  - If a subpage (e.g. Friends, Shop, Profile, Message Inbox, 1:1 Direct Message chat, Leaderboard, Feedback, or Admin Panel) was open when reloading the browser, that exact screen—including active sub-tabs and current conversation partner—is now seamlessly restored instead of resetting to the home screen.
  - Introduced a dedicated Page State Router (`wop_active_page_v2` across `sessionStorage` and `localStorage`) tracking active screens (`home`, `friends`, `shop`, `profile`, `messages`, `chat`, `leaderboard`, `feedback`, `admin`), active sub-tabs (`tab: "online"`, `tab: "jokers"`, etc.), and recipient emails (`targetEmail`).
  - Closing a modal or tapping the back button (`←`) cleanly clears or steps back the active state to the parent view or home screen.
  - Seamless coexistence with active game rooms: if the player is in an active game or lobby, background reconnection operates smoothly while keeping the foreground page view intact.

### Overig
- Versie verhoogd naar **2.0.29** with updated cache-busting query strings.

---

## [2.0.28] - 2026-11-06

### New Features
- **Autonomous Wheel Spinning & Re-spin Lock (`js/app.js`):**
  - Upon transitioning to the `wheel` phase, the host automatically triggers the wheel spin after a short delay (500 ms) for all participants.
  - The spin button (`#spin-btn`) remains permanently disabled and displays an autonomous status (`"🎡 Glücksrad dreht sich automatisch..."`), preventing any player from manually triggering additional spins.

### Bugfixes
- **Balanced Creator Selection Algorithm for > 3 Players (`js/app.js`):**
  - Resolved an issue where the same player was repeatedly assigned truth questions or dare tasks.
  - Introduced weighted, historical creator tracking:
    - Excludes the immediate previous creator for the same target player (`lastCreatorForTarget`) and for the same choice (`lastCreatorByTargetAndChoice`).
    - Excludes the immediate previous global creator (`recentTaskCreators`).
    - Even workload distribution via `creatorCounts`: prioritizes eligible candidates with the fewest assigned tasks.
    - Synchronizes creator history and frequency counts within the lobby state payload across all clients.
- **Lobby Retention & Reconnect Stability During App Switching / Background (`server.js`, `database.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - Fixed a critical issue where players were removed from active lobbies and unable to rejoin when backgrounding the app, switching apps, or locking their mobile screen.
  - `pagehide` beacon suppressed for users in active lobbies (`window.activeLobbyCode`).
  - `/api/user/offline` on the backend preserves active sockets and lobby membership for players currently in a room.
  - `database.js`: `setOnlineStatus` no longer resets `currentLobby` to empty string when not explicitly requested.
  - Automatic Socket.io reconnection on server-disconnect and reconnect triggers on `visibilitychange`, `pageshow`, and `focus`.
- **Reliable Chat History Restoration on Reload (`js/app.js`):**
  - `applyGameStateFromFirebase` now immediately restores the chat history (`restoreLobbyChat`) during active gameplay (`wop` and `wheel`) and mid-game joins.
  - Initial restoration hook on `DOMContentLoaded` and within `joinGame`.
- **Fixed Button Shifting & Missing Task/Status on Orientation and Scroll (`js/app.js`, `css/style.css`, `index.html`):**
  - Resolved layout collapse where rotating the screen or scrolling caused the active question, dare, or status to vanish, pulling buttons into the middle of the screen.
  - `applyGameStateFromFirebase` now consistently re-renders the current turn state in `wop` phase.
  - Prevented unconditional clearing of `custom-task-input.value` in `setupCreatorUI`.
  - Added `min-height: 100dvh` and `viewport-fit=cover` for mobile viewport consistency.

### Overig
- Versie verhoogd naar **2.0.28** with updated cache-busting query strings.

---

## [2.0.27] - 2026-11-05

### Bugfixes
- **Lobby Chat Persistence on Page Reload (`server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - Chat messages (both public and direct) are now cached locally in `sessionStorage` and `localStorage` under `wop_lobby_chat_v1_<code.toLowerCase()>` and immediately restored upon reload (`showLobbyUI`, `startGameUI`).
  - Server-side chat history: `activeLobbies` retains the last 100 chat messages and dispatches them on join or reconnect via `lobby:chat_history`.
  - Leaving a lobby manually cleans up the stored chat cache for that specific room.
- **Immediate Offline Detection & Phantom Online Status Cleanup (`server.js`, `database.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - Force-closed / task-manager-killed apps: optimized Socket.io heartbeat to `pingInterval: 8000` and `pingTimeout: 5000` so disconnected sockets are detected in 8–13s.
  - Added `pagehide` beacon (`navigator.sendBeacon('/api/user/offline')`) to cleanly report offline state upon closing tabs or background termination.
  - Fixed `/api/user/profile` bug that leaked stale SQLite database flags (`userSockets.has(...) || Boolean(user.isOnline)`), accurately reflecting live connection status now.
  - Corrected `formatLastOnline` in `js/app.js`: offline users were previously marked "Online now" due to `ONLINE_TIMEOUT_MS` (2.5 mins). An explicit offline status is now respected instantly with accurate last-seen timestamps.
  - Server periodic sweep (every 15s) cleans zombie sockets and emits `social:presence` broadcasts.
  - Database initialization marks all users offline (`isOnline = 0, currentLobby = ''`) on server startup.

### Overig
- Versie verhoogd naar **2.0.27** with updated cache-busting query strings.

---

## [2.0.26] - 2026-11-05

### New Features
- **Strictly Alternating Task Assignment in 3-Player Lobbies (`js/app.js`):**
  - In lobbies with 3 active players, the two remaining players strictly alternate when creating truth questions or dares for the active player: if Player A created the task for the target player in round N, Player B is strictly required to create the task in round N+1.
  - Eliminates random streak bias where players could be repeatedly skipped or selected multiple times in a row; every player gets to answer and ask exactly one task per complete rotation.
  - State tracking via `lastCreatorForTarget`: the alternating status is persistently tracked in the lobby game state payload and synchronized across all clients via `applyGameStateFromFirebase`.

### Overig
- Versie verhoogd naar **2.0.26** with updated cache-busting query strings.

---

## [2.0.25] - 2026-11-05

### Bugfixes
- **Resolved ReferenceError `dbRun is not defined` in Lobby Operations (`server.js`, `database.js`):**
  - Resolved missing imports: `dbRun`, `dbGet`, and `dbAll` are now properly imported from `./database.js` in `server.js`, resolving runtime `ReferenceError: dbRun is not defined` exceptions when handling `lobby:create` (host initialization), `lobby:join` (participant join), and `lobby:leave` (room close/leave).
  - Clean modular database encapsulation: implemented helper functions `setUserCurrentLobby(email, lobbyCode)` and `clearLobbyForUsers(lobbyCode)` in `database.js` and integrated them into Socket.io lobby handlers in `server.js`.
  - Automated socket and SQLite integration tests verify the complete lobby lifecycle without errors.

### Overig
- Versie verhoogd naar **2.0.25** with updated cache-busting query strings.

---

## [2.0.24] - 2026-11-05

### Bugfixes
- **Sileo Toast Vertical Alignment on Android & iOS Resolved (`src/sileo-entry.js`, `js/sileo-bundle.js`, `js/sileo-bundle.css`):**
  - Completely eliminated downward vertical displacement ("forehead gap") on Android devices: using strict CSS rules (`height: var(--sileo-height, 40px) !important; top: 0 !important; bottom: auto !important; line-height: 1 !important; display: flex !important; align-items: center !important`), the header, badge, and title are mathematically locked to the exact Y=20px centerline of the SVG pill.
  - Fixed SVG baseline descent shift: `[data-sileo-canvas]` with `line-height: 0` and `<svg data-sileo-svg>` with `display: block; vertical-align: top` prevent engine baseline descent on Chromium and WebKit.
  - Integrated "Reply" button pill (`.sileo-reply-pill`): reply button is rendered as a rounded violet pill badge directly within the header alongside the sender's name and is properly included in dynamic pill width measurement.
  - Retained deep black background (`#000000`) for all shapes with subtle drop-shadow styling.
  - Universal click handler: tapping the reply pill or anywhere on the toast opens the direct message conversation immediately.
- **Suppression of Duplicate iOS System Push Notifications in Foreground (`server.js`, `sw.js`, `js/wop-socket-client.js`):**
  - Server-side activity check in `isUserActiveInApp` verifies via socket connection instance (`io.sockets.sockets.get(sId)?.connected`) whether the recipient currently has the app open in foreground.
  - If active in app, Web Push via Apple APNs is skipped completely, allowing only the fluid in-app Sileo toast to display without an intrusive OS system banner on iOS.
  - Automated client heartbeat (`user:heartbeat` every 25 seconds) keeps presence state updated continuously on the server.

### Overig
- Versie verhoogd naar **2.0.24** with updated cache-busting query strings.

---

## [2.0.23] - 2026-11-05

### Bugfixes
- **Lobby Join & Host Synchronization Stabilized (`js/app.js`, `server.js`):**
  - Fixed critical bug in `showLobbyUI`: joining clients inadvertently emitted `lobby:create` upon opening the lobby UI, overwriting existing lobbies on the server and immediately dropping players. `lobby:create` is now strictly restricted to the host.
  - Implemented case-insensitive lobby code matching (`normalizeLobbyCode`) in `startHostFirestoreLobby` and `startClientFirestoreLobby` to eliminate casing mismatches.
  - Player preservation: `startHostFirestoreLobby` now preserves already-joined players in pre-game state (`!gameStarted`), preventing asynchronous Firestore snapshots from wiping them.
- **Automatic Lobby Teardown on Host Exit (`server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - When the host leaves a lobby (`lobby:leave` with `isHost: true` or matching host email), the entire lobby is closed immediately, signaled to all connected participants via `lobby:closed`, and removed from memory and SQLite.
  - Remaining clients receive a notification and are gracefully routed back to setup.
- **Resolved Friends List Flickering (`js/app.js`):**
  - `renderFriendsList` no longer clears `container.innerHTML` with `"Loading friends..."` during re-renders, seamlessly swapping DOM nodes once data is loaded.
  - Replaced N sequential `getUserProfile` calls with the optimized `/api/social/friends?email=...` endpoint (single SQL query with realtime socket presence).
  - Added debouncing for live presence events (`wop:presence`).
- **Real-Time Lobby Display Synchronization in Admin Panel (`server.js`, `js/app.js`):**
  - Added server helper `findLiveLobbyForUser` to synchronize active lobbies directly from the `activeLobbies` in-memory map, ensuring the lobby code shown in the Admin Panel is always accurate.
  - Admin user list refreshes smoothly upon `wop:presence` events when the modal is open.

### Overig
- Version and cache-busting query parameters bumped to **2.0.23**.

---

## [2.0.22] - 2026-11-05

### Bugfixes
- **Restored Account Deletion for Admins and Masters (`server.js`, `js/app.js`, `js/wop-socket-client.js`, `database.js`):**
  - Completely reworked authorization in `DELETE /api/admin/user`: previously, an overly strict check (`!isMasterEmail(requester)`) blocked all administrators without exception, as well as masters not in the static `MASTER_EMAILS` list.
  - Implemented role hierarchy: Masters can delete all accounts (except unalterable fixed master accounts); Administrators can delete regular users and moderators (but not other Admins or Masters).
  - Unlocked self-account deletion (`deleteOwnAccount`): Authenticated users can now reliably delete their own accounts via the API.
  - Full cascading cleanup in `database.js`: Deleting a user now also cleans up `push_subscriptions` and hosted `lobbies`.
  - Immediate session termination: Active WebSocket connections of the deleted user are instantly disconnected via the `auth:deleted` event and network presence is updated.
  - Client error handling: `DocumentReference.prototype.delete` and `deleteUser` now inspect HTTP status codes and provide transparent frontend error messages.

### Overig
- Version and cache-busting query parameters bumped to **2.0.22**.

---

## [2.0.21] - 2026-11-05

### Bugfixes
- **Resilient Email Dispatch with Direct-TLS SMTPS Fallback (`server.js`):**
  - Implemented a native Node.js `tls`-based SMTPS client on port 465 that operates completely without external npm dependencies.
  - Automatic fallback to Direct-TLS if `nodemailer` is not installed in `node_modules` on the server.
  - Bash variable expansion auto-correction: Prevents authentication failures if `$6` in password was expanded to an empty variable during `.env` creation (`F44l6ee` → `F44l$66ee`).
  - `.env` paths are now resolved absolutely relative to `__dirname` to avoid PM2 working directory issues.
  - Lina's administration guide updated to include `npm install`.

### Overig
- Version and cache-busting query parameters bumped to **2.0.21**.

---

## [2.0.20] - 2026-11-05

### Bugfixes
- **Automatic Online Status on App Open (`server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - When disconnecting, `presenceStatus` is no longer overwritten to `offline` in SQLite, keeping the user preference intact.
  - On app launch and WebSocket connect (`auth:identify`), status automatically resets to `online` (unless user explicitly configured `dnd`).
  - `loadUserDataFromCloud()` and `wop:presence` no longer set local status to `offline` while the app is active in the foreground.
- **Lobby Chat Message Deduplication (`js/wop-socket-client.js`, `js/app.js`):**
  - Resolved double event processing: `socket.on("lobby:data")` now exclusively delegates to `window.handleIncomingData` instead of also invoking `listeners.lobbyHost`.
  - Unique message ID deduplication (`chatSeenIds`) and case-insensitive sender comparison (`namesEqual`) completely prevent duplicate chat bubbles.
- **Protection Against Players Accidentally Dropping (`server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - `startHostFirestoreLobby` preserves all existing players during an active game (`gameStarted === true`) and does not drop them on temporary snapshot discrepancies.
  - Removed outdated PeerJS check (`!hostConnection || !hostConnection.open`) on visibility change which erroneously triggered `scheduleLobbyReconnect` on tab switches.
  - On WebSocket reconnect (`socket.on("connect")`), clients automatically re-join the active lobby room (`lobby:join`).
  - Elimination & kicking enforcement: Eliminated or removed players can no longer send lobby chat messages (enforced by `sendChatMessage` and server `lobby:data`), and `kickEliminatedPlayerToSetup` explicitly executes `lobby:leave`.

### Overig
- Version and cache-busting query parameters raised to **2.0.20**.

---

## [2.0.19] - 2026-11-05

### Bugfixes
- **Lobby Invitations (`server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - Fixed missing sender email (`fromEmail`) in `sendGameInvite`, which previously caused the server endpoint `/api/social/invite` to fail with HTTP 400.
  - Client adapter now throws controlled errors instead of faking invite IDs.
  - Server now only filters out users with `dnd` (Do Not Disturb) and no longer blocks invites during brief socket reconnections.
  - Incoming invitations now trigger both the invite modal and an interactive Sileo toast with a direct "Join" button.
  - When the recipient is not active in the foreground, Web Push with tag `invite-{id}` is dispatched.
- **Lobby Join via Code & Host Lookup (`js/app.js`, `js/wop-socket-client.js`):**
  - Integrated direct query to `/api/lobby/:code` in `joinGame`, resolving host email directly from server/SQLite state.
  - `CollectionReference.prototype.get` in socket client now supports queries by `currentLobby` and returns document snapshots for host and players.
  - `DocumentReference.prototype.get` for `lobbies` merges game state (`state`) with lobby metadata (`hostEmail`, `players`).
  - `socket.on("lobby:players_updated")` immediately updates the active game player list via `handleIncomingData({ type: "UPDATE_PLAYERS" })`.
- **Email Verification & SMTP Delivery (`server.js`, `package.json`):**
  - Added and registered `nodemailer` dependency in `package.json`.
  - Automatic SSL activation (`secure: true`) for port 465.
  - Full support for Netcup SMTP (`mxe8db.netcup.net:465`) with TLS configuration and formatted sender address.
- **Notifications & Sileo Toast UX (`src/sileo-entry.js`, `server.js`, `js/wop-socket-client.js`):**
  - Fixed duplicate notifications on iOS by suppressing server-side Web Push while an active WebSocket connection exists.
  - Sileo Toast title computation fixed with string titles, preventing clipping and vertical shift on high-DPI Android devices.
  - Automatic chat opening when tapping either the toast bubble or the action button.

### Overig
- Version and cache-busting query parameters raised to **2.0.19**.

---

## [2.0.18] - 2026-11-05

### Fixes
- **Achievements:** Restored classic, reachable names (First Steps, 10/25/50 Dares, Truths, Streaks, Tasks, Party Level, Coins, Party-Animal). Ribbon UI and tiers kept. Targets are attainable.

### Overig
- Version and cache-busting query parameters raised to **2.0.18**.

---

## [2.0.17] - 2026-11-05

### Fixes / UX
- **Email code only by mail:** Confirmation code is **not** shown in the app. Only “code sent to your email”. Resend only by mail (SMTP required).
- **Online status in profile:** Pill shows current status (Online / Away / Do not disturb / Offline); selection stays active and is stored locally.
- **Achievements (ribbon UI):** Trophy grid collapsed by default, open via button, click shows progress to unlock (Bronze / Silver / Gold / Platinum).

### Overig
- Version and cache-busting query parameters raised to **2.0.17**.

---

## [2.0.16] - 2026-11-05

### New Features
- **Achievements / Badges with tiers (Bronze → Silver → Gold → Platinum) (`js/app.js`, `css/style.css`):**
  - Badges have a tier and color highlighting.
  - Click opens a detail overlay with progress bar and next-tier hint.
- **Compact online-status pill (`index.html`, `css/style.css`, `js/app.js`):**
  - Status selection as a small pill dropdown (dot + label + chevron) instead of a large 2×2 grid.
  - Selected status stays visible and active until changed.
- **Real email required + confirmation code (`server.js`, `database.js`, `js/app.js`):**
  - Registration only with valid email format.
  - Disposable / joke domains are blocked.
  - Domain must exist (MX/DNS check) – fake addresses are rejected.
  - New accounts get a 6-digit confirmation code (valid 30 min); login only after confirmation.
  - Endpoints: `POST /api/auth/verify-email`, `POST /api/auth/resend-code`.
  - Existing accounts stay verified (migration `emailVerified DEFAULT 1`).
  - Optional SMTP (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`).

### UX
- Badge tiles are clickable and show tier label; profile shows total achievements count.
- Presence pill closes after selection and on outside click.
- Verification overlay after registration or login without confirmed email.

### Overig
- Version and cache-busting query parameters raised to **2.0.16**.

---

## [2.0.15] - 2026-11-05

### UX
- **Online status UI fully DE/EN (`js/app.js`):**
  - Title, description, button labels (Online / Away / Do not disturb / Offline) and hint texts follow the selected language.
  - Switching German ↔ English updates all presence strings (no mixed DE/EN text anymore).

### Overig
- Version and cache-busting query parameters raised to **2.0.15**.

---

## [2.0.14] - 2026-11-05

### New Features
- **Extended online status (presence) in profile (`index.html`, `js/app.js`, `server.js`, `database.js`):**
  - New statuses: **Online**, **Away**, **Do not disturb**, **Offline** (selectable in the profile).
  - Status is broadcast live via WebSocket (`social:presence` / `user:setPresence`) and `PUT /api/user/presence`.
  - New DB field `presenceStatus` (migration via `ALTER TABLE`).
- **Immediate offline on disconnect (`server.js`):**
  - When the last socket disconnects, the user is marked **offline immediately** and broadcast to all clients (no more 5-second grace period) – same idea as chat presence.
- **Invite rules by status (`server.js`, `js/app.js`):**
  - Game invites only to **Online** or **Away**.
  - **Do not disturb** and **Offline** block invites on server and client.

### UX
- **Discord support card layout (`index.html`, `css/style.css`):**
  - Text “Questions about the game? Message me on Discord.” sits above the status badge (no longer squeezed beside it).
  - Status badge and button clearly stacked (`.discord-contact-card--stacked`).

### Overig
- Version and cache-busting query parameters raised to **2.0.14**.

---

## [2.0.13] - 2026-11-05

### Bugfixes
- **Chat messages persist after reload (`js/app.js`, `js/wop-socket-client.js`, `database.js`):**
  - `sendDirectMessage` always persists via `POST /api/dm/send` into SQLite and checks `res.ok` (no silent “success” only in local cache).
  - After reloading the app/site, `loadDmThread` reliably loads history from `/api/dm/history` (up to 100 messages).
  - `getDirectMessages` correctly fetches the newest messages (`ORDER BY datetime(createdAt) DESC` then ascending for chat order).
  - WebSocket handler `dm:incoming` updates open thread, badge and inbox; duplicates are blocked via `dmSeenIds`.
  - `CollectionReference.add` for `directMessages` throws on API failure instead of returning a fake id.

### Overig
- Version and cache-busting query parameters raised to **2.0.13**.

---

## [2.0.12] - 2026-11-05

### New Features
- **Full English changelog (`docs/CHANGELOG.en.md`, `changelog.html`):**
  - With language set to **English**, the complete changelog is loaded from `docs/CHANGELOG.en.md` – every version fully translated, not only a summary.
  - **Deutsch** still uses `docs/CHANGELOG.md`.
  - Switcher and UI match Rules / Legal notice (title, footer, loading text, version badge).

### UX
- **Footer link “Changelog” instead of version number (`index.html`):**
  - In the legal footer and on the login modal the link label is **Changelog** (no version number in the link text).
  - The current version remains visible only on the changelog page badge at the top (e.g. “Current: v2.0.12”).
  - DE/EN labels for the link together with Rules, Legal notice and Privacy.

### Overig
- Version and cache-busting query parameters raised to **2.0.12**.

---

## [2.0.11] - 2026-11-05

### New Features
- **Language switch Deutsch / English on the changelog page (`changelog.html`):**
  - Same switcher style as Rules and Legal notice (🇩🇪 Deutsch / 🇬🇧 English).
  - UI strings (title, subtitle, back link, footer links, loading text, version badge) are fully translated.
  - English loads the **complete** English changelog from `docs/CHANGELOG.en.md` (every version fully translated, not only a summary).
  - Language preference is stored in `localStorage` (`wop_changelog_lang`) and otherwise follows the app language or browser language.

### UX
- **Footer link shows “Changelog” instead of the version number (`index.html`):**
  - In the legal footer and on the login modal the link label is **Changelog** (no version number in the link text).
  - The current version remains visible only on the changelog page badge at the top (e.g. “Current: v2.0.11”).
  - Footer / login labels are switched with DE/EN together with Rules, Legal notice and Privacy.

### Overig
- Version and cache-busting query parameters set to **2.0.11**.

---

## [2.0.10] - 2026-11-05

### New Features
- **Version / changelog link in the game footer (`index.html`, `changelog.html`):**
  - The legal footer (next to Rules · Legal notice · Privacy) includes a link to the changelog page.
  - Opening it shows `docs/CHANGELOG.md` in the same glassmorphism / dark theme as Rules, Legal notice and Privacy.
  - The same link is available on the login / register modal before signing in.
  - Cache-busting query parameters raised to 2.0.10.

### UX
- **Removed redundant Changelog self-link on the changelog page (`changelog.html`):**
  - The footer of `changelog.html` no longer includes a “Changelog” entry while you are already on that page.
  - Footer there: **Game · Rules · Legal notice · Privacy**.

---

## [2.0.9] - 2026-11-05 (Branch: `feat/ws-server`)

### New Features
- **Master can assign master roles (`js/app.js`, `server.js`):**
  - In the admin panel, accounts with role `master` see an additional **Master** option in the role dropdown (alongside User, Mod and Admin).
  - `changeUserRole` allows setting `role: "master"` only when the acting user is themselves `master`; Admin and Moderator keep their previous rights (only User / Mod / Admin).
  - Fixed master accounts from `MASTER_EMAILS` (e.g. `master@vibe.party`, `christian.heinrich@omoflow.de`) remain immutable and cannot be demoted or deleted.
  - Master roles granted by a master to other emails can later be changed or revoked by a master.

### Bugfixes
- **Server-side role assignment hardening (`server.js`):**
  - `PUT /api/admin/user/role` now strictly checks: fixed master emails are locked; only a master requester may set `master`; admins are limited to `user` / `moderator` / `admin`.
  - Prevents assigning a master role via the API fallback from non-master accounts.

---

## [2.0.8] - 2026-11-05 (Branch: `feat/ws-server`)

### New Features
- **Direct reply button in the toast pill (`src/sileo-entry.js`, `js/sileo-bundle.js`):**
  - A compact purple “Reply” button (`.sileo-reply-btn`) is rendered in the pill header so the recipient can open the chat with one tap without expanding the toast.

### Bugfixes
- **Vertical text & icon shift on Android / mobile fixed (`src/sileo-entry.js`, `js/sileo-bundle.js`):**
  - Global `box-sizing: border-box !important` and margin reset on all elements inside `[data-sileo-viewport]`.
  - Native `padding: 0.5rem` on `[data-sileo-header]` with `content-box` previously pushed content down; fixed centering (`display: flex; align-items: center; height: var(--sileo-height); padding: 0 14px`).
  - SVG background shape (`rect` and `path`) forced to `fill: #000000 !important`.
- **Full suppression of iOS system notifications while the app is active (`server.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - WebKit on iOS runs push events in isolated processes where `clients.matchAll()` often returns an empty array and forces an Apple banner.
  - Suppression is handled server-side: `js/wop-socket-client.js` reports app visibility (`visibilitychange`) to the server.
  - In `server.js`, `/api/dm/send` uses `isUserActiveInApp(toEmail)`; if the recipient has the app visible in the foreground, no Web Push is sent to APNs, so only the Sileo in-app toast appears.
  - Removed a redundant `showAppNotification` call inside `showDmToast` in `js/app.js`.
  - Service Worker-cache bumped to `wop-party-v6`.

---

## [2.0.7] - 2026-11-05 (Branch: `feat/ws-server`)

### New Features
- **Sileo toast deep black & reply button (`src/sileo-entry.js`, `js/sileo-bundle.js`, `js/app.js`):**
  - Toast background set to pure deep black (`#000000`, SVG fill `#000000`) with a darker drop shadow.
  - Interactive “Reply” button (`[data-sileo-button]`) with gradient styling and hover that opens the private chat with the sender.
  - Click handler on the whole toast (`[data-sileo-toast]`) also opens the chat when the content is tapped.

### Bugfixes
- **Suppression of duplicate system notifications while the app is open (`js/app.js`, `sw.js`):**
  - In `showDmToast` (`js/app.js`), `showAppNotification` runs only when `document.visibilityState !== "visible"`.
  - In the service worker (`sw.js`), the `push` handler uses `clients.matchAll({ type: "window" })`; if any client has `visibilityState === "visible"`, `self.registration.showNotification` is skipped so only the Sileo in-app toast is shown.
  - Service Worker-cache bumped to `wop-party-v5`.

---

## [2.0.6] - 2026-11-05 (Branch: `feat/ws-server`)

### New Features
- **Sileo toast (React-based in-app notifications) (`src/sileo-entry.js`, `js/sileo-bundle.js`, `js/app.js`):**
  - Full integration of the fluid React toast component `sileo` with spring physics animations and dark glassmorphism design.
  - Precompiled self-contained bundle (`js/sileo-bundle.js` & `js/sileo-bundle.css`) without CDN latency for full offline PWA support.
  - Incoming direct messages show an interactive Sileo action pill at the top (`💬 Name: Text…`) with an “Open” button that switches into the chat.
  - Service Worker precache extended with the Sileo bundle.
- **Automated SQLite backup script (`scripts/backup-db.sh`):**
  - Consistent online backup for SQLite in WAL mode (`.backup` / `VACUUM INTO`) with gzip compression and rotation of backups older than 14 days.

---

## [2.0.5] - 2026-11-05 (Branch: `feat/ws-server`)

### New Features
- **Real Web Push notifications (`server.js`, `database.js`, `sw.js` & `app.js`):**
  - Full W3C Web Push integration with automatic VAPID key management in SQLite (`server_settings`).
  - New table `push_subscriptions` for browser endpoints and encryption keys (`p256dh`, `auth`).
  - Incoming DMs are delivered via `sendWebPushNotification` even when the app is closed or the device is in standby.
  - Tapping the system push opens the PWA and navigates to the relevant chat.

### Bugfixes
- **Realtime chat badge & inbox updates fixed (`js/wop-socket-client.js`, `js/app.js` & `server.js`):**
  - Added missing `orderBy` on `CollectionReference` (previously caused a `TypeError` and blocked the realtime listener).
  - Direct WebSocket hook on `dm:incoming` so the unread badge (`#hud-dm-badge`) and conversation list update live without opening the icon first.
  - `socket.join('user:<email>')` on the server for reliable user-room targeting.

---

## [2.0.4] - 2026-11-04 (Branch: `feat/ws-server`)

### Bugfixes
- **Chat badge & unread counter corrected (`js/app.js`, `js/wop-socket-client.js`):**
  - The badge on the chat icon in the bottom nav (`#hud-dm-badge`) no longer shows the total number of open conversations; it counts truly unread messages via `/api/dm/unread-count`.
  - When unread is 0, the badge is fully hidden (`display: none`).
  - In the chat overview (`dm-inbox-list`) each conversation shows its own red badge with that contact’s unread count.
  - Opening a chat marks messages read via `POST /api/dm/mark-read` in SQLite (`read = 1`), so conversation and menu badges clear immediately.

---

## [2.0.3] - 2026-11-04 (Branch: `feat/ws-server`)

### New Features
- **Smoother play and confirmation flow (`js/app.js`):**
  - After submitting a truth answer or marking a dare done, the active player no longer has to confirm their own result again (“I confirm” / “Next”).
  - The active player is treated as already confirmed for the round (`nextTurnVotedPlayers = [targetPlayer]`).
  - The confirm button shows `✅ Done (Waiting for others…)` and only waits for the other players who are viewing the result.

---

## [2.0.2] - 2026-11-04 (Branch: `feat/ws-server`)

### New Features
- **Direct message inbox & chat overview (`server.js`, `database.js` & `app.js`):**
  - Implemented `getDmConversations(email)` and endpoint `/api/dm/conversations`.
  - The chat tab lists all past and new conversations sorted by date with avatar, live online status, text preview and unread count.
  - Chats can be opened by tapping the conversation or the “Open” button.

### Bugfixes
- **Dialog popup in page flow fixed (`index.html`, `css/style.css` & `js/wop-socket-client.js`):**
  - Custom dialog modal (`#wop-custom-dialog-overlay`) defaults to `display: none;` so it no longer renders incorrectly at the bottom behind the nav bar.
- **Privacy & legal notice cleaned up (`impressum.html`):**
  - Personal Discord profile link for Lina removed from German and English imprint contact details.
- **Admin guide extended (`docs/ADMIN_LINA_GUIDE.md`):**
  - Instructions for creating Linux user `lina` with forced password change on first login (`sudo passwd -e lina`).
  - Sudoers with `NOPASSWD:` for `pm2 restart wop-server` so Lina can restart the service without Christian’s password.
  - Step-by-step SSH access on Android via Termius / JuiceSSH including 1-tap snippet automation.

---

## [2.0.1] - 2026-11-04 (Branch: `feat/ws-server`)

### Bugfixes
- **Friend list sync fixed (`database.js` & `wop-socket-client.js`):**
  - `getUserByEmail(email)` now loads all friendship rows from SQLite table `friends` and attaches them as `friends: [...]` on the user object so the frontend (`app.js`) initializes `myFriends` correctly.
  - `DocumentReference.set` in `wop-socket-client.js` forwards `arrayUnion` / `arrayRemove` for friendships to the REST and WebSocket endpoints.
- **Bidirectional friendship storage (`scripts/migrate-from-firebase.js` & `database.js`):**
  - Migration and friend ops (`addFriendPair`) store friendships strictly bidirectionally (`(email, friendEmail)` and `(friendEmail, email)`).
- **Presence and timestamp detection corrected (“Never online” fixed, `js/app.js`):**
  - `getLastActiveMillis` previously only handled Firestore Timestamp objects and ignored SQLite ISO/DateTime strings (returned `0`). Now parses ISO-8601 and SQLite datetime formats.
  - `formatLastOnline` treats users with live `isOnline` or recent activity as “Online now” instead of “Never online”.
- **Live socket online status in admin panel & player list (`server.js`):**
  - Endpoints `/api/admin/users`, `/api/user/profile` and `/api/users/online` enrich users with the active socket map (`userSockets`) in realtime.
  - `window.wopIdentify` triggers socket identification on login, register and reconnects without requiring a full reload.

---

## [2.0.0] - 2026-11-04 (Branch: `feat/ws-server`)

### New Features
- **Node.js & Express backend:** Dedicated backend on port `3002` fully replaces the previous serverless Firebase architecture.
- **Realtime WebSockets with Socket.io:**
  - In-memory and room-based event bus (`lobby:*`, `dm:*`, `social:*`).
  - Lobby, turn, wheel and chat latency reduced from ~1,000–3,000 ms to under 15 ms.
  - Automatic connect/disconnect handling with native online presence without heartbeat polling.
- **SQLite persistence layer (`wop.sqlite`):**
  - SQLite database in Write-Ahead Logging mode (`WAL`) for write/read performance and crash resilience.
  - Tables for `users`, `friends`, `friend_requests`, `direct_messages`, `invites`, `feedback` and `lobbies`.
  - SQL injection protection via parameterized prepared statements.
- **Production deployment configuration:**
  - `nginx-wop.conf`: Nginx reverse proxy for `www.wop.omoflow.de` with WebSocket upgrade (`$http_upgrade`) and Let’s Encrypt SSL.
  - `ecosystem.config.cjs`: PM2 config in `fork` mode with memory limits (`450M`) and production flags.
- **Custom design dialog popup:**
  - Full replacement of native browser `alert` & `confirm` with an animated glassmorphism popup and contextual icons.
- **Legal links on the login screen:**
  - Legal notice, Privacy and Rules are available in the login/register modal before authentication.
- **Server & admin guide for Lina:**
  - Detailed documentation under `docs/ADMIN_LINA_GUIDE.md` for user management, permissions and server operations.

### Bugfixes
- **Firestore quota and latency lags removed:** Writing game actions to Cloud Firestore documents (`hostMessage`, `lobbyMessage`) replaced by native Socket.io room broadcasts.
- **Ghost online states fixed:** Players are no longer left as `isOnline: true` after closed tabs or dropped connections; the server updates presence via socket disconnect hooks.
- **Bottom nav hidden before login:** Main menu (`#app-bottom-nav`) is hidden for logged-out users and appears only after successful authentication.
- **PWA resource use optimized:** Heavy Firebase client libraries (`firebase-app-compat.js`, `firebase-firestore-compat.js`) removed from the frontend, reducing load time and bundle size.
