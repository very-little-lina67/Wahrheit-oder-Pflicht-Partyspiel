# Changelog: Truth or Dare


## [2.1.59] - 2027-01-01

### Improvements & Fixes
- **Translation & copy fixes across DE, EN, NL & JA (`js/lang-ja.js`, `js/app.js`, `index.html`, `regelwerk.html`, `datenschutz.html`, `server.js`):** Polished wording, refined Japanese translations, fixed Dutch typo (`iemand wilt` → `iemand wil`), updated wheel & live-translator descriptions, and kept **`🇯🇵 Japanese`** consistent across every language selector.
- **Completed Japanese fallback texts (`js/app.js`, `index.html`):** Added missing `ja` strings for start-screen live stats & tooltips, the `Cookie設定` footer link, leaderboards, online players, friends & search, badges, monthly/yearly recaps, email verification, birthday/Christmas Eve prompts, rating questions, emotes, theme unlock, notifications, chat/stickers, and Kids waiting/translator messages.
- **Language-switch cleanup (`js/app.js`):** Removed 5 unused `getElementById` lookups in `changeLanguage()` (`ui-badges-head`, `ui-mini-title`, `ui-mini-desc`, `ui-btn-players`, `ui-btn-players-label`).

### Misc
- Version **2.1.59** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.59`; SW **`wop-party-v138`**.

---


## [2.1.58] - 2026-12-31

### New Features
- **Japanese (`ja` · 🇯🇵 Japanese) as 4th app language (`js/lang-ja.js`, `js/app.js`, `index.html`):** Added complete natural Japanese translations for UI, auth, profile, shop, settings, all wheels, and safe kid-friendly Kids modes (with automatic EN fallback ensuring zero missing keys).
- **Kids Live Translator & Voice/TTS (`lib/kids-translate.mjs`, `index.html`, `js/app.js`):** Live translation, speech recognition (`ja-JP`), and text-to-speech now support Japanese alongside DE, EN, and NL.
- **Sub-pages, Cookie Consent & Email (`js/cookie-consent.js`, `changelog.html`, `durchschnitt.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `server.js`):** Added Japanese toggle (`🇯🇵 Japanese`), `ja-JP` formatting, `docs/CHANGELOG.ja.md`, and Japanese password reset email copy.

### Misc
- Version **2.1.58** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.58`; SW **`wop-party-v137`**.

---


## [2.1.57] - 2026-12-31

### Improvements & Fixes
- **Round Stats Clear-Glass backdrop (`css/style.css`):** `#round-stats-modal` now matches Admin, Leaderboard & Season Pass – hiding the game UI and bottom nav behind it so only the existing background shows beneath the frosted glass card.
- **More exciting Wheel challenges in every mode (`js/app.js`):** Expanded every wheel in **DE, EN & NL** with fresh, varied challenges (**+4 per mode**, **+6 in Party Extreme 18+**), including 3-sec hot seats, category blitzes, duels, and safe, active group fun in Kids modes.

### Misc
- Version **2.1.57** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.57`; SW **`wop-party-v136`**.

---


## [2.1.56] - 2026-12-31

### Bug Fixes & Improvements
- **Compact Kids Mode speak button (`css/style.css`):** `.kids-mic-btn` now overrides the global `width: 100%` button rule (`width: auto !important; flex: 0 0 auto !important;`), keeping `🎤 Sprechen` compact so the send/confirm buttons stay fully visible on narrow screens.
- **No random ideas in Party Extreme (`js/app.js`):** Hid `#ui-task-idea-btn`, removed the `party_wild` random idea pools, and blocked `fillTaskIdea()` so players write every question & dare themselves (also fixed `openCreatorInput()` re-showing the idea button in `xmas_adult` / `party_wild`). Updated DE/EN/NL hints.

### Misc
- Version **2.1.56** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.56`; SW **`wop-party-v135`**.

---


## [2.1.55] - 2026-12-31

### New Features & Improvements
- **New 18+ mode "🔥🥂 Party Extreme" (`lib/lobby-policy.mjs`, `database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`, `tests/seasonal.test.mjs`):**
  - Year-round adults-only (**18+**) mode alongside the classic Party Mode – available in online lobbies, Offline Mode, and the host waiting room.
  - Features its own bold party, flirt & drinking prompts, cheeky 5-second acting challenges, honest status checks (DE/EN/NL), and a dedicated 12-sector extreme wheel with fiery crimson/amber styling.
  - Added live statistics tracking (`party_wild`) for top mode today and playtime reports, plus unit tests.
  - **Safety & Policy:** The existing content filter (`js/content-filter.js`, `lib/content-filter.mjs`) and both Kids & Family modes remain completely unchanged per `AGENTS.md`.

### Misc
- Version **2.1.55** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.55`; SW **`wop-party-v134`**.

---


## [2.1.54] - 2026-12-31

### Bug Fixes
- **Birth date confirmation in iFrames/WebViews (`js/app.js`):** Switched to the app's built-in `customConfirm()` dialog instead of native `confirm()`, so saving your birth date once works reliably everywhere.
- **Atomic double-claim protection (`database.js`):** Guarded the SQL `UPDATE` in `claimBirthdayReward()` with `birthdayClaimYear != ?` and checked `changes === 0` to prevent duplicate birthday rewards on concurrent requests.
- **Logout & account-switch cleanup (`js/app.js`):** `logoutUser()` now clears `_birthdayStatusCache`, `_birthdayDismissedInSession`, the modal, input field, and feedback text.
- **`Escape` key & popup stacking (`js/app.js`):** `#birthday-modal` now closes with `Escape` and prevents overlapping recap popups in `checkRecapPopups()`.
- **Error messaging & server sync (`js/app.js`, `server.js`):** Network failures show a dedicated connection error message (DE/EN/NL), and `POST /api/user/set-birthday` now returns `claimed` and `year` straight from the server.
- **Birthday badge & responsive layout (`js/app.js`, `css/style.css`):** Added `🎂 Geburtstag {year}` to the badge showcase with EN/NL translations, and added `.birthday-modal-card` to the shared `min-width: 0; max-width: 100%;` rule.

### Misc
- Version **2.1.54** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.54`; SW **`wop-party-v133`**.

---


## [2.1.53] - 2026-12-31

### New Features & Improvements
- **Halloween Special & Valentine's Day Special (`lib/lobby-policy.mjs`, `server.js`, `database.js`, `index.html`, `css/style.css`, `js/app.js`, `tests/seasonal.test.mjs`):**
  - **🎃 Halloween Special (`halloween`):** Automatically active every year **only on Oct 31** (Europe/Berlin) across online lobbies, Offline Mode, and the host waiting room – with spooky-fun prompts (DE/EN/NL), dedicated Halloween wheel, and orange/purple styling.
  - **💘 Valentine's Day Special (`valentine`):** Automatically active every year **only on Feb 14** (Europe/Berlin) – with charming prompts (DE/EN/NL), dedicated Valentine's wheel, and rose/pink styling.
  - Outside their calendar day both modes are automatically hidden and safely fall back on both client and server; includes live mode statistics and automated tests.
- **One-Time Immutable Birth Date & Annual Birthday Gift (`database.js`, `server.js`, `lib/lobby-policy.mjs`, `index.html`, `css/style.css`, `js/app.js`):**
  - Players can enter their birth date **once** in their profile (`POST /api/user/set-birthday`). Once saved, it is **permanently locked** and cannot be changed via UI or API (`HTTP 409`).
  - On their birthday each year (Feb 29 celebrated on Feb 28 in non-leap years), players receive a birthday gift (`+150 XP`, `+100 Coins`, `+1 Skip Joker`, `+1 Force Joker`, exclusive badge `🎂 Geburtstag {year}`).
- **Permanent Content-Filter Rule (`AGENTS.md`):**
  - Recorded as a permanent project rule that the existing youth-safe content filter (`js/content-filter.js`, `lib/content-filter.mjs`) and kids safety protections remain permanently unchanged.

### Misc
- Version **2.1.53** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.53`; SW **`wop-party-v132`**.

---


## [2.1.52] - 2026-12-31

### New Features & Improvements
- **New Year's Special Modes for Kids & Family and Adults 18+ (`lib/lobby-policy.mjs`, `server.js`, `database.js`, `index.html`, `css/style.css`, `js/app.js`, `tests/seasonal.test.mjs`):**
  - **🎆🧸 New Year's Special (Kids & Family · Dec 29–Jan 1):** 100% family-friendly and alcohol-free with server-enforced kids safety policy, live translator, dedicated New Year's prompt ideas (DE/EN/NL), and the kids countdown wheel.
  - **🎆🥂 New Year's Special (Adults Only 18+ · Dec 29–Jan 1):** Bold, festive New Year's truths, party dares (DE/EN/NL), and an expanded 18+ fireworks wheel.
  - Both modes appear automatically every year from **Dec 29 through Jan 1** in online lobbies, Offline Mode (Pass & Play), and the host waiting room, cleanly falling back on **Jan 2**; complete with festive badges, live mode stats, and tests.

### Misc
- Version **2.1.52** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.52`; SW **`wop-party-v131`**.

---


## [2.1.51] - 2026-12-30

### Improvements & Changes
- **Subtle New Year's Fireworks Over Cards (`css/style.css`, `js/app.js`):**
  - Layered the fireworks canvas gently over cards just like the snow overlay (`z-index: 10055`, `pointer-events: none`, `mix-blend-mode: screen`, `opacity: 0.42`) so it stays clearly visible without getting in the way of reading or tapping.
  - Tuned to a calmer, non-distracting pace (~2.2–4.6s intervals, max 2 rockets at once, softer halos, and delicate smaller sparks) while restoring clean, comfortable card backgrounds.

### Misc
- Version **2.1.51** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.51`; SW **`wop-party-v130`**.

---


## [2.1.50] - 2026-12-30

### Improvements & Changes
- **Brighter, Always-Visible New Year's Fireworks (`css/style.css`, `js/app.js`):**
  - Made Silvester overlays on Login, Profile, Shop, Friends, and modals (`.app-page`, `.dm-page`, `.modal-overlay`) transparent so fireworks shine vividly behind every screen instead of being hidden by an opaque `#030310` layer.
  - Upgraded particle size, trail length, flash halos, launch cadence, normal blending at full opacity, and immediate opening bursts while keeping card text crisp over translucent dark glass.
  - Decoupled the fireworks canvas from the falling-snow toggle (still respects `prefers-reduced-motion`).

### Misc
- Version **2.1.50** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.50`; SW **`wop-party-v129`**.

---


## [2.1.49] - 2026-12-30

### Improvements & Changes
- **Removed Falling Silvester Emojis (`js/app.js`, `css/style.css`):**
  - Disabled the falling New Year's overlay emojis/sparkles (`✨`, `🎆`, `🎇`, `✦`, `★`, `•` inside `#wop-snow-layer`) so cards and text stay completely clear while the animated **fireworks background** (`#wop-fireworks-canvas`) continues shining behind them.
  - Christmas snow remains unchanged during the holiday season.

### Bug Fixes
- **Reliable Fireworks Sync (`js/app.js`):** `ensureChristmasSnow()` no longer returns early before calling `syncSilvesterFireworks()`, ensuring the fireworks canvas stays reliably synced.

### Misc
- Version **2.1.49** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.49`; SW **`wop-party-v128`**.

---


## [2.1.48] - 2026-12-30

### Bug Fixes
- **Fixed Stuck Monthly Recap Modal (`css/style.css`):**
  - Higher CSS specificity on `body.theme-silvester-default.wop-fireworks-active .modal-overlay.wop-focused-overlay` (and the Christmas theme selector) overrode `.hidden` (`display: none !important`), forcing the empty recap popup open and making **✕** and **← Back** appear unresponsive.
  - All `.wop-focused-overlay` display rules are now scoped with `:not(.hidden)` and `.hidden` rules match full theme specificity, so closing works immediately via **✕**, **← Back**, backdrop tap, or **Esc**.

### Misc
- Version **2.1.48** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.48`; SW **`wop-party-v127`**.

---


## [2.1.47] - 2026-12-29

### Improvements & Changes
- **Animated New Year's Fireworks from Dec 29 through Jan 1 (`index.html`, `js/app.js`, `lib/lobby-policy.mjs`, `tests/seasonal.test.mjs`):**
  - The animated Silvester fireworks background now runs every year from **Dec 29 through Jan 1** (Europe/Berlin) and automatically switches off right at the transition to **Jan 2**.
  - The midnight rollover check (`seasonalThemeDayCheck()`) also calls `syncSilvesterFireworks()` directly so the animation stops immediately even if the app stays open across midnight.

### Misc
- Version **2.1.47** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.47`; SW **`wop-party-v126`**.

---


## [2.1.46] - 2026-12-29

### Improvements & Changes
- **Removed Redundant Yearly Average Box in Profile (`index.html`, `css/style.css`, `js/app.js`):**
  - Removed the permanently visible **"Your Yearly Average"** card above the tab buttons so the Profile statistics section now opens cleanly straight into the 6 uniform buttons (**Statistics**, **Monthly Rank**, **Averages**, **Monthly Recap**, **Yearly Recap**, **Community**).
  - Averages and yearly recap values remain accessible anytime through the **Averages** and **Yearly Recap** tabs.

### Bug Fixes
- **Fixed Offline/Guest Notice in Inline Recap (`js/app.js`):** `renderInlineProfileRecap()` now checks `data._isLocal` (in addition to `data.isOfflineFallback`) so offline/guest players consistently see the local overview label.

### Misc
- Version **2.1.46** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.46`; SW **`wop-party-v125`**.

---


## [2.1.45] - 2026-12-29

### Improvements & Changes
- **Inline Tabs Instead of Extra Windows in Profile Statistics (`index.html`, `css/style.css`, `js/app.js`):**
  - Removed the three separate detail pop-up modals for **Statistics**, **Monthly Rank**, and **Averages**. Selecting any button now switches the content directly inline inside Profile right below the always-visible **📅 Yearly Average** — no extra pop-up windows.
  - **Monthly Recap** and **Yearly Recap** now also render directly inline as tabs inside Profile (`loadInlineProfileRecap()` with a 30-second cache, offline/guest fallback, and DE/EN/NL translations).
  - The automatic recap login popup (`#recap-modal`) remains unchanged.
- **Uniform Button Design (`css/style.css`, `index.html`):**
  - All 6 stats buttons (**Statistics**, **Monthly Rank**, **Averages**, **Monthly Recap**, **Yearly Recap**, **Community**) now share one identical `.profile-tab-btn` design in a balanced grid (2×3 on mobile, 3×2 on wider screens) with a consistent active state.

### Misc
- Version **2.1.45** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.45`; SW **`wop-party-v124`**.

---


## [2.1.44] - 2026-12-29

### New Features
- **Focused Full-Screen Profile Views (`#profile-section-menu`, `#profile-stats-detail-modal`, `#profile-ranks-detail-modal`, `#profile-averages-detail-modal`):**
  - **📊 Statistics**, **🏅 Monthly Rank**, and **📈 Averages** are now sleek menu buttons with live preview subtitles that open dedicated, completely opaque full-screen views with zero background bleed-through.
  - **Monthly & Yearly Recap** (`#recap-modal`) uses the same focused overlay. Close anytime via **✕**, **← Back to Profile**, backdrop tap, or **Esc**.
  - **📅 Yearly Average** stays permanently visible in Profile; odd trailing cards in 2-column mobile grids (e.g. **Truth / Dare**) now span full width cleanly.

### Bug Fixes
- **Opaque Cascade Fix for Focused Overlays (`css/style.css`):** Ensures the profile, dashboard, navigation, snow, and fireworks never show through behind focused modals across all themes.
- **Account-Scoped `localStorage` Keys for Advent & Christmas Eve (`js/app.js`):** Multiple accounts on one device no longer block each other's claim prompts.
- **Accurate Yearly Earned Coins (`database.js`, `js/app.js`):** `getUserPeriodRecap()` now sums monthly period rows for the year and prefers `monthlyCoins` / `bestMonthlyCoins` instead of current wallet balance after shop purchases.
- **Close Sub-Modals on Navigation (`js/app.js`):** `closeAppPagesExcept()` now closes Settings, Recap, Season Pass, Challenges, and Profile detail modals cleanly.
- **Localized Recap Error Message (`js/app.js`):** Load errors in `loadAndRenderRecap()` are now translated in **DE / EN / NL**.
- **Advent Modal Close Button & In-App Toasts (`index.html`, `css/style.css`, `js/app.js`):** Added a **Later** button, backdrop close, **Esc** support, and in-app toast feedback instead of `alert()`.
- **Offline/Guest Active Days Tracking (`js/app.js`):** Tracks distinct local active days in `wop_offline_active_days_v1` so daily averages remain accurate after a streak reset.
- **New Year's Fireworks Z-Index Fix (`css/style.css`):** Moved `#wop-fireworks-canvas` to `z-index: 0` behind modals and cards so sparks never overlap modal overlays.

### Misc
- Version **2.1.44** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.44`; SW **`wop-party-v123`**.

---


## [2.1.43] - 2026-12-29

### New Features
- **Always-Visible Yearly Average in Profile (`#profile-yearly-avg-grid`, `loadProfileYearlyAverage()`):**
  - New **📅 Your Yearly Average** section inside the Profile Statistics card — permanently visible all year round rather than only at New Year.
  - Displays **Avg play / active day**, **Avg XP / active day**, **Avg coins / active day**, **Avg coins / month**, **Avg tasks / active day**, **Avg tasks / session**, **Tasks this year**, **Active days**, and the **Truth / Dare** ratio.
  - Includes a 30-second cache, a compact **↻ Refresh** button, full **DE / EN / NL** translations, and local fallback stats for offline / guest players.
- **Quick Statistics Buttons in Profile (`#profile-stats-actions`):**
  - Added direct action buttons inside Profile → Statistics for **📅 Monthly Recap**, **🎆 Yearly Recap**, and **📊 Community Averages** (`durchschnitt.html`).
  - Recap buttons open the modal on demand without interfering with automatic popup "seen" tracking and also work in offline / guest mode with local stats.
- **Annual New Year's Eve Fireworks (`#wop-fireworks-canvas`, `syncSilvesterFireworks()`):**
  - Automatically displays an animated HTML5 Canvas fireworks background on **Dec 31 and Jan 1 every year** with midnight-sky styling and `prefers-reduced-motion` support.
- **Recurring Christmas Special, Christmas Eve Gift & 4 Advent Sundays (`lib/lobby-policy.mjs`, `database.js`, `server.js`):**
  - The Christmas Special and **Christmas Eve gift (Dec 24)** with a dynamic yearly badge (**`🎄 Heiligabend YYYY`**) now repeat automatically every year with no hardcoded dates.
  - All **4 Advent Sundays** are computed dynamically each year and unlock a small reward (**+20 XP & +15 Coins**) accompanied by a heartfelt Advent saying.

### Improvements
- **Shared Seasonal Helpers & Unit Tests (`tests/seasonal.test.mjs`):**
  - Unified Advent, Christmas, Christmas Eve, and New Year's fireworks date logic into shared annual helpers covered by automated tests.

### Misc
- Version **2.1.43** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.43`; SW **`wop-party-v122`**.

---


## [2.1.42] - 2026-12-22

### Improvements
- **Removed duplicate Rating option from Feedback (`#feedback-type`):**
  - Removed **“⭐ Rate the game”** from the feedback dropdown since ratings (with stars & optional questions) are handled directly via the dedicated **⭐ Rate** button.

### Misc
- Version **2.1.42** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.42`; SW **`wop-party-v121`**.

---


## [2.1.41] - 2026-12-22

### New Features
- **Optional Questions in Game Ratings (`#rate-game-modal`, `#admin-ratings-box`):**
  - Added 5 fitting optional questions to the rating dialog: **Favorite Mode**, **Truths & Dares variety**, **Design & Usability**, **Would you recommend it?**, and **Wishlist for upcoming updates** (alongside the 1–5 star rating and optional comment).
  - Modal scrolls smoothly on mobile (`max-height: 90vh`) with full **DE / EN / NL** translations.
  - Answers are saved cleanly inside `meta` and displayed neatly inside each rating card in the Admin Panel **⭐ Game Ratings** tab.

### Misc
- Version **2.1.41** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.41`; SW **`wop-party-v120`**.

---


## [2.1.40] - 2026-12-22

### New Features
- **Application Questions Preview for Admins & Master (`#admin-apply-questions-preview`, `openAdminApplyPreview()`):**
  - Inside the Admin Panel **📋 Applications** tab, **Admins and Master** roles can now inspect all **8 questions**, placeholder hints, max character limits, and the required rules confirmation from the Apply form (hidden from moderators and regular players).
  - Includes both a **collapsible questions list** inside the tab and a **read-only form preview modal** (disabled fields, hidden submit button), available even when no applications are open or applications are closed.
  - Full question texts are also shown as tooltips on submitted application answer labels (DE/EN/NL).

### Misc
- Version **2.1.40** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.40`; SW **`wop-party-v119`**.

---


## [2.1.39] - 2026-12-22

### New Features
- **Best Monthly Rank in Statistics (`#profile-best-monthly-ranks-grid`, `GET /api/user/best-monthly-ranks`):**
  - Added a new **🏅 Best Monthly Rank** subsection right below the existing profile stats (all existing stat cards remain untouched).
  - Displays only the **best monthly rank ever achieved** per category with medal, month (`YYYY-MM`), and player count: **Best Overall Rank**, **Coins Rank**, **XP Rank**, **Tasks Rank**, **Playtime Rank**, **Streak Rank**, **Season Rank**, and **Detective Rank**.
  - Computed server-side across all tracked months (`user_period_stats`), season history (`season_history`), and current account snapshots (excluding banned accounts), exposed via both `/api/progression/state` and `/api/user/best-monthly-ranks`.
  - Full DE/EN/NL translations and offline/Pass-&-Play fallback.

### Misc
- Version **2.1.39** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.39`; SW **`wop-party-v118`**.

---


## [2.1.38] - 2026-12-21

### New Features
- **Detective / Investigator Ranking (`#lb-metric-detective`, `GET /api/leaderboard`):**
  - Added a new **🕵️ Detective** leaderboard category (Global & Friends) ranked by **Detective Points** (tie-broken by elimination wins & rounds survived), earned via tasks, surviving/winning elimination rounds, challenges, and verified reports.
- **Season Pass (`lib/progression.mjs`, `#season-pass-modal`, `/api/progression/season/claim`):**
  - Monthly rotating **Season Pass** with **15 free tiers**, Season XP progress bar, `Europe/Berlin` countdown, claimable rewards (Coins, bonus XP, Skip/Force Jokers, exclusive seasonal badges), and **Season History** (`season_history`) for long-term progression.
- **Full Elimination Mode / Last One Standing (`#elimination-mode-cb`, `#elimination-winner-modal`):**
  - Upgraded the leak mechanic into a complete **Elimination Mode** (toggleable in lobby setup & waiting room, synced live via Socket.IO).
  - Features a live survivor counter (`#elimination-survivor-bar`), quick **“I'm out (Leak)”** button, automatic **Last One Standing** winner celebration with bonus XP, Coins, Season XP & Detective Points (`/api/progression/elimination-result`).
- **Daily & Weekly Challenges with Temporary Badges (`#challenges-modal`, `/api/progression/challenge/claim`):**
  - Rotating **Daily (24h)** and **Weekly (7d)** challenges with progress bars, reset countdown, bonus XP/Coins/Season XP, and **temporary badges** displaying remaining time in Profile, Challenges, and Leaderboard.
- **Enhanced Achievements & Season Logic (`#profile-modal`, `/api/progression/achievement/claim`):**
  - New profile stat cards (**Season Lv.**, **Detective Pts**, **Elimination Wins**, **Rounds Survived**, **Challenges**), expanded *Elimination, Detective & Season* achievement category, and claimable **bonus rewards** on unlocked achievements.
  - Includes **offline / Pass-&-Play** `localStorage` support and full DE/EN/NL translations.
- **Design:** All new modals match the Clear-Glass style and hide the dashboard & bottom nav behind them while keeping **snowflakes / sparkles untouched**.

### Misc
- Version **2.1.38** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.38`; SW **`wop-party-v117`**.

---


## [2.1.37] - 2026-12-20

### Design & Bug Fixes
- **Dashboard & Bottom Nav Hidden Behind Quick-Action Modals (`css/style.css`):**
  - Matching the Login/Register screen behavior, opening **Admin** (`#admin-modal`), **Leaderboard** (`#leaderboard-modal`), **Feedback** (`#feedback-modal`), **Apply as Admin/Mod** (`#admin-apply-modal`), or **Rate Game** (`#rate-game-modal`) now completely hides both the dashboard container (`.container`) and bottom navigation bar (`.app-bottom-nav`) and locks background scrolling.
  - All five modal overlays are now fully transparent without extra blur so only the clean theme backdrop and **untouched snowflakes / sparkles** show behind each glass card.

### Misc
- Version **2.1.37** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.37`; SW **`wop-party-v116`**.

---


## [2.1.36] - 2026-12-20

### Design & Bug Fixes
- **Dashboard Completely Hidden Behind Login & Register Screen (`index.html`, `css/style.css`):**
  - While `#auth-modal` is open or no session is signed in (`:not(.wop-authed)`), the underlying game/dashboard container (`.container`) is now fully hidden (`visibility: hidden`, `opacity: 0`, `pointer-events: none`) with background scrolling locked—including in the early inline `<style>` block to prevent any flash on initial load.
  - `#auth-modal.modal-overlay` is now completely transparent without extra blur so only the clean theme backdrop and **untouched snowflakes / sparkles** appear behind the glass login card.

### Misc
- Version **2.1.36** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.36`; SW **`wop-party-v115`**.

---


## [2.1.35] - 2026-12-20

### Design & UI Improvements
- **Clear-Glass Redesign with Stronger Background Visibility (`css/style.css`, `changelog.html`):**
  - **Lighter, layered glass surfaces:** Reduced heavy double-dark opacity across `.container`, `.hud-bar`, cards (`.box-section`, `.shop-item`, `.player-card`, lists), auth entry panels, chats (`#chat-messages`, DM views), bottom navigation, and modals (`.modal-overlay`, `.modal-content`) with crisp hairline borders and subtle top specular highlights so every theme wallpaper shines cleanly through.
  - **More vivid seasonal & default backdrops:** Gently brightened ambient gradients for `theme-default`, `theme-christmas-default`, and `theme-silvester-default`; seasonal modal overlays are now translucent instead of opaque so the background remains visible around dialogs.
  - **Snowflakes & sparkles intentionally untouched:** All snowflake and New Year's sparkle styles/layers (`#wop-snow-layer`, `.wop-snowflake`, `.wop-sparkle`, `@keyframes wop-snow-fall`) remain **100% unchanged**.
  - **Readability & polish:** Added subtle text shadows for contrast over brighter themes, `tabular-nums` for live stats and HUD numbers, smoother hover/press micro-interactions, and matching translucent cards on `changelog.html`.

### Misc
- Version **2.1.35** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.35`; SW **`wop-party-v114`**.

---


## [2.1.34] - 2026-12-20

### Features & Improvements
- **Admin/Master Login Voting Popup for Applications (`index.html`, `js/app.js`, `js/wop-socket-client.js`, `server.js`):** Whenever an **Admin or Master** logs in or opens the app with an open Admin/Moderator application they have not voted on yet, a clean voting dialog (`#application-vote-prompt-modal`) opens automatically showing all answers, remaining time, current vote progress, and **Approve**, **Reject**, and **Later** buttons. Connected Admins/Masters are also notified live when a new application comes in, and the dialog queues neatly after any open ban-appeal prompt.
- **20 Free Live Sticker Slots in Admin Panel (`index.html`, `css/style.css`, `js/app.js`, `js/stickers.js`, `database.js`, `server.js`):** Added a new **“🎨 Stickers”** tab (exclusively for **Admin & Master**) to upload, edit, or delete up to **20 custom chat stickers** directly in the app—with automatic resizing/optimization (`max. 184×184 px`) and instant live rollout to all players without restarting the server.

### Security & Robustness
- **Strict Role & Image Verification (`server.js`, `database.js`, `js/stickers.js`):** Custom sticker endpoints enforce server-side Admin/Master access and accept only genuine PNG, JPEG, or WebP images within the size limit (no external links or SVG). All applicant details in the voting popup are rendered safely as plain text.

### Misc
- Version **2.1.34** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.34`; SW **`wop-party-v113`**.

---


## [2.1.33] - 2026-12-20

### Features & Improvements
- **7 New Cat Stickers Across All Chats (`js/stickers.js`):** Expanded the sticker pack from 10 to **17 free chat stickers** (**WHERE IS THE RESTROOM?!**, **URGENT!**, **EMERGENCY!**, **I GOTTA GO!**, **CAN'T HOLD IT!**, **HURRY! HURRY!**, **RIGHT NOW!**), bundled as compressed transparent WebP data URIs inside the same single file (`js/stickers.js`, ~231 KB) with no loose image files in the repository. Available in Lobby/Party chat, in-game whispers, and Direct Messages (DMs) with localized DE/EN/NL labels and readable previews.
- **Scrollable Sticker Picker (`css/style.css`):** Added `max-height: min(46vh, 270px)` and vertical scrolling (`overflow-y: auto`) to `.wop-sticker-grid` so all 17 stickers stay tidy and easy to reach on smaller screens and mobile devices.

### Misc
- Version **2.1.33** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.33`; SW **`wop-party-v112`**.

---


## [2.1.32] - 2026-12-20

### Features & Improvements
- **Slightly Taller In-Game Live Chat (`css/style.css`):** Increased `#chat-messages` height modestly (`height: min(33vh, 260px)`, `min-height: 160px`, `max-height: 310px`) so messages and stickers have a bit more breathing room during play.

### Security & Bug Fixes
- **Protected database & backend files via strict static allowlist (`server.js`):** Added an explicit allowlist middleware before `express.static(__dirname)` so database, server, and config files (`wop.sqlite*`, `server.js`, `database.js`, `package.json`, `lib/`, `scripts/`, `docs/ARCHITECTURE.md`, etc.) return HTTP 404 while all frontend assets remain served normally.
- **Hardened DM sender names (`server.js`, `js/app.js`):** `POST /api/dm/send` now always uses the authenticated user's stored database name instead of the request body; `renderDmThread()` escapes sender names, timestamps, and message text with `escapeHtml()`.
- **Prevented XP, Coin & Joker tampering (`server.js`):** `PUT /api/user/profile` now clamps per-request increases against the current database balance (e.g., max `+150` XP, `+50` coins, `+10` jokers per save) with tighter overall caps while keeping normal gameplay and shop spending intact.

### Misc
- Version **2.1.32** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.32`; SW **`wop-party-v111`**.

---


## [2.1.31] - 2026-12-20

### Features & Improvements
- **10 New Chat Stickers for Everyone Across All Chats (`js/stickers.js`, `index.html`, `css/style.css`, `js/app.js`, `server.js`):**
  - **Available everywhere:** The new stickers (**TRUTH**, **DARE**, **SPICY**, **CONFESS!**, **WILD CARD**, **PARTY TIME**, **SHOTS**, **SKIP**, **NO SKIP**, **GAME OVER**) are now free for everyone in **Lobby/Party Chat**, **in-game private whispers**, and regular **Direct Messages (DMs)** outside of a game.
  - **Instant send & readable previews:** A compact sticker picker button next to each chat input opens the grid; tapping a sticker sends it right away without clearing any draft message. DM inbox previews, toasts, and push notifications display a readable preview (`🎨 Sticker: …`).
  - **No loose image files on GitHub:** All 10 stickers are bundled as compressed transparent WebP data URIs inside a single file (`js/stickers.js`, ~152 KB) to keep the repository clean.
  - **Works in all modes:** Stickers work seamlessly in Party, Kids, Christmas Special (18+), and Offline modes and bypass Kids auto-translation/TTS.

### Bug Fixes
- **Tightened CORS/WebSocket origin check (`server.js`):** Removed the blanket `*.run.app` allow rule; only configured domains, `omoflow.de`, `localhost`, and true same-origin requests are allowed.
- **Protected unverified accounts without SMTP (`server.js`):** Existing unverified accounts can no longer be overwritten or auto-verified via re-registration when SMTP is not configured.
- **Counted `xmas_adult` playtime in daily stats (`server.js`):** `/api/user/record-playtime` now records `xmas_adult` usage in `daily_mode_stats` during the season.
- **Faster feedback list rendering (`js/app.js`):** Batched HTML rendering into a single `container.innerHTML` assignment instead of `+=` inside the loop.
- **iOS Safari seasonal option fix (`js/app.js`):** Detaches `xmas_adult` `<option>` elements outside the season and restores them cleanly during the season.

### Misc
- Version **2.1.31** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.31`; SW **`wop-party-v110`** (including `./js/stickers.js` in precache).

---


## [2.1.30] - 2026-12-20

### Features & Improvements
- **New “Christmas Special (Adults Only 18+)” Mode through Dec 28, 2026 (`lib/lobby-policy.mjs`, `database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Available through Dec 28, 2026 (Europe/Berlin):** Selectable as `xmas_adult` in online lobbies, offline mode, and the lobby waiting room; automatically hidden and safely normalized back to Party Mode on both client and server starting Dec 29, 2026 (`isXmasAdultSeason`).
  - **No Random Questions (Custom Prompts Only):** In Christmas Special (18+), the **“💡 Random idea”** button (`#ui-task-idea-btn`) is hidden and `fillTaskIdea()` returns early so players write their own custom truths and dares.
  - **Expanded 18+ Christmas Wheel (DE / EN / NL):** Grew `xmasAdultWheelSectors` to **20 festive adult tasks** (combined with `xmasWheelSectors` for **38 total Christmas wheel tasks**), adding new 5-second comedy acting challenges around “almost peeing your pants”, bladder checks, mulled wine sips, and mistletoe flirts.
  - **Styling, Live Stats & Lobby Sync:** Added a crimson-and-gold mode badge (`.lobby-mode-badge--xmas-adult`), full real-time lobby mode sync, and tracking in `daily_mode_stats` / `todayModeStats`.

### Misc
- Version **2.1.30** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.30`; SW **`wop-party-v109`**.

---


## [2.1.29] - 2026-12-17

### Features & Improvements
- **Expanded Wheel Tasks, Anti-Repeat System & New Ideas (`js/app.js`):**
  - **Expanded Wheel of Fortune Pools (DE / EN / NL):** Grew Party Mode (`wheelSectors`) to **72 tasks** and Kids & Family Mode (`kidsWheelSectors`) to **79 tasks**—including playful pee/“peed my pants” challenges, bladder checks, wiggle dances, and harmless 5-second acting tasks in Kids Mode.
  - **Wheel Anti-Repeat Logic (`pickNextWheelSectorIndex`, `recordWheelSectorHistory`):** Combines a lobby shuffle-bag (`recentWheelSectors` / `lastWheelSectorIdx`) with a per-device `localStorage` cooldown so wheel tasks do not repeat back-to-back or too soon.
  - **Expanded Random Ideas (`kidsTruthIdeas` / `kidsDareIdeas` & Party Ideas):** Added playful pee-related Truths and 5-second comedy Dares across all three languages (Kids & Family Mode now includes **82 Truths** and **82 Dares** per language, all cleanly passing the Kids safety filter).

### Bug Fixes
- **Fixed Offline Session Reload Restore (`restoreOfflineSession`, `saveOfflineSession` in `js/app.js`):** Replaced the undefined `applyLobbyState(data)` call with `applyGameStateFromFirebase(data)` (fixing a `ReferenceError` when reloading offline/Pass-&-Play sessions) and preserved wheel history and Kids translation metadata across offline reloads.
- **Completed Kids Mode Alcohol Blocklist (`js/content-filter.js`):** Added missing whole-word alcohol terms (`bier`, `beer`, `wein`, `wine`, `vodka`, `wodka`, `schnaps`, `sekt`, `prosecco`, `champagner`, `whisky`, `whiskey`, `tequila`, `likör`, `rum`, `gin`) to `RAW_KIDS_BLOCKED_WHOLE_WORDS`; all 8 content-filter & lobby-policy tests (`tests/content-filter.test.mjs`) now pass.
- **Preserved Turn Confirmation Button State on Language Switch (`changeLanguage` in `js/app.js`):** `#next-turn-btn` now keeps its “✅ Done” / “✅ Confirmed” / “👁️ [Spectator]” state when switching languages on the feedback screen instead of resetting to “Next”.
- **Synced Shop HUD Balance (`buyItem` in `js/app.js`):** Buying or equipping an accessory now invokes `updateHUD()` immediately so the coin counter and avatar stay up to date.

### Misc
- Version **2.1.29** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.29`; SW **`wop-party-v108`**.

---


## [2.1.28] - 2026-12-16

### Features & Improvements
- **Refined Entry Buttons, Activity & Top-Mode Row & Full Instant Translation (`database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Sophisticated Login & Register Buttons:** Upgraded `#ui-btn-open-login` and `#ui-btn-open-register` with a frosted glass surface, specular top highlight, icon medallion, title + subtitle hierarchy, and animated hover arrow.
  - **Last Activity & Top Mode Today:** Added a compact live meta strip beneath the split bar displaying real-time **🕒 Last activity (X min ago)** from user/lobby timestamps and **🔥 Top mode today (Party Mode / Kids & Family)** tracked via `daily_mode_stats` + active lobbies.
  - **Complete Live Language Switching (DE / EN / NL):** Switching languages now immediately updates every button subtitle, live stat chip, auth footer link, Discord status text, and `title` tooltip on the start screen.

### Misc
- Version **2.1.28** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.28`; SW **`wop-party-v107`**.

---


## [2.1.27] - 2026-12-16

### Features & Improvements
- **Start Screen Polish, Party Offline Mode & Discord Support (`database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Party Vibe for Offline Input & Button:** Gave the offline player-name input (`#auth-offline-name`) and **“🎉 Play offline on this device”** (`#ui-btn-offline-play`) a festive gradient look and vibrant focus glow.
  - **Balanced Login & Register Buttons:** Softened the dominant pink-violet **🔐 Log In** button and elevated **✨ Register** with a vibrant cyan-indigo accent so both options feel equally inviting.
  - **Animated Truth/Dare Progress Bar:** Smoothly animates `#auth-stat-split-bar` with a sheen sweep and width transition whenever Truth/Dare percentages or task counts update.
  - **Weekly Trend Arrows (`↑` / `↓` vs. Previous Week):** Added 7-day comparison & rolling daily snapshot tracking (`global_daily_history`) in `database.js` and `/api/global-averages`, surfacing compact trend arrows next to Rounds, Tasks, and Community Players.
  - **Discord Support on the Login/Register Page:** Added the **Discord Support** card (`#discord-card-auth`) with live status badge and direct profile link directly inside the start/auth screen.

### Misc
- Version **2.1.27** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.27`; SW **`wop-party-v106`**.

---


## [2.1.26] - 2026-12-16

### Features & Improvements
- **Button-Gated Login/Register Screen & Live Community Stats (`server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **Button-Gated Auth Flow:** The start screen now presents clean entry buttons first (**🔐 Log In**, **✨ Register**, plus **Offline Pass & Play**). Clicking **Log In** or **Register** reveals the matching form view with a **← Back** button and quick mode tabs to switch cleanly between sign-in and registration.
  - **Live Activity & Rounds Counter on the Start Screen:** Placed right alongside the entry buttons, the new **Live Community & Rounds** panel displays in real time how many **players are currently playing in lobbies**, active **online accounts & lobbies**, **total rounds played so far** (plus active games right now), **completed Truth/Dare tasks**, total **community players / 7-day actives / total playtime**, and the live **Truth vs. Dare** split bar (with a direct link to `durchschnitt.html`).
  - **Instant Pre-Login Socket.IO Updates:** `server.js` attaches a real-time `live` snapshot to `/api/global-averages` and broadcasts `live-stats:updated` & `global-averages:updated` immediately on connect, identify, logout, lobby create/join/leave, game start, and disconnect.

### Misc
- Version **2.1.26** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.26`; SW **`wop-party-v105`**.

---


## [2.1.25] - 2026-12-15

### Features & Improvements
- **Live Speech & Text Translator (DE / EN / NL) in Kids & Family Mode (`lib/kids-translate.mjs`, `server.js`, `index.html`, `css/style.css`, `js/app.js`, `regelwerk.html`):**
  - **Live Text Translation (DE / EN / NL):** In **Kids & Family Mode**, public and private chat messages, custom Truth/Dare prompts, and Truth answers are automatically translated via `/api/kids-translate` into all three supported languages (`de`, `en`, `nl`) and shown to every player in their configured language (including a language badge such as `🌐 NL → EN` and an “Original” toggle).
  - **Live Voice Input & Speech Translation (`🎤 Speak`):** Kids can speak questions, dares, answers, and chat messages into the microphone via browser SpeechRecognition (with a selectable `🎤 DE / EN / NL` input language, e.g., Dutch) and have them immediately translated into **German, English, and Dutch** for all players.
  - **Voice Read-Aloud (`🔊 Read aloud`):** Tasks, answers/results, and chat messages can be read aloud in the player's own language using browser `speechSynthesis` via the `🔊` button or optional `🔊 Read aloud: ON` toggle.
  - **Unchanged Kids Safety Filter:** All inputs and translations pass the existing Kids & Family safety checks while `js/content-filter.js` and `lib/content-filter.mjs` remain completely untouched. **Party Mode (18+)** stays unchanged.

### Misc
- Version **2.1.25** (`package.json`, `server.js`, `index.html`, `changelog.html`, `docs/CHANGELOG*.md`); `?v=2.1.25`; SW **`wop-party-v104`**.

---


## [2.1.24] - 2026-12-15

### Bug Fixes & Improvements
- **Switched Community Averages (`durchschnitt.html`, `server.js`, `database.js`) to Immediate Real-Time Updates:**
  - Removed the 60-second server cache (`GLOBAL_AVERAGES_TTL_MS`), the 1-minute server background timer, and the 60-second polling/throttle in `durchschnitt.html`.
  - `GET /api/global-averages` now always computes fresh values directly from SQLite (with `Cache-Control: no-store`) and normalizes SQLite `lastActive` timestamps so 7-day and 30-day active counts stay accurate.
  - Immediately after any account or stat mutation (profile save, playtime recording, registration/verification, sign-in, Advent/Christmas Eve rewards, Master XP grants, bans/deletions), the server recomputes averages and pushes `global-averages:updated` over Socket.IO to all connected `durchschnitt.html` pages.
  - Updated the `durchschnitt.html` status bar across DE/EN/NL to display **“⚡ Instant (Real-time)”** instead of a 1-minute next-update countdown.
- **Fixed & Live-Enabled Personal Profile Averages (`js/app.js`, `js/wop-socket-client.js`, `regelwerk.html`):**
  - `fillProfileStats()` now includes live elapsed time and activity from the active unrecorded round and parses `userCreatedAt` with `getLastActiveMillis()` (fixing Safari/iOS SQLite timestamp parsing and persisting `createdAt` for backups/offline profiles).
  - `addRewards()` now immediately invokes `updateProfileModal()`, and open profile modals update `Avg play time` & `Avg play time / day` every second while a round timer is running.
  - Opening the profile modal or receiving a `user:profile_updated` Socket.IO event immediately refreshes server-backed profile stats and averages.

### Misc
- Version **2.1.24** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.24`; SW **`wop-party-v103`**.

---

## [2.1.23] - 2026-12-15

### Features & Improvements
- **Clearer & Better-Explained Kids & Family Mode Questions & Dares (`js/app.js`, `regelwerk.html`):**
  - Clarified existing `kidsTruthIdeas`, `kidsDareIdeas`, and `kidsWheelSectors` across **German, English, and Dutch** with clear examples and intuitive phrasing while preserving their original themes and tone.
- **Expanded Kids & Family Truth & Dare Pools to 80 Ideas Each (`js/app.js`, `regelwerk.html`):**
  - **`💡 Random idea` (70 → 80 Truths & 80 Dares per language in DE/EN/NL):**
  - **10 new Truth questions:** Honest pee-urgency scale (0–100%), how full the bladder feels right now, whether laughing/playing/waiting ever caused an almost-mishap or tiny drop in the pants, and first signs of needing the restroom.
  - **10 new Dare challenges:** Playful, family-friendly comedy acting dares around “peed my pants” / “barely held it in” (*5-sec “Peed My Pants!” False Alarm*, *Puddle Scare Sketch*, *Tickle Slow-Motion Act*, *10-sec Laugh-and-Hold Test*, *Tiptoe Pee-Hold Balance*, *Water & Honesty Check*).
  - The **Kids & Family Mode safety filter (`js/content-filter.js`, `lib/content-filter.mjs`)** remains completely untouched; all updated and new prompts pass it cleanly.
- **Expanded Wheel of Fortune Tasks in Both Modes (`js/app.js`, `regelwerk.html`):**
  - **Party Mode Wheel (`wheelSectors`):** Expanded from 42 to **50 tasks** in DE/EN/NL—including *Honest Pee Scale (0–100%)*, *“Almost Peed!” Laugh Freeze*, *Double Sip & Status Check*, *15-Sec Breath & Belly Hold*, *Party Confession in 1 Sentence*, *Reaction Speed Check*, *10-Sec Locked-Door Panic Sprint*, and *Rescue Glass of Water*.
  - **Kids & Family Wheel (`kidsWheelSectors`):** Expanded from 52 to **60 tasks** in DE/EN/NL—including *Honest Pee Number (0–100%)*, *“Almost Peed My Pants!” Freeze 5 sec*, *Giggle-Hold Challenge 10 sec*, *3-Sip Bladder Test*, *Penguin Waddle Round 10 sec*, *Favorite Drink in Live Chat*, *Superhero Restroom Sprint*, and *Group Clap & Status Check*.

### Misc
- Version **2.1.23** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.23`; SW **`wop-party-v102`**.

---

## [2.1.22] - 2026-12-14

### Features & Improvements
- **One-Click Confirmation for All Seats on the Same Device (`js/app.js`, `regelwerk.html`):**
  - When playing on one device (Offline Single-Device Mode or online Pass & Play with multiple local players such as Alina & Emma), **one single tap on “I confirm”** now confirms all remaining unvoted active seats controlled on that device together—both at the end of a turn (`voteNextTurn()`) and after the Wheel (`voteNextRound()`).
  - Host batch processing defers round advancement via `{ deferExecute }` until the final local seat in the batch is recorded.
- **Emoji Buttons for Truth (`🗣️`) & Dare (`🕺🏻`) in All Game Modes (`index.html`, `css/style.css`, `js/app.js`, `regelwerk.html`):**
  - In both **Party Mode (18+)** and **Kids & Family Mode**, a visual two-button grid featuring **`🗣️ Truth`** (green button for crisp contrast with the emoji) and **`🕺🏻 Dare`** (localized in DE/EN/NL) replaces the small dropdown with identical colors and styling.
- **Live Chat Placed Directly Above Player Status (`index.html`, `css/style.css`):**
  - Moved `#chat-box-container` directly **above `#player-status-panel`** (removing CSS `order: -1` on `#player-status-panel`) with a compact message height (`min(28vh, 210px)`), eliminating unnecessary scrolling up and down to check chat.
- **Offline Mode Added Directly to the Mode Selector Dropdown (`index.html`, `css/style.css`, `js/app.js`):**
  - Added **“📱 Offline Mode (1 Device / Pass & Play)”** directly inside the `#lobby-mode-select` dropdown alongside **Party Mode (18+)** and **Kids & Family Mode**; selecting Offline Mode reveals the Party/Kids age-group selector and direct offline start button while cleanly hiding online host/join controls.

### Misc
- Version **2.1.22** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.22`; SW **`wop-party-v101`**.

---

## [2.1.21] - 2026-12-14

### Features & Improvements
- **Full Offline Single-Device Mode (Pass & Play on 1 Device without Internet or Account) (`index.html`, `css/style.css`, `js/app.js`, `sw.js`, `regelwerk.html`):**
  - **Accessible directly from Sign-In & Setup:** Players can now tap **“📱 Play Offline on this device”** without an internet connection or account, or start **“📱 Play Offline (1 Device / Pass & Play)”** directly from Setup—alongside all existing online multiplayer features.
  - **Full local feature set:** Pass & Play player management on 1 device, Truth or Dare, Kids & Family Mode with **`💡 Random idea`** and local content filtering, post-round Wheel of Fortune, status sliders for all local seats, local Live Chat (immediately marked sent), round timer, In-Game Shop, emotes, accessories, themes, Skip/Force-Skip jokers, and local stats persist via `localStorage` (`wop_offline_profile_v1`, `wop_offline_session_v1`, `wop_offline_guest_v1`) across reloads.
  - **Seamless local elimination handling:** If a player leaks/is eliminated during an offline single-device round, play continues cleanly on the same device as long as at least 1 active player remains, showing the round summary only once no active players remain.
  - **Expanded offline PWA cache (`sw.js`):** Service Worker `wop-party-v100` now resiliently precaches all secondary pages (`changelog.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `durchschnitt.html`) and Markdown changelogs via `Promise.allSettled`.
- **Expanded Kids & Family Mode Wheel and `💡 Random idea` pools (`js/app.js`, `regelwerk.html`):**
  - **Kids Wheel (`kidsWheelSectors`):** Grew from 42 to **52 tasks** per language (**German, English, Dutch**) with 10 new alcohol-free **`[DRINK]`** challenges and playful **2-second “almost peed my pants” / pee-hold freeze tasks** (*2-Second Pee-Hold Freeze*, *Turbo Water Gulp*, *Almost-Peed Wiggle*, *Mini Juice Toast*, *Lightning Restroom Check*, *Cocoa Mustache Sip*).
  - **Kids `💡 Random idea`:** `kidsTruthIdeas` and `kidsDareIdeas` grew from 60 to **70 truths and 70 dares** per language (DE, EN, NL) with 10 new hydration and 2-second pee-hold prompts each—100% under-18/family-safe and verified against the Kids content filter.

### Bug Fixes
- **Fixed Kids content filter gaps & failing tests (`js/content-filter.js`, `tests/content-filter.test.mjs`):**
  - Restored missing alcohol stems (`alkohol`, `alcohol`, `glühwein`, `gluhwein`) and whole words (`bier`, `beer`, `vodka`, etc.) in the Kids & Family filter; **8/8 content-filter tests** now pass.
- **Offline network guards, syntax cleanup & Dutch translations (`js/app.js`):**
  - Removed a stray double semicolon in `mergeCloudWithBackup()` and completed missing Dutch (`nl`) translations in HUD, profile XP bar, round summary stats, Pass & Play turn hints, and elimination flows.
  - Guarded cloud sync, online presence, Discord status, leaderboards, friends, DMs, feedback, and IP tracking against offline states and offline guest sessions.

### Misc
- Version **2.1.21** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.21`; SW **`wop-party-v100`**.

---

## [2.1.20] - 2026-12-14

### Features & Improvements
- **Added pee/restroom & drink tasks to the post-round Wheel (`js/app.js`, `regelwerk.html`):**
  - Expanded both Party Mode (`wheelSectors`) and Kids & Family Mode (`kidsWheelSectors`) wheels from 36 to **42 sectors** across **German, English, and Dutch**.
  - **Party Mode additions:** 3 new pee/restroom tasks (*Pee Check & Honesty Sip*, *Restroom Door Challenge*, *Gotta-Pee Penguin Waddle*) plus 3 new **`[DRINK]`** tasks (*Waterfall Countdown*, *Thirst & Glass Check*, *Eye-Contact Cheers*).
  - **Kids & Family Mode additions:** 3 playful, strictly kid-safe pee tasks (*Gotta-Pee Penguin Dance*, *Restroom Knock-Knock Joke*, *Pee Meter & Waterfall Check*) plus 3 alcohol-free **`[DRINK]`** challenges using water, juice, tea, or cocoa (*Water & Juice Waterfall*, *Weak-Hand Sip*, *Hydration Cheers*).
- **Expanded Kids & Family Mode `💡 Random idea` with alcohol-free drinking truths & dares (`js/app.js`, `regelwerk.html`):**
  - Grew `kidsTruthIdeas` and `kidsDareIdeas` from 52 to **60 truths and 60 dares** per language (DE, EN, NL).
  - Added **8 drinking questions** (favorite drink/mix, daily water intake, slushie brain-freeze, cocoa mustache mishaps) and **8 drinking dares** (weak-hand sips, flamingo-balance sip, royal tea-party pinky sip, drink commercial pitch, status thirst update + sip)—100% under-18/alcohol-free and verified against the Kids content filter.
- **Expanded "Apply as Admin / Moderator" questionnaire (`index.html`, `js/app.js`):**
  - Upgraded the application modal and Admin Panel review cards in **German, English, and Dutch** to **8 detailed questions**.
  - In addition to motivation, activity, moderation background, and toxic-player handling, applicants now share their **programming & technical skills** (e.g., JS, HTML/CSS, Node.js, SQL, Python, Git, QA testing), **coding projects or ways they can help technically/creatively**, **personal strengths, languages & bio**, and **weekly availability / optional Discord handle**.
  - `renderAdminApplicationsList()` renders all new fields cleanly with localized labels while remaining backward-compatible with older applications.

### Bug Fixes
- **Clean UI reset on blocked Pass & Play task submission (`js/app.js`):**
  - `sendCustomTask()` now explicitly hides `#active-task-area` inside its `res.blocked` fallback handler so no stale task container remains visible behind `#creator-input-area`.

### Misc
- Version **2.1.20** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.20`; SW **`wop-party-v99`**.

---

## [2.1.19] - 2026-12-14

### Features & Improvements
- **Expanded Kids & Family Mode `💡 Random idea` with playful, under-18 pee & restroom prompts (`js/app.js`, `regelwerk.html`):**
  - Grew `kidsTruthIdeas` and `kidsDareIdeas` from 40 to **52 truths and 52 dares** across **German, English, and Dutch**.
  - Added 12 family-friendly, strictly **under-18 / SFW** (zero 18+ or alcohol content) pee and bathroom-themed truths and dares per language—covering holding-it-during-movies moments, honest pee-meter check-ins, closest-bathroom hallway sprints, "Occupied!" stall mimes, penguin waddles, and trickling-water sound tests.
  - Built for both **remote multi-device rooms** and **local Pass & Play**; updated `regelwerk.html` idea counts in DE, EN, and NL to **52 / 52** (`datenschutz.html` untouched).

### Bug Fixes
- **Fixed turn softlocks & phantom rewards on server-blocked submissions (`js/app.js`):**
  - When the server content filter rejects (`blocked: true`) a custom task in `sendCustomTask()`, `currentTaskText` is cleared, `setupCreatorUI()` reopens the prompt input, and the previous draft text is restored instead of stalling the turn.
  - When `submitAnswer()` is blocked (`blocked: true`), `finishTaskAndReward()` is cancelled instead of awarding phantom coins/XP, shared result state is reset, and `#active-task-area` reopens with the player's previous draft intact.
- **Cleared stale turn/round state and task drafts (`js/app.js`):**
  - `START_GAME`, `START_WHEEL`, `executeProceedToNextTurn()`, `nextRound()`, and `kickEliminatedPlayerToSetup()` now reliably reset `currentSharedResultKey`, `lastWheelResult`, `currentTaskCreator`, and `#custom-task-input` (`value`, `dataset.activeTarget`, `dataset.activeChoice`) so two-player games and new rounds never carry over stale drafts.
- **Live `nextTurnVotedPlayers` sync (`js/app.js`):**
  - `applyGameStateFromFirebase()` now syncs `nextTurnVotedPlayers` (including controllable local Pass & Play votes) live onto `#next-votes-count`, `#next-votes-total`, and `#next-turn-btn`.
- **Prevented async Joker & host turn race conditions (`js/app.js`):**
  - `useSkipJoker()` and `useForceSkipJoker()` re-validate phase, turn target, result state, and joker count after `await customConfirm(...)`; the host ignores stale/duplicate `SUBMIT_CHOICE` and `FORCE_SKIP` events whose turn has already moved on.
- **Fixed turn-index shift when a spectator leaves (`js/app.js`):**
  - `handlePlayerLeaving()` now adjusts `currentPlayerIndex` if a departing spectator entry resided in `players[]` prior to the active turn index.

### Misc
- Version **2.1.19** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.19`; SW **`wop-party-v98`**.

---

## [2.1.18] - 2026-12-13

### Features & Improvements
- **Admin/Master toggles for both content filters under Admin Panel → Tools (`index.html`, `js/app.js`, `js/wop-socket-client.js`, `server.js`, `database.js`, `lib/lobby-policy.mjs`, `js/content-filter.js`, `regelwerk.html`):**
  - Under **Admin Panel → 🛠️ Tools**, **Admin** and **Master** accounts can now individually toggle both the **🛡️ Profanity Filter** and the **🧸 Kids & Family Filter** (alcohol, drugs & 18+) ON and OFF.
  - The **🛠️ Tools** tab is restricted exclusively to **Admin** and **Master** roles; server endpoints (`/api/admin/content-filters` with `requireAdmin`) and Socket.IO actions (`CHAT_FILTER_SET`, `KIDS_FILTER_SET`, `CONTENT_FILTERS_SET`) verify the sender's DB role authoritatively.
  - Changes persist in SQLite (`server_settings` → `content_filter_settings`), update all active lobbies immediately, and sync live across clients via Socket.IO (`filters:updated`), `/api/auth/me`, and `/api/content-filters` with full **German, English, and Dutch** localization.
  - Both filter toggles apply consistently across lobby chat, direct messages, custom tasks, and answers.
- **Hardened Kids & Family and Profanity filter + server-side policy enforcement (`js/content-filter.js`, `lib/content-filter.mjs`, `lib/lobby-policy.mjs`, `server.js`, `tests/content-filter.test.mjs`):**
  - **Token-level stem & whole-word matching:** Replaced substring checks with token-level `word.startsWith(stem)` matching for Kids Mode stems and whole-word matching for profanity, eliminating false positives on benign words like *Marsch*, *thorny*, *Scunthorpe*, *Sextant*, *weinen*, *Cockpit*, *Brustschwimmen*, and *condominium*.
  - **Single-pass normalized blocklists:** Blocklists are normalized once at startup (`ä → ae`, `ö → oe`, `ü → ue`, `ß → ss`, diacritics stripped) and deduplicated so stems and whole words don't overlap redundantly.
  - **Expanded obfuscation & homoglyph normalization:** Detects evasion via separators (`s.e.x`, `a-l-k-o-h-o-l`, `s e x`), zero-width/invisible characters, Cyrillic/Greek/fullwidth/circled homoglyphs, repeated letters, and extended leetspeak (`@`, `$`, `€`, `£`, `!`, `|`, `+`, digits).
  - **Server-authoritative enforcement & test suite:** `evaluateLobbyDataPolicy()` and `sanitizeLobbyStateForPolicy()` enforce Kids Mode policies, status sanitization (`horny: 0`, `alcohol: 0`), and admin filter flags on the server so `localStorage` or `lobby:state_sync` tampering cannot bypass them; verified via `npm test`.
  - **Updated Rulebook (`regelwerk.html`):** Updated Section 9 in DE, EN, and NL to document both default-enabled filters and Admin/Master control under **Admin Panel → Tools** (`datenschutz.html` left untouched).

### Misc
- Version **2.1.18** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.18`; SW **`wop-party-v97`**.

---

## [2.1.17] - 2026-12-13

### Features & Improvements
- **Kids & Family Mode supercharged for both remote multi-device play & local Pass & Play (`js/app.js`, `regelwerk.html`):**
  - **Expanded Kids Random Ideas (`💡 Random idea` exclusively in Kids Mode):** `kidsTruthIdeas` and `kidsDareIdeas` grew from 15 to **40 truths and 40 dares** across **German, English, and Dutch**—packed with fast-paced challenges tailored for **remote multi-device lobbies** (room object sprints, magic spells, astronaut moonwalk steps, room weather forecasts, and sports-announcer dares) while keeping **local Pass & Play** on one device working seamlessly.
  - **No-repeat Random Idea cycling:** `fillTaskIdea()` now tracks recently drawn picks (`_recentKidsIdeaPicks`) so repeated taps on **💡 Random idea** avoid duplicates until the pool cycles.
  - **Expanded Kids Wheel of Fortune (36 standard + 12 Christmas + 12 New Year's Eve tasks):** `kidsWheelSectors` increased from 24 to **36 sectors** (including *Rocket Launch Jump*, *Pirate Captain 2 Turns*, *Air Guitar Solo 15 Sec.*, *Object Sprint 20 Sec.*, *3-Second Emotion*, *Invisible Balloon Keep-Up 15 Sec.*, *Mirror Challenge 15 Sec.*, *Invisible Box Mime*, *Dino Stomp 15 Sec.*, *Superhero Freeze Pose*, *Turbo Shoutout Chat*, and *Tongue-Twister Duel*); `kidsXmasWheelSectors` and `kidsSilvesterWheelSectors` expanded from 8 to **12 non-alcoholic seasonal challenges** each in DE, EN, and NL, rewritten to shine both remotely across devices and locally in one room.
  - **Clearer creator badge & mode hints:** `setupCreatorUI()` appends the task author (`· by <Name>`) in `#creator-target-info`, and `modeHintKids` / `kidsSubtitle` highlight exciting remote multi-device + local Pass & Play support.
  - **Removed Party random ideas completely:** Deleted `partyTruthIdeas` and `partyDareIdeas` from all languages in `js/app.js` so random prompt ideas exist exclusively in Kids & Family Mode.
  - **Updated Rulebook (`regelwerk.html`):** Updated Kids & Family Mode wheel counts (36 / 12 / 12) and 40/40 random-idea details across DE, EN, and NL (`datenschutz.html` left untouched).

### Bug Fixes
- **Full text visibility for longer truths, dares & answers (`index.html`, `css/style.css`, `js/app.js`):**
  - Converted the question/dare creator field (`#custom-task-input`) from a single-line `<input>` into a multi-line wrapping `<textarea>` with automatic height expansion (`autoResizeTaskField()`).
  - Both `#custom-task-input` and `#player-answer-input` now grow dynamically as text is typed or inserted via **💡 Random idea**, keeping longer questions, dares, and answers fully visible without horizontal clipping.

### Misc
- Version **2.1.17** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.17`; SW **`wop-party-v96`**.

---

## [2.1.16] - 2026-12-13

### Features & Improvements
- **"💡 Random idea" button restricted exclusively to Kids & Family Mode (`index.html`, `js/app.js`, `regelwerk.html`):**
  - In **Adult Party Mode (18+)**, the **💡 Random idea** button (`#ui-task-idea-btn`) is now hidden and disabled in `fillTaskIdea()`, restoring the classic single-button task-creation layout without random idea suggestions.
  - The **💡 Random idea** button remains active and visible **only in Kids & Family Mode (`isKidsMode()`)**, providing kid-appropriate prompt ideas.
  - Updated **Rulebook (`regelwerk.html`)** wording in DE, EN, and NL accordingly (`datenschutz.html` left untouched).

### Misc
- Version **2.1.16** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.16`; SW **`wop-party-v95`**.

---

## [2.1.15] - 2026-12-13

### Features & Improvements
- **Kids & Family Mode (All Ages / 6+) alongside Adult Party Mode (18+) (`index.html`, `css/style.css`, `js/app.js`):**
  - Hosts can now choose between **🎉 Party Mode (Adults 18+)** and **🧸 Kids & Family Mode (Ages 6+ · no alcohol & no 18+)** in lobby setup or the waiting room; the active mode syncs across all players via Socket.IO/server/storage, persists across reloads, and displays mode badges in the header and wheel card.
  - **Dedicated Kids Wheel & Non-Alcoholic Seasonal Variants (DE/EN/NL):** In Kids & Family Mode, the wheel automatically switches to **24 kid-friendly fun & creative sectors** (`kidsWheelSectors`) plus **8 non-alcoholic Christmas and 8 non-alcoholic New Year's Eve kids tasks** (`kidsXmasWheelSectors`, `kidsSilvesterWheelSectors`) in German, English, and Dutch.
  - **Kid-Safe Status Bars & Random Ideas (`💡 Random Idea`):** *Horny* and *Alcohol* status sliders and bars are completely hidden in Kids Mode; task creators gain a **💡 Random Idea** button drawing age-appropriate truths and dares from separate Kids and Party idea pools.
  - **Strict Kids Content & Chat Filter:** In Kids & Family Mode, a word-boundary and stem safety filter blocks alcohol, drug, and 18+ terms in both custom tasks and lobby chat in addition to general profanity filtering.
- **Rulebook updated to the current game state (`regelwerk.html`):**
  - Updated **German, English, and Dutch** rulebook sections to cover Kids & Family Mode vs. Party Mode (18+), inclusive outfit-swap wheel tasks, Random Idea helper, Kids status handling, safety filters, feedback workflow, and Community Averages (`datenschutz.html` left untouched).
- **Community Totals now show Truth vs. Dare percentage split (`database.js`, `durchschnitt.html`):**
  - `getOrComputeDailyGlobalAverages()` now includes `truthSharePct` and `dareSharePct` in `totals`, and `durchschnitt.html` renders the Truth/Dare % breakdown and split bar right inside the **Community Totals** card in DE/EN/NL.

### Bug Fixes
- **Admin Feedback: Resolved suggestions now move out of "Suggestions" into "✅ Done" (`js/app.js`):**
  - Updated `renderAdminFeedbackList()` so the `improvement` filter excludes `status === "resolved"` items; marking a suggestion as **✅ Done** now removes it from **Suggestions** and shows it exclusively under **✅ Done**, backed by reliable local cache updates in `setAdminFeedbackStatus()`.

### Misc
- Version **2.1.15** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.15`; SW **`wop-party-v94`**.

---

## [2.1.14] - 2026-12-13

### Features & Improvements
- **Inclusive outfit-swap wheel tasks for Men, Women, Non-binary/All & Kids (`js/app.js`):**
  - Expanded `wheelSectors` from 30 to **36 tasks** with 6 new **outfit-swap & restyle challenges** (*Top / Shirt switch*, *Socks & shoes mix*, *Jacket & hoodie trade*, *Hat, scarf & accessory switch*, *Party & flirty restyle*, and *Double-item switch*), fully localized in **German, English, and Dutch**.
  - Updated *Loosen a layer (For everyone)* so **every clothing task** explicitly offers tailored options for **Men**, **Women**, **Non-binary / All**, and **optional, strictly harmless choices if kids are playing**.

### Misc
- Version **2.1.14** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.14`; SW **`wop-party-v93`**.

---

## [2.1.13] - 2026-12-13

### Features & Improvements
- **12 new spicy, flirty & horny-vibe wheel tasks in all languages (`js/app.js`):**
  - Expanded `wheelSectors` from 18 to **30 tasks**, adding 12 playful spicy/flirty dares & confessions (*Eye contact 15 sec*, *Blow-a-kiss round*, *Flirty compliment*, *Neck or collarbone trace*, *Last spicy thought*, *Lip-bite challenge*, *Flirt pick*, *Horny check*, *Slow-motion body roll*, *Seductive whisper*, *Loosen a layer*, and *Secret turn-on*) fully localized across **German, English, and Dutch**.

### Bug Fixes
- **Fixed wheel task & wheel UI localization across DE/EN/NL (`js/app.js`):**
  - Added `resolveWheelSector()` and `findWheelSectorIndexByTitle()` so synced `lastWheelResult` payloads always render in **each player's own selected language** even after reload, reconnect, or when host and clients use different languages.
  - Switching languages via `changeLanguage()` now immediately updates the active wheel result title/description, wheel badge (`ERGEBNIS!` / `RESULT!` / `RESULTAAT!`), ready labels (`Rad bereit!` / `Wheel ready!` / `Rad is klaar!`), and spin/next-round buttons.
  - Added missing Dutch wheel-phase button/status translations and cleaned up mixed-language wording in seasonal/standard wheel sectors.

### Misc
- Version **2.1.13** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.13`; SW **`wop-party-v92`**.

---

## [2.1.12] - 2026-12-13

### Features & Improvements
- **Global player averages & community totals now update every minute (`database.js`, `server.js`, `durchschnitt.html`):**
  - `getOrComputeDailyGlobalAverages()` now uses a 60-second cache (`refreshSchedule: 'minute'`) instead of a daily snapshot, backed by a 60-second server background refresh interval.
  - `GET /api/global-averages` now returns second-accurate `Europe/Berlin` timestamps including `nextRefreshAt`, `nextRefreshAtBerlin`, and `refreshIntervalSeconds: 60`.
  - `durchschnitt.html` silently refreshes every 60 seconds (and on tab focus when due) without flickering, with updated DE/EN/NL labels for minute-by-minute updates.

### Misc
- Version **2.1.12** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.12`; SW **`wop-party-v91`**.

---

## [2.1.11] - 2026-12-12

### Bug Fixes
- **Online & presence status accuracy fixed (`server.js`, `database.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - `GET /api/user/profile` no longer overwrites a user's saved `presenceStatus` to `offline` when loading their own profile before Socket.IO connects, preventing reloads from locking accounts into `offline`.
  - `auth:identify` now uses SQLite's persisted `presenceStatus` as the source of truth and emits `auth:identified` back to sync the client UI, preventing stale `localStorage` values from overwriting presence on reconnect or account switch (`wop_presence_status_v1` is also cleared on logout).
  - `PUT /api/user/profile` now ignores `isOnline` and `presenceStatus`, and background cloud saves (`saveUserDataToCloud()`, `setLobbyPresence()`, `updateOnlineStatus()`) no longer overwrite manual online/away/dnd/offline choices.
  - Added `hasLiveSocket()` to immediately prune disconnected sockets across online, search, friends, DM, and admin endpoints; `user:heartbeat` and `user:setPresence` restore missing socket registrations with live broadcasts, and `pageshow` refreshes presence after bfcache navigation.
  - DM Inbox (`GET /api/dm/conversations` + `renderDmInbox()`) now reflects true live presence (`online`, `away`, `dnd`, `offline`) instead of stale DB flags and refreshes on live `wop:presence` events; eliminated duplicate online-player loads and case-mismatch self filtering.

### Misc
- Version **2.1.11** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.11`; SW **`wop-party-v90`**.

---

## [2.1.10] - 2026-12-12

### Features & Improvements
- **Public Player Averages Page for All Users (`durchschnitt.html`, `server.js`, `index.html`, `js/app.js`, `changelog.html`, `impressum.html`, `regelwerk.html`):**
  - Moved the global player averages out of the Admin Panel (`#admin-stats-box` / "📊 Averages" tab) onto its own standalone multilingual page (`durchschnitt.html`, DE/EN/NL) accessible to **all users** (including directly from the login modal).
  - Replaced `GET /api/admin/global-averages` with the public endpoint `GET /api/global-averages`, serving daily (`Europe/Berlin`) aggregated community averages and totals without personal data or internal moderation counts.
  - Added the **"Averages"** link right next to **Changelog** in the bottom legal footers (login modal, main app footer, and standalone info pages).

### Misc
- Version **2.1.10** (`package.json`, `server.js`, `index.html`, `changelog.html`, `durchschnitt.html`); `?v=2.1.10`; SW **`wop-party-v89`**.

---

## [2.1.9] - 2026-12-12

### Bug Fixes
- **Cloud sync, profile validation & complete account deletion (`database.js`, `server.js`, `js/app.js`, `js/wop-socket-client.js`):**
  - `saveUserDataToCloud()` now returns early before initial hydration instead of writing starter defaults to the cloud, and preserves `bestMonthlyCoins` and unhydrated remote fields during conflict merges.
  - `PUT /api/user/profile` and `updateUserProfile()` now additionally block server-managed timestamps/recap fields, bound numeric stats, and sanitize `items`/`themes`/`badges`/`emotes` arrays; `DocumentReference.set()` properly surfaces failed profile updates.
  - `deleteOwnAccount()` now leaves any active lobby cleanly and clears progress backups, lobby sessions, chat caches, and recap markers so re-registering cannot restore old progress; `deleteUser()` in SQLite also cleans up `user_reports`, `ban_appeals`, `appeal_votes`, `admin_applications`, `application_votes`, and `user_period_stats`.
- **Multiplayer turns, wheel & reconnect stability (`js/app.js`, `js/wop-socket-client.js`, `server.js`):**
  - Eliminated duplicate WebSocket delivery for `SHOW_TASK` (which could wipe typed answers) and `FORCE_SKIP`.
  - If the host reloads during the wheel phase before a result is saved (`lastWheelResult === null`), `applyGameStateFromFirebase()` automatically resumes spinning the wheel, and `nextRound()` resets `#wheel-container` text.
  - If the current task creator is eliminated via leak or kick, `applyEliminationSideEffects()` reassigns a new creator; if the host is eliminated, `LOBBY_CLOSED` is emitted properly.
  - `joinGame()` resets `restoringLobby` on error, `serializePlayersForSync()` / `normalizePlayerEntry()` preserve player emails, and host socket reconnects use `lobby:create` (`restoring: true`) while updating `hostSocketId` after server restarts.
- **Service Worker, online list & changelog renderer (`sw.js`, `js/app.js`, `changelog.html`):**
  - `sw.js` no longer caches HTTP error responses (`!res.ok`), matches versioned offline assets via `ignoreSearch`, and restricts the `index.html` offline fallback to navigation requests.
  - Live presence updates now also update `#online-players-list` whenever `#friends-online-list` is hidden.
  - `changelog.html` now renders indented sub-bullets as nested lists and HTML-escapes inline markdown text before formatting.

### Misc
- Version **2.1.9** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.9`; SW **`wop-party-v88`**.

---

## [2.1.8] - 2026-12-12

### Bug Fixes
- **Persistent 24/7 login without unexpected logouts (`database.js`, `server.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - Added `getOrInitSessionSecret()` to persist the HMAC session signing key in SQLite (`server_settings`), preventing server restarts or deployments from invalidating active user sessions.
  - Extended session cookies and tokens to **400 days** (`Max-Age` + `Expires`) with automatic **sliding session renewal** in `requireAuth` and `GET /api/auth/me` so users remain signed in 24/7 unless they explicitly log out.
  - `loadUserDataFromCloud()` no longer triggers a logout on transient server, proxy, or network errors (`5xx`, `429`, offline), preserving the active session via `hydrateStateFromLocalBackup()` and retrying automatically in the background (`scheduleCloudProfileRetry()`).
  - Page reloads rehydrate the in-memory session token from `/api/auth/me` for Socket.IO and API requests, and `trackUserIp()` only triggers a logout when the server confirms an account or IP ban (`data.banned`).

### Misc
- Version **2.1.8** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.8`; SW **`wop-party-v87`**.

---

## [2.1.7] - 2026-12-11

### Features & Improvements
- **Automatic Monthly & Yearly Recaps on First Login (`server.js`, `database.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - The **Yearly Recap** is now shown once per year starting **January 1** on the user's **first login of the new year** for the completed previous year.
  - The **Monthly Recap** works the exact same way, appearing once per month starting on the **1st of the new month** on the user's **first login** for the completed previous month.
  - Removed both recap buttons from the Profile modal (`#profile-modal`) and removed manual tab/period controls from `#recap-modal` so recaps appear exclusively as automatic login popups.
  - Personal averages (**"📈 Your Averages"**) remain available in the Profile view, and the daily global player averages tab remains available for Admins & Masters.
  - Triggered `checkRecapPopups()` cleanly from `showLoggedInState()` so recaps appear reliably immediately after logging in.

### Misc
- Version **2.1.7** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.7`; SW **`wop-party-v84`**.
- `datenschutz.html` left completely untouched as requested.

---

## [2.1.6] - 2026-12-11

### Features & Improvements
- **Monthly & Yearly Recaps with Averages (`database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - Added the `user_period_stats` SQLite table to track monthly (`YYYY-MM`) and yearly (`YYYY`) player progress (XP earned, coins earned, truths, dares, play time, sessions, active days, jokers used, and best streak).
  - Added `GET /api/user/recap-status`, `GET /api/user/recap`, and `POST /api/user/recap/seen` endpoints providing period totals and averages (per active day, per session, per month, and Truth/Dare split).
  - Automatically presents a one-time recap dialog (`#recap-modal`) at month-end and on Jan 1 for the previous year, while also remaining accessible anytime from the Profile view.
- **Personal Averages in Profile (`index.html`, `js/app.js`):**
  - Added a **"📈 Your Averages"** section inside the Profile modal displaying average play time per day, XP/coins/tasks per session and per day, coins per month, and Truth/Dare ratio.
- **Daily Global Player Averages for Admins & Masters (`database.js`, `server.js`, `index.html`, `js/app.js`):**
  - Added `GET /api/admin/global-averages` (restricted to `admin` and `master` roles), calculating global player averages across non-banned accounts once per calendar day (`Europe/Berlin`) and caching the snapshot in `server_settings`.
  - Added the **"📊 Averages"** tab (`#admin-stats-box`) in the Admin Panel showing daily global averages, active player counts, and community totals.

### Misc
- Version **2.1.6** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.6`; SW **`wop-party-v83`**.
- `datenschutz.html` left completely untouched as requested.

---

## [2.1.5] - 2026-12-11

### Features & Improvements
- **Enhanced iPhone & mobile responsive layout (`index.html`, `css/style.css`, `js/app.js`, `js/cookie-consent.js`, `changelog.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`):**
  - Added `viewport-fit=cover`, Safe-Area insets (`env(safe-area-inset-*)`), `100dvh` modal/full-page sizing, and global horizontal overflow guards so notched/Dynamic Island iPhones never clip edges or modal headers.
  - Applied consistent `overflow-wrap: anywhere`, `min-width: 0`, and `flex-wrap: wrap` across task/wheel cards, lobby codes, ban/appeal banners, dynamic Friends/Online/Admin/Leaderboard rows, Sileo toasts, and cookie dialogs so long text stays completely inside the screen.
  - Refined the bottom navigation bar (`.app-bottom-nav`), Friends tabs (2×2 grid on narrow iPhones), Admin tabs, Pass & Play controls, chat input rows, and legal/changelog pages to fit cleanly on small iPhones (320px–430px).

### Misc
- Version **2.1.5** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.5`; SW **`wop-party-v82`**.

---

## [2.1.4] - 2026-12-11

### Bug Fixes
- **Fixed friend request crash (`js/app.js`):**
  - `renderFriendRequests()` now safely coerces numeric SQLite request IDs to strings before escaping HTML attributes, preventing `TypeError: req.id.replace is not a function` whenever pending requests exist.
- **Pass & Play & round state fixes (`js/app.js`):**
  - Non-host clients can now remove their own local Pass & Play seats before game start without server player updates resurrecting the seat.
  - `sendCustomTask()` now credits `currentTaskCreator` so tasks created by a Pass & Play seat display the right creator.
  - `startOnlineGame()`, `START_GAME`, and `endRoundToLobby()` now reset `eliminated` flags for all players (including local seats) so no one stays stuck eliminated in the next game.
- **Lobby leave, turn sync & wheel vote fixes (`js/app.js`, `server.js`):**
  - `handlePlayerLeaving()` now matches names case-insensitively, keeps `currentPlayerIndex` aligned, strips votes from departing players, and prevents turn/creator/wheel-vote soft-locks if an active player leaves mid-game.
  - `cleanupAndResetLobby()` now clears stored lobby chat history using the previous lobby code before clearing `activeLobbyCode`.
  - Eliminated duplicate `lobby:create` emissions on host setup and updated `server.js` to preserve active players/chat/state when a host reconnects (`restoring`).
  - Fixed the wheel vote counter DOM ID typo (`round-votes-total`) and case-sensitive name checks in `applyEliminationSideEffects()` and `performPlayerElimination()`.
- **Moderation alerts, translations & HTML escaping (`js/app.js`, `js/wop-socket-client.js`, `index.html`):**
  - Ban and account-deletion notices (`auth:banned`, `auth:deleted`, `trackUserIp` 403) now await `customAlert` before logging out or reloading so users can read the reason.
  - Cleaned up duplicate/missing translation keys (`de`/`en`), removed a dead inline handler, and added HTML/attribute escaping for dynamic player names and lobby codes.

### Misc
- Version **2.1.4** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.4`; SW **`wop-party-v81`**.

---

## [2.1.3] - 2026-12-11

### Features & Improvements
- **Mandatory ban reason for Admins/Masters & appeal integration (`server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - `POST /api/admin/user/ban` now enforces a meaningful ban reason (minimum 5 characters) without falling back to a silent default; IP-ban login responses also include `banReason`.
  - Added a dedicated multilingual ban dialog (`#admin-ban-modal`, DE / EN / NL) with quick reason presets, required-field validation, IP-ban toggle, and ban reason visibility in the Admin user list.
  - Banned players see their ban reason clearly highlighted inside `#ban-appeal-modal` and can insert it directly into their appeal statement via **"📋 Include reason in appeal"**.

### Misc
- Version **2.1.3** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.3`; SW **`wop-party-v80`**.

---

## [2.1.2] - 2026-12-11

### Features & UI
- **App version visible before login or account creation (`index.html`):**
  - Added the app version badge (`#auth-version`) directly to the footer row of the login/registration modal (`#auth-modal`) next to "Cookies" so it is visible even before creating an account or signing in.

### Misc
- Version **2.1.2** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.2`; SW **`wop-party-v79`**.

---

## [2.1.1] - 2026-12-11

### Bug Fixes
- **Fixed brief login modal flash on page reload (`index.html`, `js/app.js`):**
  - Updated `#wop-early-auth-hide` CSS rules to match both `html.wop-authed` and `body.wop-authed`, and synchronously applied `wop-authed` to `document.body` right after `<body>` opens—before `#auth-modal` is parsed or `js/app.js` finishes loading.
  - Startup session detection now checks for a saved `wop_user_email_v6` (even if `wop_user_name_v6` is empty), hides `#auth-modal` immediately, handles transient cloud-load errors without leaving a blank screen, and clears `wop-authed` when deleting an account.

### Misc
- Version **2.1.1** (`package.json`, `server.js`, `index.html`, `changelog.html`); `?v=2.1.1`; SW **`wop-party-v78`**.

---

## [2.1.0] - 2026-12-08

### Bug Fixes & Improvements
- **Fixed notifications when outside the app (`server.js`, `sw.js`, `js/wop-socket-client.js`, `js/app.js`, `index.html`):**
  - `isUserActiveInApp()` in `server.js` now checks `userInfo.isVisible === true` in addition to an active socket connection so Web Push notifications are sent when the app is minimized, in a background tab, or unfocused.
  - `js/wop-socket-client.js` and `js/app.js` accurately report foreground visibility and window focus (`visibilitychange`, `focus`, `blur`, `pagehide`, `beforeunload`) to the server and Service Worker.
  - `sw.js` no longer falsely suppresses push notifications when the app is closed or within a 15-second grace window after leaving, and deduplicates notifications via `recentShownTags`.
  - Incoming **direct messages**, **lobby invites**, **friend requests** (including server-side Web Push in `/api/social/friend-request`), and **feedback status updates** now trigger system notifications while outside the foreground, and open DM threads are no longer auto-marked as read in the background.
  - `registerPushSubscription()` automatically re-subscribes on VAPID key changes, and `NOTIFICATION_CLICK` routes directly to DMs, friend requests, or feedback.

### Misc
- Version **2.1.0** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.1.0`; SW **`wop-party-v77`**.

---

## [2.0.99] - 2026-12-08

### Features & Bug Fixes
- **Refined Admin Panel Feedback filters (`index.html`, `js/app.js`):**
  - Removed the **"All"** filter button (`#admin-fb-filter-all`) and `msgFbFilterAll` translations across all languages (DE / EN / NL); the feedback list now defaults directly to **"Bugs"**.
  - Bugs marked as **"✅ Resolved"** are automatically hidden from the **"Bugs"** view (`t === "bug" && st !== "resolved"`) and only appear under **"✅ Resolved"** once marked resolved.

### Misc
- Version **2.0.99** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.99`; SW **`wop-party-v76`**.

---

## [2.0.98] - 2026-12-08

### Features & Improvements
- **Category-specific questionnaire for reporting players in all languages (`index.html`, `css/style.css`, `js/app.js`, `server.js`):**
  - The report dialog (`#report-user-modal`) now shows a tailored, multilingual questionnaire (DE / EN / NL) for every selectable category (**Harassment / insults**, **Cheating / manipulation**, **Spam / ads**, **Inappropriate behavior**, **Other**) covering context such as location, type, frequency, or incident summary.
  - Answers are validated before submission and stored cleanly alongside optional free-text details (server `details` limit increased to 2000 chars) so admins immediately understand the exact reason behind each report.

### Misc
- Version **2.0.98** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.98`; SW **`wop-party-v75`**.

---

## [2.0.97] - 2026-12-08

### Bug Fixes
- **Report modal opens immediately above Friends & Online (`css/style.css`):**
  - Set `z-index: 10070 !important` on `#report-user-modal.modal-overlay` so clicking "🚩 Report" opens the modal visibly on top of `.app-page` views (such as Friends & Online) immediately rather than appearing only after leaving the page.

### Misc
- Version **2.0.97** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.97`; SW **`wop-party-v74`**.

---

## [2.0.96] - 2026-12-08

### Bug Fixes & Privacy
- **Hidden email address in the report player dialog (`js/app.js`):**
  - `openReportUserModal()` now displays only the player's name in `#ui-report-target` — the target email address is no longer visible when reporting a player.

### Misc
- Version **2.0.96** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.96`; SW **`wop-party-v73`**.

---

## [2.0.95] - 2026-12-08

### Bug Fixes & UI
- **Fixed vertical spacing between Settings and Statistics in the Profile view (`index.html`, `css/style.css`):**
  - Removed the `margin-top: 0` override on the statistics box (`#profile-stats-box`) and added explicit spacing (`margin-bottom: 12px` on `#profile-settings-entry`, `margin-top: 12px` on `#profile-stats-box`) so the Settings and Statistics cards no longer sit flush against each other.

### Misc
- Version **2.0.95** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.95`; SW **`wop-party-v72`**.

---

## [2.0.94] - 2026-12-08

### Bug Fixes
- **Spectators completely invisible when joining and leaving (`server.js`, `js/app.js`):**
  - Spectators no longer emit `LEAVE_LOBBY` on leave and pass `isSpectator: true` to `lobby:leave`.
  - `server.js` suppresses `lobby:player_joined`, `lobby:player_left`, `lobby:players_updated`, and lobby `social:presence` broadcasts for spectator-only joins/leaves, eliminating the `"left the lobby"` chat notice.
- **Fixed in-game lobby chat & added delivery status (`js/app.js`, `server.js`, `css/style.css`):**
  - Removed the broken duplicate `sender|text` deduplication check in `chatSeenIds` (now deduplicating strictly by unique `msgId`), so own, incoming, and repeated messages appear reliably.
  - Added live delivery indicator (`⏳` pending → `✓` confirmed by server `lobby:data` ack → `⚠️` offline/timeout) and visual distinction for own and system messages.
  - Extended `server.js` `lobby:data` sender validation to check `socketUsers` email, `hostEmail`, and room membership (`socket.rooms`).

### Improvements
- **Faster task/answer confirmation switching & general performance (`js/app.js`, `css/style.css`):**
  - `submitAnswer()`, `submitDareDone()`, `sendCustomTask()`, `sendData()`, and `handleNextTurnVote()` emit WebSocket updates and switch UI immediately, while `finishTaskAndReward()` / coalesced `saveUserDataToCloud()` run asynchronously off the critical path.
  - Added incremental chat merging (`mergeIncomingLobbyChatHistory()`) in `applyGameStateFromFirebase()` instead of re-writing `localStorage` per message and wiping `#chat-messages`; `updatePlayerList()` and `renderPlayerStatuses()` skip unchanged DOM renders; `scheduleSaveGameState()` debounce reduced to `40ms`.
  - O(1) DOM node appending in chat, lighter seasonal particles (`contain: strict`, capped count, no `drop-shadow` filter), removed `background-attachment: fixed` on fixed overlays, and skipped countdown ticks when `document.hidden` is true.

### Misc
- Version **2.0.94** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.94`; SW **`wop-party-v71`**.

---

## [2.0.93] - 2026-12-06

### Features & Seasonal Events
- **Christmas Eve (Heiligabend) Special exclusively on 24 Dec 2026 (`database.js`, `server.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - **24 Dec 2026 one-day event (Europe/Berlin):** Unlocks a one-time Christmas Eve gift, festive `.heiligabend-mode` banner button and modal, plus day-long gameplay bonuses (**2x XP** and **+5 bonus coins** per task in `addRewards()`, **+50 XP** instead of +25 XP on wheel spins in `runWheelAnimation()`). Automatically deactivates on `25 Dec 2026`.
- **Feedback "In Progress" Status & User Notifications (`database.js`, `server.js`, `js/wop-socket-client.js`, `index.html`, `css/style.css`, `js/app.js`):**
  - Admins and Masters can update feedback tickets between **Open (`open`)**, **🛠️ In Progress (`in_progress`)**, and **✅ Resolved (`resolved`)** and filter by status in the admin panel.
  - Setting feedback to `in_progress` immediately notifies the submitting user (live WebSocket toast, background Web Push, and offline pending queue delivered on next sign-in/connect).
  - Players can view their own submissions and live status inside the feedback modal under **"My Feedback & Status"** with an unread badge (`#hud-fb-badge`).

### Bug Fixes & Improvements
- **Fixed average play time (`Ø Play time`) tracking for all round participants (`server.js`, `database.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - Added atomic `/api/user/record-playtime` persistence (`keepalive: true`) and `wop_pending_playtime_v1` `pagehide` recovery so session play time is reliably tracked for **every** active participant (host and non-host clients) across manual leave, leak/kick, host closing lobby, returning to lobby, starting a new round, reload recovery, and tab closure.
- **Privacy Policy & Rules updated (`datenschutz.html`, `regelwerk.html`):**
  - Updated DE/EN/NL sections to cover the Christmas Eve special, feedback status workflow & notifications, average play-time tracking, and `wop_heiligabend_claimed` / `wop_pending_playtime_v1`.

### Misc
- Version **2.0.93** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.93`; SW **`wop-party-v70`**.

---

## [2.0.92] - 2026-12-06

### Features & Seasonal Events
- **New Year's Eve Countdown, Silvester Edition & Silvester Background (`index.html`, `css/style.css`, `js/app.js`):**
  - **Silvester Countdown (25 Dec 2026–1 Jan 2027):** Starting **25 Dec 2026** (Europe/Berlin), the countdown to `1 Jan 2027 00:00:00` replaces the Christmas countdown in `#xmas-season-bar` (with a New Year celebration state on `1 Jan 2027`).
  - **Silvester Edition & Background (29 Dec 2026–1 Jan 2027):** Activates the dedicated midnight/fireworks background (`theme-silvester-default`), animated sparkle/firework particles (`.wop-sparkle`), Silvester UI/lobby copy in DE/EN/NL, 12 Silvester wheel sectors, and 10 Silvester shop emotes (`🎆`–`🎈`).
  - **Automatic reset on 2 Jan 2027:** As soon as `2 Jan 2027` starts, both the early-boot script in `index.html` and the live day-transition check automatically revert the app to the standard pre-Christmas version.

### Bug Fixes & Improvements
- **Restored original SQLite database connection (`database.js`, `package.json`):**
  - `database.js` connects directly to the original **SQLite database (`wop.sqlite` / `DATABASE_PATH`)** in WAL mode across all 16 tables with automatic schema column migrations (using `sqlite3` primarily with a seamless `node:sqlite` fallback).
  - Improved username sign-in (`getUsersByEmailOrName()`): disambiguates duplicate usernames by matching password hash (or returns a targeted email-prompt conflict when ambiguous).
- **Privacy Policy & Rules updated (`datenschutz.html`, `regelwerk.html`):**
  - Updated across DE/EN/NL to reflect the SQLite database, email/username login, player reports, ban appeals, admin applications, and Christmas/Silvester seasonal editions & visual effect toggle.

### Misc
- Version **2.0.92** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.92`; SW **`wop-party-v69`**.

---

## [2.0.90] - 2026-12-06

### Bug Fixes
- **Login & registration flow fixed (`js/app.js`, `server.js`, `database.js`):**
  - **Session restore race condition fixed:** `loadUserDataFromCloud()` now awaits `logoutUser()` and returns a boolean so missing/expired profiles no longer trigger `showLoggedInState()` into a broken half-authenticated screen.
  - **Login with email or username:** Added `getUserByEmailOrName()` in `database.js` so users can sign in with either their email address or unique username (`loginUser()` resolves and persists the canonical email).
  - **Registration & verification resilience:** Unverified accounts are automatically verified on resumed registration or login when SMTP is unconfigured (`needsVerification: false`), and `domainCanReceiveEmail()` tolerates transient DNS resolver timeouts.
  - **UX & state cleanup:** Added `_loginInFlight` double-submit guard with button loading feedback, Enter-key submission in auth inputs, consistent `.trim()` across password change/reset, and full modal/state cleanup in `logoutUser()`.

### Misc
- Version **2.0.90** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.90`; SW **`wop-party-v67`**.

---

## [2.0.89] - 2026-12-06

### Bug Fixes
- **Fixed Nginx/PM2 502 Bad Gateway (`server.js`, `package.json`, `ecosystem.config.cjs`):**
  - `server.js` now respects `process.env.PORT` (e.g. `3002` behind Nginx on Ubuntu) and only falls back to `DEFAULT_APP_PORT` when `PORT` collides with `NGINX_PORT`.
  - Removed hardcoded `PORT=3000` from `package.json` `start`/`dev` scripts so `.env` and PM2 port settings apply properly.
  - Added `WOP_PORT: 3002` alongside `PORT: 3002` in `ecosystem.config.cjs`.

### Misc
- Version **2.0.89** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.89`; SW **`wop-party-v66`**.

---

## [2.0.88] - 2026-12-06

### Bug Fixes
- **Fixed `io server disconnect` WebSocket drops (`js/wop-socket-client.js`, `server.js`, `js/app.js`):**
  - `pagehide` offline beacon now sends the current `socketId` and skips `bfcache` freeze (`event.persisted`) so reloads and parallel tabs no longer kill active connections.
  - `/api/user/offline` only closes the reporting socket and keeps the user online while other active sockets remain.
  - `updateOnlineStatus(false)` cleanly signs off via `auth:logout` instead of re-emitting `auth:identify`; the periodic socket cleanup sweep preserves active lobbies.
- **Fixed WebSocket `transport error` & connection stability (`js/wop-socket-client.js`, `server.js`):**
  - Server configured with shorter keepalive (`pingInterval: 20000`, `pingTimeout: 45000`), `httpCompression: false`, and CORS credentials (`credentials: true`); `.js`/`.css` assets now use `Cache-Control: no-cache, must-revalidate`.
  - Client sends `withCredentials: true`, handles `upgradeError` and repeated `websocket` transport/connect errors by falling back smoothly to HTTP long-polling, and avoids noisy warnings on automatic reconnects.
- **Security (`/api/users/online`):** Sensitive user fields are stripped via `stripSensitiveUserFields()` before returning online users.

### Misc
- Version **2.0.88** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.88`; SW **`wop-party-v65`**.

---

## [2.0.87] - 2026-12-06

### Improvements
- **Unified language selector label (`index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`):** Renamed the Dutch language option across all language selectors and switches from `🇳🇱 Nederlands` to **`🇳🇱 Netherlands`**.

### Misc
- Version **2.0.87** (`package.json`, `server.js`, `index.html`, `regelwerk.html`, `impressum.html`, `datenschutz.html`, `changelog.html`); `?v=2.0.87`; SW **`wop-party-v63`**.

---

## [2.0.86] - 2026-12-05

### Bug Fixes
- **Admin application multi-vote (`database.js`, `js/app.js`):** Decision only when **all** Admins/Masters have voted (or after the 3-day deadline). Removed early resolve at weight ≥ 2 (single Master). On deadline: majority by weights, else reject.
- **Applicant email hidden:** API no longer returns applicant/voter emails to clients; UI shows name and progress (x/y voted) only.

### Misc
- Version **2.0.86**; `?v=2.0.86`; SW **`wop-party-v62`**.

---

## [2.0.85] - 2026-12-05

### Bug Fixes
- **Rules DE – roles table (`regelwerk.html`):** Admin and Master rights in the German language block were still in English (“invisible spectator mode”, “grant/remove XP”, etc.). Fully translated into German; English roles table completed in parallel (Admin and Master separated, including report/appeal).

### Misc
- Version **2.0.85**; `?v=2.0.85`; SW **`wop-party-v61`**.

---

## [2.0.84] - 2026-12-05

### Bug Fixes
- **Player status reachable:** Status panel moved **above** the live chat; settings modal higher z-index and scrollable (bladder/pipi, energy, etc. selectable again on mobile).
- **Duplicate lobby chat messages:** With WebSocket connected, host no longer re-processes lobby messages via the legacy Firebase/shim path; host `sendData` skips second `handleIncomingData` for chat already shown locally.

### Misc
- Version **2.0.84**; SW **`wop-party-v60`**.

---

## [2.0.83] - 2026-12-05

### Bug Fixes
- **Feedback submit fixed:** `submitFeedback()` still used Firebase; switched to `POST /api/feedback` (SQLite). Removed Firebase fallbacks in admin feedback list/delete.

### New Features
- **Admin application process:** Users can apply for Admin with a multi-question form. Existing Admins/Masters vote (Master vote weight 2). Poll runs **3 days** or until **all** staff have voted. On approval the applicant role is set to `admin`. New DB tables and API endpoints; Admin panel tab **Applications**.

### Misc
- Version **2.0.83**; SW **wop-party-v59**.

---

## [2.0.82] - 2026-12-05

### Bug Fixes
- **Email verification modal (`#email-verify-overlay`) now visible above Christmas/Auth modals:** `body.theme-christmas-default .modal-overlay` enforced `z-index: 10040 !important` with an opaque background, hiding `#email-verify-overlay` (`z-index: 10000`) behind `#auth-modal`. Raised `#email-verify-overlay` to `z-index: 10090 !important` (above `#wop-snow-layer` `10055`), added a Cancel button, auto-focus & Enter submission, and full DE/EN/NL translations. Also raised `#badge-detail-overlay` (`10080 !important`) and `#forgot-password-modal` / `#ban-appeal-modal` (`10070 !important`).
- **Fixed WebSocket `transport error` reconnect loop:**
  - Removed conflicting manual `socket.connect()` calls on `transport error`, `transport close`, and `ping timeout` (reserved manual reconnect for `io server disconnect` when not banned/deleted) and guarded `reportVisibility()` with `!socket.active`.
  - Added automatic session downgrade to stable HTTP long-polling after repeated `transport error` disconnects within 25s.
  - Added server-side `io.engine` `connection_error` diagnostic logging and `map $http_upgrade $connection_upgrade` (`proxy_set_header Connection $connection_upgrade;`) in `nginx-wop.conf`.

### Misc
- Version **2.0.82**; `?v=2.0.82`; SW **`wop-party-v58`**.

---

## [2.0.81] - 2026-12-05

### Bug Fixes
- **Fixed Admin Delete / Ban HTTP 500 (`broadcastPresence`):** Added missing `broadcastPresence(email, isOnline, presenceStatus)` helper in `server.js` so `DELETE /api/admin/user` and `POST /api/admin/user/ban` emit `social:presence` cleanly and return HTTP 200 instead of failing with `ReferenceError` after SQLite mutations.
- **Fixed registration `HTTP 409` loop & double-submit:**
  - Unverified non-banned accounts (`emailVerified = 0`) no longer cause permanent `HTTP 409` responses on `POST /api/auth/register`; instead registration resumes cleanly (`resumed: true`, HTTP 200), updating `name`, `passHash`, and issuing/sending a fresh verification code.
  - Added an in-flight lock (`_registerInFlight`) and button disable state (`#ui-btn-register`, `#ui-btn-login`) in `registerUser()` (`js/app.js`) and removed the redundant post-register `PUT /api/user/profile` call.
  - Added explicit SMTP timeouts (8s connect/greeting, 10s socket) in `nodemailer` and `sendRawTlsEmail` so slow SMTP never hangs registration requests.
- **Prevented resurrection of deleted accounts:** `PUT /api/user/profile` now returns `HTTP 404` when an account does not exist instead of auto-creating placeholder users (`auth_pass_placeholder`), and strips sensitive fields from the response.
- **Hardened Admin User List:** `renderAdminUserList()` now uses a monotonic request-sequence guard against race conditions, performs a single `innerHTML` write, and renders an `Unverified` badge when `emailVerified === false`.

### Misc
- Version **2.0.81**; `?v=2.0.81`; SW **`wop-party-v57`**.

---

## [2.0.80] - 2026-12-04

### Improvements
- **Appeal voting window 1 day:** Each ban appeal can be voted on for **24 hours** after submission; then it expires and the **ban stays**.
- **Login prompt for Admin/Master:** On login (and session restore), Admins/Masters who still need to vote see a **voting dialog** (DE/EN/NL).
- **Remaining time** shown in the appeals list and prompt.

### Misc
- Version **2.0.80**; `?v=2.0.80`; SW **`wop-party-v56`**.

---

## [2.0.79] - 2026-12-04

### New Features
- **Report players:** Logged-in users can report others from Friends/Online (reason + details). Admin panel → **Reports** tab.
- **Ban appeal:** Logging in with a banned account opens an appeal dialog for Admins/Masters.
- **Appeal votes:** Admins/Masters vote **Unban** / **Keep banned**. Master vote counts double; decision at weight 2 (unban auto-unbans).
- **Language-aware UI:** Report/appeal/vote texts follow the current game language (DE/EN/NL).

### Misc
- Version **2.0.79**; `?v=2.0.79`; SW **`wop-party-v55`**.

---

## [2.0.78] - 2026-12-04

### Improvements
- **Profile order:** Online status → **Settings** → Statistics → Badges (Settings **above** the statistics).
- **Rules & Privacy** updated to **v2.0.78** (avg play time, Master XP grants, settings window, stored play sessions).

### Misc
- Version **2.0.78**; `?v=2.0.78`; SW **`wop-party-v54`**.

---

## [2.0.77] - 2026-12-04

### Improvements
- **Online status at top of profile:** The **“🟢 Online status”** block is now **above the statistics** (directly under avatar/name).

### Misc
- Version **2.0.77**; `?v=2.0.77`; SW **`wop-party-v53`**.

---

## [2.0.76] - 2026-12-04

### New Features
- **Average play time in profile (`js/app.js`, `database.js`, `index.html`):**
  - New stat **“Avg play time”** in the profile statistics.
  - Each finished session (≥ 15 s) stores duration and a session counter (`totalPlaySeconds`, `playSessionCount`).
  - Shown as average (mm:ss or h:mm).

### Improvements
- **Settings as its own window:**
  - **“⚙️ Settings”** button placed directly under the statistics.
  - Opens a **dedicated modal** (no longer an inline expandable panel).
  - **Notifications on/off** moved into Settings (with snow toggle & password change).

### Misc
- Version **2.0.76**; `?v=2.0.76`; SW **`wop-party-v52`**.

---

## [2.0.75] - 2026-12-04

### New Features
- **Master: grant XP to players (`js/app.js`, `server.js`, `database.js`):**
  - In the Admin panel (user list), **Master accounts** can grant or remove XP for individual players.
  - Per user: input field + **“XP +”** button; confirmation before applying.
  - Server: `POST /api/admin/user/grant-xp` (Master only; max ±100,000 XP per action; XP never goes below 0).
  - New DB helper `grantUserXp()`.
  - Current XP is shown in the user list.
  - Admins and moderators **cannot** use this action.

### Misc
- Version **2.0.75**; `?v=2.0.75`; SW **`wop-party-v51`**.

---

## [2.0.74] - 2026-12-03

### Improvements
- **Christmas wheel keeps existing sectors (`js/app.js`):**
  - During the Christmas season (`isChristmasDefaultSeason`, through **28 Dec 2026**, Europe/Berlin) the wheel uses **normal sectors plus Christmas sectors** (`wheelSectors` + `xmasWheelSectors`).
  - Christmas sectors appear **only** in that window; afterwards only the standard sectors.
  - Truth/Dare tasks remain unchanged.
  - `getActiveWheelSectors()` returns the merged list or the base list only.

### Misc
- Version **2.0.74**; `?v=2.0.74`; SW **`wop-party-v50`**.

---

## [2.0.73] - 2026-12-03

### New Features
- **Christmas wheel until 28 Dec 2026 (`js/app.js`):**
  - During the Christmas season (`isChristmasDefaultSeason`, Europe/Berlin, through 28 Dec 2026) the wheel uses dedicated **Christmas sectors** (`xmasWheelSectors`).
  - **Truth/Dare tasks are unchanged** – only the wheel content is seasonal.
  - 18 new sectors (DE / EN / NL): mulled-wine sips, Ho-Ho-Ho round, reindeer hops, secret-Santa gift sips, cookie pantomime, snowball gestures, star/tree poses, silent elves, Advent squats, and more.
  - Selection via `getActiveWheelSectors()` in `spinWheel()` and `runWheelAnimation()`.
  - After 28 Dec 2026 the normal wheel sectors apply again automatically.

### Misc
- Version **2.0.73**; `?v=2.0.73`; SW **`wop-party-v49`**.

---

## [2.0.72] - 2026-12-02

### Improvements
- **Consistent UI language (`index.html`, `js/app.js`):**
  - Default HTML strings for the turn phase and wheel were partly English (“Current Turn”, “Submit Answer”, “Send to player”, “WHEEL MODE”, etc.) and flashed before i18n ran.
  - Defaults in `index.html` set to **German**; EN/NL still via existing translation keys.
  - Auth and chat placeholders unified to German defaults.
- **Copy lobby code (`index.html`, `js/app.js`):**
  - Lobby code shown larger and clearer (bigger type, letter-spacing).
  - New **“📋 Copy code”** button next to the code (DE/EN/NL: `copyCodeBtn` / `copyCodeDone` / `copyCodeFail`).
  - Copies to clipboard (`navigator.clipboard`, fallback `document.execCommand`) with brief success feedback on the button.
- **Double-click guard on Truth/Dare (`js/app.js`):**
  - `submitWopChoice()` locks selection for ~1.2 s (`_wopChoiceLockUntil`), disables the button and sets `pointer-events`/`opacity`.
  - When the choice UI is shown again, the button is reliably re-enabled.
- **Version in footer (`index.html`):**
  - Shows **`v2.0.72`** in the legal footer (`#ui-footer-version`) next to Rules, Legal notice, Privacy, Changelog and Cookies.

### Misc
- Version **2.0.72**; `?v=2.0.72`; SW **`wop-party-v48`**.

---

## [2.0.71] - 2026-12-02

### New Features
- **Level rank system (`js/app.js`, `css/style.css`, `index.html`, `database.js`):**
  - Every account gets a **rank** based on level (from XP): 🌱 Newbie (1–4) → 🎉 Partygoer (5–9) → 🔥 Regular (10–19) → ⭐ Pro (20–34) → 💎 Veteran (35–49) → 👑 Legend (50–74) → 🌟 Mythic (75–99) → 🏆 Immortal (100+).
  - Rank is shown **next to the name** and is visible to everyone (lobby player list, friends, online users, leaderboard, profile, status panel) – even when not in a round.
  - Coloured rank badges (`.wop-rank-badge`) with tooltip (rank + level).
  - Player sync (`normalizePlayerEntry` / `serializePlayersForSync`) includes `xp` and `level` so others can see ranks.
- **Best monthly result in profile:**
  - New fields `bestMonthlyCoins` and `bestMonthlyMonth` in SQLite (`users`).
  - On month change, current monthly coins are compared to the personal record and stored if better.
  - Profile shows “Best monthly result” (coins + month, e.g. `420 (2026-11)`).

### Misc
- Version **2.0.71**; `?v=2.0.71`; SW **`wop-party-v47`**.
- Rules updated with a short section on ranks.

---

## [2.0.70] - 2026-12-01

### New Features
- **“Forgot password?” Flow on Login Screen (`index.html`, `css/style.css`, `js/app.js`, `server.js`, `database.js`):**
  - Added a **“Forgot password?”** action below Login/Register opening a two-step modal (`#forgot-password-modal`) in **German, English, and Dutch**.
  - **Step 1 (Request Code):** `POST /api/auth/forgot-password` sends a random 6-digit one-time code (valid 15 min) via SMTP for existing, non-banned accounts with rate limiting (60s/email, 5 requests/15 min per IP) and anti-enumeration `200` responses for unknown emails.
  - **Step 2 (Reset Password):** `POST /api/auth/reset-password` verifies the SHA-256 hashed code with `crypto.timingSafeEqual` (max 5 failed attempts before automatic invalidation), updates `passHash` in SQLite (`completePasswordReset`), and sets `emailVerified = 1`.
  - Centralized stripping of sensitive fields (`passHash`, `pass`, `verificationCode`, `resetCode`, `resetExpires`, `resetAttempts`) across auth/profile responses and updated `datenschutz.html` (DE/EN/NL) for password reset emails.

### Misc
- Version **2.0.70**; `?v=2.0.70`; SW **`wop-party-v46`**.

---

## [2.0.69] - 2026-12-01

### Bugfixes
- **Login/Register fixed:** server-side `POST /api/auth/login`.
- **`loginUser` / `registerUser`** on `window`.
- **SMTP fail:** account kept; resend code works.
- **Profile API** no longer returns password hashes.
- **WebSocket:** polling then websocket.

### Misc
- Version **2.0.69**; `?v=2.0.69`; SW **`wop-party-v45`**.

---

## [2.0.68] - 2026-12-01

### Bugfixes
- **Settings:** Hint text no longer mentions music (there is no music feature); snow-only wording kept.

### Misc
- Version **2.0.68**; `?v=2.0.68`; SW **`wop-party-v44`**.

---

## [2.0.67] - 2026-12-01

### New features
- **Community average visible:** The “⭐ Rate” button and the rating dialog show the **average of all star ratings** (e.g. `4.20 ★ (12)`).
- **One rating per account:** Star ratings are bound to the **email / account**, no longer to per-device `localStorage`. Server rejects duplicates (`409 ALREADY_RATED`).

### API
- `GET /api/ratings/summary` → `{ average, count }`
- `GET /api/ratings/me?email=` → `{ rated }`

### Misc
- Version **2.0.67**; `?v=2.0.67`; SW **`wop-party-v43`**.

---

## [2.0.66] - 2026-12-01

### Bugfixes
- **Admin → Ratings: Delete button** for Admin/Master (star ratings can be deleted like feedback). Both lists refresh after delete.
- **Feedback list:** loads primarily via REST `/api/admin/feedback` (SQLite); Firebase shim is fallback only.
- **WebSocket timeouts (Android/5G):** client timeout 45s, longer reconnect backoff; server `pingInterval` 30s / `pingTimeout` 60s; Nginx socket location with buffering off and 60s connect timeout. Fewer `timeout` / `websocket error` reports.

### Rules
- Rulebook version set to **v2.0.66** (was stuck at v2.0.41).
- Note: password can be changed in settings (DE/EN/NL).

### Misc
- Version **2.0.66**; `?v=2.0.66`; SW **`wop-party-v42`**.

---

## [2.0.65] - 2026-11-30

### New Features
- **Change Password in Profile Settings (`index.html`, `css/style.css`, `js/app.js`, `server.js`, `database.js`):**
  - Added a **“🔑 Change password”** form inside `#profile-settings-panel` (current password, new password, confirmation, show-passwords toggle, full DE/EN/NL translations).
  - Uses client-side SHA-256 hashing and a new `POST /api/auth/change-password` endpoint validating the current hash before updating `passHash` in SQLite.
- **Trilingual GDPR Cookie Consent Banner (`js/cookie-consent.js`, `index.html`, `js/app.js`):**
  - Native `<dialog>` consent banner in **German, English, and Dutch** with built-in language switcher and direct `Cookies` settings links in the footer and privacy policy.
  - Equally prominent **“Necessary cookies only”** and **“Accept all”** choices; selecting necessary-only disables optional comfort persistence and external Discord Lanyard API (`api.lanyard.rest`) requests.
- **Expanded GDPR Privacy Policy & Updated Content Contact (`datenschutz.html`, `impressum.html`):**
  - Updated “Responsible for Content (§ 18 (2) MStV)” in all 3 languages to **Lina Ulrich** (`lu2239934@gmail.com`).
  - Expanded `datenschutz.html` (DE/EN/NL) with a full cookie, `localStorage`, `sessionStorage`, and PWA cache classification table, legal bases (`Art. 6 GDPR`, `Section 25 TDDDG`), dedicated Nginx / Reverse-Proxy server log files section (`Art. 6 (1) lit. f GDPR`, 14-day log rotation), Web Push, email verification, bug diagnostics, 14-day IP history rules, and supervisory authority rights (`Art. 77 GDPR`).

### Bug Fixes
- **Admin Panel no longer exposes IPs (`server.js`, `js/app.js`, `database.js`):**
  - Stripped `lastIp`, `ipHistory`, and raw IP fields from `/api/admin/users`, `/api/admin/user/ban`, and `/api/admin/ip/:ip` responses and removed the IP history block from the Admin UI, keeping only the “Same IP as …” duplicate-account indicator.
  - `deleteUser()` now also purges `user_ip_history`.

### Misc
- Version **2.0.65**; `?v=2.0.65`; SW **`wop-party-v41`**.

---

## [2.0.64] - 2026-11-30

### Bugfixes
- Status modal scroll lock; per-player status on shared device; reload resumes game without lobby-create screen; chat dedupe.

### Misc
- Version **2.0.64**; SW **`wop-party-v40`**.

---


## [2.0.63] - 2026-11-30

### Features
- Admin last restart time; 14-day IP history; dedicated Ratings tab; centered countdown with tree next to label.

### Misc
- Version **2.0.63**; SW **`wop-party-v39`**.

---


## [2.0.62] - 2026-11-30

### Bugfixes
- Settings panel, snowflakes, and countdown restored (missing UI handlers).

### Misc
- Version **2.0.62**; SW **`wop-party-v38`**.

---


## [2.0.61] - 2026-11-30

### Improvements
- Countdown shows **days, hours, minutes, seconds**; note that it uses **German time (Europe/Berlin)** in all languages.

### Misc
- Version **2.0.61**; SW **`wop-party-v37`**.

---


## [2.0.60] - 2026-11-30

### Removed
- **Christmas music fully removed** (playlist, auto-start, toggles, Spotify link).

### Misc
- Version **2.0.60**; SW **`wop-party-v36`**.

---


## [2.0.59] - 2026-11-30

### Improvements
- **23 public-domain Christmas carols** only (safe to use); modern copyrighted hits removed.

### Misc
- Version **2.0.59**; SW **`wop-party-v35`**.

---


## [2.0.58] - 2026-11-30

### Improvements
- Larger free Christmas playlist; Spotify commercial tracks cannot be embedded – open-in-Spotify link added; auto-start when music is on.

### Misc
- Version **2.0.58**; SW **`wop-party-v34`**.

---


## [2.0.57] - 2026-11-30

### Improvements
- **Profile settings:** collapsible “Settings” button; options only visible after opening.

### Misc
- Version **2.0.57**; SW **`wop-party-v33`**.

---


## [2.0.56] - 2026-11-30

### Bugfixes / Improvements
- **Christmas music:** real HTML5 playlist (public-domain tracks from Internet Archive), next-track button, now-playing label. No Spotify embed.

### Misc
- Version **2.0.56**; SW **`wop-party-v32`**.

---


## [2.0.55] - 2026-11-30

### Bugfixes
- **Christmas music:** proper AudioContext resume on tap; louder stable loop when “Music on”.

### Misc
- Version **2.0.55**; SW **`wop-party-v31`**.

---


## [2.0.54] - 2026-11-30

### Features
- **Rate the game:** 1–5 stars + optional comment (HUD); stored as feedback type `rating`; once per device/browser.
- **Christmas profile emojis in shop** (🎄🎅🤶🦌⛄🎁🍪🔔❄️🌟) buyable only **30 Nov–28 Dec 2026**; already owned stay usable.
- **Christmas music** on/off (Web Audio melody).
- **Profile settings:** snow on/off and music on/off (snow control no longer next to the countdown).

### Misc
- Version **2.0.54**; `?v=2.0.54`; SW **`wop-party-v30`**.

---

## [2.0.52] - 2026-11-30

### Features
- Countdown to Christmas Eve; festive texts until 24 Dec; snow toggle with denser flakes (theme until 28 Dec).

### Misc
- Version **2.0.52**; SW **`wop-party-v28`**.

---


## [2.0.52] - 2026-11-30

### New (Christmas)
- Countdown to Christmas Eve, seasonal UI texts, snow on/off toggle.

### Misc
- Version **2.0.52**; `?v=2.0.52`; SW **`wop-party-v28`**.

---


## [2.0.51] - 2026-11-29

### Improvements
- **Christmas background everywhere until 28 Dec 2026** when no shop theme is equipped (friends, chat, shop, profile, modals + snow).

### Misc
- Version **2.0.51**; `?v=2.0.51`; SW **`wop-party-v27`**.

---


## [2.0.50] - 2026-11-29

### Bugfixes
- **Friends page full-screen again:** Christmas snow CSS no longer breaks `.app-page` fixed layout.

### Misc
- Version **2.0.50**; `?v=2.0.50`; SW **`wop-party-v26`**.

---


## [2.0.49] - 2026-11-29

### Improvements
- **Animated snowflakes** on the Christmas default background only; respects reduced-motion.

### Misc
- Version **2.0.49**; `?v=2.0.49`; SW **`wop-party-v25`**.

---


## [2.0.48] - 2026-11-29

### Improvements
- **Tap equipped theme to unequip:** switches back to the default background.

### Misc
- Version **2.0.48**; `?v=2.0.48`; SW **`wop-party-v24`**.

---


## [2.0.47] - 2026-11-29

### New Features
- **Unequip themes / default background:** Shop button to return to free default; owned themes stay unlocked; equip/unequip labels.

### Misc
- Version **2.0.47**; `?v=2.0.47`; SW **`wop-party-v23`**.

---


## [2.0.46] - 2026-11-29

### Improvements
- **Christmas default background until 28 Dec 2026:** free default theme only; shop themes unchanged; auto-revert after that date.

### Misc
- Version **2.0.46**; `?v=2.0.46`; SW **`wop-party-v22`**.

---


## [2.0.46] - 2026-11-29

### New Features
- **Seasonal Christmas default background** (29 Nov 2026 – 2 Jan 2027): free default only; shop themes unchanged; auto-reverts after.

### Misc
- Version **2.0.46**; `?v=2.0.46`; SW **`wop-party-v22`**.

---


## [2.0.45] - 2026-11-29

### Improvements
- **German time in errors & feedback:** Europe/Berlin timestamps instead of UTC in logs and admin feedback display.

### Misc
- Version **2.0.45**; `?v=2.0.45`; SW **`wop-party-v21`**.

---


## [2.0.44] - 2026-11-29

### Bugfixes
- **Feedback spam “Lobby not found” / WebSocket timeout:** clear dead lobby sessions, stop reconnect loops, don’t log expected 404/409 as server errors, harden socket reconnect.

### Misc
- Version **2.0.44**; `?v=2.0.44`; SW **`wop-party-v20`**.

---


## [2.0.43] - 2026-11-29

### Bugfixes
- **Game stuck after start on “Waiting for players / task…” (`js/app.js`):**
  - Cause: `pendingChoice` / task creator fields were not cleared on `START_GAME`, so a previous round left everyone waiting.
  - Reset turn fields on start; host no longer double-starts UI; creator UI applied locally on host; host relays `SHOW_TASK` from clients; case-insensitive name match.

### Misc
- Version **2.0.43**; cache-busting `?v=2.0.43`; Service Worker **`wop-party-v19`**.

---


## [2.0.42] - 2026-11-29

### New Features
- **Advent Sunday gift (`server.js`, `database.js`, `js/app.js`, `index.html`, `css/style.css`):**
  - On the **four Advent Sundays 2026** (29 Nov, 6 Dec, 13 Dec, 20 Dec, Europe/Berlin) a Christmas-themed popup with an Advent saying appears on the first login/app start of that day.
  - Confirm with the button → **+20 XP** (once per Advent Sunday server-side, `adventClaimDate`).
  - Christmas styling; texts DE/EN/NL. Only active on Advent Sundays.

### Misc
- Version **2.0.42**; cache-busting `?v=2.0.42`; Service Worker **`wop-party-v18`**.

---


## [2.0.41] - 2026-11-28

### Bugfixes
- **IP tracking not working (admin showed “no IP”) (`server.js`, `js/app.js`):**
  - Cause: IP was only set on login POST; session restore via socket `auth:identify` did not update `lastIp`. Also missing `trust proxy` for correct client IP behind Nginx.
  - Fix: `app.set('trust proxy', true)`; store IP on every `auth:identify` from socket handshake / `X-Forwarded-For`; new `POST /api/user/track-ip` called on app start/reload and after identify.
  - Admin UI no longer shows raw IP – shows “IP recorded” and matches like **“Same IP as Michelle”** (names only).

### Misc
- Version **2.0.41**; cache-busting `?v=2.0.41`; Service Worker **`wop-party-v17`**.

---


## [2.0.40] - 2026-11-28

### New Features
- **Admin/Master: Warn & Ban (`server.js`, `database.js`, `js/app.js`):**
  - Admin panel per user: **Warn**, **Ban**, **Unban**.
  - Warnings stored with reason, admin and timestamp (`warnCount` / `warnNotes`).
  - Ban blocks login and disconnects active sockets (`auth:banned`).
  - Banning also blocks the **last IP** by default (`ip_bans`) – new sign-ups from that IP are rejected.
  - **IP tracking:** `lastIp` saved on login/register (via `X-Forwarded-For` / proxy).
  - Admin list shows IP, ban status, warning count and **accounts sharing the same IP**.
  - Protection: master accounts (and for regular admins other admins) cannot be warned/banned.

### Misc
- Version **2.0.40**; cache-busting `?v=2.0.40`; Service Worker **`wop-party-v16`**.

---


## [2.0.39] - 2026-11-28

### Bugfixes
- **WebSocket timeout on mobile (WOP-ERR-SOCKET / `timeout`) fixed (`server.js`, `js/wop-socket-client.js`):**
  - Server: raised `pingInterval` from 8s to **25s**, `pingTimeout` from 5s to **20s**; set `connectTimeout: 20000`. Overly aggressive heartbeats caused frequent disconnects and `connect_error: timeout` on Android (background tab / brief network blips).
  - Client: `transports: ["websocket", "polling"]`, longer reconnect window (30 attempts, max delay 8s), `timeout: 25000`, `secure` under HTTPS.
  - `connect_error` logging now uses `wss://` under HTTPS (was incorrectly `ws://` in diagnostics).
  - Disconnect handler also reconnects on `ping timeout` and `transport error`.

### Misc
- Version **2.0.39** (includes NL fixes from 2.0.38).

---


## [2.0.38] - 2026-11-28

### Bugfixes / Improvements
- **Dutch translations completed and fallbacks fixed (`js/app.js`):**
  - Many UI strings in `translations.nl` that were still English (lobby, turn, wheel, chat, shop, mini-game, leaderboard, status, feedback, etc.) set to proper Dutch.
  - Missing key `footerDiscordHint` added for NL (and EN).
  - Numerous `currentLang === "de" ? … : …` fallbacks in `changeLanguage` and elsewhere extended with NL branches (profile, stats, Discord status, buttons, leaderboard, friends, chat, status UI).
  - `discordStatusLabel` now supports NL (Afwezig / Niet storen / Status onbekend).
  - `msg()` comment updated for DE/EN/NL; NL continues to use full `translations.nl` entries.

### Misc
- Version **2.0.38**; cache-busting `?v=2.0.38`; Service Worker cache **`wop-party-v14`**.

---


## [2.0.37] - 2026-11-26

### New Features / Improvements
- **Dutch language (NL) added (`js/app.js`, `index.html`):**
  - Full UI translations for Dutch (`translations.nl`) including wheel sectors, auth, lobby, shop, status, feedback and admin texts.
  - Language selectors extended with “🇳🇱 Nederlands” (auth select and app select).
  - `changeLanguage` / localStorage now accept `nl`; legal footer labels for NL added.
  - Title and fallbacks adjusted so starting a lobby and normal play continue to work stably.

### Misc
- Version **2.0.37**; cache-busting `?v=2.0.37`; Service Worker cache **`wop-party-v13`**.

---

## [2.0.36] - 2026-11-06

### New Features / Improvements
- **Streamlined Diagnostics Notice in Feedback Modal (`index.html`, `js/app.js`):**
  - In the user-facing feedback submission modal, technical log dumps and counter badges have been replaced with a clean, unobtrusive note informing users that error and system reports are automatically attached in the background.
  - The actual diagnostics (console errors, server errors, stack traces, and runtime exceptions) are exclusively presented to administrators inside the Admin Panel feedback inspection view.

### Misc
- Version bumped to **2.0.36**; cache-busting updated to `?v=2.0.36`; service worker cache bumped to **`wop-party-v12`**.

---

## [2.0.35] - 2026-11-06

### Bug Fixes
- **Wheel confirmation button no longer reverts to unconfirmed (`js/app.js`):**
  - Root cause: `voteNextRound()` did not immediately register its own confirmation locally via `handleIncomingData` on non-host clients, but only sent it across the socket. Since room broadcasts exclude the sender, the user's name was missing from their local `nextRoundVotedPlayers` array. When another user confirmed, `handleNextRoundVote` re-evaluated pending votes and incorrectly re-enabled the button (`disabled = false`).
  - Local vote confirmation is now processed immediately (`handleIncomingData`), matching `voteNextTurn()`.
  - The confirmation button explicitly updates to `✅ Confirmed (Waiting for players…)` / `✅ Bestätigt (Warte auf Mitspieler…)`.
  - `applyGameStateFromFirebase` now merges local confirmed votes with incoming server state to prevent race conditions during state syncs. `runWheelAnimation` and `updateLanguage` now preserve button and counter states accurately.

### New Features / Improvements
- **Enhanced Force-Skip Joker before task selection & in Creator screen (`js/app.js`, `index.html`):**
  - The Force-Skip Joker can now be applied **before** the active player selects Truth or Dare or while the creator is drafting the task.
  - Prevents creators from having to formulate and submit a task that gets skipped immediately afterwards in vain.
  - Added dedicated Force-Skip button in the task creator screen (`#creator-joker-force-box`) and in the waiting panel for other non-controlling players.
  - Dedicated system announcement and feedback screen message: `Skipped with Force-Skip before task selection`.
- **Comprehensive Telemetry & Error Diagnostics for Feedback/Bugs (`js/app.js`, `server.js`, `index.html`, `js/wop-socket-client.js`):**
  - Automatic collection of console errors (`console.error`), HTTP/network errors (Fetch/REST/WebSocket), and server errors in a 30-item circular buffer.
  - Backend server error buffer in `server.js` (up to 50 server errors) correlates 4xx/5xx errors by user email and time window in `POST /api/feedback`.
  - Enhanced heuristic in `analyzeBugReport`: Classifies area and error code (`WOP-ERR-*`) using description keywords, console errors, server errors, and runtime exceptions.
  - Live diagnostics preview card in feedback modal (`#feedback-diagnostics-box`) with collapsible details before sending.
  - Detailed rendering of all captured console and server errors with timestamps, HTTP status codes, endpoints, error messages, and stack traces in the Admin Panel feedback inspection view (`renderAdminFeedbackList`).

### Misc
- Version bumped to **2.0.35**; cache-busting updated to `?v=2.0.35`; service worker cache bumped to **`wop-party-v11`**.

---

## [2.0.34] - 2026-11-06

### Bug Fixes
- **Kicked players returned to the start screen (`js/app.js`):**
  - `closeRoundStatsModal` only handled `"leave"` and `"leak"` – **`"kick"`** was missing, so kicked players often stayed in the in-round UI after the stats dialog.
  - Admin/Master kicks now set `_roundStatsPendingAction = "kick"` and after “OK” on round stats call `kickEliminatedPlayerToSetup()` (setup/start screen like leak).
- **Admin/Master see all lobby players including Pass & Play (`js/app.js`):**
  - Kick/leak picker lists active players **including local seats** (with device/owner hint).
  - Name lookup strips optional `[…]` suffixes and matches display names.
  - When applying lobby state, Admin/Master (including spectators) keep known `isLocal` seats so Pass & Play names do not disappear.

### Misc
- Version **2.0.34**; cache-busting `?v=2.0.34`; Service Worker **`wop-party-v10`**.

---

## [2.0.33] - 2026-11-06

### New Features / Improvements
- **Kick copy clearly separated from leak (`js/app.js`):**
  - System chat on Admin/Master kick: removed by Admin/Master/moderation for a rule violation (not a leak).
  - Round stats and alert for the affected player: removal for a rule violation, **not** a leak elimination; daily streak stays.
  - Leak wording unchanged for the real leak flow.
- **Admin/Master spectators joining an in-progress round (`js/app.js`, `server.js`):**
  - Spectator join uses socket `lobby:join` with callback plus `/api/lobby/:code` with a consistent `hostEmail`.
  - No blanket “Lobby code not found” when the lobby is active on the server or via socket – including mid-round.
  - Host-email fallbacks (API, socket, Firestore) and a spectator-only placeholder so state can load.

### Misc
- Version bumped to **2.0.33**; cache-busting `?v=2.0.33`; Service Worker cache **`wop-party-v9`**.

---

## [2.0.32] - 2026-11-06

### Bug Fixes
- **Achievements counter still showed 19/20 instead of 26 (`js/app.js`, `index.html`, `sw.js`):**
  - Root cause: the catalog already listed 26 achievements (including Platinum), but clients still loaded a cached `app.js` via `?v=2.0.30` / Service Worker cache `wop-party-v7`.
  - Raised cache-busting query strings in `index.html` to **`?v=2.0.32`** (`app.js`, `wop-socket-client.js`, `style.css`, `sileo-bundle.js/css`).
  - Bumped Service Worker cache name from `wop-party-v7` to **`wop-party-v8`**; old caches are dropped on activate.
  - `toggleBadgeShowcase()` now always calls `renderBadgeShowcase()` (including when collapsing) so the header counter (e.g. `19 / 26`) stays in sync with the catalog instead of a stale value.

### Misc
- Version bumped to **2.0.32**.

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

### Misc
- Version bumped to **2.0.31**.

---

## [2.0.30] - 2026-11-06

### Bug Fixes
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
  - Service Worker cache upgraded to `wop-party-v7`.

### Misc
- Version bumped to **2.0.30** with updated cache-busting query strings across assets.

---

## [2.0.29] - 2026-11-06

### New Features
- **Persistent Page State & Automatic View Restoration on Page Reload (`js/app.js`, `index.html`):**
  - If a subpage (e.g. Friends, Shop, Profile, Message Inbox, 1:1 Direct Message chat, Leaderboard, Feedback, or Admin Panel) was open when reloading the browser, that exact screen—including active sub-tabs and current conversation partner—is now seamlessly restored instead of resetting to the home screen.
  - Introduced a dedicated Page State Router (`wop_active_page_v2` across `sessionStorage` and `localStorage`) tracking active screens (`home`, `friends`, `shop`, `profile`, `messages`, `chat`, `leaderboard`, `feedback`, `admin`), active sub-tabs (`tab: "online"`, `tab: "jokers"`, etc.), and recipient emails (`targetEmail`).
  - Closing a modal or tapping the back button (`←`) cleanly clears or steps back the active state to the parent view or home screen.
  - Seamless coexistence with active game rooms: if the player is in an active game or lobby, background reconnection operates smoothly while keeping the foreground page view intact.

### Misc
- Version bumped to **2.0.29** with updated cache-busting query strings.

---

## [2.0.28] - 2026-11-06

### New Features
- **Autonomous Wheel Spinning & Re-spin Lock (`js/app.js`):**
  - Upon transitioning to the `wheel` phase, the host automatically triggers the wheel spin after a short delay (500 ms) for all participants.
  - The spin button (`#spin-btn`) remains permanently disabled and displays an autonomous status (`"🎡 Glücksrad dreht sich automatisch..."`), preventing any player from manually triggering additional spins.

### Bug Fixes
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

### Misc
- Version bumped to **2.0.28** with updated cache-busting query strings.

---

## [2.0.27] - 2026-11-05

### Bug Fixes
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

### Misc
- Version bumped to **2.0.27** with updated cache-busting query strings.

---

## [2.0.26] - 2026-11-05

### New Features
- **Strictly Alternating Task Assignment in 3-Player Lobbies (`js/app.js`):**
  - In lobbies with 3 active players, the two remaining players strictly alternate when creating truth questions or dares for the active player: if Player A created the task for the target player in round N, Player B is strictly required to create the task in round N+1.
  - Eliminates random streak bias where players could be repeatedly skipped or selected multiple times in a row; every player gets to answer and ask exactly one task per complete rotation.
  - State tracking via `lastCreatorForTarget`: the alternating status is persistently tracked in the lobby game state payload and synchronized across all clients via `applyGameStateFromFirebase`.

### Misc
- Version bumped to **2.0.26** with updated cache-busting query strings.

---

## [2.0.25] - 2026-11-05

### Bug Fixes
- **Resolved ReferenceError `dbRun is not defined` in Lobby Operations (`server.js`, `database.js`):**
  - Resolved missing imports: `dbRun`, `dbGet`, and `dbAll` are now properly imported from `./database.js` in `server.js`, resolving runtime `ReferenceError: dbRun is not defined` exceptions when handling `lobby:create` (host initialization), `lobby:join` (participant join), and `lobby:leave` (room close/leave).
  - Clean modular database encapsulation: implemented helper functions `setUserCurrentLobby(email, lobbyCode)` and `clearLobbyForUsers(lobbyCode)` in `database.js` and integrated them into Socket.io lobby handlers in `server.js`.
  - Automated socket and SQLite integration tests verify the complete lobby lifecycle without errors.

### Misc
- Version bumped to **2.0.25** with updated cache-busting query strings.

---

## [2.0.24] - 2026-11-05

### Bug Fixes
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

### Misc
- Version bumped to **2.0.24** with updated cache-busting query strings.

---

## [2.0.23] - 2026-11-05

### Bug Fixes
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

### Misc
- Version and cache-busting query parameters bumped to **2.0.23**.

---

## [2.0.22] - 2026-11-05

### Bug Fixes
- **Restored Account Deletion for Admins and Masters (`server.js`, `js/app.js`, `js/wop-socket-client.js`, `database.js`):**
  - Completely reworked authorization in `DELETE /api/admin/user`: previously, an overly strict check (`!isMasterEmail(requester)`) blocked all administrators without exception, as well as masters not in the static `MASTER_EMAILS` list.
  - Implemented role hierarchy: Masters can delete all accounts (except unalterable fixed master accounts); Administrators can delete regular users and moderators (but not other Admins or Masters).
  - Unlocked self-account deletion (`deleteOwnAccount`): Authenticated users can now reliably delete their own accounts via the API.
  - Full cascading cleanup in `database.js`: Deleting a user now also cleans up `push_subscriptions` and hosted `lobbies`.
  - Immediate session termination: Active WebSocket connections of the deleted user are instantly disconnected via the `auth:deleted` event and network presence is updated.
  - Client error handling: `DocumentReference.prototype.delete` and `deleteUser` now inspect HTTP status codes and provide transparent frontend error messages.

### Misc
- Version and cache-busting query parameters bumped to **2.0.22**.

---

## [2.0.21] - 2026-11-05

### Bug Fixes
- **Resilient Email Dispatch with Direct-TLS SMTPS Fallback (`server.js`):**
  - Implemented a native Node.js `tls`-based SMTPS client on port 465 that operates completely without external npm dependencies.
  - Automatic fallback to Direct-TLS if `nodemailer` is not installed in `node_modules` on the server.
  - Bash variable expansion auto-correction: Prevents authentication failures if `$6` in password was expanded to an empty variable during `.env` creation (`F44l6ee` → `F44l$66ee`).
  - `.env` paths are now resolved absolutely relative to `__dirname` to avoid PM2 working directory issues.
  - Lina's administration guide updated to include `npm install`.

### Misc
- Version and cache-busting query parameters bumped to **2.0.21**.

---

## [2.0.20] - 2026-11-05

### Bug Fixes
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

### Misc
- Version and cache-busting query parameters raised to **2.0.20**.

---

## [2.0.19] - 2026-11-05

### Bug Fixes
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

### Misc
- Version and cache-busting query parameters raised to **2.0.19**.

---

## [2.0.18] - 2026-11-05

### Fixes
- **Achievements:** Restored classic, reachable names (First Steps, 10/25/50 Dares, Truths, Streaks, Tasks, Party Level, Coins, Party-Animal). Ribbon UI and tiers kept. Targets are attainable.

### Misc
- Version and cache-busting query parameters raised to **2.0.18**.

---

## [2.0.17] - 2026-11-05

### Fixes / UX
- **Email code only by mail:** Confirmation code is **not** shown in the app. Only “code sent to your email”. Resend only by mail (SMTP required).
- **Online status in profile:** Pill shows current status (Online / Away / Do not disturb / Offline); selection stays active and is stored locally.
- **Achievements (ribbon UI):** Trophy grid collapsed by default, open via button, click shows progress to unlock (Bronze / Silver / Gold / Platinum).

### Misc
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

### Misc
- Version and cache-busting query parameters raised to **2.0.16**.

---

## [2.0.15] - 2026-11-05

### UX
- **Online status UI fully DE/EN (`js/app.js`):**
  - Title, description, button labels (Online / Away / Do not disturb / Offline) and hint texts follow the selected language.
  - Switching German ↔ English updates all presence strings (no mixed DE/EN text anymore).

### Misc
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

### Misc
- Version and cache-busting query parameters raised to **2.0.14**.

---

## [2.0.13] - 2026-11-05

### Bug Fixes
- **Chat messages persist after reload (`js/app.js`, `js/wop-socket-client.js`, `database.js`):**
  - `sendDirectMessage` always persists via `POST /api/dm/send` into SQLite and checks `res.ok` (no silent “success” only in local cache).
  - After reloading the app/site, `loadDmThread` reliably loads history from `/api/dm/history` (up to 100 messages).
  - `getDirectMessages` correctly fetches the newest messages (`ORDER BY datetime(createdAt) DESC` then ascending for chat order).
  - WebSocket handler `dm:incoming` updates open thread, badge and inbox; duplicates are blocked via `dmSeenIds`.
  - `CollectionReference.add` for `directMessages` throws on API failure instead of returning a fake id.

### Misc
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

### Misc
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

### Misc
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

### Bug Fixes
- **Server-side role assignment hardening (`server.js`):**
  - `PUT /api/admin/user/role` now strictly checks: fixed master emails are locked; only a master requester may set `master`; admins are limited to `user` / `moderator` / `admin`.
  - Prevents assigning a master role via the API fallback from non-master accounts.

---

## [2.0.8] - 2026-11-05 (Branch: `feat/ws-server`)

### New Features
- **Direct reply button in the toast pill (`src/sileo-entry.js`, `js/sileo-bundle.js`):**
  - A compact purple “Reply” button (`.sileo-reply-btn`) is rendered in the pill header so the recipient can open the chat with one tap without expanding the toast.

### Bug Fixes
- **Vertical text & icon shift on Android / mobile fixed (`src/sileo-entry.js`, `js/sileo-bundle.js`):**
  - Global `box-sizing: border-box !important` and margin reset on all elements inside `[data-sileo-viewport]`.
  - Native `padding: 0.5rem` on `[data-sileo-header]` with `content-box` previously pushed content down; fixed centering (`display: flex; align-items: center; height: var(--sileo-height); padding: 0 14px`).
  - SVG background shape (`rect` and `path`) forced to `fill: #000000 !important`.
- **Full suppression of iOS system notifications while the app is active (`server.js`, `js/wop-socket-client.js`, `js/app.js`):**
  - WebKit on iOS runs push events in isolated processes where `clients.matchAll()` often returns an empty array and forces an Apple banner.
  - Suppression is handled server-side: `js/wop-socket-client.js` reports app visibility (`visibilitychange`) to the server.
  - In `server.js`, `/api/dm/send` uses `isUserActiveInApp(toEmail)`; if the recipient has the app visible in the foreground, no Web Push is sent to APNs, so only the Sileo in-app toast appears.
  - Removed a redundant `showAppNotification` call inside `showDmToast` in `js/app.js`.
  - Service Worker cache bumped to `wop-party-v6`.

---

## [2.0.7] - 2026-11-05 (Branch: `feat/ws-server`)

### New Features
- **Sileo toast deep black & reply button (`src/sileo-entry.js`, `js/sileo-bundle.js`, `js/app.js`):**
  - Toast background set to pure deep black (`#000000`, SVG fill `#000000`) with a darker drop shadow.
  - Interactive “Reply” button (`[data-sileo-button]`) with gradient styling and hover that opens the private chat with the sender.
  - Click handler on the whole toast (`[data-sileo-toast]`) also opens the chat when the content is tapped.

### Bug Fixes
- **Suppression of duplicate system notifications while the app is open (`js/app.js`, `sw.js`):**
  - In `showDmToast` (`js/app.js`), `showAppNotification` runs only when `document.visibilityState !== "visible"`.
  - In the service worker (`sw.js`), the `push` handler uses `clients.matchAll({ type: "window" })`; if any client has `visibilityState === "visible"`, `self.registration.showNotification` is skipped so only the Sileo in-app toast is shown.
  - Service Worker cache bumped to `wop-party-v5`.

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

### Bug Fixes
- **Realtime chat badge & inbox updates fixed (`js/wop-socket-client.js`, `js/app.js` & `server.js`):**
  - Added missing `orderBy` on `CollectionReference` (previously caused a `TypeError` and blocked the realtime listener).
  - Direct WebSocket hook on `dm:incoming` so the unread badge (`#hud-dm-badge`) and conversation list update live without opening the icon first.
  - `socket.join('user:<email>')` on the server for reliable user-room targeting.

---

## [2.0.4] - 2026-11-04 (Branch: `feat/ws-server`)

### Bug Fixes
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

### Bug Fixes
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

### Bug Fixes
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

### Bug Fixes
- **Firestore quota and latency lags removed:** Writing game actions to Cloud Firestore documents (`hostMessage`, `lobbyMessage`) replaced by native Socket.io room broadcasts.
- **Ghost online states fixed:** Players are no longer left as `isOnline: true` after closed tabs or dropped connections; the server updates presence via socket disconnect hooks.
- **Bottom nav hidden before login:** Main menu (`#app-bottom-nav`) is hidden for logged-out users and appears only after successful authentication.
- **PWA resource use optimized:** Heavy Firebase client libraries (`firebase-app-compat.js`, `firebase-firestore-compat.js`) removed from the frontend, reducing load time and bundle size.
