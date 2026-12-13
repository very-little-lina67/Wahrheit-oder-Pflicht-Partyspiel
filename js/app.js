/**
 * ==============================================================================
 * WAHRHEIT ODER PFLICHT - MULTIPLAYER PARTYSPIEL
 * ==============================================================================
 * Architektur & Features:
 * - Firebase Firestore für Echtzeit-Lobby-Synchronisation & Benutzerprofile
 * - Sichere Passwort-Verschlüsselung (SHA-256 mit WebCrypto & Fallback)
 * - Level-, XP-, Streak-, Badges- und Coin-System mit In-Game Shop
 * - Echtzeit-Lobby: Host-Client Kommunikation, Aufgaben-Erstellung, Rad-Phase
 * - Freundesliste, Ranglisten, Feedback-System und Admin-Bereich
 * - Vollständig statisch hostbar auf Vercel (Client-Side Vanilla JS)
 * ==============================================================================
 */

// ==========================================
        // WEBSOCKET & BACKEND INITIALISIERUNG
        // ==========================================
        const socket = window.wopSocket;
        const db = window.db;

        // Sicherstellen, dass globale Referenzen für den Socket-Client bereitstehen
        window.activeLobbyCode = "";

        let currentLang = "de";
        try {
            const storedLang = localStorage.getItem("lang") || localStorage.getItem("wop_lang");
            if (storedLang === "en" || storedLang === "de" || storedLang === "nl") {
                currentLang = storedLang;
            }
        } catch (e) {}

        // --- SICHERHEITS-HELFER: HASHING (SHA-256) ---
        
// ==============================================================================
// 2. KRYPTO-, SICHERHEITS- & DATENSCHUTZ-HELFER
// ==============================================================================
        // --- HELFER: BENUTZERNAME SICHER LESEN ---
        function getUserDisplayName(user, fallback = (currentLang === "de" ? "Spieler" : currentLang === "nl" ? "Speler" : "Player")) {
            if (!user) return fallback;
            if (typeof user === "string") return user.trim() || fallback;
            if (typeof user === "object") {
                if (typeof user.name === "string" && user.name.trim()) return user.name.trim();
                if (typeof user.username === "string" && user.username.trim()) return user.username.trim();
                if (typeof user.displayName === "string" && user.displayName.trim()) return user.displayName.trim();
            }
            return fallback;
        }

        /** Robuster Namensvergleich (trim, leere Strings = kein Match) */
        function namesEqual(a, b) {
            const na = getUserDisplayName(a, "");
            const nb = getUserDisplayName(b, "");
            if (!na || !nb) return false;
            return na === nb || na.toLowerCase() === nb.toLowerCase();
        }

        /** Deutsche Zeit (Europe/Berlin) – für Fehler, Feedback, Anzeigen */
        function formatGermanDateTime(input, opts = {}) {
            const d = input instanceof Date ? input
                : (typeof input === "number" ? new Date(input)
                : (input ? new Date(input) : new Date()));
            if (isNaN(d.getTime())) return "";
            const withDate = opts.withDate !== false;
            const withSeconds = opts.withSeconds !== false;
            try {
                const parts = new Intl.DateTimeFormat("de-DE", {
                    timeZone: "Europe/Berlin",
                    year: withDate ? "numeric" : undefined,
                    month: withDate ? "2-digit" : undefined,
                    day: withDate ? "2-digit" : undefined,
                    hour: "2-digit",
                    minute: "2-digit",
                    second: withSeconds ? "2-digit" : undefined,
                    hour12: false
                }).formatToParts(d);
                const get = (t) => (parts.find(p => p.type === t) || {}).value || "";
                if (withDate) {
                    return get("day") + "." + get("month") + "." + get("year") + " " + get("hour") + ":" + get("minute") + (withSeconds ? (":" + get("second")) : "");
                }
                return get("hour") + ":" + get("minute") + (withSeconds ? (":" + get("second")) : "");
            } catch (_) {
                return d.toLocaleString("de-DE", { timeZone: "Europe/Berlin" });
            }
        }
        function nowGermanIsoLike() {
            // Speichert lesbare DE-Zeit inkl. Offset-Hinweis für Logs
            return formatGermanDateTime(new Date(), { withDate: true, withSeconds: true });
        }
        window.formatGermanDateTime = formatGermanDateTime;
        function formatErrorAt(at) {
            if (at == null || at === "") return formatGermanDateTime(new Date(), { withDate: false, withSeconds: true });
            if (typeof at === "number") return formatGermanDateTime(at, { withDate: false, withSeconds: true });
            const s = String(at);
            // Bereits deutsche Anzeige (enthält Punkt als Datumstrenner)
            if (/\d{2}\.\d{2}\.\d{4}/.test(s)) {
                // nur Uhrzeit extrahieren falls vorhanden
                const m = s.match(/(\d{2}:\d{2}(?::\d{2})?)/);
                return m ? m[1] : s;
            }
            // ISO / parseable
            const t = Date.parse(s);
            if (!isNaN(t)) return formatGermanDateTime(t, { withDate: false, withSeconds: true });
            // Fallback: alte slice-Logik vermeiden
            return s.length > 19 ? s.slice(0, 19) : s;
        }
        window.formatErrorAt = formatErrorAt;


        // --- PURE JS SHA-256 IMPLEMENTATION (Funktioniert überall, auch offline, HTTP & Webview) ---
        function sha256_pure(ascii) {
            function rightRotate(value, amount) {
                return (value >>> amount) | (value << (32 - amount));
            }
            const K = [
                0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
                0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
                0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
                0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
                0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
                0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
                0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
                0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
            ];

            let H = [
                0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
                0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
            ];

            const bytes = [];
            for (let i = 0; i < ascii.length; i++) {
                let code = ascii.charCodeAt(i);
                if (code < 0x80) {
                    bytes.push(code);
                } else if (code < 0x800) {
                    bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
                } else if (code < 0xd800 || code >= 0xe000) {
                    bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
                } else {
                    i++;
                    code = 0x10000 + (((code & 0x3ff) << 10) | (ascii.charCodeAt(i) & 0x3ff));
                    bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | (code & 0x3f));
                }
            }

            const bitLength = bytes.length * 8;
            bytes.push(0x80);
            while ((bytes.length % 64) !== 56) {
                bytes.push(0);
            }

            bytes.push(0, 0, 0, 0);
            bytes.push(
                (bitLength >>> 24) & 0xff,
                (bitLength >>> 16) & 0xff,
                (bitLength >>> 8) & 0xff,
                bitLength & 0xff
            );

            const words = [];
            for (let i = 0; i < bytes.length; i += 4) {
                words.push((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | (bytes[i + 3]));
            }

            for (let i = 0; i < words.length; i += 16) {
                const w = new Array(64);
                for (let t = 0; t < 16; t++) {
                    w[t] = words[i + t];
                }
                for (let t = 16; t < 64; t++) {
                    const s0 = rightRotate(w[t - 15], 7) ^ rightRotate(w[t - 15], 18) ^ (w[t - 15] >>> 3);
                    const s1 = rightRotate(w[t - 2], 17) ^ rightRotate(w[t - 2], 19) ^ (w[t - 2] >>> 10);
                    w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
                }

                let [a, b, c, d, e, f, g, h] = H;

                for (let t = 0; t < 64; t++) {
                    const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
                    const ch = (e & f) ^ ((~e) & g);
                    const temp1 = (h + S1 + ch + K[t] + w[t]) | 0;
                    const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
                    const maj = (a & b) ^ (a & c) ^ (b & c);
                    const temp2 = (S0 + maj) | 0;

                    h = g;
                    g = f;
                    f = e;
                    e = (d + temp1) | 0;
                    d = c;
                    c = b;
                    b = a;
                    a = (temp1 + temp2) | 0;
                }

                H[0] = (H[0] + a) | 0;
                H[1] = (H[1] + b) | 0;
                H[2] = (H[2] + c) | 0;
                H[3] = (H[3] + d) | 0;
                H[4] = (H[4] + e) | 0;
                H[5] = (H[5] + f) | 0;
                H[6] = (H[6] + g) | 0;
                H[7] = (H[7] + h) | 0;
            }

            return H.map(val => (val >>> 0).toString(16).padStart(8, '0')).join('');
        }

        async function hashPassword(password) {
            if (typeof window !== "undefined" && window.crypto && crypto.subtle && window.isSecureContext) {
                try {
                    const msgBuffer = new TextEncoder().encode(password);
                    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
                    const hashArray = Array.from(new Uint8Array(hashBuffer));
                    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
                } catch (e) {}
            }
            return sha256_pure(password);
        }

        // --- DATENSCHUTZ-HELFER: EMAIL MASKIEREN ---
        function maskEmail(email) {
            if (!email || !email.includes("@")) return "***@***.***";
            let parts = email.split("@");
            let name = parts[0];
            let domain = parts[1];
            let maskedName = name.length > 2 ? name.substring(0, 2) + "***" : "***";
            return `${maskedName}@${domain}`;
        }

// ==============================================================================
// 3. MEHRSPRACHIGKEIT & ÜBERSETZUNGEN (DE / EN)
// ==============================================================================
        const translations = {
            de: {
                authTitle: "Benutzer-Konto & Vibe",
                authDesc: "Logge dich ein, um XP, Coins und den Shop zu nutzen!",
                labelEmail: "E-Mail-Adresse:",
                labelUsername: "Benutzername:",
                labelPass: "Passwort:",
                authUsernamePlaceholder: "Dein Spielername",
                authPasswordPlaceholder: "Dein sicheres Passwort",
                btnRegister: "Registrieren",
                btnLogin: "Einloggen",
                btnForgotPass: "Passwort vergessen?",
                forgotTitle: "🔑 Passwort zurücksetzen",
                forgotDesc: "Gib deine E-Mail-Adresse ein. Wir senden dir einen 6-stelligen Code zum Zurücksetzen.",
                forgotEmailLabel: "E-Mail-Adresse:",
                forgotEmailPlaceholder: "name@example.com",
                forgotSendBtn: "Code anfordern",
                forgotSendingBtn: "Sende Code…",
                forgotHaveCodeBtn: "Ich habe bereits einen Code",
                forgotStep2Hint: "Prüfe dein Postfach (auch Spam) und gib den 6-stelligen Code sowie dein neues Passwort ein.",
                forgotCodeLabel: "6-stelliger Code:",
                forgotResetBtn: "Neues Passwort speichern",
                forgotResettingBtn: "Speichere…",
                forgotResendBtn: "Code erneut senden",
                forgotBackBtn: "Zurück",
                forgotCloseBtn: "Schließen",
                forgotErrEmail: "Bitte eine gültige E-Mail-Adresse eingeben.",
                forgotErrCode: "Bitte den 6-stelligen Code eingeben.",
                forgotCodeSent: "Wenn ein Konto zu dieser E-Mail existiert, wurde ein 6-stelliger Code gesendet.",
                forgotRateLimit: "Bitte warte kurz (60 Sekunden), bevor du einen neuen Code anforderst.",
                forgotResetSuccess: "Passwort zurückgesetzt! Du kannst dich jetzt einloggen.",
                forgotErrGeneric: "Zurücksetzen fehlgeschlagen.",
                shopHead: "🛒 Vibe-Shop",
                shopTabEmotes: "Profil-Emojis",
                shopTabAccessories: "Accessoires",
                shopTabJokers: "Joker",
                shopTabThemes: "Themes",
                coinsText: "Coins",
                badgesHead: "🏆 Deine Badges & Trophäen",
                statsHead: "📊 Deine Statistiken",
                statLevel: "Level",
                statXp: "XP",
                statCoins: "Coins",
                statMonthly: "Diesen Monat",
                statStreak: "Tages-Streak",
                statTruth: "Wahrheiten",
                statDare: "Pflichten",
                statTotal: "Aufgaben gesamt",
                statJokersUsed: "Joker verwendet",
                statJokersSkipUsed: "Skip-Joker genutzt",
                statJokersForceUsed: "Force-Joker genutzt",
                statBadges: "Badges",
                statItems: "Items",
                statThemes: "Themes",
                btnProfile: "👤 Profil",
                profileTitle: "👤 Profil & Statistiken",
                profileStatsHead: "📊 Statistiken",
                profileAveragesHead: "📈 Deine Durchschnitte",
                statAvgPlay: "Ø Spielzeit",
                statAvgPlayDay: "Ø Spielzeit / Tag",
                statAvgXpSession: "Ø XP / Sitzung",
                statAvgXpDay: "Ø XP / Tag",
                statAvgCoinsSession: "Ø Coins / Sitzung",
                statAvgCoinsDay: "Ø Coins / Tag",
                statAvgCoinsMonth: "Ø Coins / Monat",
                statAvgTasksSession: "Ø Aufgaben / Sitzung",
                statAvgTasksDay: "Ø Aufgaben / Tag",
                statTruthDareRatio: "Wahrheit / Pflicht",
                recapTitle: "📅 Rückblick & Durchschnitt",
                recapAvgHead: "📈 Dein Durchschnitt in diesem Zeitraum",
                recapCloseBtn: "Schließen",
                recapEyebrowMonth: "Monatsrückblick",
                recapEyebrowYear: "Jahresrückblick",
                recapSubCurrent: "Aktueller Zeitraum – wird live mitgezählt.",
                recapSubClosed: "Abgeschlossener Zeitraum.",
                recapEmptyHint: "Für diesen Zeitraum liegen noch keine aufgezeichneten Spielaktivitäten vor.",
                recapTotalXp: "XP verdient",
                recapTotalCoins: "Coins verdient",
                recapTotalTasks: "Aufgaben gesamt",
                recapTotalPlay: "Spielzeit",
                recapTotalSessions: "Sitzungen",
                recapActiveDays: "Aktive Tage",
                recapBestStreak: "Beste Streak",
                recapJokersUsed: "Joker genutzt",
                recapAvgXpDay: "Ø XP / Aktiv-Tag",
                recapAvgCoinsDay: "Ø Coins / Aktiv-Tag",
                recapAvgTasksDay: "Ø Aufgaben / Aktiv-Tag",
                recapAvgPlayDay: "Ø Spielzeit / Aktiv-Tag",
                recapAvgXpSession: "Ø XP / Sitzung",
                recapAvgCoinsSession: "Ø Coins / Sitzung",
                recapAvgTasksSession: "Ø Aufgaben / Sitzung",
                recapAvgCoinsMonth: "Ø Coins / Monat",
                profileBadgesHead: "🏆 Badges & Trophäen",
                profileClose: "Schließen",
                accessoriesHead: "🛍 Avatar-Accessoires",
                itemCrown: "Krone",
                itemGlasses: "Sonnenbrille",
                itemHat: "Partyhut",
                itemBeard: "Schnauzbart",
                itemSparkles: "Glitzer",
                itemHeadphones: "Kopfhörer",
                itemUnicorn: "Einhorn",
                itemCap: "Kappe",
                itemButterfly: "Schmetterling",
                itemDiamond: "Diamant",
                itemRainbow: "Regenbogen",
                itemStar: "Stern",
                itemMask: "Maske",
                itemFlower: "Blume",
                itemFlame: "Flamme",
                itemCool: "Brille",
                itemMoon: "Mond",
                itemClover: "Kleeblatt",
                itemTarget: "Zielscheibe",
                itemPizza: "Pizza",
                itemGamepad: "Controller",
                itemRocket: "Rakete",
                itemDragon: "Drache",
                itemIcecream: "Eis",
                itemTrophy: "Pokal",
                profileEmotesHead: "🙂 Profil-Emojis",
                profileEmotesDesc: "Kaufe Emojis und wähle sie im Profil als dein Avatar-Emoji – nicht als Dekoration!",
                jokersHead: "🃏 Joker",
                jokersDesc: "Kaufe Joker, um Aufgaben zu überspringen oder andere Spieler auszusetzen. Verbrauchsgut – nach Nutzung weg!",
                jokerSkipName: "Skip-Joker",
                jokerSkipDesc: "Eigene Aufgabe überspringen",
                jokerForceName: "Force-Skip-Joker",
                jokerForceDesc: "Aktuellen Spieler aussetzen",
                jokerSkipPackName: "Skip-Pack",
                jokerSkipPackDesc: "3 Skip-Joker (günstiger)",
                jokerForcePackName: "Force-Pack",
                jokerForcePackDesc: "2 Force-Skip-Joker",
                jokerSkipBtnText: "Aufgabe überspringen",
                jokerForceBtnText: "Spieler aussetzen",
                themeCyberpunk: "Cyberpunk",
                themeRetro: "Retro-Pixel",
                themeParty: "Party Neon",
                themeOcean: "Ocean Wave",
                themeSunset: "Sonnenuntergang",
                themeForest: "Waldgrün",
                themeGalaxy: "Galaxie",
                themeCandy: "Candy Pop",
                themeMidnight: "Mitternacht",
                themeGold: "Goldene Stunde",
                themePikachuWarm: "Pikachu & Ash (Warm)",
                themePikachuRain: "Pikachu & Ash (Regen)",
                avatarEmoteLabel: "🙂 Eigenes Emote / Avatar auswählen",
                avatarEmotePick: "Emoji wählen",
                emoteHappy: "Fröhlich", emoteCool: "Cool", emoteExcited: "Begeistert", emoteParty: "Party", emoteCheeky: "Frech", emoteRobot: "Roboter", emoteGhost: "Geist", emoteCat: "Katze", emoteFox: "Fuchs", emoteFrog: "Frosch", emoteSkull: "Totenkopf", emoteFire: "Feuer",
                buyEquipBtn: "Kaufen / Ausrüsten",
                themesHead: "🎨 Farb-Themes",
                themesDesc: "Schalte Themes frei, rüste sie aus oder wechsle zurück zum Standard.",
                themeUseBtn: "Ausrüsten",
                themeEquippedBtn: "Ausgerüstet",
                themeDefaultBtn: "Standard-Hintergrund",
                themeDefaultActive: "Standard aktiv",
                themeUnequipBtn: "Ablegen (Standard)",
                themeResetHint: "Gekauftes Theme ablegen und Standard nutzen:",
                unlockBtn: "Freischalten",
                lbTitle: "🏆 Rangliste",
                lbDesc: "Die Spieler mit den meisten Coins:",
                lbGlobalTitle: "🌍 Gesamtwertung – alle Coins",
                lbMonthlyTitle: "📅 Monatswertung – Coins diesen Monat",
                lbCoins: "Coins",
                lbLoading: "Rangliste wird geladen …",
                lbError: "Die Rangliste konnte nicht geladen werden.",
                btnLogout: "Logout",
                btnDeleteAccount: "Konto löschen",
                deleteAccountWarning: "⚠️ Achtung: Konto löschen ist endgültig. XP, Coins, Badges, Streaks und Shop-Items gehen verloren und können nicht wiederhergestellt werden.",
                
                msgNoPermission: "Keine Berechtigung.",
                msgNotLoggedIn: "Bitte zuerst einloggen.",
                msgLoginFirst: "Bitte zuerst einloggen.",
                msgErrorGeneric: "Etwas ist schiefgelaufen. Bitte erneut versuchen.",
                msgErrorDelete: "Löschen fehlgeschlagen.",
                msgErrorSend: "Senden fehlgeschlagen.",
                msgErrorLoad: "Laden fehlgeschlagen.",
                msgNeedEmailName: "Bitte E-Mail oder Namen eingeben.",
                msgAlreadyFriends: "Ihr seid bereits Freunde.",
                msgRequestSent: "Anfrage bereits gesendet.",
                msgFriendRequestOk: "Freundschaftsanfrage gesendet.",
                msgNowFriends: "Freundschaft hergestellt.",
                msgNotEnoughCoins: "Nicht genug Coins.",
                msgNeedText: "Bitte Text eingeben.",
                msgFeedbackOk: "Feedback gesendet. Danke!",
                msgFbFilterBug: "Bugs",
                msgFbFilterIdea: "Vorschläge",
                msgFbFilterOpen: "Offen",
                msgFbFilterInProgress: "🛠️ In Bearbeitung",
                msgFbFilterResolved: "✅ Erledigt",
                fbStatusOpen: "Offen",
                fbStatusInProgress: "🛠️ In Bearbeitung",
                fbStatusResolved: "✅ Erledigt",
                fbMarkOpen: "Offen",
                fbMarkInProgress: "🛠️ In Bearbeitung",
                fbMarkResolved: "✅ Erledigt",
                myFbHead: "📬 Mein Feedback & Status",
                myFbEmpty: "Du hast noch kein Feedback eingereicht.",
                fbNotifTitle: "🛠️ Feedback in Bearbeitung",
                fbNotifBody: "Wir kümmern uns jetzt um dein Feedback:",
                fbStatusUpdatedToast: "Feedback-Status aktualisiert.",
                msgNoFeedback: "Kein Feedback vorhanden.",
                msgNoFeedbackFilter: "Kein Feedback in diesem Filter.",
                msgLoadingFeedback: "Lade Feedback…",
                msgChatBlocked: "Nachricht blockiert: Beleidigungen sind nicht erlaubt.",
                msgNoActiveLobby: "Keine aktive Lobby.",
                msgNoActiveRound: "Es läuft gerade keine Spielrunde.",
                msgConfirmEndRound: "Laufende Runde wirklich beenden? Alle kehren in die Lobby zurück (niemand wird gekickt).",
                alertDeleteOwnConfirm: "Möchtest du dein Konto wirklich unwiderruflich löschen?\n\nAlle deine Daten (XP, Coins, Badges, Freunde, …) werden gelöscht. Diese Aktion kann nicht rückgängig gemacht werden.",
                alertDeleteOwnSuccess: "Dein Konto wurde erfolgreich gelöscht.",
                alertDeleteOwnError: "Fehler beim Löschen des Kontos. Bitte versuche es später erneut.",
                alertDeleteAdminConfirm: "Diesen Benutzer wirklich löschen?",
                btnClose: "Schließen",
                hudStreakText: "Streak",
                hudCoinsText: "Coins",
                hudJokersText: "Joker",
                miniTitle: "⏱️ Warte-Mini: Blitz-Reaktion",
                miniDesc: "Sobald der Button grün wird – tippen!",
                miniReady: "Tippen zum Start",
                miniWait: "Warten…",
                miniGo: "JETZT!",
                miniEarly: "Zu früh! Nochmal",
                miniResult: "Reaktion: {ms} ms",
                miniBest: "Bestzeit: {ms} ms",
                miniAgain: "Nochmal spielen",
                btnShop: "🛒 Shop",
                btnAdmin: "🛡️ Admin",
                btnLeaderboard: "🏆 Rangliste",
                btnFriends: "👥 Freunde",
                btnPlayers: "🌐 Spieler",
                btnFeedback: "📝 Feedback",
                opTitle: "🌐 Online Spieler & Einladungen",
                opDesc: "Sieh, wer online ist, und lade Spieler in deine Lobby ein!",
                opClose: "Schließen",
                friendsTitle: "👥 Freunde",
                friendsListTab: "Freundesliste",
                friendsReqTab: "Anfragen",
                friendsAddTab: "Hinzufügen",
                friendsListDesc: "Deine Freunde – online Status & Lobby-Einladung",
                friendsReqDesc: "Eingehende Freundschaftsanfragen",
                friendsAddDesc: "Freund per E-Mail oder Name suchen",
                friendSearchPlaceholder: "E-Mail oder Anzeigename...",
                friendSearchBtn: "Suchen & Anfrage senden",
                friendsCloseBtn: "Schließen",
                privateLobbyHint: "🔑 Erstelle eine private Lobby und teile den Code mit deinen Freunden – oder tritt mit einem Code bei.",
                lobbyCodeJoinLabel: "Mit Code beitreten",
                lookingToggleLabel: "🔍 Mitspieler gesucht (öffentlich sichtbar)",
                chatHead: "💬 Live-Chat",
                buyJokerBtn: "Kaufen",
                buyJokerBtnPlus: "Kaufen (+{n})",
                unlockEmoteBtn: "Freischalten",
                equippedBtn: "Ausgerüstet",
                hostBtnPrivate: "Lobby erstellen (Host) 🏠",
                lbTabGlobal: "🌍 Global",
                lbTabFriends: "👥 Freunde",
                lbMetricTotal: "💰 Gesamt",
                lbMetricMonthly: "📅 Monat",
                lbMetricLevel: "⭐ Level",
                lbLevelTitle: "Level-Rangliste (nach XP)",
                lbLevelUnit: "Level",
                lbXpHint: "XP",
                lbClose: "Schließen",
                langLabelText: "Sprache",
                xmasCountdownLabel: "Bis Heiligabend",
                xmasCountdownToday: "Heute ist Heiligabend! 🎄",
                xmasCountdownDays: "{n} Tage",
                xmasCountdownDay: "1 Tag",
                xmasCountdownTz: "Nach deutscher Zeit (Europe/Berlin)",
                xmasCountdownUnitDays: "T",
                xmasCountdownUnitHours: "Std",
                xmasCountdownUnitMins: "Min",
                xmasCountdownUnitSecs: "Sek",
                xmasGreeting: "Frohe Weihnachten & eine gemütliche Runde!",
                xmasTitle: "Wahrheit oder Pflicht – Weihnachts-Edition 🎄",
                xmasSubtitle: "Spielt nacheinander Wahrheit oder Pflicht – mit etwas Weihnachtszauber. Nach jeder Runde dreht sich das Rad!",
                xmasLobbyHint: "🔑 Erstelle eine private Weihnachts-Lobby und teile den Code mit deinen Freunden – oder tritt mit einem Code bei.",
                xmasSetupHead: "🎄 Weihnachts-Lobby",
                heiligabendGreeting: "🎄 Frohen Heiligabend! Heute aktiv: 2x XP, +5 Bonus-Coins & Spezial-Geschenk!",
                heiligabendBarBtn: "🎁 Heiligabend-Special ansehen",
                heiligabendEyebrow: "🎄 NUR HEUTE · 24.12.2026",
                heiligabendTitle: "Frohen Heiligabend! ✨",
                heiligabendDesc: "Nur heute am Heiligabend wartet ein festliches Spezial-Paket auf dich – plus doppelte XP und +5 Bonus-Coins pro Aufgabe den ganzen Tag!",
                heiligabendBadgeLabel: "Exklusives Badge: Heiligabend 2026",
                heiligabendBonusHint: "⚡ Heiligabend-Aktivbonus: Heute gibt es 2x XP & +5 Bonus-Coins pro Aufgabe sowie +50 XP am Glücksrad!",
                heiligabendConfirmBtn: "Heiligabend-Geschenk einlösen 🎁",
                heiligabendClaimedBtn: "✅ Heiligabend-Geschenk bereits eingelöst",
                heiligabendCloseBtn: "Später",
                heiligabendSuccessToast: "🎄 +150 XP, +100 Coins, +2 Joker & Heiligabend-Badge erhalten!",
                silvesterCountdownLabel: "Bis Neujahr 2027",
                silvesterCountdownNewYearLabel: "Neujahr 2027",
                silvesterCountdownToday: "Frohes neues Jahr 2027! 🎆🥂",
                silvesterCountdownGreeting: "Countdown ins neue Jahr 2027! 🎆",
                silvesterGreeting: "Silvester-Edition – bereit für den Jahreswechsel! 🥂",
                silvesterTitle: "Wahrheit oder Pflicht – Silvester-Edition 🎆",
                silvesterSubtitle: "Spielt nacheinander Wahrheit oder Pflicht – mit Silvester-Countdown & Party-Vibes. Nach jeder Runde dreht sich das Rad!",
                silvesterLobbyHint: "🥂 Erstelle eine private Silvester-Lobby und teile den Code mit deinen Freunden – oder tritt mit einem Code bei.",
                silvesterSetupHead: "🎆 Silvester-Lobby",
                snowToggleOn: "❄ Schnee an",
                snowToggleOff: "❄ Schnee aus",
                silvesterToggleOn: "🎆 Feuerwerk an",
                silvesterToggleOff: "🎆 Feuerwerk aus",
                settingsHead: "⚙️ Einstellungen",
                settingsDesc: "Darstellung, Schnee/Feuerwerk & Passwort",
                settingsXmasHint: "Schnee nur in der Weihnachtszeit (Hintergrund bis 28.12.).",
                settingsSilvesterHint: "Silvester-Effekte vom 29.12.2026 bis 01.01.2027 (ab 02.01.2027 wieder Standard).",
                pwChangeHead: "🔑 Passwort ändern",
                pwCurrentLabel: "Aktuelles Passwort:",
                pwCurrentPlaceholder: "Aktuelles Passwort",
                pwNewLabel: "Neues Passwort (mind. 6 Zeichen):",
                pwNewPlaceholder: "Neues Passwort",
                pwConfirmLabel: "Neues Passwort bestätigen:",
                pwConfirmPlaceholder: "Neues Passwort wiederholen",
                pwShowLabel: "Passwörter anzeigen",
                pwSaveBtn: "Passwort speichern",
                pwSavingBtn: "Speichere…",
                pwErrEmpty: "Bitte alle drei Passwort-Felder ausfüllen.",
                pwErrTooShort: "Das neue Passwort muss mindestens 6 Zeichen lang sein.",
                pwErrMismatch: "Die neuen Passwörter stimmen nicht überein.",
                pwErrSame: "Das neue Passwort darf nicht dem aktuellen Passwort entsprechen.",
                pwErrWrongCurrent: "Das aktuelle Passwort ist falsch.",
                pwErrGeneric: "Passwort konnte nicht geändert werden.",
                pwSuccess: "Passwort erfolgreich geändert!",
                rateGameTitle: "⭐ Spiel bewerten",
                rateGameDesc: "Wie gefällt dir Wahrheit oder Pflicht? (1–5 Sterne)",
                rateGameSend: "Bewertung senden",
                rateGameThanks: "Danke für deine Bewertung!",
                rateGameNeedStars: "Bitte wähle 1 bis 5 Sterne.",
                rateGameAlready: "Du hast das Spiel bereits bewertet. Danke!",
                rateGameAvg: "Durchschnitt",
                rateGameAvgEmpty: "Noch keine Bewertungen",
                rateGameAvgLine: "Community: {avg} ★ ({n})",
                xmasShopBanner: "🎄 Weihnachts-Emojis – nur bis 28.12.2026 im Shop!",
                xmasShopEnded: "Weihnachts-Aktion beendet",
                silvesterShopBanner: "🎆 Silvester-Emojis – nur vom 29.12.2026 bis 01.01.2027 im Shop!",
                fbOptRating: "⭐ Spiel bewerten",
                title: "Wahrheit oder Pflicht Partyspiel 🍻🚻",
                subtitle: "Spielt nacheinander Wahrheit oder Pflicht. Nach jeder Runde dreht sich das Rad!",
                setupHead: "Online Lobby",
                hostBtn: "🏠 Lobby erstellen (Host)",
                hostLookingBtn: "🏠 Lobby erstellen & Mitspieler suchen",
                findPlayersBtn: "🔍 Sucht Mitspieler – offene Runden",
                findTitle: "🔍 Sucht Mitspieler",
                findDesc: "Offene Lobbies, die noch Mitspieler suchen – tippe auf Beitreten!",
                findRefresh: "🔄 Aktualisieren",
                findCreate: "🏠 Selbst hosten",
                lobbyCodeInputPlaceholder: "Lobby-Code eingeben...",
                joinBtn: "🚀 Lobby beitreten",
                lobbyCodeTitle: "Lobby-Code: ",
                shareCode: "Teile diesen Code mit deinen Mitspielern!",
                copyCodeBtn: "📋 Code kopieren",
                copyCodeDone: "✅ Kopiert!",
                copyCodeFail: "Kopieren fehlgeschlagen",
                startBtn: "Spiel starten! 🔥",
                clientWaitMsg: "Mit Lobby verbunden! Warte auf den Host...",
                leaveBtn: "🚪 Lobby verlassen",
                turnTitle: "Am Zug: ",
                choiceLabel: "Wähle deine Kategorie:",
                optTruth: "Wahrheit (+XP / +4 Coins)",
                optDare: "Pflicht (+XP / +8 Coins)",
                selectBtn: "Auswählen 🎲",
                sendTaskBtn: "An Spieler senden 🚀",
                taskInputPlaceholder: "Tippe hier die Frage oder Aufgabe ein...",
                answerLabel: "Deine Antwort:",
                answerPlaceholder: "Tippe hier deine Antwort ein...",
                submitAnswerBtn: "✅ Antwort abschicken",
                dareDoneBtn: "✅ Pflicht erfüllt & bestätigen!",
                doneHead: "🎉 Erledigt!",
                nextTurnBtn: "✅ Ich bestätige",
                waitingOther: "Warte auf die Bestätigungen aller aktiven Spieler…",
                waitingOtherRound: "Warte auf die Bestätigungen der anderen Spieler...",
                wheelHead: "🎡 RAD-MODUS: Alle müssen handeln!",
                wheelDesc: "Jeder hat Wahrheit/Pflicht gespielt. Jetzt wird das Schicksals-Rad für alle gedreht!",
                wheelReady: "Rad bereit!",
                wheelResultBadge: "ERGEBNIS!",
                spinBtn: "Glücksrad jetzt drehen 🎡",
                wheelSpinningBtn: "🎡 Glücksrad dreht sich automatisch...",
                wheelRoundFinishedBtn: "🎡 Runde beendet",
                nextRoundBtn: "➡ Weiter zur nächsten Runde!",
                wheelNextConfirmedBtn: "✅ Bestätigt (Warte auf Mitspieler…)",
                chatPlaceholder: "Schreibe eine Nachricht...",
                chatSend: "Senden",
                chatToLabel: "An:",
                chatToAll: "🌐 Alle (öffentlich)",
                chatPrivateTo: "🔒 Privat an",
                chatPrivateFrom: "🔒 Privat von",
                chatPrivateSelf: "🔒 Du →",
                emergencyDesc: "Wer einknickt oder leakt, hat sofort verloren!",
                leakBtn: "🚨 Ich habe geleakt / musste pinkeln (Verloren!)",
                adminKickBtn: "🛡️ Spieler kicken (Admin)",
                fbTitle: "📝 Bug melden & Feedback",
                fbTypeLabel: "Art des Feedbacks:",
                fbOptBug: "🐛 Bug / technischer Fehler",
                fbOptImp: "💡 Vorschlag / Verbesserung",
                fbMsgLabel: "Deine Nachricht:",
                fbPlaceholder: "Beschreibe den Bug oder deine Idee...",
                fbDiagHint: "Fehler- und Systemberichte werden zur schnellen Analyse automatisch mitgesendet.",
                fbSendBtn: "Feedback absenden",
                fbCloseBtn: "Schließen",
                inviteTitle: "📬 Spiel-Einladung!",
                inviteAcceptBtn: "Annehmen ✅",
                inviteRejectBtn: "Ablehnen ❌",
                adminTitle: "🛡️ Admin Panel",
                adminDesc: "Verwalte Benutzer und Feedback.",
                adminUsersHead: "👥 Benutzer:",
                adminFbHead: "📥 Feedback:",
                
                adminWarnBtn: "Verwarnen",
                adminBanBtn: "Bannen",
                adminUnbanBtn: "Entbannen",
                adminBannedLabel: "GESPERRT",
                adminWarnsLabel: "Verwarnungen",
                adminIpLabel: "IP",
                adminSameIpLabel: "Gleiche IP",
                adminNoIp: "keine IP",
                adminWarnPrompt: "Verwarnungsgrund (optional):",
                adminBanPrompt: "Bann-Grund:",
                adminBanTitle: "🚫 Spieler bannen",
                adminBanHint: "Bitte gib einen klaren Grund an. Der gebannte Spieler sieht diesen Grund und kann ihn beim Einspruch hinterlegen.",
                adminBanReasonLabel: "Bann-Grund (Pflichtfeld, mind. 5 Zeichen):",
                adminBanReasonPlaceholder: "Warum wird dieser Spieler gebannt?",
                adminBanReasonRequired: "Bitte einen aussagekräftigen Bann-Grund angeben (mind. 5 Zeichen).",
                adminBanConfirmBtn: "Bannen bestätigen",
                adminBanCancelBtn: "Abbrechen",
                adminBanPresets: ["Beleidigung / Respektlosigkeit", "Belästigung von Mitspielern", "Spam / Werbung", "Betrug / Manipulation", "Unangemessenes Verhalten"],
                adminBanConfirm: "Diesen Spieler wirklich bannen? Die IP wird ebenfalls gesperrt (keine neuen Accounts).",
                adminUnbanConfirm: "Bann und IP-Sperre für diesen Spieler aufheben?",
                adminWarnSuccess: "Verwarnung gespeichert.",
                adminBanSuccess: "Spieler wurde gebannt.",
                adminUnbanSuccess: "Bann wurde aufgehoben.",
                adminActionError: "Aktion fehlgeschlagen.",
                adminBanIpHint: "IP ebenfalls sperren (Standard: ja)",
                reportBtn: "🚩 Melden",
                reportTitle: "🚩 Spieler melden",
                reportReasonLabel: "Grund",
                reportDetailsLabel: "Weitere Details (optional)",
                reportDetailsPlaceholder: "Was ist genau passiert? (optional)",
                reportQuestionnaireHead: "Kurzer Fragebogen zur Meldung",
                reportSelectPrompt: "— Bitte wählen —",
                reportQuestionnaireMissing: "Bitte beantworte zuerst alle Pflichtfragen im Fragebogen.",
                reportSummaryTitle: "Fragebogen",
                reportAdditionalDetails: "Weitere Details",
                reportSubmit: "Melden",
                reportCancel: "Abbrechen",
                reportSuccess: "Meldung wurde gesendet. Danke!",
                reportFail: "Meldung fehlgeschlagen.",
                reportReasonHarassment: "Belästigung / Beleidigung",
                reportReasonCheating: "Betrug / Manipulation",
                reportReasonSpam: "Spam / Werbung",
                reportReasonInappropriate: "Unangemessenes Verhalten",
                reportReasonOther: "Sonstiges",
                
                adminTabApplications: "📋 Bewerbungen",
                adminApplicationsHead: "📋 Admin-Bewerbungen",
                adminApplicationsDesc: "Abstimmung läuft 3 Tage oder bis alle Admins/Masters abgestimmt haben. Master-Stimme zählt doppelt.",
                adminAppApprove: "Annehmen",
                adminAppReject: "Ablehnen",
                adminAppNoOpen: "Keine offenen Bewerbungen.",
                adminAppVotePromptTitle: "📋 Admin-Bewerbung – bitte abstimmen",
                adminAppVotePromptDesc: "Offene Bewerbungen brauchen deine Stimme. Frist: 3 Tage oder bis alle abgestimmt haben.",
                adminApplyBtn: "📋 Als Admin bewerben",
                adminApplyTitle: "📋 Als Admin bewerben",
                adminApplyDesc: "Beantworte die Fragen. Admins und Masters stimmen ab (max. 3 Tage).",
                adminApplySuccess: "Bewerbung eingereicht. Entscheidung folgt nach der Abstimmung.",
                adminApplyFail: "Bewerbung fehlgeschlagen.",
                adminApplyNeedAnswers: "Bitte alle Fragen beantworten und die Regeln akzeptieren.",
                aaQ1: "1. Warum möchtest du Admin werden?",
                aaQ2: "2. Seit wann spielst du aktiv / wie viele Spiele?",
                aaQ3: "3. Erfahrung mit Moderation oder Community-Management?",
                aaQ4: "4. Wie würdest du mit einem toxischen Spieler umgehen?",
                aaQ5: "5. Verfügbarkeit (Stunden pro Woche)?",
                aaQ6: "Ich akzeptiere die Regeln und behandle Moderationsdaten vertraulich.",
appealTitle: "⚖️ Einspruch einlegen",
                appealDesc: "Dein Konto ist gesperrt. Du kannst einen Einspruch einreichen. Admins und Master stimmen ab.",
                appealMsgLabel: "Deine Begründung",
                appealMsgPlaceholder: "Warum sollte der Bann aufgehoben werden? (mind. 10 Zeichen)",
                appealSubmit: "Einspruch senden",
                appealCancel: "Schließen",
                appealSuccess: "Einspruch wurde eingereicht. Die Entscheidung folgt nach Abstimmung.",
                appealFail: "Einspruch fehlgeschlagen.",
                appealBanReason: "Bann-Grund:",
                appealNoReason: "Kein Grund hinterlegt",
                appealUseReasonBtn: "📋 Grund in Einspruch übernehmen",
                appealStatementPrefix: "Meine Stellungnahme:",
                adminTabReports: "🚩 Meldungen",
                adminTabAppeals: "⚖️ Einsprüche",
                adminReportsHead: "🚩 Spieler-Meldungen",
                adminReportsDesc: "Von Spielern gemeldete Accounts.",
                adminAppealsHead: "⚖️ Bann-Einsprüche",
                adminAppealsDesc: "Abstimmung: entsperren oder gebannt lassen (Master-Stimme zählt doppelt, ab Gewicht 2 Entscheidung).",
                adminAppealVoteUnban: "✅ Entsperren",
                adminAppealVoteKeep: "🚫 Gebannt lassen",
                adminAppealOpen: "Offen",
                adminAppealResolvedUnban: "Entsperrt",
                adminAppealResolvedKeep: "Bann bleibt",
                adminAppealVotes: "Stimmen",
                adminAppealNoOpen: "Keine offenen Einsprüche.",
                adminReportResolve: "Erledigt",
                adminReportNoOpen: "Keine offenen Meldungen.",
                adminAppealPollQuestion: "Soll dieses Konto entsperrt werden?",
                adminAppealDeadline: "Frist: 1 Tag",
                adminAppealRemaining: "Verbleibend",
                adminAppealExpired: "Abgelaufen – Bann bleibt",
                adminAppealVotePromptTitle: "⚖️ Einspruch – bitte abstimmen",
                adminAppealVotePromptDesc: "Offene Bann-Einsprüche warten auf deine Stimme. Die Abstimmung läuft 1 Tag ab Einreichung.",
                adminAppealVoteLater: "Später",
                adminAppealVoteNeeded: "Du hast noch nicht abgestimmt.",
                adminCloseBtn: "Schließen",
                footerDiscord: "Profil öffnen",
                discordCardTitle: "Discord Support",
                discordCardSub: "Fragen zum Spiel? Schreib mir auf Discord.",
                discordCardHint: 'Status aktualisiert sich automatisch. <span class="ds-online">Grün = online</span> · <span class="ds-idle">Gelb = abwesend</span> · <span class="ds-dnd">Rot = bitte nicht stören</span> · <span class="ds-offline">Grau = offline</span>.',
                presenceHead: "🟢 Online-Status",
                presenceDesc: "Dein Status wird live angezeigt. Bei „Bitte nicht stören“ können dir keine Spieleinladungen gesendet werden. Offline erscheint sofort, sobald du die App schließt.",
                presenceLegend: '<span class="ds-online">Grün = online</span> · <span class="ds-idle">Gelb = abwesend</span> · <span class="ds-dnd">Rot = bitte nicht stören</span> · <span class="ds-offline">Grau = offline</span>',
                presenceOnline: "Online",
                presenceAway: "Abwesend",
                presenceDnd: "Bitte nicht stören",
                presenceOffline: "Offline",
                presenceHintOnline: "Online – andere können dich sehen und einladen.",
                presenceHintAway: "Abwesend – Einladungen sind weiterhin möglich.",
                presenceHintDnd: "Du erhältst keine Spieleinladungen, solange „Bitte nicht stören“ aktiv ist.",
                presenceHintOffline: "Du erscheinst für andere als offline (auch wenn die App offen ist).",
                alertInviteDnd: "Dieser Spieler möchte nicht gestört werden.",
                alertInviteOffline: "Dieser Spieler ist offline.",
                fbDiscordLink: "Profil öffnen",
                footerDiscordHint: "Fragen? Schreib mir auf Discord.",
                fbDesc: "Teile Bugs oder Verbesserungsvorschläge – oder schreib mir auf Discord!",
                footerRules: "Regelwerk",
                footerImprint: "Impressum",
                footerPrivacy: "Datenschutz",
                footerAverages: "Durchschnitt",
                alertEmailNamePass: "Bitte E-Mail, Benutzername und Passwort eingeben!",
                alertRegistered: "Erfolgreich registriert!",
                alertAccountExists: "Dieses Konto existiert bereits! Bitte einloggen.",
                alertNoAccount: "Falsche Anmeldedaten oder Konto nicht gefunden!",
                alertNameCode: "Bitte Lobby-Code eingeben!",
                alertTask: "Bitte eine Aufgabe eingeben!",
                alertAnswer: "Bitte antworte auf die Frage!",
                alertFeedbackEmpty: "Bitte Text eingeben.",
                alertFeedbackSuccess: "Feedback gesendet. Danke!",
                alertNoPermission: "Keine Berechtigung.",
                alertNeedLobbyHost: "Du musst zuerst eine Lobby erstellen (Host), um jemanden einzuladen!",
                alertInviteSent: "Einladung gesendet! 🚀",
                alertInviteError: "Fehler beim Senden der Einladung.",
                spectateBtn: "Als Zuschauer beitreten (Admin/Master) 👁️",
                spectatorBadge: "👁️ ZUSCHAUER",
                spectator: "Zuschauer",
                lastOnline: "Zuletzt online: ",
                onlineNow: "Jetzt online",
                neverOnline: "Noch nie online",
                justNow: "Gerade eben",
                statusPanelTitle: "📊 Spieler-Status",
                statusSettingsBtn: "⚙️ Status einstellen",
                statusSettingsTitle: "⚙️ Mein Status einstellen",
                statusSettingsDesc: "Stelle deine aktuellen Werte ein – sie werden live an die Lobby gesendet.",
                statusSettingsClose: "Schließen",
                toiletLabel: "💧 Blasenfüllstand / Pipi",
                hornyLabel: "🔥 Horny-Level",
                alcoholLabel: "🍺 Alkohol-Pegel",
                thirstLabel: "💧 Durst",
                energyLabel: "😴 Müdigkeit",
                toiletShort: "Blasenfüllstand/Pipi",
                hornyShort: "Horny",
                alcoholShort: "Alkohol",
                thirstShort: "Durst",
                energyShort: "Müdigkeit",
                wheelSectors: [
                    { title: "🍻 [TRINKEN] 500 ml auf Ex", desc: "TRINKEN: Jeder trinkt sofort ca. 500 ml (ein halber Liter) seines Getränks – möglichst in einem Zug." },
                    { title: "🍻 [TRINKEN] Großer Schluck", desc: "TRINKEN: Jeder nimmt sofort einen deutlich großen Schluck (mindestens 3 Sekunden am Glas)." },
                    { title: "🍻 [TRINKEN] Doppel-Schluck verteilen", desc: "TRINKEN: Jeder wählt eine andere Person und vergibt 2 Schlucke – die Person muss trinken." },
                    { title: "💧 [TRINKEN] Wasser-Glas auf Ex", desc: "TRINKEN: Jeder trinkt ein volles Glas Wasser (oder stilles Getränk) möglichst ohne Pause aus." },
                    { title: "💧 [TRINKEN] Wasser-Ersatz", desc: "TRINKEN: Wer gerade kein alkoholisches Getränk hat, trinkt stattdessen ein Glas Wasser auf Ex." },
                    { title: "🍻 [TRINKEN] Prosit-Runde", desc: "TRINKEN: Alle stoßen an und trinken gemeinsam einen normalen Schluck." },
                    { title: "🍻 [TRINKEN] Linke-Hand-Schluck", desc: "TRINKEN: Jeder trinkt einen Schluck nur mit der linken Hand (Rechts: nur rechte Hand)." },
                    { title: "🚫 Pipi-Verbot 3 Runden", desc: "Niemand darf die nächsten 3 Rad-Runden / Züge zur Toilette. (Fair bleiben – bei echtem Notfall Leak-Button.)" },
                    { title: "🤫 2 Runden Schweigen", desc: "Niemand darf die nächsten 2 Spieler-Züge sprechen. Nur Nicken/Gesten erlaubt." },
                    { title: "🤫 2 Runden geräuschlos", desc: "Keine lauten Geräusche, kein Lachen mit Ton – 2 Runden lang möglichst still." },
                    { title: "⚡ Blasen-Druck 30 Sek.", desc: "Alle legen 30 Sekunden lang die flache Hand auf den Unterbauch und drücken leicht – dabei ruhig stehen oder sitzen." },
                    { title: "⚡ Blasen-Druck 45 Sek.", desc: "Wie Blasen-Druck, aber 45 Sekunden. Wer abbricht, nimmt zur Strafe einen Schluck (TRINKEN)." },
                    { title: "⏱️ Hüpfen 30 Sekunden", desc: "Alle hüpfen 30 Sekunden auf der Stelle (kleine Hüpfer reichen)." },
                    { title: "🏋️ 15 Kniebeugen", desc: "Alle machen sofort 15 langsame, saubere Kniebeugen." },
                    { title: "⏱️ 30 Sek. Planke", desc: "Alle halten 30 Sekunden Unterarmstütz / Planke. Wer früher aufhört: 1 Schluck (TRINKEN)." },
                    { title: "🦵 Einbein-Stand 20 Sek.", desc: "Jeder steht 20 Sekunden auf einem Bein (Seite frei wählbar). Bei Verlust des Gleichgewichts: 1 Schluck (TRINKEN)." },
                    { title: "🔄 Plätze tauschen", desc: "Alle stehen kurz auf und setzen sich auf einen anderen Platz / tauschen die Sitzposition." },
                    { title: "🎯 Zeigefinger-Stirn 15 Sek.", desc: "15 Sekunden lang den Zeigefinger an die Stirn halten und dabei nicht lachen – wer lacht: 1 Schluck (TRINKEN)." },
                    { title: "🔥 Blickkontakt 15 Sek.", desc: "Jeder sucht sich eine Person gegenüber (oder im Video/Blickfeld) aus und hält 15 Sekunden intensiven, verführerischen Blickkontakt ohne zu lachen. Wer zuerst wegschaut: 1 Schluck (TRINKEN)." },
                    { title: "💋 Luftkuss-Runde", desc: "Jeder schaut die Person in der Runde an, die er gerade am attraktivsten findet, und wirft ihr einen langsamen, frechen Luftkuss zu. Wer kneift: 2 Schlucke (TRINKEN)." },
                    { title: "🔥 Heißes Kompliment", desc: "Jeder macht einem anderen Spieler seiner Wahl mit verführerischem Blick ein ehrliches, leicht versautes oder heißes Kompliment. Verweigern: 2 Schlucke (TRINKEN)." },
                    { title: "❤️ Nacken- oder Schlüsselbein-Kribbeln", desc: "Jeder streicht sich 15 Sekunden lang ganz langsam mit den Fingerspitzen über Hals, Nacken oder Schlüsselbein (oder lässt es einvernehmlich am Handgelenk machen). Wer lacht: 1 Schluck (TRINKEN)." },
                    { title: "🌶️ Beichte: Letzter heißer Gedanke", desc: "Jeder verrät in einem Satz, wann er das letzte Mal richtig horny war oder was ihn sofort anmacht. Wer passen will: 2 Schlucke (TRINKEN)." },
                    { title: "🔥 Lippenbiss-Challenge 15 Sek.", desc: "Alle beißen sich 15 Sekunden lang langsam auf die Unterlippe und setzen ihren besten „Ich will dich“-Blick auf. Wer zuerst grinst oder lacht: 1 Schluck (TRINKEN)." },
                    { title: "💘 Flirt-Voting", desc: "Bei 3 zeigen alle gleichzeitig auf die Person in der Runde, mit der sie heute Abend am ehesten flirten oder knutschen würden. Wer getroffen wird, nimmt 1 Schluck (TRINKEN)." },
                    { title: "🔥 [TRINKEN] Horny-Check", desc: "TRINKEN: Alle, deren Horny-Level im Spieler-Status (oder in echt!) über 30 % liegt, trinken 2 Schlucke – alle anderen nehmen 1 Schluck." },
                    { title: "💃 Slow-Motion Body-Roll 15 Sek.", desc: "Alle stehen auf (oder lehnen sich vor) und machen 15 Sekunden lang eine langsame, übertrieben sexy Hüft-/Körperwelle. Wer sich drückt: 2 Schlucke (TRINKEN)." },
                    { title: "🔥 Verführerisches Flüstern", desc: "Jeder flüstert mit seiner tiefsten oder sanftesten Stimme einen frechen Satz (z. B. „Komm noch ein Stück näher…“) ins Mikro oder dem Nachbarn zu. Kneifen: 1 Schluck (TRINKEN)." },
                    { title: "👕 Kleidungsstück lockern (Für alle)", desc: "Kleidungsvariante frei wählbar! Männer: Hemd-/Poloknopf öffnen oder Sakko/Pulli ablegen. Frauen: Jäckchen/Schmuck ablegen oder Haare offen tragen. Divers/Alle: Uhr, Gürtel, Hoodie oder Socken lockern/ablegen. Falls Kinder dabei sind (harmlos): Mütze, Schal oder dicke Jacke ablegen. Sonst: 1 Schluck (TRINKEN)." },
                    { title: "🔥 [TRINKEN] Geheime Schwäche", desc: "TRINKEN: Jeder nennt eine Sache, die ihn sofort schwach werden lässt (z. B. tiefe Stimme, Nackenküsse, Blickkontakt) – oder trinkt stattdessen 2 große Schlucke." },
                    { title: "👕 Kleidungswechsel: Oberteil-Tausch", desc: "Tauscht oder wechselt euer Oberteil für 2 Runden! Männer: T-Shirt/Hemd mit einem Mitspieler tauschen oder auf links drehen. Frauen: Top, Bluse oder Cardigan wechseln/tauschen. Divers/Alle: Hoodie, Pullover oder Shirt mit jemandem tauschen oder andersherum anziehen. Falls Kinder dabei sind (harmlos): Pulli oder Jacke kurz verkehrt herum anziehen oder mit Geschwistern/Eltern tauschen. Verweigern: 2 Schlucke (TRINKEN)." },
                    { title: "🧦 Kleidungswechsel: Socken- & Schuh-Mix", desc: "Untenrum wird gewechselt! Männer: Eine Socke ausziehen oder mit links/rechts tauschen. Frauen: Schuhe/Hausschuhe wechseln oder eine Socke tauschen. Divers/Alle: Zwei verschiedene Socken kombinieren oder Schuhe tauschen. Falls Kinder dabei sind (harmlos): Bunte Socken tauschen oder einen Schuh links/rechts vertauschen. Kneifen: 1 Schluck (TRINKEN)." },
                    { title: "🧥 Kleidungswechsel: Jacken- & Pulli-Tausch", desc: "Wechselt die äußere Schicht! Männer: Jacke, Sakko oder Hoodie mit der Person links tauschen. Frauen: Blazer, Cardigan oder Kuschelpulli mit jemandem tauschen. Divers/Alle: Überzieh-Layer (Hoodie, Weste, Schal) rundum tauschen. Falls Kinder dabei sind (harmlos): Lieblingsjacke oder Kuschelpulli mit jemandem aus der Runde tauschen. Keine Schicht übrig: 1 Schluck (TRINKEN)." },
                    { title: "🧢 Kleidungswechsel: Hut-, Schal- & Accessoire-Tausch", desc: "Style-Wechsel für 3 Runden! Männer: Cap, Uhr, Krawatte oder Gürtel tauschen. Frauen: Haarspange, Kette/Armband, Tuch oder Brille tauschen. Divers/Alle: Beliebiges Accessoire (Mütze, Brille, Armband, Schal) weitertauschen. Falls Kinder dabei sind (harmlos): Lustige Mütze, Cap, Haarreif oder Schal tauschen. Nichts dabei: 1 Schluck (TRINKEN)." },
                    { title: "💃 Kleidungswechsel: Party- & Flirt-Look", desc: "Zeit für einen neuen Look! Männer: Hemd etwas weiter aufknöpfen oder Ärmel hochkrempeln (oder Krawatte/Shirt locker stylen). Frauen: Schulterfrei stylen, Top/Cardigan neu kombinieren oder Schal/Tuch locker binden. Divers/Alle: Outfit bewusst frech, lässig oder extravagant umstylen (z. B. Ärmel hoch, Jacke über die Schulter). Falls Kinder dabei sind (harmlos): Coolen Superhelden- oder Model-Look aus Jacke, Schal oder Cap basteln. Verweigern: 2 Schlucke (TRINKEN)." },
                    { title: "🔄 Kleidungswechsel: Kompletter Doppel-Tausch", desc: "Tauscht 2 Teile gleichzeitig mit einer Person eurer Wahl! Männer: Z. B. Pullover + Cap/Socken tauschen. Frauen: Z. B. Jacke/Cardigan + Haarband/Schal tauschen. Divers/Alle: Beliebige 2 harmlose Kleidungsstücke oder Accessoires (Pulli, Socken, Uhr, Mütze) tauschen. Falls Kinder dabei sind (harmlos): Mütze + Jacke oder 2 bunte Socken/Accessoires tauschen. Passt niemand: 2 Schlucke (TRINKEN)." }
                ],
                xmasWheelSectors: [
                    { title: "🎄 [TRINKEN] Glühwein-Schluck", desc: "TRINKEN: Alle nehmen einen großen Schluck – wer keinen Glühwein hat, nimmt sein eigenes Getränk." },
                    { title: "🎅 Ho-Ho-Ho Runde", desc: "Alle sagen laut und übertrieben „Ho-Ho-Ho!“ und trinken danach einen Schluck (TRINKEN)." },
                    { title: "🦌 Rentier-Hüpfen 20 Sek.", desc: "Alle hüpfen 20 Sekunden wie Rentiere (Hände als Geweih am Kopf). Wer aufhört: 1 Schluck (TRINKEN)." },
                    { title: "🎁 Wichtel-Tausch", desc: "Jeder zeigt auf eine andere Person und „verschenkt“ virtuell einen Schluck – die Person trinkt (TRINKEN)." },
                    { title: "🍪 Plätzchen-Pantomime", desc: "Alle machen 15 Sekunden die Geste „Plätzchen essen“ – wer lacht: 1 Schluck (TRINKEN)." },
                    { title: "❄️ Schneeball-Geste", desc: "Alle werfen 10 Sekunden imaginäre Schneebälle aufeinander. Danach gemeinsamer Prosit-Schluck." },
                    { title: "🔔 Glocken-Klingeln", desc: "Alle klatschen 15 Sekunden im Glocken-Rhythmus. Wer falsch klatscht: 1 Schluck (TRINKEN)." },
                    { title: "🌟 Stern-Stand 15 Sek.", desc: "Alle stehen 15 Sekunden mit ausgestreckten Armen (Stern-Pose). Wer absinkt: 1 Schluck (TRINKEN)." },
                    { title: "🎄 Tannenbaum-Pose", desc: "Alle stehen 20 Sekunden steif wie ein Tannenbaum (Arme eng am Körper). Wer zuckt: 1 Schluck." },
                    { title: "🎅 Weihnachtsmann-Bauch", desc: "Alle streicheln 15 Sekunden den eigenen Bauch und sagen „Ho-Ho-Ho“. Wer lacht: 1 Schluck." },
                    { title: "🦌 Geweih-Halt 20 Sek.", desc: "Hände als Geweih am Kopf 20 Sekunden halten – nicht runternehmen. Wer abbricht: 1 Schluck (TRINKEN)." },
                    { title: "🎁 Stille Wichtel 2 Züge", desc: "Niemand darf die nächsten 2 Spieler-Züge sprechen. Nur Nicken und Wichtel-Gesten." },
                    { title: "❄️ Schneesturm-Schweigen", desc: "2 Runden lang möglichst leise und „eingefroren“ – keine lauten Geräusche." },
                    { title: "🍻 [TRINKEN] Weihnachts-Prosit", desc: "TRINKEN: Alle stoßen an und trinken gemeinsam einen normalen Schluck – „Frohe Weihnachten!“." },
                    { title: "🍻 [TRINKEN] Doppel-Glühwein", desc: "TRINKEN: Jeder vergibt 2 Schlucke an eine andere Person – die muss trinken." },
                    { title: "💧 [TRINKEN] Weihnachts-Wasser-Ersatz", desc: "TRINKEN: Wer kein alkoholisches Getränk hat, trinkt ein Glas Wasser auf Ex." },
                    { title: "⏱️ 12 Kniebeugen (Advent)", desc: "Alle machen sofort 12 Kniebeugen (wie die 12 Tage Weihnachten)." },
                    { title: "🦵 Einbein-Engel 15 Sek.", desc: "15 Sekunden auf einem Bein stehen (Engel-Pose). Gleichgewicht verloren: 1 Schluck (TRINKEN)." }
                ],
                silvesterWheelSectors: [
                    { title: "🥂 [TRINKEN] Silvester-Anstoßen", desc: "TRINKEN: Alle stoßen gemeinsam auf das neue Jahr an und nehmen einen großen Schluck!" },
                    { title: "🎆 Countdown 10-0", desc: "Alle zählen zusammen laut von 10 bis 0 herunter und rufen „Frohes Neues!“ – danach 1 Schluck (TRINKEN)." },
                    { title: "🍾 Korken-Knall-Geste", desc: "Alle machen 10 Sekunden lang den „Korken knallen“-Sound nach – wer lacht: 1 Schluck (TRINKEN)." },
                    { title: "🎇 Wunderkerzen-Tanz 15 Sek.", desc: "Alle wedeln 15 Sekunden lang wie mit Wunderkerzen durch die Luft. Wer aufhört: 1 Schluck (TRINKEN)." },
                    { title: "🎉 Konfetti-Regen-Hüpfen", desc: "Alle hüpfen 20 Sekunden lang wie bei einem Konfetti-Regen. Wer früher stoppt: 1 Schluck (TRINKEN)." },
                    { title: "🕛 Mitternachts-Stille", desc: "2 Runden lang wie kurz vor Mitternacht – niemand darf sprechen, nur Gesten erlaubt." },
                    { title: "🥂 [TRINKEN] Doppel-Prosit 2027", desc: "TRINKEN: Jeder vergibt 2 Schlucke an eine andere Person – die Person muss trinken." },
                    { title: "💧 [TRINKEN] Mitternachts-Wasser", desc: "TRINKEN: Wer kein alkoholisches Getränk hat, trinkt ein Glas Wasser auf Ex." },
                    { title: "🎊 Glücksbringer-Tausch", desc: "Alle tauschen die Sitzplätze oder drehen sich einmal im Kreis. Langsamster: 1 Schluck (TRINKEN)." },
                    { title: "🧨 Raketen-Start 15 Sek.", desc: "Alle gehen in die Hocke und springen nach 5 Sekunden wie eine Rakete hoch. Spätzünder: 1 Schluck." },
                    { title: "🍸 [TRINKEN] Silvester-Drink (schwache Hand)", desc: "TRINKEN: Alle nehmen in dieser Runde ihren nächsten Schluck nur mit der schwächeren Hand." },
                    { title: "🪩 Neujahrs-Pose 20 Sek.", desc: "Alle halten 20 Sekunden lang ihre beste Party-Pose eingefroren. Wer wackelt: 1 Schluck (TRINKEN)." }
                ],
                lobbyModeLabel: "🎭 Spielmodus / Altersgruppe:",
                modeOptAdult: "🎉 Partymodus (Erwachsene 18+)",
                modeOptKids: "🧸 Kinder- & Familienmodus (ab 6 Jahren · ohne Alkohol & 18+)",
                modeHintAdult: "Partymodus: Klassische Regeln für Erwachsene (18+, Party- & Flirt-Aufgaben).",
                modeHintKids: "Kinder- & Familienmodus: 100 % jugendfrei, ohne Alkohol & ohne 18+-Inhalte – spannend für mehrere Geräte aus der Ferne & lokal (Pass & Play)!",
                lobbyWaitModeLabel: "Spielmodus ändern:",
                modeBadgeAdult: "🎉 Partymodus (18+)",
                modeBadgeKids: "🧸 Kinder- & Familienmodus (FSK 0)",
                kidsTitle: "Wahrheit oder Pflicht – Kinder & Familie 🧸🎉",
                kidsSubtitle: "Stellt euch abwechselnd spannende Fragen oder Aufgaben (lokal oder über mehrere Geräte) – danach dreht sich das bunte Glücksrad!",
                kidsEmergencyDesc: "Wer kurz zur Toilette muss oder aufgibt, setzt diese Runde fair aus!",
                kidsLeakBtn: "🚽 Ich musste auf Toilette / Aufgeben",
                kidsSafetyHint: "🧸 Kindermodus: Bitte nur freundliche, altersgerechte Fragen & Aufgaben ohne Alkohol oder 18+-Inhalte stellen.",
                taskIdeaBtn: "💡 Zufalls-Idee",
                kidsTaskBlocked: "🧸 Im Kinder- & Familienmodus sind nur freundliche, alkoholfreie und jugendfreie Fragen & Aufgaben erlaubt!",
                kidsToiletLabel: "💧 Pipi-Pause / Toilette",
                kidsToiletShort: "Pipi-Pause",
                kidsThirstShort: "Durst (Wasser/Saft)",
                kidsWheelSectors: [
                    { title: "💧 Wasser- oder Saft-Pause", desc: "Alle trinken gemeinsam ein halbes Glas Wasser, Saft oder Schorle – Prost auf die ganze Runde!" },
                    { title: "🐸 Frosch-Hüpfen 20 Sek.", desc: "Alle hüpfen 20 Sekunden wie fröhliche Frösche auf der Stelle und machen laut „Quak! Quak!“." },
                    { title: "🤖 Roboter-Stimme 2 Runden", desc: "Alle sprechen (oder schreiben im Chat mit *BEEP-BOOP*) die nächsten 2 Züge lang wie ein lustiger Roboter!" },
                    { title: "🤫 Mäuschen-Still 2 Runden", desc: "Alle sind für 2 Züge mucksmäuschenstill – nur Nicken, Grinsen, Gesten oder stumme Emojis im Chat erlaubt!" },
                    { title: "🦩 Flamingo-Stand 20 Sek.", desc: "Alle stehen 20 Sekunden wie ein Flamingo auf einem Bein. Wer zuerst wackelt, macht eine lustige Grimasse!" },
                    { title: "🦁 Tiergeräusche-Chor", desc: "Jeder sucht sich ein Lieblingstier aus und macht es 10 Sekunden lang richtig laut nach – oder schreibt den Tierlaut in den Chat!" },
                    { title: "🧦 Kleidungswechsel: Bunte Socken & Schuhe", desc: "Für alle (lokal & auf mehreren Geräten): Zieht zwei verschiedene Socken an oder tauscht Hausschuhe links/rechts (wer im selben Raum ist, darf auch eine Socke tauschen)!" },
                    { title: "🧥 Kleidungswechsel: Pulli oder Jacke verkehrt herum", desc: "Für Kinder & Erwachsene (alle Geschlechter): Zieht für 2 Runden einen Pullover, Hoodie oder eine Jacke andersherum oder mit hochgekrempelten Ärmeln an!" },
                    { title: "🧢 Kleidungswechsel: Lustige Kopfbedeckung", desc: "Setzt eine Mütze, Cap verkehrt herum, Sonnenbrille, Haarreif oder einen Schal auf – wer im selben Raum sitzt, darf auch miteinander tauschen!" },
                    { title: "🦸 Kleidungswechsel: Superhelden-Umhang", desc: "Bindet eine Jacke, ein Tuch oder einen Pulli kurz wie ein cooles Superhelden-Cape um und ruft (oder postet im Chat) euren Superhelden-Namen!" },
                    { title: "⭐ Komplimente-Runde", desc: "Jeder gibt dem nächsten Spieler in der Runde (im Raum oder über den Live-Chat) ein richtig nettes, ehrliches Kompliment!" },
                    { title: "💃 Freeze-Tanz 20 Sek.", desc: "Alle tanzen 15 Sekunden wild und frieren dann bei „Stopp!“ 5 Sekunden wie eine Statue ein!" },
                    { title: "👅 Zungenbrecher-Challenge", desc: "Alle sagen 3× schnell hintereinander: „Fischers Fritz fischt frische Fische!“ – wer sich verhaspelt, lacht laut mit!" },
                    { title: "🏃 10 Hampelmänner", desc: "Alle machen gemeinsam 10 flotte Hampelmänner und zählen laut mit (oder posten danach „✅ 10!“ im Chat)!" },
                    { title: "🔄 Plätze tauschen / Dreh-Sprint!", desc: "Wer im selben Raum sitzt, tauscht blitzschnell die Plätze – wer auf einem eigenen Gerät spielt, steht auf, dreht sich 1× im Kreis und setzt sich wieder!" },
                    { title: "😜 Grimassen-Wettbewerb 10 Sek.", desc: "Alle machen 10 Sekunden lang ihr allerlustigstes Fisch- oder Monster-Gesicht – und geben ihrer Grimasse danach einen witzigen Namen!" },
                    { title: "👏 Rhythmus-Klatschen", desc: "Der aktive Spieler klatscht einen kurzen Rhythmus vor (oder gibt ihn per Chat mit 👏-Symbolen vor) und alle anderen machen ihn nach!" },
                    { title: "🐢 Zeitlupen-Runde", desc: "Alle bewegen sich für 20 Sekunden nur noch in extrem langsamer Zeitlupe wie eine Schnecke!" },
                    { title: "🎨 Farben-Jagd", desc: "Alle suchen in 15 Sekunden etwas Blaues oder Grünes in ihrem Zimmer und halten es hoch oder nennen es blitzschnell im Live-Chat!" },
                    { title: "🎶 Lieblingslied-Konzert 10 Sek.", desc: "Jeder summt oder singt 10 Sekunden lang fröhlich die Melodie seines Lieblingslieds (oder postet den Songtitel im Chat)!" },
                    { title: "🙈 Blinzeln verboten 15 Sek.", desc: "Alle starren 15 Sekunden lang geradeaus auf einen Punkt und versuchen nicht zu blinzeln und nicht zu lachen!" },
                    { title: "🖐️ High-Five-Welle", desc: "Alle geben sich reihum ein dickes High-Five – oder klatschen einmal fröhlich in die Luft und schicken ein 🖐️ in den Chat!" },
                    { title: "👟 Zehenspitzen-Balance", desc: "Alle stellen sich 15 Sekunden lang auf die Zehenspitzen und strecken die Arme ganz hoch zur Decke!" },
                    { title: "🌈 Lieblings-Erinnerung", desc: "Jeder erzählt (oder schreibt im Live-Chat) in einem kurzen Satz, was diese Woche bisher am schönsten oder lustigsten war!" },
                    { title: "🚀 Raketenstart-Sprung", desc: "Alle gehen in die Hocke, zählen zusammen von 5 bis 0 runter und springen bei „Start!“ wie eine Rakete in die Luft!" },
                    { title: "🏴‍☠️ Piraten-Kapitän 2 Runden", desc: "Alle halten 2 Züge lang ein imaginäres Fernrohr ans Auge und starten jeden Satz oder Chat-Spruch mit „Ahoi!“!" },
                    { title: "🎸 Luftgitarren-Solo 15 Sek.", desc: "Alle schnappen sich eine unsichtbare E-Gitarre und rocken 15 Sekunden lang auf ihrem Platz das wildeste Konzert des Jahres!" },
                    { title: "🎒 Gegenstand-Sprint 20 Sek.", desc: "Alle sprinten los und holen innerhalb von 20 Sekunden etwas Weiches oder Glänzendes aus ihrem Zimmer (und zeigen oder beschreiben es)!" },
                    { title: "🎭 3-Sekunden-Gefühl", desc: "Auf „3!“ zeigen alle gleichzeitig 5 Sekunden lang ihr bestes „MEGA ÜBERRASCHT“-Gesicht und danach ihr stolzestes „CHAMPION“-Grinsen!" },
                    { title: "🎈 Unsichtbarer Luftballon 15 Sek.", desc: "Alle halten 15 Sekunden lang einen imaginären Luftballon mit Händen, Ellenbogen oder Kopf in der Luft – er darf nicht auf den Boden fallen!" },
                    { title: "🪞 Spiegel-Challenge 15 Sek.", desc: "Der aktive Spieler macht 15 Sekunden lang witzige Zeitlupen-Bewegungen vor – alle anderen machen sie zeitgleich nach!" },
                    { title: "📦 Unsichtbare-Box-Pantomime", desc: "Alle tun 15 Sekunden lang so, als wären sie in einer unsichtbaren Zauberbox und müssten die geheime Tür ertasten!" },
                    { title: "🦖 Dino-Stampfen 15 Sek.", desc: "Alle verwandeln sich 15 Sekunden lang in einen freundlichen T-Rex mit kurzen Ärmchen und stampfen fröhlich auf der Stelle!" },
                    { title: "📸 Superhelden-Standbild", desc: "Bei „3!“ frieren alle 10 Sekunden lang in ihrer coolsten Superhelden- oder Detektiv-Pose ein – wer zuerst wackelt, macht ein Dino-Brüllen!" },
                    { title: "🌟 Turbo-Lob-Runde", desc: "Jeder schreibt im Live-Chat (oder sagt laut) eine Sache, die jemand anderes aus der Runde heute besonders lustig oder toll gemacht hat!" },
                    { title: "🐌 Zungenbrecher-Duell", desc: "Alle sagen gleichzeitig 3× schnell „Schnecken erschrecken, wenn Schnecken an Schnecken schlecken“ – wer stolpert, macht ein fröhliches „Miau!“" }
                ],
                kidsXmasWheelSectors: [
                    { title: "☕ Kakao- oder Kinderpunsch-Pause", desc: "Alle trinken einen großen Schluck Kakao, warmen Apfelsaft oder Wasser – „Frohe Weihnachten!“" },
                    { title: "🦌 Rentier-Hüpfen 20 Sek.", desc: "Alle hüpfen 20 Sekunden wie Rentiere (Hände als Geweih am Kopf)!" },
                    { title: "🍪 Plätzchen-Pantomime", desc: "Alle tun 15 Sekunden so, als würden sie riesige Weihnachtsplätzchen backen und naschen!" },
                    { title: "❄️ Schneeball-Schlacht (ohne Schnee)", desc: "Alle werfen 10 Sekunden lang imaginäre Schneebälle durch die Luft (oder schicken ❄️ in den Live-Chat)!" },
                    { title: "🎄 Tannenbaum-Pose 15 Sek.", desc: "Alle stehen 15 Sekunden lang kerzengerade wie ein geschmückter Weihnachtsbaum!" },
                    { title: "🎅 Weihnachtsmann-Lachen", desc: "Alle streicheln sich den Bauch und rufen fröhlich „Ho-Ho-Ho!“" },
                    { title: "🔔 Glocken-Klatschen", desc: "Alle klatschen 15 Sekunden lang im fröhlichen Glöckchen-Takt!" },
                    { title: "🎁 Stille Wichtel 2 Züge", desc: "Alle schleichen 2 Züge lang leise wie kleine Wichtel und kommunizieren nur mit Gesten oder Emojis!" },
                    { title: "🛷 Schlitten-Turbo 15 Sek.", desc: "Alle setzen sich hin, halten imaginäre Rentier-Zügel und lenken 15 Sekunden lang einen wilden Weihnachtsschlitten durch Kurven!" },
                    { title: "⛄ Schneemann-Schmelzen", desc: "Alle stehen groß wie ein Schneemann und „schmelzen“ in 10 Sekunden gaaanz langsam bis auf den Boden zusammen!" },
                    { title: "🎁 Geschenkpapier-Rascheln", desc: "Alle flüstern 15 Sekunden lang mit schnellen Händen „Ritsch-ratsch-raschel!“, als würden sie blitzschnell 10 Weihnachtsgeschenke einpacken!" },
                    { title: "🧦 Geschenk-Auspack-Pantomime", desc: "Alle spielen 15 Sekunden lang Pantomime, als würden sie das riesigste, überraschendste Weihnachtsgeschenk der Welt auspacken!" }
                ],
                kidsSilvesterWheelSectors: [
                    { title: "🧃 Kindersekt- & Saft-Prost", desc: "Alle stoßen mit Wasser, Saft oder Kinderbrause an und rufen „Frohes Neues Jahr!“" },
                    { title: "🎆 Raketen-Countdown 5–0", desc: "Alle zählen laut 5-4-3-2-1-0 und springen wie eine Silvesterrakete in die Luft!" },
                    { title: "🎇 Wunderkerzen-Tanz 15 Sek.", desc: "Alle malen 15 Sekunden mit den Fingern funkelnde Sterne in die Luft!" },
                    { title: "🎉 Konfetti-Hüpfen 20 Sek.", desc: "Alle hüpfen 20 Sekunden lang fröhlich wie bunter Konfetti-Regen!" },
                    { title: "🕺 Neujahrs-Statue 15 Sek.", desc: "Alle frieren 15 Sekunden lang in ihrer coolsten Superhelden- oder Party-Pose ein!" },
                    { title: "🎊 Glücks-Wunsch-Runde", desc: "Jeder nennt (oder postet im Chat) eine Sache, auf die er sich im neuen Jahr besonders freut!" },
                    { title: "🤫 Sekunden-Stille vor Mitternacht", desc: "Alle sind 15 Sekunden ganz still und zählen danach gemeinsam laut bis 3!" },
                    { title: "🔄 Glücksbringer-Drehung", desc: "Wer im selben Raum ist, tauscht schnell die Plätze – auf eigenen Geräten dreht sich jeder 1× mit Glücks-Wink um sich selbst!" },
                    { title: "🍀 Glücks-Emoji-Feuerwerk", desc: "Alle schicken gleichzeitig ihre 3 Lieblings-Party-Emojis in den Live-Chat (oder rufen 3 Glücksworte)!" },
                    { title: "🎺 Party-Tröten-Chor", desc: "Alle machen 10 Sekunden lang mit den Händen eine imaginäre Party-Tröte und summen laut „Törööö!“!" },
                    { title: "🌟 Neujahrs-Superkraft", desc: "Jeder sagt in einem kurzen Satz, welches lustige Mini-Ziel oder welche Superkraft er sich für das neue Jahr wünscht!" },
                    { title: "🕛 Zeitlupen-Countdown", desc: "Alle zählen von 5 bis 0 in extrem langsamer Zeitlupe rückwärts und machen am Ende eine stumme Konfetti-Explosion!" }
                ],
                kidsTruthIdeas: [
                    "Welches ist dein absolutes Lieblingstier und warum?",
                    "Was war der lustigste Traum, an den du dich erinnern kannst?",
                    "Welche Superkraft hättest du gern für einen Tag?",
                    "Was ist dein Lieblingsessen – und was magst du gar nicht?",
                    "Über welchen Witz oder welches Missgeschick musstest du zuletzt richtig lachen?",
                    "Welcher Film, welche Serie oder welches Spiel gefällt dir gerade am besten?",
                    "Was war das mutigste, was du je gemacht hast?",
                    "Wenn du ein eigenes Baumhaus oder Zimmer zaubern könntest: Was wäre darin?",
                    "Welches Geräusch kannst du richtig gut nachmachen?",
                    "Was möchtest du unbedingt noch lernen oder ausprobieren?",
                    "Wer aus der Runde bringt dich am schnellsten zum Lachen?",
                    "Lieber Sommer mit Eis oder Winter mit Schnee – warum?",
                    "Welches Lied hörst du gerade am liebsten?",
                    "Was war das coolste Geschenk, das du je bekommen hast?",
                    "Wenn du für einen Tag unsichtbar wärst, was für einen harmlosen Streich würdest du spielen?",
                    "Wenn Tiere sprechen könnten: Mit welchem Tier würdest du zuerst quatschen und worüber?",
                    "Welche verrückte Eis-Sorte würdest du erfinden, wenn du eine eigene Eisdiele hättest?",
                    "Welcher Gegenstand liegt gerade direkt in deiner Nähe und welche geheime Superkraft könnte er haben?",
                    "In welche Buch-, Film- oder Spielwelt würdest du für ein Wochenende reisen wollen?",
                    "Was war die lustigste Verwechslung oder das witzigste Missverständnis, das dir je passiert ist?",
                    "Wenn du eine eigene Schulfach-Stunde erfinden dürftest: Was würden alle dort lernen?",
                    "Welchen lustigen Spitznamen hättest du dir als kleiner Superheld gegeben?",
                    "Wenn du ab heute nur noch auf einem ganz ungewöhnlichen Gefährt (z. B. Riesenente oder Raketen-Roller) fahren dürftest – welches wäre es?",
                    "Was ist deine beste Ausrede, wenn du eigentlich schon schlafen solltest, aber noch wach bist?",
                    "Welche drei Dinge würdest du auf eine einsame Abenteuer-Insel mitnehmen?",
                    "Welches Emoji aus dem Chat passt heute am besten zu deiner Laune – und warum?",
                    "Wenn du ein Zauber-Haustier (z. B. Mini-Drache oder sprechender Hamster) haben könntest: Wie würde es heißen?",
                    "Was war der spannendste Ausflug oder Urlaub, an den du dich erinnerst?",
                    "Welche Sache konntest du früher gar nicht und kannst sie jetzt richtig gut?",
                    "Wenn du eine Zeitmaschine für genau einen Tag hättest: Vergangenheit oder Zukunft – und wohin?",
                    "Welches Geheimversteck in deinem Zuhause ist das beste (ohne es für immer zu verraten)?",
                    "Was ist die seltsamste Essens-Kombination, die du richtig lecker findest?",
                    "Welches Lied oder Geräusch bringt dich sofort zum Tanzen oder Grinsen?",
                    "Wenn du eine eigene Achterbahn bauen könntest: Wie heißt sie und was passiert beim Looping?",
                    "Wovor hattest du früher mal Respekt und findest es heute gar nicht mehr schlimm?",
                    "Welche Aufgabe in der Schule oder zu Hause würdest du am liebsten von einem freundlichen Roboter erledigen lassen?",
                    "Wenn du mit einer Person aus dieser Runde für einen Tag tauschen müsstest: Was würdest du als Erstes ausprobieren?",
                    "Was war das Netteste, das jemand diese Woche für dich getan hat?",
                    "Welches Abenteuer willst du diesen Monat unbedingt noch erleben?",
                    "Wenn du eine eigene TV-Show oder einen Podcast mit der Runde starten würdest: Worum ginge es?"
                ],
                kidsDareIdeas: [
                    "Mache 10 Sekunden lang das Geräusch deines Lieblingstiers!",
                    "Hüpfe 15 Sekunden lang auf einem Bein auf der Stelle!",
                    "Sprich bis zu deinem nächsten Zug wie ein lustiger Roboter!",
                    "Ziehe deinen Pullover, Hoodie oder deine Cap für 2 Runden verkehrt herum an!",
                    "Mache deine lustigste Grimasse und halte sie 5 Sekunden!",
                    "Tanze 15 Sekunden lang wie ein watschelnder Pinguin!",
                    "Sage drei Mal schnell hintereinander: „Blaukraut bleibt Blaukraut!“",
                    "Mach einen fröhlichen Sieger-Jubel mit beiden Armen in der Luft und schicke allen einen High-Five-Gruß im Chat!",
                    "Mache 10 Hampelmänner und zähle laut rückwärts von 10 bis 1!",
                    "Erfinde in 10 Sekunden einen superheldenmäßigen Team-Schlachtruf mit deinem Namen und sag (oder schreib) ihn laut!",
                    "Balanciere einen Löffel, ein Kissen oder ein Kuscheltier 10 Sekunden auf dem Kopf oder Arm!",
                    "Ziehe zwei verschiedene Socken oder eine lustige Mütze/Sonnenbrille für 2 Runden an (lokal darfst du auch mit jemandem tauschen)!",
                    "Spiele 15 Sekunden lang stumm Pantomime wie dein Lieblingstier auf Futtersuche – ganz ohne ein Wort zu sagen!",
                    "Flüstere deinen nächsten Satz so geheimnisvoll wie ein echter Meister-Detektiv!",
                    "Klatsche 10 Sekunden lang einen richtig fröhlichen Party-Rhythmus mit Händen und Oberschenkeln, als wärst du ein Schlagzeuger!",
                    "Hole in 20 Sekunden den buntesten Gegenstand in deiner Nähe und beschreibe oder zeige ihn der Runde!",
                    "Erfinde in 15 Sekunden eine ultrakurze 1-Satz-Abenteuergeschichte mit dir als Kapitän eines fliegenden Betts!",
                    "Erfinde in 10 Sekunden eine geheime Superhelden-Begrüßung samt Heldennamen!",
                    "Halte 15 Sekunden lang die Balance auf einem Bein und buchstabiere dabei deinen Namen rückwärts!",
                    "Sprich deinen nächsten Satz, als wärst du ein extrem aufgeregter Sportkommentator beim Finale!",
                    "Suche in deinem Zimmer etwas, das mit dem ersten Buchstaben deines Namens beginnt, und nenne oder zeige es!",
                    "Mache 10 Sekunden lang eine Zeitlupen-Wiederholung, wie du ein riesiges Eis vor dem Umfallen rettest!",
                    "Schreibe jedem in der Runde eine super nette 1-Satz-Nachricht oder ein passendes Kompliment-Emoji in den Chat!",
                    "Stelle 15 Sekunden lang ein bekanntes Fahrzeug (z. B. Rakete, Bagger, Feuerwehr) nur mit Geräuschen und Händen dar!",
                    "Zähle in einem Atemzug so weit hoch, wie du kannst – oder tippe in 10 Sekunden möglichst viele Tier-Emojis in den Chat!",
                    "Stelle dich 15 Sekunden lang wie ein stolzer Seemann aufs Deck eines schwankenden Schiffs und halte tapfer die Balance!",
                    "Drehe dich 3× vorsichtig auf der Stelle und stehe danach 5 Sekunden kerzengerade wie eine Statue!",
                    "Verwandle ein Kissen, eine Decke oder eine Jacke für 1 Runde in eine königliche Krone oder ein Umhang-Outfit!",
                    "Lache 5 Sekunden lang wie ein freundlicher Bösewicht („Muahaha!“) und danach 5 Sekunden wie ein kichernder Kobold!",
                    "Nenne innerhalb von 10 Sekunden 5 Dinge in der Farbe Rot, die du gerade siehst!",
                    "Beantworte die nächste Frage oder Nachricht von jemandem nur mit genau 3 Wörtern!",
                    "Halte 15 Sekunden lang eine unsichtbare schwere Schatzkiste hoch und zeige im Gesicht, wie schwer sie ist!",
                    "Erfinde eine total alberne Zauberspruch-Formel aus 3 Fantasiewörtern und sprich sie mit magischer Handbewegung aus!",
                    "Mach 10 Sekunden lang einen „Moonwalk“ oder Roboter-Tanz durch dein Zimmer (oder auf der Stelle)!",
                    "Finde in 15 Sekunden etwas Rundes in deiner Reichweite und tu so, als wäre es das wertvollste Artefakt der Welt!",
                    "Sprich bis zu deinem nächsten Zug ohne den Buchstaben „E“ (nur einen kurzen Satz – und wenn es klappt, jubeln alle)!",
                    "Gib einen spannenden Wetterbericht aus deinem Zimmer („Heute 90 % Chance auf Kissen-Lawinen!“)!",
                    "Klopfe 3 verschiedene Geheim-Rhythmen auf den Tisch oder in die Hände – die Runde sucht den coolsten aus!",
                    "Stehe auf, mache 5 Zeitlupen-Astronautenschritte auf dem Mond und setze dich danach mit einem stolzen Salut wieder hin!",
                    "Schreibe in 15 Sekunden einen 3-Wort-Slogan für unser Team-Spiel heute in den Live-Chat!"
                ],

            },
            en: {
                authTitle: "User Account & Vibe",
                authDesc: "Log in to use your XP, coins and the shop!",
                labelEmail: "Email Address:",
                labelUsername: "Username:",
                labelPass: "Password:",
                authUsernamePlaceholder: "Your Player Name",
                authPasswordPlaceholder: "Your secure password",
                btnRegister: "Register",
                btnLogin: "Log In",
                btnForgotPass: "Forgot password?",
                forgotTitle: "🔑 Reset Password",
                forgotDesc: "Enter your email address and we will send you a 6-digit reset code.",
                forgotEmailLabel: "Email Address:",
                forgotEmailPlaceholder: "name@example.com",
                forgotSendBtn: "Send reset code",
                forgotSendingBtn: "Sending code…",
                forgotHaveCodeBtn: "I already have a code",
                forgotStep2Hint: "Check your inbox (and spam) and enter the 6-digit code along with your new password.",
                forgotCodeLabel: "6-digit code:",
                forgotResetBtn: "Save new password",
                forgotResettingBtn: "Saving…",
                forgotResendBtn: "Resend code",
                forgotBackBtn: "Back",
                forgotCloseBtn: "Close",
                forgotErrEmail: "Please enter a valid email address.",
                forgotErrCode: "Please enter the 6-digit code.",
                forgotCodeSent: "If an account exists for this email, a 6-digit code has been sent.",
                forgotRateLimit: "Please wait 60 seconds before requesting a new code.",
                forgotResetSuccess: "Password reset! You can now log in.",
                forgotErrGeneric: "Password reset failed.",
                shopHead: "🛒 Vibe Shop",
                shopTabEmotes: "Profile Emojis",
                shopTabAccessories: "Accessories",
                shopTabJokers: "Jokers",
                shopTabThemes: "Themes",
                coinsText: "Coins",
                badgesHead: "🏆 Your Badges & Trophies",
                statsHead: "📊 Your Statistics",
                statLevel: "Level",
                statXp: "XP",
                statCoins: "Coins",
                statMonthly: "This month",
                statStreak: "Daily Streak",
                statTruth: "Truths",
                statDare: "Dares",
                statTotal: "Total tasks",
                statJokersUsed: "Jokers used",
                statJokersSkipUsed: "Skip jokers used",
                statJokersForceUsed: "Force jokers used",
                statBadges: "Badges",
                statItems: "Items",
                statThemes: "Themes",
                btnProfile: "👤 Profile",
                profileTitle: "👤 Profile & Statistics",
                profileStatsHead: "📊 Statistics",
                profileAveragesHead: "📈 Your Averages",
                statAvgPlay: "Avg play time",
                statAvgPlayDay: "Avg play time / day",
                statAvgXpSession: "Avg XP / session",
                statAvgXpDay: "Avg XP / day",
                statAvgCoinsSession: "Avg coins / session",
                statAvgCoinsDay: "Avg coins / day",
                statAvgCoinsMonth: "Avg coins / month",
                statAvgTasksSession: "Avg tasks / session",
                statAvgTasksDay: "Avg tasks / day",
                statTruthDareRatio: "Truth / Dare",
                recapTitle: "📅 Recap & Averages",
                recapAvgHead: "📈 Your averages in this period",
                recapCloseBtn: "Close",
                recapEyebrowMonth: "Monthly Recap",
                recapEyebrowYear: "Yearly Recap",
                recapSubCurrent: "Current period – tracked live.",
                recapSubClosed: "Completed period.",
                recapEmptyHint: "No recorded play activity for this period yet.",
                recapTotalXp: "XP earned",
                recapTotalCoins: "Coins earned",
                recapTotalTasks: "Total tasks",
                recapTotalPlay: "Play time",
                recapTotalSessions: "Sessions",
                recapActiveDays: "Active days",
                recapBestStreak: "Best streak",
                recapJokersUsed: "Jokers used",
                recapAvgXpDay: "Avg XP / active day",
                recapAvgCoinsDay: "Avg coins / active day",
                recapAvgTasksDay: "Avg tasks / active day",
                recapAvgPlayDay: "Avg play time / active day",
                recapAvgXpSession: "Avg XP / session",
                recapAvgCoinsSession: "Avg coins / session",
                recapAvgTasksSession: "Avg tasks / session",
                recapAvgCoinsMonth: "Avg coins / month",
                profileBadgesHead: "🏆 Badges & Trophies",
                profileClose: "Close",
                accessoriesHead: "🛍️ Avatar Accessories",
                itemCrown: "Crown",
                itemGlasses: "Sunglasses",
                itemHat: "Party Hat",
                itemBeard: "Mustache",
                itemSparkles: "Sparkles",
                itemHeadphones: "Headphones",
                itemUnicorn: "Unicorn",
                itemCap: "Cap",
                itemButterfly: "Butterfly",
                itemDiamond: "Diamond",
                itemRainbow: "Rainbow",
                itemStar: "Star",
                itemMask: "Mask",
                itemFlower: "Flower",
                itemFlame: "Flame",
                itemCool: "Glasses",
                itemMoon: "Moon",
                itemClover: "Clover",
                itemTarget: "Target",
                itemPizza: "Pizza",
                itemGamepad: "Controller",
                itemRocket: "Rocket",
                itemDragon: "Dragon",
                itemIcecream: "Ice Cream",
                itemTrophy: "Trophy",
                profileEmotesHead: "🙂 Profile Emojis",
                profileEmotesDesc: "Buy emojis and select them as your profile avatar emoji – not as decoration!",
                jokersHead: "🃏 Jokers",
                jokersDesc: "Buy jokers to skip tasks or force other players to skip. Consumable – used up after one use!",
                jokerSkipName: "Skip Joker",
                jokerSkipDesc: "Skip your own task",
                jokerForceName: "Force-Skip Joker",
                jokerForceDesc: "Force the current player to skip",
                jokerSkipPackName: "Skip Pack",
                jokerSkipPackDesc: "3 Skip Jokers (cheaper)",
                jokerForcePackName: "Force Pack",
                jokerForcePackDesc: "2 Force-Skip Jokers",
                jokerSkipBtnText: "Skip task",
                jokerForceBtnText: "Force player skip",
                themeCyberpunk: "Cyberpunk",
                themeRetro: "Retro-Pixel",
                themeParty: "Party Neon",
                themeOcean: "Ocean Wave",
                themeSunset: "Sunset Glow",
                themeForest: "Forest Green",
                themeGalaxy: "Galaxy Night",
                themeCandy: "Candy Pop",
                themeMidnight: "Midnight",
                themeGold: "Golden Hour",
                themePikachuWarm: "Pikachu & Ash (Warm)",
                themePikachuRain: "Pikachu & Ash (Rain)",
                avatarEmoteLabel: "🙂 Choose your own emote / avatar",
                avatarEmotePick: "Choose emoji",
                emoteHappy: "Happy", emoteCool: "Cool", emoteExcited: "Excited", emoteParty: "Party", emoteCheeky: "Cheeky", emoteRobot: "Robot", emoteGhost: "Ghost", emoteCat: "Cat", emoteFox: "Fox", emoteFrog: "Frog", emoteSkull: "Skull", emoteFire: "Fire",
                buyEquipBtn: "Buy / Equip",
                themesHead: "🎨 Color Themes",
                themesDesc: "Unlock themes, equip them, or switch back to the default.",
                themeUseBtn: "Equip",
                themeEquippedBtn: "Equipped",
                themeDefaultBtn: "Default background",
                themeDefaultActive: "Default active",
                themeUnequipBtn: "Unequip (default)",
                themeResetHint: "Unequip purchased theme and use default:",
                unlockBtn: "Unlock",
                lbTitle: "🏆 Ranking",
                lbDesc: "Players with the most coins:",
                lbGlobalTitle: "🌍 All-time ranking – total coins",
                lbMonthlyTitle: "📅 Monthly ranking – coins this month",
                lbCoins: "Coins",
                lbLoading: "Loading leaderboard …",
                lbError: "Could not load the leaderboard.",
                btnLogout: "Logout",
                btnDeleteAccount: "Delete Account",
                deleteAccountWarning: "⚠️ Warning: Deleting your account is permanent. XP, coins, badges, streaks and shop items will be lost and cannot be restored.",
                
                msgNoPermission: "No permission.",
                msgNotLoggedIn: "Please log in first.",
                msgLoginFirst: "Please log in first.",
                msgErrorGeneric: "Something went wrong. Please try again.",
                msgErrorDelete: "Could not delete.",
                msgErrorSend: "Could not send.",
                msgErrorLoad: "Could not load.",
                msgNeedEmailName: "Please enter email or name.",
                msgAlreadyFriends: "You are already friends.",
                msgRequestSent: "Request already sent.",
                msgFriendRequestOk: "Friend request sent.",
                msgNowFriends: "You are now friends.",
                msgNotEnoughCoins: "Not enough coins.",
                msgNeedText: "Please enter a message.",
                msgFeedbackOk: "Feedback sent. Thank you!",
                msgFbFilterBug: "Bugs",
                msgFbFilterIdea: "Suggestions",
                msgFbFilterOpen: "Open",
                msgFbFilterInProgress: "🛠️ In Progress",
                msgFbFilterResolved: "✅ Resolved",
                fbStatusOpen: "Open",
                fbStatusInProgress: "🛠️ In Progress",
                fbStatusResolved: "✅ Resolved",
                fbMarkOpen: "Open",
                fbMarkInProgress: "🛠️ In Progress",
                fbMarkResolved: "✅ Resolved",
                myFbHead: "📬 My Feedback & Status",
                myFbEmpty: "You haven't submitted any feedback yet.",
                fbNotifTitle: "🛠️ Feedback in progress",
                fbNotifBody: "We are now working on your feedback:",
                fbStatusUpdatedToast: "Feedback status updated.",
                msgNoFeedback: "No feedback yet.",
                msgNoFeedbackFilter: "No feedback in this filter.",
                msgLoadingFeedback: "Loading feedback…",
                msgChatBlocked: "Message blocked: insults are not allowed.",
                msgNoActiveLobby: "No active lobby.",
                msgNoActiveRound: "No round in progress.",
                msgConfirmEndRound: "End the current round? Everyone will return to the lobby (nobody will be kicked).",
                alertDeleteOwnConfirm: "Do you really want to permanently delete your account?\n\nAll your data (XP, coins, badges, friends, …) will be deleted. This action cannot be undone.",
                alertDeleteOwnSuccess: "Your account has been successfully deleted.",
                alertDeleteOwnError: "Error deleting the account. Please try again later.",
                alertDeleteAdminConfirm: "Really delete this user?",
                btnClose: "Close",
                hudStreakText: "Streak",
                hudCoinsText: "Coins",
                hudJokersText: "Joker",
                miniTitle: "⏱️ Wait Mini: Reaction Blitz",
                miniDesc: "When the button turns green – tap!",
                miniReady: "Tap to start",
                miniWait: "Wait…",
                miniGo: "NOW!",
                miniEarly: "Too early! Try again",
                miniResult: "Reaction: {ms} ms",
                miniBest: "Best: {ms} ms",
                miniAgain: "Play again",
                btnShop: "🛒 Shop",
                btnAdmin: "🛡️ Admin",
                btnLeaderboard: "🏆 Ranking",
                btnFriends: "👥 Friends",
                btnPlayers: "🌐 Players",
                btnFeedback: "📝 Feedback",
                opTitle: "🌐 Online Players & Invites",
                opDesc: "See who is online and invite players to your lobby!",
                opClose: "Close",
                friendsTitle: "👥 Friends",
                friendsListTab: "Friend List",
                friendsReqTab: "Requests",
                friendsAddTab: "Add Friend",
                friendsListDesc: "Your friends – online status & lobby invite",
                friendsReqDesc: "Incoming friend requests",
                friendsAddDesc: "Search friend by email or name",
                friendSearchPlaceholder: "Email or display name...",
                friendSearchBtn: "Search & Send Request",
                friendsCloseBtn: "Close",
                privateLobbyHint: "🔑 Create a private lobby and share the code with friends – or join with a code.",
                lobbyCodeJoinLabel: "Join with code",
                lookingToggleLabel: "🔍 Looking for players (publicly visible)",
                chatHead: "💬 Live Chat",
                buyJokerBtn: "Buy",
                buyJokerBtnPlus: "Buy (+{n})",
                unlockEmoteBtn: "Unlock",
                equippedBtn: "Equipped",
                hostBtnPrivate: "Create Lobby (Host) 🏠",
                lbTabGlobal: "🌍 Global",
                lbTabFriends: "👥 Friends",
                lbMetricTotal: "💰 Total",
                lbMetricMonthly: "📅 Month",
                lbMetricLevel: "⭐ Level",
                lbLevelTitle: "Level ranking (by XP)",
                lbLevelUnit: "Level",
                lbXpHint: "XP",
                lbClose: "Close",
                langLabelText: "Language",
                xmasCountdownLabel: "Until Christmas Eve",
                xmasCountdownToday: "Christmas Eve is today! 🎄",
                xmasCountdownDays: "{n} days",
                xmasCountdownDay: "1 day",
                xmasCountdownTz: "Based on German time (Europe/Berlin)",
                xmasCountdownUnitDays: "d",
                xmasCountdownUnitHours: "h",
                xmasCountdownUnitMins: "m",
                xmasCountdownUnitSecs: "s",
                xmasGreeting: "Merry Christmas & have a cozy round!",
                xmasTitle: "Truth or Dare – Christmas Edition 🎄",
                xmasSubtitle: "Take turns with Truth or Dare – with a little Christmas magic. After each round the wheel spins!",
                xmasLobbyHint: "🔑 Create a private Christmas lobby and share the code with friends – or join with a code.",
                xmasSetupHead: "🎄 Christmas Lobby",
                heiligabendGreeting: "🎄 Merry Christmas Eve! Active today: 2x XP, +5 bonus coins & special gift!",
                heiligabendBarBtn: "🎁 View Christmas Eve Special",
                heiligabendEyebrow: "🎄 TODAY ONLY · 24 DEC 2026",
                heiligabendTitle: "Merry Christmas Eve! ✨",
                heiligabendDesc: "Only today on Christmas Eve, a festive special bundle awaits you – plus double XP and +5 bonus coins per task all day!",
                heiligabendBadgeLabel: "Exclusive Badge: Christmas Eve 2026",
                heiligabendBonusHint: "⚡ Christmas Eve Bonus: Today you earn 2x XP & +5 bonus coins per task plus +50 XP on the wheel!",
                heiligabendConfirmBtn: "Claim Christmas Eve Gift 🎁",
                heiligabendClaimedBtn: "✅ Christmas Eve gift already claimed",
                heiligabendCloseBtn: "Later",
                heiligabendSuccessToast: "🎄 +150 XP, +100 Coins, +2 Jokers & Christmas Eve Badge unlocked!",
                silvesterCountdownLabel: "Until New Year 2027",
                silvesterCountdownNewYearLabel: "New Year 2027",
                silvesterCountdownToday: "Happy New Year 2027! 🎆🥂",
                silvesterCountdownGreeting: "Countdown to New Year 2027! 🎆",
                silvesterGreeting: "New Year's Eve Edition – ready for the countdown! 🥂",
                silvesterTitle: "Truth or Dare – New Year's Eve Edition 🎆",
                silvesterSubtitle: "Take turns with Truth or Dare – with New Year's Eve vibes & countdown. After each round the wheel spins!",
                silvesterLobbyHint: "🥂 Create a private New Year's lobby and share the code with friends – or join with a code.",
                silvesterSetupHead: "🎆 New Year's Lobby",
                snowToggleOn: "❄ Snow on",
                snowToggleOff: "❄ Snow off",
                silvesterToggleOn: "🎆 Fireworks on",
                silvesterToggleOff: "🎆 Fireworks off",
                settingsHead: "⚙️ Settings",
                settingsDesc: "Look, snow/fireworks & password",
                settingsXmasHint: "Snow only during the Christmas season (background until 28 Dec).",
                settingsSilvesterHint: "New Year's Eve effects from 29 Dec 2026 to 1 Jan 2027 (back to default on 2 Jan 2027).",
                pwChangeHead: "🔑 Change password",
                pwCurrentLabel: "Current password:",
                pwCurrentPlaceholder: "Current password",
                pwNewLabel: "New password (min. 6 chars):",
                pwNewPlaceholder: "New password",
                pwConfirmLabel: "Confirm new password:",
                pwConfirmPlaceholder: "Repeat new password",
                pwShowLabel: "Show passwords",
                pwSaveBtn: "Save password",
                pwSavingBtn: "Saving…",
                pwErrEmpty: "Please fill in all three password fields.",
                pwErrTooShort: "The new password must be at least 6 characters long.",
                pwErrMismatch: "The new passwords do not match.",
                pwErrSame: "The new password must differ from your current password.",
                pwErrWrongCurrent: "Your current password is incorrect.",
                pwErrGeneric: "Could not change password.",
                pwSuccess: "Password changed successfully!",
                rateGameTitle: "⭐ Rate the game",
                rateGameDesc: "How do you like Truth or Dare? (1–5 stars)",
                rateGameSend: "Submit rating",
                rateGameThanks: "Thanks for your rating!",
                rateGameNeedStars: "Please choose 1 to 5 stars.",
                rateGameAlready: "You already rated the game. Thanks!",
                rateGameAvg: "Average",
                rateGameAvgEmpty: "No ratings yet",
                rateGameAvgLine: "Community: {avg} ★ ({n})",
                xmasShopBanner: "🎄 Christmas emojis – only until 28 Dec 2026!",
                xmasShopEnded: "Christmas offer ended",
                silvesterShopBanner: "🎆 New Year's emojis – only from 29 Dec 2026 to 1 Jan 2027!",
                fbOptRating: "⭐ Rate the game",
                title: "Truth or Dare Party Game 🍻🚻",
                subtitle: "Take turns playing truth or dare. After every full round, the wheel spins!",
                setupHead: "Online Lobby",
                hostBtn: "🏠 Create Lobby (Host)",
                hostLookingBtn: "🏠 Create lobby & look for players",
                findPlayersBtn: "🔍 Looking for players – open rounds",
                findTitle: "🔍 Looking for players",
                findDesc: "Open lobbies that still need players – tap Join!",
                findRefresh: "🔄 Refresh",
                findCreate: "🏠 Host yourself",
                lobbyCodeInputPlaceholder: "Enter lobby code...",
                joinBtn: "🚀 Join lobby",
                lobbyCodeTitle: "Lobby Code: ",
                shareCode: "Share this code with your friends!",
                copyCodeBtn: "📋 Copy code",
                copyCodeDone: "✅ Copied!",
                copyCodeFail: "Copy failed",
                startBtn: "Start Game! 🔥",
                clientWaitMsg: "Connected to lobby! Waiting for host...",
                leaveBtn: "🚪 Leave Lobby",
                turnTitle: "Current Turn: ",
                choiceLabel: "What do you choose?",
                optTruth: "Truth (+XP / +4 Coins)",
                optDare: "Dare (+XP / +8 Coins)",
                selectBtn: "Select 🎲",
                sendTaskBtn: "Send to player 🚀",
                taskInputPlaceholder: "Type your question or dare here...",
                answerLabel: "Your Answer:",
                answerPlaceholder: "Type your answer here...",
                submitAnswerBtn: "✅ Submit Answer",
                dareDoneBtn: "✅ Dare completed & confirm!",
                doneHead: "🎉 Done!",
                nextTurnBtn: "✅ I confirm",
                waitingOther: "Waiting for other players to confirm...",
                waitingOtherRound: "Waiting for confirmations from other players...",
                wheelHead: "🎡 WHEEL MODE: Everyone acts!",
                wheelDesc: "Everyone played truth or dare. Now the wheel spins for everyone!",
                wheelReady: "Wheel ready!",
                wheelResultBadge: "RESULT!",
                spinBtn: "Spin the wheel now 🎡",
                wheelSpinningBtn: "🎡 Wheel spinning automatically...",
                wheelRoundFinishedBtn: "🎡 Round finished",
                nextRoundBtn: "➡️ Next Round!",
                wheelNextConfirmedBtn: "✅ Confirmed (Waiting for players…)",
                chatPlaceholder: "Type a message...",
                chatSend: "Send",
                chatToLabel: "To:",
                chatToAll: "🌐 Everyone (public)",
                chatPrivateTo: "🔒 Private to",
                chatPrivateFrom: "🔒 Private from",
                chatPrivateSelf: "🔒 You →",
                emergencyDesc: "Anyone who caves or leaks loses immediately!",
                leakBtn: "🚨 I leaked / had to pee (Lost!)",
                adminKickBtn: "🛡️ Kick player (Admin)",
                fbTitle: "📝 Report Bug & Feedback",
                fbDesc: "Found a bug or have a suggestion? Send feedback – or message me on Discord!",
                footerDiscord: "Open profile",
                footerDiscordHint: "Questions? Message me on Discord.",
                discordCardTitle: "Discord Support",
                discordCardSub: "Questions about the game? Message me on Discord.",
                discordCardHint: 'Status updates automatically. <span class="ds-online">Green = online</span> · <span class="ds-idle">Yellow = idle</span> · <span class="ds-dnd">Red = do not disturb</span> · <span class="ds-offline">Gray = offline</span>.',
                presenceHead: "🟢 Online status",
                presenceDesc: "Your status is shown live. With “Do not disturb”, others cannot send you game invites. Offline appears immediately when you close the app.",
                presenceLegend: '<span class="ds-online">Green = online</span> · <span class="ds-idle">Yellow = idle</span> · <span class="ds-dnd">Red = do not disturb</span> · <span class="ds-offline">Gray = offline</span>',
                presenceOnline: "Online",
                presenceAway: "Idle",
                presenceDnd: "Do not disturb",
                presenceOffline: "Offline",
                presenceHintOnline: "Online – others can see and invite you.",
                presenceHintAway: "Idle – invites are still allowed.",
                presenceHintDnd: "You will not receive game invites while Do not disturb is active.",
                presenceHintOffline: "You appear offline to others (even if the app is open).",
                alertInviteDnd: "This player does not want to be disturbed.",
                alertInviteOffline: "This player is offline.",
                fbDiscordLink: "Open profile",
                fbTypeLabel: "Feedback Type:",
                fbOptBug: "🐛 Bug / Technical Issue",
                fbOptImp: "💡 Suggestion / Improvement",
                fbMsgLabel: "Your Message:",
                fbPlaceholder: "Describe the bug or your idea...",
                fbDiagHint: "Error and system reports are automatically attached for fast analysis.",
                fbSendBtn: "Send Feedback",
                fbCloseBtn: "Close",
                inviteTitle: "📬 Game Invite!",
                inviteAcceptBtn: "Accept ✅",
                inviteRejectBtn: "Decline ❌",
                adminTitle: "🛡️ Admin Panel",
                adminDesc: "Manage users and feedback.",
                adminUsersHead: "👥 Users:",
                adminFbHead: "📥 Feedback:",
                adminWarnBtn: "Warn",
                adminBanBtn: "Ban",
                adminUnbanBtn: "Unban",
                adminBannedLabel: "BANNED",
                adminWarnsLabel: "Warnings",
                adminIpLabel: "IP",
                adminSameIpLabel: "Same IP",
                adminNoIp: "no IP",
                adminWarnPrompt: "Warning reason (optional):",
                adminBanPrompt: "Ban reason:",
                adminBanTitle: "🚫 Ban player",
                adminBanHint: "Please provide a clear reason. The banned player will see this reason and can reference it in their appeal.",
                adminBanReasonLabel: "Ban reason (required, min. 5 characters):",
                adminBanReasonPlaceholder: "Why is this player being banned?",
                adminBanReasonRequired: "Please enter a meaningful ban reason (at least 5 characters).",
                adminBanConfirmBtn: "Confirm ban",
                adminBanCancelBtn: "Cancel",
                adminBanPresets: ["Insults / disrespect", "Harassment of players", "Spam / advertising", "Cheating / manipulation", "Inappropriate behavior"],
                adminBanConfirm: "Really ban this player? Their IP will also be blocked (no new accounts).",
                adminUnbanConfirm: "Lift ban and IP block for this player?",
                adminWarnSuccess: "Warning saved.",
                adminBanSuccess: "Player has been banned.",
                adminUnbanSuccess: "Ban has been lifted.",
                adminActionError: "Action failed.",
                adminBanIpHint: "Also block IP (default: yes)",
                reportBtn: "🚩 Report",
                reportTitle: "🚩 Report player",
                reportReasonLabel: "Reason",
                reportDetailsLabel: "Additional details (optional)",
                reportDetailsPlaceholder: "What happened exactly? (optional)",
                reportQuestionnaireHead: "Quick report questionnaire",
                reportSelectPrompt: "— Please select —",
                reportQuestionnaireMissing: "Please answer all required questions in the questionnaire first.",
                reportSummaryTitle: "Questionnaire",
                reportAdditionalDetails: "Additional details",
                reportSubmit: "Report",
                reportCancel: "Cancel",
                reportSuccess: "Report sent. Thank you!",
                reportFail: "Report failed.",
                reportReasonHarassment: "Harassment / insults",
                reportReasonCheating: "Cheating / manipulation",
                reportReasonSpam: "Spam / ads",
                reportReasonInappropriate: "Inappropriate behavior",
                reportReasonOther: "Other",
                
                adminTabApplications: "📋 Applications",
                adminApplicationsHead: "📋 Admin applications",
                adminApplicationsDesc: "Voting lasts 3 days or until all Admins/Masters have voted. Master vote counts double.",
                adminAppApprove: "Approve",
                adminAppReject: "Reject",
                adminAppNoOpen: "No open applications.",
                adminAppVotePromptTitle: "📋 Admin application – please vote",
                adminAppVotePromptDesc: "Open applications need your vote. Deadline: 3 days or until everyone has voted.",
                adminApplyBtn: "📋 Apply as Admin",
                adminApplyTitle: "📋 Apply as Admin",
                adminApplyDesc: "Answer the questions. Admins and Masters will vote (max. 3 days).",
                adminApplySuccess: "Application submitted. Decision follows after voting.",
                adminApplyFail: "Application failed.",
                adminApplyNeedAnswers: "Please answer all questions and accept the rules.",
                aaQ1: "1. Why do you want to become an Admin?",
                aaQ2: "2. How long have you been playing / how many games?",
                aaQ3: "3. Experience with moderation or community management?",
                aaQ4: "4. How would you handle a toxic player?",
                aaQ5: "5. Availability (hours per week)?",
                aaQ6: "I accept the rules and will treat moderation data confidentially.",
appealTitle: "⚖️ File an appeal",
                appealDesc: "Your account is banned. You can file an appeal. Admins and Masters will vote.",
                appealMsgLabel: "Your statement",
                appealMsgPlaceholder: "Why should the ban be lifted? (min. 10 characters)",
                appealSubmit: "Submit appeal",
                appealCancel: "Close",
                appealSuccess: "Appeal submitted. A decision will follow after voting.",
                appealFail: "Appeal failed.",
                appealBanReason: "Ban reason:",
                appealNoReason: "No reason recorded",
                appealUseReasonBtn: "📋 Include reason in appeal",
                appealStatementPrefix: "My statement:",
                adminTabReports: "🚩 Reports",
                adminTabAppeals: "⚖️ Appeals",
                adminReportsHead: "🚩 Player reports",
                adminReportsDesc: "Accounts reported by players.",
                adminAppealsHead: "⚖️ Ban appeals",
                adminAppealsDesc: "Vote: unban or keep banned (Master vote counts double; decision at weight 2).",
                adminAppealVoteUnban: "✅ Unban",
                adminAppealVoteKeep: "🚫 Keep banned",
                adminAppealOpen: "Open",
                adminAppealResolvedUnban: "Unbanned",
                adminAppealResolvedKeep: "Ban kept",
                adminAppealVotes: "Votes",
                adminAppealNoOpen: "No open appeals.",
                adminReportResolve: "Done",
                adminReportNoOpen: "No open reports.",
                adminAppealPollQuestion: "Should this account be unbanned?",
                adminAppealDeadline: "Deadline: 1 day",
                adminAppealRemaining: "Remaining",
                adminAppealExpired: "Expired – ban stays",
                adminAppealVotePromptTitle: "⚖️ Appeal – please vote",
                adminAppealVotePromptDesc: "Open ban appeals need your vote. Voting is open for 1 day after submission.",
                adminAppealVoteLater: "Later",
                adminAppealVoteNeeded: "You have not voted yet.",
                adminCloseBtn: "Close",
                footerRules: "Rules",
                footerImprint: "Imprint",
                footerPrivacy: "Privacy Policy",
                footerAverages: "Averages",
                alertEmailNamePass: "Please enter email, username and password!",
                alertRegistered: "Successfully registered!",
                alertAccountExists: "This account already exists! Please login.",
                alertNoAccount: "Incorrect login details or account not found!",
                alertNameCode: "Please enter lobby code!",
                alertTask: "Please enter a task!",
                alertAnswer: "Please answer the question!",
                alertFeedbackEmpty: "Please enter a message.",
                alertFeedbackSuccess: "Feedback sent. Thank you!",
                alertNoPermission: "Access denied / Not authorized!",
                alertNeedLobbyHost: "You must first create a lobby (Host) to invite someone!",
                alertInviteSent: "Invite sent! 🚀",
                alertInviteError: "Error sending invite.",
                spectateBtn: "Join as Spectator (Admin/Master) 👁️",
                spectatorBadge: "👁️ SPECTATOR",
                spectator: "Spectator",
                lastOnline: "Last online: ",
                onlineNow: "Online now",
                neverOnline: "Never online",
                justNow: "Just now",
                statusPanelTitle: "📊 Player Status",
                statusSettingsBtn: "⚙️ Set Status",
                statusSettingsTitle: "⚙️ Set my status",
                statusSettingsDesc: "Adjust your current values – they are sent live to the lobby.",
                statusSettingsClose: "Close",
                toiletLabel: "💧 Bladder fill / Pee",
                hornyLabel: "🔥 Horny Level",
                alcoholLabel: "🍺 Alcohol Level",
                thirstLabel: "💧 Thirst",
                energyLabel: "😴 Tiredness",
                toiletShort: "Bladder/Pee",
                hornyShort: "Horny",
                alcoholShort: "Alcohol",
                thirstShort: "Thirst",
                energyShort: "Tiredness",
                wheelSectors: [
                    { title: "🍻 [DRINK] 500 ml chug", desc: "DRINK: Everyone immediately drinks about 500 ml (half a liter) of their beverage – ideally in one go." },
                    { title: "🍻 [DRINK] Big sip", desc: "DRINK: Everyone takes one clearly big sip (at least 3 seconds on the glass)." },
                    { title: "🍻 [DRINK] Give 2 sips", desc: "DRINK: Everyone picks another person and gives them 2 sips – that person must drink." },
                    { title: "💧 [DRINK] Water glass chug", desc: "DRINK: Everyone finishes a full glass of water (or non-alcoholic drink) with as little pause as possible." },
                    { title: "💧 [DRINK] Water substitute", desc: "DRINK: Anyone without an alcoholic drink must chug a glass of water instead." },
                    { title: "🍻 [DRINK] Cheers round", desc: "DRINK: Everyone clinks glasses and takes one normal sip together." },
                    { title: "🍻 [DRINK] Weak-hand sip", desc: "DRINK: Everyone takes a sip using only their non-dominant hand." },
                    { title: "🚫 Bathroom ban 3 rounds", desc: "No bathroom for the next 3 wheel rounds / turns. (Stay fair – use the leak button in a real emergency.)" },
                    { title: "🤫 Silence for 2 turns", desc: "No one may speak for the next 2 player turns. Nodding/gestures only." },
                    { title: "🤫 Quiet for 2 turns", desc: "No loud sounds, no loud laughing – stay as quiet as possible for 2 turns." },
                    { title: "⚡ Bladder press 30 sec", desc: "Everyone places a flat hand on the lower belly and presses lightly for 30 seconds – stand or sit still." },
                    { title: "⚡ Bladder press 45 sec", desc: "Same as bladder press, but 45 seconds. If you stop early: take one sip (DRINK)." },
                    { title: "⏱️ Hop 30 seconds", desc: "Everyone hops in place for 30 seconds (small hops are fine)." },
                    { title: "🏋️ 15 squats", desc: "Everyone immediately does 15 slow, proper squats." },
                    { title: "⏱️ 30 sec plank", desc: "Everyone holds a forearm plank for 30 seconds. Stop early: 1 sip (DRINK)." },
                    { title: "🦵 One-leg stand 20 sec", desc: "Everyone stands on one leg for 20 seconds (side of choice). Lose balance: 1 sip (DRINK)." },
                    { title: "🔄 Swap seats", desc: "Everyone stands up briefly and switches to a different seat/position." },
                    { title: "🎯 Finger-to-forehead 15 sec", desc: "Hold your index finger to your forehead for 15 seconds without laughing – if you laugh: 1 sip (DRINK)." },
                    { title: "🔥 Eye contact 15 sec", desc: "Everyone picks someone across from them (or on screen) and holds intense, seductive eye contact for 15 seconds without laughing. First to look away: 1 sip (DRINK)." },
                    { title: "💋 Blow-a-kiss round", desc: "Everyone looks at the person they find most attractive right now and blows them a slow, cheeky kiss. Chicken out: 2 sips (DRINK)." },
                    { title: "🔥 Flirty compliment", desc: "Everyone gives another player of their choice a genuine, slightly spicy/flirty compliment with a seductive look. Refuse: 2 sips (DRINK)." },
                    { title: "❤️ Neck or collarbone trace 15 sec", desc: "Everyone slowly traces their fingertips along their own neck or collarbone for 15 seconds (or lets a consenting neighbor trace their wrist). Anyone who laughs: 1 sip (DRINK)." },
                    { title: "🌶️ Confession: Last spicy thought", desc: "Everyone shares in one sentence the last time they felt super horny or what instantly turns them on. Want to skip: 2 sips (DRINK)." },
                    { title: "🔥 Lip-bite challenge 15 sec", desc: "Everyone slowly bites their lower lip for 15 seconds and gives their best “I want you” look. First to grin or laugh: 1 sip (DRINK)." },
                    { title: "💘 Flirt pick", desc: "On 3, everyone points at the player in the group they would most likely flirt or make out with tonight. Everyone pointed at takes 1 sip (DRINK)." },
                    { title: "🔥 [DRINK] Horny check", desc: "DRINK: Everyone whose Horny Level in the status panel (or in real life!) is over 30% takes 2 sips – everyone else takes 1 sip." },
                    { title: "💃 Slow-motion body roll 15 sec", desc: "Everyone stands up (or leans forward) and does a slow, exaggeratedly sexy 15-second body roll. Skip it: 2 sips (DRINK)." },
                    { title: "🔥 Seductive whisper", desc: "Everyone whispers a cheeky, flirty line (e.g. “Come a little closer…”) into the mic or to their neighbor in their softest or deepest voice. Skip: 1 sip (DRINK)." },
                    { title: "👕 Loosen a layer (For everyone)", desc: "Pick your matching option! Men: unbutton a shirt button or take off a jacket/sweater. Women: take off a cardigan/accessory or let your hair down. Non-binary/All: loosen or remove a watch, hoodie, belt, or socks. If kids are playing (harmless): take off a hat, scarf, or heavy jacket. Otherwise: 1 sip (DRINK)." },
                    { title: "🔥 [DRINK] Secret turn-on", desc: "DRINK: Everyone names one thing that instantly makes them weak in the knees (e.g. a deep voice, neck kisses, eye contact) – or takes 2 big sips instead." },
                    { title: "👕 Outfit swap: Top / Shirt switch", desc: "Swap or switch your top for 2 turns! Men: trade a T-shirt/shirt with another player or wear it inside out. Women: switch or trade a top, blouse, or cardigan. Non-binary/All: swap a hoodie, sweater, or tee with someone or wear it backwards. If kids are playing (harmless): put a sweater or jacket on backwards or swap jackets. Skip: 2 sips (DRINK)." },
                    { title: "🧦 Outfit swap: Socks & shoes mix", desc: "Switch things up below! Men: take off one sock or swap left/right with someone. Women: switch shoes/slippers or swap one sock. Non-binary/All: rock mismatched socks or trade footwear. If kids are playing (harmless): swap colorful socks or put slippers on the opposite feet. Skip: 1 sip (DRINK)." },
                    { title: "🧥 Outfit swap: Jacket & hoodie trade", desc: "Swap your outer layer! Men: trade a jacket, blazer, or hoodie with the person on your left. Women: trade a cardigan, blazer, or cozy sweater with someone. Non-binary/All: pass around and swap an outer layer (hoodie, vest, scarf). If kids are playing (harmless): swap a cozy sweater or jacket with someone in the group. No extra layer: 1 sip (DRINK)." },
                    { title: "🧢 Outfit swap: Hat, scarf & accessory switch", desc: "Style switch for 3 turns! Men: trade a cap, watch, tie, or belt. Women: trade a hair clip, necklace/bracelet, scarf, or sunglasses. Non-binary/All: swap any accessory (beanie, glasses, wristband, scarf). If kids are playing (harmless): swap a fun hat, cap, headband, or scarf. Nothing to swap: 1 sip (DRINK)." },
                    { title: "💃 Outfit twist: Party & flirty restyle", desc: "Time for a fresh look! Men: roll up your sleeves, loosen your collar, or restyle your shirt/tie. Women: try an off-shoulder styling, restyle a top/jacket, or re-tie a scarf. Non-binary/All: give your outfit a bold, cheeky, or runway twist (sleeves rolled, jacket draped over shoulders). If kids are playing (harmless): create a fun superhero or fashion-show look using a jacket, scarf, or cap. Skip: 2 sips (DRINK)." },
                    { title: "🔄 Outfit swap: Double-item switch", desc: "Swap 2 items at once with a player of your choice! Men: e.g., swap a sweater + cap/socks. Women: e.g., swap a jacket/cardigan + headband/scarf. Non-binary/All: trade any 2 harmless clothing items or accessories (hoodie, socks, watch, beanie). If kids are playing (harmless): swap a beanie + jacket or 2 fun socks/accessories. Can't swap: 2 sips (DRINK)." }
                ],
                xmasWheelSectors: [
                    { title: "🎄 [DRINK] Mulled-wine sip", desc: "DRINK: Everyone takes a big sip – if you have no mulled wine, use your own drink." },
                    { title: "🎅 Ho-Ho-Ho round", desc: "Everyone says a loud, exaggerated “Ho-Ho-Ho!” then takes one sip (DRINK)." },
                    { title: "🦌 Reindeer hop 20 sec", desc: "Everyone hops like reindeer for 20 seconds (hands as antlers). Stop early: 1 sip (DRINK)." },
                    { title: "🎁 Secret-Santa gift", desc: "Everyone points at someone else and “gifts” them a sip – that person drinks (DRINK)." },
                    { title: "🍪 Cookie pantomime", desc: "Everyone mimes eating cookies for 15 seconds – if you laugh: 1 sip (DRINK)." },
                    { title: "❄️ Snowball gesture", desc: "Everyone throws imaginary snowballs for 10 seconds. Then a shared cheers sip." },
                    { title: "🔔 Bell clapping", desc: "Everyone claps in a bell rhythm for 15 seconds. Wrong rhythm: 1 sip (DRINK)." },
                    { title: "🌟 Star pose 15 sec", desc: "Everyone stands 15 seconds with arms out (star pose). Drop arms: 1 sip (DRINK)." },
                    { title: "🎄 Christmas-tree pose", desc: "Everyone stands stiff like a tree for 20 seconds (arms tight). Move: 1 sip." },
                    { title: "🎅 Santa belly", desc: "Everyone rubs their belly 15 seconds and says “Ho-Ho-Ho”. Laugh: 1 sip." },
                    { title: "🦌 Antlers 20 sec", desc: "Hands as antlers on your head for 20 seconds – don’t lower them. Stop early: 1 sip (DRINK)." },
                    { title: "🎁 Silent elves 2 turns", desc: "No speaking for the next 2 player turns. Nodding and elf gestures only." },
                    { title: "❄️ Snowstorm silence", desc: "Stay as quiet and “frozen” as possible for 2 turns – no loud sounds." },
                    { title: "🍻 [DRINK] Christmas cheers", desc: "DRINK: Everyone clinks and takes one normal sip together – “Merry Christmas!”." },
                    { title: "🍻 [DRINK] Double mulled", desc: "DRINK: Everyone gives 2 sips to another person – they must drink." },
                    { title: "💧 [DRINK] Water substitute Xmas", desc: "DRINK: Anyone without an alcoholic drink chugs a glass of water." },
                    { title: "⏱️ 12 squats (Advent)", desc: "Everyone immediately does 12 squats (like the 12 days of Christmas)." },
                    { title: "🦵 One-leg angel 15 sec", desc: "Stand on one leg 15 seconds (angel pose). Lose balance: 1 sip (DRINK)." }
                ],
                silvesterWheelSectors: [
                    { title: "🥂 [DRINK] New Year's cheers", desc: "DRINK: Everyone clinks glasses for the New Year and takes a big sip together!" },
                    { title: "🎆 Countdown 10–0", desc: "Everyone counts down loudly from 10 to 0 and yells “Happy New Year!” – then 1 sip (DRINK)." },
                    { title: "🍾 Champagne-pop mime", desc: "Everyone mimics popping champagne for 10 seconds – if you laugh: 1 sip (DRINK)." },
                    { title: "🎇 Sparkler wave 15 sec", desc: "Everyone waves imaginary sparklers in the air for 15 seconds. Stop early: 1 sip (DRINK)." },
                    { title: "🎉 Confetti hop 20 sec", desc: "Everyone hops for 20 seconds like under a confetti shower. Stop early: 1 sip (DRINK)." },
                    { title: "🕛 Midnight silence", desc: "For 2 turns stay silent like the seconds before midnight – gestures only." },
                    { title: "🥂 [DRINK] Double toast 2027", desc: "DRINK: Everyone picks another player and gives them 2 sips – they must drink." },
                    { title: "💧 [DRINK] Midnight water", desc: "DRINK: Anyone without an alcoholic drink chugs a glass of water instead." },
                    { title: "🎊 Lucky charm swap", desc: "Everyone switches seats or spins around once. Slowest person: 1 sip (DRINK)." },
                    { title: "🧨 Rocket launch 15 sec", desc: "Everyone crouches and jumps up like a firework rocket after 5 seconds. Last to jump: 1 sip." },
                    { title: "🍸 [DRINK] Weak-hand NYE sip", desc: "DRINK: Everyone takes their next sip this round using only their non-dominant hand." },
                    { title: "🪩 New Year's freeze 20 sec", desc: "Everyone holds their best party pose frozen for 20 seconds. Move early: 1 sip (DRINK)." }
                ],
                lobbyModeLabel: "🎭 Game Mode / Age Group:",
                modeOptAdult: "🎉 Party Mode (Adults 18+)",
                modeOptKids: "🧸 Kids & Family Mode (Ages 6+ · no alcohol or 18+)",
                modeHintAdult: "Party Mode: Classic adult rules (18+, party & flirty tasks).",
                modeHintKids: "Kids & Family Mode: 100% family-friendly, zero alcohol & zero 18+ content – thrilling across multiple remote devices & locally (Pass & Play)!",
                lobbyWaitModeLabel: "Change game mode:",
                modeBadgeAdult: "🎉 Party Mode (18+)",
                modeBadgeKids: "🧸 Kids & Family Mode (All Ages)",
                kidsTitle: "Truth or Dare – Kids & Family 🧸🎉",
                kidsSubtitle: "Take turns asking fun questions or challenges (locally or across multiple devices) – then spin the colorful wheel together!",
                kidsEmergencyDesc: "Need a quick restroom break or want to skip out? Step out fairly for this round!",
                kidsLeakBtn: "🚽 Restroom break / Step out",
                kidsSafetyHint: "🧸 Kids Mode: Please only ask kind, age-appropriate questions & dares without alcohol or 18+ topics.",
                taskIdeaBtn: "💡 Random idea",
                kidsTaskBlocked: "🧸 In Kids & Family Mode, only friendly, alcohol-free and kid-safe questions & dares are allowed!",
                kidsToiletLabel: "💧 Restroom / Pee",
                kidsToiletShort: "Restroom",
                kidsThirstShort: "Thirst (Water/Juice)",
                kidsWheelSectors: [
                    { title: "💧 Water or juice break", desc: "Everyone drinks half a glass of water or juice together – cheers to the whole group!" },
                    { title: "🐸 Frog hops 20 sec", desc: "Everyone hops like happy frogs in place for 20 seconds and goes “Ribbit! Ribbit!”." },
                    { title: "🤖 Robot voice for 2 turns", desc: "Everyone talks (or types in chat with *BEEP-BOOP*) like a funny robot for the next 2 turns!" },
                    { title: "🤫 Quiet as a mouse for 2 turns", desc: "Stay silent like little mice for 2 turns – nodding, smiling, gestures, or silent chat emojis only!" },
                    { title: "🦩 Flamingo stand 20 sec", desc: "Everyone balances on one leg like a flamingo for 20 seconds. First to wobble pulls a silly face!" },
                    { title: "🦁 Animal sounds choir", desc: "Everyone picks their favorite animal and makes its sound loudly for 10 seconds – or types the sound in chat!" },
                    { title: "🧦 Outfit swap: Silly socks & shoes", desc: "For everyone (remote & local): wear two mismatched socks or swap slippers left/right (and if you're in the same room, you can trade one sock too)!" },
                    { title: "🧥 Outfit swap: Backwards sweater or jacket", desc: "For kids & adults (all genders): wear a sweater, hoodie, or jacket backwards or with rolled-up sleeves for 2 turns!" },
                    { title: "🧢 Outfit swap: Fun headwear twist", desc: "Put on a beanie, backwards cap, headband, sunglasses, or scarf – and if playing locally, trade with someone!" },
                    { title: "🦸 Outfit swap: Superhero cape", desc: "Tie a jacket, scarf, or sweater around your shoulders like a cool superhero cape and shout (or post in chat) your hero name!" },
                    { title: "⭐ Compliment circle", desc: "Everyone gives the next player in the turn list (in person or via live chat) a genuinely kind compliment!" },
                    { title: "💃 Freeze dance 20 sec", desc: "Everyone dances wildly for 15 seconds, then freezes like a statue for 5 seconds when someone yells “Freeze!”" },
                    { title: "👅 Tongue twister challenge", desc: "Everyone says “She sells seashells by the seashore” 3 times fast!" },
                    { title: "🏃 10 jumping jacks", desc: "Everyone does 10 energetic jumping jacks together and counts out loud (or posts “✅ 10!” in chat)!" },
                    { title: "🔄 Swap seats / Spin dash!", desc: "Playing locally? Quickly swap seats! Playing on separate devices? Stand up, spin around 360°, and sit back down!" },
                    { title: "😜 Silly face contest 10 sec", desc: "Everyone makes their funniest fish or monster face for 10 seconds – and gives their silly face a funny name!" },
                    { title: "👏 Rhythm clap", desc: "The active player claps a short rhythm (or sends a 👏 pattern in chat) and everyone else repeats it!" },
                    { title: "🐢 Slow-motion round", desc: "Everyone moves in super-slow motion like a turtle for 20 seconds!" },
                    { title: "🎨 Color hunt", desc: "Everyone has 15 seconds to find something blue or green in their room and hold it up or name it fast in live chat!" },
                    { title: "🎶 Favorite song concert 10 sec", desc: "Everyone happily hums or sings 10 seconds of their favorite song (or drops the song title in chat)!" },
                    { title: "🙈 No-blink challenge 15 sec", desc: "Everyone stares straight ahead at one spot for 15 seconds trying not to blink or laugh!" },
                    { title: "🖐️ High-five wave", desc: "Everyone gives each other a big high-five – or claps once into the air and drops a cheerful 🖐️ in live chat!" },
                    { title: "👟 Tiptoe reach", desc: "Everyone stands on tiptoes for 15 seconds reaching as high as they can!" },
                    { title: "🌈 Best moment share", desc: "Everyone shares (out loud or in live chat) in one short sentence the nicest or funniest thing from this week!" },
                    { title: "🚀 Rocket launch jump", desc: "Everyone crouches down, counts backward from 5 to 0 together, and blasts off into the air like a rocket on “Launch!”" },
                    { title: "🏴‍☠️ Pirate captain 2 turns", desc: "Everyone holds an imaginary pirate spyglass to one eye for 2 turns and starts every message or sentence with “Ahoy!”" },
                    { title: "🎸 Air guitar solo 15 sec", desc: "Everyone grabs an invisible electric guitar and rocks out for 15 seconds like headliners at the biggest concert ever!" },
                    { title: "🎒 Object sprint 20 sec", desc: "Everyone dashes to grab something soft or shiny in their room within 20 seconds and shows or describes it!" },
                    { title: "🎭 3-second emotion flip", desc: "On “3!”, everyone shows their best “MEGA SURPRISED” face for 5 seconds, then switches to their proudest “CHAMPION” grin!" },
                    { title: "🎈 Invisible balloon keep-up 15 sec", desc: "Everyone keeps an imaginary balloon in the air for 15 seconds using hands, elbows, or head—don't let it touch the floor!" },
                    { title: "🪞 Mirror challenge 15 sec", desc: "The active player does goofy slow-motion moves for 15 seconds – everyone else copies them live!" },
                    { title: "📦 Invisible box mime", desc: "Everyone mimes being trapped inside an invisible magic box for 15 seconds trying to find the secret door!" },
                    { title: "🦖 Dino stomp 15 sec", desc: "Everyone turns into a friendly T-Rex with tiny arms for 15 seconds and stomps happily in place!" },
                    { title: "📸 Superhero freeze frame", desc: "On “3!”, everyone freezes in their coolest superhero or detective pose for 10 seconds – first to wobble lets out a dinosaur roar!" },
                    { title: "🌟 Turbo shoutout chat", desc: "Everyone types in live chat (or says aloud) one awesome or funny thing another player did today!" },
                    { title: "🐌 Tongue-twister duel", desc: "Everyone says “Red lorry, yellow lorry” 3 times fast at once – anyone who trips up gives a happy “Meow!”" }
                ],
                kidsXmasWheelSectors: [
                    { title: "☕ Hot cocoa or apple cider break", desc: "Everyone takes a big sip of hot cocoa, apple juice, or water – “Merry Christmas!”" },
                    { title: "🦌 Reindeer hops 20 sec", desc: "Everyone hops like reindeer for 20 seconds (hands on head as antlers)!" },
                    { title: "🍪 Cookie baking mime", desc: "Everyone mimes baking and tasting giant Christmas cookies for 15 seconds!" },
                    { title: "❄️ Imaginary snowball fight", desc: "Everyone throws imaginary snowballs in the air for 10 seconds (or drops ❄️ in live chat)!" },
                    { title: "🎄 Christmas-tree pose 15 sec", desc: "Everyone stands tall and straight like a decorated Christmas tree for 15 seconds!" },
                    { title: "🎅 Santa belly laugh", desc: "Everyone rubs their belly and says a cheerful “Ho-Ho-Ho!”" },
                    { title: "🔔 Jingle-bell clap", desc: "Everyone claps to a happy jingle-bell beat for 15 seconds!" },
                    { title: "🎁 Quiet little elves 2 turns", desc: "Stay quiet like sneaking elves for 2 turns – gestures or emojis only!" },
                    { title: "🛷 Sleigh turbo steer 15 sec", desc: "Everyone sits down, grabs imaginary reindeer reins, and steers a zooming Christmas sleigh around sharp turns for 15 seconds!" },
                    { title: "⛄ Melting snowman", desc: "Everyone stands tall like a snowman and slowly “melts” all the way down to the floor over 10 seconds!" },
                    { title: "🎁 Gift-wrap rustle 15 sec", desc: "Everyone moves their hands fast for 15 seconds going “Snip-snap-rustle!” like wrapping 10 holiday presents at turbo speed!" },
                    { title: "🧦 Giant present unwrap", desc: "Everyone mimes unwrapping the biggest, most surprising holiday present in the world for 15 seconds!" }
                ],
                kidsSilvesterWheelSectors: [
                    { title: "🧃 Sparkling juice cheers", desc: "Everyone clinks glasses with water or sparkling juice and shouts “Happy New Year!”" },
                    { title: "🎆 Rocket countdown 5–0", desc: "Everyone counts down 5-4-3-2-1-0 and jumps up like a firework rocket!" },
                    { title: "🎇 Sparkler drawing 15 sec", desc: "Everyone draws sparkling stars in the air with their fingers for 15 seconds!" },
                    { title: "🎉 Confetti hops 20 sec", desc: "Everyone hops happily like falling confetti for 20 seconds!" },
                    { title: "🕺 New Year statue 15 sec", desc: "Everyone freezes in their coolest superhero or party pose for 15 seconds!" },
                    { title: "🎊 New Year wish round", desc: "Everyone names (or posts in chat) one fun thing they are excited about in the new year!" },
                    { title: "🤫 Quiet seconds before midnight", desc: "Stay super quiet for 15 seconds, then count to 3 together loudly!" },
                    { title: "🔄 Lucky charm spin", desc: "Playing locally? Swap seats fast! On separate devices? Spin around once and wave for good luck!" },
                    { title: "🍀 Lucky emoji fireworks", desc: "Everyone sends their 3 favorite party emojis in live chat at the same time (or shouts 3 lucky words)!" },
                    { title: "🎺 Party horn choir", desc: "Everyone holds an imaginary party horn for 10 seconds and blasts a cheerful “Toot-toot!”" },
                    { title: "🌟 New Year mini-superpower", desc: "Everyone shares in one sentence what fun goal or silly superpower they want for the new year!" },
                    { title: "🕛 Slow-motion countdown", desc: "Everyone counts backward from 5 to 0 in ultra-slow motion and finishes with a silent confetti burst!" }
                ],
                kidsTruthIdeas: [
                    "What is your absolute favorite animal and why?",
                    "What is the funniest dream you can remember?",
                    "Which superpower would you love to have for one day?",
                    "What is your favorite meal – and what food do you dislike?",
                    "What joke or funny moment made you laugh hardest recently?",
                    "Which movie, show, or game do you like best right now?",
                    "What is the bravest thing you have ever done?",
                    "If you could design your dream treehouse or room, what would be inside?",
                    "What sound effect can you imitate really well?",
                    "What is one skill or hobby you really want to learn?",
                    "Who in this group makes you laugh the fastest?",
                    "Summer with ice cream or winter with snow – which do you pick?",
                    "What song do you love listening to right now?",
                    "What is the coolest gift you have ever received?",
                    "If you were invisible for one day, what harmless prank would you pull?",
                    "If animals could talk, which animal would you chat with first and what would you ask?",
                    "What wacky ice cream flavor would you invent if you ran your own ice cream shop?",
                    "Look at the nearest object next to you—what secret superpower could it have?",
                    "Which book, movie, or video game world would you visit for one weekend?",
                    "What was the funniest mix-up or silly misunderstanding you ever had?",
                    "If you could invent a brand-new school class, what would everyone learn?",
                    "What funny superhero name would you have picked as a little kid?",
                    "If you could only travel on a weird vehicle (like a giant rubber duck or rocket scooter), what would you choose?",
                    "What is your funniest excuse when you are supposed to be asleep but are still wide awake?",
                    "What three things would you pack for an adventure island trip?",
                    "Which chat emoji matches your mood best today and why?",
                    "If you had a magical pet (like a mini dragon or talking hamster), what would you name it?",
                    "What is the most exciting trip or family adventure you remember?",
                    "What is something you couldn't do when you were younger that you are awesome at now?",
                    "If you had a time machine for one day—past or future, and where would you go?",
                    "What is the best secret hiding spot in your home (without giving away all your secrets)?",
                    "What is the weirdest food combo that you secretly think tastes amazing?",
                    "Which song or sound instantly makes you grin or start dancing?",
                    "If you built your own roller coaster, what would you call it and what happens on the big loop?",
                    "What used to scare you a bit when you were younger that feels easy now?",
                    "Which chore or homework task would you happily hand over to a friendly helper robot?",
                    "If you swapped places with someone in this game for one day, what would you try first?",
                    "What is the kindest thing someone did for you this week?",
                    "What fun adventure do you definitely want to try this month?",
                    "If this group started a TV show or podcast together, what would it be about?"
                ],
                kidsDareIdeas: [
                    "Make the sound of your favorite animal for 10 seconds!",
                    "Hop on one foot for 15 seconds!",
                    "Talk like a funny robot until your next turn!",
                    "Wear your sweater, hoodie, or cap backwards for 2 rounds!",
                    "Pull your funniest silly face and hold it for 5 seconds!",
                    "Dance like a waddling penguin for 15 seconds!",
                    "Say “Red lorry, yellow lorry” three times as fast as you can!",
                    "Do a joyful champion cheer with both arms in the air and send everyone a high-five greeting in chat!",
                    "Do 10 jumping jacks while counting backwards from 10 to 1!",
                    "Invent a heroic superhero battle cry using your name in 10 seconds and share it!",
                    "Balance a pillow, spoon, or plush toy on your head or arm for 10 seconds!",
                    "Put on two mismatched socks or a silly hat/sunglasses for 2 turns (locally you can swap with someone too)!",
                    "Act out your favorite animal hunting for a snack in complete silence for 15 seconds!",
                    "Whisper your next sentence like a secret master detective!",
                    "Clap and tap a super energetic drummer rhythm on your knees and hands for 10 seconds!",
                    "Grab the most colorful object near you within 20 seconds and show or describe it to the group!",
                    "Invent a hilarious 1-sentence adventure story in 15 seconds where you are the captain of a flying bed!",
                    "Invent a secret superhero greeting and hero name in 10 seconds!",
                    "Balance on one leg for 15 seconds while spelling your name backwards!",
                    "Deliver your next sentence like an ultra-excited sports announcer calling the winning goal!",
                    "Find something in your room starting with the first letter of your name and show or name it!",
                    "Do a 10-second slow-motion replay of saving a giant ice cream cone from falling!",
                    "Send every player in the lobby a super nice 1-sentence shoutout or matching emoji in chat!",
                    "Act out a vehicle (rocket, bulldozer, fire truck) for 15 seconds using only sounds and hand motions!",
                    "Count as high as you can in one breath—or type as many animal emojis into chat as you can in 10 seconds!",
                    "Stand for 15 seconds like a proud sailor balancing on the deck of a rocking ship!",
                    "Spin around carefully 3 times and then stand straight like a statue for 5 seconds!",
                    "Turn a pillow, blanket, or jacket into a royal crown or superhero cape for 1 round!",
                    "Laugh like a friendly cartoon villain (“Muahaha!”) for 5 seconds, then giggle like a silly elf for 5 seconds!",
                    "Name 5 red things you can spot around you within 10 seconds!",
                    "Answer the next question or chat message using only exactly 3 words!",
                    "Pretend to lift an invisible super-heavy treasure chest for 15 seconds and show the strain on your face!",
                    "Invent a super goofy 3-word magic spell and recite it with dramatic wizard hand waves!",
                    "Do a 10-second moonwalk or robot dance in place (or across your room)!",
                    "Find something round within reach in 15 seconds and treat it like the world's rarest treasure!",
                    "Speak your next short sentence without using the letter “E”—everyone cheers if you pull it off!",
                    "Give a dramatic weather forecast from your room (“Today: 90% chance of pillow avalanches!”)!",
                    "Tap 3 different secret rhythms on your desk or hands—the group votes on the coolest one!",
                    "Stand up, take 5 ultra-slow astronaut moonwalk steps, and sit back down with a proud salute!",
                    "Type a 3-word team slogan for today's game in live chat within 15 seconds!"
                ],

            },
            nl: {
                authTitle: "Gebruikersaccount & Vibe",
                authDesc: "Log in om XP, munten en de shop te gebruiken!",
                labelEmail: "E-mailadres:",
                labelUsername: "Gebruikersnaam:",
                labelPass: "Wachtwoord:",
                authUsernamePlaceholder: "Jouw spelersnaam",
                authPasswordPlaceholder: "Jouw veilige wachtwoord",
                btnRegister: "Registreren",
                btnLogin: "Inloggen",
                btnForgotPass: "Wachtwoord vergeten?",
                forgotTitle: "🔑 Wachtwoord opnieuw instellen",
                forgotDesc: "Vul je e-mailadres in. We sturen een 6-cijferige resetcode naar je inbox.",
                forgotEmailLabel: "E-mailadres:",
                forgotEmailPlaceholder: "naam@voorbeeld.nl",
                forgotSendBtn: "Code aanvragen",
                forgotSendingBtn: "Code versturen…",
                forgotHaveCodeBtn: "Ik heb al een code",
                forgotStep2Hint: "Controleer je inbox (ook spam) en vul de 6-cijferige code en je nieuwe wachtwoord in.",
                forgotCodeLabel: "6-cijferige code:",
                forgotResetBtn: "Nieuw wachtwoord opslaan",
                forgotResettingBtn: "Opslaan…",
                forgotResendBtn: "Code opnieuw sturen",
                forgotBackBtn: "Terug",
                forgotCloseBtn: "Sluiten",
                forgotErrEmail: "Vul een geldig e-mailadres in.",
                forgotErrCode: "Vul de 6-cijferige code in.",
                forgotCodeSent: "Als er een account voor dit e-mailadres bestaat, is er een 6-cijferige code verzonden.",
                forgotRateLimit: "Wacht 60 seconden voordat je een nieuwe code aanvraagt.",
                forgotResetSuccess: "Wachtwoord gereset! Je kunt nu inloggen.",
                forgotErrGeneric: "Wachtwoord resetten mislukt.",
                shopHead: "🛒 Vibe Shop",
                shopTabEmotes: "Profiel-emoji's",
                shopTabAccessories: "Accessoires",
                shopTabJokers: "Jokers",
                shopTabThemes: "Thema's",
                coinsText: "Munten",
                badgesHead: "🏆 Jouw badges & trofeeën",
                statsHead: "📊 Jouw statistieken",
                statLevel: "Level",
                statXp: "XP",
                statCoins: "Munten",
                statMonthly: "Deze maand",
                statStreak: "Dagelijkse reeks",
                statTruth: "Waarheden",
                statDare: "Opdrachten",
                statTotal: "Taken totaal",
                statJokersUsed: "Jokers gebruikt",
                statJokersSkipUsed: "Skip-jokers gebruikt",
                statJokersForceUsed: "Force-jokers gebruikt",
                statBadges: "Badges",
                statItems: "Items",
                statThemes: "Thema's",
                btnProfile: "👤 Profiel",
                profileTitle: "👤 Profiel & statistieken",
                profileStatsHead: "📊 Statistieken",
                profileAveragesHead: "📈 Jouw gemiddelden",
                statAvgPlay: "Gem. speeltijd",
                statAvgPlayDay: "Gem. speeltijd / dag",
                statAvgXpSession: "Gem. XP / sessie",
                statAvgXpDay: "Gem. XP / dag",
                statAvgCoinsSession: "Gem. munten / sessie",
                statAvgCoinsDay: "Gem. munten / dag",
                statAvgCoinsMonth: "Gem. munten / maand",
                statAvgTasksSession: "Gem. taken / sessie",
                statAvgTasksDay: "Gem. taken / dag",
                statTruthDareRatio: "Waarheid / Opdracht",
                recapTitle: "📅 Terugblik & gemiddelden",
                recapAvgHead: "📈 Jouw gemiddelde in deze periode",
                recapCloseBtn: "Sluiten",
                recapEyebrowMonth: "Maandoverzicht",
                recapEyebrowYear: "Jaaroverzicht",
                recapSubCurrent: "Huidige periode – wordt live bijgehouden.",
                recapSubClosed: "Afgesloten periode.",
                recapEmptyHint: "Nog geen vastgelegde spelactiviteit voor deze periode.",
                recapTotalXp: "XP verdiend",
                recapTotalCoins: "Munten verdiend",
                recapTotalTasks: "Taken totaal",
                recapTotalPlay: "Speeltijd",
                recapTotalSessions: "Sessies",
                recapActiveDays: "Actieve dagen",
                recapBestStreak: "Beste reeks",
                recapJokersUsed: "Jokers gebruikt",
                recapAvgXpDay: "Gem. XP / actieve dag",
                recapAvgCoinsDay: "Gem. munten / actieve dag",
                recapAvgTasksDay: "Gem. taken / actieve dag",
                recapAvgPlayDay: "Gem. speeltijd / actieve dag",
                recapAvgXpSession: "Gem. XP / sessie",
                recapAvgCoinsSession: "Gem. munten / sessie",
                recapAvgTasksSession: "Gem. taken / sessie",
                recapAvgCoinsMonth: "Gem. munten / maand",
                profileBadgesHead: "🏆 Badges & trofeeën",
                profileClose: "Sluiten",
                accessoriesHead: "🛍 Avatar-accessoires",
                itemCrown: "Kroon",
                itemGlasses: "Zonnebril",
                itemHat: "Partyhoed",
                itemBeard: "Snor",
                itemSparkles: "Glitter",
                itemHeadphones: "Koptelefoon",
                itemUnicorn: "Eenhoorn",
                itemCap: "Pet",
                itemButterfly: "Vlinder",
                itemDiamond: "Diamant",
                itemRainbow: "Regenboog",
                itemStar: "Ster",
                itemMask: "Masker",
                itemFlower: "Bloem",
                itemFlame: "Vlam",
                itemCool: "Bril",
                itemMoon: "Maan",
                itemClover: "Klavertje",
                itemTarget: "Doelwit",
                itemPizza: "Pizza",
                itemGamepad: "Controller",
                itemRocket: "Raket",
                itemDragon: "Draak",
                itemIcecream: "IJs",
                itemTrophy: "Beker",
                profileEmotesHead: "🙂 Profiel-emoji's",
                profileEmotesDesc: "Koop emoji's en kies ze in je profiel als avatar-emoji – niet als decoratie!",
                jokersHead: "🃏 Jokers",
                jokersDesc: "Koop jokers om taken over te slaan of andere spelers te forceren. Verbruiksartikel – na gebruik weg!",
                jokerSkipName: "Skip-Joker",
                jokerSkipDesc: "Eigen taak overslaan",
                jokerForceName: "Force-Skip-Joker",
                jokerForceDesc: "Forceer de huidige speler om over te slaan",
                jokerSkipPackName: "Skip-Pack",
                jokerSkipPackDesc: "3 Skip-Jokers (goedkoper)",
                jokerForcePackName: "Force-Pack",
                jokerForcePackDesc: "2 Force-Skip-Jokers",
                jokerSkipBtnText: "Taak overslaan",
                jokerForceBtnText: "Speler forceren over te slaan",
                themeCyberpunk: "Cyberpunk",
                themeRetro: "Retro-Pixel",
                themeParty: "Party Neon",
                themeOcean: "Ocean Wave",
                themeSunset: "Sunset Glow",
                themeForest: "Forest Green",
                themeGalaxy: "Galaxy Night",
                themeCandy: "Candy Pop",
                themeMidnight: "Midnight",
                themeGold: "Golden Hour",
                themePikachuWarm: "Pikachu & Ash (Warm)",
                themePikachuRain: "Pikachu & Ash (Rain)",
                avatarEmoteLabel: "🙂 Kies je eigen emote / avatar",
                avatarEmotePick: "Kies emoji",
                emoteHappy: "Blij",
                emoteCool: "Cool",
                emoteExcited: "Opgewonden",
                emoteParty: "Feest",
                emoteCheeky: "Brutaal",
                emoteRobot: "Robot",
                emoteGhost: "Geest",
                emoteCat: "Kat",
                emoteFox: "Vos",
                emoteFrog: "Kikker",
                emoteSkull: "Schedel",
                emoteFire: "Vuur",
                buyEquipBtn: "Kopen / Uitrusten",
                themesHead: "🎨 Kleurenthema's",
                themesDesc: "Ontgrendel thema's, rust ze uit of ga terug naar de standaard.",
                themeUseBtn: "Uitrusten",
                themeEquippedBtn: "Uitgerust",
                themeDefaultBtn: "Standaardachtergrond",
                themeDefaultActive: "Standaard actief",
                themeUnequipBtn: "Afleggen (standaard)",
                themeResetHint: "Gekocht thema afleggen en standaard gebruiken:",
                unlockBtn: "Ontgrendelen",
                lbTitle: "🏆 Ranglijst",
                lbDesc: "Spelers met de meeste munten:",
                lbGlobalTitle: "🌍 All-time ranking – totale munten",
                lbMonthlyTitle: "📅 Maandelijkse ranking – munten deze maand",
                lbCoins: "Munten",
                lbLoading: "Ranglijst laden …",
                lbError: "Kon de ranglijst niet laden.",
                btnLogout: "Uitloggen",
                btnDeleteAccount: "Account verwijderen",
                deleteAccountWarning: "⚠️ Waarschuwing: Account verwijderen is permanent. XP, munten, badges, reeksen en aankopen gaan voor altijd verloren.",
                msgNoPermission: "Geen toestemming.",
                msgNotLoggedIn: "Log eerst in.",
                msgLoginFirst: "Log eerst in.",
                msgErrorGeneric: "Er is iets misgegaan. Probeer het opnieuw.",
                msgErrorDelete: "Kon niet verwijderen.",
                msgErrorSend: "Kon niet verzenden.",
                msgErrorLoad: "Kon niet laden.",
                msgNeedEmailName: "Vul e-mail of naam in.",
                msgAlreadyFriends: "Jullie zijn al vrienden.",
                msgRequestSent: "Verzoek al verzonden.",
                msgFriendRequestOk: "Vriendschapsverzoek verzonden.",
                msgNowFriends: "Jullie zijn nu vrienden.",
                msgNotEnoughCoins: "Niet genoeg munten.",
                msgNeedText: "Vul een bericht in.",
                msgFeedbackOk: "Feedback verzonden. Bedankt!",
                msgFbFilterBug: "Bugs",
                msgFbFilterIdea: "Suggesties",
                msgFbFilterOpen: "Open",
                msgFbFilterInProgress: "🛠️ In behandeling",
                msgFbFilterResolved: "✅ Afgehandeld",
                fbStatusOpen: "Open",
                fbStatusInProgress: "🛠️ In behandeling",
                fbStatusResolved: "✅ Afgehandeld",
                fbMarkOpen: "Open",
                fbMarkInProgress: "🛠️ In behandeling",
                fbMarkResolved: "✅ Afgehandeld",
                myFbHead: "📬 Mijn feedback & status",
                myFbEmpty: "Je hebt nog geen feedback verstuurd.",
                fbNotifTitle: "🛠️ Feedback in behandeling",
                fbNotifBody: "We gaan nu aan de slag met jouw feedback:",
                fbStatusUpdatedToast: "Feedbackstatus bijgewerkt.",
                msgNoFeedback: "Nog geen feedback.",
                msgNoFeedbackFilter: "Geen feedback in dit filter.",
                msgLoadingFeedback: "Feedback laden…",
                msgChatBlocked: "Bericht geblokkeerd: beledigingen zijn niet toegestaan.",
                msgNoActiveLobby: "Geen actieve lobby.",
                msgNoActiveRound: "Er is geen ronde bezig.",
                msgConfirmEndRound: "Huidige ronde echt beëindigen? Iedereen keert terug naar de lobby (niemand wordt gekickt).",
                alertDeleteOwnConfirm: "Wil je je account echt permanent verwijderen?\n\nAl je gegevens gaan verloren.",
                alertDeleteOwnSuccess: "Je account is succesvol verwijderd.",
                alertDeleteOwnError: "Fout bij het verwijderen van het account. Probeer later opnieuw.",
                alertDeleteAdminConfirm: "Deze gebruiker echt verwijderen?",
                btnClose: "Sluiten",
                hudStreakText: "Reeks",
                hudCoinsText: "Munten",
                hudJokersText: "Joker",
                miniTitle: "⏱️ Wacht Mini: Reaction Blitz",
                miniDesc: "Wanneer de knop groen wordt – tik!",
                miniReady: "Tik om te starten",
                miniWait: "Wacht…",
                miniGo: "NU!",
                miniEarly: "Te vroeg! Probeer opnieuw",
                miniResult: "Reactie: {ms} ms",
                miniBest: "Beste: {ms} ms",
                miniAgain: "Opnieuw spelen",
                btnShop: "🛒 Shop",
                btnAdmin: "🛡️ Admin",
                btnLeaderboard: "🏆 Ranglijst",
                btnFriends: "👥 Vrienden",
                btnPlayers: "🌐 Spelers",
                btnFeedback: "📝 Feedback",
                opTitle: "🌐 Online spelers & uitnodigingen",
                opDesc: "Zie wie online is en nodig spelers uit in jouw lobby!",
                opClose: "Sluiten",
                friendsTitle: "👥 Vrienden",
                friendsListTab: "Vrienden",
                friendsReqTab: "Verzoeken",
                friendsAddTab: "Vriend toevoegen",
                friendsListDesc: "Jouw vrienden – online status & lobby-uitnodiging",
                friendsReqDesc: "Inkomende vriendschapsverzoeken",
                friendsAddDesc: "Zoek vriend op e-mail of naam",
                friendSearchPlaceholder: "E-mail of weergavenaam...",
                friendSearchBtn: "Zoeken & verzoek sturen",
                friendsCloseBtn: "Sluiten",
                privateLobbyHint: "🔑 Maak een privé-lobby en deel de code met vrienden – of doe mee met een code.",
                lobbyCodeJoinLabel: "Meedoen met code",
                lookingToggleLabel: "🔍 Spelers gezocht (openbaar zichtbaar)",
                chatHead: "💬 Live-chat",
                buyJokerBtn: "Kopen",
                buyJokerBtnPlus: "Kopen (+{n})",
                unlockEmoteBtn: "Ontgrendelen",
                equippedBtn: "Uitgerust",
                hostBtnPrivate: "Lobby maken (Host) 🏠",
                lbTabGlobal: "🌍 Globaal",
                lbTabFriends: "👥 Vrienden",
                lbMetricTotal: "💰 Totaal",
                lbMetricMonthly: "📅 Maand",
                lbMetricLevel: "⭐ Level",
                lbLevelTitle: "Level-ranking (op XP)",
                lbLevelUnit: "Level",
                lbXpHint: "XP",
                lbClose: "Sluiten",
                langLabelText: "Taal",
                xmasCountdownLabel: "Tot kerstavond",
                xmasCountdownToday: "Vandaag is kerstavond! 🎄",
                xmasCountdownDays: "{n} dagen",
                xmasCountdownDay: "1 dag",
                xmasCountdownTz: "Volgens Duitse tijd (Europe/Berlin)",
                xmasCountdownUnitDays: "d",
                xmasCountdownUnitHours: "u",
                xmasCountdownUnitMins: "m",
                xmasCountdownUnitSecs: "s",
                xmasGreeting: "Vrolijk kerstfeest & een gezellige ronde!",
                xmasTitle: "Waarheid of Durven – Kersteditie 🎄",
                xmasSubtitle: "Speel om de beurt Waarheid of Durven – met een beetje kerstsfeer. Na elke ronde draait het rad!",
                xmasLobbyHint: "🔑 Maak een privé kerstlobby en deel de code met vrienden – of doe mee met een code.",
                xmasSetupHead: "🎄 Kerstlobby",
                heiligabendGreeting: "🎄 Vrolijke Kerstavond! Vandaag actief: 2x XP, +5 bonusmunten & speciaal cadeau!",
                heiligabendBarBtn: "🎁 Kerstavond-special bekijken",
                heiligabendEyebrow: "🎄 ALLEEN VANDAAG · 24-12-2026",
                heiligabendTitle: "Vrolijke Kerstavond! ✨",
                heiligabendDesc: "Alleen vandaag op kerstavond wacht er een feestelijk pakket op je – plus dubbele XP en +5 bonusmunten per opdracht de hele dag!",
                heiligabendBadgeLabel: "Exclusieve badge: Kerstavond 2026",
                heiligabendBonusHint: "⚡ Kerstavond-bonus: Vandaag krijg je 2x XP & +5 bonusmunten per opdracht plus +50 XP bij het rad!",
                heiligabendConfirmBtn: "Kerstavond-cadeau ophalen 🎁",
                heiligabendClaimedBtn: "✅ Kerstavond-cadeau al opgehaald",
                heiligabendCloseBtn: "Later",
                heiligabendSuccessToast: "🎄 +150 XP, +100 Munten, +2 Jokers & Kerstavond-badge ontvangen!",
                silvesterCountdownLabel: "Tot Nieuwjaar 2027",
                silvesterCountdownNewYearLabel: "Nieuwjaar 2027",
                silvesterCountdownToday: "Gelukkig nieuwjaar 2027! 🎆🥂",
                silvesterCountdownGreeting: "Aftellen naar Nieuwjaar 2027! 🎆",
                silvesterGreeting: "Oud & Nieuw-editie – klaar voor de jaarwisseling! 🥂",
                silvesterTitle: "Waarheid of Durven – Oud & Nieuw-editie 🎆",
                silvesterSubtitle: "Speel om de beurt Waarheid of Durven – in Oud & Nieuw-sfeer met aftelklok. Na elke ronde draait het rad!",
                silvesterLobbyHint: "🥂 Maak een privé Oud & Nieuw-lobby en deel de code met vrienden – of doe mee met een code.",
                silvesterSetupHead: "🎆 Oud & Nieuw-lobby",
                snowToggleOn: "❄ Sneeuw aan",
                snowToggleOff: "❄ Sneeuw uit",
                silvesterToggleOn: "🎆 Vuurwerk aan",
                silvesterToggleOff: "🎆 Vuurwerk uit",
                settingsHead: "⚙️ Instellingen",
                settingsDesc: "Weergave, sneeuw/vuurwerk & wachtwoord",
                settingsXmasHint: "Sneeuw alleen in de kerstperiode (achtergrond tot 28-12).",
                settingsSilvesterHint: "Oud & Nieuw-effecten van 29-12-2026 t/m 01-01-2027 (vanaf 02-01-2027 weer normaal).",
                pwChangeHead: "🔑 Wachtwoord wijzigen",
                pwCurrentLabel: "Huidig wachtwoord:",
                pwCurrentPlaceholder: "Huidig wachtwoord",
                pwNewLabel: "Nieuw wachtwoord (min. 6 tekens):",
                pwNewPlaceholder: "Nieuw wachtwoord",
                pwConfirmLabel: "Nieuw wachtwoord bevestigen:",
                pwConfirmPlaceholder: "Herhaal nieuw wachtwoord",
                pwShowLabel: "Wachtwoorden tonen",
                pwSaveBtn: "Wachtwoord opslaan",
                pwSavingBtn: "Opslaan…",
                pwErrEmpty: "Vul alle drie de wachtwoordvelden in.",
                pwErrTooShort: "Het nieuwe wachtwoord moet minimaal 6 tekens lang zijn.",
                pwErrMismatch: "De nieuwe wachtwoorden komen niet overeen.",
                pwErrSame: "Het nieuwe wachtwoord mag niet gelijk zijn aan het huidige wachtwoord.",
                pwErrWrongCurrent: "Het huidige wachtwoord is onjuist.",
                pwErrGeneric: "Wachtwoord kon niet worden gewijzigd.",
                pwSuccess: "Wachtwoord succesvol gewijzigd!",
                rateGameTitle: "⭐ Beoordeel het spel",
                rateGameDesc: "Hoe vind je Waarheid of Durven? (1–5 sterren)",
                rateGameSend: "Beoordeling versturen",
                rateGameThanks: "Bedankt voor je beoordeling!",
                rateGameNeedStars: "Kies 1 tot 5 sterren.",
                rateGameAlready: "Je hebt het spel al beoordeeld. Bedankt!",
                rateGameAvg: "Gemiddelde",
                rateGameAvgEmpty: "Nog geen beoordelingen",
                rateGameAvgLine: "Community: {avg} ★ ({n})",
                xmasShopBanner: "🎄 Kerst-emoji's – alleen tot 28-12-2026!",
                xmasShopEnded: "Kerstactie afgelopen",
                silvesterShopBanner: "🎆 Oud & Nieuw-emoji's – van 29-12-2026 t/m 01-01-2027!",
                fbOptRating: "⭐ Beoordeel het spel",
                title: "Waarheid of Opdracht Partyspel 🍻🚻",
                subtitle: "Speel om de beurt waarheid of opdracht. Na elke volle ronde draait het rad!",
                setupHead: "Online Lobby",
                hostBtn: "🏠 Lobby maken (Host)",
                hostLookingBtn: "🏠 Lobby maken & spelers zoeken",
                findPlayersBtn: "🔍 Spelers gezocht – open rondes",
                findTitle: "🔍 Spelers zoeken",
                findDesc: "Open lobby's die nog spelers zoeken – tik op Meedoen!",
                findRefresh: "🔄 Vernieuwen",
                findCreate: "🏠 Zelf hosten",
                lobbyCodeInputPlaceholder: "Lobbycode invoeren...",
                joinBtn: "🚀 Lobby meedoen",
                lobbyCodeTitle: "Lobbycode: ",
                shareCode: "Deel deze code met je vrienden!",
                copyCodeBtn: "📋 Code kopiëren",
                copyCodeDone: "✅ Gekopieerd!",
                copyCodeFail: "Kopiëren mislukt",
                startBtn: "Start het spel! 🔥",
                clientWaitMsg: "Verbonden met lobby! Wachten op de host...",
                leaveBtn: "🚪 Lobby verlaten",
                turnTitle: "Huidige beurt: ",
                choiceLabel: "Wat kies je?",
                optTruth: "Waarheid (+XP / +4 Munten)",
                optDare: "Opdracht (+XP / +8 Munten)",
                selectBtn: "Kiezen 🎲",
                sendTaskBtn: "Naar speler sturen 🚀",
                taskInputPlaceholder: "Typ hier je vraag of opdracht…",
                answerLabel: "Jouw antwoord:",
                answerPlaceholder: "Typ hier je antwoord…",
                submitAnswerBtn: "✅ Antwoord indienen",
                dareDoneBtn: "✅ Opdracht voltooid & bevestigen!",
                doneHead: "🎉 Klaar!",
                nextTurnBtn: "✅ Ik bevestig",
                waitingOther: "Wachten tot andere spelers bevestigen…",
                waitingOtherRound: "Wachten op bevestigingen van andere spelers…",
                wheelHead: "🎡 RADMODUS: Iedereen speelt!",
                wheelDesc: "Iedereen heeft waarheid of opdracht gespeeld. Nu draait het rad voor iedereen!",
                wheelReady: "Rad is klaar!",
                wheelResultBadge: "RESULTAAT!",
                spinBtn: "Draai nu het rad 🎡",
                wheelSpinningBtn: "🎡 Het rad draait automatisch...",
                wheelRoundFinishedBtn: "🎡 Ronde afgelopen",
                nextRoundBtn: "➡️ Volgende ronde!",
                wheelNextConfirmedBtn: "✅ Bevestigd (Wachten op spelers…)",
                chatPlaceholder: "Typ een bericht...",
                chatSend: "Sturen",
                chatToLabel: "Aan:",
                chatToAll: "🌐 Iedereen (openbaar)",
                chatPrivateTo: "🔒 Privé aan",
                chatPrivateFrom: "🔒 Privé van",
                chatPrivateSelf: "🔒 Jij →",
                emergencyDesc: "Wie toegeeft of lekt, verliest meteen!",
                leakBtn: "🚨 Ik heb gelekt / moest plassen (Verloren!)",
                adminKickBtn: "🛡️ Speler kicken (Admin)",
                fbTitle: "📝 Bug & feedback melden",
                fbDesc: "Bugs, ideeën of feedback – we lezen alles!",
                footerDiscord: "Profiel openen",
                discordCardTitle: "Discord Support",
                discordCardSub: "Vragen over het spel? Stuur me een bericht op Discord.",
                discordCardHint: "Status wordt automatisch bijgewerkt. <span class=\"ds-online\">Groen = online</span> · <span class=\"ds-idle\">Geel = afwezig</span> · <span class=\"ds-dnd\">Rood = niet storen</span> · <span class=\"ds-offline\">Grijs = offline</span>.",
                presenceHead: "🟢 Online status",
                presenceDesc: "Jouw status wordt live getoond. Bij „Niet storen” kunnen anderen je geen speluitnodigingen sturen. Offline verschijnt meteen wanneer je de app sluit.",
                presenceLegend: "<span class=\"ds-online\">Groen = online</span> · <span class=\"ds-idle\">Geel = afwezig</span> · <span class=\"ds-dnd\">Rood = niet storen</span> · <span class=\"ds-offline\">Grijs = offline</span>",
                presenceOnline: "Online",
                presenceAway: "Afwezig",
                presenceDnd: "Niet storen",
                presenceOffline: "Offline",
                presenceHintOnline: "Online – anderen kunnen je zien en uitnodigen.",
                presenceHintAway: "Afwezig – uitnodigingen zijn nog mogelijk.",
                presenceHintDnd: "Je ontvangt geen speluitnodigingen zolang Niet storen actief is.",
                presenceHintOffline: "Je lijkt offline voor anderen (ook als de app open is).",
                alertInviteDnd: "Deze speler wil niet gestoord worden.",
                alertInviteOffline: "Deze speler is offline.",
                fbDiscordLink: "Profiel openen",
                fbTypeLabel: "Feedbacktype:",
                fbOptBug: "🐛 Bug / Technisch probleem",
                fbOptImp: "💡 Suggestie / Verbetering",
                fbMsgLabel: "Jouw bericht:",
                fbPlaceholder: "Beschrijf de bug of jouw idee…",
                fbDiagHint: "Fout- en systeemrapporten worden automatisch meegestuurd voor snelle analyse.",
                fbSendBtn: "Feedback sturen",
                fbCloseBtn: "Sluiten",
                inviteTitle: "📬 Speluitnodiging!",
                inviteAcceptBtn: "Accepteren ✅",
                inviteRejectBtn: "Afwijzen ❌",
                adminTitle: "🛡️ Admin-paneel",
                adminDesc: "Beheer gebruikers en feedback.",
                adminUsersHead: "👥 Gebruikers:",
                adminFbHead: "📥 Feedback:",
                adminWarnBtn: "Waarschuwen",
                adminBanBtn: "Bannen",
                adminUnbanBtn: "Ban opheffen",
                adminBannedLabel: "GEBLOKKEERD",
                adminWarnsLabel: "Waarschuwingen",
                adminIpLabel: "IP",
                adminSameIpLabel: "Zelfde IP",
                adminNoIp: "geen IP",
                adminWarnPrompt: "Waarschuwingsreden (optioneel):",
                adminBanPrompt: "Ban-reden:",
                adminBanTitle: "🚫 Speler bannen",
                adminBanHint: "Geef een duidelijke reden op. De gebande speler ziet deze reden en kan die bij het bezwaar vermelden.",
                adminBanReasonLabel: "Ban-reden (verplicht, min. 5 tekens):",
                adminBanReasonPlaceholder: "Waarom wordt deze speler geband?",
                adminBanReasonRequired: "Geef een duidelijke ban-reden op (minimaal 5 tekens).",
                adminBanConfirmBtn: "Ban bevestigen",
                adminBanCancelBtn: "Annuleren",
                adminBanPresets: ["Belediging / respectloos gedrag", "Intimidatie van spelers", "Spam / reclame", "Valsspelen / manipulatie", "Ongepast gedrag"],
                adminBanConfirm: "Deze speler echt bannen? Het IP-adres wordt ook geblokkeerd (geen nieuwe accounts).",
                adminUnbanConfirm: "Ban en IP-blokkade voor deze speler opheffen?",
                adminWarnSuccess: "Waarschuwing opgeslagen.",
                adminBanSuccess: "Speler is geband.",
                adminUnbanSuccess: "Ban is opgeheven.",
                adminActionError: "Actie mislukt.",
                adminBanIpHint: "IP ook blokkeren (standaard: ja)",
                reportBtn: "🚩 Melden",
                reportTitle: "🚩 Speler melden",
                reportReasonLabel: "Reden",
                reportDetailsLabel: "Extra details (optioneel)",
                reportDetailsPlaceholder: "Wat is er precies gebeurd? (optioneel)",
                reportQuestionnaireHead: "Korte vragenlijst bij melding",
                reportSelectPrompt: "— Maak een keuze —",
                reportQuestionnaireMissing: "Beantwoord eerst alle verplichte vragen in de vragenlijst.",
                reportSummaryTitle: "Vragenlijst",
                reportAdditionalDetails: "Extra details",
                reportSubmit: "Melden",
                reportCancel: "Annuleren",
                reportSuccess: "Melding verzonden. Bedankt!",
                reportFail: "Melding mislukt.",
                reportReasonHarassment: "Intimidatie / belediging",
                reportReasonCheating: "Valsspelen / manipulatie",
                reportReasonSpam: "Spam / reclame",
                reportReasonInappropriate: "Ongepast gedrag",
                reportReasonOther: "Overig",
                
                adminTabApplications: "📋 Sollicitaties",
                adminApplicationsHead: "📋 Admin-sollicitaties",
                adminApplicationsDesc: "Stemming duurt 3 dagen of tot alle Admins/Masters gestemd hebben. Master-stem telt dubbel.",
                adminAppApprove: "Goedkeuren",
                adminAppReject: "Afwijzen",
                adminAppNoOpen: "Geen open sollicitaties.",
                adminAppVotePromptTitle: "📋 Admin-sollicitatie – graag stemmen",
                adminAppVotePromptDesc: "Open sollicitaties hebben jouw stem nodig. Termijn: 3 dagen of tot iedereen gestemd heeft.",
                adminApplyBtn: "📋 Solliciteer als Admin",
                adminApplyTitle: "📋 Solliciteer als Admin",
                adminApplyDesc: "Beantwoord de vragen. Admins en Masters stemmen (max. 3 dagen).",
                adminApplySuccess: "Sollicitatie ingediend. Beslissing volgt na stemming.",
                adminApplyFail: "Sollicitatie mislukt.",
                adminApplyNeedAnswers: "Beantwoord alle vragen en accepteer de regels.",
                aaQ1: "1. Waarom wil je Admin worden?",
                aaQ2: "2. Hoe lang speel je actief / hoeveel spellen?",
                aaQ3: "3. Ervaring met moderatie of community management?",
                aaQ4: "4. Hoe zou je met een toxische speler omgaan?",
                aaQ5: "5. Beschikbaarheid (uren per week)?",
                aaQ6: "Ik accepteer de regels en behandel moderatiegegevens vertrouwelijk.",
appealTitle: "⚖️ Bezwaar indienen",
                appealDesc: "Je account is geblokkeerd. Je kunt bezwaar indienen. Admins en Masters stemmen.",
                appealMsgLabel: "Jouw toelichting",
                appealMsgPlaceholder: "Waarom moet de ban worden opgeheven? (min. 10 tekens)",
                appealSubmit: "Bezwaar verzenden",
                appealCancel: "Sluiten",
                appealSuccess: "Bezwaar ingediend. Beslissing volgt na stemming.",
                appealFail: "Bezwaar mislukt.",
                appealBanReason: "Ban-reden:",
                appealNoReason: "Geen reden opgegeven",
                appealUseReasonBtn: "📋 Reden in bezwaar opnemen",
                appealStatementPrefix: "Mijn toelichting:",
                adminTabReports: "🚩 Meldingen",
                adminTabAppeals: "⚖️ Bezwaren",
                adminReportsHead: "🚩 Spelersmeldingen",
                adminReportsDesc: "Accounts gemeld door spelers.",
                adminAppealsHead: "⚖️ Ban-bezwaren",
                adminAppealsDesc: "Stemming: deblokkeren of gebanned houden (Master-stem telt dubbel; beslissing bij gewicht 2).",
                adminAppealVoteUnban: "✅ Deblokkeren",
                adminAppealVoteKeep: "🚫 Gebanned houden",
                adminAppealOpen: "Open",
                adminAppealResolvedUnban: "Gedeblokkeerd",
                adminAppealResolvedKeep: "Ban blijft",
                adminAppealVotes: "Stemmen",
                adminAppealNoOpen: "Geen open bezwaren.",
                adminReportResolve: "Afgehandeld",
                adminReportNoOpen: "Geen open meldingen.",
                adminAppealPollQuestion: "Moet dit account gedeblokkeerd worden?",
                adminAppealDeadline: "Termijn: 1 dag",
                adminAppealRemaining: "Resterend",
                adminAppealExpired: "Verlopen – ban blijft",
                adminAppealVotePromptTitle: "⚖️ Bezwaar – graag stemmen",
                adminAppealVotePromptDesc: "Open ban-bezwaren wachten op jouw stem. Stemming loopt 1 dag na indiening.",
                adminAppealVoteLater: "Later",
                adminAppealVoteNeeded: "Je hebt nog niet gestemd.",
                adminCloseBtn: "Sluiten",
                footerRules: "Regels",
                footerImprint: "Colofon",
                footerPrivacy: "Privacybeleid",
                footerAverages: "Gemiddelden",
                alertEmailNamePass: "Vul e-mail, gebruikersnaam en wachtwoord in!",
                alertRegistered: "Succesvol geregistreerd!",
                alertAccountExists: "Dit account bestaat al! Log in.",
                alertNoAccount: "Onjuiste inloggegevens of account niet gevonden!",
                alertNameCode: "Vul de lobbycode in!",
                alertTask: "Vul een taak in!",
                alertAnswer: "Beantwoord de vraag!",
                alertFeedbackEmpty: "Vul een bericht in.",
                alertFeedbackSuccess: "Feedback verzonden. Bedankt!",
                alertNoPermission: "Toegang geweigerd / Niet geautoriseerd!",
                alertNeedLobbyHost: "Je moet eerst een lobby maken (Host) om iemand uit te nodigen!",
                alertInviteSent: "Uitnodiging verzonden! 🚀",
                alertInviteError: "Fout bij het verzenden van de uitnodiging.",
                spectateBtn: "Meedoen als toeschouwer (Admin/Master) 👁️",
                spectatorBadge: "👁️ TOESCHOUWER",
                spectator: "Toeschouwer",
                lastOnline: "Laatst online: ",
                onlineNow: "Nu online",
                neverOnline: "Nog nooit online",
                justNow: "Zojuist",
                statusPanelTitle: "📊 Spelerstatus",
                statusSettingsBtn: "⚙️ Status instellen",
                statusSettingsTitle: "⚙️ Mijn status instellen",
                statusSettingsDesc: "Pas je huidige waarden aan – ze worden live naar de lobby gestuurd.",
                statusSettingsClose: "Sluiten",
                toiletLabel: "💧 Blaasvulling / Plassen",
                hornyLabel: "🔥 Geilheid",
                alcoholLabel: "🍺 Alcoholniveau",
                thirstLabel: "💧 Dorst",
                energyLabel: "😴 Vermoeidheid",
                toiletShort: "Blaas/Plas",
                hornyShort: "Geil",
                alcoholShort: "Alcohol",
                thirstShort: "Dorst",
                energyShort: "Moe",
                wheelSectors: [
                    {"title":"🍻 [DRINKEN] 500 ml in één teug","desc":"DRINKEN: Iedereen drinkt meteen ca. 500 ml (een halve liter) van zijn drankje – bij voorkeur in één teug."},
                    {"title":"🍻 [DRINKEN] Grote slok","desc":"DRINKEN: Iedereen neemt meteen één duidelijk grote slok (minstens 3 seconden aan het glas)."},
                    {"title":"🍻 [DRINKEN] 2 slokken geven","desc":"DRINKEN: Iedereen kiest iemand anders en geeft 2 slokken – die persoon moet drinken."},
                    {"title":"💧 [DRINKEN] Glas water leeg","desc":"DRINKEN: Iedereen drinkt een vol glas water (of non-alcoholisch) zo zonder pauze mogelijk leeg."},
                    {"title":"💧 [DRINKEN] Water-vervanging","desc":"DRINKEN: Wie geen alcoholisch drankje heeft, drinkt in plaats daarvan een glas water leeg."},
                    {"title":"🍻 [DRINKEN] Proost-ronde","desc":"DRINKEN: Iedereen stoot aan en neemt samen één normale slok."},
                    {"title":"🍻 [DRINKEN] Zwakke-hand-slok","desc":"DRINKEN: Iedereen neemt een slok alleen met de niet-dominante hand."},
                    {"title":"🚫 Toiletverbod 3 rondes","desc":"Niemand mag de komende 3 radrondes / beurten naar het toilet. (Blijf fair – bij echte nood de lek-knop.)"},
                    {"title":"🤫 2 beurten stilte","desc":"Niemand mag de komende 2 spelersbeurten praten. Alleen knikken/gebaren."},
                    {"title":"🤫 2 beurten stil","desc":"Geen harde geluiden, geen hard lachen – blijf zo stil mogelijk 2 beurten."},
                    {"title":"⚡ Blaasdruk 30 sec.","desc":"Iedereen legt 30 seconden de platte hand op de onderbuik en drukt licht – blijf stil staan of zitten."},
                    {"title":"⚡ Blaasdruk 45 sec.","desc":"Zelfde als blaasdruk, maar 45 seconden. Stop je eerder: neem één slok (DRINKEN)."},
                    {"title":"⏱️ Huppelen 30 seconden","desc":"Iedereen huppelt 30 seconden op de plaats (kleine huppels zijn oké)."},
                    {"title":"🏋️ 15 kniebuigingen (squats)","desc":"Iedereen doet meteen 15 langzame, nette kniebuigingen."},
                    {"title":"⏱️ 30 sec plank","desc":"Iedereen houdt 30 seconden een onderarmplank vol. Stop je eerder: 1 slok (DRINKEN)."},
                    {"title":"🦵 Eénbeenstand 20 sec.","desc":"Iedereen staat 20 seconden op één been (kant naar keuze). Evenwicht verliezen: 1 slok (DRINKEN)."},
                    {"title":"🔄 Plaatsen wisselen","desc":"Iedereen staat kort op en wisselt van stoel/positie."},
                    {"title":"🎯 Vinger-op-voorhoofd 15 sec.","desc":"Houd 15 seconden je wijsvinger op je voorhoofd zonder te lachen – wie lacht: 1 slok (DRINKEN)."},
                    {"title":"🔥 Oogcontact 15 sec.","desc":"Iedereen kiest iemand tegenover zich (of in beeld) en houdt 15 seconden intens, verleidelijk oogcontact zonder te lachen. Wie het eerst wegkijkt: 1 slok (DRINKEN)."},
                    {"title":"💋 Handkus-ronde","desc":"Iedereen kijkt naar de persoon die hij/zij nu het aantrekkelijkst vindt en geeft een langzame, ondeugende handkus. Durf je niet: 2 slokken (DRINKEN)."},
                    {"title":"🔥 Spannend compliment","desc":"Iedereen geeft een andere speler naar keuze met een verleidelijke blik een oprecht, licht pikant of flirterig compliment. Weigeren: 2 slokken (DRINKEN)."},
                    {"title":"❤️ Nek- of sleutelbeen-kriebel","desc":"Iedereen strijkt 15 seconden lang heel langzaam met de vingertoppen over eigen nek of sleutelbeen (of laat dit met instemming op de pols doen). Wie lacht: 1 slok (DRINKEN)."},
                    {"title":"🌶️ Bekentenis: Laatste hete gedachte","desc":"Iedereen vertelt in één zin wanneer hij/zij zich voor het laatst echt geil voelde of wat hem/haar meteen opwindt. Overslaan: 2 slokken (DRINKEN)."},
                    {"title":"🔥 Lipbijt-challenge 15 sec.","desc":"Iedereen bijt 15 seconden langzaam op de onderlip en zet zijn beste ‘ik wil jou’-blik op. Wie het eerst grijnst of lacht: 1 slok (DRINKEN)."},
                    {"title":"💘 Flirt-keuze","desc":"Op 3 wijst iedereen tegelijk naar de speler in de groep met wie hij/zij vanavond het liefst zou flirten of zoenen. Iedereen naar wie gewezen wordt neemt 1 slok (DRINKEN)."},
                    {"title":"🔥 [DRINKEN] Geilheids-check","desc":"DRINKEN: Iedereen bij wie het geilheidsniveau in de spelerstatus (of in het echt!) boven de 30% ligt, neemt 2 slokken – alle anderen nemen 1 slok."},
                    {"title":"💃 Slow-motion body-roll 15 sec.","desc":"Iedereen gaat staan (of leunt naar voren) en maakt 15 seconden lang een langzame, overdreven sexy heup- of lichaamsgolf. Overslaan: 2 slokken (DRINKEN)."},
                    {"title":"🔥 Verleidelijk fluisteren","desc":"Iedereen fluistert met zijn zachtste of diepste stem een ondeugend zinnetje (bijv. ‘Kom nog iets dichterbij…’) in de microfoon of naar zijn buurman/buurvrouw. Durf je niet: 1 slok (DRINKEN)."},
                    {"title":"👕 Kledingstuk losser maken (Voor iedereen)","desc":"Kies de passende optie! Mannen: maak een overhemdknoopje los of trek jas/trui uit. Vrouwen: doe een vestje/sieraad af of draag je haar los. Anders/Iedereen: maak een horloge, riem, hoodie of sokken los/uit. Als kinderen meespelen (onschuldig): zet een pet/muts, sjaal of dikke jas af. Anders: 1 slok (DRINKEN)."},
                    {"title":"🔥 [DRINKEN] Geheime zwakke plek","desc":"DRINKEN: Iedereen noemt één ding waar hij/zij meteen zwak van wordt (bijv. een diepe stem, nekzoenen, oogcontact) – of neemt in plaats daarvan 2 grote slokken."},
                    {"title":"👕 Kledingwissel: Bovenstuk ruilen","desc":"Wissel of ruil 2 beurten van bovenstuk! Mannen: ruil een T-shirt/overhemd met iemand of draag het binnenstebuiten. Vrouwen: wissel van topje, blouse of vestje. Anders/Iedereen: ruil een hoodie, trui of shirt of draag het achterstevoren. Als kinderen meespelen (onschuldig): trek een trui of jas achterstevoren aan of ruil jassen. Weigeren: 2 slokken (DRINKEN)."},
                    {"title":"🧦 Kledingwissel: Sokken- & schoenenmix","desc":"Tijd voor een wissel aan de voeten! Mannen: trek één sok uit of ruil links/rechts. Vrouwen: wissel van schoenen/pantoffels of ruil één sok. Anders/Iedereen: combineer twee verschillende sokken of ruil schoeisel. Als kinderen meespelen (onschuldig): ruil vrolijke sokken of zet sloffen links/rechts verkeerd om. Overslaan: 1 slok (DRINKEN)."},
                    {"title":"🧥 Kledingwissel: Jassen- & truienruil","desc":"Ruil je buitenste laag! Mannen: ruil je jas, colbert of hoodie met de persoon links van je. Vrouwen: ruil een vest, blazer of knusse trui met iemand. Anders/Iedereen: geef een laag (hoodie, bodywarmer, sjaal) door en ruil. Als kinderen meespelen (onschuldig): ruil een lekkere trui of jas met iemand in de groep. Niets over: 1 slok (DRINKEN)."},
                    {"title":"🧢 Kledingwissel: Pet-, sjaal- & accessoireruil","desc":"Stijlwissel voor 3 beurten! Mannen: ruil een pet, horloge, stropdas of riem. Vrouwen: ruil een haarspeld, ketting/armband, sjaal of (zonne)bril. Anders/Iedereen: wissel een willekeurig accessoire (muts, bril, armband, sjaal). Als kinderen meespelen (onschuldig): ruil een grappige muts, pet, haarband of sjaal. Niets bij je: 1 slok (DRINKEN)."},
                    {"title":"💃 Kledingtwist: Party- & flirtstijl","desc":"Tijd voor een nieuwe look! Mannen: rol je mouwen op, maak je kraag los of style je overhemd/stropdas stoer. Vrouwen: draag je top/vest nonchalant over één schouder of knoop een sjaaltje nieuw. Anders/Iedereen: geef je outfit een gedurfde, speelse twist (mouwen opgerold, jas over de schouders). Als kinderen meespelen (onschuldig): maak een coole superhelden- of catwalk-look met een jas, sjaal of pet. Weigeren: 2 slokken (DRINKEN)."},
                    {"title":"🔄 Kledingwissel: Dubbele kledingruil","desc":"Ruil 2 items tegelijk met iemand naar keuze! Mannen: ruil bijv. een trui + pet/sokken. Vrouwen: ruil bijv. een jasje/vest + haarband/sjaal. Anders/Iedereen: ruil 2 willekeurige onschuldige kledingstukken of accessoires (hoodie, sokken, horloge, muts). Als kinderen meespelen (onschuldig): ruil een muts + jas of 2 vrolijke sokken/accessoires. Lukt het niet: 2 slokken (DRINKEN)."}
                ],
                xmasWheelSectors: [
                    {"title":"🎄 [DRINKEN] Glühwein-slok","desc":"DRINKEN: Iedereen neemt een grote slok – wie geen glühwein heeft, neemt zijn eigen drankje."},
                    {"title":"🎅 Ho-Ho-Ho ronde","desc":"Iedereen zegt luid en overdreven „Ho-Ho-Ho!“ en neemt daarna één slok (DRINKEN)."},
                    {"title":"🦌 Rendier-huppel 20 sec.","desc":"Iedereen huppelt 20 seconden als rendieren (handen als gewei). Stop je eerder: 1 slok (DRINKEN)."},
                    {"title":"🎁 Cadeau-wissel","desc":"Iedereen wijst iemand anders aan en „geeft“ een slok cadeau – die persoon drinkt (DRINKEN)."},
                    {"title":"🍪 Koekje-pantomime","desc":"Iedereen beeldt 15 seconden lang uit hoe je koekjes eet – wie lacht: 1 slok (DRINKEN)."},
                    {"title":"❄️ Sneeuwbal-gebaar","desc":"Iedereen gooit 10 seconden denkbeeldige sneeuwballen. Daarna samen een proost-slok."},
                    {"title":"🔔 Bel-klappen","desc":"Iedereen klapt 15 seconden in belritme. Verkeerd ritme: 1 slok (DRINKEN)."},
                    {"title":"🌟 Ster-houding 15 sec.","desc":"Iedereen staat 15 seconden met gespreide armen (ster). Armen zakken: 1 slok (DRINKEN)."},
                    {"title":"🎄 Kerstboom-houding","desc":"Iedereen staat 20 seconden stijf als een boom (armen strak). Bewegen: 1 slok."},
                    {"title":"🎅 Kerstman-buik","desc":"Iedereen aait 15 seconden de eigen buik en zegt „Ho-Ho-Ho“. Lachen: 1 slok."},
                    {"title":"🦌 Gewei 20 sec.","desc":"Handen als gewei op het hoofd 20 seconden vasthouden. Stop je eerder: 1 slok (DRINKEN)."},
                    {"title":"🎁 Stille elfjes 2 beurten","desc":"Niemand mag de komende 2 spelersbeurten praten. Alleen knikken en elf-gebaren."},
                    {"title":"❄️ Sneeuwstorm-stilte","desc":"Blijf 2 beurten zo stil en „bevroren“ mogelijk – geen harde geluiden."},
                    {"title":"🍻 [DRINKEN] Kerst-proost","desc":"DRINKEN: Iedereen stoot aan en neemt samen één normale slok – „Vrolijk kerstfeest!“."},
                    {"title":"🍻 [DRINKEN] Dubbele glühwein","desc":"DRINKEN: Iedereen geeft 2 slokken aan iemand anders – die moet drinken."},
                    {"title":"💧 [DRINKEN] Kerst-watervervanging","desc":"DRINKEN: Wie geen alcoholisch drankje heeft, drinkt een glas water leeg."},
                    {"title":"⏱️ 12 kniebuigingen (Advent)","desc":"Iedereen doet meteen 12 kniebuigingen (zoals de 12 dagen van Kerst)."},
                    {"title":"🦵 Eénbeen-engel 15 sec.","desc":"15 seconden op één been staan (engel-houding). Evenwicht verliezen: 1 slok (DRINKEN)."}
                ],
                silvesterWheelSectors: [
                    {"title":"🥂 [DRINKEN] Oud & Nieuw-proost","desc":"DRINKEN: Iedereen proost samen op het nieuwe jaar en neemt één grote slok!"},
                    {"title":"🎆 Aftellen 10–0","desc":"Iedereen telt samen luid af van 10 naar 0 en roept „Gelukkig nieuwjaar!“ – daarna 1 slok (DRINKEN)."},
                    {"title":"🍾 Kurk-knal gebaar","desc":"Iedereen doet 10 seconden het geluid van een knallende kurk na – wie lacht: 1 slok (DRINKEN)."},
                    {"title":"🎇 Sterretjes-zwaai 15 sec.","desc":"Iedereen zwaait 15 seconden als met sterretjes door de lucht. Eerder stoppen: 1 slok (DRINKEN)."},
                    {"title":"🎉 Confetti-sprong 20 sec.","desc":"Iedereen huppelt 20 seconden als onder een confettiregen. Eerder stoppen: 1 slok (DRINKEN)."},
                    {"title":"🕛 Middernacht-stilte","desc":"2 beurten lang stil zijn zoals vlak voor middernacht – alleen gebaren toegestaan."},
                    {"title":"🥂 [DRINKEN] Dubbele proost 2027","desc":"DRINKEN: Iedereen geeft 2 slokken aan iemand anders – die persoon moet drinken."},
                    {"title":"💧 [DRINKEN] Middernacht-water","desc":"DRINKEN: Wie geen alcoholisch drankje heeft, drinkt een glas water leeg."},
                    {"title":"🎊 Geluksbrenger-wissel","desc":"Iedereen wisselt van plek of draait één rondje. Langzaamste persoon: 1 slok (DRINKEN)."},
                    {"title":"🧨 Vuurpijl-start 15 sec.","desc":"Iedereen hurkt en springt na 5 seconden als een vuurpijl omhoog. Laatste: 1 slok."},
                    {"title":"🍸 [DRINKEN] Oud & Nieuw-slok (zwakke hand)","desc":"DRINKEN: Iedereen neemt de volgende slok deze ronde alleen met de niet-dominante hand."},
                    {"title":"🪩 Nieuwjaars-pose 20 sec.","desc":"Iedereen houdt 20 seconden lang zijn beste feestpose stil vast. Bewegen: 1 slok (DRINKEN)."}
                ],

                footerDiscordHint: "Vragen? Stuur me een bericht op Discord.",
                buyBtn: "Kopen",
                accessoriesDesc: "Koop accessoires en rust ze uit op je avatar.",
                lobbyModeLabel: "🎭 Spelmodus / Leeftijdsgroep:",
                modeOptAdult: "🎉 Partymodus (Volwassenen 18+)",
                modeOptKids: "🧸 Kinder- & familiemodus (6+ jaar · zonder alcohol & 18+)",
                modeHintAdult: "Partymodus: Klassieke regels voor volwassenen (18+, party- & flirtopdrachten).",
                modeHintKids: "Kinder- & familiemodus: 100% kindvriendelijk, zonder alcohol & zonder 18+-inhoud – spannend op meerdere apparaten op afstand én lokaal (Pass & Play)!",
                lobbyWaitModeLabel: "Spelmodus wijzigen:",
                modeBadgeAdult: "🎉 Partymodus (18+)",
                modeBadgeKids: "🧸 Kinder- & familiemodus (Alle leeftijden)",
                kidsTitle: "Waarheid of Opdracht – Kinderen & Familie 🧸🎉",
                kidsSubtitle: "Stel om de beurt spannende vragen of opdrachten (lokaal of op meerdere apparaten) – daarna draait het vrolijke rad!",
                kidsEmergencyDesc: "Even naar het toilet of stoppen? Dan sla je deze ronde eerlijk over!",
                kidsLeakBtn: "🚽 Toiletpauze / Stoppen",
                kidsSafetyHint: "🧸 Kindermodus: Alleen vriendelijke, leeftijdsgeschikte vragen & opdrachten zonder alcohol of 18+.",
                taskIdeaBtn: "💡 Willekeurig idee",
                kidsTaskBlocked: "🧸 In de Kinder- & familiemodus zijn alleen vriendelijke, alcoholvrije en kindvriendelijke vragen & opdrachten toegestaan!",
                kidsToiletLabel: "💧 Toilet / Plaspauze",
                kidsToiletShort: "Toiletpauze",
                kidsThirstShort: "Dorst (Water/Sap)",
                kidsWheelSectors: [
                    { title: "💧 Water- of sappauze", desc: "Iedereen drinkt samen een half glas water of vruchtensap – proost op de hele groep!" },
                    { title: "🐸 Kikkersprongen 20 sec.", desc: "Iedereen huppelt 20 seconden ter plaatse als vrolijke kikkers en zegt „Kwaak! Kwaak!“." },
                    { title: "🤖 Robotstem 2 beurten", desc: "Iedereen praat (of typt in de chat met *PIEP-BLIEP*) de komende 2 beurten als een grappige robot!" },
                    { title: "🤫 Muisstil 2 beurten", desc: "Iedereen is 2 beurten lang zo stil als een muisje – alleen knikken, gebaren of stille emoji's in de chat!" },
                    { title: "🦩 Flamingo-stand 20 sec.", desc: "Iedereen staat 20 seconden op één been als een flamingo. Wie wiebelt trekt een gek gezicht!" },
                    { title: "🦁 Dierengeluiden-koor", desc: "Iedereen kiest zijn lievelingsdier en doet 10 seconden lang het geluid na – of typt het geluid in de chat!" },
                    { title: "🧦 Kledingwissel: Gekke sokken & schoenen", desc: "Voor iedereen (op afstand & lokaal): trek twee verschillende sokken aan of zet sloffen links/rechts verkeerd om (in dezelfde kamer mag je ook een sok ruilen)!" },
                    { title: "🧥 Kledingwissel: Trui of jas achterstevoren", desc: "Voor kinderen & volwassenen (alle genders): draag een trui, hoodie of jas 2 beurten achterstevoren of met opgerolde mouwen!" },
                    { title: "🧢 Kledingwissel: Grappige hoofddeksels", desc: "Zet een muts, pet achterstevoren, zonnebril, haarband of sjaal op – en als je lokaal speelt mag je ook ruilen!" },
                    { title: "🦸 Kledingwissel: Superhelden-cape", desc: "Knoop een jas, sjaal of trui als een coole superheldencape om en roep (of post in de chat) je superheldennaam!" },
                    { title: "⭐ Complimentenronde", desc: "Iedereen geeft de volgende speler in de beurtenlijst (in de kamer of via de livechat) een oprecht, lief compliment!" },
                    { title: "💃 Freeze-dans 20 sec.", desc: "Iedereen danst 15 seconden wild en staat bij „Stop!“ 5 seconden stokstijf stil!" },
                    { title: "👅 Tongbreker-challenge", desc: "Iedereen zegt 3× snel achter elkaar: „De kat krabt de krullen van de trap!“" },
                    { title: "🏃 10 jumping jacks", desc: "Iedereen doet samen 10 vlotte jumping jacks en telt hardop mee (of post „✅ 10!“ in de chat)!" },
                    { title: "🔄 Plaatsen wisselen / Draaisprint!", desc: "Speel je lokaal? Wissel snel van stoel! Op eigen apparaten? Sta op, draai 1× 360° in het rond en ga weer zitten!" },
                    { title: "😜 Gekke bekken trekken 10 sec.", desc: "Iedereen trekt 10 seconden lang zijn grappigste vissen- of monstergezicht – en bedenkt daarna een gekke naam voor zijn gezicht!" },
                    { title: "👏 Ritme klappen", desc: "De actieve speler klapt een kort ritme voor (of stuurt een 👏-patroon in de chat) en iedereen doet het na!" },
                    { title: "🐢 Slow-motion ronde", desc: "Iedereen beweegt 20 seconden lang extreem langzaam als een schildpad!" },
                    { title: "🎨 Kleurenjacht", desc: "Iedereen zoekt binnen 15 seconden iets blauws of groens in zijn kamer en houdt het omhoog of noemt het razendsnel in de livechat!" },
                    { title: "🎶 Favoriete liedje concert 10 sec.", desc: "Iedereen neuriet of zingt 10 seconden lang vrolijk zijn lievelingsliedje (of zet de titel in de chat)!" },
                    { title: "🙈 Niet knipperen 15 sec.", desc: "Iedereen staart 15 seconden lang naar één punt zonder te knipperen of te lachen!" },
                    { title: "🖐️ High-five golf", desc: "Iedereen geeft elkaar een vrolijke high-five – of klapt vrolijk in de lucht en stuurt een 🖐️ in de livechat!" },
                    { title: "👟 Op de tenen staan", desc: "Iedereen staat 15 seconden op de tenen en reikt zo hoog mogelijk omhoog!" },
                    { title: "🌈 Leukste moment", desc: "Iedereen vertelt (hardop of in de livechat) in één korte zin wat het leukste of grappigste moment van deze week was!" },
                    { title: "🚀 Raketlancering-sprong", desc: "Iedereen zakt door de knieën, telt samen af van 5 naar 0 en springt bij „Start!“ als een raket de lucht in!" },
                    { title: "🏴‍☠️ Piratenkapitein 2 beurten", desc: "Iedereen houdt 2 beurten lang een denkbeeldige verrekijker voor één oog en begint elke zin met „Ahoy!“!" },
                    { title: "🎸 Luchtgitaar-solo 15 sec.", desc: "Iedereen pakt een onzichtbare elektrische gitaar en geeft 15 seconden lang het wildste rockconcert van het jaar!" },
                    { title: "🎒 Voorwerp-sprint 20 sec.", desc: "Iedereen sprint weg en pakt binnen 20 seconden iets zachts of glimmends uit zijn kamer om te laten zien of te beschrijven!" },
                    { title: "🎭 3-seconden-emotie", desc: "Op „3!“ trekt iedereen 5 seconden lang zijn beste „MEGA VERBAASD“-gezicht en daarna zijn trotse „KAMPIOEN“-lach!" },
                    { title: "🎈 Onzichtbare ballon 15 sec.", desc: "Iedereen houdt 15 seconden lang een denkbeeldige ballon hoog met handen, ellebogen of hoofd – hij mag de grond niet raken!" },
                    { title: "🪞 Spiegel-challenge 15 sec.", desc: "De actieve speler maakt 15 seconden lang grappige slow-motion bewegingen – de hele groep doet direct mee!" },
                    { title: "📦 Onzichtbare-doos pantomime", desc: "Iedereen doet 15 seconden lang alsof hij in een onzichtbare toverdoos zit en de geheime deur probeert te vinden!" },
                    { title: "🦖 Dino-gestamp 15 sec.", desc: "Iedereen verandert 15 seconden lang in een vrolijke T-Rex met korte armpjes en stampt vrolijk op zijn plek!" },
                    { title: "📸 Superhelden-standbeeld", desc: "Op „3!“ bevriest iedereen 10 seconden in zijn coolste superhelden- of detectivepose – wie eerst wiebelt geeft een dinokreet!" },
                    { title: "🌟 Turbo-complimentenchat", desc: "Iedereen typt in de livechat (of zegt hardop) één tof of grappig ding dat iemand anders vandaag heeft gedaan!" },
                    { title: "🐌 Tongbreker-duel", desc: "Iedereen zegt tegelijk 3× snel „Liesje leerde Lotje lopen langs de lange Lindenlaan“ – wie struikelt maakt een vrolijk „Miauw!“" }
                ],
                kidsXmasWheelSectors: [
                    { title: "☕ Warme choco- of appelsap-pauze", desc: "Iedereen neemt een grote slok warme chocomel, appelsap of water – „Vrolijk kerstfeest!“" },
                    { title: "🦌 Rendier-huppel 20 sec.", desc: "Iedereen huppelt 20 seconden als rendieren (handen als gewei op je hoofd)!" },
                    { title: "🍪 Koekjes bakken (pantomime)", desc: "Iedereen beeldt 15 seconden uit hoe je reuzen-kerstkoekjes bakt en proeft!" },
                    { title: "❄️ Denkbeeldig sneeuwballengevecht", desc: "Iedereen gooit 10 seconden denkbeeldige sneeuwballen door de lucht (of stuurt ❄️ in de livechat)!" },
                    { title: "🎄 Kerstboom-houding 15 sec.", desc: "Iedereen staat 15 seconden lang kaarsrecht als een versierde kerstboom!" },
                    { title: "🎅 Kerstman-lach", desc: "Iedereen wrijft over zijn buik en roept vrolijk „Ho-Ho-Ho!“" },
                    { title: "🔔 Belletjes-ritme klappen", desc: "Iedereen klapt 15 seconden in een vrolijk kerstbel-ritme!" },
                    { title: "🎁 Stille elfjes 2 beurten", desc: "Iedereen sluipt 2 beurten stil als kleine elfjes en gebruikt alleen gebaren of emoji's!" },
                    { title: "🛷 Arrenslee-turbo 15 sec.", desc: "Iedereen gaat zitten, pakt denkbeeldige teugels vast en stuurt 15 seconden een snelle kerstslee door scherpe bochten!" },
                    { title: "⛄ Smeltende sneeuwpop", desc: "Iedereen staat rechtop als een sneeuwpop en „smelt“ in 10 seconden heel langzaam tot op de grond!" },
                    { title: "🎁 Cadeaupapier-geritsel 15 sec.", desc: "Iedereen beweegt zijn handen razendsnel 15 seconden lang met „Rits-rats-ritsel!“ alsof je 10 kerstcadeaus inpakt!" },
                    { title: "🧦 Reuzencadeau uitpakken", desc: "Iedereen beeldt 15 seconden uit hoe hij het grootste, meest verrassende kerstcadeau ooit uitpakt!" }
                ],
                kidsSilvesterWheelSectors: [
                    { title: "🧃 Kinderchampagne- & sap-proost", desc: "Iedereen proost met water of vruchtensap en roept „Gelukkig nieuwjaar!“" },
                    { title: "🎆 Vuurpijl-countdown 5–0", desc: "Iedereen telt hardop af 5-4-3-2-1-0 en springt omhoog als een vuurpijl!" },
                    { title: "🎇 Sterretjes tekenen 15 sec.", desc: "Iedereen tekent 15 seconden lang glinsterende sterren in de lucht!" },
                    { title: "🎉 Confetti-sprongetjes 20 sec.", desc: "Iedereen huppelt 20 seconden vrolijk als vallende confetti!" },
                    { title: "🕺 Nieuwjaars-standbeeld 15 sec.", desc: "Iedereen bevriest 15 seconden in zijn coolste superhelden- of feestpose!" },
                    { title: "🎊 Nieuwjaarswens-ronde", desc: "Iedereen noemt (of post in de chat) één leuk ding waar hij/zij in het nieuwe jaar zin in heeft!" },
                    { title: "🤫 Stilte voor middernacht", desc: "Iedereen is 15 seconden heel stil en telt daarna samen hardop tot 3!" },
                    { title: "🔄 Geluksdraai", desc: "Speel je lokaal? Wissel snel van plek! Op eigen apparaten? Draai 1× in het rond en zwaai voor geluk!" },
                    { title: "🍀 Geluks-emoji-vuurwerk", desc: "Iedereen stuurt tegelijk zijn 3 leukste feest-emoji's in de livechat (of roept 3 gelukswoorden)!" },
                    { title: "🎺 Feesttoeter-koor", desc: "Iedereen houdt 10 seconden een denkbeeldige feesttoeter vast en blaast vrolijk „Toet-toet!“" },
                    { title: "🌟 Nieuwjaars-superkracht", desc: "Iedereen vertelt in één zin welk leuk doel of welke gekke superkracht hij/zij wil voor het nieuwe jaar!" },
                    { title: "🕛 Slow-motion countdown", desc: "Iedereen telt van 5 naar 0 af in extreme slow-motion en eindigt met een stille confetti-explosie!" }
                ],
                kidsTruthIdeas: [
                    "Wat is je allerliefste dier en waarom?",
                    "Wat is de grappigste droom die je je kunt herinneren?",
                    "Welke superkracht zou je één dag willen hebben?",
                    "Wat is je lievelingseten – en wat lust je echt niet?",
                    "Om welke grap of welk grappig moment moest je het laatst heel hard lachen?",
                    "Welke film, serie of game vind je nu het leukst?",
                    "Wat is het dapperste dat je ooit hebt gedaan?",
                    "Als je een eigen boomhut of droomkamer mocht maken, wat zou erin staan?",
                    "Welk geluid kun jij heel goed nadoen?",
                    "Wat zou je nog heel graag willen leren?",
                    "Wie in deze groep maakt jou het snelst aan het lachen?",
                    "Zomer met ijsjes of winter met sneeuw – wat kies je?",
                    "Welk liedje luister je nu het liefst?",
                    "Wat is het mooiste cadeau dat je ooit hebt gekregen?",
                    "Als je één dag onzichtbaar was, wat voor grappigs zou je doen?",
                    "Als dieren konden praten, met welk dier zou je als eerste kletsen en waarover?",
                    "Welke gekke ijssmaak zou je bedenken als je een eigen ijssalon had?",
                    "Welk voorwerp ligt nu het dichtst bij jou en welke geheime superkracht zou het kunnen hebben?",
                    "Naar welke boek-, film- of gamewereld zou je een weekend willen reizen?",
                    "Wat was de grappigste vergissing of verwisseling die je ooit hebt meegemaakt?",
                    "Als je een nieuw schoolvak mocht bedenken, wat zou iedereen daar leren?",
                    "Welke grappige superheldennaam had je jezelf als klein kind gegeven?",
                    "Als je voortaan alleen nog op een heel gek voertuig (zoals een reuzeneend of raketstep) mocht rijden, wat koos je?",
                    "Wat is je grappigste smoes als je eigenlijk al moet slapen maar nog wakker bent?",
                    "Welke drie dingen zou je meenemen naar een avontureneiland?",
                    "Welke chat-emoji past vandaag het beste bij jouw humeur en waarom?",
                    "Als je een magisch huisdier (zoals een mini-draak of pratende hamster) had, hoe zou het heten?",
                    "Wat is het spannendste uitje of de leukste vakantie die je je herinnert?",
                    "Wat kon je vroeger helemaal niet en lukt je nu supergoed?",
                    "Als je één dag een tijdmachine had: verleden of toekomst, en waarheen?",
                    "Wat is de beste geheime verstopplek bij jou thuis (zonder alles te verklappen)?",
                    "Wat is de gekste eetcombinatie die jij stiekem heel lekker vindt?",
                    "Van welk liedje of geluid moet je meteen glimlachen of dansen?",
                    "Als je je eigen achtbaan mocht bouwen, hoe heet die en wat gebeurt er bij de looping?",
                    "Waar had je vroeger een beetje spanning voor en vind je nu heel makkelijk?",
                    "Welk klusje of huiswerk zou je meteen aan een vriendelijke robot overlaten?",
                    "Als je één dag met iemand uit dit spel mocht ruilen, wat zou je als eerste uitproberen?",
                    "Wat is het liefste dat iemand deze week voor jou heeft gedaan?",
                    "Welk avontuur wil je deze maand nog heel graag beleven?",
                    "Als deze groep samen een tv-show of podcast begon, waar zou die over gaan?"
                ],
                kidsDareIdeas: [
                    "Maak 10 seconden lang het geluid van je lievelingsdier!",
                    "Hinkel 15 seconden lang op één been!",
                    "Praat als een grappige robot tot je volgende beurt!",
                    "Draag je trui, hoodie of pet 2 beurten achterstevoren!",
                    "Trek je gekste gezicht en houd het 5 seconden vast!",
                    "Dans 15 seconden lang als een waggelende pinguïn!",
                    "Zeg drie keer snel achter elkaar: „Knappe kappers knippen knap!“",
                    "Doe een vrolijke kampioensjuich met beide armen in de lucht en stuur iedereen een high-five in de chat!",
                    "Doe 10 jumping jacks en tel hardop terug van 10 naar 1!",
                    "Verzin in 10 seconden een stoere superheldenkreet met jouw naam en deel hem!",
                    "Balanceer een kussen, lepel of knuffel 10 seconden op je hoofd of arm!",
                    "Trek twee verschillende sokken aan of zet een gekke muts/zonnebril op voor 2 beurten (lokaal mag je ook ruilen)!",
                    "Beeld 15 seconden lang helemaal stil uit hoe jouw lievelingsdier op zoek gaat naar iets lekkers!",
                    "Fluister je volgende zin als een echte geheimdetective!",
                    "Klap en tik 10 seconden lang een supervrolijk drummersritme op je knieën en in je handen!",
                    "Pak binnen 20 seconden het kleurrijkste voorwerp bij jou in de buurt en laat het zien of beschrijf het!",
                    "Verzin in 15 seconden een supergrappig avontuur van één zin waarin jij kapitein bent van een vliegend bed!",
                    "Verzin in 10 seconden een geheime superheldengroet en een heldennaam!",
                    "Blijf 15 seconden op één been staan terwijl je je naam achterstevoren spelt!",
                    "Zeg je volgende zin als een superenthousiaste sportcommentator bij een doelpunt!",
                    "Zoek iets in je kamer dat begint met de eerste letter van je naam en noem of toon het!",
                    "Speel 10 seconden lang in slow-motion na hoe je een reuzenijsje van omvallen redt!",
                    "Stuur elke speler in de lobby een superlieve zin of passende compliment-emoji in de chat!",
                    "Beeld 15 seconden lang een voertuig uit (raket, graafmachine, brandweer) met alleen geluiden en handgebaren!",
                    "Tel in één adem zo hoog als je kunt – of typ in 10 seconden zoveel mogelijk dieren-emoji's in de chat!",
                    "Sta 15 seconden lang als een trotse matroos op het dek van een schommelend schip en bewaar knap je evenwicht!",
                    "Draai voorzichtig 3× in het rond en sta daarna 5 seconden kaarsrecht stil als een standbeeld!",
                    "Tover een kussen, deken of jas voor 1 beurt om tot een koningskroon of superheldencape!",
                    "Lach 5 seconden als een vriendelijke tekenfilmschurk („Muahaha!“) en daarna 5 seconden als een giechelende kabouter!",
                    "Noem binnen 10 seconden 5 rode dingen die je nu om je heen ziet!",
                    "Beantwoord de volgende vraag of chatbericht met precies 3 woorden!",
                    "Til 15 seconden lang een onzichtbare superzware schatkist op en laat aan je gezicht zien hoe zwaar hij is!",
                    "Verzin een supergekke toverspreuk van 3 fantasiewoorden en spreek hem uit met magische handgebaren!",
                    "Doe 10 seconden lang een moonwalk of robotdans op de plaats (of door je kamer)!",
                    "Vind binnen 15 seconden iets ronds binnen handbereik en doe alsof het de zeldzaamste schat ter wereld is!",
                    "Spreek je volgende korte zin zonder de letter „E“ te gebruiken – iedereen juicht als het lukt!",
                    "Geef een spannend weerbericht vanuit jouw kamer („Vandaag 90% kans op kussenlawines!“)!",
                    "Tik 3 verschillende geheime ritmes op tafel of in je handen – de groep kiest de coolste!",
                    "Sta op, zet 5 superslome astronauten-stappen op de maan en ga weer zitten met een trotse saluut!",
                    "Typ binnen 15 seconden een teamslogan van 3 woorden voor het spel van vandaag in de livechat!"
                ],
            }
        };


        // Discord-Profil + Online-Status (über Lanyard-API)
        const DISCORD_USER_ID = "1098681560426881096";
        const DISCORD_PROFILE_URL = "https://discord.com/users/1098681560426881096";
        let discordStatusTimer = null;
        let lastDiscordStatus = "unknown";

        function discordStatusLabel(status) {
            const lang = currentLang;
            switch (status) {
                case "online": return "Online";
                case "idle": return lang === "de" ? "Abwesend" : lang === "nl" ? "Afwezig" : "Idle";
                case "dnd": return lang === "de" ? "Bitte nicht stören" : lang === "nl" ? "Niet storen" : "Do not disturb";
                case "offline": return "Offline";
                default: return lang === "de" ? "Status unbekannt" : lang === "nl" ? "Status onbekend" : "Status unknown";
            }
        }

        function hasOptionalCookieConsent() {
            return !!(typeof window !== "undefined" && window.wopCookieConsent && window.wopCookieConsent.hasOptional());
        }

        function applyDiscordDisabledUI() {
            const label = currentLang === "de"
                ? "Live-Status deaktiviert (Cookies)"
                : currentLang === "nl"
                ? "Livestatus uitgeschakeld (Cookies)"
                : "Live status disabled (Cookies)";
            ["discord-status-footer", "discord-status-feedback"].forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                el.className = "discord-status-badge discord-status-unknown";
                el.title = "Discord: " + label;
            });
            ["discord-status-footer-text", "discord-status-feedback-text"].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.innerText = label;
            });
        }

        function applyDiscordStatusUI(status) {
            if (!hasOptionalCookieConsent()) {
                applyDiscordDisabledUI();
                return;
            }
            lastDiscordStatus = status || "unknown";
            const cls = "discord-status-" + (
                ["online", "idle", "dnd", "offline"].includes(lastDiscordStatus)
                    ? lastDiscordStatus
                    : "unknown"
            );
            const label = discordStatusLabel(lastDiscordStatus);
            ["discord-status-footer", "discord-status-feedback"].forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                el.className = "discord-status-badge " + cls;
                el.title = "Discord: " + label;
            });
            ["discord-status-footer-text", "discord-status-feedback-text"].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.innerText = label;
            });
        }

        async function refreshDiscordStatus() {
            if (!hasOptionalCookieConsent()) {
                applyDiscordDisabledUI();
                return;
            }
            try {
                const res = await fetch("https://api.lanyard.rest/v1/users/" + DISCORD_USER_ID, { cache: "no-store" });
                if (!res.ok) throw new Error("http " + res.status);
                const json = await res.json();
                if (json && json.success && json.data && json.data.discord_status) {
                    applyDiscordStatusUI(json.data.discord_status);
                } else {
                    applyDiscordStatusUI("unknown");
                }
            } catch (e) {
                applyDiscordStatusUI("unknown");
            }
        }

        function startDiscordStatusPolling() {
            if (discordStatusTimer) {
                clearInterval(discordStatusTimer);
                discordStatusTimer = null;
            }
            if (!hasOptionalCookieConsent()) {
                applyDiscordDisabledUI();
                return;
            }
            refreshDiscordStatus();
            // Alle 30s aktualisieren
            discordStatusTimer = setInterval(refreshDiscordStatus, 30000);
        }

        if (typeof window !== "undefined" && window.wopCookieConsent && typeof window.wopCookieConsent.onChange === "function") {
            window.wopCookieConsent.onChange(function (choice) {
                if (choice === "all") {
                    startDiscordStatusPolling();
                } else {
                    if (discordStatusTimer) {
                        clearInterval(discordStatusTimer);
                        discordStatusTimer = null;
                    }
                    applyDiscordDisabledUI();
                }
            });
        }


        /** Einheitliche Kurz-Meldungen (DE/EN/NL) – nutzt translations[currentLang] */
        function msg(key, fallbackDe, fallbackEn) {
            const t = translations[currentLang] || {};
            if (key && t[key]) return t[key];
            if (currentLang === "de") return fallbackDe || key || "";
            // en + nl (and any future non-de): prefer English fallback
            return fallbackEn || fallbackDe || key || "";
        }

        function changeLanguage(forcedLang) {
            const authSelect = document.getElementById("auth-lang-select");
            const appSelect = document.getElementById("lang-select");
            
            if (forcedLang === "de" || forcedLang === "en" || forcedLang === "nl") {
                currentLang = forcedLang;
            } else if (authSelect && document.activeElement === authSelect) {
                currentLang = authSelect.value;
            } else if (appSelect && document.activeElement === appSelect) {
                currentLang = appSelect.value;
            }

            if (authSelect) authSelect.value = currentLang;
            if (appSelect) appSelect.value = currentLang;

            try {
                localStorage.setItem("lang", currentLang);
                localStorage.setItem("wop_lang", currentLang);
            } catch (e) {}
            try {
                if (window.wopCookieConsent) window.wopCookieConsent.updateLang(currentLang);
            } catch (e) {}

            document.documentElement.lang = currentLang;
            if (typeof isKidsMode === "function" && isKidsMode()) {
                document.title = currentLang === "de"
                    ? "Wahrheit oder Pflicht – Kinder & Familie"
                    : currentLang === "nl"
                    ? "Waarheid of Opdracht – Kinderen & Familie"
                    : "Truth or Dare – Kids & Family";
            } else {
                document.title = currentLang === "de"
                    ? "Wahrheit oder Pflicht Partyspiel 🍻🚻"
                    : currentLang === "nl"
                    ? "Waarheid of Opdracht Partyspel 🍻🚻"
                    : "Truth or Dare Party Game 🍻🚻";
            }
            const t = translations[currentLang] || translations.de;
            
            // Auth Modal
            const authTitle = document.getElementById("ui-auth-title"); if (authTitle) authTitle.innerText = t.authTitle;
            const authDesc = document.getElementById("ui-auth-desc"); if (authDesc) authDesc.innerText = t.authDesc;
            const labelEmail = document.getElementById("ui-label-email"); if (labelEmail) labelEmail.innerText = t.labelEmail;
            const labelUser = document.getElementById("ui-label-username"); if (labelUser) labelUser.innerText = t.labelUsername;
            const labelPass = document.getElementById("ui-label-pass"); if (labelPass) labelPass.innerText = t.labelPass;
            const authUserInp = document.getElementById("auth-username"); if (authUserInp) authUserInp.placeholder = t.authUsernamePlaceholder;
            const authPassInp = document.getElementById("auth-password"); if (authPassInp) authPassInp.placeholder = t.authPasswordPlaceholder;
            const btnReg = document.getElementById("ui-btn-register"); if (btnReg) btnReg.innerText = t.btnRegister;
            const btnLog = document.getElementById("ui-btn-login"); if (btnLog) btnLog.innerText = t.btnLogin;
            const btnForgot = document.getElementById("ui-btn-forgot-pass"); if (btnForgot && t.btnForgotPass) btnForgot.innerText = t.btnForgotPass;

            // Forgot Password Modal
            const fgTitle = document.getElementById("ui-forgot-title"); if (fgTitle && t.forgotTitle) fgTitle.innerText = t.forgotTitle;
            const fgDesc = document.getElementById("ui-forgot-desc"); if (fgDesc && t.forgotDesc) fgDesc.innerText = t.forgotDesc;
            const fgEmailLbl = document.getElementById("ui-forgot-email-label"); if (fgEmailLbl && t.forgotEmailLabel) fgEmailLbl.innerText = t.forgotEmailLabel;
            const fgEmailInp = document.getElementById("forgot-email"); if (fgEmailInp && t.forgotEmailPlaceholder) fgEmailInp.placeholder = t.forgotEmailPlaceholder;
            const fgSendBtn = document.getElementById("ui-forgot-send-btn"); if (fgSendBtn && t.forgotSendBtn && !fgSendBtn.disabled) fgSendBtn.innerText = t.forgotSendBtn;
            const fgHaveCode = document.getElementById("ui-forgot-have-code-btn"); if (fgHaveCode && t.forgotHaveCodeBtn) fgHaveCode.innerText = t.forgotHaveCodeBtn;
            const fgStep2Hint = document.getElementById("ui-forgot-step2-hint"); if (fgStep2Hint && t.forgotStep2Hint) fgStep2Hint.innerText = t.forgotStep2Hint;
            const fgCodeLbl = document.getElementById("ui-forgot-code-label"); if (fgCodeLbl && t.forgotCodeLabel) fgCodeLbl.innerText = t.forgotCodeLabel;
            const fgNewLbl = document.getElementById("ui-forgot-new-label"); if (fgNewLbl && t.pwNewLabel) fgNewLbl.innerText = t.pwNewLabel;
            const fgNewInp = document.getElementById("forgot-new-pass"); if (fgNewInp && t.pwNewPlaceholder) fgNewInp.placeholder = t.pwNewPlaceholder;
            const fgConfLbl = document.getElementById("ui-forgot-confirm-label"); if (fgConfLbl && t.pwConfirmLabel) fgConfLbl.innerText = t.pwConfirmLabel;
            const fgConfInp = document.getElementById("forgot-confirm-pass"); if (fgConfInp && t.pwConfirmPlaceholder) fgConfInp.placeholder = t.pwConfirmPlaceholder;
            const fgShowLbl = document.getElementById("ui-forgot-show-label"); if (fgShowLbl && t.pwShowLabel) fgShowLbl.innerText = t.pwShowLabel;
            const fgResetBtn = document.getElementById("ui-forgot-reset-btn"); if (fgResetBtn && t.forgotResetBtn && !fgResetBtn.disabled) fgResetBtn.innerText = t.forgotResetBtn;
            const fgResendBtn = document.getElementById("ui-forgot-resend-btn"); if (fgResendBtn && t.forgotResendBtn && !fgResendBtn.disabled) fgResendBtn.innerText = t.forgotResendBtn;
            const fgBackBtn = document.getElementById("ui-forgot-back-btn"); if (fgBackBtn && t.forgotBackBtn) fgBackBtn.innerText = t.forgotBackBtn;
            const fgCloseBtn = document.getElementById("ui-forgot-close-btn"); if (fgCloseBtn && t.forgotCloseBtn) fgCloseBtn.innerText = t.forgotCloseBtn;

            // Shop / Profil Modal
            const shopHead = document.getElementById("ui-shop-head"); if (shopHead) shopHead.innerText = t.shopHead;
            const tabEmotes = document.getElementById("ui-shop-tab-emotes"); if (tabEmotes) tabEmotes.innerText = t.shopTabEmotes || "Profil-Emojis";
            const tabAcc = document.getElementById("ui-shop-tab-accessories"); if (tabAcc) tabAcc.innerText = t.shopTabAccessories || "Accessoires";
            const tabJok = document.getElementById("ui-shop-tab-jokers"); if (tabJok) tabJok.innerText = t.shopTabJokers || "Joker";
            const tabTh = document.getElementById("ui-shop-tab-themes"); if (tabTh) tabTh.innerText = t.shopTabThemes || "Themes";
            const coinsTxt = document.getElementById("ui-coins-text"); if (coinsTxt) coinsTxt.innerText = t.coinsText;
            const badgesHead = document.getElementById("ui-badges-head"); if (badgesHead) badgesHead.innerText = t.badgesHead;
            const accHead = document.getElementById("ui-accessories-head"); if (accHead) accHead.innerText = t.accessoriesHead;
            // Profil-Modal Texte
            const profileTitle = document.getElementById("ui-profile-title"); if (profileTitle) profileTitle.innerText = t.profileTitle || (currentLang === "de" ? "👤 Profil & Statistiken" : currentLang === "nl" ? "👤 Profiel & statistieken" : "👤 Profile & Statistics");
            const profileStatsHead = document.getElementById("ui-profile-stats-head"); if (profileStatsHead) profileStatsHead.innerText = t.profileStatsHead || (currentLang === "de" ? "📊 Statistiken" : currentLang === "nl" ? "📊 Statistieken" : "📊 Statistics");
            const profileBadgesHead = document.getElementById("ui-profile-badges-head"); if (profileBadgesHead) profileBadgesHead.innerText = t.profileBadgesHead || (currentLang === "de" ? "🏆 Badges & Trophäen" : currentLang === "nl" ? "🏆 Badges & trofeeën" : "🏆 Badges & Trophies");
            const profileClose = document.getElementById("ui-profile-close-btn"); if (profileClose) profileClose.innerText = t.profileClose || t.btnClose || (currentLang === "de" ? "Schließen" : currentLang === "nl" ? "Sluiten" : "Close");
            // profile button translated in HUD block above
            const statLabels = {
                "ui-stat-level-label": t.statLevel || "Level",
                "ui-stat-xp-label": t.statXp || "XP",
                "ui-stat-coins-label": t.statCoins || "Coins",
                "ui-stat-monthly-label": t.statMonthly || (currentLang === "de" ? "Diesen Monat" : currentLang === "nl" ? "Deze maand" : "This month"),
                "ui-stat-streak-label": t.statStreak || (currentLang === "de" ? "Tages-Streak" : currentLang === "nl" ? "Dagelijkse reeks" : "Daily Streak"),
                "ui-stat-truth-label": t.statTruth || (currentLang === "de" ? "Wahrheiten" : currentLang === "nl" ? "Waarheden" : "Truths"),
                "ui-stat-dare-label": t.statDare || (currentLang === "de" ? "Pflichten" : currentLang === "nl" ? "Opdrachten" : "Dares"),
                "ui-stat-total-label": t.statTotal || (currentLang === "de" ? "Aufgaben gesamt" : currentLang === "nl" ? "Taken totaal" : "Total tasks"),
                "ui-stat-jokers-used-label": t.statJokersUsed || (currentLang === "de" ? "Joker verwendet" : currentLang === "nl" ? "Jokers gebruikt" : "Jokers used"),
                "ui-stat-jokers-skip-used-label": t.statJokersSkipUsed || (currentLang === "de" ? "Skip-Joker genutzt" : currentLang === "nl" ? "Skip-jokers gebruikt" : "Skip jokers used"),
                "ui-stat-jokers-force-used-label": t.statJokersForceUsed || (currentLang === "de" ? "Force-Joker genutzt" : currentLang === "nl" ? "Force-jokers gebruikt" : "Force jokers used"),
                "ui-stat-badges-label": t.statBadges || "Badges",
                "ui-stat-items-label": t.statItems || "Items",
                "ui-stat-themes-label": t.statThemes || "Themes",
                "ui-stat-avg-play-label": t.statAvgPlay || (currentLang === "de" ? "Ø Spielzeit" : currentLang === "nl" ? "Gem. speeltijd" : "Avg play time"),
                "ui-profile-averages-head": t.profileAveragesHead || "📈 Deine Durchschnitte",
                "ui-stat-avg-play-day-label": t.statAvgPlayDay || "Ø Spielzeit / Tag",
                "ui-stat-avg-xp-session-label": t.statAvgXpSession || "Ø XP / Sitzung",
                "ui-stat-avg-xp-day-label": t.statAvgXpDay || "Ø XP / Tag",
                "ui-stat-avg-coins-session-label": t.statAvgCoinsSession || "Ø Coins / Sitzung",
                "ui-stat-avg-coins-day-label": t.statAvgCoinsDay || "Ø Coins / Tag",
                "ui-stat-avg-coins-month-label": t.statAvgCoinsMonth || "Ø Coins / Monat",
                "ui-stat-avg-tasks-session-label": t.statAvgTasksSession || "Ø Aufgaben / Sitzung",
                "ui-stat-avg-tasks-day-label": t.statAvgTasksDay || "Ø Aufgaben / Tag",
                "ui-stat-truth-dare-ratio-label": t.statTruthDareRatio || "Wahrheit / Pflicht"
            };
            Object.entries(statLabels).forEach(([id, label]) => {
                const el = document.getElementById(id);
                if (el) el.innerText = label;
            });
            try { applyRecapLanguageUI(); } catch (_) {}
            try { fillProfileStats(); } catch (_) {}
            const itemCrown = document.getElementById("ui-item-crown"); if (itemCrown) itemCrown.innerText = t.itemCrown;
            const itemGlasses = document.getElementById("ui-item-glasses"); if (itemGlasses) itemGlasses.innerText = t.itemGlasses;
            const itemHat = document.getElementById("ui-item-hat"); if (itemHat) itemHat.innerText = t.itemHat;
            const itemBeard = document.getElementById("ui-item-beard"); if (itemBeard) itemBeard.innerText = t.itemBeard;
            const itemSparkles = document.getElementById("ui-item-sparkles"); if (itemSparkles) itemSparkles.innerText = t.itemSparkles;
            const itemHeadphones = document.getElementById("ui-item-headphones"); if (itemHeadphones) itemHeadphones.innerText = t.itemHeadphones;
            const extraItemIds = {
                "ui-item-unicorn": t.itemUnicorn,
                "ui-item-cap": t.itemCap,
                "ui-item-butterfly": t.itemButterfly,
                "ui-item-diamond": t.itemDiamond,
                "ui-item-rainbow": t.itemRainbow,
                "ui-item-star": t.itemStar,
                "ui-item-mask": t.itemMask,
                "ui-item-flower": t.itemFlower,
                "ui-item-flame": t.itemFlame,
                "ui-item-cool": t.itemCool
            };
            Object.entries(extraItemIds).forEach(([id, label]) => {
                const el = document.getElementById(id);
                if (el && label) el.innerText = label;
            });
            // Profil-Emoji-Shop
            const peHead = document.getElementById("ui-profile-emotes-head");
            if (peHead) peHead.innerText = t.profileEmotesHead || (currentLang === "de" ? "🙂 Profil-Emojis" : currentLang === "nl" ? "🙂 Profiel-emoji's" : "🙂 Profile Emojis");
            const peDesc = document.getElementById("ui-profile-emotes-desc");
            if (peDesc) peDesc.innerText = t.profileEmotesDesc || (currentLang === "de"
                ? "Kaufe Emojis und wähle sie im Profil als dein Avatar-Emoji – nicht als Dekoration!"
                : "Buy emojis and select them as your profile avatar emoji – not as decoration!");
            const emoteShopIds = {
                "ui-emote-shop-moon": t.itemMoon,
                "ui-emote-shop-clover": t.itemClover,
                "ui-emote-shop-target": t.itemTarget,
                "ui-emote-shop-pizza": t.itemPizza,
                "ui-emote-shop-gamepad": t.itemGamepad,
                "ui-emote-shop-rocket": t.itemRocket,
                "ui-emote-shop-dragon": t.itemDragon,
                "ui-emote-shop-icecream": t.itemIcecream,
                "ui-emote-shop-trophy": t.itemTrophy
            };
            Object.entries(emoteShopIds).forEach(([id, label]) => {
                const el = document.getElementById(id);
                if (el && label) el.innerText = label;
            });
            document.querySelectorAll(".emote-action-btn").forEach(el => {
                // Text wird von updateShopEmoteButtons gesetzt
            });
            try { updateShopEmoteButtons(); } catch (e) {}
            try { refreshEmoteSelect(); } catch (e) {}
            // Joker-Shop & Buttons
            const jokersHead = document.getElementById("ui-jokers-head"); if (jokersHead) jokersHead.innerText = t.jokersHead || "🃏 Joker";
            const jokersDesc = document.getElementById("ui-jokers-desc"); if (jokersDesc) jokersDesc.innerText = t.jokersDesc || "";
            const jsName = document.getElementById("ui-joker-skip-name"); if (jsName) jsName.innerText = t.jokerSkipName || "Skip-Joker";
            const jsDesc = document.getElementById("ui-joker-skip-desc"); if (jsDesc) jsDesc.innerText = t.jokerSkipDesc || "";
            const jfName = document.getElementById("ui-joker-force-name"); if (jfName) jfName.innerText = t.jokerForceName || "Force-Skip";
            const jfDesc = document.getElementById("ui-joker-force-desc"); if (jfDesc) jfDesc.innerText = t.jokerForceDesc || "";
            const jspName = document.getElementById("ui-joker-skip-pack-name"); if (jspName) jspName.innerText = t.jokerSkipPackName || "Skip-Pack";
            const jspDesc = document.getElementById("ui-joker-skip-pack-desc"); if (jspDesc) jspDesc.innerText = t.jokerSkipPackDesc || "";
            const jfpName = document.getElementById("ui-joker-force-pack-name"); if (jfpName) jfpName.innerText = t.jokerForcePackName || "Force-Pack";
            const jfpDesc = document.getElementById("ui-joker-force-pack-desc"); if (jfpDesc) jfpDesc.innerText = t.jokerForcePackDesc || "";
            const jsBtn = document.getElementById("ui-joker-skip-btn-text"); if (jsBtn) jsBtn.innerText = t.jokerSkipBtnText || "Aufgabe überspringen";
            const jfBtn = document.getElementById("ui-joker-force-btn-text"); if (jfBtn) jfBtn.innerText = t.jokerForceBtnText || "Spieler aussetzen";
            const cjfBtn = document.getElementById("ui-creator-joker-force-text"); if (cjfBtn) cjfBtn.innerText = currentLang === "de" ? "Spieler vorab aussetzen" : currentLang === "nl" ? "Speler forceren over te slaan" : "Force player skip";
            const themeIds = {
                "ui-theme-cyberpunk": t.themeCyberpunk,
                "ui-theme-retro": t.themeRetro,
                "ui-theme-party": t.themeParty,
                "ui-theme-ocean": t.themeOcean,
                "ui-theme-sunset": t.themeSunset,
                "ui-theme-forest": t.themeForest,
                "ui-theme-galaxy": t.themeGalaxy,
                "ui-theme-candy": t.themeCandy,
                "ui-theme-midnight": t.themeMidnight,
                "ui-theme-gold": t.themeGold,
                "ui-theme-pikachu-warm": t.themePikachuWarm,
                "ui-theme-pikachu-rain": t.themePikachuRain
            };
            Object.entries(themeIds).forEach(([id, label]) => {
                const el = document.getElementById(id);
                if (el && label) el.innerText = label;
            });
            const emoteLabel = document.getElementById("ui-avatar-emote-label");
            if (emoteLabel) emoteLabel.innerText = t.avatarEmotePick || (currentLang === "de" ? "Emoji wählen" : currentLang === "nl" ? "Kies emoji" : "Choose emoji");
            const emoteLabels = {
                "ui-emote-happy": ["😊 ", t.emoteHappy],
                "ui-emote-excited": ["🤩 ", t.emoteExcited], "ui-emote-party": ["🥳 ", t.emoteParty],
                "ui-emote-cheeky": ["😈 ", t.emoteCheeky], "ui-emote-robot": ["🤖 ", t.emoteRobot],
                "ui-emote-ghost": ["👻 ", t.emoteGhost], "ui-emote-cat": ["🐱 ", t.emoteCat],
                "ui-emote-fox": ["🦊 ", t.emoteFox], "ui-emote-frog": ["🐸 ", t.emoteFrog],
                "ui-emote-skull": ["💀 ", t.emoteSkull], "ui-emote-fire": ["🔥 ", t.emoteFire]
            };
            Object.entries(emoteLabels).forEach(([id, parts]) => {
                const el = document.getElementById(id);
                if (el) el.textContent = parts[0] + parts[1];
            });
            document.querySelectorAll(".shop-action-btn").forEach(el => el.innerText = t.buyEquipBtn);
            const themesHead = document.getElementById("ui-themes-head"); if (themesHead) themesHead.innerText = t.themesHead;
            const themesDesc = document.getElementById("ui-themes-desc"); if (themesDesc) themesDesc.innerText = t.themesDesc || themesDesc.innerText;
            const themeResetHint = document.getElementById("ui-theme-reset-hint"); if (themeResetHint) themeResetHint.innerText = t.themeResetHint || themeResetHint.innerText;
            try { if (typeof updateThemeShopButtons === "function") updateThemeShopButtons(); } catch (_) {}
            // Joker-Kauf-Buttons (data-joker-amount steuert +n)
            document.querySelectorAll(".joker-buy-btn").forEach(el => {
                const n = parseInt(el.getAttribute("data-joker-amount") || "1", 10);
                if (n > 1) {
                    const tpl = t.buyJokerBtnPlus || (currentLang === "de" ? "Kaufen (+{n})" : currentLang === "nl" ? "Kopen (+{n})" : "Buy (+{n})");
                    el.innerText = tpl.replace("{n}", String(n));
                } else {
                    el.innerText = (t.buyJokerBtn || (currentLang === "de" ? "Kaufen" : currentLang === "nl" ? "Kopen" : "Buy")) + " (+1)";
                }
            });
            const btnLogout = document.getElementById("ui-btn-logout"); if (btnLogout) btnLogout.innerText = t.btnLogout;
            const btnDeleteAccount = document.getElementById("ui-btn-delete-account"); if (btnDeleteAccount) btnDeleteAccount.innerText = t.btnDeleteAccount;
            const delWarn = document.getElementById("ui-delete-account-warning");
            if (delWarn) delWarn.innerText = t.deleteAccountWarning || (currentLang === "de"
                ? "⚠️ Achtung: Konto löschen ist endgültig. XP, Coins, Badges, Streaks und Shop-Items gehen verloren und können nicht wiederhergestellt werden."
                : currentLang === "nl"
                ? "⚠️ Waarschuwing: Account verwijderen is permanent. XP, munten, badges, reeksen en aankopen gaan voor altijd verloren."
                : "⚠️ Warning: Deleting your account is permanent. XP, coins, badges, streaks and shop items will be lost and cannot be restored.");
            const btnClose = document.getElementById("ui-btn-close"); if (btnClose) btnClose.innerText = t.btnClose;

            // Feedback Modal
            const fbTitle = document.getElementById("ui-fb-title"); if (fbTitle) fbTitle.innerText = t.fbTitle;
            const fbDesc = document.getElementById("ui-fb-desc"); if (fbDesc) fbDesc.innerText = t.fbDesc;
            const discordBtnLabel = currentLang === "de" ? "Profil öffnen" : currentLang === "nl" ? "Profiel openen" : "Open profile";
            const fbDiscord = document.getElementById("ui-fb-discord-link");
            if (fbDiscord) fbDiscord.innerText = t.fbDiscordLink || discordBtnLabel;
            const footDiscord = document.getElementById("ui-footer-discord");
            if (footDiscord) footDiscord.innerText = t.footerDiscord || discordBtnLabel;
            const titles = document.querySelectorAll("#ui-discord-card-title, #ui-discord-card-title-fb");
            titles.forEach(el => {
                el.innerText = t.discordCardTitle || (currentLang === "de" ? "Discord Support" : currentLang === "nl" ? "Discord Support" : "Discord Support");
            });
            const subs = document.querySelectorAll("#ui-discord-card-sub, #ui-discord-card-sub-fb");
            subs.forEach(el => {
                el.innerText = t.discordCardSub || (currentLang === "de"
                    ? "Fragen zum Spiel? Schreib mir auf Discord."
                    : currentLang === "nl"
                    ? "Vragen over het spel? Stuur me een bericht op Discord."
                    : "Questions about the game? Message me on Discord.");
            });
            const footDiscordHint = document.getElementById("ui-footer-discord-hint");
            if (footDiscordHint) {
                footDiscordHint.innerHTML = (t.discordCardHint) || (currentLang === "de"
                    ? 'Status aktualisiert sich automatisch. <span class="ds-online">Grün = online</span> · <span class="ds-idle">Gelb = abwesend</span> · <span class="ds-dnd">Rot = bitte nicht stören</span> · <span class="ds-offline">Grau = offline</span>.'
                    : 'Status updates automatically. <span class="ds-online">Green = online</span> · <span class="ds-idle">Yellow = idle</span> · <span class="ds-dnd">Red = do not disturb</span> · <span class="ds-offline">Gray = offline</span>.');
            }
            if (typeof applyDiscordStatusUI === "function") applyDiscordStatusUI(lastDiscordStatus || "unknown");
            try { applyPresenceLanguageUI(); } catch (e) {}
            const fbTypeLabel = document.getElementById("ui-fb-type-label"); if (fbTypeLabel) fbTypeLabel.innerText = t.fbTypeLabel;
            const fbOptBug = document.getElementById("ui-fb-opt-bug"); if (fbOptBug) fbOptBug.innerText = t.fbOptBug;
            const fbOptImp = document.getElementById("ui-fb-opt-imp"); if (fbOptImp) fbOptImp.innerText = t.fbOptImp;
            const fbMsgLabel = document.getElementById("ui-fb-msg-label"); if (fbMsgLabel) fbMsgLabel.innerText = t.fbMsgLabel;
            const fbTextInp = document.getElementById("feedback-text-input"); if (fbTextInp) fbTextInp.placeholder = t.fbPlaceholder;
            const fbDiagHint = document.getElementById("ui-fb-diag-hint-text"); if (fbDiagHint) fbDiagHint.innerText = t.fbDiagHint || (currentLang === "de" ? "Fehler- und Systemberichte werden zur schnellen Analyse automatisch mitgesendet." : currentLang === "nl" ? "Fout- en systeemrapporten worden automatisch meegestuurd voor snelle analyse." : "Error and system reports are automatically attached for fast analysis.");
            const fbSendBtn = document.getElementById("ui-fb-send-btn"); if (fbSendBtn) fbSendBtn.innerText = t.fbSendBtn;
            const fbCloseBtn = document.getElementById("ui-fb-close-btn"); if (fbCloseBtn) fbCloseBtn.innerText = t.fbCloseBtn;
            const myFbHead = document.getElementById("ui-my-fb-head"); if (myFbHead && t.myFbHead) myFbHead.innerText = t.myFbHead;
            try { if (typeof updateHeiligabendLanguageUI === "function") updateHeiligabendLanguageUI(); } catch (e) {}

            // Leaderboard Modal
            const lbTitle = document.getElementById("ui-lb-title"); if (lbTitle) lbTitle.innerText = t.lbTitle;
            const lbDesc = document.getElementById("ui-lb-desc"); if (lbDesc) lbDesc.innerText = t.lbDesc;
            const lbCloseEl = document.getElementById("ui-lb-close-btn"); if (lbCloseEl) lbCloseEl.innerText = t.lbClose;
            const lbTabGlob = document.getElementById("lb-tab-global"); if (lbTabGlob) lbTabGlob.innerText = t.lbTabGlobal;
            const lbTabFr = document.getElementById("lb-tab-friends"); if (lbTabFr) lbTabFr.innerText = t.lbTabFriends;
            const lbMetricTotal = document.getElementById("lb-metric-total"); if (lbMetricTotal) lbMetricTotal.innerText = t.lbMetricTotal || (currentLang === "de" ? "💰 Gesamt" : currentLang === "nl" ? "💰 Totaal" : "💰 Total");
            const lbMetricMonthly = document.getElementById("lb-metric-monthly"); if (lbMetricMonthly) lbMetricMonthly.innerText = t.lbMetricMonthly || (currentLang === "de" ? "📅 Monat" : currentLang === "nl" ? "📅 Maand" : "📅 Month");
            const lbMetricLevel = document.getElementById("lb-metric-level"); if (lbMetricLevel) lbMetricLevel.innerText = t.lbMetricLevel || (currentLang === "de" ? "⭐ Level" : currentLang === "nl" ? "⭐ Level" : "⭐ Level");

            // Online Players Modal
            const opTitleEl = document.getElementById("ui-op-title"); if (opTitleEl) opTitleEl.innerText = t.opTitle;
            const opDescEl = document.getElementById("ui-op-desc"); if (opDescEl) opDescEl.innerText = t.opDesc;
            const opCloseEl = document.getElementById("ui-op-close-btn"); if (opCloseEl) opCloseEl.innerText = t.opClose;

            // Invite Modal
            const invTitle = document.getElementById("ui-invite-title"); if (invTitle) invTitle.innerText = t.inviteTitle;
            const invAccept = document.getElementById("ui-invite-accept-btn"); if (invAccept) invAccept.innerText = t.inviteAcceptBtn;
            const invReject = document.getElementById("ui-invite-reject-btn"); if (invReject) invReject.innerText = t.inviteRejectBtn;

            // Admin Modal
            const admTitle = document.getElementById("ui-admin-title"); if (admTitle) admTitle.innerText = t.adminTitle;
            const admDesc = document.getElementById("ui-admin-desc"); if (admDesc) admDesc.innerText = t.adminDesc;
            const admUsers = document.getElementById("ui-admin-users-head"); if (admUsers) admUsers.innerText = t.adminUsersHead;
            const admFb = document.getElementById("ui-admin-fb-head"); if (admFb) admFb.innerText = t.adminFbHead;

            const admRep = document.getElementById("ui-admin-tab-reports"); if (admRep) admRep.innerText = t.adminTabReports || admRep.innerText;
            const admApp = document.getElementById("ui-admin-tab-appeals"); if (admApp) admApp.innerText = t.adminTabAppeals || admApp.innerText;
            try { updateAdminFeedbackFilterLabels(); } catch (e) {}
            const admClose = document.getElementById("ui-admin-close-btn"); if (admClose) admClose.innerText = t.adminCloseBtn;

            // Friends Modal
            const frTitle = document.getElementById("ui-friends-title"); if (frTitle) frTitle.innerText = t.friendsTitle;
            const frTabListText = document.getElementById("ui-friends-tab-list-text"); if (frTabListText) frTabListText.innerText = t.friendsListTab || (currentLang === "de" ? "Freunde" : currentLang === "nl" ? "Vrienden" : "Friends");
            const frTabOnline = document.getElementById("ui-friends-tab-online-text");
            if (frTabOnline) frTabOnline.innerText = currentLang === "de" ? "Online" : currentLang === "nl" ? "Online" : "Online";
            const frOnlineDesc = document.getElementById("ui-friends-online-desc");
            if (frOnlineDesc) frOnlineDesc.innerText = currentLang === "de"
                ? "Spieler, die gerade online sind – Nachricht, Einladung oder Freundschaftsanfrage."
                : "Players currently online – message, invite or friend request.";
            const frTabReqText = document.getElementById("ui-friends-tab-req-text"); if (frTabReqText) frTabReqText.innerText = t.friendsReqTab;
            const frTabAddText = document.getElementById("ui-friends-tab-add-text"); if (frTabAddText) frTabAddText.innerText = t.friendsAddTab;
            const frListDesc = document.getElementById("ui-friends-list-desc"); if (frListDesc) frListDesc.innerText = t.friendsListDesc;
            const frDmHint = document.getElementById("ui-friends-dm-hint");
            if (frDmHint) frDmHint.innerText = currentLang === "de"
                ? "💬 Tippe bei einem Freund auf „Nachricht“, um privat zu schreiben – auch ohne Lobby."
                : "💬 Tap “Message” on a friend to chat privately – even without a lobby.";
            const opDmHint = document.getElementById("ui-op-dm-hint");
            if (opDmHint) opDmHint.innerText = currentLang === "de"
                ? "💬 „Nachricht“ = privat schreiben (auch ohne gemeinsame Lobby)."
                : "💬 “Message” = private chat (even without a shared lobby).";
            const frReqDesc = document.getElementById("ui-friends-req-desc"); if (frReqDesc) frReqDesc.innerText = t.friendsReqDesc;
            const frAddDesc = document.getElementById("ui-friends-add-desc"); if (frAddDesc) frAddDesc.innerText = t.friendsAddDesc;
            const frSearchInp = document.getElementById("friend-search-input"); if (frSearchInp) frSearchInp.placeholder = t.friendSearchPlaceholder;
            const frSearchBtn = document.getElementById("ui-friend-search-btn"); if (frSearchBtn) frSearchBtn.innerText = t.friendSearchBtn;
            const frCloseBtn = document.getElementById("ui-friends-close-btn"); if (frCloseBtn) frCloseBtn.innerText = t.friendsCloseBtn;

            // HUD & Navigation
            const hudStreak = document.getElementById("ui-hud-streak-text"); if (hudStreak) hudStreak.innerText = t.hudStreakText;
            const hudTimer = document.getElementById("ui-hud-timer-text");
            if (hudTimer) hudTimer.innerText = currentLang === "de" ? "Spielzeit" : currentLang === "nl" ? "Speeltijd" : "Play time";
            const hudCoins = document.getElementById("ui-hud-coins-text"); if (hudCoins) hudCoins.innerText = t.hudCoinsText;
            const hudJokers = document.getElementById("ui-hud-jokers-text"); if (hudJokers) hudJokers.innerText = t.hudJokersText || "Joker";
            const miniTitle = document.getElementById("ui-mini-title"); if (miniTitle) miniTitle.innerText = t.miniTitle || "⏱️ Blitz-Reaktion";
            const miniDesc = document.getElementById("ui-mini-desc"); if (miniDesc) miniDesc.innerText = t.miniDesc || "";
            refreshMiniGameLabels();
            // HUD-Action-Buttons: Labels in Spans setzen, damit Badge/Icons erhalten bleiben
            const setHudLabel = (btnId, labelId, text) => {
                const lbl = document.getElementById(labelId);
                if (lbl) { lbl.innerText = String(text || "").replace(/^[^\wÀ-ÿ🛡🏆👥🌐📝👤🛒]+\s*/, "").trim() || text; return; }
                const btn = document.getElementById(btnId);
                if (btn) btn.innerText = text;
            };
            // Full strings still contain emoji – use them on buttons without internal label spans as fallback
            const adminBtn = document.getElementById("btn-admin-panel");
            if (adminBtn) {
                const al = document.getElementById("ui-btn-admin-label");
                if (al) al.innerText = (t.btnAdmin || "Admin").replace(/^🛡️\s*/, "");
                else adminBtn.innerText = t.btnAdmin;
            }
            const lbBtn = document.getElementById("ui-btn-leaderboard");
            if (lbBtn) {
                const ll = document.getElementById("ui-btn-lb-label");
                if (ll) ll.innerText = (t.btnLeaderboard || "Rangliste").replace(/^🏆\s*/, "");
                else lbBtn.innerText = t.btnLeaderboard;
            }
            const msgBtnLabel = document.getElementById("ui-btn-messages-label");
            if (msgBtnLabel) msgBtnLabel.innerText = currentLang === "de" ? "Chat" : currentLang === "nl" ? "Chat" : "Chat";
            const frSub = document.getElementById("ui-btn-friends-sub");
            if (frSub) frSub.innerText = currentLang === "de" ? "+ online" : "+ online";
            const frMain = document.querySelector("#ui-btn-friends-label .app-nav-label-main");
            if (frMain) frMain.innerText = currentLang === "de" ? "Freunde" : currentLang === "nl" ? "Vrienden" : "Friends";
            const dmInboxTitle = document.getElementById("ui-dm-inbox-title");
            if (dmInboxTitle) dmInboxTitle.innerText = currentLang === "de" ? "💬 Nachrichten" : currentLang === "nl" ? "💬 Berichten" : "💬 Messages";
            const dmInboxDesc = document.getElementById("ui-dm-inbox-desc");
            if (dmInboxDesc) dmInboxDesc.innerText = currentLang === "de"
                ? "Private Chats – auch ohne Lobby. Tippe auf eine Person, um zu antworten."
                : "Private chats – even without a lobby. Tap a person to reply.";
            const dmInboxClose = document.getElementById("ui-dm-inbox-close");
            if (dmInboxClose) {
                // Kleiner Zurück-Button: nur Pfeil, kein langer Text (sonst läuft Schrift raus)
                dmInboxClose.innerHTML = "←";
                dmInboxClose.setAttribute("aria-label", currentLang === "de" ? "Zurück" : currentLang === "nl" ? "Terug" : "Back");
                dmInboxClose.title = currentLang === "de" ? "Zurück" : currentLang === "nl" ? "Terug" : "Back";
            }
            const frBtn = document.getElementById("ui-btn-friends");
            if (frBtn) {
                const fl = document.getElementById("ui-btn-friends-label");
                // gestapeltes Label: nur Haupt-/Unterzeile setzen
                const frMain2 = document.querySelector("#ui-btn-friends-label .app-nav-label-main");
                const frSub2 = document.getElementById("ui-btn-friends-sub");
                if (frMain2) frMain2.innerText = currentLang === "de" ? "Freunde" : currentLang === "nl" ? "Vrienden" : "Friends";
                else if (fl) fl.innerText = currentLang === "de" ? "Freunde" : currentLang === "nl" ? "Vrienden" : "Friends";
                if (frSub2) frSub2.innerText = currentLang === "de" ? "+ online" : "+ online";
                else {
                    // Preserve badge if present
                    const badge = document.getElementById("hud-friend-req-badge");
                    const badgeHtml = badge ? badge.outerHTML : "";
                    frBtn.innerHTML = (t.btnFriends || "👥 Freunde") + " " + badgeHtml;
                }
            }
            const playersBtn = document.getElementById("ui-btn-players");
            if (playersBtn) {
                const pl = document.getElementById("ui-btn-players-label");
                if (pl) pl.innerText = (t.btnPlayers || "Spieler").replace(/^🌐\s*/, "");
                else playersBtn.innerText = t.btnPlayers;
            }
            const fbBtn = document.getElementById("ui-btn-feedback");
            if (fbBtn) {
                const fbl = document.getElementById("ui-btn-fb-label");
                if (fbl) fbl.innerText = (t.btnFeedback || "Feedback").replace(/^📝\s*/, "");
                else fbBtn.innerText = t.btnFeedback;
            }
            const profileBtn = document.getElementById("ui-btn-profile");
            if (profileBtn) {
                const prl = document.getElementById("ui-btn-profile-label");
                if (prl) prl.innerText = (t.btnProfile || "Profil").replace(/^👤\s*/, "");
                else profileBtn.innerText = t.btnProfile || (currentLang === "de" ? "👤 Profil" : currentLang === "nl" ? "👤 Profiel" : "👤 Profile");
            }
            const shopBtn = document.getElementById("ui-btn-shop");
            if (shopBtn) {
                const sl = document.getElementById("ui-btn-shop-label");
                if (sl) sl.innerText = (t.btnShop || "Shop").replace(/^🛒\s*/, "");
                else shopBtn.innerText = t.btnShop;
            }
            const leaveBtn = document.getElementById("leave-lobby-btn"); if (leaveBtn) leaveBtn.innerText = t.leaveBtn;
            const langLabel = document.getElementById("ui-lang-label-text"); if (langLabel) langLabel.innerText = t.langLabelText;

            // Setup / Lobby
            const mainTitle = document.getElementById("ui-title"); if (mainTitle) mainTitle.innerText = t.title;
            const mainSub = document.getElementById("ui-subtitle"); if (mainSub) mainSub.innerText = t.subtitle;
            const setupHead = document.getElementById("ui-setup-head"); if (setupHead) setupHead.innerText = t.setupHead;
            const privHint = document.getElementById("ui-private-lobby-hint");
            if (privHint) privHint.innerText = t.privateLobbyHint || (currentLang === "de"
                ? "🔑 Erstelle eine private Lobby und teile den Code mit deinen Freunden – oder tritt mit einem Code bei."
                : "🔑 Create a private lobby and share the code with friends – or join with a code.");
            const lmLbl = document.getElementById("ui-lobby-mode-label"); if (lmLbl && t.lobbyModeLabel) lmLbl.innerText = t.lobbyModeLabel;
            const lmAdult = document.getElementById("ui-mode-opt-adult"); if (lmAdult && t.modeOptAdult) lmAdult.innerText = t.modeOptAdult;
            const lmKids = document.getElementById("ui-mode-opt-kids"); if (lmKids && t.modeOptKids) lmKids.innerText = t.modeOptKids;
            const lwmLbl = document.getElementById("ui-lobby-wait-mode-label"); if (lwmLbl && t.lobbyWaitModeLabel) lwmLbl.innerText = t.lobbyWaitModeLabel;
            const lwmAdult = document.getElementById("ui-wait-mode-opt-adult"); if (lwmAdult && t.modeOptAdult) lwmAdult.innerText = t.modeOptAdult;
            const lwmKids = document.getElementById("ui-wait-mode-opt-kids"); if (lwmKids && t.modeBadgeKids) lwmKids.innerText = t.modeBadgeKids;
            try { applyChristmasSeasonTexts(); } catch (_) {}
            try { if (typeof applyLobbyModeUI === "function") applyLobbyModeUI(); } catch (_) {}
            const rateLbl = document.getElementById("ui-btn-rate-label");
            if (rateLbl) rateLbl.innerText = currentLang === "de" ? "Bewerten" : currentLang === "nl" ? "Beoordelen" : "Rate";
            const rateTitle = document.getElementById("ui-rate-title");
            if (rateTitle) rateTitle.innerText = t.rateGameTitle || rateTitle.innerText;
            const rateDesc = document.getElementById("ui-rate-desc");
            if (rateDesc) rateDesc.innerText = t.rateGameDesc || rateDesc.innerText;
            const rateSend = document.getElementById("ui-rate-send");
            if (rateSend) rateSend.innerText = t.rateGameSend || rateSend.innerText;
            try { updateRatingAvgUI(); } catch (_) {}
            try { loadRatingSummary(); } catch (_) {}
            try { updateShopEmoteButtons(); } catch (_) {}
            const hostBtn = document.getElementById("ui-host-btn"); if (hostBtn) hostBtn.innerText = t.hostBtn;
            const lobbyInp = document.getElementById("lobby-code-input"); if (lobbyInp) lobbyInp.placeholder = t.lobbyCodeInputPlaceholder;
            const joinBtn = document.getElementById("ui-join-btn"); if (joinBtn) joinBtn.innerText = t.joinBtn;
            const spectateBtn = document.getElementById("ui-spectate-btn"); if (spectateBtn) spectateBtn.innerText = t.spectateBtn;
            const specBadge = document.getElementById("hud-spectator-badge"); if (specBadge) specBadge.innerText = t.spectatorBadge;
            const chatHead = document.getElementById("ui-chat-head");
            if (chatHead) chatHead.innerText = t.chatHead || (currentLang === "de" ? "💬 Live-Chat" : currentLang === "nl" ? "💬 Live-chat" : "💬 Live Chat");
            const lobbyCodeLbl = document.getElementById("ui-lobby-code-label");
            if (lobbyCodeLbl) lobbyCodeLbl.innerText = t.lobbyCodeJoinLabel || (currentLang === "de" ? "Mit Code beitreten" : currentLang === "nl" ? "Meedoen met code" : "Join with code");
            const lookingLbl = document.getElementById("ui-looking-toggle-label");
            if (lookingLbl) lookingLbl.innerText = t.lookingToggleLabel || (currentLang === "de" ? "🔍 Mitspieler gesucht (öffentlich sichtbar)" : currentLang === "nl" ? "🔍 Spelers gezocht (openbaar zichtbaar)" : "🔍 Looking for players (publicly visible)");

            // Lobby Wartesaal
                        const lobbyCodeTitle = document.getElementById("ui-lobby-code-title");
            if (lobbyCodeTitle) {
                lobbyCodeTitle.textContent = (t.lobbyCodeTitle || "Lobby-Code:").replace(/\s*$/, "");
            }
            const dispEl = document.getElementById("display-code");
            if (dispEl && activeLobbyCode) dispEl.textContent = String(activeLobbyCode).toUpperCase();
            const copyBtn = document.getElementById("ui-copy-code-btn");
            if (copyBtn) copyBtn.textContent = t.copyCodeBtn || (currentLang === "de" ? "📋 Code kopieren" : currentLang === "nl" ? "📋 Code kopiëren" : "📋 Copy code");
            const shareCode = document.getElementById("ui-share-code"); if (shareCode) shareCode.innerText = t.shareCode;

            const startBtn = document.getElementById("start-btn"); if (startBtn) startBtn.innerText = t.startBtn;
            const localDesc = document.getElementById("ui-local-players-desc");
            if (localDesc) localDesc.innerText = currentLang === "de"
                ? "📱 Mitspieler ohne Gerät? Namen hier hinzufügen – nur du steuerst diese Sitze auf deinem Gerät."
                : "📱 Player without a device? Add their name here – only you control that seat on your device.";
            const addLocalBtn = document.getElementById("ui-add-local-player-btn");
            if (addLocalBtn) addLocalBtn.innerText = currentLang === "de" ? "+ Hinzufügen" : currentLang === "nl" ? "+ Toevoegen" : "+ Add";
            const localInput = document.getElementById("local-player-name-input");
            if (localInput) localInput.placeholder = currentLang === "de" ? "Name des Mitspielers" : currentLang === "nl" ? "Spelersnaam" : "Player name";
            const clientWait = document.getElementById("client-wait-msg"); if (clientWait) clientWait.innerText = t.clientWaitMsg;

            // Wahrheit / Pflicht
            const turnTitleEl = document.getElementById("wop-turn-title");
            if (turnTitleEl && players[currentPlayerIndex]) {
                const curName = getUserDisplayName(players[currentPlayerIndex], "Spieler");
                turnTitleEl.innerHTML = t.turnTitle + `<span style="color: var(--primary-color);">${escapeHtml(curName)}</span>`;
            }
            const choiceLabel = document.getElementById("ui-choice-label"); if (choiceLabel) choiceLabel.innerText = t.choiceLabel;
            const optTruth = document.getElementById("ui-opt-truth"); if (optTruth) optTruth.innerText = t.optTruth;
            const optDare = document.getElementById("ui-opt-dare"); if (optDare) optDare.innerText = t.optDare;
            const selectBtn = document.getElementById("ui-select-btn"); if (selectBtn) selectBtn.innerText = t.selectBtn;
            const taskIdeaBtn = document.getElementById("ui-task-idea-btn"); if (taskIdeaBtn && t.taskIdeaBtn) taskIdeaBtn.innerText = t.taskIdeaBtn;
            const kidsSafetyHintEl = document.getElementById("creator-kids-safety-hint"); if (kidsSafetyHintEl && t.kidsSafetyHint) kidsSafetyHintEl.innerText = t.kidsSafetyHint;
            const sendTaskBtn = document.getElementById("ui-send-task-btn"); if (sendTaskBtn) sendTaskBtn.innerText = t.sendTaskBtn;
            const customTaskInp = document.getElementById("custom-task-input"); if (customTaskInp) customTaskInp.placeholder = t.taskInputPlaceholder;
            const ansLabel = document.getElementById("ui-answer-label"); if (ansLabel) ansLabel.innerText = t.answerLabel;
            const ansInp = document.getElementById("player-answer-input"); if (ansInp) ansInp.placeholder = t.answerPlaceholder;
            const submitAnsBtn = document.getElementById("ui-submit-answer-btn"); if (submitAnsBtn) submitAnsBtn.innerText = t.submitAnswerBtn;
            const dareDoneBtn = document.getElementById("ui-dare-done-btn"); if (dareDoneBtn) dareDoneBtn.innerText = t.dareDoneBtn;
            const doneHead = document.getElementById("ui-done-head"); if (doneHead) doneHead.innerText = t.doneHead;
            const nextTurnBtn = document.getElementById("next-turn-btn"); if (nextTurnBtn) nextTurnBtn.innerText = t.nextTurnBtn;
            const waitOther = document.getElementById("ui-waiting-other"); if (waitOther) waitOther.innerText = t.waitingOther;

            // Rad / Chat / Notfall
            const wheelHead = document.getElementById("ui-wheel-head"); if (wheelHead) wheelHead.innerText = t.wheelHead;
            const wheelDesc = document.getElementById("ui-wheel-desc"); if (wheelDesc) wheelDesc.innerText = t.wheelDesc;
            const wheelCont = document.getElementById("wheel-container");
            const spinBtn = document.getElementById("spin-btn");
            if (gamePhase === "wheel" && lastWheelResult) {
                if (wheelCont) wheelCont.innerText = t.wheelResultBadge || "RESULT!";
                const resolvedWheel = resolveWheelSector(lastWheelResult.sectorIndex, lastWheelResult);
                const wheelTitleEl = document.getElementById("wheel-action-title");
                const wheelDescEl = document.getElementById("wheel-action-desc");
                if (wheelTitleEl) wheelTitleEl.innerText = resolvedWheel.title || "";
                if (wheelDescEl) wheelDescEl.innerText = resolvedWheel.desc || "";
                if (spinBtn) spinBtn.innerText = t.wheelRoundFinishedBtn || "🎡 Round finished";
            } else {
                if (wheelCont) {
                    const txt = (wheelCont.innerText || "").trim();
                    if (gamePhase !== "wheel" || !txt || txt === "Rad bereit!" || txt === "Wheel ready!" || txt === "Rad is klaar!") {
                        wheelCont.innerText = t.wheelReady;
                    }
                }
                if (spinBtn) {
                    spinBtn.innerText = (gamePhase === "wheel" && spinBtn.disabled)
                        ? (t.wheelSpinningBtn || "🎡 Wheel spinning automatically...")
                        : t.spinBtn;
                }
            }
            const nextRoundBtn = document.getElementById("next-round-btn");
            if (nextRoundBtn) {
                const hasUnvoted = getNextControllableUnvotedName(nextRoundVotedPlayers);
                if (!hasUnvoted && nextRoundVotedPlayers.length > 0) {
                    nextRoundBtn.innerText = t.wheelNextConfirmedBtn || "✅ Confirmed (Waiting for players…)";
                } else {
                    nextRoundBtn.innerText = t.nextRoundBtn;
                }
            }
            const waitOtherRound = document.getElementById("ui-waiting-other-round"); if (waitOtherRound) waitOtherRound.innerText = t.waitingOtherRound;
            const chatInp = document.getElementById("chat-input"); if (chatInp) chatInp.placeholder = t.chatPlaceholder;
            const chatSend = document.getElementById("ui-chat-send"); if (chatSend) chatSend.innerText = t.chatSend;
            const chatToLabel = document.getElementById("ui-chat-to-label"); if (chatToLabel) chatToLabel.innerText = t.chatToLabel || (currentLang === "de" ? "An:" : currentLang === "nl" ? "Aan:" : "To:");
            const chatToAll = document.getElementById("ui-chat-to-all"); if (chatToAll) chatToAll.innerText = t.chatToAll || (currentLang === "de" ? "🌐 Alle (öffentlich)" : currentLang === "nl" ? "🌐 Iedereen (openbaar)" : "🌐 Everyone (public)");
            refreshChatRecipientSelect();
            const kidsNow = (typeof isKidsMode === "function") && isKidsMode();
            const emDesc = document.getElementById("ui-emergency-desc"); if (emDesc) emDesc.innerText = kidsNow && t.kidsEmergencyDesc ? t.kidsEmergencyDesc : t.emergencyDesc;
            const leakBtn = document.getElementById("ui-leak-btn"); if (leakBtn) leakBtn.innerText = kidsNow && t.kidsLeakBtn ? t.kidsLeakBtn : t.leakBtn;
            const adminKickBtn = document.getElementById("ui-admin-kick-btn"); if (adminKickBtn) adminKickBtn.innerText = t.adminKickBtn || (currentLang === "de" ? "🛡️ Spieler kicken (Admin)" : currentLang === "nl" ? "🛡️ Speler kicken (Admin)" : "🛡️ Kick player (Admin)");

            // Spieler-Status Panel + Einstellungs-Modal
            const statusTitle = document.getElementById("status-panel-title");
            if (statusTitle) statusTitle.innerText = t.statusPanelTitle || (currentLang === "de" ? "📊 Spieler-Status" : currentLang === "nl" ? "📊 Spelerstatus" : "📊 Player Status");
            const statusBtn = document.getElementById("ui-btn-status-settings");
            if (statusBtn) statusBtn.innerText = t.statusSettingsBtn || (currentLang === "de" ? "⚙️ Status einstellen" : currentLang === "nl" ? "⚙️ Status instellen" : "⚙️ Set Status");
            const statusSetTitle = document.getElementById("ui-status-settings-title");
            if (statusSetTitle) statusSetTitle.innerText = t.statusSettingsTitle || (currentLang === "de" ? "⚙️ Mein Status einstellen" : currentLang === "nl" ? "⚙️ Mijn status instellen" : "⚙️ Set my status");
            const statusSetDesc = document.getElementById("ui-status-settings-desc");
            if (statusSetDesc) statusSetDesc.innerText = t.statusSettingsDesc || (currentLang === "de" ? "Stelle deine aktuellen Werte ein – sie werden live an die Lobby gesendet." : currentLang === "nl" ? "Stel je huidige waarden in – ze worden live naar de lobby gestuurd." : "Adjust your current values – they are sent live to the lobby.");
            const statusSetClose = document.getElementById("ui-status-settings-close");
            if (statusSetClose) statusSetClose.innerText = t.statusSettingsClose || (currentLang === "de" ? "Schließen" : currentLang === "nl" ? "Sluiten" : "Close");
            const statusLabelMap = [
                { id: "ui-toilet-label", valueId: "toilet-level-value", key: kidsNow ? "kidsToiletLabel" : "toiletLabel", fallbackDe: "💧 Blasenfüllstand / Pipi", fallbackEn: "💧 Bladder fill / Pee" },
                { id: "ui-horny-label", valueId: "horny-level-value", key: "hornyLabel", fallbackDe: "🔥 Horny-Level", fallbackEn: "🔥 Horny Level" },
                { id: "ui-alcohol-label", valueId: "alcohol-level-value", key: "alcoholLabel", fallbackDe: "🍺 Alkohol-Pegel", fallbackEn: "🍺 Alcohol Level" },
                { id: "ui-thirst-label", valueId: "thirst-level-value", key: "thirstLabel", fallbackDe: "💧 Durst", fallbackEn: "💧 Thirst" },
                { id: "ui-energy-label", valueId: "energy-level-value", key: "energyLabel", fallbackDe: "😴 Müdigkeit", fallbackEn: "😴 Tiredness" }
            ];
            statusLabelMap.forEach(({ id, valueId, key, fallbackDe, fallbackEn }) => {
                const lbl = document.getElementById(id);
                if (!lbl) return;
                const val = document.getElementById(valueId);
                const pct = val ? val.textContent : "0%";
                const text = t[key] || (currentLang === "de" ? fallbackDe : fallbackEn);
                lbl.innerHTML = `${text}: <span id="${valueId}">${pct}</span>`;
            });
            try { if (typeof applyLobbyModeUI === "function") applyLobbyModeUI(); } catch (_) {}

            // Footer
            const setHead = document.getElementById("ui-settings-head"); if (setHead) setHead.innerText = t.settingsHead || setHead.innerText;
            const setDesc = document.getElementById("ui-settings-desc"); if (setDesc) setDesc.innerText = t.settingsDesc || setDesc.innerText;
            const setHint = document.getElementById("ui-settings-xmas-hint");
            if (setHint) {
                setHint.innerText = isSilvesterSeason()
                    ? (t.settingsSilvesterHint || setHint.innerText)
                    : (t.settingsXmasHint || setHint.innerText);
            }
            const pwHead = document.getElementById("ui-pw-change-head"); if (pwHead && t.pwChangeHead) pwHead.innerText = t.pwChangeHead;
            const pwCurLbl = document.getElementById("ui-pw-current-label"); if (pwCurLbl && t.pwCurrentLabel) pwCurLbl.innerText = t.pwCurrentLabel;
            const pwCurInp = document.getElementById("pw-current"); if (pwCurInp && t.pwCurrentPlaceholder) pwCurInp.placeholder = t.pwCurrentPlaceholder;
            const pwNewLbl = document.getElementById("ui-pw-new-label"); if (pwNewLbl && t.pwNewLabel) pwNewLbl.innerText = t.pwNewLabel;
            const pwNewInp = document.getElementById("pw-new"); if (pwNewInp && t.pwNewPlaceholder) pwNewInp.placeholder = t.pwNewPlaceholder;
            const pwConfLbl = document.getElementById("ui-pw-confirm-label"); if (pwConfLbl && t.pwConfirmLabel) pwConfLbl.innerText = t.pwConfirmLabel;
            const pwConfInp = document.getElementById("pw-confirm"); if (pwConfInp && t.pwConfirmPlaceholder) pwConfInp.placeholder = t.pwConfirmPlaceholder;
            const pwShowLbl = document.getElementById("ui-pw-show-label"); if (pwShowLbl && t.pwShowLabel) pwShowLbl.innerText = t.pwShowLabel;
            const pwSaveBtn = document.getElementById("ui-pw-save-btn"); if (pwSaveBtn && t.pwSaveBtn && !pwSaveBtn.disabled) pwSaveBtn.innerText = t.pwSaveBtn;
            try { updateSnowToggleUI(); } catch (_) {}
            const footerRules = document.getElementById("ui-footer-rules"); if (footerRules) footerRules.innerText = t.footerRules || (currentLang === "de" ? "Regelwerk" : currentLang === "nl" ? "Regelwerk" : "Rules");
            const footerImp = document.getElementById("ui-footer-imprint"); if (footerImp) footerImp.innerText = t.footerImprint;
            const footerPriv = document.getElementById("ui-footer-privacy"); if (footerPriv) footerPriv.innerText = t.footerPrivacy;
            const avgLbl = t.footerAverages || (currentLang === "en" ? "Averages" : currentLang === "nl" ? "Gemiddelden" : "Durchschnitt");
            const footerAvg = document.getElementById("ui-footer-averages"); if (footerAvg) footerAvg.innerText = avgLbl;
            const authAvg = document.getElementById("auth-link-averages"); if (authAvg) authAvg.innerText = avgLbl;

            if (myName) {
                try { updateProfileModal(); } catch (e) {}
            }
            if (currentSharedResult && !document.getElementById("result-feedback-area").classList.contains("hidden")) {
                const fbPlayer = document.getElementById("feedback-player-name");
                if (fbPlayer) {
                    fbPlayer.innerText = currentLang === 'de'
                        ? `${currentSharedResult.targetPlayer} hat abgeschlossen!`
                        : currentLang === 'nl'
                        ? `${currentSharedResult.targetPlayer} is klaar!`
                        : `${currentSharedResult.targetPlayer} finished!`;
                }
                const fbTask = document.getElementById("feedback-task-info");
                if (fbTask) {
                    fbTask.innerText = currentLang === 'de'
                        ? `Aufgabe: "${currentSharedResult.taskText}"`
                        : currentLang === 'nl'
                        ? `Opdracht: "${currentSharedResult.taskText}"`
                        : `Task: "${currentSharedResult.taskText}"`;
                }
            }

            updatePlayerList(true);
        }

        function changeLanguageFromApp(forcedLang) {
            changeLanguage(forcedLang);
        }

// ==============================================================================
// 4. SPIELER-STATUS & LOKALE ZUSTANDSVARIABLEN
// ==============================================================================
        // --- ZENTRALES & FIREBASE PERSISTENTES SYSTEM ---
        let myName = "";
        let myEmail = "";
        let myRole = "user";
        // Master-Accounts – Rolle darf nie auf etwas anderes als "master" fallen.
        // Zusätzlich gilt jeder Account mit role === "master" in der DB (z. B. Lina) als Master.
        const MASTER_EMAILS = [
            "master@vibe.party",
            "christian.heinrich@omoflow.de"
        ].map(e => e.toLowerCase());
        const MASTER_EMAIL = MASTER_EMAILS[0];
        function isMasterAccount(email) {
            const e = String(email || "").trim().toLowerCase();
            return MASTER_EMAILS.includes(e);
        }
        function resolveRole(email, storedRole) {
            if (isMasterAccount(email)) return "master";
            // Gespeicherte Master-Rolle (z. B. Lina) nicht herabstufen
            if (String(storedRole || "").toLowerCase() === "master") return "master";
            return storedRole || "user";
        }
        let userXP = 0;
        let userCoins = 50;
        let monthlyCoins = 0;
        let monthlyCoinsMonth = "";
        let bestMonthlyCoins = 0;
        let bestMonthlyMonth = "";
        let userStreak = 0;       // Tages-Streak (Login pro Tag) – Profil
        let gameStreak = 0;       // Spiel-Streak (Runden ohne Leak) – HUD
        let lastLoginDate = ""; // YYYY-MM-DD – für tägliche Login-Streak
        // Session-/Runden-Stats (seit letztem Spielstart, für End-Screen)
        let sessionTruth = 0;
        let sessionDare = 0;
        let sessionXp = 0;
        let sessionCoins = 0;
        let sessionJokers = 0;
        let sessionPeakStreak = 0;
        let _roundStatsPendingAction = null; // "leave" | "leak" | "kick" | null
        let jokersUsedSkip = 0;
        let jokersUsedForce = 0;
        let userLevel = 1;
        let equippedAccessory = "";
        let avatarEmote = "😊";
        let unlockedItems = [];
        let unlockedThemes = [];
        let unlockedBadges = [];
        /** Freigeschaltete Profil-Emojis (Shop) – speichern das Emoji-Zeichen selbst */
        let unlockedEmotes = [];
                let totalPlaySeconds = 0;
        let playSessionCount = 0;
        let userCreatedAt = "";
        let lastMonthlyRecapSeen = "";
        let lastYearlyRecapSeen = "";
let truthCount = 0;
        let dareCount = 0;
        /** Verbrauchbare Joker (müssen im Shop gekauft werden) */
        let jokerSkipCount = 0;   // eigene Aufgabe überspringen
        let jokerForceCount = 0;  // anderen Spieler aussetzen
        let isSpectator = false;
        let currentTaskCreator = "";

        /** Kostenpflichtige Profil-Emojis (leicht teurer + erweitert) */
        const PREMIUM_EMOTES = [
            { emoji: "🌙", key: "moon", cost: 85, de: "Mond", en: "Moon" },
            { emoji: "🍀", key: "clover", cost: 65, de: "Kleeblatt", en: "Clover" },
            { emoji: "🎯", key: "target", cost: 110, de: "Zielscheibe", en: "Target" },
            { emoji: "🍕", key: "pizza", cost: 75, de: "Pizza", en: "Pizza" },
            { emoji: "🎮", key: "gamepad", cost: 120, de: "Controller", en: "Gamepad" },
            { emoji: "🚀", key: "rocket", cost: 150, de: "Rakete", en: "Rocket" },
            { emoji: "🐉", key: "dragon", cost: 215, de: "Drache", en: "Dragon" },
            { emoji: "🍦", key: "icecream", cost: 60, de: "Eis", en: "Ice cream" },
            { emoji: "🏆", key: "trophy", cost: 190, de: "Pokal", en: "Trophy" },
            { emoji: "⭐", key: "star", cost: 95, de: "Stern", en: "Star" },
            { emoji: "💎", key: "gem", cost: 200, de: "Diamant", en: "Diamond" },
            { emoji: "🌈", key: "rainbow", cost: 130, de: "Regenbogen", en: "Rainbow" },
            { emoji: "🌸", key: "blossom", cost: 70, de: "Blüte", en: "Blossom" },
            { emoji: "🎸", key: "guitar", cost: 140, de: "Gitarre", en: "Guitar" },
            { emoji: "⚽", key: "soccer", cost: 100, de: "Fußball", en: "Soccer" },
            { emoji: "🎭", key: "theatre", cost: 125, de: "Theater", en: "Theatre" },
            { emoji: "👽", key: "alien", cost: 160, de: "Alien", en: "Alien" },
            { emoji: "💫", key: "shooting", cost: 90, de: "Sternschnuppe", en: "Shooting star" },
            { emoji: "🐺", key: "wolf", cost: 175, de: "Wolf", en: "Wolf" },
            { emoji: "🐼", key: "panda", cost: 145, de: "Panda", en: "Panda" },
            { emoji: "🦁", key: "lion", cost: 185, de: "Löwe", en: "Lion" },
            { emoji: "🦋", key: "butterfly", cost: 80, de: "Schmetterling", en: "Butterfly" },
            { emoji: "🐙", key: "octopus", cost: 135, de: "Oktopus", en: "Octopus" },
            { emoji: "🪩", key: "disco", cost: 155, de: "Discokugel", en: "Disco ball" },
            { emoji: "🌶️", key: "chili", cost: 70, de: "Chili", en: "Chili" },
            { emoji: "🦄", key: "unicornFace", cost: 210, de: "Einhorn", en: "Unicorn" },
            { emoji: "🔮", key: "crystal", cost: 165, de: "Kristallkugel", en: "Crystal ball" },
            { emoji: "⚡", key: "bolt", cost: 115, de: "Blitz", en: "Lightning" }
        ];
        /** Weihnachts-Profil-Emojis: kaufbar nur 30.11.2026–28.12.2026 (Berlin); Besitz bleibt danach nutzbar */
        const XMAS_SHOP_EMOTES = [
            { emoji: "🎄", key: "xmasTree", cost: 90, de: "Tannenbaum", en: "Christmas tree", nl: "Kerstboom", seasonal: "xmas2026" },
            { emoji: "🎅", key: "santa", cost: 120, de: "Weihnachtsmann", en: "Santa", nl: "Kerstman", seasonal: "xmas2026" },
            { emoji: "🤶", key: "mrsClaus", cost: 120, de: "Frau Claus", en: "Mrs. Claus", nl: "Kerstvrouw", seasonal: "xmas2026" },
            { emoji: "🦌", key: "reindeer", cost: 100, de: "Rentier", en: "Reindeer", nl: "Rendier", seasonal: "xmas2026" },
            { emoji: "⛄", key: "snowman", cost: 85, de: "Schneemann", en: "Snowman", nl: "Sneeuwpop", seasonal: "xmas2026" },
            { emoji: "🎁", key: "gift", cost: 95, de: "Geschenk", en: "Gift", nl: "Cadeau", seasonal: "xmas2026" },
            { emoji: "🍪", key: "cookie", cost: 70, de: "Plätzchen", en: "Cookie", nl: "Koekje", seasonal: "xmas2026" },
            { emoji: "🔔", key: "bell", cost: 75, de: "Glocke", en: "Bell", nl: "Bel", seasonal: "xmas2026" },
            { emoji: "❄️", key: "snowflakeE", cost: 80, de: "Schneeflocke", en: "Snowflake", nl: "Sneeuwvlok", seasonal: "xmas2026" },
            { emoji: "🌟", key: "xmasStar", cost: 110, de: "Weihnachtsstern", en: "Holiday star", nl: "Kerstster", seasonal: "xmas2026" }
        ];
        /** Silvester-Profil-Emojis: kaufbar nur 29.12.2026–01.01.2027 (Berlin); Besitz bleibt danach nutzbar */
        const SILVESTER_SHOP_EMOTES = [
            { emoji: "🎆", key: "fireworks", cost: 110, de: "Feuerwerk", en: "Fireworks", nl: "Vuurwerk", seasonal: "silvester2026" },
            { emoji: "🎇", key: "sparkler", cost: 90, de: "Wunderkerze", en: "Sparkler", nl: "Sterretje", seasonal: "silvester2026" },
            { emoji: "🥂", key: "clinking", cost: 100, de: "Anstoßen", en: "Clinking glasses", nl: "Proosten", seasonal: "silvester2026" },
            { emoji: "🍾", key: "champagne", cost: 120, de: "Sektflasche", en: "Champagne", nl: "Champagne", seasonal: "silvester2026" },
            { emoji: "🎉", key: "partyPopper", cost: 85, de: "Party-Popper", en: "Party popper", nl: "Feestknaller", seasonal: "silvester2026" },
            { emoji: "🎊", key: "confetti", cost: 85, de: "Konfetti", en: "Confetti", nl: "Confetti", seasonal: "silvester2026" },
            { emoji: "🕛", key: "midnightClock", cost: 95, de: "Mitternacht", en: "Midnight", nl: "Middernacht", seasonal: "silvester2026" },
            { emoji: "🧨", key: "firecracker", cost: 105, de: "Knaller", en: "Firecracker", nl: "Rotje", seasonal: "silvester2026" },
            { emoji: "🍸", key: "cocktail", cost: 90, de: "Cocktail", en: "Cocktail", nl: "Cocktail", seasonal: "silvester2026" },
            { emoji: "🎈", key: "balloon", cost: 75, de: "Luftballon", en: "Balloon", nl: "Ballon", seasonal: "silvester2026" }
        ];
        function getBerlinDateKey(d = new Date()) {
            try {
                return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
            } catch (_) {
                return d.toISOString().slice(0, 10);
            }
        }
        function isChristmasShopSeason(d = new Date()) {
            const key = getBerlinDateKey(d);
            return key >= "2026-11-30" && key <= "2026-12-28";
        }
        /** Heiligabend-Special: exklusiv nur am 24.12.2026 (Europe/Berlin) */
        function isHeiligabendSpecial(d = new Date()) {
            return getBerlinDateKey(d) === "2026-12-24";
        }
        /** Silvester-Edition: 29.12.2026 bis 01.01.2027 (ab 02.01.2027 00:00 Berlin wieder normal) */
        function isSilvesterSeason(d = new Date()) {
            const key = getBerlinDateKey(d);
            return key >= "2026-12-29" && key <= "2027-01-01";
        }
        function getShopEmoteCatalog() {
            const list = PREMIUM_EMOTES.slice();
            if (isChristmasShopSeason()) {
                XMAS_SHOP_EMOTES.forEach(x => list.push(x));
            }
            if (isSilvesterSeason()) {
                SILVESTER_SHOP_EMOTES.forEach(x => list.push(x));
            }
            return list;
        }
        const FREE_EMOTES = ["😊", "🤩", "🥳", "😈", "🤖", "👻", "🐱", "🦊", "🐸", "💀", "🔥"];

        // --- IN-MEMORY CACHES ZUR PERFORMANCE-STEIGERUNG & FIREBASE-ENTLASTUNG ---
        let leaderboardCache = null;
        let leaderboardCacheTime = 0;
        const LEADERBOARD_CACHE_TTL = 45000; // 45s Cache

        let adminUserListCache = null;
        let adminUserListCacheTime = 0;
        const ADMIN_USER_CACHE_TTL = 30000; // 30s Cache

        let friendsListCache = null;
        let friendsListCacheTime = 0;
        const FRIENDS_CACHE_TTL = 20000; // 20s Cache

        function getLastActiveMillis(timestamp) {
            if (!timestamp) return 0;
            if (typeof timestamp.toMillis === "function") return timestamp.toMillis();
            if (typeof timestamp.toDate === "function") return timestamp.toDate().getTime();
            if (timestamp instanceof Date) return timestamp.getTime();
            if (typeof timestamp === "number") {
                // Sekunden vs. Millisekunden
                return timestamp < 1e12 ? timestamp * 1000 : timestamp;
            }
            if (typeof timestamp.seconds === "number") return timestamp.seconds * 1000;
            if (typeof timestamp === "string") {
                let clean = timestamp.trim();
                // SQLite: "YYYY-MM-DD HH:MM:SS" → ISO UTC
                if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}/.test(clean)) {
                    clean = clean.replace(' ', 'T');
                    if (!/[zZ]|[+-]\d{2}:?\d{2}$/.test(clean)) clean += 'Z';
                }
                const parsed = Date.parse(clean);
                return isNaN(parsed) ? 0 : parsed;
            }
            return 0;
        }

        let myPresenceStatus = "online";
        try {
            const savedPresence = localStorage.getItem("wop_presence_status_v1");
            myPresenceStatus = savedPresence ? normalizePresenceClient(savedPresence) : "online";
            localStorage.setItem("wop_presence_status_v1", myPresenceStatus);
        } catch (e) {}

        function normalizePresenceClient(value) {
            const v = String(value || "online").toLowerCase().trim();
            if (v === "away" || v === "abwesend" || v === "idle") return "away";
            if (v === "dnd" || v === "do_not_disturb" || v === "bitte_nicht_stören" || v === "bitte nicht stören") return "dnd";
            if (v === "offline" || v === "invisible") return "offline";
            return "online";
        }

        function presenceLabel(status) {
            const s = normalizePresenceClient(status);
            const t = translations[currentLang] || translations.de || {};
            if (s === "away") return t.presenceAway || (currentLang === "de" ? "Abwesend" : currentLang === "nl" ? "Afwezig" : "Idle");
            if (s === "dnd") return t.presenceDnd || (currentLang === "de" ? "Bitte nicht stören" : currentLang === "nl" ? "Niet storen" : "Do not disturb");
            if (s === "offline") return t.presenceOffline || "Offline";
            return t.presenceOnline || "Online";
        }

        function presenceColor(status) {
            const s = normalizePresenceClient(status);
            if (s === "away") return "#faa61a";
            if (s === "dnd") return "#ed4245";
            if (s === "offline") return "#888888";
            return "#28a745";
        }

        function presenceBadgeHtml(status) {
            const s = normalizePresenceClient(status);
            const label = presenceLabel(s);
            return `<span class="user-presence-badge user-presence-${s}"><span class="presence-dot presence-dot-${s}"></span>${label}</span>`;
        }

        /** true wenn Einladungen erlaubt (nur online / away) */
        function canInvitePresence(status) {
            const s = normalizePresenceClient(status);
            return s === "online" || s === "away";
        }

        function formatLastOnline(lastActive, isOnlineFlag, presenceStatus) {
            const ms = getLastActiveMillis(lastActive);
            const now = Date.now();
            const status = normalizePresenceClient(presenceStatus);

            // Wenn das Online-Flag false ist oder der Status 'offline' ist -> User ist strikt OFFLINE
            const isOnline = Boolean(isOnlineFlag) && status !== "offline";

            if (isOnline) {
                const effectiveStatus = (status && status !== "offline") ? status : "online";
                return {
                    isOnline: true,
                    presenceStatus: effectiveStatus,
                    text: presenceLabel(effectiveStatus),
                    color: presenceColor(effectiveStatus),
                    canInvite: canInvitePresence(effectiveStatus)
                };
            }

            if (!ms) {
                return {
                    isOnline: false,
                    presenceStatus: "offline",
                    text: currentLang === "de" ? "Noch nie online" : "Never online",
                    color: "#888888",
                    canInvite: false
                };
            }

            const diffSec = Math.max(0, Math.floor((now - ms) / 1000));
            const diffMin = Math.floor(diffSec / 60);
            const diffHours = Math.floor(diffMin / 60);
            const diffDays = Math.floor(diffHours / 24);

            let timeStr = "";
            if (diffMin < 1) {
                timeStr = currentLang === "de" ? "Gerade eben" : currentLang === "nl" ? "Zojuist" : "Just now";
            } else if (diffMin < 60) {
                timeStr = currentLang === "de" ? `vor ${diffMin} Min.` : `${diffMin}m ago`;
            } else if (diffHours < 24) {
                timeStr = currentLang === "de" ? `vor ${diffHours} Std.` : `${diffHours}h ago`;
            } else if (diffDays === 1) {
                const d = new Date(ms);
                const t = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
                timeStr = currentLang === "de" ? `gestern um ${t}` : `yesterday at ${t}`;
            } else if (diffDays < 7) {
                timeStr = currentLang === "de" ? `vor ${diffDays} Tagen` : `${diffDays}d ago`;
            } else {
                const d = new Date(ms);
                const dateStr = `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth()+1).padStart(2, "0")}.${d.getFullYear()}`;
                timeStr = currentLang === "de" ? `am ${dateStr}` : `on ${dateStr}`;
            }

            return {
                isOnline: false,
                presenceStatus: "offline",
                text: (currentLang === "de" ? "Zuletzt online: " : "Last online: ") + timeStr,
                color: "#aaaaaa",
                canInvite: false
            };
        }

        function applyPresenceLanguageUI() {
            const t = translations[currentLang] || translations.de || {};
            const head = document.getElementById("ui-presence-head");
            if (head) head.textContent = t.presenceHead || (currentLang === "de" ? "🟢 Online-Status" : "🟢 Online status");
            const desc = document.getElementById("ui-presence-desc");
            if (desc) {
                // Discord-Legende (Green = online …) gehört in den Profil-Online-Status
                const legend = t.presenceLegend || (currentLang === "de"
                    ? '<span class="ds-online">Grün = online</span> · <span class="ds-idle">Gelb = abwesend</span> · <span class="ds-dnd">Rot = bitte nicht stören</span> · <span class="ds-offline">Grau = offline</span>'
                    : '<span class="ds-online">Green = online</span> · <span class="ds-idle">Yellow = idle</span> · <span class="ds-dnd">Red = do not disturb</span> · <span class="ds-offline">Gray = offline</span>');
                const base = t.presenceDesc || "";
                desc.innerHTML = base + (base ? "<br>" : "") + legend;
            }
            const map = {
                online: t.presenceOnline || "Online",
                away: t.presenceAway || (currentLang === "de" ? "Abwesend" : currentLang === "nl" ? "Afwezig" : "Idle"),
                dnd: t.presenceDnd || (currentLang === "de" ? "Bitte nicht stören" : currentLang === "nl" ? "Niet storen" : "Do not disturb"),
                offline: t.presenceOffline || "Offline"
            };
            document.querySelectorAll("#presence-status-grid .presence-status-btn").forEach(btn => {
                const s = btn.getAttribute("data-status");
                const labelEl = btn.querySelector("span:last-child");
                if (labelEl && map[s]) labelEl.textContent = map[s];
            });
            updatePresenceButtonsUI();
        }

        function updatePresenceButtonsUI() {
            const t = translations[currentLang] || translations.de || {};
            const grid = document.getElementById("presence-status-grid");
            if (grid) {
                grid.querySelectorAll(".presence-status-btn").forEach(btn => {
                    const s = btn.getAttribute("data-status");
                    btn.classList.toggle("active", s === myPresenceStatus);
                });
            }
            // Compact pill stays selected until user changes it
            const pillBtn = document.getElementById("presence-pill-btn");
            const pillLabel = document.getElementById("presence-pill-label");
            const pillDot = document.getElementById("presence-pill-dot");
            if (pillLabel) pillLabel.textContent = presenceLabel(myPresenceStatus);
            if (pillDot) {
                pillDot.className = "presence-dot presence-dot-" + (myPresenceStatus || "online");
            }
            if (pillBtn) {
                const borderColors = { online: "rgba(59,165,93,0.55)", away: "rgba(250,166,26,0.55)", dnd: "rgba(237,66,69,0.55)", offline: "rgba(116,127,141,0.55)" };
                pillBtn.style.borderColor = borderColors[myPresenceStatus] || borderColors.online;
            }
            const menu = document.getElementById("presence-pill-menu");
            if (menu) menu.hidden = true;
            if (pillBtn) pillBtn.setAttribute("aria-expanded", "false");
            const hint = document.getElementById("ui-presence-hint");
            if (hint) {
                if (myPresenceStatus === "dnd") {
                    hint.textContent = t.presenceHintDnd || "";
                } else if (myPresenceStatus === "offline") {
                    hint.textContent = t.presenceHintOffline || "";
                } else if (myPresenceStatus === "away") {
                    hint.textContent = t.presenceHintAway || "";
                } else {
                    hint.textContent = t.presenceHintOnline || "";
                }
            }
        }

        async function setMyPresenceStatus(status) {
            if (!myEmail) return;
            const next = normalizePresenceClient(status);
            myPresenceStatus = next;
            try { localStorage.setItem("wop_presence_status_v1", next); } catch (e) {}
            updatePresenceButtonsUI();
            const sendViaRest = async () => {
                await fetch("/api/user/presence", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: myEmail, presenceStatus: next })
                }).catch(() => null);
                if (next !== "offline" && typeof window.wopIdentify === "function") {
                    window.wopIdentify(myEmail, myName, activeLobbyCode || "");
                }
            };
            try {
                const tok = (typeof window.__wopGetSessionToken === "function") ? window.__wopGetSessionToken() : "";
                if (window.wopSocket && window.wopSocket.connected && typeof window.wopSocket.emit === "function") {
                    let settled = false;
                    const fallbackTimer = setTimeout(() => {
                        if (!settled) {
                            settled = true;
                            sendViaRest();
                        }
                    }, 2000);
                    window.wopSocket.emit("user:setPresence", {
                        email: myEmail,
                        presenceStatus: next,
                        token: tok
                    }, (ack) => {
                        if (settled) return;
                        settled = true;
                        clearTimeout(fallbackTimer);
                        if (!ack || !ack.success) {
                            sendViaRest();
                        }
                    });
                } else {
                    await sendViaRest();
                }
            } catch (e) {
                console.warn("Presence update failed:", e);
            }
        }

        // Compact presence pill dropdown (stays selected until changed)
        (function initPresencePill() {
            function togglePillMenu(e) {
                if (e) e.stopPropagation();
                const btn = document.getElementById("presence-pill-btn");
                const menu = document.getElementById("presence-pill-menu");
                if (!btn || !menu) return;
                const open = menu.hidden;
                menu.hidden = !open;
                btn.setAttribute("aria-expanded", open ? "true" : "false");
            }
            document.addEventListener("click", (e) => {
                const wrap = document.getElementById("presence-status-grid");
                const menu = document.getElementById("presence-pill-menu");
                const btn = document.getElementById("presence-pill-btn");
                if (!menu || !btn) return;
                if (btn.contains(e.target)) {
                    togglePillMenu(e);
                    return;
                }
                if (wrap && !wrap.contains(e.target)) {
                    menu.hidden = true;
                    btn.setAttribute("aria-expanded", "false");
                }
            });
        })();

// ==============================================================================
// 5. CLOUD-SYNCHRONISATION & ONLINE-STATUS (HEARTBEAT)
// ==============================================================================
        // ==============================================================================
        // KONTO-FORTSCHRITT: sicheres Laden + lokales Backup (kein Reset bei Deploy/Reload)
        // ==============================================================================
        const PROGRESS_BACKUP_KEY = "wop_progress_backup_v1";
        let userDataHydrated = false;

        function numOr(value, fallback) {
            if (value === undefined || value === null || value === "") return fallback;
            const n = Number(value);
            return Number.isFinite(n) ? n : fallback;
        }

        function saveProgressBackup() {
            if (!myEmail || !hasOptionalCookieConsent()) return;
            try {
                const payload = {
                    email: String(myEmail).toLowerCase(),
                    name: myName || "",
                    xp: userXP,
                    coins: userCoins,
                    monthlyCoins: monthlyCoins,
                    monthlyCoinsMonth: monthlyCoinsMonth || "",
                    bestMonthlyCoins: Number(bestMonthlyCoins) || 0,
                    bestMonthlyMonth: bestMonthlyMonth || "",
                    streak: userStreak,
                    gameStreak: gameStreak,
                    accessory: equippedAccessory || "",
                    avatarEmote: avatarEmote || "😊",
                    items: Array.isArray(unlockedItems) ? unlockedItems : [],
                    themes: Array.isArray(unlockedThemes) ? unlockedThemes : [],
                    badges: Array.isArray(unlockedBadges) ? unlockedBadges : [],
                    emotes: Array.isArray(unlockedEmotes) ? unlockedEmotes : [],
                    totalPlaySeconds: totalPlaySeconds,
                    playSessionCount: playSessionCount,
                    truthCount: truthCount,
                    dareCount: dareCount,
                    jokerSkip: jokerSkipCount,
                    jokerForce: jokerForceCount,
                    jokersUsedSkip: jokersUsedSkip,
                    jokersUsedForce: jokersUsedForce,
                    lastLoginDate: lastLoginDate || "",
                    theme: (typeof document !== "undefined" && document.body) ? (isDefaultThemeName(document.body.className) ? "theme-default" : resolveThemeClass(document.body.className)) : "",
                    savedAt: Date.now()
                };
                localStorage.setItem(PROGRESS_BACKUP_KEY, JSON.stringify(payload));
            } catch (e) {}
        }

        function readProgressBackup() {
            try {
                const raw = localStorage.getItem(PROGRESS_BACKUP_KEY);
                if (!raw) return null;
                const b = JSON.parse(raw);
                if (!b || !b.email) return null;
                if (String(b.email).toLowerCase() !== String(myEmail || "").toLowerCase()) return null;
                // Backup max. 90 Tage
                if (b.savedAt && (Date.now() - b.savedAt > 90 * 24 * 60 * 60 * 1000)) return null;
                return b;
            } catch (e) {
                return null;
            }
        }

        /**
         * Schützt vor „frisch erstellt“-Cloud-Daten nach Deploy/Race:
         * Wenn Cloud wie Starter-Account aussieht, lokales Backup mit echtem Fortschritt nutzen.
         */
        function mergeCloudWithBackup(data) {
            const d = data && typeof data === "object" ? { ...data } : {};
            const backup = readProgressBackup();
            if (!backup) return d;

            const cloudXp = numOr(d.xp, 0);
            const cloudCoins = (d.coins === undefined || d.coins === null) ? null : numOr(d.coins, 0);
            const cloudItems = Array.isArray(d.items) ? d.items.length : 0;
            const cloudBadges = Array.isArray(d.badges) ? d.badges.length : 0;
            const looksFresh = cloudXp === 0
                && (cloudCoins === null || cloudCoins === 50 || cloudCoins === 0)
                && cloudItems === 0
                && cloudBadges === 0
                && numOr(d.streak, 0) === 0
                && numOr(d.truthCount, 0) === 0
                && numOr(d.dareCount, 0) === 0;

            const backupHasProgress = numOr(backup.xp, 0) > 0
                || numOr(backup.coins, 0) > 50
                || (Array.isArray(backup.items) && backup.items.length > 0)
                || (Array.isArray(backup.badges) && backup.badges.length > 0)
                || numOr(backup.truthCount, 0) > 0
                || numOr(backup.dareCount, 0) > 0
                || numOr(backup.streak, 0) > 0;

            if (looksFresh && backupHasProgress) {
                console.warn("Cloud-Stand wirkte wie Neukonto – Fortschritt aus lokalem Backup wiederhergestellt.");
                d.xp = backup.xp;
                d.coins = backup.coins;
                d.monthlyCoins = backup.monthlyCoins;
                d.monthlyCoinsMonth = backup.monthlyCoinsMonth;
                if (backup.bestMonthlyCoins != null) d.bestMonthlyCoins = backup.bestMonthlyCoins;
                if (backup.bestMonthlyMonth != null) d.bestMonthlyMonth = backup.bestMonthlyMonth;
                d.streak = backup.streak;
                if (backup.gameStreak != null) d.gameStreak = backup.gameStreak;;
                d.accessory = backup.accessory;
                d.avatarEmote = backup.avatarEmote;
                d.items = backup.items;
                d.themes = backup.themes;
                d.badges = backup.badges;
                d.emotes = backup.emotes;
                d.truthCount = backup.truthCount;
                if (backup.totalPlaySeconds != null) d.totalPlaySeconds = backup.totalPlaySeconds;
                if (backup.playSessionCount != null) d.playSessionCount = backup.playSessionCount;
                d.dareCount = backup.dareCount;
                d.jokerSkip = backup.jokerSkip;
                d.jokerForce = backup.jokerForce;
                d.jokersUsedSkip = backup.jokersUsedSkip;
                d.jokersUsedForce = backup.jokersUsedForce;
                if (backup.lastLoginDate) d.lastLoginDate = backup.lastLoginDate;
                if (backup.theme) d.theme = backup.theme;
                if (backup.name && !d.name) d.name = backup.name;
                return d;
            }

            // XP nie nach unten korrigieren, wenn Backup höher ist (Schutz vor Teil-Writes)
            if (numOr(backup.xp, 0) > cloudXp) {
                d.xp = backup.xp;
            }
            return d;
        }


        function getTodayKey() {
            const d = new Date();
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, "0");
            const day = String(d.getDate()).padStart(2, "0");
            return y + "-" + m + "-" + day;
        }

        function getYesterdayKey() {
            const d = new Date();
            d.setDate(d.getDate() - 1);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, "0");
            const day = String(d.getDate()).padStart(2, "0");
            return y + "-" + m + "-" + day;
        }

        /**
         * Login-Streak: +1 pro Tag, an dem man sich einloggt.
         * Gleicher Tag → unverändert. Gestern → +1. Lücke → auf 1 (heute).
         */
        function applyDailyLoginStreak() {
            const today = getTodayKey();
            const yesterday = getYesterdayKey();
            if (lastLoginDate === today) {
                return false; // schon heute gezählt
            }
            if (lastLoginDate === yesterday) {
                userStreak = Math.max(1, (Number(userStreak) || 0) + 1);
            } else {
                // Erster Login oder unterbrochene Serie
                userStreak = 1;
            }
            lastLoginDate = today;
            return true;
        }

        let _cloudProfileRetryTimer = null;
        let _cloudProfileRetryCount = 0;

        function hydrateStateFromLocalBackup() {
            const backup = readProgressBackup();
            if (!backup) return false;
            userXP = numOr(backup.xp, userXP);
            userCoins = backup.coins != null ? numOr(backup.coins, userCoins) : userCoins;
            monthlyCoins = backup.monthlyCoins != null ? numOr(backup.monthlyCoins, monthlyCoins) : monthlyCoins;
            if (backup.monthlyCoinsMonth) monthlyCoinsMonth = backup.monthlyCoinsMonth;
            if (backup.bestMonthlyCoins != null) bestMonthlyCoins = numOr(backup.bestMonthlyCoins, bestMonthlyCoins);
            if (backup.bestMonthlyMonth != null) bestMonthlyMonth = backup.bestMonthlyMonth;
            if (backup.streak != null) userStreak = numOr(backup.streak, userStreak);
            if (backup.gameStreak != null) gameStreak = numOr(backup.gameStreak, gameStreak);
            if (backup.accessory !== undefined) equippedAccessory = backup.accessory || "";
            if (backup.avatarEmote) avatarEmote = backup.avatarEmote;
            if (Array.isArray(backup.items)) unlockedItems = backup.items;
            if (Array.isArray(backup.themes)) unlockedThemes = backup.themes;
            if (Array.isArray(backup.badges)) unlockedBadges = backup.badges;
            if (Array.isArray(backup.emotes)) unlockedEmotes = backup.emotes.filter(Boolean);
            if (backup.truthCount != null) truthCount = numOr(backup.truthCount, truthCount);
            if (backup.dareCount != null) dareCount = numOr(backup.dareCount, dareCount);
            if (backup.totalPlaySeconds != null) totalPlaySeconds = numOr(backup.totalPlaySeconds, totalPlaySeconds);
            if (backup.playSessionCount != null) playSessionCount = numOr(backup.playSessionCount, playSessionCount);
            if (backup.jokerSkip != null) jokerSkipCount = numOr(backup.jokerSkip, jokerSkipCount);
            if (backup.jokerForce != null) jokerForceCount = numOr(backup.jokerForce, jokerForceCount);
            if (backup.jokersUsedSkip != null) jokersUsedSkip = numOr(backup.jokersUsedSkip, jokersUsedSkip);
            if (backup.jokersUsedForce != null) jokersUsedForce = numOr(backup.jokersUsedForce, jokersUsedForce);
            if (backup.lastLoginDate) lastLoginDate = backup.lastLoginDate;
            if (backup.theme) setTheme(backup.theme);
            if (backup.name && (!myName || myName === "Spieler")) myName = backup.name;
            calculateLevel();
            updateHUD();
            updateProfileModal();
            return true;
        }

        function scheduleCloudProfileRetry() {
            if (!myEmail || _cloudProfileRetryTimer) return;
            const delayMs = Math.min(30000, 4000 * Math.pow(1.5, Math.min(5, _cloudProfileRetryCount)));
            _cloudProfileRetryCount += 1;
            _cloudProfileRetryTimer = setTimeout(async () => {
                _cloudProfileRetryTimer = null;
                if (!myEmail) return;
                const ok = await loadUserDataFromCloud({ fromRetry: true });
                if (ok) {
                    _cloudProfileRetryCount = 0;
                    try { showLoggedInState(); } catch (_) {}
                }
            }, delayMs);
        }

        async function hydrateSessionTokenFromMe() {
            try {
                const res = await fetch("/api/auth/me", { cache: "no-store" });
                if (!res.ok) return { ok: false, status: res.status };
                const data = await res.json().catch(() => ({}));
                if (data && data.sessionToken && typeof window.__wopSetSessionToken === "function") {
                    window.__wopSetSessionToken(data.sessionToken);
                }
                return { ok: true, status: res.status, data };
            } catch (_) {
                return { ok: false, status: 0 };
            }
        }

        async function loadUserDataFromCloud(opts = {}) {
            if (!myEmail) return false;
            try {
                if (!opts.afterMeRecovery && typeof window.__wopGetSessionToken === "function" && !window.__wopGetSessionToken()) {
                    const preCheck = await hydrateSessionTokenFromMe();
                    if (preCheck.ok && preCheck.data && preCheck.data.user) {
                        myEmail = String(preCheck.data.user.email || myEmail).trim().toLowerCase();
                        try { window.myEmail = myEmail; } catch (_) {}
                        try { localStorage.setItem("wop_user_email_v6", myEmail); } catch (_) {}
                    } else if (preCheck.status === 401) {
                        console.warn("Sitzung abgelaufen oder ungültig (HTTP 401) - Logout.");
                        await logoutUser();
                        return false;
                    } else if (preCheck.status >= 500 || preCheck.status === 0 || preCheck.status === 429) {
                        hydrateStateFromLocalBackup();
                        scheduleCloudProfileRetry();
                        return false;
                    }
                }
                let docRef = db.collection("users").doc(myEmail);
                let doc = await docRef.get();
                if (doc.exists) {
                    _cloudProfileRetryCount = 0;
                    if (_cloudProfileRetryTimer) {
                        clearTimeout(_cloudProfileRetryTimer);
                        _cloudProfileRetryTimer = null;
                    }
                    let data = doc.data();
                    myName = getUserDisplayName(data, myName || "Spieler");
                    try { window.myEmail = myEmail; window.myName = myName; } catch (_) {}
                    // Master-Rolle ist fest an die Master-E-Mail gebunden und kann
                    // nicht durch veraltete/überschriebene Cloud-Daten verloren gehen.
                    myRole = resolveRole(myEmail, data.role);
                    if (data.presenceStatus) {
                        const loadedStatus = normalizePresenceClient(data.presenceStatus);
                        myPresenceStatus = loadedStatus;
                        try { localStorage.setItem("wop_presence_status_v1", myPresenceStatus); } catch (_) {}
                        try { updatePresenceButtonsUI(); } catch (e) {}
                    }

                    // Falls die Rolle in der Cloud falsch ist (z. B. nach Race/Bug),
                    // sofort wieder auf "master" korrigieren.
                    if (isMasterAccount(myEmail) && data.role !== "master") {
                        try {
                            await docRef.set({ role: "master" }, { merge: true });
                        } catch (e) {}
                    }

                    // Alte Accounts ohne "name" werden beim nächsten Laden repariert.
                    if ((!data.name || typeof data.name !== "string" || !data.name.trim()) &&
                        myName && myName !== "Spieler") {
                        try {
                            await docRef.set({ name: myName }, { merge: true });
                        } catch (e) {}
                    }
                    // Backup-Merge: verhindert „Konto zurückgesetzt“ nach Deploy/Reload
                    data = mergeCloudWithBackup(data);

                    // WICHTIG: 0 ist ein gültiger Wert – niemals "|| 50" / "|| 0" missbrauchen
                    userXP = numOr(data.xp, 0);
                    userCoins = (data.coins === undefined || data.coins === null)
                        ? 50
                        : numOr(data.coins, 0);
                    monthlyCoins = numOr(data.monthlyCoins, 0);
                    monthlyCoinsMonth = data.monthlyCoinsMonth || getCurrentMonthKey();
                    bestMonthlyCoins = numOr(data.bestMonthlyCoins, 0);
                    bestMonthlyMonth = data.bestMonthlyMonth || "";
                    userStreak = numOr(data.streak, 0);
                    gameStreak = numOr(data.gameStreak, 0);
                    equippedAccessory = data.accessory || "";
                    avatarEmote = data.avatarEmote || "😊";
                    unlockedItems = Array.isArray(data.items) ? data.items : [];
                    unlockedThemes = Array.isArray(data.themes) ? data.themes : [];
                    unlockedBadges = Array.isArray(data.badges) ? data.badges : [];
                    unlockedEmotes = Array.isArray(data.emotes) ? data.emotes.filter(Boolean) : [];
                    truthCount = numOr(data.truthCount, 0);
                    totalPlaySeconds = numOr(data.totalPlaySeconds, 0);
                    playSessionCount = numOr(data.playSessionCount, 0);
                    dareCount = numOr(data.dareCount, 0);
                    jokerSkipCount = numOr(data.jokerSkip, 0);
                    jokerForceCount = numOr(data.jokerForce, 0);
                    jokersUsedSkip = numOr(data.jokersUsedSkip, 0);
                    jokersUsedForce = numOr(data.jokersUsedForce, 0);
                    lastLoginDate = (typeof data.lastLoginDate === "string") ? data.lastLoginDate : "";
                    userCreatedAt = (typeof data.createdAt === "string") ? data.createdAt : "";
                    lastMonthlyRecapSeen = (typeof data.lastMonthlyRecapSeen === "string") ? data.lastMonthlyRecapSeen : "";
                    lastYearlyRecapSeen = (typeof data.lastYearlyRecapSeen === "string") ? data.lastYearlyRecapSeen : "";
                    {
                        const raw = Array.isArray(data.friends) ? data.friends : [];
                        myFriends = [...new Set(raw.map(e => String(e || "").trim().toLowerCase()).filter(Boolean))];
                    }
                    if (data.theme) setTheme(data.theme);
                    try { updateThemeShopButtons(); } catch (_) {}
                } else {
                    if (doc && doc.banned) {
                        console.warn("Konto gesperrt - Logout.");
                        await logoutUser();
                        return false;
                    }
                    if (doc && (doc.status === 401 || doc.status === 404)) {
                        if (doc.status === 401 && !opts.afterMeRecovery) {
                            const meCheck = await hydrateSessionTokenFromMe();
                            if (meCheck.ok && meCheck.data && meCheck.data.user) {
                                myEmail = String(meCheck.data.user.email || myEmail).trim().toLowerCase();
                                try { localStorage.setItem("wop_user_email_v6", myEmail); } catch (_) {}
                                return await loadUserDataFromCloud({ ...opts, afterMeRecovery: true });
                            }
                            if (meCheck.status >= 500 || meCheck.status === 0 || meCheck.status === 429) {
                                hydrateStateFromLocalBackup();
                                scheduleCloudProfileRetry();
                                return false;
                            }
                        }
                        console.warn("Sitzung ungültig oder Konto nicht gefunden (HTTP " + doc.status + ") - Logout.");
                        await logoutUser();
                        return false;
                    }
                    // Transiente Server-/Netzwerkfehler (5xx, 429, 0, usw.) dürfen niemals ausloggen!
                    console.warn("Vorübergehender Fehler beim Laden der Benutzerdaten (HTTP " + (doc && doc.status) + ") – Session bleibt aktiv.");
                    hydrateStateFromLocalBackup();
                    scheduleCloudProfileRetry();
                    return false;
                }
                if (typeof window.__wopGetSessionToken === "function" && !window.__wopGetSessionToken()) {
                    await hydrateSessionTokenFromMe().catch(() => {});
                }
                calculateLevel();
                const badgesBefore = (unlockedBadges || []).slice().sort().join("|");
                checkBadges();
                const badgesAfter = (unlockedBadges || []).slice().sort().join("|");
                // Tägliche Login-Streak (einmal pro Kalendertag +1)
                const streakChanged = applyDailyLoginStreak();
                updateHUD();
                updateProfileModal();
                userDataHydrated = true;
                saveProgressBackup();
                // Speichern bei neuen Badges oder geänderter Login-Streak
                const needPersist = badgesBefore !== badgesAfter || streakChanged;
                if (needPersist) {
                    await saveUserDataToCloud();
                } else {
                    updateOnlineStatus(true);
                }
                try { if (typeof checkHeiligabendReward === "function") checkHeiligabendReward(); } catch (_) {}
                checkAdminPermissions();
                startOnlineHeartbeat();
                return true;
            } catch (e) {
                console.error("Fehler beim Laden aus Cloud:", e);
                hydrateStateFromLocalBackup();
                scheduleCloudProfileRetry();
                return false;
            }
        }

        function getCurrentMonthKey() {
            const d = new Date();
            return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2, "0")}`;
        }

        function ensureMonthlyCoinReset() {
            const current = getCurrentMonthKey();
            if (monthlyCoinsMonth !== current) {
                const prevCoins = Math.max(0, Number(monthlyCoins) || 0);
                if (prevCoins > 0 && prevCoins > (Number(bestMonthlyCoins) || 0)) {
                    bestMonthlyCoins = prevCoins;
                    bestMonthlyMonth = monthlyCoinsMonth || "";
                }
                monthlyCoins = 0;
                monthlyCoinsMonth = current;
                return true;
            }
            return false;
        }

        function addMonthlyCoins(amount) {
            ensureMonthlyCoinReset();
            monthlyCoins += Math.max(0, Number(amount) || 0);
        }
        
        // Prüft regelmäßig den Monatswechsel. Am 1. des neuen Monats wird
        // die Monatsrangliste automatisch auf 0 gesetzt. Falls die Seite
        // beim Monatswechsel geschlossen war, passiert der Reset beim nächsten Öffnen.
        let monthlyResetTimer = null;
        function startMonthlyResetWatcher() {
            if (monthlyResetTimer) clearInterval(monthlyResetTimer);
            monthlyResetTimer = setInterval(async () => {
                const changed = ensureMonthlyCoinReset();
                if (changed && myEmail) {
                    await saveUserDataToCloud();
                    updateHUD();
                }
            }, 30000);
        }

        let _cloudSaveInFlight = false;
        let _cloudSaveQueued = false;
        async function saveUserDataToCloud() {
            if (!myEmail) return;
            if (_cloudSaveInFlight) {
                _cloudSaveQueued = true;
                return;
            }
            _cloudSaveInFlight = true;
            try {
                // Vor dem ersten erfolgreichen Laden keine Defaults in die Cloud schreiben
                if (!userDataHydrated && !(userXP > 0 || userCoins !== 50 || (unlockedItems || []).length)) {
                    return;
                }
                // WICHTIG: "friends" wird hier bewusst NICHT geschrieben!
                const roleToSave = resolveRole(myEmail, myRole);
                myRole = roleToSave;

                // Gegen Race: aktuellen Cloud-Stand lesen und XP/Fortschritt nie absenken
                try {
                    const snap = await db.collection("users").doc(myEmail).get();
                    if (snap.exists) {
                        const remote = snap.data() || {};
                        const remoteXp = numOr(remote.xp, 0);
                        if (remoteXp > userXP) userXP = remoteXp;
                        // Arrays vereinigen (nichts verlieren)
                        const union = (a, b) => [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])];
                        unlockedItems = union(unlockedItems, remote.items);
                        unlockedThemes = union(unlockedThemes, remote.themes);
                        unlockedBadges = union(unlockedBadges, remote.badges);
                        unlockedEmotes = union(unlockedEmotes, remote.emotes);
                        truthCount = Math.max(numOr(truthCount, 0), numOr(remote.truthCount, 0));
                        dareCount = Math.max(numOr(dareCount, 0), numOr(remote.dareCount, 0));
                        totalPlaySeconds = Math.max(numOr(totalPlaySeconds, 0), numOr(remote.totalPlaySeconds, 0));
                        playSessionCount = Math.max(numOr(playSessionCount, 0), numOr(remote.playSessionCount, 0));
                        jokersUsedSkip = Math.max(numOr(jokersUsedSkip, 0), numOr(remote.jokersUsedSkip, 0));
                        jokersUsedForce = Math.max(numOr(jokersUsedForce, 0), numOr(remote.jokersUsedForce, 0));
                        const remoteBestMonthly = numOr(remote.bestMonthlyCoins, 0);
                        if (remoteBestMonthly > (Number(bestMonthlyCoins) || 0)) {
                            bestMonthlyCoins = remoteBestMonthly;
                            if (remote.bestMonthlyMonth) bestMonthlyMonth = remote.bestMonthlyMonth;
                        }
                        if (!userDataHydrated) {
                            if (userCoins === 50 && remote.coins !== undefined && remote.coins !== null) {
                                userCoins = numOr(remote.coins, userCoins);
                            }
                            const curMonth = getCurrentMonthKey();
                            if ((remote.monthlyCoinsMonth || "") === curMonth && (Number(monthlyCoins) || 0) === 0) {
                                monthlyCoins = numOr(remote.monthlyCoins, 0);
                                monthlyCoinsMonth = curMonth;
                            }
                            if (!jokerSkipCount && remote.jokerSkip != null) jokerSkipCount = numOr(remote.jokerSkip, 0);
                            if (!jokerForceCount && remote.jokerForce != null) jokerForceCount = numOr(remote.jokerForce, 0);
                            if (!equippedAccessory && remote.accessory) equippedAccessory = remote.accessory;
                            if (avatarEmote === "😊" && remote.avatarEmote) avatarEmote = remote.avatarEmote;
                            if (isDefaultThemeName(document.body.className) && remote.theme && !isDefaultThemeName(remote.theme)) {
                                setTheme(remote.theme);
                            }
                        }
                        // Login-Streak: nur mergen wenn gleicher Login-Tag, sonst neuerer Stand gewinnt
                        const rLogin = (typeof remote.lastLoginDate === "string") ? remote.lastLoginDate : "";
                        if (rLogin && rLogin === lastLoginDate) {
                            userStreak = Math.max(numOr(userStreak, 0), numOr(remote.streak, 0));
                        } else if (rLogin && (!lastLoginDate || rLogin > lastLoginDate)) {
                            lastLoginDate = rLogin;
                            userStreak = numOr(remote.streak, userStreak);
                        }
                        gameStreak = Math.max(numOr(gameStreak, 0), numOr(remote.gameStreak, 0));
                    }
                } catch (e) {}

                await db.collection("users").doc(myEmail).set({
                    name: myName,
                    role: roleToSave,
                    xp: userXP,
                    coins: userCoins,
                    monthlyCoins: monthlyCoins,
                    monthlyCoinsMonth: monthlyCoinsMonth || getCurrentMonthKey(),
                    bestMonthlyCoins: Number(bestMonthlyCoins) || 0,
                    bestMonthlyMonth: bestMonthlyMonth || "",
                    streak: userStreak,
                    gameStreak: gameStreak,
                    accessory: equippedAccessory,
                    avatarEmote: avatarEmote,
                    items: unlockedItems,
                    themes: unlockedThemes,
                    badges: unlockedBadges,
                    emotes: unlockedEmotes,
                    truthCount: truthCount,
                    dareCount: dareCount,
                    totalPlaySeconds: totalPlaySeconds,
                    playSessionCount: playSessionCount,
                    jokerSkip: jokerSkipCount,
                    jokerForce: jokerForceCount,
                    jokersUsedSkip: jokersUsedSkip,
                    jokersUsedForce: jokersUsedForce,
                    lastLoginDate: lastLoginDate || "",
                    theme: (isDefaultThemeName(document.body.className) ? "theme-default" : resolveThemeClass(document.body.className)),
                    lastActive: firebase.firestore.FieldValue.serverTimestamp(),
                    currentLobby: activeLobbyCode || ""
                }, { merge: true });
                userDataHydrated = true;
                saveProgressBackup();
            } catch (e) {
                console.error("Fehler beim Speichern in Cloud:", e);
            } finally {
                _cloudSaveInFlight = false;
                if (_cloudSaveQueued) {
                    _cloudSaveQueued = false;
                    setTimeout(() => { saveUserDataToCloud(); }, 50);
                }
            }
        }
     
        async function updateOnlineStatus(status) {
            if (!myEmail) return;
            try {
                if (status) {
                    if (window.wopIdentify) {
                        window.wopIdentify(myEmail, myName, activeLobbyCode || "");
                        try { if (typeof trackUserIp === "function") trackUserIp(); } catch (_) {}
                        try { if (typeof checkAdventReward === "function") checkAdventReward(); } catch (_) {}
                    }
                } else {
                    if (window.wopDeidentify) {
                        window.wopDeidentify(myEmail);
                    }
                    const socketId = (window.wopSocket && window.wopSocket.id) ? window.wopSocket.id : "";
                    await fetch("/api/user/offline", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email: myEmail, socketId })
                    }).catch(() => {});
                }
            } catch(e) {}
        }

        // Online-Status mit Heartbeat: Ein Spieler bleibt nicht dauerhaft
        // als online markiert, wenn die Seite geschlossen oder beendet wurde.
        // Das hat keinen Einfluss auf die Lobby-Session oder den Reconnect.
        const ONLINE_HEARTBEAT_MS = 60000;
        const ONLINE_TIMEOUT_MS = 150000;
        let onlineHeartbeatTimer = null;
        let lobbyJoinTimeout = null;

        function startOnlineHeartbeat() {
            if (onlineHeartbeatTimer) clearInterval(onlineHeartbeatTimer);
            if (myEmail && !document.hidden) {
                updateOnlineStatus(true);
            }
            onlineHeartbeatTimer = setInterval(() => {
                if (myEmail && !document.hidden) {
                    updateOnlineStatus(true);
                }
            }, ONLINE_HEARTBEAT_MS);
        }

        // Live-Presence von anderen Clients (sofort offline / Statuswechsel)
        if (typeof window !== "undefined") {
            window.addEventListener("wop:presence", (ev) => {
                const p = (ev && ev.detail) || {};
                const email = String(p.email || "").toLowerCase();
                if (!email) return;
                if (myEmail && email === String(myEmail).toLowerCase()) {
                    if (p.presenceStatus && (p.selfSync || p.manual || p.isOnline)) {
                        myPresenceStatus = normalizePresenceClient(p.presenceStatus);
                        try { localStorage.setItem("wop_presence_status_v1", myPresenceStatus); } catch (_) {}
                        try { updatePresenceButtonsUI(); } catch (e) {}
                    }
                }
                // Freunde-/Online-, DM-Postfach- und Admin-Listen flackerfrei aktualisieren, wenn geöffnet
                try {
                    const friendsModal = document.getElementById("friends-modal");
                    if (friendsModal && !friendsModal.classList.contains("hidden")) {
                        clearTimeout(window.__friendsDebounceTimer);
                        window.__friendsDebounceTimer = setTimeout(() => {
                            renderFriendsList();
                        }, 120);
                    }
                    const friendsOnlineEl = document.getElementById("friends-online-list");
                    const legacyOnlineEl = document.getElementById("online-players-list");
                    const onlineList = (friendsOnlineEl && friendsOnlineEl.offsetParent !== null)
                        ? friendsOnlineEl
                        : ((legacyOnlineEl && legacyOnlineEl.offsetParent !== null) ? legacyOnlineEl : null);
                    if (onlineList) {
                        clearTimeout(window.__onlinePlayersDebounceTimer);
                        window.__onlinePlayersDebounceTimer = setTimeout(() => {
                            loadOnlinePlayersInto(onlineList);
                        }, 150);
                    }
                    const dmInboxModal = document.getElementById("dm-inbox-modal");
                    if (dmInboxModal && !dmInboxModal.classList.contains("hidden")) {
                        clearTimeout(window.__dmInboxPresenceTimer);
                        window.__dmInboxPresenceTimer = setTimeout(() => {
                            renderDmInbox();
                        }, 180);
                    }
                    const adminModal = document.getElementById("admin-modal");
                    if (adminModal && !adminModal.classList.contains("hidden")) {
                        clearTimeout(window.__adminListDebounceTimer);
                        window.__adminListDebounceTimer = setTimeout(() => {
                            adminUserListCache = null;
                            adminUserListCacheTime = 0;
                            renderAdminUserList();
                        }, 150);
                    }
                } catch (e) {}
            });
        }

        // Bei Rückkehr zum Tab sofort Status auffrischen
        if (typeof document !== "undefined") {
            document.addEventListener("visibilitychange", () => {
                if (!document.hidden && myEmail) {
                    updateOnlineStatus(true);
                }
            });
        }

        function stopOnlineHeartbeat() {
            if (onlineHeartbeatTimer) {
                clearInterval(onlineHeartbeatTimer);
                onlineHeartbeatTimer = null;
            }
        }

        // --- COIN-RANGLISTE (LEADERBOARD) ---
        async function openLeaderboard() {
            const container = document.getElementById("leaderboard-list");
            const t = translations[currentLang];
            ensureMonthlyCoinReset();
            container.innerHTML = t.lbLoading || "Lade Ranglisten...";
            document.getElementById("leaderboard-modal").classList.remove("hidden");
            saveActivePage({ page: "leaderboard" });

            // Tab styling
            const globalBtn = document.getElementById("lb-tab-global");
            const friendsBtn = document.getElementById("lb-tab-friends");
            if (globalBtn) globalBtn.className = currentLbTab === "global" ? "btn-green" : "btn-blue";
            if (friendsBtn) friendsBtn.className = currentLbTab === "friends" ? "btn-green" : "btn-blue";
            const metricTotalBtn = document.getElementById("lb-metric-total");
            const metricMonthlyBtn = document.getElementById("lb-metric-monthly");
            const metricLevelBtn = document.getElementById("lb-metric-level");
            if (metricTotalBtn) metricTotalBtn.className = currentLbMetric === "total" ? "btn-green" : "btn-blue";
            if (metricMonthlyBtn) metricMonthlyBtn.className = currentLbMetric === "monthly" ? "btn-green" : "btn-blue";
            if (metricLevelBtn) metricLevelBtn.className = currentLbMetric === "level" ? "btn-green" : "btn-blue";

            // Beschreibungstext anpassen
            const lbDescEl = document.getElementById("ui-lb-desc");
            if (lbDescEl) {
                if (currentLbMetric === "monthly") {
                    lbDescEl.innerText = currentLang === "de" ? "Die Spieler mit den meisten Coins diesen Monat:" : currentLang === "nl" ? "Spelers met de meeste munten deze maand:" : "Players with the most coins this month:";
                } else if (currentLbMetric === "level") {
                    lbDescEl.innerText = currentLang === "de" ? "Die Spieler mit dem höchsten Level (sortiert nach XP):" : currentLang === "nl" ? "Spelers met het hoogste level (gesorteerd op XP):" : "Players with the highest level (sorted by XP):";
                } else {
                    lbDescEl.innerText = t.lbDesc || (currentLang === "de" ? "Die Spieler mit den meisten Coins:" : currentLang === "nl" ? "Spelers met de meeste munten:" : "Players with the most coins:");
                }
            }

            try {
                let users = [];
                if (leaderboardCache && (Date.now() - leaderboardCacheTime < LEADERBOARD_CACHE_TTL)) {
                    users = leaderboardCache;
                } else {
                    const snapshot = await db.collection("users").get();
                    snapshot.forEach(doc => {
                        const data = doc.data() || {};
                        let m = Number(data.monthlyCoins) || 0;
                        const mm = data.monthlyCoinsMonth || "";
                        if (mm !== getCurrentMonthKey()) m = 0;
                        const xp = Number(data.xp) || 0;
                        users.push({
                            email: doc.id,
                            name: (typeof data.name === "string" && data.name.trim()) ? data.name.trim() : (currentLang === "de" ? "Party-Spieler" : currentLang === "nl" ? "Party-speler" : "Party Player"),
                            accessory: data.accessory || "",
                            coins: Number(data.coins) || 0,
                            monthlyCoins: m,
                            xp: xp,
                            level: levelFromXp(xp),
                            streak: Number(data.streak) || 0
                        });
                    });
                    leaderboardCache = users;
                    leaderboardCacheTime = Date.now();
                }

                // Filter for friends tab
                if (currentLbTab === "friends") {
                    if (!myFriends.length) {
                        container.innerHTML = `<span style="font-size:13px;color:#888;">${currentLang === "de" ? "Noch keine Freunde in der Liste. Füge Freunde hinzu, um ihre Rangliste zu sehen!" : currentLang === "nl" ? "Nog geen vrienden in de lijst. Voeg vrienden toe om hun ranking te zien!" : "No friends yet. Add friends to see their ranking!"}</span>`;
                        return;
                    }
                    users = users.filter(u => myFriends.includes(u.email) || u.email === myEmail);
                }

                const render = (title, key, icon) => {
                    const arr = users.slice().sort((a,b)=>b[key]-a[key]).slice(0,15);
                    const section = document.createElement("div");
                    section.style.marginBottom = "14px";
                    const h = document.createElement("h3");
                    h.textContent = title;
                    h.style.cssText = "margin:8px 0;color:#ffcc00;font-size:15px;";
                    section.appendChild(h);
                    if (!arr.length) {
                        const empty = document.createElement("span");
                        empty.style.cssText = "font-size:12px;color:#888;";
                        empty.textContent = currentLang === "de" ? "Keine Einträge." : currentLang === "nl" ? "Geen vermeldingen." : "No entries.";
                        section.appendChild(empty);
                    }
                    arr.forEach((data, i) => {
                        const row = document.createElement("div");
                        row.style.cssText = "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;background:rgba(255,255,255,.05);padding:8px;border-radius:6px;margin-bottom:5px;font-size:13px;gap:4px 8px;";
                        const isMe = data.email === myEmail;
                        const name = document.createElement("b");
                        const lvl = Number(data.level) || (typeof levelFromXp === "function" ? levelFromXp(data.xp) : 0);
                        const rankPart = (lvl > 0 && typeof rankBadgeHtml === "function") ? (" " + rankBadgeHtml(lvl, currentLang)) : "";
                        name.innerHTML = `${i+1}. ${i===0?'👑 ':i===1?'🥈 ':i===2?'🥉 ':''}${String(data.name||"").replace(/</g,"&lt;")}${rankPart}${isMe ? (currentLang === "de" ? " (Du)" : currentLang === "nl" ? " (Jij)" : " (You)") : ""}`;
                        if (isMe) name.style.color = "var(--primary-color)";
                        const left = document.createElement("div");
                        left.style.cssText = "flex:1 1 auto;min-width:0;overflow-wrap:anywhere;";
                        left.appendChild(name);
                        if (data.accessory) {
                            const a = document.createElement("span");
                            a.style.cssText = "font-size:11px;color:#aaa";
                            a.textContent = ` (${data.accessory})`;
                            left.appendChild(a);
                        }
                        const val = document.createElement("div");
                        val.style.cssText = "color:#ffcc00;font-weight:bold;text-align:right;font-size:12px;flex-shrink:0;";
                        if (key === "xp") {
                            val.textContent = `⭐ ${data.level} · ${data.xp} ${t.lbXpHint || "XP"}`;
                        } else {
                            val.textContent = `${icon} ${data[key]} ${t.lbCoins || "Coins"}`;
                        }
                        row.append(left, val);
                        section.appendChild(row);
                    });
                    container.appendChild(section);
                };

                container.innerHTML = "";
                const prefix = currentLbTab === "friends"
                    ? (currentLang === "de" ? "👥 Freunde – " : currentLang === "nl" ? "👥 Vrienden – " : "👥 Friends – ")
                    : (currentLang === "de" ? "🌍 " : "🌍 ");
                // Eine Liste je Metrik – Level-Rangliste sortiert nach XP
                if (currentLbMetric === "monthly") {
                    render(prefix + (t.lbMonthlyTitle || (currentLang === "de" ? "Monatliche Coin-Rangliste" : currentLang === "nl" ? "Maandelijkse muntenranking" : "Monthly coin ranking")), "monthlyCoins", "🪙");
                } else if (currentLbMetric === "level") {
                    // Sortierung über XP (key), Anzeige Level + XP
                    render(prefix + (t.lbLevelTitle || (currentLang === "de" ? "Level-Rangliste (nach XP)" : currentLang === "nl" ? "Level-ranking (op XP)" : "Level ranking (by XP)")), "xp", "⭐");
                } else {
                    render(prefix + (t.lbGlobalTitle || (currentLang === "de" ? "Allgemeine Coin-Rangliste" : currentLang === "nl" ? "All-time muntenranking" : "All-time coin ranking")), "coins", "💰");
                }
            } catch(e) {
                console.error(e);
                container.innerHTML = t.lbError || "Fehler beim Laden der Ranglisten.";
            }
        }

        function closeLeaderboardModal() {
            document.getElementById("leaderboard-modal")?.classList.add("hidden");
            clearActivePage();
        }
        window.closeLeaderboardModal = closeLeaderboardModal;

        function closeOnlinePlayersModal() {
            document.getElementById("online-players-modal")?.classList.add("hidden");
            clearActivePage();
        }
        window.closeOnlinePlayersModal = closeOnlinePlayersModal;


        async function openOnlinePlayersModal() {
            // Kompatibilität: öffnet Freunde-Seite → Tab Online
            if (typeof openFriendsModal === "function") {
                openFriendsModal();
                showFriendsTab("online");
                return;
            }

            let container = document.getElementById("online-players-list");
            container.innerHTML = currentLang === "de" ? "Suche online Spieler..." : "Searching online players...";
            document.getElementById("online-players-modal").classList.remove("hidden");

            try {
                // Wir holen weiterhin nur isOnline=true, prüfen aber zusätzlich
                // lastActive. Dadurch erscheinen Nutzer nicht dauerhaft online,
                // nur weil sie irgendwann einmal online waren.
                let snapshot = await db.collection("users").where("isOnline", "==", true).get();
                const now = Date.now();
                container.innerHTML = "";
                let found = false;

                if (!container.__wopOpBound) {
                    container.__wopOpBound = true;
                    container.addEventListener("click", (ev) => {
                        const btn = ev.target && ev.target.closest ? ev.target.closest("[data-op-act]") : null;
                        if (!btn) return;
                        const act = btn.getAttribute("data-op-act");
                        const email = btn.getAttribute("data-email") || "";
                        const name = btn.getAttribute("data-name") || "";
                        const lobby = btn.getAttribute("data-lobby") || "";
                        if (act === "spectate" && lobby) joinLobbyAsSpectator(lobby);
                        else if (act === "dm") openDirectMessage(email, name);
                        else if (act === "report") openReportUserModal(email, name);
                        else if (act === "friend") sendFriendRequest(email, name);
                        else if (act === "invite") sendGameInvite(email, name);
                    });
                }

                snapshot.forEach(doc => {
                    let data = doc.data() || {};
                    const docEmail = String(doc.id || data.email || "").trim().toLowerCase();
                    if (myEmail && docEmail && docEmail === String(myEmail).trim().toLowerCase()) return;
                    const playerName = getUserDisplayName(data);
                    const pStatus = normalizePresenceClient(data.presenceStatus);
                    const isRecentlyOnline = Boolean(data.isOnline) && pStatus !== "offline";

                    if (isRecentlyOnline) {
                        found = true;
                        let lobbyInfo = data.currentLobby ? ` · Lobby ${String(data.currentLobby).toUpperCase()}` : "";
                        const statusHtml = `${presenceBadgeHtml(pStatus)}<span style="color:#94a3b8;font-size:10px;">${escapeHtml(lobbyInfo)}</span>`;
                        const safeEmailAttr = escapeHtml(String(doc.id || ""));
                        const safeNameAttr = escapeHtml(playerName);
                        const safeDisplayName = escapeHtml(playerName);
                        const safeAccessory = escapeHtml(String(data.accessory || ""));
                        const safeLobbyAttr = escapeHtml(String(data.currentLobby || ""));
                        const spectateBtnHtml = (data.currentLobby && (myRole === "master" || myRole === "admin"))
                            ? `<button type="button" class="btn-purple" style="padding:4px 6px; font-size:10px; margin:0; width:auto; background:#6200ea;" data-op-act="spectate" data-lobby="${safeLobbyAttr}" title="${currentLang === 'de' ? 'Als Zuschauer beitreten' : 'Join as Spectator'}">👁️</button>`
                            : "";
                        const inviteBtn = canInvitePresence(pStatus)
                            ? `<button type="button" class="btn-green" style="padding:4px 8px; font-size:11px; margin:0; width:auto;" data-op-act="invite" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${currentLang === "de" ? "Einladen 📨" : "Invite 📨"}</button>`
                            : "";
                        container.innerHTML += `<div style="display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.05); padding:8px; border-radius:6px; margin-bottom:6px; font-size:12px;">
                            <div><b>${safeAccessory} ${safeDisplayName}</b><br>${statusHtml}</div>
                            <div style="display:flex;gap:3px;flex-wrap:wrap;justify-content:flex-end;">
                                ${spectateBtnHtml}
                                <button type="button" class="btn-blue" style="padding:4px 8px; font-size:11px; margin:0; width:auto;" data-op-act="dm" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${currentLang === "de" ? "💬 Nachricht" : currentLang === "nl" ? "💬 Bericht" : "💬 Message"}</button>
                                <button type="button" class="btn-danger" style="padding:4px 8px;font-size:11px;margin:0;width:auto;" data-op-act="report" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${escapeHtml((translations[currentLang]||{}).reportBtn || "🚩")}</button>
                                <button type="button" class="btn-blue" style="padding:4px 6px; font-size:10px; margin:0; width:auto;" data-op-act="friend" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">👥</button>
                                ${inviteBtn}
                            </div>
                        </div>`;
                    }
                });

                if (!found) {
                    container.innerHTML = `<span style="font-size:12px; color:#888;">${currentLang === "de" ? "Keine anderen Spieler online." : "No other players online."}</span>`;
                }
            } catch(e) {
                container.innerHTML = currentLang === "de" ? "Fehler beim Laden der Spieler." : currentLang === "nl" ? "Fout bij het laden van spelers." : "Error loading players.";
            }
        }

        async function sendGameInvite(targetEmail, targetName) {
            if (!activeLobbyCode) {
                alert(translations[currentLang]?.alertNeedLobbyHost || (currentLang === "de" ? "Du musst zuerst eine Lobby erstellen (Host), um jemanden einzuladen!" : currentLang === "nl" ? "Je moet eerst een lobby maken (Host) om iemand uit te nodigen!" : "You must first create a lobby (Host) to invite someone!"));
                return;
            }
            try {
                // Ziel-Status prüfen (dnd / offline → keine Einladung)
                let targetStatus = "online";
                try {
                    const snap = await db.collection("users").doc(String(targetEmail).toLowerCase()).get();
                    const d = snap && snap.data ? (snap.data() || {}) : {};
                    targetStatus = normalizePresenceClient(d.presenceStatus);
                    if (!d.isOnline && targetStatus !== "away" && targetStatus !== "online") {
                        targetStatus = "offline";
                    }
                } catch (_) {}
                if (!canInvitePresence(targetStatus)) {
                    const tt = translations[currentLang] || translations.de || {};
                    alert(targetStatus === "dnd"
                        ? (tt.alertInviteDnd || (currentLang === "de" ? "Dieser Spieler möchte nicht gestört werden." : currentLang === "nl" ? "Deze speler wil niet gestoord worden." : "This player does not want to be disturbed."))
                        : (tt.alertInviteOffline || (currentLang === "de" ? "Dieser Spieler ist offline." : currentLang === "nl" ? "Deze speler is offline." : "This player is offline.")));
                    return;
                }

                await db.collection("invites").add({
                    fromEmail: myEmail,
                    toEmail: targetEmail,
                    fromName: myName,
                    lobbyCode: activeLobbyCode,
                    timestamp: firebase.firestore.FieldValue.serverTimestamp()
                });
                alert(currentLang === "de" ? `Einladung an ${targetName} gesendet! 🚀` : `Invite sent to ${targetName}! 🚀`);
                document.getElementById("online-players-modal")?.classList.add("hidden");
            } catch(e) {
                const msg = (e && e.message) ? String(e.message) : "";
                if (/nicht gestört|do not disturb|offline|403/i.test(msg)) {
                    alert(msg);
                } else {
                    alert(translations[currentLang]?.alertInviteError || (currentLang === "de" ? "Fehler beim Senden der Einladung." : "Error sending invite."));
                }
            }
        }

        let incomingInviteLobby = "";
        let incomingInviteId = "";
        let inviteUnsubscribe = null;
        const _seenInviteIds = new Set();
        function listenForInvitations() {
            if (!myEmail) return;

            if (inviteUnsubscribe) {
                inviteUnsubscribe();
                inviteUnsubscribe = null;
            }

            inviteUnsubscribe = db.collection("invites")
                .where("toEmail", "==", myEmail)
                .onSnapshot(snapshot => {
                    snapshot.docChanges().forEach(change => {
                        if (change.type === "added") {
                            const data = change.doc.data();
                            incomingInviteId = change.doc.id;
                            incomingInviteLobby = data.lobbyCode || "";
                            const inviteKey = String(incomingInviteId || incomingInviteLobby || "");
                            const isNewInvite = inviteKey && !_seenInviteIds.has(inviteKey);
                            if (inviteKey) _seenInviteIds.add(inviteKey);

                            const msg = document.getElementById("invite-msg-text");
                            if (msg) {
                                msg.innerText = currentLang === "de"
                                    ? `${data.fromName || "Spieler"} hat dich in die Lobby ${String(incomingInviteLobby).toUpperCase()} eingeladen!`
                                    : `${data.fromName || "Player"} invited you to lobby ${String(incomingInviteLobby).toUpperCase()}!`;
                            }
                            document.getElementById("invite-modal").classList.remove("hidden");

                            if (typeof window.showSileoToast === "function") {
                                const toastTitle = data.fromName || (currentLang === "de" ? "Spieler" : "Player");
                                const toastDesc = currentLang === "de"
                                    ? `Lobby ${String(incomingInviteLobby).toUpperCase()} beitreten`
                                    : `Join lobby ${String(incomingInviteLobby).toUpperCase()}`;
                                const actionText = currentLang === "de" ? "Beitreten" : "Join";
                                window.showSileoToast(toastTitle, toastDesc, () => {
                                    acceptInvitation();
                                }, actionText, "🎮");
                            }

                            if (isNewInvite && isAppOutsideForeground() && typeof showAppNotification === "function") {
                                const de = currentLang === "de";
                                const lobbyUpper = String(incomingInviteLobby).toUpperCase();
                                showAppNotification(
                                    de ? "Lobby-Einladung 🎮" : "Lobby Invite 🎮",
                                    de
                                        ? `${data.fromName || "Ein Spieler"} hat dich in die Lobby ${lobbyUpper} eingeladen!`
                                        : `${data.fromName || "A player"} invited you to lobby ${lobbyUpper}!`,
                                    {
                                        tag: `invite-${incomingInviteId || lobbyUpper}`,
                                        type: "lobby_invite",
                                        lobbyCode: lobbyUpper
                                    }
                                );
                            }
                        }
                    });
                }, error => {
                    console.error("Fehler beim Überwachen von Einladungen:", error);
                });
        }

        async function acceptInvitation() {
            document.getElementById("invite-modal").classList.add("hidden");

            const lobby = incomingInviteLobby;
            const inviteId = incomingInviteId;
            incomingInviteLobby = "";
            incomingInviteId = "";

            if (inviteId) {
                try { await db.collection("invites").doc(inviteId).delete(); } catch (e) {
                    console.warn("Einladung konnte nicht gelöscht werden:", e);
                }
            }

            if (lobby) {
                document.getElementById("lobby-code-input").value = lobby;
                joinGame();
            }
        }

        async function rejectInvitation() {
            document.getElementById("invite-modal").classList.add("hidden");

            const inviteId = incomingInviteId;
            incomingInviteLobby = "";
            incomingInviteId = "";

            if (inviteId) {
                try { await db.collection("invites").doc(inviteId).delete(); } catch (e) {
                    console.warn("Einladung konnte nicht gelöscht werden:", e);
                }
            }
        }

// ==============================================================================
// 7. LEVEL-BERECHNUNG, HUD & PROFIL-MODAL
// ==============================================================================
        /**
         * Progressives Level-System: je höher das Level, desto mehr XP braucht man.
         * Level 1→2: 120 XP, 2→3: 170, 3→4: 220, … (+50 pro Stufe)
         * Formeln: XP für Stufe L→L+1 = 120 + (L-1)*50
         */
        function xpNeededForLevelUp(fromLevel) {
            const L = Math.max(1, Number(fromLevel) || 1);
            return 120 + (L - 1) * 50;
        }

        function levelFromXp(xp) {
            let level = 1;
            let remaining = Math.max(0, Number(xp) || 0);
            for (let i = 0; i < 500; i++) {
                const need = xpNeededForLevelUp(level);
                if (remaining < need) break;
                remaining -= need;
                level++;
            }
            return level;
        }

        function calculateLevel() {
            let level = 1;
            let remaining = Math.max(0, Number(userXP) || 0);
            // Schutz vor Endlosschleife bei extrem hohen XP-Werten
            for (let i = 0; i < 500; i++) {
                const need = xpNeededForLevelUp(level);
                if (remaining < need) break;
                remaining -= need;
                level++;
            }
            userLevel = level;
        }

        /** XP bis zum nächsten Level */
        function xpToNextLevel() {
            calculateLevel();
            let spent = 0;
            for (let L = 1; L < userLevel; L++) spent += xpNeededForLevelUp(L);
            return Math.max(0, xpNeededForLevelUp(userLevel) - (Math.max(0, userXP) - spent));
        }

        /** XP bereits im aktuellen Level + Bedarf bis Level-up */
        function getLevelXpProgress() {
            calculateLevel();
            let spent = 0;
            for (let L = 1; L < userLevel; L++) spent += xpNeededForLevelUp(L);
            const need = xpNeededForLevelUp(userLevel);
            const into = Math.max(0, Math.min(need, (Number(userXP) || 0) - spent));
            const remaining = Math.max(0, need - into);
            const pct = need > 0 ? Math.min(100, Math.round((into / need) * 100)) : 100;
            return { into, need, remaining, pct, level: userLevel };
        }


        /** Rang-Stufen nach Level (v2.0.71) */
        const RANK_TIERS = [
            { minLevel: 1,   id: "newbie",    emoji: "🌱", de: "Anfänger",     en: "Newbie",      nl: "Beginner" },
            { minLevel: 5,   id: "partygoer", emoji: "🎉", de: "Partygänger",  en: "Partygoer",   nl: "Feestganger" },
            { minLevel: 10,  id: "regular",   emoji: "🔥", de: "Stammspieler", en: "Regular",     nl: "Stamgast" },
            { minLevel: 20,  id: "pro",       emoji: "⭐", de: "Profi",        en: "Pro",         nl: "Pro" },
            { minLevel: 35,  id: "veteran",   emoji: "💎", de: "Veteran",      en: "Veteran",     nl: "Veteraan" },
            { minLevel: 50,  id: "legend",    emoji: "👑", de: "Legende",      en: "Legend",      nl: "Legende" },
            { minLevel: 75,  id: "mythic",    emoji: "🌟", de: "Mythos",       en: "Mythic",      nl: "Mythisch" },
            { minLevel: 100, id: "immortal",  emoji: "🏆", de: "Unsterblich",  en: "Immortal",    nl: "Onsterfelijk" }
        ];

        function getRankForLevel(level) {
            const L = Math.max(1, Number(level) || 1);
            let found = RANK_TIERS[0];
            for (let i = 0; i < RANK_TIERS.length; i++) {
                if (L >= RANK_TIERS[i].minLevel) found = RANK_TIERS[i];
                else break;
            }
            return found;
        }

        function getRankLabel(level, lang) {
            const r = getRankForLevel(level);
            const name = (lang === "en") ? r.en : (lang === "nl") ? r.nl : r.de;
            return r.emoji + " " + name;
        }

        function rankBadgeHtml(level, lang) {
            const L = Math.max(1, Number(level) || 1);
            const r = getRankForLevel(L);
            const name = (lang === "en") ? r.en : (lang === "nl") ? r.nl : r.de;
            const title = name + " (Level " + L + ")";
            return `<span class="wop-rank-badge rank-${r.id}" title="${title.replace(/"/g, "&quot;")}">${r.emoji}&nbsp;${name}</span>`;
        }

        function formatNameWithRank(name, level, lang) {
            const n = String(name || "").trim() || "Spieler";
            const L = Number(level) || 0;
            if (L < 1) return n.replace(/</g, "&lt;").replace(/>/g, "&gt;");
            return rankBadgeHtml(L, lang || currentLang) + " " + n.replace(/</g, "&lt;").replace(/>/g, "&gt;");
        }

        function updateRankAndMonthlyBestUI() {
            if (typeof calculateLevel === "function") calculateLevel();
            const rankEl = document.getElementById("profile-display-rank");
            if (rankEl) rankEl.innerHTML = rankBadgeHtml(userLevel, currentLang);
            const rankHud = document.getElementById("hud-rank-badge");
            if (rankHud) rankHud.innerHTML = rankBadgeHtml(userLevel, currentLang);
            const bestEl = document.getElementById("stat-best-monthly");
            if (bestEl) {
                const coins = Number(bestMonthlyCoins) || 0;
                const month = bestMonthlyMonth || "—";
                bestEl.textContent = coins > 0 ? (coins + " (" + month + ")") : "—";
            }
            const bestLabel = document.getElementById("ui-stat-best-monthly-label");
            if (bestLabel) {
                bestLabel.textContent = currentLang === "de"
                    ? "Bestes Monatsergebnis"
                    : currentLang === "nl"
                    ? "Beste maandresultaat"
                    : "Best monthly result";
            }
        }

        function updateProfileXpBar() {
            const prog = getLevelXpProgress();
            const fill = document.getElementById("profile-xp-bar-fill");
            const text = document.getElementById("profile-xp-bar-text");
            if (fill) fill.style.width = prog.pct + "%";
            if (text) {
                if (currentLang === "de") {
                    text.innerText = `${prog.into} / ${prog.need} XP · noch ${prog.remaining} XP bis Level ${prog.level + 1}`;
                } else {
                    text.innerText = `${prog.into} / ${prog.need} XP · ${prog.remaining} XP to level ${prog.level + 1}`;
                }
            }
        }

        function updateHUD() {
            document.getElementById("hud-streak").innerText = gameStreak;
            document.getElementById("hud-xp").innerText = userXP;
            document.getElementById("hud-coins").innerText = userCoins;
            const jokersEl = document.getElementById("hud-jokers");
            if (jokersEl) jokersEl.innerText = `${jokerSkipCount}/${jokerForceCount}`;
            const shopSkip = document.getElementById("shop-joker-skip-count");
            if (shopSkip) shopSkip.innerText = String(jokerSkipCount);
            const shopForce = document.getElementById("shop-joker-force-count");
            if (shopForce) shopForce.innerText = String(jokerForceCount);
            const btnSkipCnt = document.getElementById("joker-skip-btn-count");
            if (btnSkipCnt) btnSkipCnt.innerText = String(jokerSkipCount);
            const btnForceCnt = document.getElementById("joker-force-btn-count");
            if (btnForceCnt) btnForceCnt.innerText = String(jokerForceCount);
            const badge = document.getElementById("hud-spectator-badge");
            if (badge) {
                badge.classList.toggle("hidden", !isSpectator);
                badge.innerText = currentLang === "de" ? "👁️ ZUSCHAUER" : "👁️ SPECTATOR";
            }
        }

        function checkAdminPermissions() {
            let adminBtn = document.getElementById("btn-admin-panel");
            if (myRole === "master" || myRole === "admin" || myRole === "moderator") {
                adminBtn.classList.remove("hidden");
            } else {
                adminBtn.classList.add("hidden");
            }
            let spectateBtn = document.getElementById("ui-spectate-btn");
            if (spectateBtn) {
                if (myRole === "master" || myRole === "admin") {
                    spectateBtn.classList.remove("hidden");
                } else {
                    spectateBtn.classList.add("hidden");
                }
            }
            // Admin-Kick-Button (auch im Zuschauermodus sichtbar für Admin/Master)
            const kickBtn = document.getElementById("ui-admin-kick-btn");
            if (kickBtn) {
                if (myRole === "master" || myRole === "admin") {
                    kickBtn.classList.remove("hidden");
                } else {
                    kickBtn.classList.add("hidden");
                }
            }
        }

        function updateProfileModal() {
            // Shop: nur Coins anzeigen (Profil-Inhalte liegen im Profil-Modal)
            const coinsEl = document.getElementById("acc-display-coins");
            if (coinsEl) coinsEl.innerText = userCoins;

            refreshEmoteSelect();
            updateShopEmoteButtons();
            applyAccessoryStyle(equippedAccessory);

            // Profil-Modal mit aktualisieren, falls offen oder für Konsistenz
            fillProfileStats();
        }

        function fillProfileStats() {
            const setStat = (id, val) => {
                const el = document.getElementById(id);
                if (el) el.innerText = String(val);
            };
            setStat("stat-level", userLevel);
            setStat("stat-xp", userXP);
            setStat("stat-coins", userCoins);
            setStat("stat-monthly", monthlyCoins);
            if (typeof updateRankAndMonthlyBestUI === "function") updateRankAndMonthlyBestUI();
            setStat("stat-streak", userStreak);
            setStat("stat-truth", truthCount);
            setStat("stat-dare", dareCount);
            setStat("stat-total", (Number(truthCount) || 0) + (Number(dareCount) || 0));
            setStat("stat-jokers-used", (Number(jokersUsedSkip) || 0) + (Number(jokersUsedForce) || 0));
            setStat("stat-jokers-skip-used", Number(jokersUsedSkip) || 0);
            setStat("stat-jokers-force-used", Number(jokersUsedForce) || 0);
            setStat("stat-badges", (unlockedBadges || []).length);
            setStat("stat-items", (unlockedItems || []).length);
            setStat("stat-themes", (unlockedThemes || []).length);
            // Ø Spielzeit
            const avgEl = document.getElementById("stat-avg-play");
            if (avgEl) {
                const sessions = Math.max(0, Number(playSessionCount) || 0);
                const totalSec = Math.max(0, Number(totalPlaySeconds) || 0);
                if (sessions > 0 && totalSec > 0) {
                    const avg = Math.floor(totalSec / sessions);
                    avgEl.innerText = (typeof formatPlayDuration === "function" ? formatPlayDuration(avg) : formatTimer(avg));
                } else {
                    avgEl.innerText = "—";
                }
            }
            const avgLabel = document.getElementById("ui-stat-avg-play-label");
            if (avgLabel) {
                avgLabel.innerText = currentLang === "de" ? "Ø Spielzeit" : currentLang === "nl" ? "Gem. speeltijd" : "Avg play time";
            }

            // Persönliche Durchschnitte im Profil
            {
                const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
                const sessions = Math.max(0, Number(playSessionCount) || 0);
                const totalSec = Math.max(0, Number(totalPlaySeconds) || 0);
                const tCnt = Math.max(0, Number(truthCount) || 0);
                const dCnt = Math.max(0, Number(dareCount) || 0);
                const totalTasks = tCnt + dCnt;
                const xpVal = Math.max(0, Number(userXP) || 0);
                const coinsVal = Math.max(0, Number(userCoins) || 0);

                let daysSinceSignup = Math.max(1, Number(userStreak) || 1);
                let monthsSinceSignup = 1;
                if (userCreatedAt) {
                    const createdMs = Date.parse(userCreatedAt);
                    if (Number.isFinite(createdMs)) {
                        daysSinceSignup = Math.max(1, Math.floor((Date.now() - createdMs) / 86400000) + 1);
                        const startD = new Date(createdMs);
                        const nowD = new Date();
                        monthsSinceSignup = Math.max(
                            1,
                            (nowD.getFullYear() - startD.getFullYear()) * 12 + (nowD.getMonth() - startD.getMonth()) + 1
                        );
                    }
                }

                setStat(
                    "stat-avg-play-day",
                    totalSec > 0 ? (typeof formatPlayDuration === "function" ? formatPlayDuration(Math.round(totalSec / daysSinceSignup)) : formatTimer(Math.round(totalSec / daysSinceSignup))) : "—"
                );
                setStat("stat-avg-xp-session", sessions > 0 ? round1(xpVal / sessions) : "—");
                setStat("stat-avg-xp-day", round1(xpVal / daysSinceSignup));
                setStat("stat-avg-coins-session", sessions > 0 ? round1(coinsVal / sessions) : "—");
                setStat("stat-avg-coins-day", round1(coinsVal / daysSinceSignup));
                setStat("stat-avg-coins-month", round1(coinsVal / monthsSinceSignup));
                setStat("stat-avg-tasks-session", sessions > 0 ? round1(totalTasks / sessions) : "—");
                setStat("stat-avg-tasks-day", round1(totalTasks / daysSinceSignup));
                if (totalTasks > 0) {
                    const tPct = Math.round((tCnt / totalTasks) * 100);
                    setStat("stat-truth-dare-ratio", `${tPct}% / ${100 - tPct}%`);
                } else {
                    setStat("stat-truth-dare-ratio", "—");
                }
            }

            const nameEl = document.getElementById("profile-display-name");
            if (nameEl) nameEl.innerText = myName || "";
            const roleEl = document.getElementById("profile-display-role");
            if (roleEl) {
                roleEl.innerText = (myRole || "user").toUpperCase();
                if (myRole === "master") roleEl.style.background = "#ff0055";
                else if (myRole === "admin") roleEl.style.background = "#ff3300";
                else if (myRole === "moderator") roleEl.style.background = "#00bfff";
                else roleEl.style.background = "#666";
            }
            try {
                window.currentUserRole = myRole;
                if (typeof updateAdminApplyButtonVisibility === "function") updateAdminApplyButtonVisibility();
            } catch (_) {}
            const levelEl = document.getElementById("profile-display-level");
            if (levelEl) {
                levelEl.innerText = currentLang === "de"
                    ? `Partystufe ${userLevel} (${userXP} XP)`
                    : `Party Level ${userLevel} (${userXP} XP)`;
            }
            updateProfileXpBar();
            const pCoins = document.getElementById("profile-display-coins");
            if (pCoins) pCoins.innerText = userCoins;
            const pCoinsTxt = document.getElementById("ui-profile-coins-text");
            if (pCoinsTxt) pCoinsTxt.innerText = (translations[currentLang] || translations.de).coinsText || "Coins";
            const emoteSel = document.getElementById("avatar-emote-select");
            if (emoteSel) emoteSel.value = avatarEmote || "😊";
            const avatarEl = document.getElementById("profile-avatar-display");
            if (avatarEl) {
                if (avatarEl.childNodes[0] && avatarEl.childNodes[0].nodeType === 3) {
                    avatarEl.childNodes[0].textContent = avatarEmote || "😊";
                } else {
                    avatarEl.insertBefore(document.createTextNode(avatarEmote || "😊"), avatarEl.firstChild);
                }
            }
            applyAccessoryStyle(equippedAccessory);
            renderBadgeShowcase();
        }


        // --- System-Benachrichtigungen (außerhalb / Hintergrund) ---
        function isAppOutsideForeground() {
            if (typeof document === "undefined") return false;
            if (document.hidden || document.visibilityState !== "visible") return true;
            if (typeof document.hasFocus === "function" && !document.hasFocus()) return true;
            return false;
        }

        let appNotificationsEnabled = false;
        try {
            const savedNotifPref = localStorage.getItem("wop_notifications_v1");
            if (savedNotifPref === "1") {
                appNotificationsEnabled = true;
            } else if (savedNotifPref === null && typeof Notification !== "undefined" && Notification.permission === "granted") {
                appNotificationsEnabled = true;
                localStorage.setItem("wop_notifications_v1", "1");
            }
        } catch (e) {}

        function isAppNotificationsSupported() {
            return typeof window !== "undefined" && "Notification" in window;
        }

        function updateNotifSettingsUI() {
            const toggle = document.getElementById("notif-enable-toggle");
            const status = document.getElementById("ui-notif-status");
            const label = document.getElementById("ui-notif-toggle-label");
            const head = document.getElementById("ui-notif-head");
            const desc = document.getElementById("ui-notif-desc");
            const de = currentLang === "de";
            if (head) head.innerText = de ? "🔔 Benachrichtigungen" : "🔔 Notifications";
            if (desc) desc.innerText = de
                ? "Auch bei geschlossener / im Hintergrund laufender App (wenn erlaubt und als PWA installiert): z. B. neue Privatnachrichten. Bitte installieren und Benachrichtigungen erlauben."
                : "Also when the app is closed or in the background (if allowed and installed as PWA): e.g. new private messages. Please install and allow notifications.";
            if (label) label.innerText = de ? "Benachrichtigungen aktivieren" : "Enable notifications";
            if (!isAppNotificationsSupported()) {
                if (toggle) { toggle.checked = false; toggle.disabled = true; }
                if (status) status.innerText = de ? "Auf diesem Gerät nicht verfügbar." : "Not available on this device.";
                return;
            }
            if (toggle) {
                toggle.disabled = false;
                toggle.checked = !!appNotificationsEnabled && Notification.permission === "granted";
            }
            if (status) {
                if (Notification.permission === "denied") {
                    status.innerText = de
                        ? "Blockiert in den Browser-/Systemeinstellungen. Bitte dort erlauben."
                        : "Blocked in browser/system settings. Please allow there.";
                    status.style.color = "#fca5a5";
                } else if (appNotificationsEnabled && Notification.permission === "granted") {
                    status.innerText = de ? "Status: aktiv" : "Status: on";
                    status.style.color = "#86efac";
                } else {
                    status.innerText = de ? "Status: aus" : "Status: off";
                    status.style.color = "#94a3b8";
                }
            }
        }

        function urlBase64ToUint8Array(base64String) {
            const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
            const base64 = (base64String + padding).replace(/\-/g, "+").replace(/_/g, "/");
            const rawData = window.atob(base64);
            const outputArray = new Uint8Array(rawData.length);
            for (let i = 0; i < rawData.length; ++i) {
                outputArray[i] = rawData.charCodeAt(i);
            }
            return outputArray;
        }

        async function registerPushSubscription() {
            if (!myEmail || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
            try {
                if (Notification.permission !== "granted") return;
                if (localStorage.getItem("wop_notifications_v1") === "0") return;
                const reg = await navigator.serviceWorker.ready;
                if (!reg || !reg.pushManager) return;

                const keyRes = await fetch("/api/push/public-key");
                if (!keyRes.ok) return;
                const { publicKey } = await keyRes.json();
                if (!publicKey) return;

                const expectedKeyBytes = urlBase64ToUint8Array(publicKey);
                let sub = await reg.pushManager.getSubscription();
                if (sub && sub.options && sub.options.applicationServerKey) {
                    const existingBytes = new Uint8Array(sub.options.applicationServerKey);
                    const sameKey = existingBytes.length === expectedKeyBytes.length
                        && existingBytes.every((b, idx) => b === expectedKeyBytes[idx]);
                    if (!sameKey) {
                        try { await sub.unsubscribe(); } catch (_) {}
                        sub = null;
                    }
                }
                if (!sub) {
                    sub = await reg.pushManager.subscribe({
                        userVisibleOnly: true,
                        applicationServerKey: expectedKeyBytes
                    });
                }

                await fetch("/api/push/subscribe", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: String(myEmail).trim().toLowerCase(),
                        subscription: sub.toJSON()
                    })
                });
                console.log("✅ Web-Push auf Server registriert");
            } catch (err) {
                console.warn("Web-Push Registrierung:", err);
            }
        }
        window.registerPushSubscription = registerPushSubscription;

        async function setAppNotificationsEnabled(enabled) {
            if (!isAppNotificationsSupported()) {
                updateNotifSettingsUI();
                return;
            }
            if (enabled) {
                let perm = Notification.permission;
                if (perm !== "granted") {
                    try {
                        perm = await Notification.requestPermission();
                    } catch (e) {
                        perm = Notification.permission;
                    }
                }
                if (perm !== "granted") {
                    appNotificationsEnabled = false;
                    try { localStorage.setItem("wop_notifications_v1", "0"); } catch (e) {}
                    updateNotifSettingsUI();
                    alert(currentLang === "de"
                        ? "Benachrichtigungen wurden nicht erlaubt. Du kannst das in den Browser- oder Systemeinstellungen ändern."
                        : "Notifications were not allowed. You can change this in browser or system settings.");
                    return;
                }
                appNotificationsEnabled = true;
                try { localStorage.setItem("wop_notifications_v1", "1"); } catch (e) {}

                // Web-Push für mobile Hintergrund-Benachrichtigungen registrieren
                registerPushSubscription();

                // Test-Benachrichtigung
                showAppNotification(
                    currentLang === "de" ? "Benachrichtigungen aktiv" : "Notifications enabled",
                    currentLang === "de"
                        ? "Du wirst über neue Privatnachrichten informiert (auch im Hintergrund)."
                        : "You will be notified about new private messages (also in background).",
                    { tag: "wop-notif-test" }
                );
            } else {
                appNotificationsEnabled = false;
                try { localStorage.setItem("wop_notifications_v1", "0"); } catch (e) {}
                // Bei Deaktivierung Subscription auflösen
                try {
                    if ("serviceWorker" in navigator) {
                        const reg = await navigator.serviceWorker.ready;
                        const sub = await reg.pushManager.getSubscription();
                        if (sub) {
                            await fetch("/api/push/unsubscribe", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ endpoint: sub.endpoint })
                            });
                            await sub.unsubscribe();
                        }
                    }
                } catch (e) {}
            }
            updateNotifSettingsUI();
        }

        async function showAppNotification(title, body, data) {
            if (!appNotificationsEnabled) return;
            if (!isAppNotificationsSupported()) return;
            if (Notification.permission !== "granted") return;
            data = data || {};
            const payload = {
                title: title || "Wahrheit oder Pflicht",
                body: body || "",
                icon: "./icon-192.png",
                badge: "./favicon-48.png",
                tag: data.tag || "wop-notify",
                data: Object.assign({ url: "./" }, data)
            };
            // Bevorzugt über Service Worker (funktioniert besser im Hintergrund / bei installierter PWA)
            try {
                if (navigator.serviceWorker) {
                    const reg = await navigator.serviceWorker.ready;
                    if (reg && reg.active) {
                        // An SW posten (SW zeigt die Notification auch wenn Seite im Hintergrund/geschlossen ist)
                        reg.active.postMessage({
                            type: "SHOW_NOTIFICATION",
                            title: payload.title,
                            body: payload.body,
                            icon: payload.icon,
                            badge: payload.badge,
                            tag: payload.tag,
                            data: payload.data
                        });
                        return;
                    }
                    if (reg && reg.showNotification) {
                        await reg.showNotification(payload.title, {
                            body: payload.body,
                            icon: payload.icon,
                            badge: payload.badge,
                            tag: payload.tag,
                            renotify: true,
                            data: payload.data
                        });
                        return;
                    }
                }
            } catch (e) {
                console.warn("SW notification failed, fallback:", e);
            }
            try {
                const n = new Notification(payload.title, {
                    body: payload.body,
                    icon: payload.icon,
                    tag: payload.tag,
                    data: payload.data
                });
                n.onclick = function () {
                    try { window.focus(); } catch (e) {}
                    n.close();
                    if (data.fromEmail) {
                        try { openDirectMessage(data.fromEmail, data.fromName || ""); } catch (e) {}
                    }
                };
            } catch (e) {
                console.warn("Notification failed:", e);
            }
        }

        function showAppToast(title, body, onClick, actionLabel, icon) {
            const safeTitle = String(title || "Wahrheit oder Pflicht");
            const safeBody = String(body || "");
            if (typeof window.showSileoToast === "function" && safeBody) {
                try {
                    window.showSileoToast(safeTitle, safeBody, onClick || null, actionLabel || "", icon || "🔔");
                    return;
                } catch (_) {}
            }
            try {
                let container = document.getElementById("wop-app-toast-container");
                if (!container) {
                    container = document.createElement("div");
                    container.id = "wop-app-toast-container";
                    container.className = "wop-app-toast-container";
                    document.body.appendChild(container);
                }
                const el = document.createElement("div");
                el.className = "wop-app-toast";
                const strong = document.createElement("strong");
                strong.textContent = (icon ? icon + " " : "") + safeTitle;
                el.appendChild(strong);
                if (safeBody) {
                    const desc = document.createElement("div");
                    desc.textContent = safeBody;
                    el.appendChild(desc);
                }
                el.addEventListener("click", () => {
                    try { el.remove(); } catch (_) {}
                    if (typeof onClick === "function") {
                        try { onClick(); } catch (_) {}
                    }
                });
                container.appendChild(el);
                setTimeout(() => { try { el.remove(); } catch (_) {} }, 6500);
            } catch (_) {}
        }

        function showToast(msg) {
            const text = String(msg || "").trim();
            if (!text) return;
            showAppToast("Wahrheit oder Pflicht", text, null, "", "✨");
        }

        window.setAppNotificationsEnabled = setAppNotificationsEnabled;
        window.showAppNotification = showAppNotification;
        window.showAppToast = showAppToast;
        window.showToast = showToast;

        if (navigator.serviceWorker) {
            navigator.serviceWorker.addEventListener("message", (event) => {
                const msg = event.data || {};
                if (msg.type === "NOTIFICATION_CLICK") {
                    const d = msg.data || {};
                    if (d.type === "feedback_status") {
                        try { openFeedbackModal(); } catch (e) {}
                    } else if (d.type === "friend_request") {
                        try { openFriendsModal("requests"); } catch (e) {}
                    } else if (d.type === "lobby_invite") {
                        try { window.focus(); } catch (e) {}
                    } else if (d.fromEmail) {
                        try { openDirectMessage(d.fromEmail, d.fromName || ""); } catch (e) {}
                    } else {
                        try { openDmInbox(); } catch (e) {}
                    }
                }
            });
        }

        // Meldet dem Service Worker via BroadcastChannel und postMessage, ob die App im Vordergrund aktiv ist (unterdrückt Doppel-Push)
        let visBroadcast = null;
        try { visBroadcast = new BroadcastChannel("wop_visibility_channel"); } catch (e) {}

        function postSwVisibility(isVis) {
            const now = Date.now();
            const msg = { type: "CLIENT_VISIBILITY", visible: Boolean(isVis), timestamp: now };
            if (visBroadcast) {
                try { visBroadcast.postMessage(msg); } catch (e) {}
            }
            if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
                try { navigator.serviceWorker.controller.postMessage(msg); } catch (e) {}
            }
        }

        function reportAppVisibilityToSw() {
            const isVis = !isAppOutsideForeground();
            postSwVisibility(isVis);
        }
        document.addEventListener("visibilitychange", reportAppVisibilityToSw);
        window.addEventListener("focus", reportAppVisibilityToSw);
        window.addEventListener("blur", reportAppVisibilityToSw);
        window.addEventListener("pagehide", () => postSwVisibility(false));
        window.addEventListener("beforeunload", () => postSwVisibility(false));
        setInterval(() => {
            if (!isAppOutsideForeground()) {
                postSwVisibility(true);
            }
        }, 8000);
        reportAppVisibilityToSw();


        function openProfileModal() {
            closeAppPagesExcept("profile-modal");
            setBottomNavActive("ui-btn-profile");
            fillProfileStats();
            try { updateNotifSettingsUI(); } catch (e) {}
            try { updatePresenceButtonsUI(); } catch (e) {}
            try { updateSnowToggleUI(); } catch (e) {}
            const modal = document.getElementById("profile-modal");
            if (modal) modal.classList.remove("hidden");
            saveActivePage({ page: "profile" });
        }

        function closeProfileModal() {
            const modal = document.getElementById("profile-modal");
            if (modal) modal.classList.add("hidden");
            try { closeSettingsModal(); } catch (_) {}
            setBottomNavActive(null);
            clearActivePage();
        }
        window.closeProfileModal = closeProfileModal;


        /** Badge-Katalog für die Showcase-Anzeige (Kategorien wie im Profil) */
        function getBadgeCatalog() {
            const de = currentLang === "de";
            const totalTasks = (Number(truthCount) || 0) + (Number(dareCount) || 0);
            const bestStreak = Math.max(Number(gameStreak) || 0, Number(userStreak) || 0);
            const coins = Number(userCoins) || 0;
            const level = Number(userLevel) || 1;
            const truths = Number(truthCount) || 0;
            const dares = Number(dareCount) || 0;
            // Erreichbare Trophäen mit den klassischen Spiel-Namen + Stufen
            return [
                {
                    id: "erfolge",
                    title: de ? "Erfolge" : "Achievements",
                    items: [
                        { id: "🌟 Erste Schritte", name: de ? "Erste Schritte" : "First Steps", current: totalTasks, target: 1, tier: "bronze" },
                        { id: "🔥 10 Pflichten", name: de ? "10 Pflichten" : "10 Dares", current: dares, target: 10, tier: "bronze" },
                        { id: "🔥 25 Pflichten", name: de ? "25 Pflichten" : "25 Dares", current: dares, target: 25, tier: "silver" },
                        { id: "🔥 50 Pflichten", name: de ? "50 Pflichten" : "50 Dares", current: dares, target: 50, tier: "gold" },
                        { id: "🔥 100 Pflichten", name: de ? "100 Pflichten" : "100 Dares", current: dares, target: 100, tier: "platinum" },
                        { id: "💡 10 Wahrheiten", name: de ? "10 Wahrheiten" : "10 Truths", current: truths, target: 10, tier: "bronze" },
                        { id: "💡 25 Wahrheiten", name: de ? "25 Wahrheiten" : "25 Truths", current: truths, target: 25, tier: "silver" },
                        { id: "💡 50 Wahrheiten", name: de ? "50 Wahrheiten" : "50 Truths", current: truths, target: 50, tier: "gold" },
                        { id: "💡 100 Wahrheiten", name: de ? "100 Wahrheiten" : "100 Truths", current: truths, target: 100, tier: "platinum" },
                        { id: "⚡ Streak-Monster", name: de ? "Streak-Monster" : "Streak Monster", current: bestStreak, target: 5, tier: "bronze" },
                        { id: "⚡ Streak-Legende", name: de ? "Streak-Legende" : "Streak Legend", current: bestStreak, target: 15, tier: "silver" },
                        { id: "⚡ Unstoppable", name: "Unstoppable", current: bestStreak, target: 30, tier: "gold" },
                        { id: "⚡ Streak-Gott", name: de ? "Streak-Gott" : "Streak God", current: bestStreak, target: 50, tier: "platinum" },
                        { id: "🎯 25 Aufgaben", name: de ? "25 Aufgaben" : "25 Tasks", current: totalTasks, target: 25, tier: "bronze" },
                        { id: "🎯 50 Aufgaben", name: de ? "50 Aufgaben" : "50 Tasks", current: totalTasks, target: 50, tier: "silver" },
                        { id: "🎯 100 Aufgaben", name: de ? "100 Aufgaben" : "100 Tasks", current: totalTasks, target: 100, tier: "gold" },
                        { id: "🎯 250 Aufgaben", name: de ? "250 Aufgaben" : "250 Tasks", current: totalTasks, target: 250, tier: "platinum" },
                        { id: "🏆 Partystufe 10", name: de ? "Partystufe 10" : "Party Level 10", current: level, target: 10, tier: "bronze" },
                        { id: "🏆 Partystufe 25", name: de ? "Partystufe 25" : "Party Level 25", current: level, target: 25, tier: "silver" },
                        { id: "🏆 Partystufe 50", name: de ? "Partystufe 50" : "Party Level 50", current: level, target: 50, tier: "gold" },
                        { id: "🏆 Partystufe 100", name: de ? "Partystufe 100" : "Party Level 100", current: level, target: 100, tier: "platinum" },
                        { id: "💰 Coin-Sammler", name: de ? "Coin-Sammler" : "Coin Collector", current: coins, target: 200, tier: "bronze" },
                        { id: "💰 Coin-König", name: de ? "Coin-König" : "Coin King", current: coins, target: 500, tier: "silver" },
                        { id: "💰 Coin-Tycoon", name: de ? "Coin-Tycoon" : "Coin Tycoon", current: coins, target: 1000, tier: "gold" },
                        { id: "💰 Coin-Imperator", name: de ? "Coin-Imperator" : "Coin Emperor", current: coins, target: 2500, tier: "platinum" },
                        { id: "🍻 Party-Animal", name: "Party-Animal", current: (totalTasks >= 30 && bestStreak >= 10) ? 1 : 0, target: 1, tier: "platinum" },
                        ...((isHeiligabendSpecial() || (unlockedBadges || []).includes("🎄 Heiligabend 2026"))
                            ? [{ id: "🎄 Heiligabend 2026", name: currentLang === "nl" ? "Kerstavond 2026" : currentLang === "en" ? "Christmas Eve 2026" : "Heiligabend 2026", current: (unlockedBadges || []).includes("🎄 Heiligabend 2026") ? 1 : 0, target: 1, tier: "gold" }]
                            : [])
                    ]
                }
            ];
        }

        function toggleBadgeShowcase() {
            const box = document.getElementById("profile-badge-container");
            const btn = document.getElementById("badge-showcase-toggle");
            if (!box) return;
            const open = box.classList.contains("badge-showcase-collapsed");
            box.classList.toggle("badge-showcase-collapsed", !open);
            if (btn) {
                btn.classList.toggle("open", open);
                btn.setAttribute("aria-expanded", open ? "true" : "false");
            }
            // Zähler (z. B. 19/26) immer aktualisieren – auch wenn die Kachel-Liste zugeklappt ist
            renderBadgeShowcase();
        }

        function renderBadgeShowcase() {
            const box = document.getElementById("profile-badge-container");
            if (!box) return;
            const de = currentLang === "de";
            const catalog = getBadgeCatalog();
            let total = 0;
            let unlocked = 0;
            const tierColors = {
                bronze: "#cd7f32",
                silver: "#94a3b8",
                gold: "#fbbf24",
                platinum: "#e2e8f0",
                blue: "#38bdf8"
            };
            let html = '<div class="erfolge-grid">';
            catalog.forEach(cat => {
                cat.items.forEach(item => {
                    total++;
                    const has = (unlockedBadges || []).includes(item.id);
                    if (has) unlocked++;
                    const cur = Math.min(Number(item.current) || 0, item.target);
                    const tier = item.tier || "bronze";
                    const color = has ? (tierColors[tier] || "#fbbf24") : "#475569";
                    const lockedClass = has ? "unlocked" : "locked";
                    html += `<button type="button" class="erfolge-tile ${lockedClass} erfolge-tier-${tier}" data-badge-id="${escapeHtml(String(item.id || ""))}" title="${escapeHtml(item.name)}">`;
                    html += `<span class="erfolge-ribbon" style="color:${color}" aria-hidden="true">`;
                    html += `<svg viewBox="0 0 48 48" width="36" height="36" fill="none" xmlns="http://www.w3.org/2000/svg">`;
                    html += `<path d="M24 6c-6.6 0-12 5.4-12 12 0 4.4 2.4 8.2 6 10.2V40l6-3.5L30 40V28.2c3.6-2 6-5.8 6-10.2 0-6.6-5.4-12-12-12z" stroke="currentColor" stroke-width="2.5" fill="${has ? "currentColor" : "none"}" fill-opacity="${has ? "0.15" : "0"}"/>`;
                    html += `<circle cx="24" cy="18" r="7" stroke="currentColor" stroke-width="2.5" fill="none"/>`;
                    html += `</svg></span>`;
                    html += `<span class="erfolge-name">${escapeHtml(item.name)}</span>`;
                    if (!has) {
                        html += `<span class="erfolge-prog">${cur}/${item.target}</span>`;
                    }
                    html += `</button>`;
                });
            });
            html += "</div>";
            box.innerHTML = html;
            box.querySelectorAll(".erfolge-tile").forEach(tile => {
                tile.addEventListener("click", () => showBadgeDetail(tile.getAttribute("data-badge-id")));
            });
            const totalEl = document.getElementById("profile-badge-total");
            if (totalEl) {
                totalEl.innerText = de
                    ? `${unlocked} / ${total}`
                    : `${unlocked} / ${total}`;
            }
            const head = document.getElementById("ui-profile-badges-head");
            if (head) head.innerText = de ? "🏅 Erfolge" : "🏅 Achievements";
        }

        function showBadgeDetail(badgeId) {
            if (!badgeId) return;
            const de = currentLang === "de";
            const catalog = getBadgeCatalog();
            let item = null;
            let catTitle = "";
            for (const cat of catalog) {
                const found = cat.items.find(i => i.id === badgeId);
                if (found) { item = found; catTitle = cat.title; break; }
            }
            if (!item) return;
            const has = (unlockedBadges || []).includes(item.id);
            const cur = Number(item.current) || 0;
            const target = Number(item.target) || 1;
            const pct = Math.min(100, Math.round((cur / target) * 100));
            const tierLabels = { bronze: de ? "Bronze" : "Bronze", silver: de ? "Silber" : "Silver", gold: de ? "Gold" : "Gold", platinum: de ? "Platin" : "Platinum", blue: de ? "Spezial" : "Special" };
            const nextTierOrder = ["bronze", "silver", "gold", "platinum"];
            const tierIdx = nextTierOrder.indexOf(item.tier || "bronze");
            const nextTier = tierIdx >= 0 && tierIdx < nextTierOrder.length - 1 ? nextTierOrder[tierIdx + 1] : null;
            let nextInfo = "";
            if (!has && nextTier) {
                nextInfo = de
                    ? `<p style="margin:8px 0 0;font-size:12px;color:#94a3b8;">Nächste Stufe: <strong style="color:#e2e8f0">${tierLabels[nextTier]}</strong></p>`
                    : `<p style="margin:8px 0 0;font-size:12px;color:#94a3b8;">Next tier: <strong style="color:#e2e8f0">${tierLabels[nextTier]}</strong></p>`;
            } else if (has) {
                nextInfo = de
                    ? `<p style="margin:8px 0 0;font-size:12px;color:#34d399;">✓ Freigeschaltet (${tierLabels[item.tier] || item.tier})</p>`
                    : `<p style="margin:8px 0 0;font-size:12px;color:#34d399;">✓ Unlocked (${tierLabels[item.tier] || item.tier})</p>`;
            }
            const remaining = Math.max(0, target - cur);
            const safeItemName = escapeHtml(item.name);
            const safeCatTitle = escapeHtml(catTitle);
            const msg = de
                ? `<div style="text-align:left"><strong>${safeItemName}</strong><br><span style="font-size:12px;color:#94a3b8">${safeCatTitle}</span><br><br>Fortschritt: <strong>${cur} / ${target}</strong> (${pct}%)<br>${remaining > 0 ? `Noch ${remaining} bis zur Freischaltung.` : "Ziel erreicht!"}</div>${nextInfo}<div style="margin-top:10px;height:8px;background:#1e293b;border-radius:4px;overflow:hidden"><div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#f59e0b,#eab308);border-radius:4px"></div></div>`
                : `<div style="text-align:left"><strong>${safeItemName}</strong><br><span style="font-size:12px;color:#94a3b8">${safeCatTitle}</span><br><br>Progress: <strong>${cur} / ${target}</strong> (${pct}%)<br>${remaining > 0 ? `${remaining} left to unlock.` : "Goal reached!"}</div>${nextInfo}<div style="margin-top:10px;height:8px;background:#1e293b;border-radius:4px;overflow:hidden"><div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#f59e0b,#eab308);border-radius:4px"></div></div>`;
            // Simple modal via alert-style or existing toast if available; fallback alert for compatibility
            if (typeof showAppNotification === "function") {
                try { showAppNotification(de ? "Erfolg" : "Achievement", msg.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()); } catch (e) {}
            }
            // Dedicated detail overlay
            let overlay = document.getElementById("badge-detail-overlay");
            if (!overlay) {
                overlay = document.createElement("div");
                overlay.id = "badge-detail-overlay";
                overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.65);z-index:10080;display:flex;align-items:center;justify-content:center;padding:16px;";
                overlay.innerHTML = `<div id="badge-detail-card" style="background:#0f172a;border:1px solid rgba(255,255,255,0.12);border-radius:16px;max-width:360px;width:100%;padding:20px;color:#e2e8f0;box-shadow:0 20px 40px rgba(0,0,0,0.5)"></div>`;
                overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
                document.body.appendChild(overlay);
            }
            const card = document.getElementById("badge-detail-card");
            if (card) {
                card.innerHTML = msg + `<button type="button" style="margin-top:16px;width:100%;padding:10px;border-radius:10px;border:none;background:#334155;color:#fff;font-weight:600;cursor:pointer" onclick="document.getElementById('badge-detail-overlay')?.remove()">${de ? "Schließen" : "Close"}</button>`;
            }
            if (!document.getElementById("badge-detail-overlay").parentNode) document.body.appendChild(overlay);
        }

        function getBadgeDisplayName(badge) {

            if (currentLang === "en") {
                const map = {
                    "🔥 10 Pflichten": "🔥 10 Dares",
                    "🔥 25 Pflichten": "🔥 25 Dares",
                    "🔥 50 Pflichten": "🔥 50 Dares",
                    "🔥 Pflicht-Legende": "🔥 Dare Legend",
                    "💡 10 Wahrheiten": "💡 10 Truths",
                    "💡 25 Wahrheiten": "💡 25 Truths",
                    "💡 50 Wahrheiten": "💡 50 Truths",
                    "💡 Wahrheit-Orakel": "💡 Truth Oracle",
                    "⚡ Streak-Monster": "⚡ Streak Monster",
                    "⚡ Streak-Legende": "⚡ Streak Legend",
                    "⚡ Unstoppable": "⚡ Unstoppable",
                    "⚡ Eternal-Streak": "⚡ Eternal Streak",
                    "🎯 25 Aufgaben": "🎯 25 Tasks",
                    "🎯 50 Aufgaben": "🎯 50 Tasks",
                    "🎯 100 Aufgaben": "🎯 100 Tasks",
                    "🎯 Aufgaben-Gott": "🎯 Task God",
                    "🏆 Partystufe 10": "🏆 Party Level 10",
                    "🏆 Partystufe 25": "🏆 Party Level 25",
                    "🏆 Partystufe 50": "🏆 Party Level 50",
                    "💰 Coin-Sammler": "💰 Coin Collector",
                    "💰 Coin-König": "💰 Coin King",
                    "💰 Coin-Tycoon": "💰 Coin Tycoon",
                    "💰 Coin-Legende": "💰 Coin Legend",
                    "🌟 Erste Schritte": "🌟 First Steps",
                    "🍻 Party-Animal": "🍻 Party Animal",
                    "⏱️ Sitzungs-König": "⏱️ Session King",
                    "💪 Ausdauer-Meister": "💪 Endurance Master",
                    "🦸 Challenge-Hero": "🦸 Challenge Hero",
                    "🏅 Last One Standing": "🏅 Last One Standing",
                    "🎄 Heiligabend 2026": "🎄 Christmas Eve 2026"
                };
                return map[badge] || badge;
            }
            if (currentLang === "nl") {
                if (badge === "🎄 Heiligabend 2026") return "🎄 Kerstavond 2026";
            }
            return badge;
        }

// ==============================================================================
// 8. BELOHNUNGEN, BADGES, AVATARE & VIBE-SHOP
// ==============================================================================
        function addRewards(isDare) {
            // Spiel-Streak: +1 pro erfolgreiche Runde (ohne Leak)
            // Coins fest: Wahrheit +4, Pflicht +8 (+5 Bonus-Coins & 2x XP am Heiligabend 24.12.2026)
            gameStreak = (Number(gameStreak) || 0) + 1;
            let mult = gameStreak >= 5 ? 2 : 1;
            let xpGain = (isDare ? 20 : 10) * mult;
            let coinGain = isDare ? 8 : 4;
            if (isHeiligabendSpecial()) {
                xpGain *= 2;
                coinGain += 5;
            }

            userXP += xpGain;
            userCoins += coinGain;
            addMonthlyCoins(coinGain);
            trackSessionReward(!!isDare, xpGain, coinGain);
            
            if(isDare) dareCount++;
            else truthCount++;

            calculateLevel();
            checkBadges();
            updateHUD();
            // Rangliste-Cache leeren, damit Monatscoins sofort sichtbar werden
            leaderboardCache = null;
            leaderboardCacheTime = 0;
            saveUserDataToCloud();
        }

        function checkBadges() {
            const totalTasks = (Number(truthCount) || 0) + (Number(dareCount) || 0);
            const bestStreak = Math.max(Number(gameStreak) || 0, Number(userStreak) || 0);
            const truths = Number(truthCount) || 0;
            const dares = Number(dareCount) || 0;
            const level = Number(userLevel) || 1;
            const coins = Number(userCoins) || 0;
            const addBadge = (id) => {
                if (!unlockedBadges.includes(id)) unlockedBadges.push(id);
            };

            if (totalTasks >= 1) addBadge("🌟 Erste Schritte");
            if (dares >= 10) addBadge("🔥 10 Pflichten");
            if (dares >= 25) addBadge("🔥 25 Pflichten");
            if (dares >= 50) addBadge("🔥 50 Pflichten");
            if (dares >= 100) addBadge("🔥 100 Pflichten");
            if (truths >= 10) addBadge("💡 10 Wahrheiten");
            if (truths >= 25) addBadge("💡 25 Wahrheiten");
            if (truths >= 50) addBadge("💡 50 Wahrheiten");
            if (truths >= 100) addBadge("💡 100 Wahrheiten");
            if (bestStreak >= 5) addBadge("⚡ Streak-Monster");
            if (bestStreak >= 15) addBadge("⚡ Streak-Legende");
            if (bestStreak >= 30) addBadge("⚡ Unstoppable");
            if (bestStreak >= 50) addBadge("⚡ Streak-Gott");
            if (totalTasks >= 25) addBadge("🎯 25 Aufgaben");
            if (totalTasks >= 50) addBadge("🎯 50 Aufgaben");
            if (totalTasks >= 100) addBadge("🎯 100 Aufgaben");
            if (totalTasks >= 250) addBadge("🎯 250 Aufgaben");
            if (level >= 10) addBadge("🏆 Partystufe 10");
            if (level >= 25) addBadge("🏆 Partystufe 25");
            if (level >= 50) addBadge("🏆 Partystufe 50");
            if (level >= 100) addBadge("🏆 Partystufe 100");
            if (coins >= 200) addBadge("💰 Coin-Sammler");
            if (coins >= 500) addBadge("💰 Coin-König");
            if (coins >= 1000) addBadge("💰 Coin-Tycoon");
            if (coins >= 2500) addBadge("💰 Coin-Imperator");
            if (totalTasks >= 30 && bestStreak >= 10) addBadge("🍻 Party-Animal");
        }

        async function setAvatarEmote(emote) {
            emote = emote || "😊";
            // Premium-Emojis nur nutzen, wenn freigeschaltet
            const isFree = FREE_EMOTES.includes(emote);
            const isUnlocked = unlockedEmotes.includes(emote);
            if (!isFree && !isUnlocked) {
                alert(currentLang === "de"
                    ? "Dieses Profil-Emoji ist noch nicht freigeschaltet. Kaufe es im Shop!"
                    : "This profile emoji is not unlocked yet. Buy it in the shop!");
                refreshEmoteSelect();
                return;
            }
            avatarEmote = emote;
            updateProfileModal();
            await saveUserDataToCloud();
        }

        /** Premium-Profil-Emoji im Shop freischalten und optional sofort auswählen */
        async function buyProfileEmote(emoji, cost) {
            if (!emoji) return;
            if (unlockedEmotes.includes(emoji)) {
                // Bereits freigeschaltet → direkt als Profil-Emoji setzen
                avatarEmote = emoji;
                alert(currentLang === "de"
                    ? "Emoji bereits freigeschaltet – jetzt als Profil-Emoji gesetzt!"
                    : "Emoji already unlocked – set as your profile emoji!");
                refreshEmoteSelect();
                updateProfileModal();
                await saveUserDataToCloud();
                return;
            }
            const xmasItem = XMAS_SHOP_EMOTES.find(x => x.emoji === emoji);
            if (xmasItem && !isChristmasShopSeason()) {
                alert(currentLang === "de"
                    ? "Dieses Weihnachts-Emoji ist nur bis zum 28.12.2026 kaufbar."
                    : currentLang === "nl"
                    ? "Deze kerst-emoji is alleen tot 28-12-2026 te koop."
                    : "This Christmas emoji is only available until 28 Dec 2026.");
                return;
            }
            const silvesterItem = SILVESTER_SHOP_EMOTES.find(x => x.emoji === emoji);
            if (silvesterItem && !isSilvesterSeason()) {
                alert(currentLang === "de"
                    ? "Dieses Silvester-Emoji ist nur vom 29.12.2026 bis 01.01.2027 kaufbar."
                    : currentLang === "nl"
                    ? "Deze Oud & Nieuw-emoji is alleen van 29-12-2026 t/m 01-01-2027 te koop."
                    : "This New Year's emoji is only available from 29 Dec 2026 to 1 Jan 2027.");
                return;
            }
            cost = Number(cost) || 0;
            if (userCoins < cost) {
                alert(msg("msgNotEnoughCoins", "Nicht genug Coins.", "Not enough coins."));
                return;
            }
            userCoins -= cost;
            unlockedEmotes.push(emoji);
            avatarEmote = emoji;
            alert(currentLang === "de"
                ? "Profil-Emoji freigeschaltet und ausgewählt!"
                : "Profile emoji unlocked and selected!");
            refreshEmoteSelect();
            updateShopEmoteButtons();
            updateHUD();
            updateProfileModal();
            await saveUserDataToCloud();
        }

        function toggleAvatarEmotePicker() {
            const grid = document.getElementById("avatar-emote-grid");
            const btn = document.getElementById("avatar-emote-toggle");
            if (!grid) return;
            const open = grid.classList.contains("hidden");
            grid.classList.toggle("hidden", !open);
            if (btn) {
                btn.classList.toggle("open", open);
                btn.setAttribute("aria-expanded", open ? "true" : "false");
            }
            if (open) refreshEmoteSelect();
        }

        /** Profil: Emoji-Grid (öffnet sich über den Button) */
        function refreshEmoteSelect() {
            const grid = document.getElementById("avatar-emote-grid");
            const sel = document.getElementById("avatar-emote-select");
            const t = translations[currentLang] || translations.de;
            const freeLabels = {
                "😊": t.emoteHappy || "Fröhlich",
                "🤩": t.emoteExcited || "Begeistert",
                "🥳": t.emoteParty || "Party",
                "😈": t.emoteCheeky || "Frech",
                "🤖": t.emoteRobot || "Roboter",
                "👻": t.emoteGhost || "Geist",
                "🐱": t.emoteCat || "Katze",
                "🦊": t.emoteFox || "Fuchs",
                "🐸": t.emoteFrog || "Frosch",
                "💀": t.emoteSkull || "Totenkopf",
                "🔥": t.emoteFire || "Feuer"
            };
            const premiumLabels = {};
            PREMIUM_EMOTES.concat(XMAS_SHOP_EMOTES, SILVESTER_SHOP_EMOTES).forEach(p => {
                premiumLabels[p.emoji] = currentLang === "de" ? (p.de || p.emoji) : currentLang === "nl" ? (p.nl || p.en || p.emoji) : (p.en || p.emoji);
            });

            const current = avatarEmote || "😊";
            const available = [];
            FREE_EMOTES.forEach(em => available.push(em));
            (unlockedEmotes || []).forEach(em => {
                if (!available.includes(em)) available.push(em);
            });
            if (current && !available.includes(current)) available.push(current);

            if (grid) {
                grid.innerHTML = "";
                available.forEach(em => {
                    const btn = document.createElement("button");
                    btn.type = "button";
                    btn.className = "avatar-emote-btn" + (em === current ? " active" : "");
                    btn.textContent = em;
                    btn.title = freeLabels[em] || premiumLabels[em] || em;
                    btn.setAttribute("aria-label", btn.title);
                    btn.onclick = () => setAvatarEmote(em);
                    grid.appendChild(btn);
                });
            }

            if (sel) {
                sel.innerHTML = "";
                available.forEach(em => {
                    const opt = document.createElement("option");
                    opt.value = em;
                    opt.textContent = `${em} ${freeLabels[em] || premiumLabels[em] || ""}`;
                    sel.appendChild(opt);
                });
                sel.value = current;
            }
            const toggleIcon = document.getElementById("avatar-emote-toggle-icon");
            if (toggleIcon) toggleIcon.textContent = current;
        }

        /** Shop: Profil-Emoji-Gitter dynamisch aufbauen */
        function updateShopEmoteButtons() {
            const grid = document.getElementById("shop-emotes-grid");
            const t = translations[currentLang] || translations.de;
            const unlockLabel = t.unlockBtn || (currentLang === "de" ? "Freischalten" : "Unlock");
            const selectLabel = currentLang === "de" ? "Auswählen" : currentLang === "nl" ? "Kiezen" : "Select";
            const banner = document.getElementById("ui-xmas-emote-banner");
            if (banner) {
                const showXmas = isChristmasShopSeason();
                const showSilv = isSilvesterSeason();
                banner.classList.toggle("hidden", !showXmas && !showSilv);
                if (showSilv) {
                    banner.innerText = t.silvesterShopBanner || "🎆 Silvester-Emojis – nur vom 29.12.2026 bis 01.01.2027 im Shop!";
                } else {
                    banner.innerText = t.xmasShopBanner || "🎄 Weihnachts-Emojis – nur bis 28.12.2026 im Shop!";
                }
            }
            if (grid) {
                grid.innerHTML = "";
                getShopEmoteCatalog().forEach(p => {
                    const owned = unlockedEmotes.includes(p.emoji);
                    const name = currentLang === "de" ? p.de : currentLang === "nl" ? (p.nl || p.en) : p.en;
                    const item = document.createElement("div");
                    item.className = "shop-item shop-item-emote";
                    item.innerHTML =
                        `<div class="shop-emote-preview">${p.emoji}</div>` +
                        `<div class="shop-emote-meta"><span class="shop-emote-name">${name}</span>` +
                        `<span class="shop-emote-price">${p.cost}C</span></div>`;
                    const btn = document.createElement("button");
                    btn.type = "button";
                    btn.className = (owned ? "btn-blue" : "btn-green") + " emote-action-btn";
                    btn.style.cssText = "padding:5px;font-size:11px;margin-top:4px;width:100%;";
                    btn.innerText = owned ? selectLabel : unlockLabel;
                    btn.onclick = () => buyProfileEmote(p.emoji, p.cost);
                    item.appendChild(btn);
                    grid.appendChild(item);
                });
                return;
            }
            // Fallback: vorhandene Buttons aktualisieren
            PREMIUM_EMOTES.forEach(({ emoji }) => {
                document.querySelectorAll(".emote-action-btn").forEach(btn => {
                    const onclick = btn.getAttribute("onclick") || "";
                    if (onclick.includes("'" + emoji + "'") || onclick.includes('"' + emoji + '"')) {
                        if (unlockedEmotes.includes(emoji)) {
                            btn.innerText = selectLabel;
                            btn.classList.remove("btn-green");
                            btn.classList.add("btn-blue");
                        } else {
                            btn.innerText = unlockLabel;
                            btn.classList.add("btn-green");
                            btn.classList.remove("btn-blue");
                        }
                    }
                });
            });
        }

        function applyAccessoryStyle(symbol) {

            const targets = [
                document.getElementById("equipped-accessory"),
                document.getElementById("profile-equipped-accessory")
            ].filter(Boolean);

            const headItems = ["👑", "🎩", "🧢", "🦄"];
            const glassesItems = ["🕶️", "👓"];
            const headphonesItems = ["🎧"];
            const beardItems = ["🧔"];
            const maskItems = ["🎭"];
            const sideItems = ["🦋", "✨", "⭐", "💎", "🌸"];
            const decorItems = ["🔥", "🌈"];

            let cls = "acc-default";
            if (symbol) {
                if (headphonesItems.includes(symbol)) cls = "acc-headphones";
                else if (headItems.includes(symbol)) cls = "acc-head";
                else if (glassesItems.includes(symbol)) cls = "acc-glasses";
                else if (beardItems.includes(symbol)) cls = "acc-beard";
                else if (maskItems.includes(symbol)) cls = "acc-mask";
                else if (sideItems.includes(symbol)) cls = "acc-side";
                else if (decorItems.includes(symbol)) cls = "acc-decor";
                else cls = "acc-default";
            }

            targets.forEach(el => {
                el.className = cls;
                el.innerText = symbol || "";
            });
        }

        async function buyItem(itemKey, cost, symbol) {
            if (unlockedItems.includes(itemKey)) {
                equippedAccessory = (equippedAccessory === symbol) ? "" : symbol;
            } else {
                if (userCoins >= cost) {
                    userCoins -= cost;
                    unlockedItems.push(itemKey);
                    equippedAccessory = symbol;
                    alert(currentLang === 'de' ? "Erfolgreich gekauft und ausgerüstet!" : "Successfully purchased and equipped!");
                } else {
                    alert(msg("msgNotEnoughCoins", "Nicht genug Coins.", "Not enough coins."));
                }
            }
            await saveUserDataToCloud();
            updateProfileModal();
        }

        /**
         * Joker im Shop kaufen (Verbrauchsgut).
         * @param {"skip"|"force"} kind
         * @param {number} cost
         * @param {number} [amount=1]
         */
        async function buyJoker(kind, cost, amount = 1) {
            amount = Math.max(1, Number(amount) || 1);
            cost = Number(cost) || 0;
            if (userCoins < cost) {
                alert(msg("msgNotEnoughCoins", "Nicht genug Coins.", "Not enough coins."));
                return;
            }
            userCoins -= cost;
            if (kind === "force") {
                jokerForceCount += amount;
            } else {
                jokerSkipCount += amount;
            }
            alert(
                currentLang === "de"
                    ? `Joker gekauft! (+${amount} ${kind === "force" ? "Force-Skip" : "Skip"})`
                    : `Joker purchased! (+${amount} ${kind === "force" ? "Force-Skip" : "Skip"})`
            );
            await saveUserDataToCloud();
            updateHUD();
            updateProfileModal();
        }

        /** Eigene Aufgabe mit Skip-Joker überspringen (keine Belohnung). */
        async function useSkipJoker() {
            if (isSpectator || taskCompleted) return;
            if (jokerSkipCount <= 0) {
                alert(currentLang === "de"
                    ? "Keine Skip-Joker mehr! Kaufe welche im Shop."
                    : "No Skip Jokers left! Buy some in the shop.");
                return;
            }
            const currentP = players[currentPlayerIndex];
            if (!currentP || !canControlPlayer(getUserDisplayName(currentP))) return;
            if (!pendingChoice) return;

            if (!await customConfirm(currentLang === "de"
                ? "Skip-Joker verwenden und diese Aufgabe überspringen? (keine XP/Coins)"
                : "Use Skip Joker and skip this task? (no XP/Coins)")) {
                return;
            }

            jokerSkipCount--;
            jokersUsedSkip = (Number(jokersUsedSkip) || 0) + 1;
            sessionJokers = (Number(sessionJokers) || 0) + 1;
            taskCompleted = true;
            updateHUD();
            updateProfileModal();
            saveUserDataToCloud();

            const resultData = {
                type: "SHOW_RESULT",
                targetPlayer: getUserDisplayName(currentP),
                choice: pendingChoice,
                taskText: currentTaskText,
                resultText: currentLang === "de"
                    ? "🃏 Mit Skip-Joker übersprungen!"
                    : "🃏 Skipped with Skip Joker!"
            };

            handleIncomingData(resultData);
            if (!isHost) {
                sendClientLobbyData(resultData);
            } else {
                broadcastLobbyData(resultData);
                scheduleSaveGameState();
            }

            // Joker-Buttons ausblenden
            document.getElementById("joker-skip-box")?.classList.add("hidden");
        }

        /**
         * Force-Skip: den aktuell dran seienden Spieler aussetzen.
         * Kann während des gesamten Zugs eingesetzt werden – vor der Aufgabenwahl
         * oder während der Ausführung, damit Mitspieler keine Aufgabe umsonst stellen müssen.
         */
        async function useForceSkipJoker() {
            if (isSpectator) return;
            if (jokerForceCount <= 0) {
                alert(currentLang === "de"
                    ? "Keine Force-Skip-Joker mehr! Kaufe welche im Shop."
                    : "No Force-Skip Jokers left! Buy some in the shop.");
                return;
            }
            if (gamePhase !== "wop" || !gameStarted || currentSharedResult) {
                alert(currentLang === "de"
                    ? "Force-Skip kann nur während eines laufenden Zugs genutzt werden."
                    : "Force-Skip can only be used during an active turn.");
                return;
            }
            const currentP = players[currentPlayerIndex];
            if (!currentP || currentP.eliminated || currentP.isSpectator) return;
            const targetName = getUserDisplayName(currentP);
            if (canControlPlayer(targetName)) {
                alert(currentLang === "de"
                    ? "Du kannst dich nicht selbst aussetzen – nutze den Skip-Joker."
                    : "You cannot force-skip yourself – use the Skip Joker.");
                return;
            }

            const isBeforeTask = !pendingChoice && !currentTaskText;
            const confirmMsg = isBeforeTask
                ? (currentLang === "de"
                    ? `Force-Skip-Joker auf ${targetName} anwenden? Spieler wird vor Aufgabenwahl übersprungen.`
                    : `Apply Force-Skip Joker on ${targetName}? Player will be skipped before task selection.`)
                : (currentLang === "de"
                    ? `Force-Skip-Joker auf ${targetName} anwenden? Die Aufgabe wird übersprungen.`
                    : `Apply Force-Skip Joker on ${targetName}? The task will be skipped.`);

            if (!await customConfirm(confirmMsg)) {
                return;
            }

            jokerForceCount--;
            jokersUsedForce = (Number(jokersUsedForce) || 0) + 1;
            sessionJokers = (Number(sessionJokers) || 0) + 1;
            updateHUD();
            updateProfileModal();
            saveUserDataToCloud();

            const forceData = {
                type: "FORCE_SKIP",
                byPlayer: myName,
                targetPlayer: targetName,
                choice: pendingChoice || "",
                taskText: currentTaskText || ""
            };

            if (!isHost) {
                // An Host senden – der Host verarbeitet & broadcastet SHOW_RESULT
                sendClientLobbyData(forceData);
            } else {
                // Host: FORCE_SKIP verarbeiten (zeigt Ergebnis + broadcastet SHOW_RESULT)
                handleIncomingData(forceData);
            }
        }

        function updateForceJokerUI(targetPlayer) {
            const tp = targetPlayer || (players[currentPlayerIndex] ? getUserDisplayName(players[currentPlayerIndex]) : "");
            const canUse = !isSpectator && (jokerForceCount > 0) && tp && !canControlPlayer(tp) && gamePhase === "wop" && !currentSharedResult;

            const forceBox = document.getElementById("joker-force-box");
            if (forceBox) {
                if (canUse) {
                    forceBox.classList.remove("hidden");
                    const cnt = document.getElementById("joker-force-btn-count");
                    if (cnt) cnt.innerText = String(jokerForceCount);
                } else {
                    forceBox.classList.add("hidden");
                }
            }

            const creatorForceBox = document.getElementById("creator-joker-force-box");
            if (creatorForceBox) {
                if (canUse && currentTaskCreator && canControlPlayer(currentTaskCreator)) {
                    creatorForceBox.classList.remove("hidden");
                    const cnt = document.getElementById("creator-joker-force-count");
                    if (cnt) cnt.innerText = String(jokerForceCount);
                } else {
                    creatorForceBox.classList.add("hidden");
                }
            }
        }
        window.updateForceJokerUI = updateForceJokerUI;

        function getActiveThemeClass() {
            try {
                const m = String(document.body.className || "").match(/\btheme-[a-z0-9-]+/i);
                return m ? m[0] : "theme-default";
            } catch (_) {
                return "theme-default";
            }
        }

        function isShopThemeEquipped() {
            return !isDefaultThemeName(getActiveThemeClass());
        }

        async function resetToDefaultTheme() {
            setTheme("theme-default");
            try { await saveUserDataToCloud(); } catch (_) {}
            updateHUD();
            try { updateProfileModal(); } catch (_) {}
            updateThemeShopButtons();
        }
        window.resetToDefaultTheme = resetToDefaultTheme;

        function updateThemeShopButtons() {
            const t = (translations[currentLang] || translations.de || {});
            const active = getActiveThemeClass();
            const isDefault = isDefaultThemeName(active);
            const defBtn = document.getElementById("ui-theme-default-btn");
            if (defBtn) {
                defBtn.disabled = isDefault;
                defBtn.innerText = isDefault
                    ? (t.themeDefaultActive || "Standard aktiv")
                    : (t.themeDefaultBtn || "Standard-Hintergrund");
                defBtn.classList.toggle("btn-blue", isDefault);
                defBtn.classList.toggle("btn-green", !isDefault);
            }
            document.querySelectorAll("[data-theme-id]").forEach((btn) => {
                const id = btn.getAttribute("data-theme-id");
                const cost = Number(btn.getAttribute("data-theme-cost") || 0);
                const owned = Array.isArray(unlockedThemes) && unlockedThemes.includes(id);
                const equipped = !isDefault && active === id;
                btn.disabled = false;
                if (!owned) {
                    btn.innerText = (t.unlockBtn || "Freischalten") + (cost ? " (" + cost + "C)" : "");
                    btn.className = "btn-green theme-action-btn";
                    btn.style.cssText = "padding:5px;font-size:11px;margin-top:4px;width:100%;";
                } else if (equipped) {
                    btn.innerText = t.themeUnequipBtn || t.themeEquippedBtn || "Ablegen (Standard)";
                    btn.disabled = false;
                    btn.className = "btn-blue theme-action-btn";
                    btn.style.cssText = "padding:5px;font-size:11px;margin-top:4px;width:100%;";
                } else {
                    btn.innerText = t.themeUseBtn || "Ausrüsten";
                    btn.className = "btn-green theme-action-btn";
                    btn.style.cssText = "padding:5px;font-size:11px;margin-top:4px;width:100%;";
                }
            });
        }
        window.updateThemeShopButtons = updateThemeShopButtons;

        async function buyTheme(themeName, cost) {
            const alreadyUnlocked = unlockedThemes.includes(themeName);

            if (!alreadyUnlocked) {
                if (userCoins < cost) {
                    alert(msg("msgNotEnoughCoins", "Nicht genug Coins.", "Not enough coins."));
                    return;
                }

                userCoins -= cost;
                unlockedThemes.push(themeName);
                alert(currentLang === "de" ? "Theme freigeschaltet!" : currentLang === "nl" ? "Thema ontgrendeld!" : "Theme unlocked!");
            }

            // Bereits ausgerüstet → Ablegen und zurück zum Standard-Hintergrund
            const active = getActiveThemeClass();
            if (alreadyUnlocked && active === themeName) {
                await resetToDefaultTheme();
                return;
            }

            setTheme(themeName);
            await saveUserDataToCloud();
            updateHUD();
            updateProfileModal();
            updateThemeShopButtons();
        }
        window.buyTheme = buyTheme;

        
        

        let sessionSnowEnabledOverride = null;
        function isSnowEnabled() {
            if (sessionSnowEnabledOverride !== null && !hasOptionalCookieConsent()) {
                return sessionSnowEnabledOverride;
            }
            try {
                if (hasOptionalCookieConsent()) {
                    const v = localStorage.getItem("wop_snow_enabled_v1");
                    if (v === null || v === undefined || v === "") return true;
                    return v !== "0" && v !== "false";
                }
            } catch (_) {
                return true;
            }
            return sessionSnowEnabledOverride === null ? true : sessionSnowEnabledOverride;
        }
        function setSnowEnabled(on) {
            sessionSnowEnabledOverride = !!on;
            if (hasOptionalCookieConsent()) {
                try { localStorage.setItem("wop_snow_enabled_v1", on ? "1" : "0"); } catch (_) {}
            }
            try { ensureChristmasSnow(); } catch (_) {}
            try { updateSnowToggleUI(); } catch (_) {}
        }
        function toggleSnowEnabled() {
            setSnowEnabled(!isSnowEnabled());
        }
        window.toggleSnowEnabled = toggleSnowEnabled;
        function resetPasswordChangeForm() {
            ["pw-current", "pw-new", "pw-confirm"].forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    el.value = "";
                    el.type = "password";
                }
            });
            const toggle = document.getElementById("pw-show-toggle");
            if (toggle) toggle.checked = false;
            const status = document.getElementById("pw-change-status");
            if (status) {
                status.textContent = "";
                status.className = "pw-change-status";
            }
            const mailInp = document.getElementById("pw-change-email");
            if (mailInp) mailInp.value = myEmail || "";
        }

        function togglePasswordChangeVisibility(show) {
            const type = show ? "text" : "password";
            ["pw-current", "pw-new", "pw-confirm"].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.type = type;
            });
        }
        window.togglePasswordChangeVisibility = togglePasswordChangeVisibility;

        function setPasswordChangeStatus(message, kind) {
            const status = document.getElementById("pw-change-status");
            if (!status) return;
            status.textContent = message || "";
            status.className = "pw-change-status" + (kind === "error" ? " is-error" : kind === "success" ? " is-success" : "");
        }

        async function changeUserPassword() {
            const t = translations[currentLang] || translations.de || {};
            if (!myEmail) {
                setPasswordChangeStatus(msg("msgLoginFirst", "Bitte zuerst einloggen.", "Please log in first."), "error");
                return;
            }
            const curEl = document.getElementById("pw-current");
            const newEl = document.getElementById("pw-new");
            const confEl = document.getElementById("pw-confirm");
            const btn = document.getElementById("ui-pw-save-btn");

            const currentPass = curEl ? curEl.value.trim() : "";
            const newPass = newEl ? newEl.value.trim() : "";
            const confirmPass = confEl ? confEl.value.trim() : "";

            if (!currentPass || !newPass || !confirmPass) {
                setPasswordChangeStatus(t.pwErrEmpty || "Bitte alle drei Passwort-Felder ausfüllen.", "error");
                return;
            }
            if (newPass.length < 6) {
                setPasswordChangeStatus(t.pwErrTooShort || "Das neue Passwort muss mindestens 6 Zeichen lang sein.", "error");
                return;
            }
            if (newPass !== confirmPass) {
                setPasswordChangeStatus(t.pwErrMismatch || "Die neuen Passwörter stimmen nicht überein.", "error");
                return;
            }
            if (newPass === currentPass) {
                setPasswordChangeStatus(t.pwErrSame || "Das neue Passwort darf nicht dem aktuellen Passwort entsprechen.", "error");
                return;
            }

            if (btn) {
                btn.disabled = true;
                btn.innerText = t.pwSavingBtn || "Speichere…";
            }
            setPasswordChangeStatus("", "");

            try {
                const currentPasswordHash = await hashPassword(currentPass);
                const newPasswordHash = await hashPassword(newPass);

                const res = await fetch("/api/auth/change-password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: myEmail,
                        currentPasswordHash,
                        newPasswordHash
                    })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data.success) {
                    const errText = res.status === 401
                        ? (t.pwErrWrongCurrent || "Das aktuelle Passwort ist falsch.")
                        : (data.error || t.pwErrGeneric || "Passwort konnte nicht geändert werden.");
                    setPasswordChangeStatus(errText, "error");
                    return;
                }

                resetPasswordChangeForm();
                const okMsg = t.pwSuccess || "Passwort erfolgreich geändert!";
                setPasswordChangeStatus(okMsg, "success");
                if (typeof showAppToast === "function") {
                    try { showAppToast("🔑 " + okMsg); } catch (_) {}
                }
            } catch (err) {
                console.error("changeUserPassword:", err);
                setPasswordChangeStatus(t.pwErrGeneric || "Passwort konnte nicht geändert werden.", "error");
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerText = t.pwSaveBtn || "Passwort speichern";
                }
            }
        }
        window.changeUserPassword = changeUserPassword;

        function openSettingsModal() {
            const modal = document.getElementById("settings-modal");
            const btn = document.getElementById("ui-settings-open-btn");
            if (!modal) return;
            modal.classList.remove("hidden");
            if (btn) {
                btn.setAttribute("aria-expanded", "true");
                btn.classList.add("settings-open");
            }
            try { updateSnowToggleUI(); } catch (_) {}
            try { updateNotifSettingsUI(); } catch (_) {}
            const mailInp = document.getElementById("pw-change-email");
            if (mailInp) mailInp.value = myEmail || "";
            // i18n titles
            try {
                const de = currentLang === "de";
                const nl = currentLang === "nl";
                const title = document.getElementById("ui-settings-modal-title");
                if (title) title.innerText = de ? "⚙️ Einstellungen" : nl ? "⚙️ Instellingen" : "⚙️ Settings";
                const desc = document.getElementById("ui-settings-desc");
                if (desc) desc.innerText = de ? "Darstellung, Benachrichtigungen & Passwort" : nl ? "Weergave, meldingen & wachtwoord" : "Appearance, notifications & password";
                const closeBtn = document.getElementById("ui-settings-close-btn");
                if (closeBtn) closeBtn.innerText = de ? "Schließen" : nl ? "Sluiten" : "Close";
                const head = document.getElementById("ui-settings-head");
                if (head) head.innerText = de ? "⚙️ Einstellungen" : nl ? "⚙️ Instellingen" : "⚙️ Settings";
            } catch (_) {}
        }
        function closeSettingsModal() {
            const modal = document.getElementById("settings-modal");
            const btn = document.getElementById("ui-settings-open-btn");
            if (modal) modal.classList.add("hidden");
            if (btn) {
                btn.setAttribute("aria-expanded", "false");
                btn.classList.remove("settings-open");
            }
            try { resetPasswordChangeForm(); } catch (_) {}
        }
        /** Rückwärtskompatibel: Panel-Toggle öffnet/schließt jetzt das Einstellungs-Fenster */
        function toggleProfileSettingsPanel(forceOpen) {
            const modal = document.getElementById("settings-modal");
            let open;
            if (typeof forceOpen === "boolean") open = forceOpen;
            else open = !(modal && !modal.classList.contains("hidden"));
            if (open) openSettingsModal();
            else closeSettingsModal();
        }
        window.openSettingsModal = openSettingsModal;
        window.closeSettingsModal = closeSettingsModal;
        window.toggleProfileSettingsPanel = toggleProfileSettingsPanel;
        function updateSnowToggleUI() {
            const btn = document.getElementById("ui-snow-toggle");
            const wrap = document.getElementById("xmas-season-bar");
            const t = (translations[currentLang] || translations.de || {});
            const showCountdownBar = isChristmasSeasonUI() || isSilvesterCountdownUI();
            if (wrap) {
                wrap.classList.toggle("hidden", !showCountdownBar);
                wrap.classList.toggle("silvester-mode", isSilvesterCountdownUI());
            }
            if (btn) {
                const xmasSeason = isChristmasDefaultSeason();
                const silvSeason = isSilvesterSeason();
                btn.classList.toggle("hidden", !xmasSeason && !silvSeason);
                const on = isSnowEnabled();
                if (silvSeason) {
                    btn.innerText = on ? (t.silvesterToggleOn || "🎆 Feuerwerk an") : (t.silvesterToggleOff || "🎆 Feuerwerk aus");
                } else {
                    btn.innerText = on ? (t.snowToggleOn || "❄ Schnee an") : (t.snowToggleOff || "❄ Schnee aus");
                }
                btn.setAttribute("aria-pressed", on ? "true" : "false");
                btn.classList.toggle("snow-toggle-off", !on);
            }
            const setHint = document.getElementById("ui-settings-xmas-hint");
            if (setHint) {
                setHint.innerText = isSilvesterSeason()
                    ? (t.settingsSilvesterHint || setHint.innerText)
                    : (t.settingsXmasHint || setHint.innerText);
            }
            try {
                if (showCountdownBar) updateChristmasCountdown();
            } catch (_) {}
        }

        /** Weihnachts-Texte & Countdown nur bis 24.12.2026 (Berlin). Hintergrund/Schnee bis 28.12. separat. */
        function isChristmasSeasonUI(d = new Date()) {
            const key = getBerlinDateKey(d);
            return key >= "2026-11-29" && key <= "2026-12-24";
        }
        /** Silvester-Countdown startet ab 25.12.2026 und läuft bis einschließlich 01.01.2027 (ab 02.01.2027 beendet). */
        function isSilvesterCountdownUI(d = new Date()) {
            const key = getBerlinDateKey(d);
            return key >= "2026-12-25" && key <= "2027-01-01";
        }
        /** Ziel: 24.12.2026 00:00:00 Europe/Berlin (CET = UTC+1) */
        function getTimeUntilChristmasEve() {
            try {
                // 24.12.2026 fällt in MEZ (kein Sommerzeit) → 00:00 Berlin = 23:00 UTC am 23.12.
                const TARGET_MS = Date.parse("2026-12-23T23:00:00.000Z");
                const dayKey = getBerlinDateKey(new Date());
                if (dayKey > "2026-12-24") return null;
                if (dayKey === "2026-12-24") {
                    return { days: 0, hours: 0, minutes: 0, seconds: 0, today: true };
                }
                const diff = TARGET_MS - Date.now();
                if (diff <= 0) {
                    return { days: 0, hours: 0, minutes: 0, seconds: 0, today: true };
                }
                const totalSec = Math.floor(diff / 1000);
                const days = Math.floor(totalSec / 86400);
                const hours = Math.floor((totalSec % 86400) / 3600);
                const minutes = Math.floor((totalSec % 3600) / 60);
                const seconds = totalSec % 60;
                return { days: days, hours: hours, minutes: minutes, seconds: seconds, today: false };
            } catch (_) {
                return null;
            }
        }
        /** Ziel: 01.01.2027 00:00:00 Europe/Berlin (CET = UTC+1 → 31.12.2026 23:00:00Z) */
        function getTimeUntilNewYear() {
            try {
                const TARGET_MS = Date.parse("2026-12-31T23:00:00.000Z");
                const dayKey = getBerlinDateKey(new Date());
                if (dayKey < "2026-12-25" || dayKey > "2027-01-01") return null;
                if (dayKey === "2027-01-01") {
                    return { days: 0, hours: 0, minutes: 0, seconds: 0, today: true };
                }
                const diff = TARGET_MS - Date.now();
                if (diff <= 0) {
                    return { days: 0, hours: 0, minutes: 0, seconds: 0, today: true };
                }
                const totalSec = Math.floor(diff / 1000);
                const days = Math.floor(totalSec / 86400);
                const hours = Math.floor((totalSec % 86400) / 3600);
                const minutes = Math.floor((totalSec % 3600) / 60);
                const seconds = totalSec % 60;
                return { days: days, hours: hours, minutes: minutes, seconds: seconds, today: false };
            } catch (_) {
                return null;
            }
        }
        function pad2(n) {
            return String(n < 10 ? "0" + n : n);
        }
        function updateChristmasCountdown() {
            const wrap = document.getElementById("xmas-season-bar");
            const box = document.getElementById("xmas-countdown");
            const iconEl = document.getElementById("xmas-countdown-icon");
            const labelEl = document.getElementById("xmas-countdown-label");
            const valueEl = document.getElementById("xmas-countdown-value");
            const tzEl = document.getElementById("xmas-countdown-tz");
            const greetEl = document.getElementById("xmas-greeting");
            const hbBarBtn = document.getElementById("heiligabend-bar-btn");
            const t = (translations[currentLang] || translations.de || {});
            const isXmasUI = isChristmasSeasonUI();
            const isSilvCountdown = isSilvesterCountdownUI();
            const isHbToday = isHeiligabendSpecial();
            if (!isXmasUI && !isSilvCountdown) {
                if (wrap) {
                    wrap.classList.add("hidden");
                    wrap.classList.remove("silvester-mode");
                    wrap.classList.remove("heiligabend-mode");
                }
                if (hbBarBtn) hbBarBtn.classList.add("hidden");
                if (box) box.classList.add("hidden");
                if (greetEl) greetEl.classList.add("hidden");
                return;
            }
            if (wrap) {
                wrap.classList.remove("hidden");
                wrap.classList.toggle("silvester-mode", isSilvCountdown);
                wrap.classList.toggle("heiligabend-mode", isHbToday && !isSilvCountdown);
            }
            if (hbBarBtn) {
                hbBarBtn.classList.toggle("hidden", !isHbToday);
                if (t.heiligabendBarBtn) hbBarBtn.innerText = t.heiligabendBarBtn;
            }
            const parts = isSilvCountdown ? getTimeUntilNewYear() : getTimeUntilChristmasEve();
            if (greetEl) {
                greetEl.classList.remove("hidden");
                if (isSilvCountdown) {
                    if (parts && parts.today) {
                        greetEl.innerText = t.silvesterCountdownToday || "Frohes neues Jahr 2027! 🎆🥂";
                    } else if (isSilvesterSeason()) {
                        greetEl.innerText = t.silvesterGreeting || "Silvester-Edition – bereit für den Jahreswechsel! 🥂";
                    } else {
                        greetEl.innerText = t.silvesterCountdownGreeting || "Countdown ins neue Jahr 2027! 🎆";
                    }
                } else if (isHbToday) {
                    greetEl.innerText = t.heiligabendGreeting || "🎄 Frohen Heiligabend! Heute aktiv: 2x XP, +5 Bonus-Coins & Spezial-Geschenk!";
                } else {
                    greetEl.innerText = t.xmasGreeting || "Frohe Weihnachten!";
                }
            }
            if (!box || !valueEl) return;
            if (!parts) {
                box.classList.add("hidden");
                return;
            }
            box.classList.remove("hidden");
            if (iconEl) iconEl.textContent = isSilvCountdown ? "🎆" : "🎄";
            if (labelEl) {
                if (isSilvCountdown) {
                    labelEl.innerText = parts.today
                        ? (t.silvesterCountdownNewYearLabel || "Neujahr 2027")
                        : (t.silvesterCountdownLabel || "Bis Neujahr 2027");
                } else {
                    labelEl.innerText = t.xmasCountdownLabel || "Bis Heiligabend";
                }
            }
            if (tzEl) tzEl.innerText = t.xmasCountdownTz || "Nach deutscher Zeit (Europe/Berlin)";
            if (parts.today) {
                valueEl.innerHTML = "";
                valueEl.textContent = isSilvCountdown
                    ? (t.silvesterCountdownToday || "Frohes neues Jahr 2027! 🎆🥂")
                    : (t.xmasCountdownToday || "Heute ist Heiligabend! 🎄");
                valueEl.classList.remove("xmas-countdown-units");
                return;
            }
            valueEl.classList.add("xmas-countdown-units");
            const uD = t.xmasCountdownUnitDays || "T";
            const uH = t.xmasCountdownUnitHours || "Std";
            const uM = t.xmasCountdownUnitMins || "Min";
            const uS = t.xmasCountdownUnitSecs || "Sek";
            valueEl.innerHTML =
                '<span class="xmas-unit"><strong>' + parts.days + '</strong><small>' + uD + '</small></span>' +
                '<span class="xmas-unit-sep">:</span>' +
                '<span class="xmas-unit"><strong>' + pad2(parts.hours) + '</strong><small>' + uH + '</small></span>' +
                '<span class="xmas-unit-sep">:</span>' +
                '<span class="xmas-unit"><strong>' + pad2(parts.minutes) + '</strong><small>' + uM + '</small></span>' +
                '<span class="xmas-unit-sep">:</span>' +
                '<span class="xmas-unit"><strong>' + pad2(parts.seconds) + '</strong><small>' + uS + '</small></span>';
        }
        window.updateChristmasCountdown = updateChristmasCountdown;
        function applyChristmasSeasonTexts() {
            const t = (translations[currentLang] || translations.de || {});
            const mainTitle = document.getElementById("ui-title");
            const sub = document.getElementById("ui-subtitle");
            const setupHead = document.getElementById("ui-setup-head");
            const lobbyHint = document.getElementById("ui-private-lobby-hint");
            const kidsNow = (typeof isKidsMode === "function") && isKidsMode();
            if (kidsNow) {
                if (mainTitle && t.kidsTitle) mainTitle.innerText = t.kidsTitle;
                if (sub && t.kidsSubtitle) sub.innerText = t.kidsSubtitle;
                if (setupHead) {
                    setupHead.innerText = isChristmasSeasonUI() && t.xmasSetupHead
                        ? t.xmasSetupHead
                        : (isSilvesterSeason() && t.silvesterSetupHead ? t.silvesterSetupHead : (t.setupHead || setupHead.innerText));
                }
                if (lobbyHint) {
                    lobbyHint.innerText = t.privateLobbyHint || lobbyHint.innerText;
                }
            } else if (isChristmasSeasonUI()) {
                if (mainTitle && t.xmasTitle) mainTitle.innerText = t.xmasTitle;
                if (sub && t.xmasSubtitle) sub.innerText = t.xmasSubtitle;
                if (setupHead && t.xmasSetupHead) setupHead.innerText = t.xmasSetupHead;
                if (lobbyHint && t.xmasLobbyHint) lobbyHint.innerText = t.xmasLobbyHint;
            } else if (isSilvesterSeason()) {
                if (mainTitle && t.silvesterTitle) mainTitle.innerText = t.silvesterTitle;
                if (sub && t.silvesterSubtitle) sub.innerText = t.silvesterSubtitle;
                if (setupHead && t.silvesterSetupHead) setupHead.innerText = t.silvesterSetupHead;
                if (lobbyHint && t.silvesterLobbyHint) lobbyHint.innerText = t.silvesterLobbyHint;
            } else {
                // Außerhalb Weihnachts-/Silvester-Text-Edition (25.–28.12. & ab 02.01.2027): normale Texte
                if (mainTitle && t.title) mainTitle.innerText = t.title;
                if (sub && t.subtitle) sub.innerText = t.subtitle;
                if (setupHead && t.setupHead) setupHead.innerText = t.setupHead;
                if (lobbyHint) {
                    lobbyHint.innerText = t.privateLobbyHint || lobbyHint.innerText;
                }
            }
            updateChristmasCountdown();
            updateSnowToggleUI();
        }
        window.applyChristmasSeasonTexts = applyChristmasSeasonTexts;

        /** Weihnachts-Standard-Hintergrund bis 28.12.2026 (Europe/Berlin), danach Silvester-Edition bis 01.01.2027, ab 02.01.2027 normal */
        function isChristmasDefaultSeason(d = new Date()) {
            const key = getBerlinDateKey(d);
            return key >= "2026-11-29" && key <= "2026-12-28";
        }
        function isDefaultThemeName(className) {
            const c = String(className || "").trim();
            if (!c) return true;
            if (/\btheme-(cyberpunk|retro|party|ocean|sunset|forest|galaxy|candy|midnight|gold|pikachu)/.test(c)) return false;
            return /\btheme-default\b/.test(c) || /\btheme-christmas-default\b/.test(c) || /\btheme-silvester-default\b/.test(c) || !/\btheme-/.test(c);
        }
        function resolveThemeClass(className) {
            const raw = String(className || "").trim();
            if (isDefaultThemeName(raw)) {
                if (isChristmasDefaultSeason()) return "theme-christmas-default";
                if (isSilvesterSeason()) return "theme-silvester-default";
                return "theme-default";
            }
            const m = raw.match(/\btheme-[a-z0-9-]+/i);
            return m ? m[0] : raw;
        }
        function ensureChristmasSnow() {
            try {
                let layer = document.getElementById("wop-snow-layer");
                if (!layer) {
                    layer = document.createElement("div");
                    layer.id = "wop-snow-layer";
                    layer.setAttribute("aria-hidden", "true");
                    document.body.insertBefore(layer, document.body.firstChild);
                }
                const cls = document.body.className || "";
                const wantXmas = /\btheme-christmas-default\b/.test(cls) && isSnowEnabled();
                const wantSilvester = /\btheme-silvester-default\b/.test(cls) && isSnowEnabled();
                if (!wantXmas && !wantSilvester) {
                    layer.innerHTML = "";
                    return;
                }
                if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                    layer.innerHTML = "";
                    return;
                }
                layer.innerHTML = "";
                const count = Math.min(28, Math.max(14, Math.floor(window.innerWidth / 45)));
                const glyphs = wantSilvester
                    ? ["✨", "🎆", "🎇", "✦", "★", "•"]
                    : ["❄", "❅", "❆", "❄", "❅", "•"];
                const frag = document.createDocumentFragment();
                for (let i = 0; i < count; i++) {
                    const s = document.createElement("span");
                    s.className = wantSilvester ? "wop-sparkle" : "wop-snowflake";
                    s.textContent = glyphs[i % glyphs.length];
                    const size = 10 + Math.random() * 18;
                    const left = Math.random() * 100;
                    const delay = -Math.random() * 16;
                    const dur = 7 + Math.random() * 12;
                    const drift = (Math.random() * 80 - 40).toFixed(1) + "px";
                    s.style.left = left + "%";
                    s.style.fontSize = size + "px";
                    s.style.animationDuration = dur + "s";
                    s.style.animationDelay = delay + "s";
                    s.style.setProperty("--wop-drift", drift);
                    frag.appendChild(s);
                }
                layer.appendChild(frag);
            } catch (e) {
                console.warn("snow:", e);
            }
        }
        function setTheme(className) {
            const resolved = resolveThemeClass(className);
            const keep = [];
            try {
                document.body.classList.forEach(c => {
                    if (c === "wop-authed" || (c.indexOf("wop-") === 0 && c.indexOf("theme-") !== 0)) keep.push(c);
                });
            } catch (_) {}
            document.body.className = [resolved].concat(keep).filter(Boolean).join(" ");
            try { ensureChristmasSnow(); } catch (_) {}
        }
        window.setTheme = setTheme;
        (function applySeasonalDefaultThemeOnBoot() {
            try {
                if (typeof document === "undefined" || !document.body) return;
                const cur = document.body.className || "";
                if (isDefaultThemeName(cur) || /theme-default|theme-christmas-default|theme-silvester-default/.test(cur) || !/theme-/.test(cur)) {
                    setTheme("theme-default");
                }
                try { ensureChristmasSnow(); } catch (_) {}
                try { applyChristmasSeasonTexts(); } catch (_) {}
                try { updateChristmasCountdown(); } catch (_) {}
                try { updateSnowToggleUI(); } catch (_) {}
            } catch (_) {}
        })();
        // Countdown jede Sekunde aktualisieren (nur wenn Tab sichtbar ist)
        setInterval(function () {
            if (typeof document !== "undefined" && document.hidden) return;
            try { updateChristmasCountdown(); } catch (_) {}
        }, 1000);
        // Nach Mitternacht (Berlin): Standard, Texte & Shop ggf. automatisch zwischen Weihnachten / Silvester / Normal umschalten
        (function seasonalThemeDayCheck() {
            let lastKey = "";
            try {
                lastKey = getBerlinDateKey(new Date());
            } catch (_) {}
            setInterval(function () {
                try {
                    const key = getBerlinDateKey(new Date());
                    if (key === lastKey) return;
                    lastKey = key;
                    const cur = document.body.className || "";
                    if (isDefaultThemeName(cur)) setTheme("theme-default");
                    try { applyChristmasSeasonTexts(); } catch (_) {}
                    try { updateShopEmoteButtons(); } catch (_) {}
                    try {
                        if (isHeiligabendSpecial()) {
                            checkHeiligabendReward();
                        } else {
                            closeHeiligabendModal();
                        }
                    } catch (_) {}
                } catch (_) {}
            }, 15000);
        })();


        window.addEventListener("DOMContentLoaded", async () => {
            startMonthlyResetWatcher();

            let savedEmail = "";
            let savedName = "";
            try {
                savedEmail = localStorage.getItem("wop_user_email_v6") || "";
                savedName = localStorage.getItem("wop_user_name_v6") || "";
            } catch (_) {}

            // Enter-Taste in Login/Registrierung-Feldern unterstützen
            const authEmailEl = document.getElementById("auth-email");
            const authUserEl = document.getElementById("auth-username");
            const authPassEl = document.getElementById("auth-password");
            if (authEmailEl) {
                authEmailEl.addEventListener("keydown", (ev) => {
                    if (ev.key === "Enter") {
                        ev.preventDefault();
                        if (authPassEl) authPassEl.focus();
                    }
                });
            }
            if (authUserEl) {
                authUserEl.addEventListener("keydown", (ev) => {
                    if (ev.key === "Enter") {
                        ev.preventDefault();
                        if (authPassEl) authPassEl.focus();
                    }
                });
            }
            if (authPassEl) {
                authPassEl.addEventListener("keydown", (ev) => {
                    if (ev.key === "Enter") {
                        ev.preventDefault();
                        const hasEmail = Boolean(authEmailEl && authEmailEl.value.trim());
                        const hasUsername = Boolean(authUserEl && authUserEl.value.trim());
                        if (hasEmail && hasUsername) registerUser();
                        else loginUser();
                    }
                });
            }

            if (savedEmail && savedEmail.trim()) {
                myEmail = savedEmail.trim();
                myName = (savedName && savedName.trim()) ? savedName.trim() : "Spieler";
                try { window.myEmail = myEmail; window.myName = myName; } catch (_) {}
                try {
                    document.getElementById("auth-modal")?.classList.add("hidden");
                    document.documentElement.classList.add("wop-authed");
                    document.body.classList.add("wop-authed");
                } catch (_) {}
                const loaded = await loadUserDataFromCloud();
                if (loaded) {
                    // Lobby-Session VOR showLoggedInState prüfen – sonst blinkt „Lobby erstellen“
                    const savedLobby = getSavedLobbySession();
                    if (savedLobby && savedLobby.code) {
                        activeLobbyCode = String(savedLobby.code).toLowerCase();
                        window.activeLobbyCode = activeLobbyCode;
                        isHost = savedLobby.role === "host";
                        isSpectator = !!savedLobby.isSpectator || savedLobby.role === "spectator";
                        restoringLobby = true;
                        if (savedLobby.lobbyMode) {
                            lobbyMode = normalizeLobbyMode(savedLobby.lobbyMode);
                        }
                        if (savedLobby.gameStarted) {
                            gameStarted = true;
                            gamePhase = savedLobby.phase || "wop";
                        }
                        try {
                            document.getElementById("setup")?.classList.add("hidden");
                            document.getElementById("auth-modal")?.classList.add("hidden");
                        } catch (_) {}
                    }
                    showLoggedInState();
                    try { applyLobbyModeUI(); } catch (_) {}
                    listenForInvitations();
                    listenForDirectMessages();
                    refreshDmUnreadCount();
                    try { updateNotifSettingsUI(); } catch (e) {}
                    loadFriendsData();
                    listenForFriendRequests();

                    if (savedLobby && savedLobby.code) {
                        try {
                            const pending = readPendingPlayTime();
                            const restoredSec = Math.max(
                                Number(savedLobby.sessionPlaySeconds) || 0,
                                (pending && String(pending.code || "").toLowerCase() === String(activeLobbyCode || "").toLowerCase()) ? (Number(pending.elapsed) || 0) : 0
                            );
                            if (restoredSec > 0) sessionPlaySeconds = restoredSec;
                            clearPendingPlayTime();
                        } catch (_) {}
                        try { restoreLobbyChat(activeLobbyCode); } catch (_) {}
                        setTimeout(() => reconnectLobby(), 250);
                    } else {
                        try { flushPendingPlayTime(); } catch (_) {}
                    }

                    try { checkPendingFeedbackNotifications(); } catch (_) {}
                    try {
                        restoreActivePage();
                    } catch (e) {
                        console.warn("restoreActivePage Fehler:", e);
                    }
                } else {
                    let stillHasEmail = "";
                    try { stillHasEmail = localStorage.getItem("wop_user_email_v6") || ""; } catch (_) {}
                    if (stillHasEmail) {
                        // Transienten Fehler beim Laden abfangen ohne leeren Screen zu hinterlassen
                        hydrateStateFromLocalBackup();
                        showLoggedInState();
                        checkAdminPermissions();
                        startOnlineHeartbeat();
                    }
                }
            }

            changeLanguage(currentLang);
            startDiscordStatusPolling();
        });

        // Kein beforeunload mehr!
        // Reload, Tab-Wechsel oder Wechsel zu einer anderen App bedeutet
        // NICHT "Lobby verlassen".
        window.addEventListener("online", () => {
            if (myEmail && !onlineHeartbeatTimer) startOnlineHeartbeat();
            if (!leavingLobbyManually && activeLobbyCode) {
                updateOnlineStatus(true);
                scheduleLobbyReconnect();
            }
        });

        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) {
                if (myEmail) updateOnlineStatus(true);
                if (myEmail && !onlineHeartbeatTimer) startOnlineHeartbeat();
            }

            if (!document.hidden && !leavingLobbyManually && activeLobbyCode) {
                updateOnlineStatus(true);

                // Reconnect nur einleiten, wenn die WebSocket-Verbindung tatsächlich unterbrochen ist
                if (window.wopSocket && !window.wopSocket.connected) {
                    scheduleLobbyReconnect();
                }
            }
        });

// ==============================================================================
// 9. BENUTZER-AUTHENTIFIZIERUNG (REGISTER / LOGIN / LOGOUT)
// ==============================================================================
        let _registerInFlight = false;
        async function registerUser() {
            if (_registerInFlight) return;
            const email = document.getElementById("auth-email").value.trim().toLowerCase();
            const username = document.getElementById("auth-username").value.trim();
            const password = document.getElementById("auth-password").value.trim();
     
            if (!email || !username || !password) {
                alert(translations[currentLang]?.alertEmailNamePass || "Bitte alle Felder ausfüllen!");
                return;
            }
            const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
            if (!emailOk) {
                alert(currentLang === "de"
                    ? "Bitte eine echte E-Mail-Adresse eingeben (z. B. name@domain.de)."
                    : currentLang === "nl"
                    ? "Voer een geldig e-mailadres in (bijv. naam@domein.nl)."
                    : "Please enter a real email address (e.g. name@domain.com).");
                return;
            }

            _registerInFlight = true;
            const btnReg = document.getElementById("ui-btn-register");
            const btnLog = document.getElementById("ui-btn-login");
            const prevRegText = btnReg ? btnReg.innerText : null;
            if (btnReg) {
                btnReg.disabled = true;
                btnReg.innerText = currentLang === "de" ? "Registriere..." : currentLang === "nl" ? "Registreren..." : "Registering...";
            }
            if (btnLog) btnLog.disabled = true;

            try {
                let hashedPass = await hashPassword(password);

                // Server-Validierung: echte Domain (MX), keine Wegwerf-Mails + Bestätigungscode
                const regRes = await fetch("/api/auth/register", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, username, passHash: hashedPass })
                });
                const regData = await regRes.json().catch(() => ({}));
                if (!regRes.ok) {
                    if (regRes.status === 409) {
                        const baseErr = regData.error || (currentLang === "de"
                            ? "Ein Account mit dieser E-Mail existiert bereits."
                            : currentLang === "nl"
                            ? "Er bestaat al een account met dit e-mailadres."
                            : "An account with this email already exists.");
                        const hint = currentLang === "de"
                            ? "\nBitte logge dich ein oder nutze „Passwort vergessen?“."
                            : currentLang === "nl"
                            ? "\nLog in of gebruik „Wachtwoord vergeten?“."
                            : "\nPlease log in or use \"Forgot password?\".";
                        alert(baseErr + hint);
                    } else {
                        alert(regData.error || (currentLang === "de" ? "Registrierung fehlgeschlagen." : currentLang === "nl" ? "Registratie mislukt." : "Registration failed."));
                    }
                    return;
                }

                myEmail = (regData.user && regData.user.email) ? regData.user.email : email;
                myName = (regData.user && regData.user.name) ? regData.user.name : username;
                try { window.myEmail = myEmail; window.myName = myName; } catch (_) {}
                myRole = resolveRole(myEmail, (regData.user && regData.user.role) || "user");
                myPresenceStatus = "online";
                try { localStorage.setItem("wop_presence_status_v1", "online"); } catch (_) {}
                try { updatePresenceButtonsUI(); } catch (_) {}
                if (regData.sessionToken && typeof window.__wopSetSessionToken === "function") {
                    window.__wopSetSessionToken(regData.sessionToken);
                }

                if (regData.needsVerification) {
                    if (regData.mailSent === false) {
                        alert(currentLang === "de"
                            ? "Konto angelegt, aber die E-Mail mit dem Code konnte nicht gesendet werden. Bitte „Code erneut senden“ tippen oder später erneut versuchen."
                            : currentLang === "nl"
                            ? "Account aangemaakt, maar de verificatiemail kon niet worden verzonden. Tik op code opnieuw verzenden of probeer het later opnieuw."
                            : "Account created, but the verification email could not be sent. Please tap resend code or try again later.");
                    }
                    showEmailVerifyModal(myEmail);
                    return;
                }

                try {
                    localStorage.setItem("wop_user_email_v6", myEmail);
                    localStorage.setItem("wop_user_name_v6", myName);
                } catch (_) {}
                if (window.wopIdentify) {
                    window.wopIdentify(myEmail, myName);
                    try { if (typeof trackUserIp === "function") trackUserIp(); } catch (_) {}
                    try { if (typeof checkAdventReward === "function") checkAdventReward(); } catch (_) {}
                }
                userDataHydrated = true;
                saveProgressBackup();

                const loaded = await loadUserDataFromCloud();
                if (!loaded) return;
                alert(translations[currentLang]?.alertRegistered || "Erfolgreich registriert!");
                showLoggedInState();
                listenForInvitations();
                listenForDirectMessages();
                refreshDmUnreadCount();
                try { updateNotifSettingsUI(); } catch (e) {}
                loadFriendsData();
                listenForFriendRequests();
            } catch (e) {
                console.error("Registrierungsfehler:", e);
                alert((currentLang === "de" ? "Fehler bei der Registrierung: " : currentLang === "nl" ? "Registratiefout: " : "Registration error: ") + e.message);
            } finally {
                _registerInFlight = false;
                if (btnReg) {
                    btnReg.disabled = false;
                    if (prevRegText !== null) btnReg.innerText = prevRegText;
                }
                if (btnLog) btnLog.disabled = false;
            }
        }

        window.registerUser = registerUser;

        function showEmailVerifyModal(email) {
            const lang = currentLang === "de" || currentLang === "nl" ? currentLang : "en";
            const copy = {
                de: {
                    title: "E-Mail bestätigen",
                    hint: (safe) => `Wir haben einen 6-stelligen Code an <strong>${safe}</strong> gesendet. Bitte prüfe dein Postfach (auch Spam).`,
                    confirm: "Bestätigen",
                    resend: "Code erneut senden",
                    cancel: "Abbrechen / E-Mail ändern",
                    invalidLen: "Bitte 6-stelligen Code eingeben.",
                    invalidCode: "Ungültiger Code.",
                    verifiedOk: "E-Mail bestätigt – willkommen!",
                    resentOk: "Neuer Code wurde an deine E-Mail gesendet."
                },
                nl: {
                    title: "E-mail bevestigen",
                    hint: (safe) => `We hebben een 6-cijferige code gestuurd naar <strong>${safe}</strong>. Controleer je inbox (ook spam).`,
                    confirm: "Bevestigen",
                    resend: "Code opnieuw verzenden",
                    cancel: "Annuleren / E-mail wijzigen",
                    invalidLen: "Voer de 6-cijferige code in.",
                    invalidCode: "Ongeldige code.",
                    verifiedOk: "E-mail bevestigd – welkom!",
                    resentOk: "Er is een nieuwe code naar je e-mail gestuurd."
                },
                en: {
                    title: "Confirm email",
                    hint: (safe) => `We sent a 6-digit code to <strong>${safe}</strong>. Please check your inbox (and spam).`,
                    confirm: "Confirm",
                    resend: "Resend code",
                    cancel: "Cancel / change email",
                    invalidLen: "Enter the 6-digit code.",
                    invalidCode: "Invalid code.",
                    verifiedOk: "Email confirmed – welcome!",
                    resentOk: "A new code was sent to your email."
                }
            }[lang];

            const safeEmail = String(email || "").replace(/[<>&"]/g, "");
            let overlay = document.getElementById("email-verify-overlay");
            if (overlay) overlay.remove();
            overlay = document.createElement("div");
            overlay.id = "email-verify-overlay";
            overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.75);backdrop-filter:blur(4px);z-index:10090;display:flex;align-items:center;justify-content:center;padding:16px;";
            overlay.innerHTML = `
                <div style="background:#0f172a;border:1px solid rgba(255,255,255,0.14);border-radius:16px;max-width:360px;width:100%;padding:20px;color:#e2e8f0;box-shadow:0 20px 40px rgba(0,0,0,0.55)">
                    <h3 style="margin:0 0 8px;font-size:16px">${copy.title}</h3>
                    <p style="font-size:12px;color:#94a3b8;margin:8px 0">${copy.hint(safeEmail)}</p>
                    <input id="email-verify-code" type="text" inputmode="numeric" maxlength="6" placeholder="123456" autocomplete="one-time-code"
                        style="width:100%;padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,0.15);background:#1e293b;color:#fff;font-size:18px;letter-spacing:4px;text-align:center;box-sizing:border-box;margin:8px 0" />
                    <button type="button" id="email-verify-submit" style="width:100%;padding:12px;border:none;border-radius:10px;background:#34d399;color:#0f172a;font-weight:700;cursor:pointer;margin-top:8px">
                        ${copy.confirm}
                    </button>
                    <button type="button" id="email-verify-resend" style="width:100%;padding:10px;border:none;border-radius:10px;background:transparent;color:#94a3b8;cursor:pointer;margin-top:6px;font-size:13px">
                        ${copy.resend}
                    </button>
                    <button type="button" id="email-verify-close" style="width:100%;padding:8px;border:none;border-radius:10px;background:transparent;color:#64748b;cursor:pointer;margin-top:2px;font-size:12px">
                        ${copy.cancel}
                    </button>
                    <p id="email-verify-msg" style="font-size:12px;color:#f87171;margin:8px 0 0;min-height:16px"></p>
                </div>`;
            document.body.appendChild(overlay);
            const codeInput = document.getElementById("email-verify-code");
            const msgEl = document.getElementById("email-verify-msg");
            const submitBtn = document.getElementById("email-verify-submit");
            const resendBtn = document.getElementById("email-verify-resend");
            const closeBtn = document.getElementById("email-verify-close");
            if (closeBtn) {
                closeBtn.onclick = () => {
                    overlay.remove();
                };
            }
            if (codeInput) {
                codeInput.addEventListener("keydown", (ev) => {
                    if (ev.key === "Enter") {
                        ev.preventDefault();
                        submitBtn && submitBtn.click();
                    }
                });
                setTimeout(() => { try { codeInput.focus(); } catch (_) {} }, 50);
            }
            submitBtn.onclick = async () => {
                const code = (codeInput.value || "").trim();
                if (!/^\d{6}$/.test(code)) {
                    msgEl.style.color = "#f87171";
                    msgEl.textContent = copy.invalidLen;
                    return;
                }
                try {
                    const res = await fetch("/api/auth/verify-email", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email, code })
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) {
                        msgEl.style.color = "#f87171";
                        msgEl.textContent = data.error || copy.invalidCode;
                        return;
                    }
                    overlay.remove();
                    if (data.sessionToken && typeof window.__wopSetSessionToken === "function") {
                        window.__wopSetSessionToken(data.sessionToken);
                    }
                    try {
                        localStorage.setItem("wop_user_email_v6", email);
                        localStorage.setItem("wop_user_name_v6", myName || "");
                    } catch (_) {}
                    if (window.wopIdentify) window.wopIdentify(email, myName || "");
                    userDataHydrated = true;
                    saveProgressBackup();
                    const loaded = await loadUserDataFromCloud();
                    if (!loaded) return;
                    alert(copy.verifiedOk);
                    showLoggedInState();
                    listenForInvitations();
                    listenForDirectMessages();
                    refreshDmUnreadCount();
                    try { updateNotifSettingsUI(); } catch (e) {}
                    loadFriendsData();
                    listenForFriendRequests();
                } catch (e) {
                    msgEl.style.color = "#f87171";
                    msgEl.textContent = e.message || "Error";
                }
            };
            resendBtn.onclick = async () => {
                try {
                    const res = await fetch("/api/auth/resend-code", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email })
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) {
                        msgEl.style.color = "#f87171";
                        msgEl.textContent = data.error || "Error";
                        return;
                    }
                    msgEl.style.color = "#34d399";
                    msgEl.textContent = copy.resentOk;
                } catch (e) {
                    msgEl.style.color = "#f87171";
                    msgEl.textContent = e.message || "Error";
                }
            };
        }

        function setForgotStatus(message, kind) {
            const status = document.getElementById("forgot-status");
            if (!status) return;
            status.textContent = message || "";
            status.className = "pw-change-status" + (kind === "error" ? " is-error" : kind === "success" ? " is-success" : "");
        }

        function showForgotStep(step) {
            const s1 = document.getElementById("forgot-step-email");
            const s2 = document.getElementById("forgot-step-reset");
            const isReset = step === "reset";
            if (s1) s1.classList.toggle("hidden", isReset);
            if (s2) s2.classList.toggle("hidden", !isReset);
            const emailVal = (document.getElementById("forgot-email")?.value || "").trim().toLowerCase();
            const hiddenEmail = document.getElementById("forgot-reset-email-hidden");
            if (hiddenEmail) hiddenEmail.value = emailVal;
        }
        window.showForgotStep = showForgotStep;

        function switchForgotToCodeStep() {
            const t = translations[currentLang] || translations.de || {};
            const emailVal = (document.getElementById("forgot-email")?.value || "").trim().toLowerCase();
            if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
                setForgotStatus(t.forgotErrEmail || "Bitte eine gültige E-Mail-Adresse eingeben.", "error");
                return;
            }
            setForgotStatus("", "");
            showForgotStep("reset");
            setTimeout(() => { try { document.getElementById("forgot-code")?.focus(); } catch (_) {} }, 30);
        }
        window.switchForgotToCodeStep = switchForgotToCodeStep;

        function toggleForgotPasswordVisibility(show) {
            const type = show ? "text" : "password";
            ["forgot-new-pass", "forgot-confirm-pass"].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.type = type;
            });
        }
        window.toggleForgotPasswordVisibility = toggleForgotPasswordVisibility;

        function openForgotPasswordModal() {
            const modal = document.getElementById("forgot-password-modal");
            if (!modal) return;
            const authEmail = (document.getElementById("auth-email")?.value || "").trim();
            const fgEmail = document.getElementById("forgot-email");
            if (fgEmail && authEmail) fgEmail.value = authEmail;
            ["forgot-code", "forgot-new-pass", "forgot-confirm-pass"].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = "";
            });
            toggleForgotPasswordVisibility(false);
            const showChk = document.getElementById("forgot-show-toggle");
            if (showChk) showChk.checked = false;
            setForgotStatus("", "");
            showForgotStep("email");
            modal.classList.remove("hidden");
            setTimeout(() => { try { (fgEmail || document.getElementById("forgot-code"))?.focus(); } catch (_) {} }, 30);
        }
        window.openForgotPasswordModal = openForgotPasswordModal;

        function closeForgotPasswordModal() {
            const modal = document.getElementById("forgot-password-modal");
            if (modal) modal.classList.add("hidden");
            ["forgot-code", "forgot-new-pass", "forgot-confirm-pass"].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = "";
            });
            toggleForgotPasswordVisibility(false);
            const showChk = document.getElementById("forgot-show-toggle");
            if (showChk) showChk.checked = false;
            setForgotStatus("", "");
        }
        window.closeForgotPasswordModal = closeForgotPasswordModal;

        async function requestPasswordResetCode(isResend) {
            const t = translations[currentLang] || translations.de || {};
            const emailEl = document.getElementById("forgot-email");
            const email = (emailEl ? emailEl.value : "").trim().toLowerCase();
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
                setForgotStatus(t.forgotErrEmail || "Bitte eine gültige E-Mail-Adresse eingeben.", "error");
                return;
            }
            const sendBtn = document.getElementById(isResend ? "ui-forgot-resend-btn" : "ui-forgot-send-btn");
            if (sendBtn) {
                sendBtn.disabled = true;
                if (!isResend && t.forgotSendingBtn) sendBtn.innerText = t.forgotSendingBtn;
            }
            setForgotStatus("", "");

            try {
                const res = await fetch("/api/auth/forgot-password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, lang: currentLang })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    const errMsg = res.status === 429
                        ? (t.forgotRateLimit || data.error || "Bitte warte kurz.")
                        : (data.error || t.forgotErrGeneric || "Zurücksetzen fehlgeschlagen.");
                    setForgotStatus(errMsg, "error");
                    return;
                }
                showForgotStep("reset");
                setForgotStatus(t.forgotCodeSent || "Wenn ein Konto zu dieser E-Mail existiert, wurde ein 6-stelliger Code gesendet.", "success");
                setTimeout(() => { try { document.getElementById("forgot-code")?.focus(); } catch (_) {} }, 30);
            } catch (e) {
                console.error("requestPasswordResetCode:", e);
                setForgotStatus(t.forgotErrGeneric || "Zurücksetzen fehlgeschlagen.", "error");
            } finally {
                if (sendBtn) {
                    sendBtn.disabled = false;
                    sendBtn.innerText = isResend
                        ? (t.forgotResendBtn || "Code erneut senden")
                        : (t.forgotSendBtn || "Code anfordern");
                }
            }
        }
        window.requestPasswordResetCode = requestPasswordResetCode;

        async function submitPasswordReset() {
            const t = translations[currentLang] || translations.de || {};
            const email = (document.getElementById("forgot-email")?.value || "").trim().toLowerCase();
            const code = (document.getElementById("forgot-code")?.value || "").trim();
            const newPass = (document.getElementById("forgot-new-pass")?.value || "").trim();
            const confirmPass = (document.getElementById("forgot-confirm-pass")?.value || "").trim();
            const btn = document.getElementById("ui-forgot-reset-btn");

            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
                setForgotStatus(t.forgotErrEmail || "Bitte eine gültige E-Mail-Adresse eingeben.", "error");
                return;
            }
            if (!/^\d{6}$/.test(code)) {
                setForgotStatus(t.forgotErrCode || "Bitte den 6-stelligen Code eingeben.", "error");
                return;
            }
            if (!newPass || newPass.length < 6) {
                setForgotStatus(t.pwErrTooShort || "Das neue Passwort muss mindestens 6 Zeichen lang sein.", "error");
                return;
            }
            if (newPass !== confirmPass) {
                setForgotStatus(t.pwErrMismatch || "Die neuen Passwörter stimmen nicht überein.", "error");
                return;
            }

            if (btn) {
                btn.disabled = true;
                btn.innerText = t.forgotResettingBtn || "Speichere…";
            }
            setForgotStatus("", "");

            try {
                const newPasswordHash = await hashPassword(newPass);
                const res = await fetch("/api/auth/reset-password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, code, newPasswordHash })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data.success) {
                    setForgotStatus(data.error || t.forgotErrGeneric || "Zurücksetzen fehlgeschlagen.", "error");
                    return;
                }

                const okMsg = t.forgotResetSuccess || "Passwort zurückgesetzt! Du kannst dich jetzt einloggen.";
                const authEmailEl = document.getElementById("auth-email");
                const authPassEl = document.getElementById("auth-password");
                if (authEmailEl) authEmailEl.value = email;
                if (authPassEl) authPassEl.value = "";
                closeForgotPasswordModal();
                if (typeof showAppToast === "function") {
                    try { showAppToast("🔑 " + okMsg); } catch (_) {}
                } else {
                    alert(okMsg);
                }
                try { authPassEl?.focus(); } catch (_) {}
            } catch (e) {
                console.error("submitPasswordReset:", e);
                setForgotStatus(t.forgotErrGeneric || "Zurücksetzen fehlgeschlagen.", "error");
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerText = t.forgotResetBtn || "Neues Passwort speichern";
                }
            }
        }
        window.submitPasswordReset = submitPasswordReset;

        
        async function trackUserIp() {
            try {
                const email = (typeof myEmail !== "undefined" && myEmail) || localStorage.getItem("wop_user_email_v6") || "";
                if (!email) return;
                const res = await fetch("/api/user/track-ip", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: String(email).trim().toLowerCase() })
                });
                if (res.status === 403) {
                    const data = await res.json().catch(() => ({}));
                    if (!data || !data.banned) return;
                    const banMsg = data.error || (currentLang === "de" ? "Konto gesperrt." : "Account banned.");
                    try {
                        localStorage.removeItem("wop_user_email_v6");
                        localStorage.removeItem("wop_user_name_v6");
                    } catch (_) {}
                    try {
                        if (typeof window.customAlert === "function") {
                            await window.customAlert(banMsg);
                        } else {
                            alert(banMsg);
                        }
                    } catch (_) {}
                    if (typeof logoutUser === "function") {
                        await logoutUser();
                    } else {
                        location.reload();
                    }
                }
            } catch (e) {
                console.warn("track-ip:", e);
            }
        }
        window.trackUserIp = trackUserIp;

        // ===== Adventssonntag: Spruch + 20 XP (1x pro Adventssonntag) =====
        const ADVENT_SAYINGS = {
            de: [
                'Der erste Advent bringt Hoffnung ins Herz \u2013 und ein kleines Licht in die Dunkelheit.',
                'Im zweiten Advent w\u00e4chst die Vorfreude \u2013 teile W\u00e4rme mit denen, die dir nahe sind.',
                'Der dritte Advent leuchtet heller: Freude ist ansteckend \u2013 gib sie weiter.',
                'Am vierten Advent ist das Warten fast vorbei \u2013 Frieden beginnt bei uns selbst.'
            ],
            en: [
                'The first Sunday of Advent brings hope \u2013 a small light in the dark.',
                'On the second Sunday of Advent, anticipation grows \u2013 share warmth with those close to you.',
                'The third Sunday of Advent shines brighter: joy is contagious \u2013 pass it on.',
                'On the fourth Sunday of Advent, waiting is almost over \u2013 peace begins with us.'
            ],
            nl: [
                'De eerste adventszondag brengt hoop \u2013 een klein licht in het donker.',
                'Op de tweede adventszondag groeit de verwachting \u2013 deel warmte met wie je dierbaar is.',
                'De derde adventszondag straalt feller: vreugde is aanstekelijk \u2013 geef ze door.',
                'Op de vierde adventszondag is het wachten bijna voorbij \u2013 vrede begint bij onszelf.'
            ]
        };

        function adventLocalDayKey() {
            try {
                return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
            } catch (_) {
                return new Date().toISOString().slice(0, 10);
            }
        }

        async function checkAdventReward() {
            try {
                if (typeof myEmail === "undefined" || !myEmail || !userDataHydrated) return;
                const email = myEmail;
                const dayKey = adventLocalDayKey();
                // Client-Hinweis: schon heute bestätigt (zusätzlich Server-Check)
                try {
                    if (localStorage.getItem("wop_advent_claimed") === dayKey) return;
                } catch (_) {}
                const res = await fetch("/api/user/advent-status?email=" + encodeURIComponent(String(email).trim().toLowerCase()));
                if (!res.ok) return;
                const data = await res.json();
                if (!data || !data.active || data.claimed) {
                    if (data && data.claimed) {
                        try { localStorage.setItem("wop_advent_claimed", data.dayKey || dayKey); } catch (_) {}
                    }
                    return;
                }
                showAdventModal(data);
            } catch (e) {
                console.warn("advent-status", e);
            }
        }

        function showAdventModal(data) {
            const modal = document.getElementById("advent-modal");
            if (!modal) return;
            const lang = (typeof currentLang !== "undefined" && currentLang) || "de";
            const idx = Math.max(0, Math.min(3, (Number(data.sundayIndex) || 1) - 1));
            const sayings = ADVENT_SAYINGS[lang] || ADVENT_SAYINGS.de;
            const titles = {
                de: ["1. Advent", "2. Advent", "3. Advent", "4. Advent"],
                en: ["1st Sunday of Advent", "2nd Sunday of Advent", "3rd Sunday of Advent", "4th Sunday of Advent"],
                nl: ["1e adventszondag", "2e adventszondag", "3e adventszondag", "4e adventszondag"]
            };
            const t = titles[lang] || titles.de;
            const eyebrow = document.getElementById("advent-eyebrow");
            const title = document.getElementById("advent-title");
            const quote = document.getElementById("advent-quote");
            const reward = document.getElementById("advent-reward");
            const btn = document.getElementById("advent-confirm-btn");
            if (eyebrow) eyebrow.textContent = "🎄 " + (t[idx] || t[0]);
            if (title) {
                title.textContent = lang === "nl" ? "Zalige Advent!" : lang === "en" ? "Happy Advent!" : "Frohen Advent!";
            }
            if (quote) quote.textContent = sayings[idx] || sayings[0];
            if (reward) {
                reward.textContent = lang === "nl" ? "+20 XP als klein cadeautje" : lang === "en" ? "+20 XP as a little gift" : "+20 XP als kleines Geschenk";
            }
            if (btn) {
                btn.disabled = false;
                btn.textContent = lang === "nl" ? "Cadeau aannemen 🎁" : lang === "en" ? "Accept gift 🎁" : "Geschenk annehmen 🎁";
            }
            modal.classList.remove("hidden");
        }

        async function claimAdventReward() {
            const btn = document.getElementById("advent-confirm-btn");
            let storedEmail = "";
            try { storedEmail = localStorage.getItem("wop_user_email_v6") || ""; } catch (_) {}
            const email = (typeof myEmail !== "undefined" && myEmail) || storedEmail || "";
            if (!email) return;
            if (btn) btn.disabled = true;
            try {
                const res = await fetch("/api/user/advent-claim", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: String(email).trim().toLowerCase() })
                });
                const data = await res.json().catch(() => ({}));
                if (res.ok && data.success) {
                    try { localStorage.setItem("wop_advent_claimed", data.dayKey || adventLocalDayKey()); } catch (_) {}
                    if (typeof data.xp === "number") userXP = Math.max(Number(userXP) || 0, data.xp);
                    calculateLevel();
                    checkBadges();
                    updateHUD();
                    updateProfileModal();
                    saveProgressBackup();
                    const modal = document.getElementById("advent-modal");
                    if (modal) modal.classList.add("hidden");
                    const lang = (typeof currentLang !== "undefined" && currentLang) || "de";
                    const msg = lang === "nl" ? "🎄 +20 XP! Zalige Advent!" : lang === "en" ? "🎄 +20 XP! Happy Advent!" : "🎄 +20 XP! Frohen Advent!";
                    try {
                        if (typeof showToast === "function") showToast(msg);
                        else alert(msg);
                    } catch (_) { alert(msg); }
                } else if (data.alreadyClaimed) {
                    try { localStorage.setItem("wop_advent_claimed", data.dayKey || adventLocalDayKey()); } catch (_) {}
                    const modal = document.getElementById("advent-modal");
                    if (modal) modal.classList.add("hidden");
                } else {
                    if (btn) btn.disabled = false;
                    alert(data.error || "Fehler");
                }
            } catch (e) {
                if (btn) btn.disabled = false;
                console.warn(e);
            }
        }
        window.checkAdventReward = checkAdventReward;
        window.claimAdventReward = claimAdventReward;
        // Nach Login / App-Start prüfen
        setTimeout(function () { try { checkAdventReward(); } catch (_) {} }, 2000);
        setTimeout(function () { try { checkAdventReward(); } catch (_) {} }, 6000);

        // ===== Heiligabend Special: exklusiv nur am 24.12.2026 (Europe/Berlin) =====
        let _heiligabendClaimedDate = "";
        let _heiligabendDismissedInSession = false;

        function updateHeiligabendLanguageUI() {
            const t = (translations[currentLang] || translations.de || {});
            const barBtn = document.getElementById("heiligabend-bar-btn");
            if (barBtn && t.heiligabendBarBtn) barBtn.innerText = t.heiligabendBarBtn;

            const eyebrow = document.getElementById("heiligabend-eyebrow");
            const title = document.getElementById("heiligabend-title");
            const desc = document.getElementById("heiligabend-desc");
            const badgeLbl = document.getElementById("heiligabend-badge-label");
            const bonusHint = document.getElementById("heiligabend-bonus-hint");
            const confirmBtn = document.getElementById("heiligabend-confirm-btn");
            const closeBtn = document.getElementById("heiligabend-close-btn");

            if (eyebrow && t.heiligabendEyebrow) eyebrow.textContent = t.heiligabendEyebrow;
            if (title && t.heiligabendTitle) title.textContent = t.heiligabendTitle;
            if (desc && t.heiligabendDesc) desc.textContent = t.heiligabendDesc;
            if (badgeLbl && t.heiligabendBadgeLabel) badgeLbl.textContent = t.heiligabendBadgeLabel;
            if (bonusHint && t.heiligabendBonusHint) bonusHint.textContent = t.heiligabendBonusHint;
            if (closeBtn && t.heiligabendCloseBtn) closeBtn.textContent = t.heiligabendCloseBtn;

            let claimedToday = _heiligabendClaimedDate === "2026-12-24";
            try {
                if (localStorage.getItem("wop_heiligabend_claimed") === "2026-12-24") claimedToday = true;
            } catch (_) {}
            if (Array.isArray(unlockedBadges) && unlockedBadges.includes("🎄 Heiligabend 2026")) {
                claimedToday = true;
            }
            if (confirmBtn) {
                confirmBtn.disabled = claimedToday;
                confirmBtn.textContent = claimedToday
                    ? (t.heiligabendClaimedBtn || "✅ Heiligabend-Geschenk bereits eingelöst")
                    : (t.heiligabendConfirmBtn || "Heiligabend-Geschenk einlösen 🎁");
            }
        }
        window.updateHeiligabendLanguageUI = updateHeiligabendLanguageUI;

        function showHeiligabendModal() {
            if (!isHeiligabendSpecial()) return;
            const modal = document.getElementById("heiligabend-modal");
            if (!modal) return;
            updateHeiligabendLanguageUI();
            modal.classList.remove("hidden");
        }
        window.showHeiligabendModal = showHeiligabendModal;

        function closeHeiligabendModal() {
            _heiligabendDismissedInSession = true;
            document.getElementById("heiligabend-modal")?.classList.add("hidden");
        }
        window.closeHeiligabendModal = closeHeiligabendModal;

        async function checkHeiligabendReward() {
            try {
                if (!isHeiligabendSpecial()) {
                    document.getElementById("heiligabend-modal")?.classList.add("hidden");
                    return;
                }
                if (typeof myEmail === "undefined" || !myEmail || !userDataHydrated) return;
                const email = myEmail;
                const res = await fetch("/api/user/heiligabend-status?email=" + encodeURIComponent(String(email).trim().toLowerCase()));
                if (!res.ok) return;
                const data = await res.json();
                if (!data || !data.active) {
                    document.getElementById("heiligabend-modal")?.classList.add("hidden");
                    return;
                }
                if (data.claimed) {
                    _heiligabendClaimedDate = "2026-12-24";
                    try { localStorage.setItem("wop_heiligabend_claimed", "2026-12-24"); } catch (_) {}
                    updateHeiligabendLanguageUI();
                    return;
                }
                updateHeiligabendLanguageUI();
                if (!_heiligabendDismissedInSession) {
                    showHeiligabendModal();
                }
            } catch (e) {
                console.warn("heiligabend-status", e);
            }
        }

        async function claimHeiligabendReward() {
            if (!isHeiligabendSpecial()) {
                closeHeiligabendModal();
                return;
            }
            let storedEmail = "";
            try { storedEmail = localStorage.getItem("wop_user_email_v6") || ""; } catch (_) {}
            const email = (typeof myEmail !== "undefined" && myEmail) || storedEmail || "";
            if (!email) return;
            const btn = document.getElementById("heiligabend-confirm-btn");
            if (btn) btn.disabled = true;
            try {
                const res = await fetch("/api/user/heiligabend-claim", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: String(email).trim().toLowerCase() })
                });
                const data = await res.json().catch(() => ({}));
                if (res.ok && data.success) {
                    _heiligabendClaimedDate = "2026-12-24";
                    try { localStorage.setItem("wop_heiligabend_claimed", "2026-12-24"); } catch (_) {}
                    if (typeof data.xp === "number") userXP = Math.max(userXP, data.xp);
                    if (typeof data.coins === "number") userCoins = data.coins;
                    if (typeof data.monthlyCoins === "number") monthlyCoins = data.monthlyCoins;
                    if (data.monthlyCoinsMonth) monthlyCoinsMonth = data.monthlyCoinsMonth;
                    if (typeof data.jokerSkip === "number") jokerSkipCount = data.jokerSkip;
                    if (typeof data.jokerForce === "number") jokerForceCount = data.jokerForce;
                    if (Array.isArray(data.badges)) {
                        unlockedBadges = [...new Set([...(unlockedBadges || []), ...data.badges])];
                    } else if (!(unlockedBadges || []).includes("🎄 Heiligabend 2026")) {
                        unlockedBadges.push("🎄 Heiligabend 2026");
                    }
                    calculateLevel();
                    checkBadges();
                    updateHUD();
                    updateProfileModal();
                    saveProgressBackup();
                    updateHeiligabendLanguageUI();
                    closeHeiligabendModal();
                    const t = (translations[currentLang] || translations.de || {});
                    showAppToast(
                        t.heiligabendTitle || "Frohen Heiligabend! ✨",
                        t.heiligabendSuccessToast || "🎄 +150 XP, +100 Coins, +2 Joker & Heiligabend-Badge erhalten!",
                        null,
                        "",
                        "🎄"
                    );
                } else if (data.alreadyClaimed) {
                    _heiligabendClaimedDate = "2026-12-24";
                    try { localStorage.setItem("wop_heiligabend_claimed", "2026-12-24"); } catch (_) {}
                    updateHeiligabendLanguageUI();
                    closeHeiligabendModal();
                } else {
                    if (btn) btn.disabled = false;
                    alert(data.error || "Fehler");
                }
            } catch (e) {
                if (btn) btn.disabled = false;
                console.warn("heiligabend-claim:", e);
            }
        }
        window.checkHeiligabendReward = checkHeiligabendReward;
        window.claimHeiligabendReward = claimHeiligabendReward;
        setTimeout(function () { try { checkHeiligabendReward(); } catch (_) {} }, 2400);



        let _loginInFlight = false;
        async function loginUser() {
            if (_loginInFlight) return;
            const emailField = (document.getElementById("auth-email")?.value || "").trim().toLowerCase();
            const usernameField = (document.getElementById("auth-username")?.value || "").trim();
            const rawIdentifier = emailField || usernameField.toLowerCase();
            const password = (document.getElementById("auth-password")?.value || "").trim();

            if (!rawIdentifier || !password) {
                alert(currentLang === "de"
                    ? "Bitte E-Mail oder Benutzername und Passwort eingeben!"
                    : currentLang === "nl"
                    ? "Vul e-mailadres of gebruikersnaam en wachtwoord in!"
                    : "Please enter email or username and password!");
                return;
            }

            _loginInFlight = true;
            const btnReg = document.getElementById("ui-btn-register");
            const btnLog = document.getElementById("ui-btn-login");
            const prevLogText = btnLog ? btnLog.innerText : null;
            if (btnLog) {
                btnLog.disabled = true;
                btnLog.innerText = currentLang === "de" ? "Logge ein..." : currentLang === "nl" ? "Inloggen..." : "Logging in...";
            }
            if (btnReg) btnReg.disabled = true;

            try {
                const hashedInputPass = await hashPassword(password);
                const res = await fetch("/api/auth/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: rawIdentifier,
                        username: usernameField,
                        passHash: hashedInputPass
                    })
                });
                const data = await res.json().catch(() => ({}));

                if (res.status === 403 && data.needsVerification) {
                    const verifyEmail = (data.email || rawIdentifier).trim().toLowerCase();
                    myEmail = verifyEmail;
                    let savedLoginName = "";
                    try { savedLoginName = localStorage.getItem("wop_user_name_v6") || ""; } catch (_) {}
                    myName = (data.user && data.user.name) || savedLoginName || "Spieler";
                    showEmailVerifyModal(verifyEmail);
                    return;
                }

                if (res.status === 403 && data.banned) {
                    openBanAppealModal({
                        email: data.email || rawIdentifier,
                        banReason: data.banReason || "",
                        passHash: hashedInputPass
                    });
                    return;
                }

                if (!res.ok || !data.success) {
                    alert(data.error || (translations[currentLang]?.alertNoAccount || "Falsche Anmeldedaten oder Konto nicht gefunden!"));
                    return;
                }

                if (data.sessionToken && typeof window.__wopSetSessionToken === "function") {
                    window.__wopSetSessionToken(data.sessionToken);
                }
                const user = data.user || {};
                const email = String(user.email || rawIdentifier).trim().toLowerCase();
                myEmail = email;
                let cachedUserName = "";
                try { cachedUserName = localStorage.getItem("wop_user_name_v6") || ""; } catch (_) {}
                myName = getUserDisplayName(user, cachedUserName || "Spieler");
                try { window.myEmail = myEmail; window.myName = myName; } catch (_) {}
                myRole = resolveRole(email, user.role);
                myPresenceStatus = normalizePresenceClient(user.presenceStatus || "online");
                try { localStorage.setItem("wop_presence_status_v1", myPresenceStatus); } catch (_) {}
                try { updatePresenceButtonsUI(); } catch (_) {}

                try {
                    localStorage.setItem("wop_user_email_v6", myEmail);
                    localStorage.setItem("wop_user_name_v6", myName);
                } catch (_) {}

                if (window.wopIdentify) {
                    window.wopIdentify(myEmail, myName);
                }
                try { if (typeof trackUserIp === "function") trackUserIp(); } catch (_) {}
                try { if (typeof checkAdventReward === "function") checkAdventReward(); } catch (_) {}
                try { if (typeof checkHeiligabendReward === "function") checkHeiligabendReward(); } catch (_) {}

                const loaded = await loadUserDataFromCloud();
                if (!loaded) return;
                try { if (typeof flushPendingPlayTime === "function") flushPendingPlayTime(); } catch (_) {}
                showLoggedInState();
                try {
                    if (myRole === "admin" || myRole === "master") {
                        setTimeout(() => { try { checkPendingAppealVotes(); } catch (_) {} }, 600);
                    }
                } catch (_) {}
                try { if (typeof checkPendingFeedbackNotifications === "function") checkPendingFeedbackNotifications(); } catch (_) {}
                listenForInvitations();
                listenForDirectMessages();
                refreshDmUnreadCount();
                loadFriendsData();
                listenForFriendRequests();
            } catch (e) {
                console.error("Login-Fehler:", e);
                alert((currentLang === "de" ? "Fehler beim Login: " : "Login error: ") + (e && e.message ? e.message : e));
            } finally {
                _loginInFlight = false;
                if (btnLog) {
                    btnLog.disabled = false;
                    if (prevLogText !== null) btnLog.innerText = prevLogText;
                }
                if (btnReg) btnReg.disabled = false;
            }
        }
        window.loginUser = loginUser;

        async function logoutUser() {
            stopOnlineHeartbeat();
            if (_cloudProfileRetryTimer) {
                clearTimeout(_cloudProfileRetryTimer);
                _cloudProfileRetryTimer = null;
            }
            _cloudProfileRetryCount = 0;
            await updateOnlineStatus(false);
            try { await fetch("/api/auth/logout", { method: "POST" }).catch(() => {}); } catch (_) {}
            try { if (typeof window.__wopSetSessionToken === "function") window.__wopSetSessionToken(""); } catch (_) {}
            if (inviteUnsubscribe) {
                inviteUnsubscribe();
                inviteUnsubscribe = null;
            }
            incomingInviteLobby = "";
            incomingInviteId = "";
            userDataHydrated = false;
            clearActivePage();
            try { closeAppPagesExcept(null); } catch (e) {}
            try { setBottomNavActive(null); } catch (e) {}
            localStorage.removeItem("wop_user_email_v6");
            localStorage.removeItem("wop_user_name_v6");
            try { localStorage.removeItem("wop_presence_status_v1"); } catch (_) {}
            myEmail = ""; myName = ""; myRole = "user";
            try { window.myEmail = ""; window.myName = ""; } catch (_) {}
            myPresenceStatus = "online";
            try { updatePresenceButtonsUI(); } catch (_) {}
            myFriends = [];
            userCreatedAt = "";
            lastMonthlyRecapSeen = "";
            lastYearlyRecapSeen = "";
            try { if (typeof _recapPopupChecked !== "undefined") _recapPopupChecked = false; } catch (_) {}
            try { checkAdminPermissions(); } catch (e) {}
            document.getElementById("account-modal")?.classList.add("hidden");
            document.getElementById("profile-modal")?.classList.add("hidden");
            document.getElementById("admin-modal")?.classList.add("hidden");
            document.getElementById("recap-modal")?.classList.add("hidden");
            document.getElementById("forgot-password-modal")?.classList.add("hidden");
            document.getElementById("email-verify-overlay")?.remove();
            document.getElementById("auth-modal")?.classList.remove("hidden");
            document.getElementById("setup")?.classList.add("hidden");
            try {
                document.documentElement.classList.remove("wop-authed");
                document.body.classList.remove("wop-authed");
            } catch (e) {}
        }

        function showLoggedInState() {
            if (myEmail) {
                try {
                    if (typeof window.wopIdentify === "function") {
                        window.wopIdentify(myEmail, myName, activeLobbyCode || "");
                    } else if (window.wopSocket) {
                        window.wopSocket.emit("auth:identify", {
                            email: myEmail,
                            name: myName,
                            currentLobby: activeLobbyCode || "",
                            token: (typeof window.__wopGetSessionToken === "function" ? window.__wopGetSessionToken() : ""),
                            isVisible: !isAppOutsideForeground()
                        });
                    }
                } catch (e) {}
            }
            try {
                if ((myRole === "admin" || myRole === "master") && typeof checkPendingAppealVotes === "function") {
                    setTimeout(() => { try { checkPendingAppealVotes(); } catch (_) {} }, 800);
                }
            } catch (_) {}
            if (typeof Notification !== "undefined" && Notification.permission === "granted" && localStorage.getItem("wop_notifications_v1") !== "0") {
                appNotificationsEnabled = true;
                if (typeof registerPushSubscription === "function") {
                    registerPushSubscription();
                }
            }
            document.getElementById("auth-modal").classList.add("hidden");
            document.getElementById("account-modal")?.classList.add("hidden");
            document.getElementById("profile-modal")?.classList.add("hidden");
            // Bei Lobby-Restore / laufendem Spiel bleibt Setup versteckt
            const hasSession = !!(activeLobbyCode || restoringLobby || gameStarted || (typeof getSavedLobbySession === "function" && getSavedLobbySession()));
            if (!hasSession) {
                document.getElementById("setup")?.classList.remove("hidden");
            } else {
                document.getElementById("setup")?.classList.add("hidden");
            }
            try {
                document.documentElement.classList.add("wop-authed");
                document.body.classList.add("wop-authed");
            } catch (e) {}
            setTimeout(() => { try { if (typeof checkRecapPopups === "function") checkRecapPopups(); } catch (_) {} }, 800);
        }


        function switchShopTab(tabId) {
            const tabs = ["emotes", "accessories", "jokers", "themes"];
            if (!tabs.includes(tabId)) tabId = "emotes";
            tabs.forEach(id => {
                const panel = document.getElementById("shop-panel-" + id);
                const tab = document.getElementById("shop-tab-" + id);
                if (panel) panel.classList.toggle("hidden", id !== tabId);
                if (tab) tab.classList.toggle("active", id === tabId);
            });
            saveActivePage({ page: "shop", tab: tabId });
            if (tabId === "themes") {
                try { updateThemeShopButtons(); } catch (_) {}
            }
        }

        function openAccountModal(initialTab = "emotes") {
            closeAppPagesExcept("account-modal");
            setBottomNavActive("ui-btn-shop");

            updateProfileModal();
            updateHUD();
            const tabToOpen = initialTab || "emotes";
            switchShopTab(tabToOpen);
            document.getElementById("account-modal").classList.remove("hidden");
            saveActivePage({ page: "shop", tab: tabToOpen });
        }
        function closeAccountModal() {
            try { setBottomNavActive(null); } catch (e) {}
            document.getElementById("account-modal")?.classList.add("hidden");
            clearActivePage();
        }
        window.closeAccountModal = closeAccountModal;

        // Globales Logging für Fehlerdiagnose (Console-Errors, Server-Errors, Runtime-Errors)
        window.__wopLastError = window.__wopLastError || null;
        window.__wopErrorLog = window.__wopErrorLog || [];
        window.__wopConsoleErrors = window.__wopConsoleErrors || [];
        window.__wopServerErrors = window.__wopServerErrors || [];

        if (!window.__wopConsoleErrorsBound) {
            window.__wopConsoleErrorsBound = true;
            const origConsoleError = console.error;
            console.error = function(...args) {
                try {
                    const formatted = args.map(a => {
                        if (a instanceof Error) return `${a.message}${a.stack ? '\n' + a.stack : ''}`;
                        if (typeof a === 'object') {
                            try { return JSON.stringify(a); } catch (_) { return String(a); }
                        }
                        return String(a);
                    }).join(' ');
                    const errObj = new Error();
                    const stack = (errObj.stack ? String(errObj.stack) : "").slice(0, 800);
                    const entry = {
                        message: formatted.slice(0, 1000),
                        stack,
                        at: nowGermanIsoLike(),
                        timestamp: Date.now()
                    };
                    window.__wopConsoleErrors.push(entry);
                    if (window.__wopConsoleErrors.length > 30) window.__wopConsoleErrors.shift();
                } catch (_) {}
                origConsoleError.apply(console, args);
            };
        }

        if (!window.__wopFetchInterceptBound) {
            window.__wopFetchInterceptBound = true;
            const origFetch = window.fetch;
            window.fetch = async function(...args) {
                const url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url ? args[0].url : "");
                const method = (args[1] && args[1].method) || (args[0] && args[0].method) || "GET";
                try {
                    const res = await origFetch.apply(this, args);
                    if (!res.ok && res.status >= 400) {
                        try {
                            const urlStr = String(url || "");
                            // Erwartete Antworten: keine „Serverfehler“ im Feedback
                            const expected =
                                (res.status === 404 && /\/api\/lobby\//i.test(urlStr)) ||
                                (res.status === 409 && /\/api\/auth\/register/i.test(urlStr)) ||
                                (res.status === 401 && /\/api\/auth\//i.test(urlStr));
                            if (expected) {
                                return res;
                            }
                            const clone = res.clone();
                            clone.text().then(txt => {
                                let errMsg = txt.slice(0, 300);
                                try {
                                    const parsed = JSON.parse(txt);
                                    if (parsed.error) errMsg = parsed.error;
                                } catch (_) {}
                                window.__wopServerErrors.push({
                                    url,
                                    method,
                                    status: res.status,
                                    statusText: res.statusText || "",
                                    error: errMsg,
                                    at: nowGermanIsoLike(),
                                    timestamp: Date.now()
                                });
                                if (window.__wopServerErrors.length > 30) window.__wopServerErrors.shift();
                            }).catch(() => {});
                        } catch (_) {}
                    }
                    return res;
                } catch (networkErr) {
                    window.__wopServerErrors.push({
                        url,
                        method,
                        status: 0,
                        statusText: "Network Error",
                        error: networkErr ? (networkErr.message || String(networkErr)) : "Network failure",
                        at: nowGermanIsoLike(),
                        timestamp: Date.now()
                    });
                    if (window.__wopServerErrors.length > 30) window.__wopServerErrors.shift();
                    throw networkErr;
                }
            };
        }

        if (!window.__wopErrorListenersBound) {
            window.__wopErrorListenersBound = true;
            window.addEventListener("error", (ev) => {
                const entry = {
                    kind: "error",
                    message: String(ev.message || (ev.error && ev.error.message) || "Unknown error"),
                    source: ev.filename || "",
                    line: ev.lineno || 0,
                    col: ev.colno || 0,
                    stack: ev.error && ev.error.stack ? String(ev.error.stack).slice(0, 800) : "",
                    at: nowGermanIsoLike(),
                    timestamp: Date.now()
                };
                window.__wopLastError = entry;
                window.__wopErrorLog.push(entry);
                if (window.__wopErrorLog.length > 20) window.__wopErrorLog.shift();
            });
            window.addEventListener("unhandledrejection", (ev) => {
                const reason = ev.reason;
                const entry = {
                    kind: "unhandledrejection",
                    message: String(reason && reason.message ? reason.message : reason || "Promise rejection"),
                    source: "",
                    line: 0,
                    col: 0,
                    stack: reason && reason.stack ? String(reason.stack).slice(0, 800) : "",
                    at: nowGermanIsoLike(),
                    timestamp: Date.now()
                };
                window.__wopLastError = entry;
                window.__wopErrorLog.push(entry);
                if (window.__wopErrorLog.length > 20) window.__wopErrorLog.shift();
            });
        }

        /** Analysiert Bug-Text, Laufzeitfehler, Konsolenfehler & Serverfehler → Error-Code + detaillierte Analyse */
        function analyzeBugReport(text, runtimeError, consoleErrors = [], serverErrors = []) {
            const t = String(text || "").toLowerCase();
            const rules = [
                { code: "ERR-AUTH", area: "Login / Authentifizierung", keys: ["login", "einlogg", "anmeld", "passwort", "password", "registr", "auth", "konto", "account", "session", "verify"] },
                { code: "ERR-LOBBY", area: "Lobby / Multiplayer", keys: ["lobby", "beitret", "host", "code", "spieler", "join", "room", "raum", "kick", "zuschauer", "spectat"] },
                { code: "ERR-SOCKET", area: "Verbindung / WebSocket", keys: ["socket", "verbind", "disconnect", "timeout", "offline", "netzwerk", "network", "reconnect", "latency", "connect_error"] },
                { code: "ERR-CHAT", area: "Chat / Nachrichten", keys: ["chat", "nachricht", "message", "dm", "inbox", "schreiben"] },
                { code: "ERR-COINS", area: "Coins / Belohnungen", keys: ["coin", "münze", "belohnung", "reward", "xp", "level"] },
                { code: "ERR-RANKING", area: "Rangliste", keys: ["rangliste", "ranking", "leaderboard", "monat", "monthly"] },
                { code: "ERR-SHOP", area: "Shop / Käufe", keys: ["shop", "kaufen", "emoji", "accessoire", "joker", "theme", "freischalt"] },
                { code: "ERR-WHEEL", area: "Glücksrad", keys: ["rad", "wheel", "glücksrad", "spin", "dreh", "ergebnis", "sektor", "nächste runde", "next round"] },
                { code: "ERR-ONLINE", area: "Online-Status", keys: ["online", "offline", "status", "anwesend", "presence"] },
                { code: "ERR-SOCIAL", area: "Freunde / Social", keys: ["freund", "friend", "anfrage", "invite", "einlad"] },
                { code: "ERR-UI", area: "Anzeige / UI", keys: ["anzeig", "layout", "button", "knopf", "design", "weiß", "schwarz", "scroll", "darstell"] },
                { code: "ERR-CRASH", area: "Absturz / Freeze", keys: ["crash", "absturz", "hängt", "freeze", "lädt nicht", "loading", "stuck", "kaputt", "fehler"] }
            ];

            const scores = {};
            rules.forEach(r => { scores[r.code] = 0; });

            // 1. Text-Schlüsselwörter bewerten
            rules.forEach(r => {
                r.keys.forEach(k => {
                    if (t.includes(k)) scores[r.code] += 1;
                });
            });

            // 2. Konsolenfehler auswerten
            const cList = Array.isArray(consoleErrors) ? consoleErrors : [];
            let matchedConsoleError = null;
            cList.forEach(ce => {
                const blob = `${ce.message || ""} ${ce.stack || ""}`.toLowerCase();
                rules.forEach(r => {
                    const hits = r.keys.filter(k => blob.includes(k)).length;
                    if (hits > 0) {
                        scores[r.code] += (hits * 3);
                        if (!matchedConsoleError) matchedConsoleError = ce;
                    }
                });
            });

            // 3. Serverfehler / HTTP-Fehler auswerten
            const sList = Array.isArray(serverErrors) ? serverErrors : [];
            let matchedServerError = null;
            sList.forEach(se => {
                const blob = `${se.url || ""} ${se.error || ""} ${se.statusText || ""}`.toLowerCase();
                rules.forEach(r => {
                    const hits = r.keys.filter(k => blob.includes(k)).length;
                    if (hits > 0) {
                        scores[r.code] += (hits * 3);
                        if (!matchedServerError) matchedServerError = se;
                    }
                });
                if (/auth|login|register|user|verify/.test(blob)) scores["ERR-AUTH"] += 3;
                if (/lobby|room/.test(blob)) scores["ERR-LOBBY"] += 3;
                if (/socket|disconnect/.test(blob)) scores["ERR-SOCKET"] += 3;
            });

            // 4. Runtime-Fehler (window.onerror / unhandledrejection)
            const rtMsg = runtimeError ? String(runtimeError.message || "").toLowerCase() : "";
            const rtSrc = runtimeError ? String(runtimeError.source || "").toLowerCase() : "";
            if (rtMsg || rtSrc) {
                const blob = rtMsg + " " + rtSrc;
                rules.forEach(r => {
                    const hits = r.keys.filter(k => blob.includes(k)).length;
                    if (hits > 0) scores[r.code] += (hits * 3);
                });
                if (/firebase|permission|auth|login/.test(blob)) scores["ERR-AUTH"] += 3;
                if (/socket|websocket|network|fetch/.test(blob)) scores["ERR-SOCKET"] += 3;
                if (/wheel|spin|rotate/.test(blob)) scores["ERR-WHEEL"] += 3;
            }

            let best = null;
            let bestScore = 0;
            rules.forEach(r => {
                if (scores[r.code] > bestScore) {
                    bestScore = scores[r.code];
                    best = r;
                }
            });

            if (!best) {
                best = { code: "ERR-GENERAL", area: currentLang === "de" ? "Allgemein / unklar" : "General / unclear" };
            }

            let hash = 0;
            const src = String(text || "") + (runtimeError ? runtimeError.message : "") + (matchedConsoleError ? matchedConsoleError.message : "") + (matchedServerError ? matchedServerError.error : "");
            for (let i = 0; i < src.length; i++) hash = ((hash << 5) - hash) + src.charCodeAt(i) | 0;
            const short = Math.abs(hash).toString(16).toUpperCase().slice(0, 4).padStart(4, "0");
            const errorCode = `WOP-${best.code}-${short}`;

            const de = currentLang === "de";
            let analysisParts = [];
            analysisParts.push(de
                ? `Vermuteter Bereich: ${best.area}. Fehlercode: ${errorCode}.`
                : `Suspected area: ${best.area}. Error code: ${errorCode}.`);

            if (matchedConsoleError && matchedConsoleError.message) {
                const snippet = matchedConsoleError.message.slice(0, 140).replace(/\n/g, " ");
                analysisParts.push(de
                    ? `Erkannter Konsolenfehler: „${snippet}“`
                    : `Detected console error: "${snippet}"`);
            }

            if (matchedServerError && matchedServerError.error) {
                const sUrl = matchedServerError.url ? ` (${matchedServerError.url})` : "";
                const sCode = matchedServerError.status ? `HTTP ${matchedServerError.status}` : "Netzwerk";
                const snippet = String(matchedServerError.error).slice(0, 140).replace(/\n/g, " ");
                analysisParts.push(de
                    ? `Erkannter Serverfehler: ${sCode}${sUrl} – „${snippet}“`
                    : `Detected server error: ${sCode}${sUrl} – "${snippet}"`);
            }

            if (runtimeError && runtimeError.message && (!matchedConsoleError || matchedConsoleError.message !== runtimeError.message)) {
                analysisParts.push(de
                    ? `Erkannter Laufzeitfehler: „${runtimeError.message}“${runtimeError.source ? ` in ${runtimeError.source}${runtimeError.line ? ":" + runtimeError.line : ""}` : ""}`
                    : `Detected runtime error: "${runtimeError.message}"${runtimeError.source ? ` in ${runtimeError.source}${runtimeError.line ? ":" + runtimeError.line : ""}` : ""}`);
            }

            if (bestScore === 0) {
                analysisParts.push(de
                    ? "Keine klaren Schlüsselwörter oder Fehlermeldungen erfasst – bitte mehr Details angeben."
                    : "No clear keywords or error messages captured – please provide more details.");
            } else if (!matchedConsoleError && !matchedServerError && !runtimeError) {
                analysisParts.push(de
                    ? `Erkannt anhand der Beschreibung (Treffer: ${bestScore}).`
                    : `Detected from description (matches: ${bestScore}).`);
            }

            return {
                errorCode,
                area: best.area,
                areaCode: best.code,
                analysis: analysisParts.join(" "),
                confidence: bestScore,
                matchedConsoleError,
                matchedServerError
            };
        }

        
        let selectedGameRating = 0;
        let cachedRatingSummary = { average: 0, count: 0 };

        function formatRatingAvgLine(summary) {
            const t = translations[currentLang] || translations.de;
            const avg = summary && summary.count ? Number(summary.average) : 0;
            const n = summary && summary.count ? Number(summary.count) : 0;
            if (!n) return t.rateGameAvgEmpty || "Noch keine Bewertungen";
            return (t.rateGameAvgLine || "Community: {avg} ★ ({n})")
                .replace("{avg}", avg.toFixed(2))
                .replace("{n}", String(n));
        }

        async function loadRatingSummary() {
            try {
                const res = await fetch("/api/ratings/summary");
                if (res.ok) {
                    const data = await res.json();
                    cachedRatingSummary = {
                        average: Number(data.average) || 0,
                        count: Number(data.count) || 0
                    };
                }
            } catch (_) {}
            updateRatingAvgUI();
            return cachedRatingSummary;
        }

        function updateRatingAvgUI() {
            const line = formatRatingAvgLine(cachedRatingSummary);
            const modalAvg = document.getElementById("ui-rate-avg");
            if (modalAvg) modalAvg.textContent = line;
            const btnAvg = document.getElementById("ui-btn-rate-avg");
            if (btnAvg) {
                if (cachedRatingSummary.count > 0) {
                    btnAvg.textContent = "(" + Number(cachedRatingSummary.average).toFixed(1) + "★)";
                    btnAvg.title = line;
                } else {
                    btnAvg.textContent = "";
                    btnAvg.title = "";
                }
            }
        }

        async function hasAccountRated() {
            if (!myEmail) return false;
            try {
                const res = await fetch("/api/ratings/me?email=" + encodeURIComponent(myEmail));
                if (res.ok) {
                    const data = await res.json();
                    return !!data.rated;
                }
            } catch (_) {}
            return false;
        }

        function setGameRatingStars(n) {
            selectedGameRating = Math.max(0, Math.min(5, Number(n) || 0));
            for (let i = 1; i <= 5; i++) {
                const el = document.getElementById("rate-star-" + i);
                if (el) {
                    el.classList.toggle("active", i <= selectedGameRating);
                    el.setAttribute("aria-pressed", i <= selectedGameRating ? "true" : "false");
                }
            }
            const val = document.getElementById("rate-stars-value");
            if (val) val.textContent = selectedGameRating ? (selectedGameRating + " / 5") : "—";
        }
        window.setGameRatingStars = setGameRatingStars;

        async function openRateGameModal() {
            if (!myEmail) {
                alert(msg("msgLoginFirst", "Bitte zuerst einloggen.", "Please log in first."));
                return;
            }
            const t = translations[currentLang] || translations.de;
            await loadRatingSummary();
            if (await hasAccountRated()) {
                alert(t.rateGameAlready || "Du hast das Spiel bereits bewertet.");
                return;
            }
            selectedGameRating = 0;
            setGameRatingStars(0);
            const note = document.getElementById("rate-game-note");
            if (note) note.value = "";
            const modal = document.getElementById("rate-game-modal");
            if (modal) modal.classList.remove("hidden");
        }
        window.openRateGameModal = openRateGameModal;

        function closeRateGameModal() {
            document.getElementById("rate-game-modal")?.classList.add("hidden");
        }
        window.closeRateGameModal = closeRateGameModal;

        async function submitGameRating() {
            const t = translations[currentLang] || translations.de;
            if (!myEmail) {
                alert(msg("msgLoginFirst", "Bitte zuerst einloggen.", "Please log in first."));
                return;
            }
            if (selectedGameRating < 1 || selectedGameRating > 5) {
                alert(t.rateGameNeedStars || "Bitte wähle 1 bis 5 Sterne.");
                return;
            }
            if (await hasAccountRated()) {
                alert(t.rateGameAlready || "Bereits bewertet.");
                closeRateGameModal();
                return;
            }
            const note = (document.getElementById("rate-game-note")?.value || "").trim();
            const text = "Sterne: " + selectedGameRating + "/5" + (note ? " — " + note : "");
            try {
                const res = await fetch("/api/feedback", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: myEmail,
                        name: (typeof myName !== "undefined" && myName) ? myName : "",
                        type: "rating",
                        text: text,
                        analysis: "rating=" + selectedGameRating,
                        meta: { rating: selectedGameRating, note: note }
                    })
                });
                if (res.status === 409) {
                    alert(t.rateGameAlready || "Bereits bewertet.");
                    closeRateGameModal();
                    return;
                }
                if (!res.ok) throw new Error("rating failed");
                closeRateGameModal();
                alert(t.rateGameThanks || "Danke für deine Bewertung!");
                await loadRatingSummary();
            } catch (e) {
                console.warn(e);
                alert(msg("msgErrorGeneric", "Fehler beim Senden.", "Could not send."));
            }
        }
        window.submitGameRating = submitGameRating;

        const _seenFeedbackNotifKeys = new Set();

        function getFeedbackStatusLabel(status) {
            const s = String(status || "open").toLowerCase();
            if (s === "in_progress") return msg("fbStatusInProgress", "🛠️ In Bearbeitung", "🛠️ In Progress");
            if (s === "resolved") return msg("fbStatusResolved", "✅ Erledigt", "✅ Resolved");
            return msg("fbStatusOpen", "Offen", "Open");
        }

        function updateFeedbackNotifBadge(count) {
            const el = document.getElementById("hud-fb-badge");
            if (!el) return;
            const n = Math.max(0, Number(count) || 0);
            el.innerText = String(n);
            el.style.display = n > 0 ? "inline-flex" : "none";
        }

        async function ackFeedbackNotifications(ids) {
            if (!myEmail) return;
            try {
                await fetch("/api/feedback/notifications/ack", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: myEmail, ids: Array.isArray(ids) ? ids : undefined })
                });
                updateFeedbackNotifBadge(0);
            } catch (_) {}
        }

        function notifyFeedbackInProgress(item) {
            if (!item || !item.id) return;
            const key = String(item.id) + "|" + String(item.statusUpdatedAt || "");
            if (_seenFeedbackNotifKeys.has(key)) return;
            _seenFeedbackNotifKeys.add(key);

            const t = (translations[currentLang] || translations.de || {});
            const title = t.fbNotifTitle || "🛠️ Feedback in Bearbeitung";
            const snippet = String(item.text || "").trim().slice(0, 75);
            const prefix = t.fbNotifBody || "Wir kümmern uns jetzt um dein Feedback:";
            const body = snippet ? `${prefix} „${snippet}“` : prefix;
            const actionLabel = currentLang === "nl" ? "Bekijken" : currentLang === "en" ? "View" : "Ansehen";

            showAppToast(title, body, () => openFeedbackModal(), actionLabel, "🛠️");
            if (isAppOutsideForeground() && typeof showAppNotification === "function") {
                try {
                    showAppNotification(title, body, {
                        tag: "wop-fb-" + item.id,
                        type: "feedback_status",
                        feedbackId: item.id
                    });
                } catch (_) {}
            }
        }

        async function checkPendingFeedbackNotifications() {
            if (!myEmail) return;
            try {
                const res = await fetch("/api/feedback/notifications?email=" + encodeURIComponent(String(myEmail).trim().toLowerCase()));
                if (!res.ok) return;
                const data = await res.json().catch(() => ({}));
                const items = Array.isArray(data.items) ? data.items : [];
                updateFeedbackNotifBadge(items.length);
                items.forEach(item => notifyFeedbackInProgress(item));
            } catch (_) {}
        }
        window.checkPendingFeedbackNotifications = checkPendingFeedbackNotifications;

        async function loadMyFeedbackList() {
            const section = document.getElementById("my-feedback-section");
            const listEl = document.getElementById("my-feedback-list");
            const headEl = document.getElementById("ui-my-fb-head");
            if (!section || !listEl) return;
            if (!myEmail) {
                section.classList.add("hidden");
                return;
            }
            const t = (translations[currentLang] || translations.de || {});
            if (headEl && t.myFbHead) headEl.innerText = t.myFbHead;
            try {
                const res = await fetch("/api/feedback/my?email=" + encodeURIComponent(String(myEmail).trim().toLowerCase()));
                if (!res.ok) {
                    section.classList.add("hidden");
                    return;
                }
                const items = await res.json().catch(() => []);
                if (!Array.isArray(items) || !items.length) {
                    section.classList.remove("hidden");
                    listEl.innerHTML = `<div style="font-size:11px;color:#94a3b8;text-align:center;padding:6px 0;">${t.myFbEmpty || "Du hast noch kein Feedback eingereicht."}</div>`;
                    return;
                }
                section.classList.remove("hidden");
                listEl.innerHTML = items.map(fb => {
                    const status = ["open", "in_progress", "resolved"].includes(String(fb.status || "").toLowerCase())
                        ? String(fb.status).toLowerCase()
                        : "open";
                    const badgeLabel = getFeedbackStatusLabel(status);
                    const safeText = String(fb.text || "").replace(/</g, "&lt;");
                    const typeLbl = String(fb.type || "").toLowerCase() === "bug"
                        ? (t.fbOptBug || "🐛 Bug")
                        : (t.fbOptImp || "💡 Idee");
                    const dateStr = fb.statusUpdatedAt || fb.createdAt
                        ? new Date(fb.statusUpdatedAt || fb.createdAt).toLocaleString(currentLang === "en" ? "en-GB" : currentLang === "nl" ? "nl-NL" : "de-DE")
                        : "";
                    return `<div class="my-feedback-item ${status === "in_progress" ? "is-in-progress" : ""}">
                        <div class="my-feedback-top">
                            <span style="font-size:11px;color:#cbd5e1;font-weight:600;">${typeLbl}${fb.errorCode ? " · " + String(fb.errorCode).replace(/</g, "&lt;") : ""}</span>
                            <span class="fb-status-badge fb-status-${status}">${badgeLabel}</span>
                        </div>
                        <div class="my-feedback-text">${safeText}</div>
                        ${dateStr ? `<div class="my-feedback-meta">${dateStr}</div>` : ""}
                    </div>`;
                }).join("");
            } catch (_) {
                section.classList.add("hidden");
            }
        }

        window.addEventListener("wop:feedback_status", (ev) => {
            const detail = ev && ev.detail ? ev.detail : null;
            if (!detail) return;
            const modalOpen = !document.getElementById("feedback-modal")?.classList.contains("hidden");
            if (detail.notify || detail.status === "in_progress") {
                notifyFeedbackInProgress(detail);
                if (modalOpen) {
                    ackFeedbackNotifications([detail.id]);
                } else {
                    const cur = Number(document.getElementById("hud-fb-badge")?.innerText) || 0;
                    updateFeedbackNotifBadge(cur + 1);
                }
            }
            if (modalOpen) {
                loadMyFeedbackList();
            }
        });

        window.addEventListener("wop:feedback_pending", (ev) => {
            const items = (ev && ev.detail && Array.isArray(ev.detail.items)) ? ev.detail.items : [];
            if (!items.length) return;
            updateFeedbackNotifBadge(items.length);
            items.forEach(item => notifyFeedbackInProgress(item));
            const modalOpen = !document.getElementById("feedback-modal")?.classList.contains("hidden");
            if (modalOpen) {
                loadMyFeedbackList();
                ackFeedbackNotifications();
            }
        });

        function openFeedbackModal() {
            const inp = document.getElementById("feedback-text-input");
            if (inp) inp.value = "";
            document.getElementById("feedback-modal").classList.remove("hidden");
            saveActivePage({ page: "feedback" });
            loadMyFeedbackList();
            ackFeedbackNotifications();
        }
        window.openFeedbackModal = openFeedbackModal;

        function closeFeedbackModal() {
            document.getElementById("feedback-modal")?.classList.add("hidden");
            clearActivePage();
        }
        window.closeFeedbackModal = closeFeedbackModal;

        async function submitFeedback() {
            let type = document.getElementById("feedback-type").value;
            let text = document.getElementById("feedback-text-input").value.trim();
            if (!text) { alert(translations[currentLang].alertFeedbackEmpty); return; }
            if (!myEmail) {
                alert(msg("msgLoginFirst", "Bitte zuerst einloggen.", "Please log in first."));
                return;
            }

            let errorCode = "";
            let analysis = "";
            let meta = {};
            if (String(type).toLowerCase() === "bug") {
                const runtimeError = window.__wopLastError || null;
                const runtimeErrors = window.__wopErrorLog || [];
                const consoleErrors = window.__wopConsoleErrors || [];
                const serverErrors = window.__wopServerErrors || [];
                const analyzed = analyzeBugReport(text, runtimeError, consoleErrors, serverErrors);
                errorCode = analyzed.errorCode;
                analysis = analyzed.analysis;
                meta = {
                    area: analyzed.area,
                    areaCode: analyzed.areaCode,
                    confidence: analyzed.confidence,
                    runtimeError: runtimeError || null,
                    runtimeErrors: runtimeErrors.slice(-10),
                    consoleErrors: consoleErrors.slice(-15),
                    serverErrors: serverErrors.slice(-15),
                    userAgent: navigator.userAgent || "",
                    url: location.href || "",
                    lang: currentLang,
                    lobby: (typeof activeLobbyCode !== "undefined" ? (activeLobbyCode || "") : ""),
                    at: nowGermanIsoLike()
                };
            }

            try {
                const res = await fetch("/api/feedback", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: myEmail,
                        name: myName || "",
                        author: myName || "",
                        type: type,
                        text: text,
                        errorCode: errorCode,
                        analysis: analysis,
                        meta: meta
                    })
                });
                if (!res.ok) {
                    const errData = await res.json().catch(() => ({}));
                    throw new Error(errData.error || "feedback failed");
                }
                document.getElementById("feedback-modal").classList.add("hidden");
                clearActivePage();
                if (errorCode) {
                    alert(
                        (translations[currentLang].alertFeedbackSuccess || "Feedback gesendet.") +
                        "\n\n" + (currentLang === "de" ? "Fehlercode: " : "Error code: ") + errorCode
                    );
                } else {
                    alert(translations[currentLang].alertFeedbackSuccess || "Feedback gesendet. Danke!");
                }
            } catch (e) {
                console.error("Fehler beim Senden des Feedbacks:", e);
                alert(currentLang === "de" ? "Senden fehlgeschlagen." : "Could not send feedback.");
            }
        }

        function toggleFeedbackDetail(id) {
            const el = document.getElementById("fb-detail-" + id);
            if (!el) return;
            el.classList.toggle("hidden");
            const btn = document.getElementById("fb-toggle-" + id);
            if (btn) {
                const open = !el.classList.contains("hidden");
                btn.innerText = open
                    ? (currentLang === "de" ? "▲ Zuklappen" : "▲ Collapse")
                    : (currentLang === "de" ? "▼ Details / Analyse" : "▼ Details / Analysis");
            }
        }
        window.toggleFeedbackDetail = toggleFeedbackDetail;

// ==============================================================================
// 10. ADMIN-BEREICH (USER-VERWALTUNG & FEEDBACK)
// ==============================================================================
        let adminFeedbackFilter = "bug"; // bug | improvement | open | in_progress | resolved
        let adminFeedbackCache = null;

        function setAdminFeedbackFilter(filter) {
            const allowed = ["bug", "improvement", "open", "in_progress", "resolved"];
            adminFeedbackFilter = allowed.includes(filter) ? filter : "bug";
            allowed.forEach(f => {
                const el = document.getElementById("admin-fb-filter-" + f);
                if (el) el.classList.toggle("active", adminFeedbackFilter === f);
            });
            renderAdminFeedbackList(true);
        }

        function updateAdminFeedbackFilterLabels() {
            const map = {
                bug: msg("msgFbFilterBug", "Bugs", "Bugs"),
                improvement: msg("msgFbFilterIdea", "Vorschläge", "Suggestions"),
                open: msg("msgFbFilterOpen", "Offen", "Open"),
                in_progress: msg("msgFbFilterInProgress", "🛠️ In Bearbeitung", "🛠️ In Progress"),
                resolved: msg("msgFbFilterResolved", "✅ Erledigt", "✅ Resolved")
            };
            Object.keys(map).forEach(f => {
                const el = document.getElementById("admin-fb-filter-" + f);
                if (el) el.innerText = map[f];
            });
        }


        let chatFilterEnabled = true;
        try {
            const saved = localStorage.getItem("wop_chat_filter_v1");
            if (saved === "0") chatFilterEnabled = false;
            if (saved === "1") chatFilterEnabled = true;
        } catch (e) {}

        function isAdminOrMaster() {
            return myRole === "master" || myRole === "admin";
        }

        function updateAdminChatFilterUI() {
            try {
                const toggle = document.getElementById("admin-chat-filter-toggle");
                if (toggle) toggle.checked = !!chatFilterEnabled;
                const st = document.getElementById("ui-admin-filter-status");
                if (st) {
                    st.innerText = chatFilterEnabled
                        ? (currentLang === "de" ? "Status: aktiv – Beleidigungen werden blockiert." : "Status: on – insults are blocked.")
                        : (currentLang === "de" ? "Status: aus – Filter deaktiviert." : "Status: off – filter disabled.");
                    st.style.color = chatFilterEnabled ? "#86efac" : "#fca5a5";
                }
                const tools = document.getElementById("admin-tools-box");
                if (tools) tools.style.display = isAdminOrMaster() ? "" : "none";
                const lbl = document.getElementById("ui-admin-filter-toggle-label");
                if (lbl) lbl.innerText = currentLang === "de" ? "Beleidigungsfilter aktiv" : "Insult filter enabled";
            } catch (e) {
                console.warn("updateAdminChatFilterUI", e);
            }
        }

        function adminSetChatFilterEnabled(enabled) {
            if (!isAdminOrMaster()) {
                alert(typeof msg === "function" ? msg("msgNoPermission", "Keine Berechtigung.", "No permission.") : "Keine Berechtigung.");
                return;
            }
            chatFilterEnabled = !!enabled;
            try { localStorage.setItem("wop_chat_filter_v1", chatFilterEnabled ? "1" : "0"); } catch (e) {}
            try {
                if (activeLobbyCode && isHost) scheduleSaveGameState();
                else if (activeLobbyCode) sendData({ type: "CHAT_FILTER_SET", enabled: chatFilterEnabled, by: myName });
            } catch (e) {}
            updateAdminChatFilterUI();
        }

        function endRoundToLobby(reasonText) {
            try { recordSessionPlayTime(); } catch (e) {}
            try { stopRoundTimer(false); } catch (e) {}
            sessionPlaySeconds = 0;
            roundTimerStart = 0;
            gameStarted = false;
            gamePhase = "lobby";
            pendingChoice = "";
            currentTaskText = "";
            currentTaskCreator = "";
            try {
                currentSharedResult = null;
                currentSharedResultKey = "";
                lastWheelResult = null;
            } catch (e) {}
            taskCompleted = false;
            nextTurnVotedPlayers = [];
            nextRoundVotedPlayers = [];
            if (Array.isArray(players)) {
                players.forEach(p => {
                    if (p) p.eliminated = false;
                });
            }
            try {
                document.getElementById("woP-phase")?.classList.add("hidden");
                document.getElementById("wheel-phase")?.classList.add("hidden");
                document.getElementById("wheel-result-box")?.classList.add("hidden");
                document.getElementById("result-feedback-area")?.classList.add("hidden");
                document.getElementById("emergency-box")?.classList.add("hidden");
                document.getElementById("lobby-wait-box")?.classList.remove("hidden");
                document.getElementById("chat-box-container")?.classList.remove("hidden");
                document.getElementById("leave-lobby-btn")?.classList.remove("hidden");
                document.getElementById("player-status-panel")?.classList.remove("hidden");
                const startBtn = document.getElementById("start-btn");
                if (startBtn && isHost) startBtn.classList.remove("hidden");
            } catch (e) {}
            try {
                updatePlayerList(true);
                saveLobbyPlayers();
            } catch (e) {}
            if (reasonText) {
                try { appendChat("System", reasonText); } catch (e) {}
            }
            if (isHost) {
                try { scheduleSaveGameState(); } catch (e) {}
            }
            try { saveLobbySession(); } catch (e) {}
        }

        function adminForceEndRound() {
            /* Entfernt: Laufende Runde beenden (Admin) */
            return;
        }

        
        let adminActiveTab = "users";
        function switchAdminTab(tab) {
            adminActiveTab = tab || "users";
            document.querySelectorAll(".admin-tab").forEach(btn => {
                btn.classList.toggle("active", btn.getAttribute("data-admin-tab") === adminActiveTab);
            });
            document.querySelectorAll(".admin-panel").forEach(panel => {
                const id = panel.getAttribute("data-admin-panel");
                panel.classList.toggle("hidden", id !== adminActiveTab);
            });
            if (adminActiveTab === "ratings") {
                try { renderAdminRatingsList(); } catch (e) { console.warn(e); }
            }
            if (adminActiveTab === "feedback") {
                try { renderAdminFeedbackList(false); } catch (e) { console.warn(e); }
            }
            if (adminActiveTab === "reports") {
                try { renderAdminReportsList(); } catch (e) { console.warn(e); }
            }
            if (adminActiveTab === "appeals") {
                try { renderAdminAppealsList(); } catch (e) { console.warn(e); }
            }
            if (adminActiveTab === "applications") {
                try { renderAdminApplicationsList(); } catch (e) { console.warn(e); }
            }
        }
        window.switchAdminTab = switchAdminTab;


        const REPORT_QUESTIONNAIRES = {
            harassment: [
                {
                    id: "where",
                    type: "select",
                    required: true,
                    label: {
                        de: "Wo ist es passiert?",
                        en: "Where did it happen?",
                        nl: "Waar is het gebeurd?"
                    },
                    options: [
                        { value: "lobby_chat", de: "Lobby-Chat", en: "Lobby chat", nl: "Lobbychat" },
                        { value: "dm", de: "Privatnachricht (DM)", en: "Direct message (DM)", nl: "Privébericht (DM)" },
                        { value: "tasks", de: "Aufgaben / Antworten", en: "Tasks / answers", nl: "Opdrachten / antwoorden" },
                        { value: "profile", de: "Benutzername oder Profil", en: "Username or profile", nl: "Gebruikersnaam of profiel" }
                    ]
                },
                {
                    id: "kind",
                    type: "select",
                    required: true,
                    label: {
                        de: "Art der Belästigung:",
                        en: "Type of harassment:",
                        nl: "Soort intimidatie:"
                    },
                    options: [
                        { value: "insults", de: "Beleidigungen oder Schimpfwörter", en: "Insults or profanity", nl: "Beledigingen of scheldwoorden" },
                        { value: "threats", de: "Drohungen oder Einschüchterung", en: "Threats or intimidation", nl: "Bedreigingen of intimidatie" },
                        { value: "persistent", de: "Wiederholtes Belästigen trotz Ablehnung", en: "Repeatedly bothering after being asked to stop", nl: "Blijven lastigvallen na afwijzing" },
                        { value: "hate", de: "Hassrede oder Diskriminierung", en: "Hate speech or discrimination", nl: "Haatzaaien of discriminatie" }
                    ]
                },
                {
                    id: "frequency",
                    type: "select",
                    required: true,
                    label: {
                        de: "Wie häufig ist es vorgekommen?",
                        en: "How often did it happen?",
                        nl: "Hoe vaak is het voorgekomen?"
                    },
                    options: [
                        { value: "once", de: "Einmalig", en: "Once", nl: "Eenmalig" },
                        { value: "multiple_round", de: "Mehrmals in einer Runde", en: "Multiple times in one round", nl: "Meerdere keren in één ronde" },
                        { value: "ongoing", de: "Über längere Zeit / mehrere Lobbys", en: "Over a longer time / multiple lobbies", nl: "Langere tijd / meerdere lobby's" }
                    ]
                }
            ],
            cheating: [
                {
                    id: "what",
                    type: "select",
                    required: true,
                    label: {
                        de: "Was wurde manipuliert?",
                        en: "What was manipulated?",
                        nl: "Wat is er gemanipuleerd?"
                    },
                    options: [
                        { value: "points", de: "XP, Coins oder Streak", en: "XP, coins, or streak", nl: "XP, munten of reeks" },
                        { value: "game_flow", de: "Runden-, Aufgaben- oder Abstimmungslogik", en: "Round, task, or voting logic", nl: "Ronde-, opdracht- of stemlogica" },
                        { value: "multi_account", de: "Mehrere Accounts (Multi-Accounting)", en: "Multiple accounts (multi-accounting)", nl: "Meerdere accounts (multi-accounting)" },
                        { value: "bug_exploit", de: "Technischer Bug oder Exploit", en: "Technical bug or exploit", nl: "Technische bug of exploit" }
                    ]
                },
                {
                    id: "where",
                    type: "select",
                    required: true,
                    label: {
                        de: "Wo ist es aufgefallen?",
                        en: "Where did you notice it?",
                        nl: "Waar viel het op?"
                    },
                    options: [
                        { value: "active_round", de: "Während einer laufenden Spielrunde", en: "During an active round", nl: "Tijdens een actieve speelronde" },
                        { value: "lobby", de: "In der Lobby", en: "In the lobby", nl: "In de lobby" },
                        { value: "leaderboard", de: "In der Rangliste / im Profil", en: "On the leaderboard / profile", nl: "Op het scorebord / profiel" }
                    ]
                },
                {
                    id: "summary",
                    type: "text",
                    required: true,
                    label: {
                        de: "Wie genau wurde betrogen / manipuliert?",
                        en: "How exactly did the cheating happen?",
                        nl: "Hoe is er precies valsgespeeld / gemanipuleerd?"
                    },
                    placeholder: {
                        de: "Kurze Beschreibung (z. B. welcher Ablauf auffällig war)",
                        en: "Short description (e.g. what behavior looked suspicious)",
                        nl: "Korte beschrijving (bijv. wat opviel)"
                    }
                }
            ],
            spam: [
                {
                    id: "kind",
                    type: "select",
                    required: true,
                    label: {
                        de: "Welche Art von Spam?",
                        en: "What kind of spam?",
                        nl: "Wat voor soort spam?"
                    },
                    options: [
                        { value: "flood", de: "Nachrichten-Flut / Flooding", en: "Message flooding", nl: "Berichten-flooding" },
                        { value: "ads", de: "Unerwünschte Links oder Werbung", en: "Unwanted links or advertising", nl: "Ongewenste links of reclame" },
                        { value: "invites", de: "Dauernde Einladungen oder Anfragen", en: "Repeated invites or friend requests", nl: "Voortdurende uitnodigingen of verzoeken" },
                        { value: "bot", de: "Bot- oder automatisiertes Verhalten", en: "Bot or automated behavior", nl: "Bot- of geautomatiseerd gedrag" }
                    ]
                },
                {
                    id: "where",
                    type: "select",
                    required: true,
                    label: {
                        de: "Wo trat der Spam auf?",
                        en: "Where did the spam occur?",
                        nl: "Waar trad de spam op?"
                    },
                    options: [
                        { value: "lobby_chat", de: "Lobby-Chat", en: "Lobby chat", nl: "Lobbychat" },
                        { value: "dm", de: "Privatnachrichten (DM)", en: "Direct messages (DM)", nl: "Privéberichten (DM)" },
                        { value: "invites_friends", de: "Einladungs- / Freundesliste", en: "Invites / friends list", nl: "Uitnodigingen- / vriendenlijst" },
                        { value: "tasks_profile", de: "Profil oder Aufgaben", en: "Profile or tasks", nl: "Profiel of opdrachten" }
                    ]
                },
                {
                    id: "ongoing",
                    type: "select",
                    required: true,
                    label: {
                        de: "Hält der Spam aktuell noch an?",
                        en: "Is the spam still ongoing?",
                        nl: "Gaat de spam op dit moment nog door?"
                    },
                    options: [
                        { value: "yes", de: "Ja, gerade aktiv", en: "Yes, currently active", nl: "Ja, nu nog actief" },
                        { value: "no", de: "Nein, war vorhin", en: "No, happened earlier", nl: "Nee, was eerder" }
                    ]
                }
            ],
            inappropriate: [
                {
                    id: "kind",
                    type: "select",
                    required: true,
                    label: {
                        de: "Was war unangemessen?",
                        en: "What was inappropriate?",
                        nl: "Wat was ongepast?"
                    },
                    options: [
                        { value: "content", de: "Anstößige Aufgaben oder Antworten", en: "Offensive tasks or answers", nl: "Aanstootgevende opdrachten of antwoorden" },
                        { value: "profile", de: "Unangemessener Spielername oder Avatar", en: "Inappropriate username or avatar", nl: "Ongepaste gebruikersnaam of avatar" },
                        { value: "disrupt", de: "Stören oder Sabotieren der Spielrunde", en: "Disrupting or sabotaging the game", nl: "Verstoren of saboteren van het spel" },
                        { value: "explicit", de: "Jugendgefährdende oder explizite Inhalte", en: "Explicit or unsafe content", nl: "Expliciete of schadelijke inhoud" }
                    ]
                },
                {
                    id: "where",
                    type: "select",
                    required: true,
                    label: {
                        de: "Betroffener Bereich:",
                        en: "Affected area:",
                        nl: "Betrokken onderdeel:"
                    },
                    options: [
                        { value: "tasks", de: "Eigene Aufgaben / Antworten", en: "Custom tasks / answers", nl: "Eigen opdrachten / antwoorden" },
                        { value: "lobby_chat", de: "Lobby-Chat", en: "Lobby chat", nl: "Lobbychat" },
                        { value: "dm", de: "Privatnachricht (DM)", en: "Direct message (DM)", nl: "Privébericht (DM)" },
                        { value: "profile", de: "Spielerprofil", en: "Player profile", nl: "Spelersprofiel" }
                    ]
                },
                {
                    id: "severity",
                    type: "select",
                    required: true,
                    label: {
                        de: "Wie gravierend ist der Vorfall?",
                        en: "How severe is the incident?",
                        nl: "Hoe ernstig is het voorval?"
                    },
                    options: [
                        { value: "mild", de: "Leicht störend", en: "Slightly disruptive", nl: "Licht storend" },
                        { value: "moderate", de: "Deutlich gegen die Regeln", en: "Clear rule violation", nl: "Duidelijke regelovertreding" },
                        { value: "severe", de: "Akut / schwerwiegend", en: "Severe / urgent", nl: "Ernstig / urgent" }
                    ]
                }
            ],
            other: [
                {
                    id: "topic",
                    type: "select",
                    required: true,
                    label: {
                        de: "Worum geht es hauptsächlich?",
                        en: "What is it mainly about?",
                        nl: "Waar gaat het vooral over?"
                    },
                    options: [
                        { value: "rules", de: "Allgemeiner Regelverstoß", en: "General rule violation", nl: "Algemene regelovertreding" },
                        { value: "impersonation", de: "Identitätsmissbrauch / Imitation", en: "Impersonation", nl: "Imitatie / identiteitsmisbruik" },
                        { value: "technical", de: "Technisches Fehlverhalten", en: "Technical misconduct", nl: "Technisch wangedrag" },
                        { value: "other_issue", de: "Sonstiges Problem", en: "Other issue", nl: "Ander probleem" }
                    ]
                },
                {
                    id: "where",
                    type: "select",
                    required: true,
                    label: {
                        de: "Wo ist es passiert?",
                        en: "Where did it happen?",
                        nl: "Waar is het gebeurd?"
                    },
                    options: [
                        { value: "lobby", de: "In einer Lobby", en: "In a lobby", nl: "In een lobby" },
                        { value: "dm", de: "Privatnachricht (DM)", en: "Direct message (DM)", nl: "Privébericht (DM)" },
                        { value: "online_list", de: "Online-Liste oder Profil", en: "Online list or profile", nl: "Onlinelijst of profiel" },
                        { value: "outside", de: "Außerhalb einer Runde", en: "Outside a round", nl: "Buiten een ronde" }
                    ]
                },
                {
                    id: "summary",
                    type: "text",
                    required: true,
                    label: {
                        de: "Was genau soll geprüft werden?",
                        en: "What exactly should be reviewed?",
                        nl: "Wat moet er precies worden gecontroleerd?"
                    },
                    placeholder: {
                        de: "Bitte kurz erklären, worum es geht",
                        en: "Please briefly explain the issue",
                        nl: "Leg kort uit wat het probleem is"
                    }
                }
            ]
        };

        function getReportLoc(obj) {
            if (!obj || typeof obj !== "object") return String(obj || "");
            const lang = currentLang === "en" ? "en" : currentLang === "nl" ? "nl" : "de";
            return obj[lang] || obj.de || obj.en || "";
        }

        function escapeReportHtml(str) {
            return String(str || "")
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;");
        }

        function renderReportQuestionnaire() {
            const box = document.getElementById("report-questionnaire");
            const sel = document.getElementById("report-reason");
            if (!box || !sel) return;
            const t = translations[currentLang] || translations.de || {};
            const reasonKey = sel.value || "harassment";
            const questions = REPORT_QUESTIONNAIRES[reasonKey] || REPORT_QUESTIONNAIRES.other;
            const headText = t.reportQuestionnaireHead || "Kurzer Fragebogen zur Meldung";
            const selectPrompt = t.reportSelectPrompt || "— Bitte wählen —";

            let html = `<div class="report-q-head">${escapeReportHtml(headText)}</div>`;
            questions.forEach((q) => {
                const inputId = `report-q-${q.id}`;
                const labelText = getReportLoc(q.label) + (q.required ? " *" : "");
                html += `<div class="report-q-item">`;
                html += `<label class="report-q-label" for="${inputId}">${escapeReportHtml(labelText)}</label>`;
                if (q.type === "select") {
                    html += `<select id="${inputId}" class="report-q-input" data-q-id="${q.id}">`;
                    html += `<option value="">${escapeReportHtml(selectPrompt)}</option>`;
                    (q.options || []).forEach((opt) => {
                        html += `<option value="${escapeReportHtml(opt.value)}">${escapeReportHtml(getReportLoc(opt))}</option>`;
                    });
                    html += `</select>`;
                } else {
                    const ph = getReportLoc(q.placeholder);
                    html += `<input type="text" id="${inputId}" class="report-q-input" data-q-id="${q.id}" maxlength="300" placeholder="${escapeReportHtml(ph)}">`;
                }
                html += `</div>`;
            });
            box.innerHTML = html;
        }
        window.renderReportQuestionnaire = renderReportQuestionnaire;

        function reportReasonLabel(key) {
            const t = translations[currentLang] || translations.de || {};
            const map = {
                harassment: t.reportReasonHarassment,
                cheating: t.reportReasonCheating,
                spam: t.reportReasonSpam,
                inappropriate: t.reportReasonInappropriate,
                other: t.reportReasonOther
            };
            return map[key] || key;
        }

        function applyReportModalI18n() {
            const t = translations[currentLang] || translations.de || {};
            const set = (id, val) => { const el = document.getElementById(id); if (el && val) el.innerText = val; };
            set("ui-report-title", t.reportTitle);
            set("ui-report-reason-label", t.reportReasonLabel);
            set("ui-report-details-label", t.reportDetailsLabel);
            set("ui-report-submit", t.reportSubmit);
            set("ui-report-cancel", t.reportCancel);
            const det = document.getElementById("report-details");
            if (det && t.reportDetailsPlaceholder) {
                det.placeholder = t.reportDetailsPlaceholder;
            }
            const sel = document.getElementById("report-reason");
            if (sel) {
                const opts = [
                    ["harassment", t.reportReasonHarassment],
                    ["cheating", t.reportReasonCheating],
                    ["spam", t.reportReasonSpam],
                    ["inappropriate", t.reportReasonInappropriate],
                    ["other", t.reportReasonOther]
                ];
                const cur = sel.value;
                sel.innerHTML = opts.map(([v, lab]) => `<option value="${v}">${lab || v}</option>`).join("");
                sel.value = cur || "harassment";
            }
            renderReportQuestionnaire();
        }

        function openReportUserModal(email, name) {
            if (!myEmail) {
                alert(currentLang === "de" ? "Bitte einloggen." : "Please log in.");
                return;
            }
            const clean = String(email || "").trim().toLowerCase();
            if (!clean || clean === String(myEmail).toLowerCase()) return;
            const sel = document.getElementById("report-reason");
            if (sel) sel.value = "harassment";
            applyReportModalI18n();
            const em = document.getElementById("report-target-email");
            const nm = document.getElementById("report-target-name");
            const target = document.getElementById("ui-report-target");
            if (em) em.value = clean;
            if (nm) nm.value = name || "";
            if (target) {
                const displayName = String(name || "").trim();
                target.textContent = displayName || (currentLang === "de" ? "Spieler" : currentLang === "nl" ? "Speler" : "Player");
            }
            const det = document.getElementById("report-details");
            if (det) det.value = "";
            const modal = document.getElementById("report-user-modal");
            if (modal) modal.classList.remove("hidden");
        }
        function closeReportUserModal() {
            const modal = document.getElementById("report-user-modal");
            if (modal) modal.classList.add("hidden");
        }
        window.openReportUserModal = openReportUserModal;
        window.closeReportUserModal = closeReportUserModal;

        async function submitUserReport() {
            const t = translations[currentLang] || translations.de || {};
            const email = (document.getElementById("report-target-email") || {}).value || "";
            const name = (document.getElementById("report-target-name") || {}).value || "";
            const reasonKey = (document.getElementById("report-reason") || {}).value || "other";
            const rawDetails = ((document.getElementById("report-details") || {}).value || "").trim();
            const reason = reportReasonLabel(reasonKey);

            const questions = REPORT_QUESTIONNAIRES[reasonKey] || REPORT_QUESTIONNAIRES.other;
            const summaryLines = [];
            for (const q of questions) {
                const el = document.getElementById(`report-q-${q.id}`);
                const val = el ? String(el.value || "").trim() : "";
                if (q.required && !val) {
                    alert(t.reportQuestionnaireMissing || "Please answer all required questions.");
                    if (el && typeof el.focus === "function") el.focus();
                    return;
                }
                if (val) {
                    let answerText = val;
                    if (q.type === "select") {
                        const foundOpt = (q.options || []).find((o) => o.value === val);
                        if (foundOpt) answerText = getReportLoc(foundOpt);
                    }
                    summaryLines.push(`• ${getReportLoc(q.label).replace(/[:]+$/, "")}: ${answerText}`);
                }
            }

            const qHead = `[${t.reportSummaryTitle || "Fragebogen"} – ${reason}]`;
            let combinedDetails = qHead + "\n" + summaryLines.join("\n");
            if (rawDetails) {
                combinedDetails += `\n\n${t.reportAdditionalDetails || "Weitere Details"}:\n${rawDetails}`;
            }

            try {
                const res = await fetch("/api/report", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        reporter: myEmail,
                        targetEmail: email,
                        targetName: name,
                        reason,
                        details: combinedDetails
                    })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    alert(data.error || t.reportFail || "Report failed.");
                    return;
                }
                alert(t.reportSuccess || "OK");
                closeReportUserModal();
            } catch (e) {
                alert(t.reportFail || "Report failed.");
            }
        }
        window.submitUserReport = submitUserReport;

        function applyAppealModalI18n() {
            const t = translations[currentLang] || translations.de || {};
            const set = (id, val) => { const el = document.getElementById(id); if (el && val) el.innerText = val; };
            set("ui-appeal-title", t.appealTitle);
            set("ui-appeal-desc", t.appealDesc);
            set("ui-appeal-msg-label", t.appealMsgLabel);
            set("ui-appeal-submit", t.appealSubmit);
            set("ui-appeal-cancel", t.appealCancel);
            set("ui-appeal-use-reason-btn", t.appealUseReasonBtn);
            const msgEl = document.getElementById("appeal-message");
            if (msgEl && t.appealMsgPlaceholder) msgEl.placeholder = t.appealMsgPlaceholder;
        }

        function openBanAppealModal({ email, banReason, passHash }) {
            applyAppealModalI18n();
            const t = translations[currentLang] || translations.de || {};
            const cleanReason = String(banReason || "").trim();
            const em = document.getElementById("appeal-email");
            const ph = document.getElementById("appeal-password-hash");
            const rv = document.getElementById("appeal-ban-reason-value");
            const br = document.getElementById("ui-appeal-ban-reason");
            const useBtn = document.getElementById("ui-appeal-use-reason-btn");
            const st = document.getElementById("ui-appeal-status");
            const msg = document.getElementById("appeal-message");
            if (em) em.value = email || "";
            if (ph) ph.value = passHash || "";
            if (rv) rv.value = cleanReason;
            if (br) br.textContent = (t.appealBanReason || "Ban reason:") + " " + (cleanReason || (t.appealNoReason || "—"));
            if (useBtn) useBtn.classList.toggle("hidden", !cleanReason);
            if (st) st.textContent = "";
            if (msg) msg.value = "";
            const modal = document.getElementById("ban-appeal-modal");
            if (modal) modal.classList.remove("hidden");
        }
        function insertBanReasonIntoAppeal() {
            const t = translations[currentLang] || translations.de || {};
            const reason = String((document.getElementById("appeal-ban-reason-value") || {}).value || "").trim();
            const msg = document.getElementById("appeal-message");
            if (!msg || !reason) return;
            const prefix = `${t.appealBanReason || "Bann-Grund:"} „${reason}“`;
            const cur = msg.value || "";
            if (!cur.includes(reason)) {
                const stmtLabel = t.appealStatementPrefix || "Meine Stellungnahme:";
                msg.value = cur.trim()
                    ? `${prefix}\n\n${cur}`
                    : `${prefix}\n${stmtLabel} `;
            }
            try {
                msg.focus();
                msg.setSelectionRange(msg.value.length, msg.value.length);
            } catch (_) {}
        }
        function closeBanAppealModal() {
            const modal = document.getElementById("ban-appeal-modal");
            if (modal) modal.classList.add("hidden");
        }
        window.openBanAppealModal = openBanAppealModal;
        window.insertBanReasonIntoAppeal = insertBanReasonIntoAppeal;
        window.closeBanAppealModal = closeBanAppealModal;

        async function submitBanAppeal() {
            const t = translations[currentLang] || translations.de || {};
            const email = (document.getElementById("appeal-email") || {}).value || "";
            const passHash = (document.getElementById("appeal-password-hash") || {}).value || "";
            const message = ((document.getElementById("appeal-message") || {}).value || "").trim();
            const st = document.getElementById("ui-appeal-status");
            if (message.length < 10) {
                if (st) st.textContent = currentLang === "de" ? "Bitte mind. 10 Zeichen schreiben." : currentLang === "nl" ? "Minimaal 10 tekens." : "Please write at least 10 characters.";
                return;
            }
            try {
                const res = await fetch("/api/ban-appeal", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, passHash, message })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    if (st) st.textContent = data.error || t.appealFail || "Failed";
                    else alert(data.error || t.appealFail);
                    return;
                }
                if (st) st.textContent = t.appealSuccess || "OK";
                else alert(t.appealSuccess || "OK");
            } catch (e) {
                if (st) st.textContent = t.appealFail || "Failed";
            }
        }
        window.submitBanAppeal = submitBanAppeal;

        async function renderAdminReportsList() {
            const container = document.getElementById("admin-reports-list");
            if (!container) return;
            const t = translations[currentLang] || translations.de || {};
            const head = document.getElementById("ui-admin-reports-head");
            const desc = document.getElementById("ui-admin-reports-desc");
            const tab = document.getElementById("ui-admin-tab-reports");
            if (head) head.innerText = t.adminReportsHead || head.innerText;
            if (desc) desc.innerText = t.adminReportsDesc || desc.innerText;
            if (tab) tab.innerText = t.adminTabReports || tab.innerText;
            container.innerHTML = currentLang === "de" ? "Lade…" : "Loading…";
            try {
                const res = await fetch("/api/admin/reports?requester=" + encodeURIComponent(myEmail || "") + "&status=open");
                if (!res.ok) throw new Error("HTTP " + res.status);
                const list = await res.json();
                if (!Array.isArray(list) || !list.length) {
                    container.innerHTML = `<span style="font-size:12px;color:#888;">${t.adminReportNoOpen || "—"}</span>`;
                    return;
                }
                container.innerHTML = "";
                if (!container.__wopReportsBound) {
                    container.__wopReportsBound = true;
                    container.addEventListener("click", (ev) => {
                        const btn = ev.target && ev.target.closest ? ev.target.closest("[data-adm-resolve]") : null;
                        if (!btn) return;
                        const rid = btn.getAttribute("data-adm-resolve");
                        if (rid) adminResolveReport(rid);
                    });
                }
                list.forEach(r => {
                    const id = String(r.id || "");
                    const html = `<div style="background:rgba(255,255,255,0.05);padding:8px;border-radius:8px;margin-bottom:8px;font-size:12px;">
                        <div><b>${escapeHtml(r.targetName || "—")}</b> <span style="color:#94a3b8;">(${escapeHtml(r.targetEmail || "")})</span></div>
                        <div style="color:#f87171;margin:4px 0;">${escapeHtml(r.reason || "")}</div>
                        <div style="color:#ccc;white-space:pre-wrap;">${escapeHtml(r.details || "")}</div>
                        <div style="color:#64748b;margin-top:4px;font-size:11px;">${currentLang==="de"?"Von":"By"}: ${escapeHtml(r.reporterName || r.reporterEmail || "")} · ${escapeHtml(String(r.createdAt||"").slice(0,19))}</div>
                        <button type="button" class="btn-blue" style="padding:4px 8px;font-size:11px;margin-top:6px;" data-adm-resolve="${escapeHtml(id)}">${escapeHtml(t.adminReportResolve || "Done")}</button>
                    </div>`;
                    container.innerHTML += html;
                });
            } catch (e) {
                container.innerHTML = `<span style="color:#f87171;">${e.message || "Error"}</span>`;
            }
        }
        window.renderAdminReportsList = renderAdminReportsList;

        async function adminResolveReport(id) {
            try {
                const res = await fetch("/api/admin/reports/resolve", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ requester: myEmail, id, status: "resolved" })
                });
                if (!res.ok) {
                    const data = await res.json().catch(() => ({}));
                    alert(data.error || "Error");
                    return;
                }
                renderAdminReportsList();
            } catch (e) {
                alert("Error");
            }
        }
        window.adminResolveReport = adminResolveReport;


        function formatAppealRemaining(remainingMs, expiresAt) {
            const t = translations[currentLang] || translations.de || {};
            let ms = Number(remainingMs);
            if (!Number.isFinite(ms) && expiresAt) {
                ms = Math.max(0, Date.parse(expiresAt) - Date.now());
            }
            if (!Number.isFinite(ms)) return t.adminAppealDeadline || "1 day";
            if (ms <= 0) return t.adminAppealExpired || "Expired";
            const h = Math.floor(ms / 3600000);
            const m = Math.floor((ms % 3600000) / 60000);
            if (currentLang === "de") return (t.adminAppealRemaining || "Verbleibend") + ": " + h + "h " + m + "m";
            if (currentLang === "nl") return (t.adminAppealRemaining || "Resterend") + ": " + h + "u " + m + "m";
            return (t.adminAppealRemaining || "Remaining") + ": " + h + "h " + m + "m";
        }

        async function checkPendingAppealVotes() {
            if (!myEmail) return;
            if (myRole !== "admin" && myRole !== "master") return;
            try {
                const res = await fetch("/api/admin/appeals/pending?requester=" + encodeURIComponent(myEmail));
                if (!res.ok) return;
                const data = await res.json();
                const list = (data && data.appeals) || [];
                if (!list.length) return;
                openAppealVotePrompt(list);
            } catch (_) {}
        }
        window.checkPendingAppealVotes = checkPendingAppealVotes;

        function openAppealVotePrompt(appeals) {
            const t = translations[currentLang] || translations.de || {};
            const modal = document.getElementById("appeal-vote-prompt-modal");
            const listEl = document.getElementById("appeal-vote-prompt-list");
            const title = document.getElementById("ui-appeal-vote-prompt-title");
            const desc = document.getElementById("ui-appeal-vote-prompt-desc");
            const closeBtn = document.getElementById("ui-appeal-vote-prompt-close");
            if (title) title.innerText = t.adminAppealVotePromptTitle || title.innerText;
            if (desc) desc.innerText = t.adminAppealVotePromptDesc || desc.innerText;
            if (closeBtn) closeBtn.innerText = t.adminAppealVoteLater || "Later";
            if (!listEl || !modal) return;
            listEl.innerHTML = "";
            (appeals || []).forEach(a => {
                const id = a.id;
                const pollQ = t.adminAppealPollQuestion || "Should this account be unbanned?";
                const remain = formatAppealRemaining(a.remainingMs, a.expiresAt);
                const box = document.createElement("div");
                box.style.cssText = "background:rgba(255,255,255,0.06);padding:10px;border-radius:8px;margin-bottom:10px;font-size:12px;";
                box.innerHTML = `
                    <div><b>${String(a.name||"—").replace(/</g,"")}</b> <span style="color:#94a3b8;">(${String(a.email||"").replace(/</g,"")})</span></div>
                    <div style="color:#fbbf24;font-size:11px;margin:4px 0;">⏱ ${remain}</div>
                    <div style="color:#f87171;margin:4px 0;">${(t.appealBanReason||"Ban:")} ${String(a.banReason||"—").replace(/</g,"")}</div>
                    <div style="color:#e2e8f0;white-space:pre-wrap;margin:6px 0;padding:6px;background:rgba(0,0,0,0.25);border-radius:6px;">${String(a.message||"").replace(/</g,"")}</div>
                    <div style="font-weight:600;color:#fbbf24;margin:8px 0 6px 0;">${pollQ}</div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;">
                        <button type="button" class="btn-green" style="padding:6px 10px;font-size:11px;" data-vote="unban">${t.adminAppealVoteUnban || "✅ Unban"}</button>
                        <button type="button" class="btn-danger" style="padding:6px 10px;font-size:11px;" data-vote="keep">${t.adminAppealVoteKeep || "🚫 Keep"}</button>
                    </div>`;
                box.querySelectorAll("button[data-vote]").forEach(btn => {
                    btn.addEventListener("click", async () => {
                        const vote = btn.getAttribute("data-vote");
                        btn.disabled = true;
                        try {
                            await adminVoteAppeal(id, vote);
                            box.remove();
                            if (!listEl.children.length) closeAppealVotePrompt();
                        } catch (_) {
                            btn.disabled = false;
                        }
                    });
                });
                listEl.appendChild(box);
            });
            modal.classList.remove("hidden");
        }
        function closeAppealVotePrompt() {
            const modal = document.getElementById("appeal-vote-prompt-modal");
            if (modal) modal.classList.add("hidden");
        }
        window.openAppealVotePrompt = openAppealVotePrompt;
        window.closeAppealVotePrompt = closeAppealVotePrompt;

        async function renderAdminAppealsList() {
            const container = document.getElementById("admin-appeals-list");
            if (!container) return;
            const t = translations[currentLang] || translations.de || {};
            const head = document.getElementById("ui-admin-appeals-head");
            const desc = document.getElementById("ui-admin-appeals-desc");
            const tab = document.getElementById("ui-admin-tab-appeals");
            if (head) head.innerText = t.adminAppealsHead || head.innerText;
            if (desc) desc.innerText = t.adminAppealsDesc || desc.innerText;
            if (tab) tab.innerText = t.adminTabAppeals || tab.innerText;
            container.innerHTML = currentLang === "de" ? "Lade…" : "Loading…";
            try {
                const res = await fetch("/api/admin/appeals?requester=" + encodeURIComponent(myEmail || "") + "&status=open");
                if (!res.ok) throw new Error("HTTP " + res.status);
                const list = await res.json();
                if (!Array.isArray(list) || !list.length) {
                    container.innerHTML = `<span style="font-size:12px;color:#888;">${t.adminAppealNoOpen || "—"}</span>`;
                    return;
                }
                container.innerHTML = "";
                if (!container.__wopAppealsBound) {
                    container.__wopAppealsBound = true;
                    container.addEventListener("click", (ev) => {
                        const btn = ev.target && ev.target.closest ? ev.target.closest("[data-appeal-id][data-appeal-vote]") : null;
                        if (!btn) return;
                        const aid = btn.getAttribute("data-appeal-id");
                        const vote = btn.getAttribute("data-appeal-vote");
                        if (aid && vote) adminVoteAppeal(aid, vote);
                    });
                }
                list.forEach(a => {
                    const id = String(a.id || "");
                    const votes = Array.isArray(a.votes) ? a.votes : [];
                    let unbanW = 0, keepW = 0;
                    const voteLines = votes.map(v => {
                        const w = String(v.voterRole||"").toLowerCase() === "master" ? 2 : 1;
                        if (v.vote === "unban") unbanW += w; else keepW += w;
                        const lab = v.vote === "unban" ? (t.adminAppealVoteUnban || "Unban") : (t.adminAppealVoteKeep || "Keep");
                        return `<div style="font-size:11px;color:#94a3b8;">${escapeHtml(v.voterEmail||"")} (${escapeHtml(v.voterRole||"?")}, ×${w}): ${escapeHtml(lab)}</div>`;
                    }).join("");
                    const pollQ = t.adminAppealPollQuestion || "Should this account be unbanned?";
                    const remainLabel = formatAppealRemaining(a.remainingMs, a.expiresAt);
                    const html = `<div style="background:rgba(255,255,255,0.05);padding:10px;border-radius:8px;margin-bottom:10px;font-size:12px;">
                        <div><b>${escapeHtml(a.name || "—")}</b> <span style="color:#94a3b8;">(${escapeHtml(a.email||"")})</span></div>
                        <div style="color:#fbbf24;font-size:11px;margin:2px 0;">⏱ ${escapeHtml(t.adminAppealDeadline || "1 day")} · ${escapeHtml(remainLabel)}</div>
                        <div style="color:#f87171;margin:4px 0;">${escapeHtml(t.appealBanReason||"Ban:")} ${escapeHtml(a.banReason||"—")}</div>
                        <div style="color:#e2e8f0;white-space:pre-wrap;margin:6px 0;padding:6px;background:rgba(0,0,0,0.25);border-radius:6px;">${escapeHtml(a.message||"")}</div>
                        <div style="font-weight:600;color:#fbbf24;margin:8px 0 4px 0;">${escapeHtml(pollQ)}</div>
                        <div style="font-size:11px;color:#a78bfa;margin-bottom:6px;">${escapeHtml(t.adminAppealVotes || "Votes")}: ✅ ${unbanW} · 🚫 ${keepW}</div>
                        ${voteLines}
                        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                            <button type="button" class="btn-green" style="padding:6px 10px;font-size:11px;" data-appeal-id="${escapeHtml(id)}" data-appeal-vote="unban">${escapeHtml(t.adminAppealVoteUnban || "✅ Unban")}</button>
                            <button type="button" class="btn-danger" style="padding:6px 10px;font-size:11px;" data-appeal-id="${escapeHtml(id)}" data-appeal-vote="keep">${escapeHtml(t.adminAppealVoteKeep || "🚫 Keep")}</button>
                        </div>
                        <div style="color:#64748b;margin-top:6px;font-size:10px;">${escapeHtml(String(a.createdAt||"").slice(0,19))}</div>
                    </div>`;
                    container.innerHTML += html;
                });
            } catch (e) {
                container.innerHTML = `<span style="color:#f87171;">${e.message || "Error"}</span>`;
            }
        }
        window.renderAdminAppealsList = renderAdminAppealsList;

        async function adminVoteAppeal(appealId, vote) {
            const t = translations[currentLang] || translations.de || {};
            try {
                const res = await fetch("/api/admin/appeals/vote", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ requester: myEmail, appealId, vote })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    alert(data.error || "Error");
                    return;
                }
                if (data.resolved === "unban") {
                    alert(t.adminAppealResolvedUnban || "Unbanned");
                } else if (data.resolved === "keep") {
                    alert(t.adminAppealResolvedKeep || "Ban kept");
                }
                renderAdminAppealsList();
                try { renderAdminUserList(); } catch (_) {}
                try {
                    // Prompt-Liste aktualisieren falls noch offen
                    const prompt = document.getElementById("appeal-vote-prompt-modal");
                    if (prompt && !prompt.classList.contains("hidden")) {
                        checkPendingAppealVotes();
                    }
                } catch (_) {}
            } catch (e) {
                alert("Error");
            }
        }
        window.adminVoteAppeal = adminVoteAppeal;


        async function loadAdminServerStatus() {
            const timeEl = document.getElementById("admin-restart-time");
            const upEl = document.getElementById("admin-uptime");
            if (!timeEl) return;
            try {
                const res = await fetch("/api/admin/status?requester=" + encodeURIComponent(myEmail || ""));
                if (!res.ok) throw new Error("status " + res.status);
                const data = await res.json();
                timeEl.textContent = data.serverStartedAtBerlin || data.serverStartedAt || "—";
                if (upEl) {
                    upEl.textContent = data.uptimeHuman
                        ? ("(" + (currentLang === "de" ? "Laufzeit: " : "Uptime: ") + data.uptimeHuman + ")")
                        : "";
                }
            } catch (e) {
                timeEl.textContent = "—";
                if (upEl) upEl.textContent = "";
            }
        }
        window.loadAdminServerStatus = loadAdminServerStatus;

        async function renderAdminRatingsList() {
            const list = document.getElementById("admin-ratings-list");
            const sum = document.getElementById("admin-ratings-summary");
            if (!list) return;
            list.innerHTML = currentLang === "de" ? "Lade Bewertungen…" : "Loading ratings…";
            try {
                let items = [];
                // API (SQLite)
                try {
                    const res = await fetch("/api/admin/feedback?requester=" + encodeURIComponent(myEmail || ""));
                    if (res.ok) {
                        const data = await res.json();
                        items = Array.isArray(data) ? data : (data.feedback || data.items || []);
                    }
                } catch (_) {}
                // Fallback Firebase cache
                if (!items.length && Array.isArray(adminFeedbackCache)) {
                    items = adminFeedbackCache;
                }
                const ratings = items.filter(fb => String(fb.type || "").toLowerCase() === "rating");
                // Stars from meta or text
                const parsed = ratings.map(fb => {
                    let stars = 0;
                    try {
                        const meta = typeof fb.meta === "string" ? JSON.parse(fb.meta) : (fb.meta || {});
                        stars = Number(meta.rating) || 0;
                    } catch (_) {}
                    if (!stars && fb.analysis && String(fb.analysis).startsWith("rating=")) {
                        stars = Number(String(fb.analysis).replace("rating=", "")) || 0;
                    }
                    if (!stars && fb.text) {
                        const m = String(fb.text).match(/(\d)\s*\/\s*5/);
                        if (m) stars = Number(m[1]) || 0;
                    }
                    let note = "";
                    try {
                        const meta = typeof fb.meta === "string" ? JSON.parse(fb.meta) : (fb.meta || {});
                        note = meta.note || "";
                    } catch (_) {}
                    if (!note && fb.text && fb.text.includes("—")) {
                        note = fb.text.split("—").slice(1).join("—").trim();
                    }
                    return {
                        id: fb.id,
                        name: fb.name || fb.author || fb.email || "?",
                        email: fb.email || "",
                        stars: Math.max(0, Math.min(5, stars)),
                        note: note,
                        createdAt: fb.createdAt || fb.date || ""
                    };
                });
                parsed.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
                if (sum) {
                    if (!parsed.length) {
                        sum.textContent = currentLang === "de" ? "Noch keine Bewertungen." : "No ratings yet.";
                    } else {
                        const avg = parsed.reduce((s, r) => s + r.stars, 0) / parsed.length;
                        sum.textContent = (currentLang === "de" ? "Durchschnitt: " : "Average: ")
                            + avg.toFixed(2) + " / 5 · " + parsed.length
                            + (currentLang === "de" ? " Bewertung(en)" : " rating(s)");
                    }
                }
                list.innerHTML = "";
                if (!parsed.length) {
                    list.innerHTML = "<span style='font-size:11px;color:#888;'>"
                        + (currentLang === "de" ? "Keine Bewertungen vorhanden." : "No ratings.")
                        + "</span>";
                    return;
                }
                const canDeleteRating = (typeof isAdminOrMaster === "function" && isAdminOrMaster())
                    || myRole === "master" || myRole === "admin";
                const deleteBtnText = currentLang === "de" ? "Löschen" : (currentLang === "nl" ? "Verwijderen" : "Delete");
                parsed.forEach(r => {
                    const card = document.createElement("div");
                    card.className = "admin-rating-card";
                    const stars = "★".repeat(r.stars) + "☆".repeat(5 - r.stars);
                    const rid = String(r.id || "").replace(/'/g, "");
                    let html = "";
                    html += "<div style='display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;'>";
                    html += "<div style='font-weight:600;color:#fef3c7;'>" + escapeHtml(r.name) + "</div>";
                    if (canDeleteRating && rid) {
                        html += "<button type='button' class='btn-danger' style='padding:2px 8px;font-size:10px;margin:0;width:auto;flex-shrink:0;' data-fb-id='" + rid + "'>" + deleteBtnText + "</button>";
                    }
                    html += "</div>";
                    html += "<div class='admin-rating-stars'>" + stars + " <span style='font-size:12px;color:#fde68a;'>" + r.stars + "/5</span></div>";
                    if (r.note) html += "<div style='font-size:12px;color:#e2e8f0;margin:4px 0;'>" + escapeHtml(r.note) + "</div>";
                    html += "<div class='admin-rating-meta'>" + escapeHtml(String(r.createdAt || "")) + "</div>";
                    card.innerHTML = html;
                    const delBtn = card.querySelector("button.btn-danger[data-fb-id]");
                    if (delBtn) {
                        delBtn.addEventListener("click", function (ev) {
                            ev.stopPropagation();
                            deleteFeedback(delBtn.getAttribute("data-fb-id"));
                        });
                    }
                    list.appendChild(card);
                });
            } catch (e) {
                console.warn(e);
                list.innerHTML = "<span style='color:#f87171;'>Error</span>";
            }
        }
        window.renderAdminRatingsList = renderAdminRatingsList;

        function escapeHtml(s) {
            return String(s || "")
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#39;");
        }

        function openAdminModal() {
            try {
                if (myRole !== "master" && myRole !== "admin" && myRole !== "moderator") {
                    alert(typeof msg === "function" ? msg("msgNoPermission", "Keine Berechtigung.", "No permission.") : "Keine Berechtigung.");
                    return;
                }
                try { updateAdminFeedbackFilterLabels(); } catch (e) { console.warn(e); }
                try { updateAdminChatFilterUI(); } catch (e) { console.warn(e); }
                // Frische User-Liste (Online-Status) – Cache verwerfen
                adminUserListCache = null;
                adminUserListCacheTime = 0;
                try { loadAdminServerStatus(); } catch (e) { console.warn(e); }
                try { switchAdminTab("users"); } catch (e) { console.warn(e); }
                try { renderAdminUserList(); } catch (e) { console.warn(e); }
                try { renderAdminFeedbackList(false); } catch (e) { console.warn(e); }
                const modal = document.getElementById("admin-modal");
                if (modal) {
                    modal.classList.remove("hidden");
                    modal.style.zIndex = "10060";
                    modal.style.display = "flex";
                    saveActivePage({ page: "admin" });
                } else {
                    alert(currentLang === "de" ? "Admin-Panel nicht gefunden." : "Admin panel not found.");
                }
            } catch (e) {
                console.error("openAdminModal", e);
                alert((currentLang === "de" ? "Admin-Panel Fehler: " : "Admin panel error: ") + (e && e.message ? e.message : e));
            }
        }
        window.openAdminModal = openAdminModal;

        function closeAdminModal() {
            const modal = document.getElementById("admin-modal");
            if (modal) {
                modal.classList.add("hidden");
                modal.style.display = "none";
            }
            clearActivePage();
        }
        window.closeAdminModal = closeAdminModal;
                window.adminSetChatFilterEnabled = adminSetChatFilterEnabled;
        if (typeof setAdminFeedbackFilter === "function") window.setAdminFeedbackFilter = setAdminFeedbackFilter;

        
        async function adminWarnUser(email) {
            const t = translations[currentLang] || translations.de || {};
            const note = await customPrompt(t.adminWarnPrompt || "Verwarnungsgrund (optional):", "");
            if (note === null) return;
            try {
                const res = await fetch("/api/admin/user/warn", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ requester: myEmail, email, note: note || "Verwarnung" })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    alert(data.error || t.adminActionError || "Aktion fehlgeschlagen.");
                    return;
                }
                adminUserListCache = null;
                alert(t.adminWarnSuccess || "Verwarnung gespeichert.");
                renderAdminUserList();
            } catch (e) {
                alert(t.adminActionError || "Aktion fehlgeschlagen.");
            }
        }

        function selectAdminBanPreset(presetText) {
            const inp = document.getElementById("admin-ban-reason-input");
            const errEl = document.getElementById("ui-admin-ban-error");
            if (inp) {
                inp.value = String(presetText || "").trim();
                try {
                    inp.focus();
                    inp.setSelectionRange(inp.value.length, inp.value.length);
                } catch (_) {}
            }
            if (errEl) errEl.textContent = "";
        }

        function closeAdminBanModal() {
            const modal = document.getElementById("admin-ban-modal");
            if (modal) modal.classList.add("hidden");
        }

        function adminBanUser(email) {
            const cleanEmail = String(email || "").trim().toLowerCase();
            if (!cleanEmail) return;
            const t = translations[currentLang] || translations.de || {};
            const cachedUser = Array.isArray(adminUserListCache)
                ? adminUserListCache.find(u => String(u.email || "").trim().toLowerCase() === cleanEmail)
                : null;
            const displayName = (cachedUser && cachedUser.name) ? cachedUser.name : cleanEmail;

            const modal = document.getElementById("admin-ban-modal");
            const titleEl = document.getElementById("ui-admin-ban-title");
            const targetEl = document.getElementById("ui-admin-ban-target");
            const hintEl = document.getElementById("ui-admin-ban-hint");
            const reasonLabelEl = document.getElementById("ui-admin-ban-reason-label");
            const reasonInput = document.getElementById("admin-ban-reason-input");
            const ipLabelEl = document.getElementById("ui-admin-ban-ip-label");
            const ipCheckbox = document.getElementById("admin-ban-ip-checkbox");
            const errEl = document.getElementById("ui-admin-ban-error");
            const targetInput = document.getElementById("admin-ban-target-email");
            const confirmBtn = document.getElementById("ui-admin-ban-confirm-btn");
            const cancelBtn = document.getElementById("ui-admin-ban-cancel-btn");
            const presetsWrap = document.getElementById("admin-ban-presets");

            if (!modal || !reasonInput || !targetInput) return;

            if (titleEl) titleEl.textContent = t.adminBanTitle || "🚫 Spieler bannen";
            if (targetEl) targetEl.textContent = `${displayName} (${cleanEmail})`;
            if (hintEl) hintEl.textContent = t.adminBanHint || "Bitte gib einen klaren Grund an. Der gebannte Spieler sieht diesen Grund und kann ihn beim Einspruch hinterlegen.";
            if (reasonLabelEl) reasonLabelEl.textContent = t.adminBanReasonLabel || "Bann-Grund (Pflichtfeld, mind. 5 Zeichen):";
            reasonInput.placeholder = t.adminBanReasonPlaceholder || "Warum wird dieser Spieler gebannt?";
            reasonInput.value = "";
            if (ipLabelEl) ipLabelEl.textContent = t.adminBanIpHint || "IP ebenfalls sperren (Standard: ja)";
            if (ipCheckbox) ipCheckbox.checked = true;
            if (errEl) errEl.textContent = "";
            targetInput.value = cleanEmail;
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.textContent = t.adminBanConfirmBtn || "Bannen bestätigen";
            }
            if (cancelBtn) cancelBtn.textContent = t.adminBanCancelBtn || "Abbrechen";

            if (presetsWrap) {
                presetsWrap.innerHTML = "";
                const presets = Array.isArray(t.adminBanPresets) ? t.adminBanPresets : [];
                presets.forEach(p => {
                    const btn = document.createElement("button");
                    btn.type = "button";
                    btn.className = "admin-ban-preset-btn";
                    btn.textContent = p;
                    btn.onclick = () => selectAdminBanPreset(p);
                    presetsWrap.appendChild(btn);
                });
            }

            modal.classList.remove("hidden");
            try { setTimeout(() => reasonInput.focus(), 40); } catch (_) {}
        }

        async function submitAdminBanModal() {
            const t = translations[currentLang] || translations.de || {};
            const email = String((document.getElementById("admin-ban-target-email") || {}).value || "").trim().toLowerCase();
            const reasonInput = document.getElementById("admin-ban-reason-input");
            const ipCheckbox = document.getElementById("admin-ban-ip-checkbox");
            const errEl = document.getElementById("ui-admin-ban-error");
            const confirmBtn = document.getElementById("ui-admin-ban-confirm-btn");

            const reason = String((reasonInput && reasonInput.value) || "").trim();
            if (reason.length < 5) {
                if (errEl) errEl.textContent = t.adminBanReasonRequired || "Bitte einen aussagekräftigen Bann-Grund angeben (mind. 5 Zeichen).";
                try { reasonInput?.focus(); } catch (_) {}
                return;
            }
            if (errEl) errEl.textContent = "";
            if (confirmBtn) confirmBtn.disabled = true;

            try {
                const res = await fetch("/api/admin/user/ban", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        requester: myEmail,
                        email,
                        reason,
                        banIp: ipCheckbox ? !!ipCheckbox.checked : true
                    })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    if (errEl) errEl.textContent = data.error || t.adminActionError || "Aktion fehlgeschlagen.";
                    if (confirmBtn) confirmBtn.disabled = false;
                    return;
                }
                closeAdminBanModal();
                adminUserListCache = null;
                alert(t.adminBanSuccess || "Spieler wurde gebannt.");
                renderAdminUserList();
            } catch (e) {
                if (errEl) errEl.textContent = t.adminActionError || "Aktion fehlgeschlagen.";
                if (confirmBtn) confirmBtn.disabled = false;
            }
        }

        async function adminUnbanUser(email) {
            const t = translations[currentLang] || translations.de || {};
            if (!await customConfirm(t.adminUnbanConfirm || "Bann aufheben?")) return;
            try {
                const res = await fetch("/api/admin/user/unban", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ requester: myEmail, email, unbanIp: true })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    alert(data.error || t.adminActionError || "Aktion fehlgeschlagen.");
                    return;
                }
                adminUserListCache = null;
                alert(t.adminUnbanSuccess || "Bann wurde aufgehoben.");
                renderAdminUserList();
            } catch (e) {
                alert(t.adminActionError || "Aktion fehlgeschlagen.");
            }
        }
        window.adminWarnUser = adminWarnUser;
        window.adminBanUser = adminBanUser;
        window.closeAdminBanModal = closeAdminBanModal;
        window.submitAdminBanModal = submitAdminBanModal;
        window.selectAdminBanPreset = selectAdminBanPreset;
        window.adminUnbanUser = adminUnbanUser;

        async function adminGrantXp(email) {
            if (myRole !== "master") {
                alert(currentLang === "de" ? "Nur Master dürfen XP vergeben." : currentLang === "nl" ? "Alleen Master mogen XP geven." : "Only Master accounts can grant XP.");
                return;
            }
            const clean = String(email || "").trim().toLowerCase();
            if (!clean) return;
            const safeId = clean.replace(/[^a-z0-9]/gi, "_");
            const input = document.getElementById("xp-grant-" + safeId);
            let amount = input ? Number(input.value) : NaN;
            if (!Number.isFinite(amount) || amount === 0) {
                const promptMsg = currentLang === "de"
                    ? "XP-Betrag eingeben (positiv = geben, negativ = abziehen):"
                    : currentLang === "nl"
                    ? "XP-bedrag invoeren (positief = geven, negatief = aftrekken):"
                    : "Enter XP amount (positive = grant, negative = remove):";
                const raw = await customPrompt(promptMsg, "50");
                if (raw === null) return;
                amount = Number(raw);
            }
            amount = Math.trunc(amount);
            if (!Number.isFinite(amount) || amount === 0) {
                alert(currentLang === "de" ? "Ungültiger XP-Betrag." : currentLang === "nl" ? "Ongeldig XP-bedrag." : "Invalid XP amount.");
                return;
            }
            if (Math.abs(amount) > 100000) {
                alert(currentLang === "de" ? "Maximal ±100000 XP pro Aktion." : "Max ±100000 XP per action.");
                return;
            }
            const confirmMsg = currentLang === "de"
                ? `Wirklich ${amount > 0 ? "+" : ""}${amount} XP an ${clean} vergeben?`
                : currentLang === "nl"
                ? `Echt ${amount > 0 ? "+" : ""}${amount} XP aan ${clean} geven?`
                : `Really grant ${amount > 0 ? "+" : ""}${amount} XP to ${clean}?`;
            if (!await customConfirm(confirmMsg)) return;
            try {
                let storedReq = "";
                try { storedReq = localStorage.getItem("wop_user_email_v6") || ""; } catch (_) {}
                const requester = String(myEmail || storedReq || "").trim().toLowerCase();
                const res = await fetch("/api/admin/user/grant-xp", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ requester, email: clean, amount })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    alert((data && data.error) || (currentLang === "de" ? "XP-Vergabe fehlgeschlagen." : "XP grant failed."));
                    return;
                }
                adminUserListCache = null;
                adminUserListCacheTime = 0;
                if (typeof showAppNotification === "function") {
                    try {
                        showAppNotification(
                            currentLang === "de" ? "XP vergeben" : currentLang === "nl" ? "XP gegeven" : "XP granted",
                            `${clean}: ${data.xpGain > 0 ? "+" : ""}${data.xpGain} → ${data.xp} XP`
                        );
                    } catch (e) {}
                } else {
                    alert(`${clean}: ${data.xpGain > 0 ? "+" : ""}${data.xpGain} XP → total ${data.xp}`);
                }
                // Wenn Master sich selbst XP gibt, lokalen Stand anpassen
                if (clean === String(myEmail || "").trim().toLowerCase()) {
                    if (typeof data.xp === "number") userXP = Math.max(0, data.xp);
                    calculateLevel();
                    checkBadges();
                    updateHUD();
                    updateProfileModal();
                    saveProgressBackup();
                    if (typeof saveUserDataToCloud === "function") {
                        try { await saveUserDataToCloud(); } catch (e) {}
                    }
                }
                if (input) input.value = "";
                renderAdminUserList();
            } catch (e) {
                alert(currentLang === "de" ? "Netzwerkfehler bei XP-Vergabe." : "Network error while granting XP.");
            }
        }
        window.adminGrantXp = adminGrantXp;



        let _adminUserListSeq = 0;
        async function renderAdminUserList() {
            const renderSeq = ++_adminUserListSeq;
            let container = document.getElementById("admin-user-list");
            if (!container) return;
            if (!container.children.length && !container.innerHTML.trim()) {
                container.innerHTML = currentLang === "de" ? "Lade Benutzer..." : "Loading users...";
            }
            try {
                let users = [];
                // Immer Admin-API nutzen (inkl. isOnline, lastActive, role) – nicht den öffentlichen Leaderboard-Endpoint
                const forceRefresh = !(adminUserListCache && (Date.now() - adminUserListCacheTime < ADMIN_USER_CACHE_TTL));
                if (!forceRefresh) {
                    users = adminUserListCache;
                } else {
                    const requester = encodeURIComponent(String(myEmail || "").trim().toLowerCase());
                    const res = await fetch(`/api/admin/users?requester=${requester}`);
                    if (!res.ok) {
                        // Fallback: generische User-Liste (kann unvollständig sein)
                        let snapshot = await db.collection("users").get();
                        snapshot.forEach(doc => {
                            users.push({ id: doc.id, email: doc.id, ...doc.data() });
                        });
                    } else {
                        const list = await res.json();
                        users = (Array.isArray(list) ? list : []).map(u => ({
                            id: u.email,
                            email: u.email,
                            ...u
                        }));
                    }
                    adminUserListCache = users;
                    adminUserListCacheTime = Date.now();
                }

                if (renderSeq !== _adminUserListSeq) return;
                if (!container.__wopAdminUsersBound) {
                    container.__wopAdminUsersBound = true;
                    container.addEventListener("click", (ev) => {
                        const btn = ev.target && ev.target.closest ? ev.target.closest("[data-adm-act]") : null;
                        if (!btn) return;
                        const act = btn.getAttribute("data-adm-act");
                        const email = btn.getAttribute("data-email") || "";
                        const lobby = btn.getAttribute("data-lobby") || "";
                        if (act === "spectate" && lobby) joinLobbyAsSpectator(lobby);
                        else if (act === "unban" && email) adminUnbanUser(email);
                        else if (act === "warn" && email) adminWarnUser(email);
                        else if (act === "ban" && email) adminBanUser(email);
                        else if (act === "grant-xp" && email) adminGrantXp(email);
                        else if (act === "delete" && email) deleteUser(email);
                    });
                    container.addEventListener("change", (ev) => {
                        const sel = ev.target && ev.target.closest ? ev.target.closest("select[data-adm-role]") : null;
                        if (!sel) return;
                        const email = sel.getAttribute("data-adm-role") || "";
                        if (email) changeUserRole(email, sel.value);
                    });
                }

                const rows = [];
                users.forEach(u => {
                    let email = String(u.id || u.email || "").trim().toLowerCase();
                    let isMaster = isMasterAccount(email) || String(u.role || "").toLowerCase() === "master";
                    let maskedMail = maskEmail(email);
                    const displayRole = isMaster ? "master" : (u.role || "user");
                    const roleLabel = currentLang === "de" ? "Rolle: " : "Role: ";
                    const statusInfo = formatLastOnline(u.lastActive, u.isOnline, u.presenceStatus);
                    const lobbyCode = u.currentLobby ? String(u.currentLobby).toUpperCase() : "";
                    const lobbyText = lobbyCode ? ` · Lobby ${lobbyCode}` : "";
                    const statusHtml = statusInfo.isOnline
                        ? `${presenceBadgeHtml(statusInfo.presenceStatus)}<span style="color:#94a3b8;font-size:11px;">${escapeHtml(lobbyText)}</span>`
                        : `<span style="color:#888; font-size:11px;">○ ${escapeHtml(statusInfo.text)}</span>`;

                    const safeEmailAttr = escapeHtml(email);
                    let spectateBtnHtml = "";
                    if (lobbyCode && (myRole === "master" || myRole === "admin")) {
                        const safeLobbyAttr = escapeHtml(String(u.currentLobby || ""));
                        spectateBtnHtml = `<button type="button" class="btn-purple" style="padding:2px 6px; font-size:10px; margin-left:6px; background:#6200ea;" data-adm-act="spectate" data-lobby="${safeLobbyAttr}">👁️ ${currentLang === 'de' ? 'Zuschauen' : 'Spectate'}</button>`;
                    }

                    const tAdm = translations[currentLang] || translations.de || {};
                    const unverifiedBadge = (u.emailVerified === false)
                        ? ` <span style="background:#475569;color:#e2e8f0;padding:1px 6px;border-radius:4px;font-size:10px;">${currentLang === "de" ? "Unverifiziert" : currentLang === "nl" ? "Niet geverifieerd" : "Unverified"}</span>`
                        : "";
                    const bannedBadge = u.banned
                        ? ` <span style="background:#dc2626;color:#fff;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:bold;">${tAdm.adminBannedLabel || "GESPERRT"}</span>`
                        : "";
                    const warnBadge = (Number(u.warnCount) > 0)
                        ? ` <span style="background:#d97706;color:#fff;padding:1px 6px;border-radius:4px;font-size:10px;">${tAdm.adminWarnsLabel || "Verwarnungen"}: ${Number(u.warnCount)}</span>`
                        : "";
                    const sameIp = Array.isArray(u.sameIpAccounts) ? u.sameIpAccounts : [];
                    const sameLabel = u.sameIpLabel || sameIp.map(a => a.name || "").filter(Boolean).join(", ");
                    const sameIpDefault = currentLang === "de" ? "Selbe IP wie" : currentLang === "nl" ? "Zelfde IP als" : "Same IP as";
                    const sameIpHtml = sameIp.length
                        ? `<br><span style="color:#fbbf24;font-size:10px;">${tAdm.adminSameIpAs || sameIpDefault}: ${escapeHtml(sameLabel)}${sameIp.some(a => a.banned) ? " 🚫" : ""}</span>`
                        : "";
                    const userXpVal = Number(u.xp) || 0;
                    const xpLine = ` · <span style="color:#a78bfa;">⭐ ${userXpVal} XP</span>`;
                    const banReasonHtml = (u.banned && u.banReason)
                        ? `<br><span style="color:#fca5a5;font-size:10px;">🚫 ${tAdm.appealBanReason || "Bann-Grund:"} ${escapeHtml(u.banReason)}</span>`
                        : "";
                    let html = `<div style="background:rgba(255,255,255,0.05); padding:8px; border-radius:8px; margin-bottom:6px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-start; font-size:12px; gap:8px;">
                        <div style="flex:1 1 170px;min-width:0;overflow-wrap:anywhere;">
                            <b>${escapeHtml(u.name || 'Spieler')}</b> (${escapeHtml(maskedMail)}) ${unverifiedBadge}${bannedBadge}${warnBadge} ${spectateBtnHtml}<br>
                            <span style="color:#00bfff;">${roleLabel}${escapeHtml(displayRole)}</span>${xpLine} · ${statusHtml}${sameIpHtml}${banReasonHtml}
                        </div>`;
                    
                    const isFixedMaster = isMasterAccount(email);
                    let canModify = (
                        (myRole === "master" && !isFixedMaster) ||
                        (myRole === "admin" && !isMaster && u.role !== "admin")
                    );

                    const canModeration = (
                        (myRole === "master" && !isFixedMaster && email !== String(myEmail || "").toLowerCase()) ||
                        (myRole === "admin" && !isMaster && u.role !== "admin" && email !== String(myEmail || "").toLowerCase())
                    );
                    const tB = translations[currentLang] || translations.de || {};
                    let modBtns = "";
                    if (canModeration) {
                        if (u.banned) {
                            modBtns += `<button type="button" style="padding:2px 6px;font-size:10px;margin:2px;background:#16a34a;color:#fff;border:none;border-radius:4px;cursor:pointer;" data-adm-act="unban" data-email="${safeEmailAttr}">${escapeHtml(tB.adminUnbanBtn || "Entbannen")}</button>`;
                        } else {
                            modBtns += `<button type="button" style="padding:2px 6px;font-size:10px;margin:2px;background:#d97706;color:#fff;border:none;border-radius:4px;cursor:pointer;" data-adm-act="warn" data-email="${safeEmailAttr}">${escapeHtml(tB.adminWarnBtn || "Verwarnen")}</button>`;
                            modBtns += `<button type="button" style="padding:2px 6px;font-size:10px;margin:2px;background:#dc2626;color:#fff;border:none;border-radius:4px;cursor:pointer;" data-adm-act="ban" data-email="${safeEmailAttr}">${escapeHtml(tB.adminBanBtn || "Bannen")}</button>`;
                        }
                    }

                    if (canModify) {
                        const masterOption = (myRole === "master")
                            ? `<option value="master" ${displayRole==='master'?'selected':''}>Master</option>`
                            : "";
                        const xpGrantHtml = (myRole === "master")
                            ? `<div style="display:flex;gap:4px;align-items:center;margin-top:2px;">
                                <input type="number" id="xp-grant-${email.replace(/[^a-z0-9]/gi,'_')}" placeholder="XP" style="width:64px;padding:2px 4px;font-size:10px;border-radius:4px;border:1px solid rgba(255,255,255,0.2);background:rgba(0,0,0,0.35);color:#fff;" title="${currentLang==='de'?'XP vergeben (positiv/negativ)':currentLang==='nl'?'XP geven (positief/negatief)':'Grant XP (pos/neg)'}">
                                <button type="button" style="padding:2px 6px;font-size:10px;background:#7c3aed;color:#fff;border:none;border-radius:4px;cursor:pointer;" data-adm-act="grant-xp" data-email="${safeEmailAttr}">XP +</button>
                               </div>`
                            : "";
                        html += `<div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;max-width:100%;flex:0 1 auto;">
                            <div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:flex-end;">
                                <select data-adm-role="${safeEmailAttr}" style="padding:3px; font-size:11px; width:auto; margin:0;">
                                    <option value="user" ${displayRole==='user'?'selected':''}>User</option>
                                    <option value="moderator" ${displayRole==='moderator'?'selected':''}>Mod</option>
                                    <option value="admin" ${displayRole==='admin'?'selected':''}>Admin</option>
                                    ${masterOption}
                                </select>
                                <button type="button" class="btn-danger" style="padding:3px 6px; font-size:10px; margin:0;" data-adm-act="delete" data-email="${safeEmailAttr}">X</button>
                            </div>
                            ${xpGrantHtml}
                            <div style="display:flex;flex-wrap:wrap;justify-content:flex-end;">${modBtns}</div>
                        </div>`;
                    } else if (myRole === "master") {
                        const safeId = email.replace(/[^a-z0-9]/gi,'_');
                        html += `<div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;max-width:100%;flex:0 1 auto;">
                            <div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:flex-end;">
                                <input type="number" id="xp-grant-${safeId}" placeholder="XP" style="width:64px;padding:2px 4px;font-size:10px;border-radius:4px;border:1px solid rgba(255,255,255,0.2);background:rgba(0,0,0,0.35);color:#fff;">
                                <button type="button" style="padding:2px 6px;font-size:10px;background:#7c3aed;color:#fff;border:none;border-radius:4px;cursor:pointer;" data-adm-act="grant-xp" data-email="${safeEmailAttr}">XP +</button>
                            </div>
                            ${modBtns ? `<div style="display:flex;flex-wrap:wrap;justify-content:flex-end;">${modBtns}</div>` : (isMaster ? `<span style="color:#ff0055; font-weight:bold;">👑</span>` : "")}
                        </div>`;
                    } else if (isMaster) {
                        html += `<span style="color:#ff0055; font-weight:bold;">👑</span>`;
                    } else if (modBtns) {
                        html += `<div style="display:flex;flex-wrap:wrap;justify-content:flex-end;">${modBtns}</div>`;
                    } else {
                        html += `<span style="color:#888; font-size:10px;">-</span>`;
                    }

                    html += `</div>`;
                    rows.push(html);
                });
                container.innerHTML = rows.join("");
            } catch (e) {
                console.error("Fehler beim Abrufen der Benutzer:", e);
            }
        }

        async function renderAdminFeedbackList(useCache) {
            let container = document.getElementById("admin-feedback-list");
            if (!container) return;
            container.innerHTML = msg("msgLoadingFeedback", "Lade Feedback…", "Loading feedback…");
            try {
                let items = [];
                if (useCache && Array.isArray(adminFeedbackCache)) {
                    items = adminFeedbackCache;
                } else {
                    items = [];
                    // Primär REST/SQLite
                    try {
                        const res = await fetch("/api/admin/feedback?requester=" + encodeURIComponent(myEmail || ""));
                        if (res.ok) {
                            const data = await res.json();
                            items = Array.isArray(data) ? data : (data.feedback || data.items || []);
                        }
                    } catch (_) {}
                    // (Firebase-Fallback entfernt – nur noch SQLite/REST)
                    // Neueste zuerst
                    items.sort((a, b) => {
                        const ta = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : (a.createdAt || 0);
                        const tb = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : (b.createdAt || 0);
                        return String(tb || 0).localeCompare(String(ta || 0));
                    });
                    adminFeedbackCache = items;
                }

                const filtered = items.filter(fb => {
                    const t = String(fb.type || "improvement").toLowerCase();
                    if (t === "rating") return false; // eigene Admin-Seite
                    const st = String(fb.status || "open").toLowerCase();
                    if (adminFeedbackFilter === "bug") return t === "bug" && st !== "resolved";
                    if (adminFeedbackFilter === "improvement") return t !== "bug" && st !== "resolved";
                    if (adminFeedbackFilter === "open" || adminFeedbackFilter === "in_progress" || adminFeedbackFilter === "resolved") {
                        return st === adminFeedbackFilter;
                    }
                    return t === "bug" && st !== "resolved";
                });

                container.innerHTML = "";
                if (!items.length) {
                    container.innerHTML = `<span style="font-size:11px; color:#888;">${msg("msgNoFeedback", "Kein Feedback vorhanden.", "No feedback yet.")}</span>`;
                    return;
                }
                if (!filtered.length) {
                    container.innerHTML = `<span style="font-size:11px; color:#888;">${msg("msgNoFeedbackFilter", "Kein Feedback in diesem Filter.", "No feedback in this filter.")}</span>`;
                    return;
                }

                if (!container.__wopFbBound) {
                    container.__wopFbBound = true;
                    container.addEventListener("click", (ev) => {
                        const statusBtn = ev.target && ev.target.closest ? ev.target.closest("[data-fb-status]") : null;
                        if (statusBtn) {
                            ev.stopPropagation();
                            const id = statusBtn.getAttribute("data-fb-id") || "";
                            const st = statusBtn.getAttribute("data-fb-status") || "";
                            if (id && st) setAdminFeedbackStatus(id, st);
                            return;
                        }
                        const delBtn = ev.target && ev.target.closest ? ev.target.closest("[data-fb-delete]") : null;
                        if (delBtn) {
                            ev.stopPropagation();
                            const id = delBtn.getAttribute("data-fb-delete") || "";
                            if (id) deleteFeedback(id);
                            return;
                        }
                        const toggleBtn = ev.target && ev.target.closest ? ev.target.closest("[data-fb-toggle]") : null;
                        if (toggleBtn) {
                            ev.stopPropagation();
                            const id = toggleBtn.getAttribute("data-fb-toggle") || "";
                            if (id) toggleFeedbackDetail(id);
                            return;
                        }
                        const bugCard = ev.target && ev.target.closest ? ev.target.closest("[data-fb-card-toggle]") : null;
                        if (bugCard && !(ev.target && ev.target.closest && ev.target.closest("button"))) {
                            const id = bugCard.getAttribute("data-fb-card-toggle") || "";
                            if (id) toggleFeedbackDetail(id);
                        }
                    });
                }

                const deleteBtnText = currentLang === "de" ? "Löschen" : "Delete";
                const canManageStatus = myRole === "master" || myRole === "admin";
                filtered.forEach(fb => {
                    const rawDocId = String(fb.id || "");
                    const safeDomId = rawDocId.replace(/[^a-zA-Z0-9_-]/g, "_");
                    const safeDocAttr = escapeHtml(rawDocId);
                    const isBug = String(fb.type || "").toLowerCase() === "bug";
                    const typeColor = isBug ? "#ff3300" : "#00bfff";
                    const typeLabel = isBug
                        ? "Bug"
                        : (currentLang === "de" ? "Vorschlag / Verbesserung" : "Suggestion / Improvement");
                    const statusVal = ["open", "in_progress", "resolved"].includes(String(fb.status || "").toLowerCase())
                        ? String(fb.status).toLowerCase()
                        : "open";
                    const statusLabel = getFeedbackStatusLabel(statusVal);
                    const displayMail = escapeHtml(fb.emailMasked || maskEmail(fb.email || ""));
                    const safeAuthor = escapeHtml(fb.author || fb.name || "—");
                    const safeText = escapeHtml(fb.text || "");
                    const canDelete = canManageStatus;
                    const errorCode = escapeHtml(fb.errorCode || "");
                    let analysis = escapeHtml(fb.analysis || "");
                    let metaObj = {};
                    try {
                        if (fb.meta) metaObj = typeof fb.meta === "string" ? JSON.parse(fb.meta) : (fb.meta || {});
                    } catch (e) { metaObj = {}; }
                    if (isBug && !errorCode) {
                        const live = analyzeBugReport(fb.text || "", metaObj.runtimeError || null);
                        if (!analysis) analysis = escapeHtml(live.analysis || "");
                    }
                    const displayCode = fb.errorCode || (isBug ? (analyzeBugReport(fb.text || "", null).errorCode) : "");
                    const safeCode = escapeHtml(displayCode || "");
                    const rt = metaObj.runtimeError || null;
                    const rtHtml = rt && rt.message
                        ? `<div style="margin-top:6px;padding:6px;background:rgba(255,50,50,0.12);border-radius:6px;font-size:11px;color:#fecaca;">
                                <b>${currentLang === "de" ? "Laufzeitfehler" : "Runtime error"}:</b> ${escapeHtml(rt.message)}<br>
                                ${rt.source ? `<span style="color:#fca5a5;">${escapeHtml(rt.source)}${rt.line ? ":" + escapeHtml(rt.line) : ""}</span>` : ""}
                                ${rt.stack ? `<pre style="white-space:pre-wrap;font-size:10px;margin:4px 0 0;color:#fda4af;max-height:120px;overflow:auto;">${escapeHtml(rt.stack)}</pre>` : ""}
                           </div>`
                        : "";

                    const ceList = Array.isArray(metaObj.consoleErrors) ? metaObj.consoleErrors : [];
                    const ceHtml = ceList.length
                        ? `<div style="margin-top:6px;padding:6px;background:rgba(239,68,68,0.12);border-radius:6px;font-size:11px;color:#fca5a5;">
                                <b>${currentLang === "de" ? "Konsolenfehler (Console Errors)" : "Console Errors"} (${ceList.length}):</b>
                                <div style="margin-top:4px;display:flex;flex-direction:column;gap:4px;">
                                    ${ceList.map(e => `
                                        <div style="background:rgba(0,0,0,0.3);padding:4px 6px;border-radius:4px;">
                                            <span style="opacity:0.75;font-size:10px;">[${escapeHtml(formatErrorAt(e.at || e.timestamp))}]</span>
                                            <span style="font-weight:600;color:#fecaca;"> ${escapeHtml(e.message || '')}</span>
                                            ${e.stack ? `<pre style="white-space:pre-wrap;font-size:9px;margin:2px 0 0;color:#fda4af;max-height:80px;overflow:auto;">${escapeHtml(e.stack)}</pre>` : ""}
                                        </div>
                                    `).join('')}
                                </div>
                           </div>`
                        : "";

                    const seList = Array.isArray(metaObj.serverErrors) ? metaObj.serverErrors : [];
                    const seHtml = seList.length
                        ? `<div style="margin-top:6px;padding:6px;background:rgba(245,158,11,0.15);border-radius:6px;font-size:11px;color:#fde047;">
                                <b>${currentLang === "de" ? "Serverfehler (Server Errors)" : "Server Errors"} (${seList.length}):</b>
                                <div style="margin-top:4px;display:flex;flex-direction:column;gap:4px;">
                                    ${seList.map(e => `
                                        <div style="background:rgba(0,0,0,0.3);padding:4px 6px;border-radius:4px;">
                                            <span style="opacity:0.75;font-size:10px;">[${escapeHtml(formatErrorAt(e.at || e.timestamp))}]</span>
                                            <span style="font-weight:700;color:#facc15;">${e.status ? 'HTTP ' + escapeHtml(e.status) : 'Netzwerk'}:</span>
                                            <span style="color:#fef08a;"> ${escapeHtml(e.url || '')}</span>
                                            <div style="color:#fed7aa;font-size:10px;margin-top:2px;">${escapeHtml(e.error || '')}</div>
                                            ${e.stack ? `<pre style="white-space:pre-wrap;font-size:9px;margin:2px 0 0;color:#fed7aa;max-height:80px;overflow:auto;">${escapeHtml(e.stack)}</pre>` : ""}
                                        </div>
                                    `).join('')}
                                </div>
                           </div>`
                        : "";

                    const metaHtml = isBug
                        ? `<div style="margin-top:6px;font-size:11px;color:#cbd5e1;line-height:1.45;">
                                <div><b>${currentLang === "de" ? "Analyse" : "Analysis"}:</b> ${analysis || "—"}</div>
                                ${metaObj.area ? `<div><b>${currentLang === "de" ? "Bereich" : "Area"}:</b> ${escapeHtml(metaObj.area)}</div>` : ""}
                                ${metaObj.url ? `<div><b>URL:</b> ${escapeHtml(metaObj.url)}</div>` : ""}
                                ${metaObj.lobby ? `<div><b>Lobby:</b> ${escapeHtml(metaObj.lobby)}</div>` : ""}
                                ${metaObj.userAgent ? `<div style="opacity:0.75;word-break:break-all;"><b>UA:</b> ${escapeHtml(String(metaObj.userAgent).slice(0, 120))}…</div>` : ""}
                                ${rtHtml}
                                ${ceHtml}
                                ${seHtml}
                           </div>`
                        : "";

                    const statusActionsHtml = canManageStatus
                        ? `<div class="fb-status-actions">
                                <button type="button" class="fb-status-btn ${statusVal === "open" ? "active-open" : ""}" data-fb-id="${safeDocAttr}" data-fb-status="open">${msg("fbMarkOpen", "Offen", "Open")}</button>
                                <button type="button" class="fb-status-btn ${statusVal === "in_progress" ? "active-in_progress" : ""}" data-fb-id="${safeDocAttr}" data-fb-status="in_progress">${msg("fbMarkInProgress", "🛠️ In Bearbeitung", "🛠️ In Progress")}</button>
                                <button type="button" class="fb-status-btn ${statusVal === "resolved" ? "active-resolved" : ""}" data-fb-id="${safeDocAttr}" data-fb-status="resolved">${msg("fbMarkResolved", "✅ Erledigt", "✅ Resolved")}</button>
                           </div>`
                        : "";

                    container.innerHTML += `<div style="background:rgba(255,255,255,0.05); padding:8px; border-radius:8px; margin-bottom:6px; font-size:12px; border-left:4px solid ${typeColor}; cursor:${isBug ? "pointer" : "default"};" ${isBug ? `data-fb-card-toggle="${safeDomId}"` : ""}>
                        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap;">
                            <div>
                                <b>${safeAuthor}</b> (${displayMail}) – <span style="color:${typeColor}; font-weight:bold;">${typeLabel}</span>
                                <span class="fb-status-badge fb-status-${statusVal}" style="margin-left:6px;">${escapeHtml(statusLabel)}</span>
                                ${isBug && safeCode ? `<span style="display:inline-block;margin-left:6px;padding:2px 6px;border-radius:6px;background:rgba(255,80,80,0.2);color:#ff8a80;font-size:10px;font-weight:700;">${safeCode}</span>` : ""}
                            </div>
                            <div style="display:flex;gap:4px;flex-wrap:wrap;">
                                ${isBug ? `<button type="button" id="fb-toggle-${safeDomId}" class="btn-blue" style="padding:2px 8px;font-size:10px;margin:0;width:auto;" data-fb-toggle="${safeDomId}">${currentLang === "de" ? "▼ Details / Analyse" : "▼ Details / Analysis"}</button>` : ""}
                                ${canDelete ? `<button type="button" class="btn-danger" style="padding:2px 6px; font-size:10px; margin:0;width:auto;" data-fb-delete="${safeDocAttr}">${deleteBtnText}</button>` : ""}
                            </div>
                        </div>
                        <div style="margin-top:4px; color:#fff;">${safeText}</div>
                        ${statusActionsHtml}
                        ${isBug ? `<div id="fb-detail-${safeDomId}" class="hidden" style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);">${metaHtml}</div>` : ""}
                    </div>`;
                });
            } catch (e) {
                console.error("Feedback load error:", e);
                container.innerHTML = `<span style="font-size:11px; color:#f87171;">${msg("msgErrorLoad", "Laden fehlgeschlagen.", "Could not load.")}</span>`;
            }
        }

        async function setAdminFeedbackStatus(id, nextStatus) {
            if (!isAdminOrMaster()) {
                alert(msg("msgNoPermission", "Keine Berechtigung.", "No permission."));
                return;
            }
            try {
                const res = await fetch("/api/admin/feedback/" + encodeURIComponent(String(id)) + "/status", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ requester: myEmail, status: nextStatus })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data.success) {
                    alert(data.error || msg("adminActionError", "Aktion fehlgeschlagen.", "Action failed."));
                    return;
                }
                if (Array.isArray(adminFeedbackCache)) {
                    const idx = adminFeedbackCache.findIndex(x => String(x.id) === String(id));
                    if (idx >= 0) {
                        adminFeedbackCache[idx] = {
                            ...adminFeedbackCache[idx],
                            ...(data.item && typeof data.item === "object" ? data.item : {}),
                            status: (data.item && data.item.status) || nextStatus
                        };
                    }
                }
                renderAdminFeedbackList(true);
                showToast(msg("fbStatusUpdatedToast", "Feedback-Status aktualisiert.", "Feedback status updated."));
            } catch (e) {
                console.warn("setAdminFeedbackStatus:", e);
                alert(msg("adminActionError", "Aktion fehlgeschlagen.", "Action failed."));
            }
        }
        window.setAdminFeedbackStatus = setAdminFeedbackStatus;

        async function changeUserRole(email, newRole) {
            if (myRole !== "master" && myRole !== "admin") {
                alert(currentLang === "de" ? "Keine Berechtigung." : "No permission.");
                return;
            }
            const clean = String(email || "").trim().toLowerCase();
            const role = String(newRole || "").trim().toLowerCase();
            // Feste Master-Accounts (MASTER_EMAILS) sind unveränderlich
            if (isMasterAccount(clean)) {
                alert(currentLang === "de"
                    ? "Feste Master-Accounts können nicht geändert werden."
                    : "Fixed master accounts cannot be changed.");
                return;
            }
            // master-Rolle darf nur der Master vergeben/entziehen
            const allowedRoles = ["user", "moderator", "admin"];
            if (myRole === "master") allowedRoles.push("master");
            if (!allowedRoles.includes(role)) {
                alert(currentLang === "de"
                    ? "Diese Rolle darfst du nicht vergeben."
                    : "You are not allowed to assign this role.");
                return;
            }
            if (role === "master" && myRole !== "master") {
                alert(currentLang === "de"
                    ? "Nur ein Master darf die Master-Rolle vergeben."
                    : "Only a master can assign the master role.");
                return;
            }
            const requester = String(myEmail || "").trim().toLowerCase();
            if (!requester) {
                alert(currentLang === "de" ? "Nicht eingeloggt." : "Not logged in.");
                return;
            }
            adminUserListCache = null;
            adminUserListCacheTime = 0;
            let ok = false;
            let errMsg = "";
            try {
                const res = await fetch("/api/admin/user/role", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ requester, email: clean, role })
                });
                if (res.ok) {
                    ok = true;
                } else {
                    let body = {};
                    try { body = await res.json(); } catch (e) {}
                    errMsg = body.error || ("HTTP " + res.status);
                    try {
                        await db.collection("users").doc(clean).update({ role });
                        ok = true;
                        errMsg = "";
                    } catch (e2) {
                        errMsg = errMsg || (e2 && e2.message) || "Update failed";
                    }
                }
            } catch (e) {
                try {
                    await db.collection("users").doc(clean).update({ role });
                    ok = true;
                } catch (e2) {
                    errMsg = (e2 && e2.message) || (e && e.message) || "Network error";
                }
            }
            if (!ok) {
                alert((currentLang === "de" ? "Rolle konnte nicht geändert werden: " : "Could not change role: ") + errMsg);
                renderAdminUserList();
                return;
            }
            if (typeof showAppNotification === "function") {
                try {
                    showAppNotification(
                        currentLang === "de" ? "Rolle aktualisiert" : "Role updated",
                        clean + " → " + role
                    );
                } catch (e) {}
            }
            renderAdminUserList();
        }
        window.changeUserRole = changeUserRole;

        async function deleteUser(email) {
            if (myRole !== "master" && myRole !== "admin") return;
            const clean = String(email || "").trim().toLowerCase();
            if (isMasterAccount(clean)) {
                alert(currentLang === "de"
                    ? "Feste Master-Accounts können nicht gelöscht werden."
                    : "Fixed master accounts cannot be deleted.");
                return;
            }
            const confirmMsg = translations[currentLang]?.alertDeleteAdminConfirm || (currentLang === "de" ? "Diesen Benutzer wirklich löschen?" : "Really delete this user?");
            if (!await customConfirm(confirmMsg)) return;
            adminUserListCache = null;
            adminUserListCacheTime = 0;
            try {
                const requester = String(myEmail || localStorage.getItem("wop_user_email_v6") || "").trim().toLowerCase();
                const res = await fetch("/api/admin/user", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ requester, email: clean })
                });
                if (!res.ok) {
                    let errMsg = "HTTP " + res.status;
                    try {
                        const body = await res.json();
                        if (body && body.error) errMsg = body.error;
                    } catch (_) {}
                    throw new Error(errMsg);
                }
                if (typeof showAppNotification === "function") {
                    try {
                        showAppNotification(
                            currentLang === "de" ? "Benutzer gelöscht" : "User deleted",
                            clean
                        );
                    } catch (_) {}
                }
                renderAdminUserList();
            } catch (e) {
                console.error("deleteUser:", e);
                alert((currentLang === "de" ? "Löschen fehlgeschlagen: " : "Could not delete: ") + (e.message || ""));
                renderAdminUserList();
            }
        }
        window.deleteUser = deleteUser;

        /** Eigenes Konto löschen – nur der eingeloggte User selbst, mit Bestätigung */
        async function deleteOwnAccount() {
            if (!myEmail) {
                alert(msg("msgNotLoggedIn", "Bitte zuerst einloggen.", "Please log in first."));
                return;
            }
            // Master-Account darf sich nicht selbst löschen (Sicherheit)
            if (isMasterAccount(myEmail)) {
                alert(currentLang === "de"
                    ? "Der Master-Account kann nicht gelöscht werden."
                    : "The master account cannot be deleted.");
                return;
            }
            const confirmMsg = translations[currentLang]?.alertDeleteOwnConfirm
                || (currentLang === "de"
                    ? "Möchtest du dein Konto wirklich unwiderruflich löschen?\n\nAlle deine Daten werden gelöscht. Diese Aktion kann nicht rückgängig gemacht werden."
                    : "Do you really want to permanently delete your account?\n\nAll your data will be deleted. This action cannot be undone.");
            if (!await customConfirm(confirmMsg)) return;

            // Zweite Bestätigung für zusätzliche Sicherheit
            const confirm2 = currentLang === "de"
                ? "Letzte Bestätigung: Konto endgültig löschen?"
                : "Final confirmation: permanently delete account?";
            if (!await customConfirm(confirm2)) return;

            try {
                if (activeLobbyCode && typeof _doLeaveLobbyCleanup === "function") {
                    try { _doLeaveLobbyCleanup(); } catch (_) {}
                }
                // Online-Status beenden & Listener stoppen
                stopOnlineHeartbeat();
                await updateOnlineStatus(false);
                if (inviteUnsubscribe) {
                    try { inviteUnsubscribe(); } catch (e) {}
                    inviteUnsubscribe = null;
                }
                if (friendReqUnsubscribe) {
                    try { friendReqUnsubscribe(); } catch (e) {}
                    friendReqUnsubscribe = null;
                }

                // Eigenes User-Dokument löschen
                await db.collection("users").doc(myEmail).delete();

                // Lokale Session, Backup & Lobby-Caches vollständig bereinigen
                const deletedEmail = String(myEmail || "").trim().toLowerCase();
                try { clearSavedLobbySession(); } catch (_) {}
                try {
                    localStorage.removeItem("wop_user_email_v6");
                    localStorage.removeItem("wop_user_name_v6");
                    localStorage.removeItem(PROGRESS_BACKUP_KEY);
                    localStorage.removeItem("wop_equipped_accessory");
                    if (deletedEmail) {
                        localStorage.removeItem(`wop_recap_seen_month_${deletedEmail}`);
                        localStorage.removeItem(`wop_recap_seen_year_${deletedEmail}`);
                    }
                    Object.keys(localStorage).forEach(k => {
                        if (k.startsWith("wop_lobby_chat_v1_")) localStorage.removeItem(k);
                    });
                    Object.keys(sessionStorage).forEach(k => {
                        if (k.startsWith("wop_lobby_chat_v1_")) sessionStorage.removeItem(k);
                    });
                } catch (_) {}
                userDataHydrated = false;
                myEmail = "";
                myName = "";
                myRole = "user";
                myFriends = [];
                userXP = 0;
                userCoins = 50;
                monthlyCoins = 0;
                monthlyCoinsMonth = "";
                bestMonthlyCoins = 0;
                bestMonthlyMonth = "";
                userStreak = 0;
                gameStreak = 0;
                lastLoginDate = "";
                jokersUsedSkip = 0;
                jokersUsedForce = 0;
                userLevel = 1;
                equippedAccessory = "";
                unlockedItems = [];
                unlockedThemes = [];
                unlockedBadges = [];
                unlockedEmotes = [];
                totalPlaySeconds = 0;
                playSessionCount = 0;
                truthCount = 0;
                dareCount = 0;
                jokerSkipCount = 0;
                jokerForceCount = 0;
                avatarEmote = "😊";

                document.getElementById("account-modal")?.classList.add("hidden");
                document.getElementById("profile-modal")?.classList.add("hidden");
                document.getElementById("auth-modal")?.classList.remove("hidden");
                document.getElementById("setup")?.classList.add("hidden");
                try {
                    document.documentElement.classList.remove("wop-authed");
                    document.body.classList.remove("wop-authed");
                } catch (_) {}

                alert(translations[currentLang]?.alertDeleteOwnSuccess
                    || (currentLang === "de" ? "Dein Konto wurde erfolgreich gelöscht." : "Your account has been successfully deleted."));
            } catch (e) {
                console.error("deleteOwnAccount:", e);
                alert(translations[currentLang]?.alertDeleteOwnError
                    || (currentLang === "de" ? "Fehler beim Löschen des Kontos." : "Error deleting the account."));
            }
        }

        async function deleteFeedback(docId) {
            try {
                const res = await fetch(
                    "/api/admin/feedback/" + encodeURIComponent(docId)
                    + "?requester=" + encodeURIComponent(myEmail || ""),
                    { method: "DELETE" }
                );
                if (!res.ok) throw new Error("HTTP " + res.status);
            } catch (e) {
                console.warn("deleteFeedback:", e);
                alert(currentLang === "de" ? "Löschen fehlgeschlagen." : "Could not delete.");
                return;
            }
            adminFeedbackCache = null;
            try { renderAdminFeedbackList(false); } catch (_) {}
            try { renderAdminRatingsList(); } catch (_) {}
        }

        
// ==============================================================================

        // ==============================================================================
        // Admin-Bewerbungen (Bewerbungsverfahren)
        // ==============================================================================
        
        function updateAdminApplyButtonVisibility() {
            const btn = document.getElementById("ui-btn-admin-apply");
            if (!btn) return;
            const loggedIn = !!myEmail;
            const role = String((typeof myRole !== "undefined" ? myRole : window.currentUserRole) || "").toLowerCase();
            const isStaff = role === "admin" || role === "master" || (typeof isMasterAccount === "function" && isMasterAccount(myEmail));
            btn.style.display = (loggedIn && !isStaff) ? "" : "none";
            const lbl = document.getElementById("ui-btn-admin-apply-label");
            const t = translations[currentLang] || translations.de;
            if (lbl) lbl.textContent = (t.adminApplyBtn || "Als Admin bewerben").replace(/^📋\s*/, "");
            const tab = document.getElementById("ui-admin-tab-applications");
            if (tab) tab.innerText = t.adminTabApplications || tab.innerText;
        }
        window.updateAdminApplyButtonVisibility = updateAdminApplyButtonVisibility;

function openAdminApplyModal() {
            if (!myEmail) {
                alert(msg("msgLoginFirst", "Bitte zuerst einloggen.", "Please log in first."));
                return;
            }
            const role = String((window.currentUserRole || "") || "").toLowerCase();
            if (role === "admin" || role === "master" || isMasterAccount(myEmail)) {
                alert(currentLang === "de" ? "Du bist bereits Admin/Master." : "You are already Admin/Master.");
                return;
            }
            ["aa-q1","aa-q2","aa-q3","aa-q4","aa-q5"].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = "";
            });
            const cb = document.getElementById("aa-q6");
            if (cb) cb.checked = false;
            // i18n labels
            const t = translations[currentLang] || translations.de;
            const set = (id, key, fallback) => {
                const el = document.getElementById(id);
                if (el) el.textContent = t[key] || fallback;
            };
            set("ui-admin-apply-title", "adminApplyTitle", "📋 Als Admin bewerben");
            set("ui-admin-apply-desc", "adminApplyDesc", "Beantworte die Fragen.");
            set("ui-aa-q1", "aaQ1", "1. Warum möchtest du Admin werden?");
            set("ui-aa-q2", "aaQ2", "2. Seit wann spielst du aktiv?");
            set("ui-aa-q3", "aaQ3", "3. Moderationserfahrung?");
            set("ui-aa-q4", "aaQ4", "4. Umgang mit toxischen Spielern?");
            set("ui-aa-q5", "aaQ5", "5. Verfügbarkeit?");
            set("ui-aa-q6", "aaQ6", "Regeln akzeptieren");
            const sub = document.getElementById("ui-admin-apply-submit");
            if (sub) sub.textContent = t.adminApplyBtn || "Bewerbung absenden";
            const can = document.getElementById("ui-admin-apply-cancel");
            if (can) can.textContent = currentLang === "de" ? "Abbrechen" : (currentLang === "nl" ? "Annuleren" : "Cancel");
            document.getElementById("admin-apply-modal")?.classList.remove("hidden");
        }
        window.openAdminApplyModal = openAdminApplyModal;

        function closeAdminApplyModal() {
            document.getElementById("admin-apply-modal")?.classList.add("hidden");
        }
        window.closeAdminApplyModal = closeAdminApplyModal;

        async function submitAdminApplication() {
            const t = translations[currentLang] || translations.de;
            const q1 = (document.getElementById("aa-q1")?.value || "").trim();
            const q2 = (document.getElementById("aa-q2")?.value || "").trim();
            const q3 = (document.getElementById("aa-q3")?.value || "").trim();
            const q4 = (document.getElementById("aa-q4")?.value || "").trim();
            const q5 = (document.getElementById("aa-q5")?.value || "").trim();
            const q6 = !!document.getElementById("aa-q6")?.checked;
            if (!q1 || !q2 || !q3 || !q4 || !q5 || !q6) {
                alert(t.adminApplyNeedAnswers || "Bitte alle Fragen beantworten und die Regeln akzeptieren.");
                return;
            }
            if (!myEmail) {
                alert(msg("msgLoginFirst", "Bitte zuerst einloggen.", "Please log in first."));
                return;
            }
            try {
                const res = await fetch("/api/admin/applications", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: myEmail,
                        name: myName || "",
                        answers: {
                            motivation: q1,
                            experience: q2,
                            moderation: q3,
                            toxicHandling: q4,
                            availability: q5,
                            rulesAccepted: true
                        }
                    })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    alert(data.error || t.adminApplyFail || "Bewerbung fehlgeschlagen.");
                    return;
                }
                closeAdminApplyModal();
                alert(t.adminApplySuccess || "Bewerbung eingereicht.");
            } catch (e) {
                console.warn(e);
                alert(t.adminApplyFail || "Bewerbung fehlgeschlagen.");
            }
        }
        window.submitAdminApplication = submitAdminApplication;

        async function renderAdminApplicationsList() {
            const container = document.getElementById("admin-applications-list");
            if (!container) return;
            const t = translations[currentLang] || translations.de;
            container.innerHTML = msg("msgLoadingFeedback", "Lade…", "Loading…");
            try {
                const res = await fetch("/api/admin/applications?requester=" + encodeURIComponent(myEmail || "") + "&status=open");
                if (!res.ok) throw new Error("HTTP " + res.status);
                const data = await res.json();
                const items = data.applications || [];
                if (!items.length) {
                    container.innerHTML = `<span style="font-size:11px;color:#888;">${t.adminAppNoOpen || "Keine offenen Bewerbungen."}</span>`;
                    return;
                }
                const rows = items.map(app => {
                    const answers = app.answers || {};
                    const votes = app.votes || [];
                    const remaining = app.remainingMs != null
                        ? Math.ceil(app.remainingMs / (60 * 60 * 1000)) + "h"
                        : "?";
                    const staffCount = app.staffCount != null ? app.staffCount : "?";
                    const voteCount = app.voteCount != null ? app.voteCount : votes.length;
                    const myVoted = app.iVoted === true || votes.some(v => String(v.voterEmail || "").toLowerCase() === String(myEmail || "").toLowerCase());
                    const voteHtml = myVoted
                        ? `<span style="color:#8f8;">✓ ${currentLang === "de" ? "Du hast abgestimmt" : "You voted"}${app.myVote ? " (" + String(app.myVote).replace(/</g,"") + ")" : ""}</span>`
                        : `<button type="button" class="btn-primary" style="font-size:11px;padding:4px 8px;" onclick="voteAdminApplication(${app.id},'approve')">${t.adminAppApprove || "Annehmen"}</button>
                           <button type="button" class="btn-secondary" style="font-size:11px;padding:4px 8px;" onclick="voteAdminApplication(${app.id},'reject')">${t.adminAppReject || "Ablehnen"}</button>`;
                    const ansLines = [
                        ["Motivation", answers.motivation],
                        ["Erfahrung", answers.experience],
                        ["Moderation", answers.moderation],
                        ["Toxisch", answers.toxicHandling],
                        ["Verfügbarkeit", answers.availability]
                    ].map(([k, v]) => v ? `<div style="margin:2px 0;"><b>${k}:</b> ${String(v).replace(/</g,"&lt;")}</div>` : "").join("");
                    const progressHint = currentLang === "de"
                        ? `${voteCount}/${staffCount} abgestimmt · Entscheidung wenn alle gestimmt haben oder Frist abläuft`
                        : `${voteCount}/${staffCount} voted · resolves when all voted or deadline ends`;
                    return `<div class="admin-list-item" style="border:1px solid #444;border-radius:8px;padding:10px;margin-bottom:8px;">
                        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                            <strong>${String(app.name || "—").replace(/</g,"&lt;")}</strong>
                            <span style="font-size:11px;color:#aaa;">⏱ ${remaining}</span>
                        </div>
                        <div style="font-size:11px;color:#aaa;margin:4px 0;">${progressHint}</div>
                        <div style="font-size:12px;margin:6px 0;">${ansLines}</div>
                        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">${voteHtml}</div>
                    </div>`;
                });
                container.innerHTML = rows.join("");
            } catch (e) {
                console.warn(e);
                container.innerHTML = `<span style="color:#f88;">Fehler beim Laden</span>`;
            }
        }
        window.renderAdminApplicationsList = renderAdminApplicationsList;

        async function voteAdminApplication(applicationId, vote) {
            try {
                const res = await fetch("/api/admin/applications/vote", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        requester: myEmail,
                        applicationId,
                        vote
                    })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    alert(data.error || "Abstimmung fehlgeschlagen.");
                    return;
                }
                if (data.resolved === "approve") {
                    alert(currentLang === "de" ? "Bewerbung angenommen – Rolle Admin vergeben." : "Application approved – Admin role granted.");
                } else if (data.resolved === "reject") {
                    alert(currentLang === "de" ? "Bewerbung abgelehnt." : "Application rejected.");
                } else {
                    const sc = data.staffCount != null ? data.staffCount : "?";
                    const vc = (data.application && data.application.voteCount) != null ? data.application.voteCount : "?";
                    alert(currentLang === "de"
                        ? ("Stimme gespeichert. Entscheidung erst wenn alle Admins/Masters abgestimmt haben (" + vc + "/" + sc + ") oder die 3-Tage-Frist abläuft.")
                        : ("Vote saved. Decision when all Admins/Masters have voted (" + vc + "/" + sc + ") or the 3-day deadline ends."));
                }
                try { renderAdminApplicationsList(); } catch (_) {}
            } catch (e) {
                console.warn(e);
                alert("Abstimmung fehlgeschlagen.");
            }
        }
        window.voteAdminApplication = voteAdminApplication;


        // 11. FREUNDESLISTE & FREUNDSCHAFTSANFRAGEN
// ==============================================================================
        let myFriends = [];          // Array of friend emails
        let myFriendRequests = [];   // Incoming: [{fromEmail, fromName, id}]
        let currentLbTab = "global";
        let currentLbMetric = "total"; // "total" | "monthly" | "level"
        let friendReqUnsubscribe = null;

        async function loadFriendsData() {
            if (!myEmail) return;
            try {
                const doc = await db.collection("users").doc(myEmail).get();
                if (doc.exists) {
                    const data = doc.data() || {};
                    // E-Mails normalisieren (lowercase), damit Vergleiche und Lookups stabil sind
                    const raw = Array.isArray(data.friends) ? data.friends : [];
                    myFriends = [...new Set(raw.map(e => String(e || "").trim().toLowerCase()).filter(Boolean))];
                }
                await loadFriendRequests();
                updateFriendRequestBadge();
            } catch (e) {
                console.error("Freunde laden fehlgeschlagen:", e);
            }
        }

        const _seenFriendReqIds = new Set();

        async function loadFriendRequests() {
            if (!myEmail) return;
            try {
                const snap = await db.collection("friendRequests")
                    .where("toEmail", "==", myEmail)
                    .get();
                myFriendRequests = [];
                snap.forEach(doc => {
                    const d = doc.data() || {};
                    if (doc.id != null) _seenFriendReqIds.add(String(doc.id));
                    myFriendRequests.push({
                        id: doc.id,
                        fromEmail: d.fromEmail || "",
                        fromName: d.fromName || "Spieler"
                    });
                });
                updateFriendRequestBadge();
            } catch (e) {
                console.error("Anfragen laden:", e);
            }
        }

        function updateFriendRequestBadge() {
            const n = myFriendRequests.length;
            // Badge im Freunde-Modal (Tab „Anfragen“)
            const badge = document.getElementById("friend-req-badge");
            if (badge) {
                if (n > 0) {
                    badge.style.display = "inline";
                    badge.innerText = String(n);
                } else {
                    badge.style.display = "none";
                }
            }
            // Badge am HUD-Button „Freunde“ (sichtbar bevor man den Modal öffnet)
            const hudBadge = document.getElementById("hud-friend-req-badge");
            if (hudBadge) {
                if (n > 0) {
                    hudBadge.style.display = "inline";
                    hudBadge.innerText = String(n);
                } else {
                    hudBadge.style.display = "none";
                }
            }
        }

        function listenForFriendRequests() {
            if (!myEmail) return;
            if (friendReqUnsubscribe) {
                try { friendReqUnsubscribe(); } catch(e) {}
                friendReqUnsubscribe = null;
            }
            friendReqUnsubscribe = db.collection("friendRequests")
                .where("toEmail", "==", myEmail)
                .onSnapshot(snap => {
                    myFriendRequests = [];
                    const newRequests = [];
                    snap.forEach(doc => {
                        const d = doc.data() || {};
                        const reqId = doc.id != null ? String(doc.id) : "";
                        if (reqId && !_seenFriendReqIds.has(reqId)) {
                            _seenFriendReqIds.add(reqId);
                            newRequests.push({ id: reqId, fromEmail: d.fromEmail || "", fromName: d.fromName || "Spieler" });
                        }
                        myFriendRequests.push({
                            id: doc.id,
                            fromEmail: d.fromEmail || "",
                            fromName: d.fromName || "Spieler"
                        });
                    });
                    updateFriendRequestBadge();
                    if (newRequests.length && isAppOutsideForeground() && typeof showAppNotification === "function") {
                        const de = currentLang === "de";
                        const latest = newRequests[newRequests.length - 1];
                        showAppNotification(
                            de ? "👥 Neue Freundschaftsanfrage" : "👥 New Friend Request",
                            de
                                ? `${latest.fromName || "Ein Spieler"} möchte dich als Freund hinzufügen.`
                                : `${latest.fromName || "A player"} wants to add you as a friend.`,
                            {
                                tag: `friend-req-${latest.id || String(latest.fromEmail || "").toLowerCase()}`,
                                type: "friend_request",
                                fromEmail: latest.fromEmail,
                                fromName: latest.fromName
                            }
                        );
                    }
                    // refresh panel if open
                    const panel = document.getElementById("friends-requests-panel");
                    if (panel && !panel.classList.contains("hidden")) {
                        renderFriendRequests();
                    }
                }, err => console.error("Friend request listener:", err));
        }



        // --- Privatnachrichten (auch ohne Lobby) – Collection: directMessages ---
        let dmUnsubscribe = null;
        let dmTargetEmail = "";
        let dmTargetName = "";
        let dmThreadCache = [];
        let dmSeenIds = new Set();
        let dmUnreadCount = 0;

        function updateDmBadge(count) {
            dmUnreadCount = Math.max(0, Number(count) || 0);
            const badge = document.getElementById("hud-dm-badge");
            if (!badge) return;
            if (dmUnreadCount > 0) {
                badge.style.display = "inline-block";
                badge.innerText = dmUnreadCount > 99 ? "99+" : String(dmUnreadCount);
            } else {
                badge.style.display = "none";
                badge.innerText = "0";
            }
        }

        async function refreshDmUnreadCount() {
            if (!myEmail) {
                updateDmBadge(0);
                return;
            }
            try {
                const me = String(myEmail).toLowerCase();
                const res = await fetch(`/api/dm/unread-count?email=${encodeURIComponent(me)}`);
                if (res.ok) {
                    const data = await res.json();
                    updateDmBadge(data.unread || 0);
                    return;
                }
                updateDmBadge(0);
            } catch (e) {
                console.warn("DM unread count error:", e);
                updateDmBadge(0);
            }
        }

        async function openDmInbox() {
            if (!myEmail) {
                alert(msg("msgLoginFirst", "Bitte zuerst einloggen.", "Please log in first."));
                return;
            }
            closeAppPagesExcept("dm-inbox-modal");
            setBottomNavActive("ui-btn-messages");
            const modal = document.getElementById("dm-inbox-modal");
            if (modal) modal.classList.remove("hidden");
            saveActivePage({ page: "messages" });
            await renderDmInbox();
            await refreshDmUnreadCount();
        }

        function closeDmInbox() {
            document.getElementById("dm-inbox-modal")?.classList.add("hidden");
            setBottomNavActive(null);
            try { refreshDmUnreadCount(); } catch (e) {}
            clearActivePage();
        }
        window.closeDmInbox = closeDmInbox;

        async function renderDmInbox() {
            const list = document.getElementById("dm-inbox-list");
            if (!list || !myEmail) return;
            list.innerHTML = currentLang === "de" ? "Lade…" : "Loading…";
            try {
                const me = String(myEmail).toLowerCase();
                const res = await fetch(`/api/dm/conversations?email=${encodeURIComponent(me)}`);
                if (res.ok) {
                    const rows = await res.json();
                    if (!rows || !rows.length) {
                        list.innerHTML = `<span style="font-size:12px;color:#888;">${
                            currentLang === "de"
                                ? "Noch keine Nachrichten. Öffne Freunde oder Online-Spieler und tippe auf „Nachricht“."
                                : "No messages yet. Open Friends or Online players and tap “Message”."
                        }</span>`;
                        refreshDmUnreadCount();
                        return;
                    }
                    if (!list.__wopDmInboxBound) {
                        list.__wopDmInboxBound = true;
                        list.addEventListener("click", (ev) => {
                            const rowOrBtn = ev.target && ev.target.closest ? ev.target.closest("[data-dm-email]") : null;
                            if (!rowOrBtn) return;
                            const em = rowOrBtn.getAttribute("data-dm-email") || "";
                            const nm = rowOrBtn.getAttribute("data-dm-name") || "";
                            if (em) openDirectMessage(em, nm);
                        });
                    }
                    let html = "";
                    rows.forEach(r => {
                        const safeEmailAttr = escapeHtml(String(r.otherEmail || ""));
                        const displayName = r.partnerName || String(r.otherEmail || "").split("@")[0] || "Spieler";
                        const safeNameAttr = escapeHtml(displayName);
                        const preview = escapeHtml(String(r.text || "").slice(0, 60));
                        const pStatus = normalizePresenceClient(r.partnerPresenceStatus || (r.partnerOnline ? "online" : "offline"));
                        const isOnline = Boolean(r.partnerOnline) && pStatus !== "offline";
                        const statusHtml = isOnline
                            ? presenceBadgeHtml(pStatus)
                            : `<span style="font-size:10px;color:#888;">○ Offline</span>`;
                        const avatar = escapeHtml(r.partnerAvatar || "💬");
                        const unreadCount = Math.max(0, Number(r.unreadCount) || 0);
                        const unread = unreadCount > 0;
                        let timeStr = "";
                        try {
                            if (r.createdAt) {
                                const d = new Date(r.createdAt);
                                timeStr = d.toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
                            }
                        } catch (e) {}
                        html += `<div class="dm-inbox-row${unread ? " unread" : ""}" data-dm-email="${safeEmailAttr}" data-dm-name="${safeNameAttr}" style="display:flex;align-items:center;justify-content:space-between;padding:10px;margin-bottom:6px;border-radius:8px;background:rgba(255,255,255,0.05);cursor:pointer;gap:8px;">
                            <div style="min-width:0;flex:1;">
                                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                    <span style="font-size:16px;">${avatar}</span>
                                    <b style="overflow-wrap:anywhere;">${escapeHtml(displayName)}</b>
                                    ${statusHtml}
                                    ${unread ? `<span class="dm-unread-pill" style="background:#ef4444;color:#fff;border-radius:10px;padding:1px 6px;font-size:10px;font-weight:bold;margin-left:4px;box-shadow:0 0 6px rgba(239,68,68,0.5);">${unreadCount > 99 ? '99+' : unreadCount}</span>` : ""}
                                </div>
                                <div class="dm-inbox-preview" style="font-size:11px;color:${unread ? '#fff' : '#bbb'};font-weight:${unread ? '600' : 'normal'};margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;">${preview}</div>
                            </div>
                            <div style="text-align:right;flex-shrink:0;">
                                <div style="font-size:10px;color:#888;margin-bottom:4px;">${escapeHtml(timeStr)}</div>
                                <button type="button" class="btn-blue" style="padding:4px 8px;font-size:11px;width:auto;margin:0;" data-dm-email="${safeEmailAttr}" data-dm-name="${safeNameAttr}">${currentLang === "de" ? "Öffnen" : "Open"}</button>
                            </div>
                        </div>`;
                    });
                    list.innerHTML = html;
                    refreshDmUnreadCount();
                    return;
                }
            } catch (e) {
                console.error("renderDmInbox error:", e);
                list.innerHTML = `<span style="color:#f87171;font-size:12px;">${msg("msgErrorLoad", "Laden fehlgeschlagen.", "Could not load.")}</span>`;
            }
        }

        function openDirectMessage(targetEmail, targetName) {
            if (!myEmail) {
                alert(msg("msgLoginFirst", "Bitte zuerst einloggen.", "Please log in first."));
                return;
            }
            targetEmail = String(targetEmail || "").trim().toLowerCase();
            if (!targetEmail || targetEmail === String(myEmail).toLowerCase()) {
                alert(msg("msgDmSelf", "Du kannst dir keine Nachricht an dich selbst schicken.", "You cannot message yourself."));
                return;
            }
            dmTargetEmail = targetEmail;
            dmTargetName = targetName || targetEmail.split("@")[0] || "Spieler";
            const withEl = document.getElementById("ui-dm-with");
            if (withEl) withEl.innerText = (currentLang === "de" ? "Chat mit " : "Chat with ") + dmTargetName;
            const title = document.getElementById("ui-dm-title");
            if (title) title.innerText = currentLang === "de" ? "💬 Privatnachricht" : "💬 Private message";
            const inp = document.getElementById("dm-input");
            if (inp) {
                inp.value = "";
                inp.placeholder = currentLang === "de"
                    ? "Nachricht… (z. B. Lust auf eine Runde?)"
                    : "Message… (e.g. want to play?)";
                setTimeout(() => { try { inp.focus(); } catch (e) {} }, 50);
            }
            const sendBtn = document.getElementById("ui-dm-send-btn");
            if (sendBtn) {
                sendBtn.innerText = currentLang === "de" ? "Senden" : "Send";
                sendBtn.disabled = false;
                sendBtn.onclick = function (ev) {
                    if (ev) ev.preventDefault();
                    sendDirectMessage();
                };
            }
            const closeBtn = document.getElementById("ui-dm-close-btn");
            if (closeBtn) {
                // Zurück-Pfeil: zurück zur Nachrichten-Liste (Bild 1), nicht zur Lobby
                closeBtn.innerHTML = "←";
                closeBtn.setAttribute("aria-label", currentLang === "de" ? "Zurück zur Übersicht" : "Back to inbox");
                closeBtn.title = currentLang === "de" ? "Zurück zur Übersicht" : "Back to inbox";
                closeBtn.onclick = function (ev) {
                    if (ev) ev.preventDefault();
                    closeDmModal();
                };
            }
            document.getElementById("dm-modal")?.classList.remove("hidden");
            try { document.getElementById("friends-modal")?.classList.add("hidden"); } catch (e) {}
            try { document.getElementById("online-players-modal")?.classList.add("hidden"); } catch (e) {}
            try { document.getElementById("dm-inbox-modal")?.classList.add("hidden"); } catch (e) {}
            setBottomNavActive("ui-btn-messages");
            saveActivePage({ page: "chat", targetEmail: targetEmail, targetName: dmTargetName });
            loadDmThread();
            markDmsReadFrom(dmTargetEmail).then(() => {
                refreshDmUnreadCount();
                renderDmInbox();
            });
        }

        function closeDmModal() {
            // Chat schließen → immer zur Nachrichten-Übersicht (Liste der Chats),
            // NIE direkt zur Lobby / zum Spiel. Zur Lobby geht man erst mit ← in der Übersicht.
            document.getElementById("dm-modal")?.classList.add("hidden");
            dmTargetEmail = "";
            dmTargetName = "";
            try {
                // openDmInbox öffnet die Konversationsliste und aktualisiert sie
                if (typeof openDmInbox === "function") {
                    openDmInbox();
                    return;
                }
            } catch (e) {}
            // Fallback falls openDmInbox nicht greift
            const inbox = document.getElementById("dm-inbox-modal");
            if (inbox) {
                try { closeAppPagesExcept("dm-inbox-modal"); } catch (e) {}
                inbox.classList.remove("hidden");
                setBottomNavActive("ui-btn-messages");
                renderDmInbox();
            }
            refreshDmUnreadCount();
        }

        async function loadDmThread() {
            const box = document.getElementById("dm-messages");
            if (!box || !myEmail || !dmTargetEmail) return;
            box.innerHTML = currentLang === "de" ? "Lade Nachrichten…" : "Loading messages…";
            try {
                const me = String(myEmail).toLowerCase();
                const other = String(dmTargetEmail).toLowerCase();
                const res = await fetch(`/api/dm/history?me=${encodeURIComponent(me)}&other=${encodeURIComponent(other)}&limit=100`);
                if (!res.ok) throw new Error("HTTP " + res.status);
                const items = await res.json();
                const list = Array.isArray(items) ? items : [];
                dmThreadCache = list;
                list.forEach(m => { if (m && m.id != null) dmSeenIds.add(String(m.id)); });
                renderDmThread(list);
                try { box.scrollTop = box.scrollHeight; } catch (e) {}
                return;
            } catch (e) {
                console.error("loadDmThread", e);
            }
            box.innerHTML = `<span style="color:#f87171;font-size:12px;">${msg("msgErrorLoad", "Laden fehlgeschlagen.", "Could not load.")}</span>`;
        }

        /** Nachricht in den offenen Thread legen – ohne Doppelungen (id + kurzer Inhalt-Check) */
        function appendDmToThread(msg) {
            if (!msg) return false;
            const id = msg.id != null ? String(msg.id) : "";
            if (id && dmSeenIds.has(id)) return false;
            if (id) dmSeenIds.add(id);

            const cache = dmThreadCache || [];
            if (id && cache.some(m => m && String(m.id) === id)) return false;

            // Fallback: eigene Nachricht schon lokal, Socket kommt kurz danach
            const from = String(msg.fromEmail || "").toLowerCase();
            const to = String(msg.toEmail || "").toLowerCase();
            const text = String(msg.text || "");
            const now = Date.now();
            const softDup = cache.some(m => {
                if (!m) return false;
                if (String(m.fromEmail || "").toLowerCase() !== from) return false;
                if (String(m.toEmail || "").toLowerCase() !== to) return false;
                if (String(m.text || "") !== text) return false;
                const ts = Date.parse(m.createdAt || "") || 0;
                return !ts || (now - ts) < 8000;
            });
            if (softDup) {
                // id der Socket-Nachricht trotzdem merken, damit spätere Events nicht nochmal kommen
                return false;
            }

            dmThreadCache = cache.concat([msg]);
            return true;
        }

        function renderDmThread(items) {
            const box = document.getElementById("dm-messages");
            if (!box) return;
            if (!items || !items.length) {
                box.innerHTML = `<span style="font-size:12px;color:#888;">${
                    currentLang === "de"
                        ? "Noch keine Nachrichten. Schreib z. B., ob ihr spielen wollt."
                        : "No messages yet. Ask if they want to play, for example."
                }</span>`;
                return;
            }
            let html = "";
            items.forEach(d => {
                const from = String(d.fromEmail || "").toLowerCase();
                const isOwn = from === String(myEmail).toLowerCase();
                const name = isOwn ? (currentLang === "de" ? "Du" : "You") : (d.fromName || dmTargetName || "…");
                const safe = String(d.text || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
                let time = "";
                try {
                    if (d.createdAt && d.createdAt.toDate) time = d.createdAt.toDate().toLocaleString("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
                    else if (d.createdAtMs) time = new Date(d.createdAtMs).toLocaleString("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
                    else if (d.createdAt) time = new Date(d.createdAt).toLocaleString("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
                } catch (e) {}
                html += `<div class="dm-msg${isOwn ? " own" : ""}"><div class="dm-meta">${name}${time ? " · " + time : ""}</div>${safe}</div>`;
            });
            box.innerHTML = html;
            box.scrollTop = box.scrollHeight;
        }

        async function sendDirectMessage() {
            try {
                if (!myEmail) {
                    alert(msg("msgLoginFirst", "Bitte zuerst einloggen.", "Please log in first."));
                    return;
                }
                if (!dmTargetEmail) {
                    alert(currentLang === "de"
                        ? "Kein Empfänger gewählt. Öffne den Chat über Freunde, Spieler oder Nachrichten."
                        : "No recipient selected. Open the chat via Friends, Players or Messages.");
                    return;
                }
                const input = document.getElementById("dm-input");
                const text = ((input && input.value) || "").trim();
                if (!text) {
                    alert(msg("msgNeedText", "Bitte Text eingeben.", "Please enter a message."));
                    return;
                }
                if (typeof passChatFilter === "function" && !passChatFilter(text)) {
                    notifyChatBlocked();
                    return;
                }
                const sendBtn = document.getElementById("ui-dm-send-btn");
                if (sendBtn) sendBtn.disabled = true;

                const body = {
                    fromEmail: String(myEmail).toLowerCase(),
                    fromName: myName || "Spieler",
                    toEmail: String(dmTargetEmail).toLowerCase(),
                    text: text
                };

                // Persistenz über SQLite-API (nicht nur lokal / Socket)
                const res = await fetch("/api/dm/send", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(body)
                });
                let data = null;
                try { data = await res.json(); } catch (e) { data = null; }
                if (!res.ok) {
                    throw new Error((data && data.error) || ("HTTP " + res.status));
                }

                const saved = (data && data.message) ? data.message : {
                    id: "local_" + Date.now(),
                    fromEmail: body.fromEmail,
                    fromName: body.fromName,
                    toEmail: body.toEmail,
                    text: body.text,
                    createdAt: new Date().toISOString(),
                    read: 0
                };

                if (input) input.value = "";
                // Sofort lokal anzeigen – appendDmToThread verhindert Doppel mit dm:incoming
                if (appendDmToThread(saved)) {
                    renderDmThread(dmThreadCache);
                    try {
                        const box = document.getElementById("dm-messages");
                        if (box) box.scrollTop = box.scrollHeight;
                    } catch (e) {}
                }
                // Inbox-Vorschau aktualisieren
                try { renderDmInbox(); } catch (e) {}
            } catch (e) {
                console.error("sendDirectMessage", e);
                alert((currentLang === "de" ? "Senden fehlgeschlagen: " : "Could not send: ") + (e && e.message ? e.message : e));
            } finally {
                const sendBtn = document.getElementById("ui-dm-send-btn");
                if (sendBtn) sendBtn.disabled = false;
            }
        }

        async function markDmsReadFrom(fromEmail) {
            if (!myEmail || !fromEmail) return;
            const me = String(myEmail).toLowerCase();
            const other = String(fromEmail).toLowerCase();
            try {
                await fetch("/api/dm/mark-read", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ me, other })
                });
            } catch (e) {
                console.error("markDmsReadFrom error:", e);
            }
        }

        function showDmToast(fromName, text, fromEmail) {
            const preview = String(text || "").slice(0, 100);
            const title = fromName || (currentLang === "de" ? "Neue Nachricht" : "New message");
            const actionLabel = currentLang === "de" ? "Antworten" : "Reply";
            const cleanFrom = String(fromEmail || "").trim().toLowerCase();

            // Letzte Callback-Aktion für Toast-Klick speichern
            window._lastSileoAction = () => openDirectMessage(fromEmail, fromName);

            // Wenn App im Hintergrund / minimiert / nicht fokussiert ist: System-Benachrichtigung anzeigen
            if (isAppOutsideForeground() && typeof showAppNotification === "function") {
                try {
                    showAppNotification(
                        `💬 ${title}`,
                        preview,
                        {
                            tag: `dm-${cleanFrom || "msg"}`,
                            type: "dm",
                            fromEmail: cleanFrom,
                            fromName: fromName || "Spieler"
                        }
                    );
                } catch (_) {}
            }

            // 1. In-App Benachrichtigung via Sileo Toast (React-Komponente in tiefem Schwarz mit Antworten-Button)
            if (typeof window.showSileoToast === "function") {
                window.showSileoToast(
                    title,
                    preview,
                    () => openDirectMessage(fromEmail, fromName),
                    actionLabel,
                    "💬"
                );
            } else if (window.sileo && typeof window.sileo.action === "function") {
                try {
                    window.sileo.action({
                        title: title,
                        description: preview,
                        fill: "#000000",
                        duration: 7000,
                        button: {
                            title: actionLabel,
                            onClick: () => openDirectMessage(fromEmail, fromName)
                        }
                    });
                } catch (e) {
                    console.warn("sileo.action error:", e);
                }
            } else {
                // Fallback falls Sileo-Bundle noch nicht geladen ist
                let el = document.getElementById("dm-toast");
                if (!el) {
                    el = document.createElement("div");
                    el.id = "dm-toast";
                    el.className = "dm-toast";
                    document.body.appendChild(el);
                }
                el.innerText = `${title}: ${preview}`;
                el.onclick = () => {
                    try { el.remove(); } catch (e) {}
                    openDirectMessage(fromEmail, fromName);
                };
                clearTimeout(el._t);
                el._t = setTimeout(() => { try { el.remove(); } catch (e) {} }, 8000);
            }
        }

        function listenForDirectMessages() {
            if (!myEmail || !db) return;
            if (dmUnsubscribe) {
                try { dmUnsubscribe(); } catch (e) {}
                dmUnsubscribe = null;
            }
            const me = String(myEmail).toLowerCase();
            try {
                dmUnsubscribe = db.collection("directMessages")
                    .where("toEmail", "==", me)
                    .orderBy("createdAt", "desc")
                    .limit(20)
                    .onSnapshot(snap => {
                        snap.docChanges().forEach(change => {
                            if (change.type !== "added") return;
                            const d = change.doc.data() || {};
                            const id = change.doc.id;
                            if (dmSeenIds.has(id)) return;
                            dmSeenIds.add(id);
                            const from = String(d.fromEmail || "").toLowerCase();
                            if (from === me) return;
                            if (d.read === true || d.read === 1) return;
                            if (typeof passChatFilter === "function" && !passChatFilter(d.text || "")) return;

                            const isCurrentChatOpen = dmTargetEmail && from === String(dmTargetEmail).toLowerCase();
                            if (isCurrentChatOpen) {
                                const msgObj = { id: id, ...d };
                                if (appendDmToThread(msgObj)) {
                                    renderDmThread(dmThreadCache);
                                    try {
                                        const box = document.getElementById("dm-messages");
                                        if (box) box.scrollTop = box.scrollHeight;
                                    } catch (e) {}
                                }
                                markDmsReadFrom(from).then(() => {
                                    refreshDmUnreadCount();
                                    renderDmInbox();
                                });
                            } else {
                                showDmToast(d.fromName, d.text, from);
                                refreshDmUnreadCount();
                                const inboxOpen = document.getElementById("dm-inbox-modal") && !document.getElementById("dm-inbox-modal").classList.contains("hidden");
                                if (inboxOpen) renderDmInbox();
                            }
                        });
                    }, err => {
                        console.warn("DM listener orderBy failed, fallback:", err);
                        // Fallback ohne orderBy
                        try {
                            dmUnsubscribe = db.collection("directMessages")
                                .where("toEmail", "==", me)
                                .limit(25)
                                .onSnapshot(snap => {
                                    snap.docChanges().forEach(change => {
                                        if (change.type !== "added") return;
                                        const d = change.doc.data() || {};
                                        const id = change.doc.id;
                                        if (dmSeenIds.has(String(id))) return;
                                        dmSeenIds.add(String(id));
                                        const from = String(d.fromEmail || "").toLowerCase();
                                        if (from === me) return;
                                        if (d.read === true || d.read === 1) return;
                                        if (typeof passChatFilter === "function" && !passChatFilter(d.text || "")) return;

                                        const isCurrentChatOpen = dmTargetEmail && from === String(dmTargetEmail).toLowerCase();
                                        if (isCurrentChatOpen) {
                                            const msgObj = { id: id, ...d };
                                            if (appendDmToThread(msgObj)) {
                                                renderDmThread(dmThreadCache);
                                                try {
                                                    const box = document.getElementById("dm-messages");
                                                    if (box) box.scrollTop = box.scrollHeight;
                                                } catch (e) {}
                                            }
                                            markDmsReadFrom(from).then(() => {
                                                refreshDmUnreadCount();
                                                renderDmInbox();
                                            });
                                        } else {
                                            showDmToast(d.fromName, d.text, from);
                                            refreshDmUnreadCount();
                                            const inboxOpen = document.getElementById("dm-inbox-modal") && !document.getElementById("dm-inbox-modal").classList.contains("hidden");
                                            if (inboxOpen) renderDmInbox();
                                        }
                                    });
                                }, e2 => console.warn("DM listener:", e2));
                        } catch (e3) {
                            console.warn("DM listener start failed", e3);
                        }
                    });
            } catch (e) {
                console.warn("DM listener start failed", e);
            }

            // Direkter WebSocket-Event-Hook: Badge, Inbox UND offenen Thread aktualisieren
            if (window.wopSocket) {
                try {
                    window.wopSocket.off("dm:incoming");
                    window.wopSocket.on("dm:incoming", (msg) => {
                        try {
                            if (!msg) {
                                refreshDmUnreadCount();
                                return;
                            }
                            const id = msg.id != null ? String(msg.id) : "";
                            // Frühe Dedup – auch wenn Thread nicht offen ist
                            if (id && dmSeenIds.has(id)) {
                                refreshDmUnreadCount();
                                return;
                            }

                            const from = String(msg.fromEmail || "").toLowerCase();
                            const to = String(msg.toEmail || "").toLowerCase();
                            const me = String(myEmail || "").toLowerCase();
                            const otherOpen = String(dmTargetEmail || "").toLowerCase();
                            const involvesMe = from === me || to === me;
                            if (!involvesMe) return;

                            const partner = from === me ? to : from;
                            const isCurrentChatOpen = otherOpen && partner === otherOpen
                                && document.getElementById("dm-modal")
                                && !document.getElementById("dm-modal").classList.contains("hidden");

                            if (isCurrentChatOpen) {
                                if (appendDmToThread(msg)) {
                                    renderDmThread(dmThreadCache);
                                    try {
                                        const box = document.getElementById("dm-messages");
                                        if (box) box.scrollTop = box.scrollHeight;
                                    } catch (e) {}
                                }
                                if (from !== me) {
                                    if (isAppOutsideForeground()) {
                                        showDmToast(msg.fromName, msg.text, from);
                                        refreshDmUnreadCount();
                                    } else {
                                        markDmsReadFrom(from).then(() => {
                                            refreshDmUnreadCount();
                                            renderDmInbox();
                                        });
                                    }
                                }
                            } else if (from !== me) {
                                if (id) dmSeenIds.add(id);
                                showDmToast(msg.fromName, msg.text, from);
                                refreshDmUnreadCount();
                                const inboxOpen = document.getElementById("dm-inbox-modal") && !document.getElementById("dm-inbox-modal").classList.contains("hidden");
                                if (inboxOpen) renderDmInbox();
                            } else {
                                // Eigene Nachricht, Chat nicht offen – nur id merken, kein zweites Rendern
                                if (id) dmSeenIds.add(id);
                                refreshDmUnreadCount();
                                const inboxOpen = document.getElementById("dm-inbox-modal") && !document.getElementById("dm-inbox-modal").classList.contains("hidden");
                                if (inboxOpen) renderDmInbox();
                            }
                        } catch (err) {
                            console.warn("dm:incoming handler", err);
                            refreshDmUnreadCount();
                        }
                    });
                } catch (e) {}
            }

            refreshDmUnreadCount();
        }

        function markActiveDmReadOnForeground() {
            if (isAppOutsideForeground() || !dmTargetEmail || !myEmail) return;
            const dmModal = document.getElementById("dm-modal");
            if (dmModal && !dmModal.classList.contains("hidden")) {
                markDmsReadFrom(dmTargetEmail).then(() => {
                    refreshDmUnreadCount();
                    renderDmInbox();
                }).catch(() => {});
            }
        }
        window.addEventListener("focus", markActiveDmReadOnForeground);
        document.addEventListener("visibilitychange", markActiveDmReadOnForeground);

        // ==============================================================================
        // PAGE STATE ROUTER & PERSISTENCE (Merkt sich geöffnete Seiten bei Reload)
        // ==============================================================================
        const ACTIVE_PAGE_STORAGE_KEY = "wop_active_page_v2";

        function saveActivePage(pageData) {
            if (!hasOptionalCookieConsent()) return;
            if (!pageData || !pageData.page || pageData.page === "home") {
                clearActivePage();
                return;
            }
            try {
                const json = JSON.stringify(pageData);
                sessionStorage.setItem(ACTIVE_PAGE_STORAGE_KEY, json);
                localStorage.setItem(ACTIVE_PAGE_STORAGE_KEY, json);
            } catch (_) {}
        }

        function getSavedActivePage() {
            try {
                const raw = sessionStorage.getItem(ACTIVE_PAGE_STORAGE_KEY) || localStorage.getItem(ACTIVE_PAGE_STORAGE_KEY);
                if (!raw) return null;
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === "object" && parsed.page) {
                    return parsed;
                }
            } catch (_) {}
            return null;
        }

        function clearActivePage() {
            try {
                sessionStorage.removeItem(ACTIVE_PAGE_STORAGE_KEY);
                localStorage.removeItem(ACTIVE_PAGE_STORAGE_KEY);
            } catch (_) {}
        }

        async function restoreActivePage() {
            if (!myEmail) return;
            const saved = getSavedActivePage();
            if (!saved || !saved.page || saved.page === "home") return;

            try {
                switch (saved.page) {
                    case "friends":
                        openFriendsModal(saved.tab || "list");
                        break;
                    case "shop":
                        openAccountModal(saved.tab || "emotes");
                        break;
                    case "profile":
                        openProfileModal();
                        break;
                    case "messages":
                        openDmInbox();
                        break;
                    case "chat":
                        if (saved.targetEmail) {
                            openDirectMessage(saved.targetEmail, saved.targetName || "");
                        } else {
                            openDmInbox();
                        }
                        break;
                    case "leaderboard":
                        openLeaderboard();
                        break;
                    case "feedback":
                        openFeedbackModal();
                        break;
                    case "admin":
                        if (myRole === "master" || myRole === "admin" || myRole === "moderator") {
                            openAdminModal();
                        } else {
                            clearActivePage();
                        }
                        break;
                    default:
                        clearActivePage();
                        break;
                }
            } catch (err) {
                console.warn("Fehler beim Wiederherstellen der Seite:", err);
            }
        }

        window.saveActivePage = saveActivePage;
        window.getSavedActivePage = getSavedActivePage;
        window.clearActivePage = clearActivePage;
        window.restoreActivePage = restoreActivePage;

        // Global für onclick im HTML
        window.openDirectMessage = openDirectMessage;
        window.sendDirectMessage = sendDirectMessage;
        window.closeDmModal = closeDmModal;
        window.openDmInbox = openDmInbox;
        window.renderDmInbox = renderDmInbox;


        function setBottomNavActive(id) {
            document.querySelectorAll(".app-nav-btn").forEach(btn => {
                btn.classList.toggle("active", !!(id && btn.id === id));
            });
        }
        function closeAppPagesExcept(keepId) {
            ["friends-modal", "profile-modal", "account-modal", "dm-inbox-modal", "dm-modal", "leaderboard-modal", "feedback-modal", "admin-modal"].forEach(id => {
                if (id === keepId) return;
                const el = document.getElementById(id);
                if (el) el.classList.add("hidden");
            });
        }
        function openFriendsModal(initialTab = "list") {
            if (!myEmail) {
                alert(msg("msgLoginFirst", "Bitte zuerst einloggen.", "Please log in first."));
                return;
            }
            closeAppPagesExcept("friends-modal");
            setBottomNavActive("ui-btn-friends");
            const tabToOpen = initialTab || "list";
            showFriendsTab(tabToOpen);
            document.getElementById("friends-modal").classList.remove("hidden");
            saveActivePage({ page: "friends", tab: tabToOpen });
            // Online-Liste vorladen für schnelleren Tab-Wechsel (falls nicht ohnehin gerade geöffnet)
            if (tabToOpen !== "online") {
                try { loadOnlinePlayersInto(document.getElementById("friends-online-list")); } catch (e) {}
            }
            // Immer frisch aus der Cloud laden, damit atomare arrayUnion-Updates
            // (z. B. wenn der andere Spieler die Anfrage angenommen hat) sichtbar werden.
            loadFriendsData().then(() => {
                renderFriendsList();
                renderFriendRequests();
            });
        }

        function closeFriendsModal() {
            document.getElementById("friends-modal")?.classList.add("hidden");
            setBottomNavActive(null);
            clearActivePage();
        }
        window.openFriendsModal = openFriendsModal;
        window.closeFriendsModal = closeFriendsModal;

        function showFriendsTab(tab) {
            saveActivePage({ page: "friends", tab: tab });
            const listP = document.getElementById("friends-list-panel");
            const onlineP = document.getElementById("friends-online-panel");
            const reqP = document.getElementById("friends-requests-panel");
            const addP = document.getElementById("friends-add-panel");
            if (listP) listP.classList.toggle("hidden", tab !== "list");
            if (onlineP) onlineP.classList.toggle("hidden", tab !== "online");
            if (reqP) reqP.classList.toggle("hidden", tab !== "requests");
            if (addP) addP.classList.toggle("hidden", tab !== "add");
            if (tab === "list") renderFriendsList();
            if (tab === "online") renderFriendsOnlineList();
            if (tab === "requests") renderFriendRequests();
            if (tab === "add") {
                const res = document.getElementById("friend-search-results");
                const inp = document.getElementById("friend-search-input");
                if (res) res.innerHTML = "";
                if (inp) inp.value = "";
            }
        }

        /** Online-Spieler in der Freunde-Seite (ersetzt separaten Spieler-Button) */
        async function renderFriendsOnlineList() {
            const container = document.getElementById("friends-online-list");
            if (!container) return;
            container.innerHTML = currentLang === "de" ? "Lade Spieler…" : "Loading players…";
            try {
                // Wiederverwenden der Online-Logik: in online-players-list rendern und kopieren
                let opList = document.getElementById("online-players-list");
                if (!opList) {
                    // temporäres Ziel
                    await openOnlinePlayersModal();
                    opList = document.getElementById("online-players-list");
                    document.getElementById("online-players-modal")?.classList.add("hidden");
                } else {
                    // load without showing modal - call internal load
                    await loadOnlinePlayersInto(container);
                    return;
                }
                if (opList) {
                    container.innerHTML = opList.innerHTML || ("<span style='color:#888;font-size:12px;'>" + (currentLang === "de" ? "Keine Spieler online." : "No players online.") + "</span>");
                }
            } catch (e) {
                console.error(e);
                container.innerHTML = currentLang === "de" ? "Fehler beim Laden." : "Error loading.";
            }
        }

        async function loadOnlinePlayersInto(container) {
            if (!container || !db) return;
            container.innerHTML = currentLang === "de" ? "Lade Spieler…" : "Loading players…";
            try {
                // Wie Admin/Freunde: isOnline-Flag + lastActive innerhalb ONLINE_TIMEOUT_MS
                let snapshot;
                try {
                    snapshot = await db.collection("users").where("isOnline", "==", true).limit(50).get();
                } catch (e) {
                    snapshot = await db.collection("users").limit(80).get();
                }
                if (!container.__wopOnlineBound) {
                    container.__wopOnlineBound = true;
                    container.addEventListener("click", (ev) => {
                        const btn = ev.target && ev.target.closest ? ev.target.closest("[data-soc-act]") : null;
                        if (!btn) return;
                        const act = btn.getAttribute("data-soc-act");
                        const email = btn.getAttribute("data-email") || "";
                        const name = btn.getAttribute("data-name") || "";
                        const lobby = btn.getAttribute("data-lobby") || "";
                        if (act === "spectate" && lobby) joinLobbyAsSpectator(lobby);
                        else if (act === "invite") sendGameInvite(email, name);
                        else if (act === "dm") openDirectMessage(email, name);
                        else if (act === "report") openReportUserModal(email, name);
                        else if (act === "friend") sendFriendRequest(email, name);
                    });
                }
                let html = "";
                let found = false;
                const now = Date.now();
                snapshot.forEach(doc => {
                    const docEmail = String(doc.id || "").trim().toLowerCase();
                    if (myEmail && docEmail && docEmail === String(myEmail).trim().toLowerCase()) return;
                    const data = doc.data() || {};
                    const pStatus = normalizePresenceClient(data.presenceStatus);
                    if (pStatus === "offline") return;
                    const statusInfo = formatLastOnline(data.lastActive, data.isOnline, pStatus);
                    if (!statusInfo.isOnline) return;

                    const displayName = getUserDisplayName(data, "Spieler");
                    const safeEmailAttr = escapeHtml(String(doc.id || ""));
                    const safeNameAttr = escapeHtml(displayName);
                    const safeDisplayName = escapeHtml(displayName);
                    const accessory = escapeHtml(data.accessory || "");
                    const lobby = data.currentLobby ? String(data.currentLobby).toUpperCase() : "";
                    const lobbyText = lobby ? (" · Lobby " + lobby) : "";
                    const statusHtml = `${presenceBadgeHtml(statusInfo.presenceStatus || pStatus)}<span style="color:#94a3b8;font-size:10px;">${escapeHtml(lobbyText)}</span>`;
                    let spectateBtnHtml = "";
                    if (lobby && (myRole === "master" || myRole === "admin")) {
                        spectateBtnHtml = `<button type="button" class="btn-purple" style="padding:4px 6px;font-size:10px;margin:0;width:auto;background:#6200ea;" data-soc-act="spectate" data-lobby="${escapeHtml(lobby)}">👁️</button>`;
                    }
                    const inviteBtn = (activeLobbyCode && isHost && canInvitePresence(statusInfo.presenceStatus || pStatus))
                        ? `<button type="button" class="btn-green" style="padding:4px 8px;font-size:11px;margin:0;width:auto;" data-soc-act="invite" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${currentLang === "de" ? "Einladen" : "Invite"}</button>`
                        : "";
                    found = true;
                    html += `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;background:rgba(255,255,255,0.05);padding:8px;border-radius:6px;margin-bottom:6px;font-size:12px;gap:6px;">
                        <div style="flex:1 1 150px;min-width:0;overflow-wrap:anywhere;"><b>${accessory} ${safeDisplayName}</b><br>${statusHtml}</div>
                        <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:100%;">
                            ${spectateBtnHtml}
                            <button type="button" class="btn-blue" style="padding:4px 8px;font-size:11px;margin:0;width:auto;" data-soc-act="dm" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${currentLang === "de" ? "💬 Nachricht" : currentLang === "nl" ? "💬 Bericht" : "💬 Message"}</button>
                            <button type="button" class="btn-danger" style="padding:4px 8px;font-size:11px;margin:0;width:auto;" data-soc-act="report" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${escapeHtml((translations[currentLang]||{}).reportBtn || "🚩")}</button>
                            <button type="button" class="btn-blue" style="padding:4px 6px;font-size:10px;margin:0;width:auto;" data-soc-act="friend" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">👥</button>
                            ${inviteBtn}
                        </div>
                    </div>`;
                });
                container.innerHTML = found
                    ? html
                    : `<span style="font-size:12px;color:#888;">${currentLang === "de" ? "Keine anderen Spieler gerade online." : "No other players online right now."}</span>`;
            } catch (e) {
                console.error(e);
                container.innerHTML = currentLang === "de" ? "Fehler beim Laden der Spieler." : currentLang === "nl" ? "Fout bij het laden van spelers." : "Error loading players.";
            }
        }

        async function renderFriendsList() {
            const container = document.getElementById("friends-list");
            if (!container) return;
            if (!container.children.length && !container.innerHTML.trim()) {
                container.innerHTML = `<span style="font-size:12px;color:#888;">${currentLang === "de" ? "Lade Freunde..." : "Loading friends..."}</span>`;
            }

            if (!myFriends.length) {
                container.innerHTML = `<span style="font-size:12px;color:#888;">${currentLang === "de" ? "Noch keine Freunde. Sende eine Anfrage!" : "No friends yet. Send a request!"}</span>`;
                return;
            }

            try {
                let friendsData = [];
                // Direkte, performante Einzelabfrage über den Social-Friends-Endpoint
                if (myEmail) {
                    const res = await fetch(`/api/social/friends?email=${encodeURIComponent(myEmail)}`);
                    if (res.ok) {
                        const list = await res.json();
                        friendsData = (Array.isArray(list) ? list : []).map(f => ({
                            email: f.email,
                            data: f
                        }));
                    }
                }
                if (!friendsData.length) {
                    const docs = await Promise.all(myFriends.map(email => 
                        db.collection("users").doc(email).get().catch(() => null)
                    ));
                    friendsData = docs.filter(doc => doc && doc.exists).map(doc => ({
                        email: doc.id,
                        data: doc.data() || {}
                    }));
                }

                if (!container.__wopFriendsBound) {
                    container.__wopFriendsBound = true;
                    container.addEventListener("click", (ev) => {
                        const btn = ev.target && ev.target.closest ? ev.target.closest("[data-fr-act]") : null;
                        if (!btn) return;
                        const act = btn.getAttribute("data-fr-act");
                        const email = btn.getAttribute("data-email") || "";
                        const name = btn.getAttribute("data-name") || "";
                        const lobby = btn.getAttribute("data-lobby") || "";
                        if (act === "dm") openDirectMessage(email, name);
                        else if (act === "report") openReportUserModal(email, name);
                        else if (act === "spectate" && lobby) joinLobbyAsSpectator(lobby);
                        else if (act === "invite") sendGameInvite(email, name);
                        else if (act === "remove") removeFriend(email);
                    });
                }
                let html = "";
                for (const item of friendsData) {
                    const email = item.email;
                    const d = item.data;
                    const name = getUserDisplayName(d, "Spieler");
                    const accessory = escapeHtml(d.accessory || "");
                    const pStatus = normalizePresenceClient(d.presenceStatus);
                    const statusInfo = formatLastOnline(d.lastActive, d.isOnline, pStatus);
                    const lobby = d.currentLobby ? String(d.currentLobby).toUpperCase() : "";
                    const lobbyBit = lobby ? ` · Lobby ${lobby}` : "";
                    
                    const statusHtml = statusInfo.isOnline
                        ? `${presenceBadgeHtml(statusInfo.presenceStatus || pStatus)}<span style="color:#94a3b8;font-size:10px;">${escapeHtml(lobbyBit)}</span>`
                        : `<span style="color:#888;font-size:10px;">○ ${escapeHtml(statusInfo.text)}</span>`;
                    
                    const safeEmailAttr = escapeHtml(email);
                    const safeNameAttr = escapeHtml(name);

                    let spectateBtn = "";
                    if (lobby && (myRole === "master" || myRole === "admin")) {
                        spectateBtn = `<button type="button" class="btn-purple" style="padding:3px 6px;font-size:10px;width:auto;margin:0;background:#6200ea;" data-fr-act="spectate" data-lobby="${escapeHtml(lobby)}" title="${currentLang === 'de' ? 'Als Zuschauer beitreten' : 'Join as Spectator'}">👁️</button>`;
                    }

                    const inviteBtn = (statusInfo.isOnline && canInvitePresence(statusInfo.presenceStatus || pStatus) && activeLobbyCode && isHost)
                        ? `<button type="button" class="btn-green" style="padding:3px 6px;font-size:10px;width:auto;margin:0;" data-fr-act="invite" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${currentLang === "de" ? "Einladen" : "Invite"}</button>`
                        : "";

                    html += `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;background:rgba(255,255,255,0.05);padding:8px;border-radius:6px;margin-bottom:6px;font-size:12px;gap:6px;">
                        <div style="flex:1 1 150px;min-width:0;overflow-wrap:anywhere;">
                            <b>${accessory} ${escapeHtml(name)}</b><br>
                            ${statusHtml}
                        </div>
                        <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:100%;">
                            <button type="button" class="btn-blue" style="padding:3px 6px;font-size:10px;width:auto;margin:0;" data-fr-act="dm" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${currentLang === "de" ? "💬 Nachricht" : currentLang === "nl" ? "💬 Bericht" : "💬 Message"}</button>
                            <button type="button" class="btn-danger" style="padding:4px 8px;font-size:11px;margin:0;width:auto;" data-fr-act="report" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${escapeHtml((translations[currentLang]||{}).reportBtn || "🚩")}</button>
                            ${spectateBtn}
                            ${inviteBtn}
                            <button type="button" class="btn-danger" style="padding:3px 6px;font-size:10px;width:auto;margin:0;" data-fr-act="remove" data-email="${safeEmailAttr}">✕</button>
                        </div>
                    </div>`;
                }
                container.innerHTML = html || `<span style="font-size:12px;color:#888;">${currentLang === "de" ? "Keine Freunde gefunden." : "No friends found."}</span>`;
            } catch (e) {
                container.innerHTML = currentLang === "de" ? "Fehler beim Laden." : "Error loading.";
            }
        }

        function renderFriendRequests() {
            const container = document.getElementById("friend-requests-list");
            if (!container) return;
            if (!container.__wopReqBound) {
                container.__wopReqBound = true;
                container.addEventListener("click", (ev) => {
                    const btn = ev.target && ev.target.closest ? ev.target.closest("[data-freq-act]") : null;
                    if (!btn) return;
                    const act = btn.getAttribute("data-freq-act");
                    const id = btn.getAttribute("data-id") || "";
                    const email = btn.getAttribute("data-email") || "";
                    const name = btn.getAttribute("data-name") || "";
                    if (act === "accept") acceptFriendRequest(id, email, name);
                    else if (act === "reject") rejectFriendRequest(id);
                });
            }
            if (!myFriendRequests.length) {
                container.innerHTML = `<span style="font-size:12px;color:#888;">${currentLang === "de" ? "Keine offenen Anfragen." : "No pending requests."}</span>`;
                return;
            }
            let html = "";
            myFriendRequests.forEach(req => {
                const safeIdAttr = escapeHtml(String(req.id ?? ""));
                const safeEmailAttr = escapeHtml(String(req.fromEmail || ""));
                const safeNameAttr = escapeHtml(String(req.fromName || ""));
                html += `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;background:rgba(255,255,255,0.05);padding:8px;border-radius:6px;margin-bottom:6px;font-size:12px;gap:6px;">
                    <div style="flex:1 1 140px;min-width:0;overflow-wrap:anywhere;"><b>${escapeHtml(req.fromName || "Spieler")}</b></div>
                    <div style="display:flex;gap:4px;flex-shrink:0;">
                        <button type="button" class="btn-green" style="padding:3px 8px;font-size:11px;width:auto;margin:0;" data-freq-act="accept" data-id="${safeIdAttr}" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">✓</button>
                        <button type="button" class="btn-danger" style="padding:3px 8px;font-size:11px;width:auto;margin:0;" data-freq-act="reject" data-id="${safeIdAttr}">✕</button>
                    </div>
                </div>`;
            });
            container.innerHTML = html;
        }

        async function searchAndAddFriend() {
            const q = (document.getElementById("friend-search-input").value || "").trim().toLowerCase();
            const results = document.getElementById("friend-search-results");
            if (!q) {
                alert(msg("msgNeedEmailName", "Bitte E-Mail oder Namen eingeben.", "Please enter email or name."));
                return;
            }
            results.innerHTML = currentLang === "de" ? "Suche..." : "Searching...";
            if (!results.__wopSearchBound) {
                results.__wopSearchBound = true;
                results.addEventListener("click", (ev) => {
                    const btn = ev.target && ev.target.closest ? ev.target.closest("[data-fs-act]") : null;
                    if (!btn) return;
                    const act = btn.getAttribute("data-fs-act");
                    const email = btn.getAttribute("data-email") || "";
                    const name = btn.getAttribute("data-name") || "";
                    if (act === "dm") openDirectMessage(email, name);
                    else if (act === "report") openReportUserModal(email, name);
                    else if (act === "request") sendFriendRequest(email, name);
                });
            }
            try {
                let html = "";
                let found = false;

                if (q.includes("@")) {
                    const doc = await db.collection("users").doc(q).get();
                    if (doc.exists && doc.id !== myEmail) {
                        found = true;
                        const d = doc.data() || {};
                        const email = doc.id;
                        const displayName = getUserDisplayName(d, "Spieler");
                        const alreadyFriend = myFriends.includes(email);
                        const safeEmailAttr = escapeHtml(email);
                        const safeNameAttr = escapeHtml(displayName);
                        html += `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;background:rgba(255,255,255,0.05);padding:8px;border-radius:6px;margin-bottom:6px;font-size:12px;gap:6px;">
                            <div style="flex:1 1 150px;min-width:0;overflow-wrap:anywhere;"><b>${escapeHtml(displayName)}</b><br><span style="font-size:10px;color:#888;">${escapeHtml(maskEmail(email))}</span></div>
                            <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:100%;">
                                <button type="button" class="btn-blue" style="padding:4px 8px;font-size:11px;width:auto;margin:0;" data-fs-act="dm" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${currentLang === "de" ? "💬 Nachricht" : currentLang === "nl" ? "💬 Bericht" : "💬 Message"}</button>
                                <button type="button" class="btn-danger" style="padding:4px 8px;font-size:11px;margin:0;width:auto;" data-fs-act="report" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${escapeHtml((translations[currentLang]||{}).reportBtn || "🚩")}</button>
                                ${alreadyFriend
                                    ? `<span style="color:#28a745;font-size:11px;align-self:center;">${currentLang === "de" ? "✓ Freund" : "✓ Friend"}</span>`
                                    : `<button type="button" class="btn-green" style="padding:4px 8px;font-size:11px;width:auto;margin:0;" data-fs-act="request" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${currentLang === "de" ? "Anfrage" : "Request"}</button>`}
                            </div>
                        </div>`;
                    }
                }

                if (!found) {
                    const snap = await db.collection("users").limit(30).get();
                    snap.forEach(doc => {
                        const email = doc.id;
                        if (email === myEmail) return;
                        const d = doc.data() || {};
                        const name = (d.name || "").toLowerCase();
                        if (email === q || name.includes(q) || email.includes(q)) {
                            found = true;
                            const displayName = getUserDisplayName(d, "Spieler");
                            const alreadyFriend = myFriends.includes(email);
                            const safeEmailAttr = escapeHtml(email);
                            const safeNameAttr = escapeHtml(displayName);
                            html += `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;background:rgba(255,255,255,0.05);padding:8px;border-radius:6px;margin-bottom:6px;font-size:12px;gap:6px;">
                                <div style="flex:1 1 150px;min-width:0;overflow-wrap:anywhere;"><b>${escapeHtml(displayName)}</b><br><span style="font-size:10px;color:#888;">${escapeHtml(maskEmail(email))}</span></div>
                                <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:100%;">
                                    <button type="button" class="btn-blue" style="padding:4px 8px;font-size:11px;width:auto;margin:0;" data-fs-act="dm" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${currentLang === "de" ? "💬 Nachricht" : currentLang === "nl" ? "💬 Bericht" : "💬 Message"}</button>
                                    <button type="button" class="btn-danger" style="padding:4px 8px;font-size:11px;margin:0;width:auto;" data-fs-act="report" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${escapeHtml((translations[currentLang]||{}).reportBtn || "🚩")}</button>
                                    ${alreadyFriend
                                        ? `<span style="color:#28a745;font-size:11px;align-self:center;">${currentLang === "de" ? "✓ Freund" : "✓ Friend"}</span>`
                                        : `<button type="button" class="btn-green" style="padding:4px 8px;font-size:11px;width:auto;margin:0;" data-fs-act="request" data-email="${safeEmailAttr}" data-name="${safeNameAttr}">${currentLang === "de" ? "Anfrage" : "Request"}</button>`}
                                </div>
                            </div>`;
                        }
                    });
                }
                results.innerHTML = found ? html : `<span style="font-size:12px;color:#888;">${currentLang === "de" ? "Niemand gefunden." : "Nobody found."}</span>`;
            } catch (e) {
                results.innerHTML = currentLang === "de" ? "Fehler bei der Suche." : "Error searching.";
            }
        }

        async function sendFriendRequest(targetEmail, targetName) {
            const toEmail = String(targetEmail || "").trim().toLowerCase();
            if (!myEmail || !toEmail || toEmail === myEmail) return;
            if (myFriends.includes(toEmail)) {
                alert(msg("msgAlreadyFriends", "Ihr seid bereits Freunde.", "You are already friends."));
                return;
            }
            try {
                // Check existing request
                const existing = await db.collection("friendRequests")
                    .where("fromEmail", "==", myEmail)
                    .where("toEmail", "==", toEmail)
                    .get();
                if (!existing.empty) {
                    alert(msg("msgRequestSent", "Anfrage bereits gesendet.", "Request already sent."));
                    return;
                }
                // Check reverse request → auto-accept
                const reverse = await db.collection("friendRequests")
                    .where("fromEmail", "==", toEmail)
                    .where("toEmail", "==", myEmail)
                    .get();
                if (!reverse.empty) {
                    const doc = reverse.docs[0];
                    await acceptFriendRequest(doc.id, toEmail, targetName);
                    return;
                }
                await db.collection("friendRequests").add({
                    fromEmail: myEmail,
                    fromName: myName,
                    toEmail: toEmail,
                    timestamp: firebase.firestore.FieldValue.serverTimestamp()
                });
                alert(currentLang === "de" ? `Freundschaftsanfrage an ${targetName} gesendet! 👥` : `Friend request sent to ${targetName}! 👥`);
            } catch (e) {
                console.error(e);
                alert(msg("msgErrorSend", "Senden fehlgeschlagen.", "Could not send."));
            }
        }

        async function acceptFriendRequest(reqId, fromEmail, fromName) {
            if (!myEmail || !fromEmail) return;
            const friendEmail = String(fromEmail).trim().toLowerCase();
            if (!friendEmail || friendEmail === myEmail) return;

            try {
                // Atomare Updates: arrayUnion verhindert Race-Conditions mit
                // parallelen saveUserDataToCloud-Aufrufen und doppelten Einträgen.
                await db.collection("users").doc(myEmail).set({
                    friends: firebase.firestore.FieldValue.arrayUnion(friendEmail)
                }, { merge: true });

                await db.collection("users").doc(friendEmail).set({
                    friends: firebase.firestore.FieldValue.arrayUnion(myEmail)
                }, { merge: true });

                if (!myFriends.includes(friendEmail)) {
                    myFriends.push(friendEmail);
                }

                if (reqId) {
                    try { await db.collection("friendRequests").doc(reqId).delete(); } catch (e) {}
                }
                myFriendRequests = myFriendRequests.filter(r => r.id !== reqId);
                updateFriendRequestBadge();
                renderFriendRequests();
                renderFriendsList();
                alert(currentLang === "de" ? `Du bist jetzt mit ${fromName || "Spieler"} befreundet! 🎉` : `You are now friends with ${fromName || "player"}! 🎉`);
            } catch (e) {
                console.error(e);
                alert(currentLang === "de" ? "Fehler beim Annehmen." : "Error accepting request.");
            }
        }

        async function rejectFriendRequest(reqId) {
            try {
                await db.collection("friendRequests").doc(reqId).delete();
                myFriendRequests = myFriendRequests.filter(r => r.id !== reqId);
                updateFriendRequestBadge();
                renderFriendRequests();
            } catch (e) {
                console.error(e);
            }
        }

        async function removeFriend(friendEmail) {
            if (!await customConfirm(currentLang === "de" ? "Freund wirklich entfernen?" : "Really remove this friend?")) return;
            const email = String(friendEmail || "").trim().toLowerCase();
            if (!email) return;
            try {
                // Atomar entfernen – kein vollständiges Array-Überschreiben
                await db.collection("users").doc(myEmail).set({
                    friends: firebase.firestore.FieldValue.arrayRemove(email)
                }, { merge: true });
                await db.collection("users").doc(email).set({
                    friends: firebase.firestore.FieldValue.arrayRemove(myEmail)
                }, { merge: true });

                myFriends = myFriends.filter(e => e !== email);
                renderFriendsList();
            } catch (e) {
                console.error(e);
            }
        }

        // --- Leaderboard with Friends tab ---
        function switchLeaderboardTab(tab) {
            currentLbTab = tab;
            const globalBtn = document.getElementById("lb-tab-global");
            const friendsBtn = document.getElementById("lb-tab-friends");
            if (globalBtn) globalBtn.className = tab === "global" ? "btn-green" : "btn-blue";
            if (friendsBtn) friendsBtn.className = tab === "friends" ? "btn-green" : "btn-blue";
            openLeaderboard();
        }

        function switchLeaderboardMetric(metric) {
            const allowed = ["total", "monthly", "level"];
            currentLbMetric = allowed.includes(metric) ? metric : "total";
            const metricTotalBtn = document.getElementById("lb-metric-total");
            const metricMonthlyBtn = document.getElementById("lb-metric-monthly");
            const metricLevelBtn = document.getElementById("lb-metric-level");
            if (metricTotalBtn) metricTotalBtn.className = currentLbMetric === "total" ? "btn-green" : "btn-blue";
            if (metricMonthlyBtn) metricMonthlyBtn.className = currentLbMetric === "monthly" ? "btn-green" : "btn-blue";
            if (metricLevelBtn) metricLevelBtn.className = currentLbMetric === "level" ? "btn-green" : "btn-blue";
            openLeaderboard();
        }


        // --- NETZWERK & PEERJS SPIEL-LOGIK ---
        let peer = null;
        let hostConnection = null;
        let clientConnections = [];
        let isHost = false;
        let players = [];
        let currentPlayerIndex = 0;
        let pendingChoice = "";
        let currentTaskText = "";
        let currentRotation = 0;
        let nextTurnVotedPlayers = [];
        let nextRoundVotedPlayers = [];
        let currentSharedResult = null;
        let currentSharedResultKey = "";
        let lastWheelResult = null;
        const LOBBY_MODE_STORAGE_KEY = "wop_lobby_mode_v1";
        function normalizeLobbyMode(mode) {
            return String(mode || "").trim().toLowerCase() === "kids" ? "kids" : "adult";
        }
        let lobbyMode = "adult";
        try {
            lobbyMode = normalizeLobbyMode(localStorage.getItem(LOBBY_MODE_STORAGE_KEY) || "adult");
        } catch (_) {}
        function isKidsMode() {
            return lobbyMode === "kids";
        }
        window.isKidsMode = isKidsMode;

        function applyLobbyModeUI() {
            const t = translations[currentLang] || translations.de;
            const kids = isKidsMode();

            const setupSelect = document.getElementById("lobby-mode-select");
            if (setupSelect && setupSelect.value !== lobbyMode) setupSelect.value = lobbyMode;
            const setupHint = document.getElementById("ui-lobby-mode-hint");
            if (setupHint) setupHint.innerText = kids ? (t.modeHintKids || "") : (t.modeHintAdult || "");

            const waitSelect = document.getElementById("lobby-wait-mode-select");
            if (waitSelect && waitSelect.value !== lobbyMode) waitSelect.value = lobbyMode;
            const waitWrap = document.getElementById("lobby-wait-mode-wrap");
            if (waitWrap) waitWrap.classList.toggle("hidden", !(isHost && !gameStarted));

            const badgeText = kids ? (t.modeBadgeKids || "🧸 Kids Mode") : (t.modeBadgeAdult || "🎉 Party Mode (18+)");
            const waitBadge = document.getElementById("lobby-mode-badge");
            if (waitBadge) {
                waitBadge.innerText = badgeText;
                waitBadge.classList.toggle("lobby-mode-badge--kids", kids);
                waitBadge.classList.toggle("lobby-mode-badge--adult", !kids);
            }
            ["wop-mode-badge", "wheel-mode-badge"].forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                el.innerText = badgeText;
                el.classList.toggle("hidden", !kids);
            });

            const safetyHint = document.getElementById("creator-kids-safety-hint");
            if (safetyHint) {
                if (t.kidsSafetyHint) safetyHint.innerText = t.kidsSafetyHint;
                safetyHint.classList.toggle("hidden", !kids);
            }
            const ideaBtn = document.getElementById("ui-task-idea-btn");
            if (ideaBtn) ideaBtn.classList.toggle("hidden", !kids);

            const rowHorny = document.getElementById("status-row-horny");
            if (rowHorny) rowHorny.classList.toggle("hidden", kids);
            const rowAlcohol = document.getElementById("status-row-alcohol");
            if (rowAlcohol) rowAlcohol.classList.toggle("hidden", kids);

            const toiletLbl = document.getElementById("ui-toilet-label");
            if (toiletLbl) {
                const valEl = document.getElementById("toilet-level-value");
                const pct = valEl ? valEl.textContent : "0%";
                const txt = kids
                    ? (t.kidsToiletLabel || t.toiletLabel || "💧 Toilette")
                    : (t.toiletLabel || "💧 Blasenfüllstand / Pipi");
                toiletLbl.innerHTML = `${txt}: <span id="toilet-level-value">${pct}</span>`;
            }

            const emDesc = document.getElementById("ui-emergency-desc");
            if (emDesc) emDesc.innerText = kids && t.kidsEmergencyDesc ? t.kidsEmergencyDesc : t.emergencyDesc;
            const leakBtn = document.getElementById("ui-leak-btn");
            if (leakBtn) leakBtn.innerText = kids && t.kidsLeakBtn ? t.kidsLeakBtn : t.leakBtn;

            if (kids) {
                document.title = currentLang === "de"
                    ? "Wahrheit oder Pflicht – Kinder & Familie"
                    : currentLang === "nl"
                    ? "Waarheid of Opdracht – Kinderen & Familie"
                    : "Truth or Dare – Kids & Family";
            } else {
                document.title = currentLang === "de"
                    ? "Wahrheit oder Pflicht Partyspiel 🍻🚻"
                    : currentLang === "nl"
                    ? "Waarheid of Opdracht Partyspel 🍻🚻"
                    : "Truth or Dare Party Game 🍻🚻";
            }
            try { applyChristmasSeasonTexts(); } catch (_) {}
            try { renderPlayerStatuses(); } catch (_) {}
        }
        window.applyLobbyModeUI = applyLobbyModeUI;

        function onSetupLobbyModeChange(mode) {
            lobbyMode = normalizeLobbyMode(mode);
            try { localStorage.setItem(LOBBY_MODE_STORAGE_KEY, lobbyMode); } catch (_) {}
            applyLobbyModeUI();
        }
        window.onSetupLobbyModeChange = onSetupLobbyModeChange;

        function hostChangeLobbyMode(mode) {
            if (!isHost || gameStarted) return;
            lobbyMode = normalizeLobbyMode(mode);
            try { localStorage.setItem(LOBBY_MODE_STORAGE_KEY, lobbyMode); } catch (_) {}
            applyLobbyModeUI();
            if (activeLobbyCode) {
                sendData({ type: "SET_LOBBY_MODE", lobbyMode: lobbyMode });
                saveLobbySession(true);
                scheduleSaveGameState();
            }
        }
        window.hostChangeLobbyMode = hostChangeLobbyMode;

        const _recentKidsIdeaPicks = { truth: [], dare: [] };
        function fillTaskIdea() {
            if (!isKidsMode()) return;
            const t = translations[currentLang] || translations.de;
            const isTruth = pendingChoice === "truth";
            const bucketKey = isTruth ? "truth" : "dare";
            const pool = isTruth
                ? (t.kidsTruthIdeas || translations.de.kidsTruthIdeas)
                : (t.kidsDareIdeas || translations.de.kidsDareIdeas);
            if (!Array.isArray(pool) || !pool.length) return;
            const inp = document.getElementById("custom-task-input");
            if (!inp) return;
            const currentVal = String(inp.value || "").trim();
            const recent = _recentKidsIdeaPicks[bucketKey] || [];
            let candidates = pool.filter(item => {
                const clean = String(item || "").trim();
                return clean && clean !== currentVal && !recent.includes(clean);
            });
            if (!candidates.length) {
                _recentKidsIdeaPicks[bucketKey] = [];
                candidates = pool.filter(item => String(item || "").trim() !== currentVal);
            }
            if (!candidates.length) candidates = pool;
            const picked = candidates[Math.floor(Math.random() * candidates.length)];
            if (picked) {
                _recentKidsIdeaPicks[bucketKey].push(String(picked).trim());
                if (_recentKidsIdeaPicks[bucketKey].length >= Math.max(1, pool.length - 1)) {
                    _recentKidsIdeaPicks[bucketKey].shift();
                }
            }
            inp.value = picked || "";
            autoResizeTaskField(inp);
            inp.focus();
        }

        function autoResizeTaskField(el) {
            if (!el) return;
            try {
                el.style.height = "auto";
                const minH = 56;
                const maxH = 340;
                const nextH = Math.max(minH, el.scrollHeight || minH);
                if (nextH > maxH) {
                    el.style.height = maxH + "px";
                    el.style.overflowY = "auto";
                } else {
                    el.style.height = nextH + "px";
                    el.style.overflowY = "hidden";
                }
            } catch (e) {}
        }

        (function initAutoResizeTaskFields() {
            const attach = () => {
                ["custom-task-input", "player-answer-input"].forEach((id) => {
                    const el = document.getElementById(id);
                    if (!el || el.dataset.autoResizeBound === "1") return;
                    el.dataset.autoResizeBound = "1";
                    el.addEventListener("input", () => autoResizeTaskField(el));
                });
            };
            if (document.readyState === "loading") {
                document.addEventListener("DOMContentLoaded", attach);
            } else {
                attach();
            }
            window.addEventListener("resize", () => {
                ["custom-task-input", "player-answer-input"].forEach((id) => {
                    const el = document.getElementById(id);
                    if (el && !el.closest(".hidden")) autoResizeTaskField(el);
                });
            });
        })();
        window.fillTaskIdea = fillTaskIdea;

        // Spieler-Status wird innerhalb der Lobby synchronisiert.
        let playerStatuses = {};
        let recentTaskCreators = [];
        let lastCreatorForTarget = {};
        let lastCreatorByTargetAndChoice = {};
        let creatorCounts = {};

        let taskCompleted = false;
        let activeLobbyCode = "";
        // Spielphase: "lobby" | "wop" | "wheel" – wird in Firebase gespeichert,
        // damit Reload und Mid-Game-Joins den aktuellen Stand wiederherstellen.
        let gamePhase = "lobby";
        let gameStarted = false;
        let lobbyStateUnsubscribe = null;
        let lastSavedStateHash = "";
        let saveStateTimer = null;

// ==============================================================================
// 12. MULTIPLAYER LOBBY-TRANSPORT & SESSION-CACHING
// ==============================================================================
        // STABILE LOBBY-SESSION
        // Die Lobby endet nur noch über "Lobby verlassen".
        // Reload/App-Wechsel/kurze Netzwerkunterbrechungen führen
        // nicht mehr automatisch zum Verlassen der Lobby.
        // Session wird in localStorage + Cookie gehalten; der volle Spielstand
        // liegt in Firebase (lobbies/{code}), damit Host und Clients nach Reload
        // und Mid-Game-Joins denselben Zustand sehen – ohne lokalen Host-Speicher.
        // ==========================================================
        const LOBBY_STORAGE_KEY = "wop_active_lobby_v8";
        const LOBBY_COOKIE_NAME = "wop_lobby_session_v8";
        const RECONNECT_DELAY = 800;
        let reconnectTimer = null;
        let leavingLobbyManually = false;
        let restoringLobby = false;
        let reconnectAttempts = 0;

        // Firebase-Lobby-Transport: zuverlässiger als direkte WebRTC-Verbindungen
        // zwischen unterschiedlichen Netzwerken. Die vorhandene Firebase-Verbindung
        // wird als Lobby-Signalisierung und Spiel-Datenkanal verwendet.
        let lobbyUserUnsubscribe = null;
        let lobbyHostUnsubscribe = null;
        let lobbyHostEmail = "";
        let lobbyMessageSeq = 0;
        let lobbyLastHostSeq = 0;
        const lobbyProcessedClientSeq = {};

        function stopFirestoreLobbyTransport() {
            try { if (lobbyUserUnsubscribe) lobbyUserUnsubscribe(); } catch (e) {}
            try { if (lobbyHostUnsubscribe) lobbyHostUnsubscribe(); } catch (e) {}
            lobbyUserUnsubscribe = null;
            lobbyHostUnsubscribe = null;
            lobbyHostEmail = "";
            lobbyLastHostSeq = 0;
            Object.keys(lobbyProcessedClientSeq).forEach(k => delete lobbyProcessedClientSeq[k]);
        }

        async function setLobbyPresence(fields = {}) {
            if (!myEmail || !activeLobbyCode) return;
            const role = isHost ? "host" : (isSpectator ? "spectator" : "client");
            await db.collection("users").doc(myEmail).set({
                currentLobby: activeLobbyCode,
                lobbyRole: role,
                isSpectator: !!isSpectator,
                lobbyHostEmail: isHost ? myEmail : (lobbyHostEmail || ""),
                lobbyPrivate: false,
                ...fields,
                lastActive: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
        }

        async function clearLobbyPresence() {
            if (!myEmail) return;
            try {
                await db.collection("users").doc(myEmail).set({
                    currentLobby: "",
                    lobbyRole: "",
                    isSpectator: false,
                    lobbyHostEmail: "",
                    lobbyMessage: firebase.firestore.FieldValue.delete(),
                    hostMessage: firebase.firestore.FieldValue.delete()
                }, { merge: true });
            } catch (e) {}
        }

        function startHostFirestoreLobby() {
            stopFirestoreLobbyTransport();
            lobbyHostEmail = myEmail;

            lobbyUserUnsubscribe = db.collection("users")
                .where("currentLobby", "==", activeLobbyCode)
                .onSnapshot(snapshot => {
                    if (!isHost || leavingLobbyManually) return;

                    const nextPlayers = [];
                    const seenNames = new Set();
                    snapshot.forEach(doc => {
                        const d = doc.data() || {};
                        const name = getUserDisplayName(d, "Spieler");

                        if (normalizeLobbyCode(d.currentLobby) === normalizeLobbyCode(activeLobbyCode) && name) {
                            const oldPlayer = players.find(p => namesEqual(p, name));
                            const playerIsSpec = !!d.isSpectator || d.lobbyRole === "spectator";
                            const entry = {
                                name,
                                accessory: d.accessory || (oldPlayer && oldPlayer.accessory) || "",
                                eliminated: !!(oldPlayer && oldPlayer.eliminated),
                                isSpectator: playerIsSpec,
                                isLocal: false
                            };
                            nextPlayers.push(entry);
                            seenNames.add(String(name).trim().toLowerCase());

                            if (doc.id !== myEmail) {
                                const msg = d.lobbyMessage;
                                const seq = Number(msg && msg.seq) || 0;
                                const lastSeq = lobbyProcessedClientSeq[doc.id] || 0;

                                if (seq > lastSeq) {
                                    lobbyProcessedClientSeq[doc.id] = seq;
                                    const queue = [];
                                    if (Array.isArray(msg.recent) && msg.recent.length) {
                                        const sorted = [...msg.recent].sort((a, b) => (a.seq || 0) - (b.seq || 0));
                                        sorted.forEach(m => {
                                            if (m && m.seq > lastSeq && m.seq <= seq && m.data) {
                                                queue.push(m.data);
                                            }
                                        });
                                    } else if (msg && msg.data) {
                                        queue.push(msg.data);
                                    }

                                    // Bei aktivem WebSocket kommen Events bereits über lobby:data –
                                    // Firebase-Pfad hier überspringen, sonst doppelte Chat-Nachrichten.
                                    if (window.wopSocket && window.wopSocket.connected) {
                                        // nur Seq merken, keine zweite Verarbeitung
                                    } else {
                                        queue.forEach(itemData => {
                                            handleIncomingData(itemData);
                                            broadcastLobbyData(itemData);
                                        });
                                    }
                                }
                            }
                        }
                    });

                    // Pass & Play: lokale Sitze (kein Firebase-Account) behalten
                    (players || []).forEach(p => {
                        if (!p || !p.isLocal) return;
                        const key = String(getUserDisplayName(p) || "").trim().toLowerCase();
                        if (!key || seenNames.has(key)) return;
                        nextPlayers.push({
                            name: getUserDisplayName(p),
                            accessory: p.accessory || "",
                            eliminated: !!p.eliminated,
                            isSpectator: !!p.isSpectator,
                            isLocal: true,
                            localOwner: p.localOwner || "",
                            localOwnerEmail: p.localOwnerEmail || ""
                        });
                        seenNames.add(key);
                    });

                    // Host immer in der Liste (falls Snapshot verzögert)
                    if (myName) {
                        const hostKey = String(myName).trim().toLowerCase();
                        if (!seenNames.has(hostKey)) {
                            const oldHost = (players || []).find(p => namesEqual(p, myName));
                            nextPlayers.unshift({
                                name: myName,
                                accessory: (oldHost && oldHost.accessory) || equippedAccessory || "",
                                eliminated: !!(oldHost && oldHost.eliminated),
                                isSpectator: !!(oldHost && oldHost.isSpectator),
                                isLocal: false
                            });
                            seenNames.add(hostKey);
                        }
                    }

                    // Aktive Spieler (vor und während des Spiels) niemals versehentlich durch leere/verzögerte Snapshots droppen
                    (players || []).forEach(existingPlayer => {
                        if (!existingPlayer) return;
                        const eName = getUserDisplayName(existingPlayer);
                        if (!eName) return;
                        const eKey = String(eName).trim().toLowerCase();
                        if (!seenNames.has(eKey)) {
                            nextPlayers.push(existingPlayer);
                            seenNames.add(eKey);
                        }
                    });

                    const changed = JSON.stringify(players) !== JSON.stringify(nextPlayers);
                    players = nextPlayers;

                    if (changed) {
                        updatePlayerList();
                        saveLobbyPlayers();
                        broadcastLobbyData({ type: "UPDATE_PLAYERS", players });
                        scheduleSaveGameState();
                    } else {
                        updatePlayerList();
                    }
                }, () => {
                    if (!leavingLobbyManually) scheduleLobbyReconnect();
                });
        }

        function startClientFirestoreLobby(hostEmail) {
            stopFirestoreLobbyTransport();
            lobbyHostEmail = hostEmail;

            lobbyHostUnsubscribe = db.collection("users").doc(hostEmail)
                .onSnapshot(doc => {
                    if (!doc.exists || leavingLobbyManually || isHost) return;

                    const d = doc.data() || {};
                    if (normalizeLobbyCode(d.currentLobby) !== normalizeLobbyCode(activeLobbyCode)) return;

                    const msg = d.hostMessage;
                    const seq = Number(msg && msg.seq) || 0;
                    const prevSeq = lobbyLastHostSeq;

                    if (seq > prevSeq) {
                        lobbyLastHostSeq = seq;
                        const queue = [];
                        if (Array.isArray(msg.recent) && msg.recent.length) {
                            const sorted = [...msg.recent].sort((a, b) => (a.seq || 0) - (b.seq || 0));
                            sorted.forEach(m => {
                                if (m && m.seq > prevSeq && m.seq <= seq && m.data) {
                                    queue.push(m.data);
                                }
                            });
                        } else if (msg && msg.data) {
                            queue.push(msg.data);
                        }

                        // Wenn WebSocket aktiv ist, Firebase-Lobby-Messages ignorieren (verhindert Doppel-Events)
                        if (window.wopSocket && window.wopSocket.connected) return;
                        queue.forEach(itemData => {
                            handleIncomingData(itemData);
                        });
                    }
                }, () => {
                    if (!leavingLobbyManually) scheduleLobbyReconnect();
                });
        }

        let hostMessageBuffer = [];
        async function broadcastLobbyData(data, ack) {
            if (!activeLobbyCode || !isHost) {
                if (typeof ack === "function") ack({ ok: false });
                return;
            }
            window.activeLobbyCode = activeLobbyCode;

            // Ultraschneller WebSocket-Broadcast (< 15ms)
            if (window.wopSocket && window.wopSocket.connected) {
                if (typeof ack === "function") {
                    window.wopSocket.emit("lobby:data", { code: activeLobbyCode, data }, ack);
                } else {
                    window.wopSocket.emit("lobby:data", { code: activeLobbyCode, data });
                }
                return;
            }
            if (typeof ack === "function") ack({ ok: false, offline: true });

            lobbyMessageSeq++;
            const item = { seq: lobbyMessageSeq, data, sentAt: Date.now() };
            hostMessageBuffer.push(item);
            if (hostMessageBuffer.length > 8) hostMessageBuffer.shift();

            try {
                await db.collection("users").doc(myEmail).set({
                    hostMessage: {
                        seq: lobbyMessageSeq,
                        data,
                        recent: hostMessageBuffer,
                        sentAt: Date.now()
                    },
                    currentLobby: activeLobbyCode,
                    lobbyRole: "host",
                    lobbyHostEmail: myEmail,
                    lastActive: firebase.firestore.FieldValue.serverTimestamp()
                }, { merge: true });
            } catch (e) {}
        }

        let clientMessageBuffer = [];
        async function sendClientLobbyData(data, ack) {
            if (!activeLobbyCode || isHost) {
                if (typeof ack === "function") ack({ ok: false });
                return;
            }
            window.activeLobbyCode = activeLobbyCode;

            // Ultraschneller WebSocket-Broadcast (< 15ms)
            if (window.wopSocket && window.wopSocket.connected) {
                if (typeof ack === "function") {
                    window.wopSocket.emit("lobby:data", { code: activeLobbyCode, data }, ack);
                } else {
                    window.wopSocket.emit("lobby:data", { code: activeLobbyCode, data });
                }
                return;
            }
            if (typeof ack === "function") ack({ ok: false, offline: true });

            lobbyMessageSeq++;
            const item = { seq: lobbyMessageSeq, data, sentAt: Date.now() };
            clientMessageBuffer.push(item);
            if (clientMessageBuffer.length > 8) clientMessageBuffer.shift();

            try {
                await db.collection("users").doc(myEmail).set({
                    lobbyMessage: {
                        seq: lobbyMessageSeq,
                        data,
                        recent: clientMessageBuffer,
                        sentAt: Date.now()
                    },
                    currentLobby: activeLobbyCode,
                    lobbyRole: isSpectator ? "spectator" : "client",
                    isSpectator: !!isSpectator,
                    lobbyHostEmail: lobbyHostEmail,
                    lastActive: firebase.firestore.FieldValue.serverTimestamp()
                }, { merge: true });
            } catch (e) {}
        }


        // --- Cookie-Helfer (Session überlebt Seiten-Neustart / Browser-Restart) ---
        function setLobbyCookie(value, maxAgeSeconds = 3 * 60 * 60) {
            try {
                const secure = (typeof location !== "undefined" && location.protocol === "https:") ? "; Secure" : "";
                document.cookie = `${LOBBY_COOKIE_NAME}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${secure}`;
            } catch (e) {}
        }

        function getLobbyCookie() {
            try {
                const match = document.cookie.match(new RegExp("(?:^|; )" + LOBBY_COOKIE_NAME.replace(/([.$?*|{}()[\]\\/+^])/g, "\\$1") + "=([^;]*)"));
                return match ? decodeURIComponent(match[1]) : null;
            } catch (e) {
                return null;
            }
        }

        function clearLobbyCookie() {
            try {
                document.cookie = `${LOBBY_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
            } catch (e) {}
        }

        let _lastSavedLobbySessionKey = "";
        let _lastSavedLobbySessionAt = 0;
        function saveLobbySession(force = false) {
            if (!activeLobbyCode || leavingLobbyManually) return;
            const accruedSec = Math.max(0, (Number(sessionPlaySeconds) || 0) + (typeof getRoundElapsedSeconds === "function" ? getRoundElapsedSeconds() : 0));
            const payload = {
                code: activeLobbyCode,
                role: isHost ? "host" : (isSpectator ? "spectator" : "client"),
                isSpectator: !!isSpectator,
                name: myName,
                gameStarted: !!gameStarted,
                phase: gamePhase || (gameStarted ? "wop" : "lobby"),
                lobbyMode: normalizeLobbyMode(lobbyMode),
                sessionPlaySeconds: accruedSec,
                savedAt: Date.now()
            };
            const stableKey = `${payload.code}|${payload.role}|${payload.name}|${payload.gameStarted}|${payload.phase}|${payload.lobbyMode}`;
            const now = payload.savedAt;
            if (!force && stableKey === _lastSavedLobbySessionKey && (now - _lastSavedLobbySessionAt) < 5000) {
                return;
            }
            _lastSavedLobbySessionKey = stableKey;
            _lastSavedLobbySessionAt = now;
            try {
                localStorage.setItem(LOBBY_STORAGE_KEY, JSON.stringify(payload));
            } catch (e) {
                console.warn("Lobby-Session konnte nicht in localStorage gespeichert werden:", e);
            }
            // Cookie als Fallback / Browser-übergreifende Session
            try {
                setLobbyCookie(JSON.stringify(payload));
            } catch (e) {}
        }

        function getSavedLobbySession() {
            // Zuerst localStorage, dann Cookie
            let data = null;
            try {
                const raw = localStorage.getItem(LOBBY_STORAGE_KEY);
                if (raw) data = JSON.parse(raw);
            } catch (e) {}
            if (!data || !data.code || !data.role) {
                try {
                    const cookieRaw = getLobbyCookie();
                    if (cookieRaw) data = JSON.parse(cookieRaw);
                } catch (e) {}
            }
            if (!data || !data.code || !data.role) return null;
            // Veraltete Sessions (> 3 Stunden) automatisch verwerfen
            if (data.savedAt && (Date.now() - data.savedAt > 3 * 60 * 60 * 1000)) {
                clearSavedLobbySession();
                return null;
            }
            return data;
        }

        function clearSavedLobbySession() {
            try {
                localStorage.removeItem(LOBBY_STORAGE_KEY);
                localStorage.removeItem(LOBBY_STORAGE_KEY + "_players");
            } catch (e) {}
            clearLobbyCookie();
        }
        window.clearSavedLobbySession = clearSavedLobbySession;

        function saveLobbyPlayers() {
            // Nur noch als leichter Cache; der echte Stand liegt in Firebase lobbies/{code}
            if (!isHost || !activeLobbyCode) return;
            try {
                localStorage.setItem(
                    LOBBY_STORAGE_KEY + "_players",
                    JSON.stringify(Array.isArray(players) ? players : [])
                );
            } catch (e) {}
        }

        function loadLobbyPlayers() {
            try {
                const raw = localStorage.getItem(LOBBY_STORAGE_KEY + "_players");
                if (!raw) return [];
                const data = JSON.parse(raw);
                return Array.isArray(data) ? data : [];
            } catch (e) {
                return [];
            }
        }

        // --- Firebase-Spielzustand (automatisch, debounced, kein manuelles Host-Speichern) ---
        function buildGameStatePayload() {
            return {
                hostEmail: isHost ? myEmail : (lobbyHostEmail || ""),
                hostName: myName || "",
                players: Array.isArray(players) ? players : [],
                playerCount: (Array.isArray(players) ? players : []).filter(p => !p.isSpectator).length,
                phase: gamePhase || "lobby",
                gameStarted: !!gameStarted,
                lobbyMode: normalizeLobbyMode(lobbyMode),
                    chatFilterEnabled: !!chatFilterEnabled,
                lookingForPlayers: false,
                currentPlayerIndex: Number(currentPlayerIndex) || 0,
                pendingChoice: pendingChoice || "",
                currentTaskText: currentTaskText || "",
                currentTaskCreator: currentTaskCreator || "",
                currentRotation: Number(currentRotation) || 0,
                nextTurnVotedPlayers: Array.isArray(nextTurnVotedPlayers) ? nextTurnVotedPlayers : [],
                nextRoundVotedPlayers: Array.isArray(nextRoundVotedPlayers) ? nextRoundVotedPlayers : [],
                currentSharedResult: currentSharedResult || null,
                lastWheelResult: lastWheelResult || null,
                playerStatuses: playerStatuses || {},
                recentTaskCreators: Array.isArray(recentTaskCreators) ? recentTaskCreators : [],
                lastCreatorForTarget: (lastCreatorForTarget && typeof lastCreatorForTarget === 'object') ? lastCreatorForTarget : {},
                lastCreatorByTargetAndChoice: (lastCreatorByTargetAndChoice && typeof lastCreatorByTargetAndChoice === 'object') ? lastCreatorByTargetAndChoice : {},
                creatorCounts: (creatorCounts && typeof creatorCounts === 'object') ? creatorCounts : {},
                updatedAt: Date.now()
            };
        }

        function scheduleSaveGameState() {
            if (!isHost || !activeLobbyCode || leavingLobbyManually) return;
            if (saveStateTimer) clearTimeout(saveStateTimer);
            // Kurzer Debounce (~40ms) für schnelle Lobby-Sync-Reaktion
            saveStateTimer = setTimeout(() => {
                saveStateTimer = null;
                saveGameStateToFirebase();
            }, 40);
        }

        async function saveGameStateToFirebase() {
            if (!isHost || !activeLobbyCode || leavingLobbyManually) return;
            const payload = buildGameStatePayload();
            const hash = JSON.stringify({
                players: payload.players,
                phase: payload.phase,
                gameStarted: payload.gameStarted,
                lobbyMode: payload.lobbyMode,
                currentPlayerIndex: payload.currentPlayerIndex,
                pendingChoice: payload.pendingChoice,
                currentTaskText: payload.currentTaskText,
                currentTaskCreator: payload.currentTaskCreator,
                nextTurnVotedPlayers: payload.nextTurnVotedPlayers,
                nextRoundVotedPlayers: payload.nextRoundVotedPlayers,
                currentSharedResult: payload.currentSharedResult,
                lastWheelResult: payload.lastWheelResult,
                playerStatuses: payload.playerStatuses
            });
            if (hash === lastSavedStateHash) return;
            lastSavedStateHash = hash;
            try {
                await db.collection("lobbies").doc(activeLobbyCode).set(payload, { merge: true });
            } catch (e) {
                console.warn("Spielzustand konnte nicht in Firebase gespeichert werden:", e);
            }
        }

        function stopLobbyStateListener() {
            try { if (lobbyStateUnsubscribe) lobbyStateUnsubscribe(); } catch (e) {}
            lobbyStateUnsubscribe = null;
        }

        function startLobbyStateListener() {
            if (!activeLobbyCode) return;
            stopLobbyStateListener();
            lobbyStateUnsubscribe = db.collection("lobbies").doc(activeLobbyCode)
                .onSnapshot(doc => {
                    if (leavingLobbyManually) return;
                    if (!doc.exists) return;
                    const data = doc.data() || {};
                    // Host schreibt selbst – bei eigenem Write nicht erneut anwenden
                    if (isHost && data.hostEmail === myEmail && !restoringLobby) {
                        // Nur players-Liste von Presence kann sich unabhängig ändern;
                        // Phase etc. kommt vom Host selbst.
                        return;
                    }
                    applyGameStateFromFirebase(data);
                }, () => {
                    if (!leavingLobbyManually) scheduleLobbyReconnect();
                });
        }

        function applyGameStateFromFirebase(data) {
            if (!data || typeof data !== "object") return;

            const prevPhase = gamePhase;
            const prevIndex = currentPlayerIndex;
            const prevPendingChoice = pendingChoice;
            const prevTaskText = currentTaskText;
            const prevCreator = currentTaskCreator;
            const prevSharedKey = currentSharedResultKey;
            const prevStarted = gameStarted;

            if (Array.isArray(data.players) && data.players.length) {
                const prevList = players || [];
                players = data.players.map(ip => {
                    const prev = prevList.find(p => namesEqual(p, ip));
                    return normalizePlayerEntry(ip, prev);
                });
                // Admin/Master (auch als Zuschauer): lokale Pass-&-Play-Sitze nie verwerfen,
                // falls der Host-State sie mit isLocal liefert oder sie lokal noch bekannt sind
                if (myRole === "admin" || myRole === "master") {
                    prevList.forEach(p => {
                        if (p && p.isLocal && !players.some(m => namesEqual(m, p))) {
                            players.push(normalizePlayerEntry(p, p));
                        }
                    });
                }
                updatePlayerList();
            }
            if (data.playerStatuses && typeof data.playerStatuses === "object") {
                playerStatuses = data.playerStatuses;
                renderPlayerStatuses();
            }
            if (Array.isArray(data.recentTaskCreators)) {
                recentTaskCreators = data.recentTaskCreators;
            }
            if (data.lastCreatorForTarget && typeof data.lastCreatorForTarget === 'object') {
                lastCreatorForTarget = data.lastCreatorForTarget;
            }
            if (data.lastCreatorByTargetAndChoice && typeof data.lastCreatorByTargetAndChoice === 'object') {
                lastCreatorByTargetAndChoice = data.lastCreatorByTargetAndChoice;
            }
            if (data.creatorCounts && typeof data.creatorCounts === 'object') {
                creatorCounts = data.creatorCounts;
            }
            if (Array.isArray(data.chatMessages) && data.chatMessages.length) {
                try { mergeIncomingLobbyChatHistory(activeLobbyCode, data.chatMessages); } catch (_) {}
            }
            if (Array.isArray(data.nextTurnVotedPlayers)) {
                nextTurnVotedPlayers = data.nextTurnVotedPlayers;
            }
            if (Array.isArray(data.nextRoundVotedPlayers)) {
                const mergedVotes = [...data.nextRoundVotedPlayers];
                (nextRoundVotedPlayers || []).forEach(v => {
                    if (canControlPlayer(v) && !mergedVotes.some(m => namesEqual(m, v))) {
                        mergedVotes.push(v);
                    }
                });
                nextRoundVotedPlayers = mergedVotes;
                const countEl = document.getElementById("round-votes-count");
                const totalEl = document.getElementById("round-votes-total");
                const activeCount = (players || []).filter(p => !p.eliminated && !p.isSpectator).length;
                if (countEl) countEl.innerText = String(nextRoundVotedPlayers.length);
                if (totalEl) totalEl.innerText = String(activeCount);
                const nrb = document.getElementById("next-round-btn");
                if (nrb && !isSpectator) {
                    const wt = translations[currentLang] || translations.de;
                    const hasUnvoted = getNextControllableUnvotedName(nextRoundVotedPlayers);
                    nrb.disabled = !hasUnvoted;
                    if (!hasUnvoted && nextRoundVotedPlayers.length > 0) {
                        nrb.innerText = wt.wheelNextConfirmedBtn || "✅ Confirmed (Waiting for players…)";
                    } else {
                        nrb.innerText = wt.nextRoundBtn || "➡️ Next Round!";
                    }
                }
            }

            const phase = data.phase || "lobby";
            const started = !!data.gameStarted;
            currentPlayerIndex = Number(data.currentPlayerIndex) || 0;
            pendingChoice = data.pendingChoice || "";
            currentTaskText = data.currentTaskText || "";
            currentTaskCreator = data.currentTaskCreator || "";
            currentRotation = Number(data.currentRotation) || 0;
            currentSharedResult = data.currentSharedResult || null;
            lastWheelResult = (data.lastWheelResult && typeof data.lastWheelResult === "object") ? data.lastWheelResult : null;
            if (currentSharedResult) {
                currentSharedResultKey = [
                    String(currentSharedResult.targetPlayer || ""),
                    String(currentSharedResult.choice || ""),
                    String(currentSharedResult.taskText || ""),
                    String(currentSharedResult.resultText || "")
                ].join("|");
            } else {
                currentSharedResultKey = "";
            }

            gamePhase = phase;
            gameStarted = started;
            if (data.lobbyMode) {
                const nextMode = normalizeLobbyMode(data.lobbyMode);
                if (nextMode !== lobbyMode) {
                    lobbyMode = nextMode;
                }
                applyLobbyModeUI();
            }
            if (started || phase === "wop" || phase === "wheel") {
                try {
                    document.getElementById("setup")?.classList.add("hidden");
                    document.getElementById("lobby-wait-box")?.classList.remove("hidden");
                } catch (_) {}
            }
            if (typeof data.chatFilterEnabled === "boolean") {
                chatFilterEnabled = data.chatFilterEnabled;
                try { localStorage.setItem("wop_chat_filter_v1", chatFilterEnabled ? "1" : "0"); } catch (e) {}
            }

            const turnStateChanged = (prevPhase !== phase)
                || (prevIndex !== currentPlayerIndex)
                || (prevPendingChoice !== pendingChoice)
                || (prevTaskText !== currentTaskText)
                || (prevCreator !== currentTaskCreator)
                || (prevSharedKey !== currentSharedResultKey)
                || (prevStarted !== started);

            if (started && (phase === "wop" || phase === "wheel")) {
                // UI in die laufende Runde bringen (auch nach Reload / Mid-Game-Join)
                document.getElementById("setup")?.classList.add("hidden");
                document.getElementById("lobby-wait-box")?.classList.add("hidden");
                document.getElementById("leave-lobby-btn")?.classList.remove("hidden");
                document.getElementById("chat-box-container")?.classList.remove("hidden");
                document.getElementById("emergency-box")?.classList.remove("hidden");
                document.getElementById("player-status-panel")?.classList.remove("hidden");
                // Timer nur starten, wenn noch keiner läuft (Reload / Mid-Join)
                if (!roundTimerInterval && !roundTimerStart) startRoundTimer();
                const chatBoxEl = document.getElementById("chat-messages");
                if (chatBoxEl && chatBoxEl.children.length === 0) {
                    try { restoreLobbyChat(activeLobbyCode); } catch (_) {}
                }

                if (phase === "wop") {
                    document.getElementById("woP-phase")?.classList.remove("hidden");
                    document.getElementById("wheel-phase")?.classList.add("hidden");
                    // Prüfen, ob eine Unter-Sektion sichtbar ist; falls nicht (z.B. nach Reload oder Orientierungswechsel), immer updateWopTurn aufrufen
                    const choiceHidden = document.getElementById("wop-choice-area")?.classList.contains("hidden");
                    const creatorHidden = document.getElementById("creator-input-area")?.classList.contains("hidden");
                    const activeTaskHidden = document.getElementById("active-task-area")?.classList.contains("hidden");
                    const resultHidden = document.getElementById("result-feedback-area")?.classList.contains("hidden");
                    const waitHidden = document.getElementById("waiting-for-player-box")?.classList.contains("hidden");
                    const allSubAreasHidden = choiceHidden && creatorHidden && activeTaskHidden && resultHidden && waitHidden;

                    if (turnStateChanged || allSubAreasHidden) {
                        updateWopTurn();
                    }
                } else if (phase === "wheel") {
                    const wt = translations[currentLang] || translations.de;
                    document.getElementById("woP-phase")?.classList.add("hidden");
                    document.getElementById("wheel-phase")?.classList.remove("hidden");
                    const spinBtn = document.getElementById("spin-btn");
                    const wheel = document.getElementById("wheel-container");
                    const resultBox = document.getElementById("wheel-result-box");
                    if (lastWheelResult) {
                        const resolvedWheel = resolveWheelSector(lastWheelResult.sectorIndex, lastWheelResult);
                        if (wheel) {
                            const rot = Number(lastWheelResult.rotation != null ? lastWheelResult.rotation : currentRotation) || 0;
                            wheel.style.transform = `rotate(-${rot}deg)`;
                            wheel.innerText = wt.wheelResultBadge || "RESULT!";
                        }
                        const titleEl = document.getElementById("wheel-action-title");
                        const descEl = document.getElementById("wheel-action-desc");
                        if (titleEl) titleEl.innerText = resolvedWheel.title || "";
                        if (descEl) descEl.innerText = resolvedWheel.desc || "";
                        if (resultBox) resultBox.classList.remove("hidden");
                        if (spinBtn) {
                            spinBtn.disabled = true;
                            spinBtn.innerText = wt.wheelRoundFinishedBtn || "🎡 Round finished";
                        }
                        const nextRoundBtn = document.getElementById("next-round-btn");
                        if (nextRoundBtn) {
                            const hasUnvoted = getNextControllableUnvotedName(nextRoundVotedPlayers);
                            nextRoundBtn.disabled = isSpectator || !hasUnvoted;
                            if (!hasUnvoted && nextRoundVotedPlayers.length > 0) {
                                nextRoundBtn.innerText = wt.wheelNextConfirmedBtn || "✅ Confirmed (Waiting for players…)";
                            } else {
                                nextRoundBtn.innerText = wt.nextRoundBtn || "➡️ Next Round!";
                            }
                        }
                        const countEl = document.getElementById("round-votes-count");
                        const totalEl = document.getElementById("round-votes-total");
                        const activeCount = (players || []).filter(p => !p.eliminated && !p.isSpectator).length;
                        if (countEl) countEl.innerText = String((nextRoundVotedPlayers || []).length);
                        if (totalEl) totalEl.innerText = String(activeCount);
                    } else {
                        if (wheel) wheel.innerText = wt.wheelReady || "Rad bereit!";
                        if (resultBox) resultBox.classList.add("hidden");
                        if (spinBtn) {
                            spinBtn.disabled = true;
                            spinBtn.innerText = wt.wheelSpinningBtn || "🎡 Wheel spinning automatically...";
                        }
                        if (isHost && !window.__wheelSpinScheduled) {
                            window.__wheelSpinScheduled = true;
                            setTimeout(() => {
                                window.__wheelSpinScheduled = false;
                                if (isHost && activeLobbyCode && gameStarted && gamePhase === "wheel" && !lastWheelResult) {
                                    spinWheel();
                                }
                            }, 500);
                        }
                    }
                }
            } else if (!started) {
                // Noch Lobby-Wartezustand
                showLobbyUI(activeLobbyCode, !isHost);
            }
            saveLobbySession();
        }

        async function ensureLobbyDoc() {
            if (!isHost || !activeLobbyCode) return;
            try {
                await db.collection("lobbies").doc(activeLobbyCode).set({
                    hostEmail: myEmail,
                    hostName: myName || "",
                    players: players,
                    playerCount: (players || []).filter(p => !p.isSpectator).length,
                    phase: gamePhase || "lobby",
                    gameStarted: !!gameStarted,
                    lobbyMode: normalizeLobbyMode(lobbyMode),
                    lookingForPlayers: false,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    updatedAt: Date.now()
                }, { merge: true });
            } catch (e) {}
        }

        function showLobbyUI(code, client = false, options = {}) {
            document.getElementById("setup").classList.add("hidden");
            document.getElementById("lobby-wait-box").classList.remove("hidden");
            document.getElementById("leave-lobby-btn").classList.remove("hidden");
            document.getElementById("display-code").innerText = String(code).toUpperCase();
            document.getElementById("client-wait-msg").classList.toggle("hidden", !client);
            const localBox = document.getElementById("local-players-box");
            if (localBox) {
                if (!gameStarted && !isSpectator) localBox.classList.remove("hidden");
                else localBox.classList.add("hidden");
            }
            applyLobbyModeUI();
            saveLobbySession();
            updateOnlineStatus(true);
            window.activeLobbyCode = activeLobbyCode;
            try { restoreLobbyChat(activeLobbyCode); } catch (_) {}
            if (isHost && !(options && options.skipCreateEmit) && window.wopSocket && window.wopSocket.connected) {
                window.wopSocket.emit("lobby:create", {
                    code: activeLobbyCode,
                    restoring: !!restoringLobby,
                    settings: { lobbyMode: normalizeLobbyMode(lobbyMode) },
                    hostPlayer: { name: myName, email: myEmail, accessory: equippedAccessory }
                });
            }
        }

        function stopReconnectTimer() {
            if (reconnectTimer) {
                clearTimeout(reconnectTimer);
                reconnectTimer = null;
            }
        }

        function scheduleLobbyReconnect() {
            if (leavingLobbyManually || !activeLobbyCode || reconnectTimer) return;
            if (window.wopSocket && window.wopSocket.connected) return;
            if (reconnectAttempts >= 12) {
                // Zu viele Fehlversuche: tote Session verwerfen
                try { clearSavedLobbySession(); } catch (_) {}
                activeLobbyCode = "";
                window.activeLobbyCode = "";
                reconnectAttempts = 0;
                return;
            }

            reconnectAttempts++;
            const delay = Math.min(RECONNECT_DELAY * Math.max(1, Math.min(reconnectAttempts, 8)), 10000);
            const codeToCheck = activeLobbyCode;

            reconnectTimer = setTimeout(async () => {
                reconnectTimer = null;
                if (leavingLobbyManually || !codeToCheck) return;
                // Vor Rejoin prüfen, ob Lobby noch existiert
                try {
                    const r = await fetch("/api/lobby/" + encodeURIComponent(codeToCheck));
                    if (r.status === 404) {
                        try { clearSavedLobbySession(); } catch (_) {}
                        activeLobbyCode = "";
                        window.activeLobbyCode = "";
                        reconnectAttempts = 0;
                        return;
                    }
                } catch (_) {}
                reconnectLobby();
            }, delay);
        }

        function destroyPeerOnly() {
            try { if (hostConnection) hostConnection.close(); } catch (e) {}
            try { if (peer) peer.destroy(); } catch (e) {}
            hostConnection = null;
            peer = null;
            clientConnections = [];
        }

// ==============================================================================
// 13. SPIELABLAUF: LOBBY ERSTELLEN & BEITRETEN
// ==============================================================================
        async function hostGame(options = {}) {
            const restoring = !!options.restoring;
            restoringLobby = restoring;
            leavingLobbyManually = false;
            stopReconnectTimer();

            if (!myName || !myEmail) {
                if (!restoring) alert(msg("msgLoginFirst", "Bitte zuerst einloggen.", "Please log in first."));
                return;
            }

            isHost = true;

            if (!restoring || !activeLobbyCode) {
                const modeSel = document.getElementById("lobby-mode-select");
                if (modeSel) {
                    lobbyMode = normalizeLobbyMode(modeSel.value);
                    try { localStorage.setItem(LOBBY_MODE_STORAGE_KEY, lobbyMode); } catch (_) {}
                }
                activeLobbyCode = "vibe" + Math.random().toString(36).slice(2, 8);
                players = [{ name: getUserDisplayName({name: myName}, "Spieler"), accessory: equippedAccessory || "", eliminated: false, isSpectator: false, isLocal: false }];
            } else {
                // Restore: lokale Cache-Liste nur als Fallback – Firebase ist Quelle der Wahrheit
                const savedPlayers = loadLobbyPlayers();
                players = Array.isArray(savedPlayers) && savedPlayers.length ? savedPlayers : [];
            }

            destroyPeerOnly();
            stopFirestoreLobbyTransport();
            stopLobbyStateListener();
            if (!restoring) {
                gamePhase = "lobby";
                gameStarted = false;
                currentPlayerIndex = 0;
                currentSharedResult = null;
                nextTurnVotedPlayers = [];
                nextRoundVotedPlayers = [];
            }
            applyLobbyModeUI();
            saveLobbySession();
            updateOnlineStatus(true);
            window.activeLobbyCode = activeLobbyCode;
            try { restoreLobbyChat(activeLobbyCode); } catch (_) {}
            if (isHost && window.wopSocket && window.wopSocket.connected) {
                window.wopSocket.emit("lobby:create", {
                    code: activeLobbyCode,
                    restoring: !!restoring,
                    settings: { lobbyMode: normalizeLobbyMode(lobbyMode) },
                    hostPlayer: { name: myName, email: myEmail, accessory: equippedAccessory }
                });
            }

            try {
                await setLobbyPresence({
                    lobbyMessage: firebase.firestore.FieldValue.delete(),
                    hostMessage: firebase.firestore.FieldValue.delete()
                });
                startHostFirestoreLobby();
                startLobbyStateListener();
                // Beim Restore: ZUERST Firebase lesen, damit gameStarted/players nicht überschrieben werden
                if (restoring) {
                    try {
                        const lobbyDoc = await db.collection("lobbies").doc(activeLobbyCode).get();
                        if (lobbyDoc.exists) {
                            applyGameStateFromFirebase(lobbyDoc.data() || {});
                        }
                    } catch (e) {}
                    // Host darf nach Reload nicht als neuer Spieler hinzugefügt werden
                    if (Array.isArray(players) && players.length) {
                        const meIdx = players.findIndex(p => namesEqual(p, myName));
                        if (meIdx < 0) {
                            // Nur wenn wirklich nicht in der Liste (z.B. alter Cache) – Status aus Session
                            players.unshift({
                                name: myName,
                                accessory: equippedAccessory || "",
                                eliminated: false,
                                isSpectator: !!isSpectator
                            });
                        }
                    }
                }
                // Jetzt erst schreiben (mit korrektem gameStarted / players)
                await ensureLobbyDoc();
                if (!gameStarted) {
                    showLobbyUI(activeLobbyCode, false, { skipCreateEmit: true });
                    document.getElementById("start-btn")?.classList.remove("hidden");
                } else {
                    // Laufendes Spiel: kein Neustart-Button, Setup bleibt versteckt
                    document.getElementById("setup")?.classList.add("hidden");
                    document.getElementById("lobby-wait-box")?.classList.add("hidden");
                    document.getElementById("start-btn")?.classList.add("hidden");
                    document.getElementById("leave-lobby-btn")?.classList.remove("hidden");
                }
                updatePlayerList();
                saveLobbyPlayers();
                scheduleSaveGameState();
                restoringLobby = false;
            } catch (e) {
                restoringLobby = false;
                if (!restoring) {
                    alert(currentLang === "de"
                        ? "Lobby konnte nicht erstellt werden. Bitte erneut versuchen."
                        : "Could not create the lobby. Please try again.");
                }
            }
        }

        function clearLobbyJoinTimeout() {
            if (lobbyJoinTimeout) {
                clearTimeout(lobbyJoinTimeout);
                lobbyJoinTimeout = null;
            }
        }

        function normalizeLobbyCode(value) {
            return String(value || "")
                .trim()
                .replace(/\s+/g, "")
                .toLowerCase();
        }

        async function joinLobbyAsSpectator(code) {
            if (myRole !== "admin" && myRole !== "master") {
                alert(currentLang === "de"
                    ? "Nur Admins und Master können als Zuschauer beitreten."
                    : "Only Admins and Masters can join as spectators.");
                return;
            }
            if (code) {
                const input = document.getElementById("lobby-code-input");
                if (input) input.value = code;
            }
            await joinGame({ asSpectator: true });
        }

        async function joinGame(options = {}) {
            const restoring = !!options.restoring;
            const asSpectator = !!options.asSpectator;
            const input = document.getElementById("lobby-code-input");
            const rawCode = restoring ? String(activeLobbyCode || "") : (input ? input.value : "");
            const code = normalizeLobbyCode(rawCode);

            if (!code) {
                if (!restoring) alert(currentLang === "de" ? "Bitte gib einen Lobby-Code ein." : "Please enter a lobby code.");
                return;
            }

            if (!myName || !myEmail) {
                if (!restoring) alert(msg("msgLoginFirst", "Bitte zuerst einloggen.", "Please log in first."));
                return;
            }

            if (asSpectator) {
                if (myRole !== "admin" && myRole !== "master") {
                    if (!restoring) {
                        alert(currentLang === "de"
                            ? "Nur Admins und Master dürfen als Zuschauer beitreten."
                            : "Only Admins and Masters can join as spectators.");
                    }
                    return;
                }
                isSpectator = true;
            } else {
                isSpectator = false;
            }
            updateHUD();

            restoringLobby = restoring;
            leavingLobbyManually = false;
            stopReconnectTimer();
            activeLobbyCode = code;
            window.activeLobbyCode = code;
            try { restoreLobbyChat(code); } catch (_) {}
            // lobby:join folgt weiter unten mit Callback (wichtig für Admin/Master-Zuschauer bei laufender Runde)
            isHost = false;
            clearLobbyJoinTimeout();
            destroyPeerOnly();
            stopFirestoreLobbyTransport();

            try {
                let hostEmail = "";
                let lobbyFoundOnServer = false;
                try {
                    const lRes = await fetch(`/api/lobby/${encodeURIComponent(code)}`);
                    if (lRes.ok) {
                        const lData = await lRes.json();
                        if (lData && lData.lobby) {
                            lobbyFoundOnServer = true;
                            hostEmail = lData.lobby.hostEmail || lData.lobby.host || "";
                            if (lData.lobby.settings && lData.lobby.settings.lobbyMode) {
                                lobbyMode = normalizeLobbyMode(lData.lobby.settings.lobbyMode);
                                applyLobbyModeUI();
                            }
                        }
                    }
                } catch (_) {}

                // Socket-Join mit Callback: bestätigt Lobby auch bei laufender Runde
                let socketJoinOk = false;
                if (window.wopSocket && window.wopSocket.connected) {
                    try {
                        socketJoinOk = await new Promise((resolve) => {
                            const t = setTimeout(() => resolve(false), 4000);
                            window.wopSocket.emit("lobby:join", {
                                code: code,
                                player: { name: myName, email: myEmail, accessory: equippedAccessory },
                                isSpectator: !!isSpectator
                            }, (cb) => {
                                clearTimeout(t);
                                if (cb && cb.success && cb.lobby) {
                                    lobbyFoundOnServer = true;
                                    if (!hostEmail) hostEmail = cb.lobby.hostEmail || cb.lobby.host || "";
                                    if (cb.lobby.settings && cb.lobby.settings.lobbyMode) {
                                        lobbyMode = normalizeLobbyMode(cb.lobby.settings.lobbyMode);
                                        applyLobbyModeUI();
                                    }
                                    resolve(true);
                                } else {
                                    resolve(false);
                                }
                            });
                        });
                    } catch (_) {}
                }

                if (!hostEmail) {
                    try {
                        const snap = await db.collection("users")
                            .where("currentLobby", "==", code)
                            .get();

                        snap.forEach(doc => {
                            const d = doc.data() || {};
                            if (!hostEmail && (d.lobbyRole === "host" || doc.id === d.lobbyHostEmail)) {
                                hostEmail = doc.id;
                            }
                        });
                    } catch (_) {}
                }

                // Fallback: Host-E-Mail aus Lobby-Dokument (wichtig für Admin/Master-Zuschauer
                // bei bereits laufender Runde, wenn Presence/API den Host nicht liefert)
                if (!hostEmail) {
                    try {
                        const lobbyDocEarly = await db.collection("lobbies").doc(code).get();
                        if (lobbyDocEarly.exists) {
                            const ld = lobbyDocEarly.data() || {};
                            hostEmail = String(ld.hostEmail || ld.host || "").trim();
                            lobbyFoundOnServer = true;
                        }
                    } catch (_) {}
                }

                // Zuschauer (Admin/Master): Lobby existiert, auch ohne sofortige Host-Mail beitreten
                if (!hostEmail && asSpectator) {
                    try {
                        const lobbyDocSpec = await db.collection("lobbies").doc(code).get();
                        if (lobbyDocSpec.exists) {
                            const ld = lobbyDocSpec.data() || {};
                            hostEmail = String(ld.hostEmail || ld.host || "").trim();
                            lobbyFoundOnServer = true;
                            // Auch ohne hostEmail: Zuschauer darf State laden und beobachten
                            if (!hostEmail) {
                                hostEmail = myEmail; // Platzhalter – State kommt über lobbies/{code}
                            }
                        }
                    } catch (_) {}
                }

                // Admin/Master-Zuschauer: wenn API oder Socket die Lobby kennt, trotzdem beitreten
                if (!hostEmail && asSpectator && (lobbyFoundOnServer || socketJoinOk)) {
                    hostEmail = myEmail;
                }

                if (!hostEmail) {
                    // Session & Reconnect stoppen – sonst Endlos-404 / WebSocket-Reconnect auf tote Lobby
                    try { clearSavedLobbySession(); } catch (_) {}
                    try { stopReconnectTimer(); } catch (_) {}
                    try { flushPendingPlayTime(); } catch (_) {}
                    activeLobbyCode = "";
                    window.activeLobbyCode = "";
                    lobbyHostEmail = "";
                    restoringLobby = false;
                    if (!restoring) {
                        alert(currentLang === "de"
                            ? (asSpectator
                                ? "Lobby für Zuschauer nicht erreichbar. Code prüfen – die Runde muss auf dem Server aktiv sein (Host online)."
                                : "Lobby nicht gefunden. Prüfe den Lobby-Code – sie wurde beendet oder der Code ist falsch.")
                            : (asSpectator
                                ? "Lobby not reachable for spectators. Check the code – the round must be active on the server (host online)."
                                : "Lobby not found. Check the code – it may have ended or the code is wrong."));
                    }
                    return;
                }

                // Lobby-Beitritt auch während laufender Runde erlaubt (Mid-Game-Join),
                // inkl. unsichtbarer Admin/Master-Zuschauer-Modus.
                // Der Spielstand wird aus Firebase (lobbies/{code}) wiederhergestellt.
                lobbyHostEmail = hostEmail;

                await setLobbyPresence({
                    lobbyMessage: firebase.firestore.FieldValue.delete()
                });

                startClientFirestoreLobby(hostEmail);
                startLobbyStateListener();

                // Sofort vorhandenen Spielstand laden (auch wenn Runde schon läuft)
                try {
                    const lobbyDoc = await db.collection("lobbies").doc(code).get();
                    if (lobbyDoc.exists) {
                        const lobbyData = lobbyDoc.data() || {};
                        applyGameStateFromFirebase(lobbyData);
                        if (lobbyData.gameStarted) {
                            // Host bekommt neuen Spieler über Presence-Snapshot und speichert State
                        } else {
                            showLobbyUI(code, true);
                            document.getElementById("client-wait-msg").classList.remove("hidden");
                        }
                    } else {
                        showLobbyUI(code, true);
                        document.getElementById("client-wait-msg").classList.remove("hidden");
                    }
                } catch (e) {
                    showLobbyUI(code, true);
                    document.getElementById("client-wait-msg").classList.remove("hidden");
                }

                document.getElementById("display-code").innerText = code.toUpperCase();
                saveLobbySession();
                restoringLobby = false;
            } catch (e) {
                restoringLobby = false;
                if (!restoring) {
                    alert(currentLang === "de"
                        ? "Lobby konnte nicht beigetreten werden. Bitte Code prüfen."
                        : "Could not join the lobby. Please check the code.");
                }
            }
        }

        function reconnectLobby() {
            if (leavingLobbyManually || !activeLobbyCode) return;

            const saved = getSavedLobbySession();
            const role = saved?.role || (isHost ? "host" : (isSpectator ? "spectator" : "client"));
            const wasSpectator = !!saved?.isSpectator || role === "spectator";

            if (role === "host") hostGame({ restoring: true });
            else joinGame({ restoring: true, asSpectator: wasSpectator });
        }


        let roundTimerStart = 0;
        let roundTimerInterval = null;
        let sessionPlaySeconds = 0; // Spielzeit der gesamten Session (ein Timer bis Spielende)

        function formatTimer(sec) {
            sec = Math.max(0, Math.floor(Number(sec) || 0));
            const m = Math.floor(sec / 60);
            const s = sec % 60;
            return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
        }

        /** Lesbare Spieldauer: mm:ss oder h:mm */
        function formatPlayDuration(sec) {
            sec = Math.max(0, Math.floor(Number(sec) || 0));
            if (sec < 3600) {
                const m = Math.floor(sec / 60);
                const s = sec % 60;
                return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
            }
            const h = Math.floor(sec / 3600);
            const m = Math.floor((sec % 3600) / 60);
            return h + ":" + String(m).padStart(2, "0") + "h";
        }

        function getRoundElapsedSeconds() {
            if (!roundTimerStart) return 0;
            return Math.max(0, Math.floor((Date.now() - roundTimerStart) / 1000));
        }

        function updateRoundTimerDisplay() {
            const el = document.getElementById("hud-round-timer");
            const total = Math.max(0, (Number(sessionPlaySeconds) || 0) + getRoundElapsedSeconds());
            if (el) el.innerText = formatTimer(total);
        }

        function startRoundTimer() {
            // Ein Timer pro Spielsession – nicht neu starten, wenn schon läuft
            if (roundTimerStart && roundTimerInterval) {
                updateRoundTimerDisplay();
                return;
            }
            if (roundTimerInterval) {
                clearInterval(roundTimerInterval);
                roundTimerInterval = null;
            }
            if (!roundTimerStart) roundTimerStart = Date.now();
            updateRoundTimerDisplay();
            roundTimerInterval = setInterval(updateRoundTimerDisplay, 1000);
        }

        /** @param {boolean} [addToSession=true] vergangene Zeit zur Session addieren */
        function stopRoundTimer(addToSession = true) {
            if (roundTimerInterval) {
                clearInterval(roundTimerInterval);
                roundTimerInterval = null;
            }
            if (addToSession && roundTimerStart) {
                sessionPlaySeconds += getRoundElapsedSeconds();
            }
            roundTimerStart = 0;
            updateRoundTimerDisplay();
        }

        const PENDING_PLAYTIME_KEY = "wop_pending_playtime_v1";

        function readPendingPlayTime() {
            try {
                const raw = localStorage.getItem(PENDING_PLAYTIME_KEY);
                if (!raw) return null;
                const parsed = JSON.parse(raw);
                if (!parsed || !parsed.email || !parsed.elapsed) return null;
                if (parsed.savedAt && (Date.now() - parsed.savedAt > 12 * 60 * 60 * 1000)) {
                    localStorage.removeItem(PENDING_PLAYTIME_KEY);
                    return null;
                }
                return parsed;
            } catch (_) {
                return null;
            }
        }

        function clearPendingPlayTime() {
            try { localStorage.removeItem(PENDING_PLAYTIME_KEY); } catch (_) {}
        }

        function markPendingPlayTimeOnPageHide() {
            if (isSpectator || leavingLobbyManually || !activeLobbyCode || !myEmail) return;
            const elapsed = Math.max(0, (Number(sessionPlaySeconds) || 0) + (typeof getRoundElapsedSeconds === "function" ? getRoundElapsedSeconds() : 0));
            const hadActivity = (Number(sessionTruth) || 0) + (Number(sessionDare) || 0) + (Number(sessionXp) || 0) + (Number(sessionJokers) || 0) > 0;
            if (elapsed < 15 && !(hadActivity && elapsed >= 1)) return;
            try {
                localStorage.setItem(PENDING_PLAYTIME_KEY, JSON.stringify({
                    email: String(myEmail).trim().toLowerCase(),
                    code: String(activeLobbyCode || "").trim().toLowerCase(),
                    elapsed: Math.floor(elapsed),
                    savedAt: Date.now()
                }));
            } catch (_) {}
        }
        window.markPendingPlayTimeOnPageHide = markPendingPlayTimeOnPageHide;

        async function flushPendingPlayTime() {
            if (!myEmail) return;
            const pending = readPendingPlayTime();
            if (!pending) return;
            const cleanMe = String(myEmail).trim().toLowerCase();
            if (String(pending.email || "").trim().toLowerCase() !== cleanMe) return;
            const sec = Math.max(0, Math.floor(Number(pending.elapsed) || 0));
            clearPendingPlayTime();
            if (sec < 1) return;
            try {
                const res = await fetch("/api/user/record-playtime", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: cleanMe, elapsedSeconds: sec })
                });
                const data = await res.json().catch(() => ({}));
                if (res.ok && data.success) {
                    if (typeof data.totalPlaySeconds === "number") totalPlaySeconds = Math.max(Number(totalPlaySeconds) || 0, data.totalPlaySeconds);
                    if (typeof data.playSessionCount === "number") playSessionCount = Math.max(Number(playSessionCount) || 0, data.playSessionCount);
                    if (typeof saveProgressBackup === "function") saveProgressBackup();
                    if (typeof fillProfileStats === "function") fillProfileStats();
                }
            } catch (_) {}
        }
        window.flushPendingPlayTime = flushPendingPlayTime;

        /** Session-Spielzeit in Profil-Durchschnitt übernehmen (einmal pro Session) */
        let _sessionPlayRecorded = false;
        async function recordSessionPlayTime() {
            if (_sessionPlayRecorded || isSpectator || !myEmail) return;
            const elapsed = Math.max(0, Math.floor((Number(sessionPlaySeconds) || 0) + (typeof getRoundElapsedSeconds === "function" ? getRoundElapsedSeconds() : 0)));
            const hadActivity = (Number(sessionTruth) || 0) + (Number(sessionDare) || 0) + (Number(sessionXp) || 0) + (Number(sessionJokers) || 0) > 0;
            if (elapsed < 15 && !(hadActivity && elapsed >= 1)) return; // unter 15s ohne Aktivität ignorieren
            _sessionPlayRecorded = true;
            const recordedEmail = String(myEmail).trim().toLowerCase();
            clearPendingPlayTime();
            totalPlaySeconds = Math.max(0, Number(totalPlaySeconds) || 0) + elapsed;
            playSessionCount = Math.max(0, Number(playSessionCount) || 0) + 1;
            try {
                if (typeof saveProgressBackup === "function") saveProgressBackup();
                if (typeof fillProfileStats === "function") fillProfileStats();
            } catch (e) {}
            try {
                const res = await fetch("/api/user/record-playtime", {
                    method: "POST",
                    keepalive: true,
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: recordedEmail, elapsedSeconds: elapsed })
                });
                const data = await res.json().catch(() => ({}));
                if (res.ok && data.success && myEmail && String(myEmail).trim().toLowerCase() === recordedEmail) {
                    if (typeof data.totalPlaySeconds === "number") {
                        totalPlaySeconds = Math.max(Number(totalPlaySeconds) || 0, data.totalPlaySeconds);
                    }
                    if (typeof data.playSessionCount === "number") {
                        playSessionCount = Math.max(Number(playSessionCount) || 0, data.playSessionCount);
                    }
                    if (typeof saveProgressBackup === "function") saveProgressBackup();
                    if (typeof fillProfileStats === "function") fillProfileStats();
                }
            } catch (e) {
                try {
                    if (typeof saveUserDataToCloud === "function") await saveUserDataToCloud();
                } catch (_) {}
            }
        }

function resetSessionStats() {
            sessionTruth = 0;
            sessionDare = 0;
            sessionXp = 0;
            sessionCoins = 0;
            sessionJokers = 0;
            sessionPeakStreak = 0;
            sessionPlaySeconds = 0;
            _sessionPlayRecorded = false;
            stopRoundTimer(false);
            const el = document.getElementById("hud-round-timer");
            if (el) el.innerText = "00:00";
        }

        function trackSessionReward(isDare, xpGain, coinGain) {
            if (isDare) sessionDare++;
            else sessionTruth++;
            sessionXp += Math.max(0, Number(xpGain) || 0);
            sessionCoins += Math.max(0, Number(coinGain) || 0);
            if ((Number(gameStreak) || 0) > sessionPeakStreak) {
                sessionPeakStreak = Number(gameStreak) || 0;
            }
        }

        function showRoundStatsModal(reason) {
            // reason: "leave" | "leak"
            const modal = document.getElementById("round-stats-modal");
            if (!modal) return false;
            const de = currentLang === "de";
            const title = document.getElementById("ui-round-stats-title");
            const reasonEl = document.getElementById("ui-round-stats-reason");
            if (title) title.innerText = de ? "📊 Runden-Statistik" : "📊 Round Stats";
            if (reasonEl) {
                if (reason === "kick") {
                    const roleLbl = (String(window._lastEliminationByRole || "").toLowerCase() === "master")
                        ? (de ? "Master" : "Master")
                        : (de ? "Admin" : "Admin");
                    reasonEl.innerText = de
                        ? `🛡️ ${roleLbl}/Moderation hat dich wegen eines Regelverstoßes aus der Runde entfernt. Das ist kein Leak-Ausscheiden – bitte halte dich an Fairplay und die Spielregeln.`
                        : `🛡️ ${roleLbl}/moderation removed you from the round for a rule violation. This is not a leak elimination – please stick to fair play and the rules.`;
                } else if (reason === "leak") {
                    reasonEl.innerText = de
                        ? "Du bist ausgeschieden (Leak / musste pinkeln)."
                        : "You were eliminated (leak / had to pee).";
                } else {
                    reasonEl.innerText = de
                        ? "Du hast die Lobby verlassen."
                        : "You left the lobby.";
                }
            }
            const set = (id, val) => {
                const el = document.getElementById(id);
                if (el) el.innerText = String(val);
            };
            set("rs-truth", sessionTruth);
            set("rs-dare", sessionDare);
            set("rs-total", sessionTruth + sessionDare);
            set("rs-xp", sessionXp);
            set("rs-coins", sessionCoins);
            set("rs-streak", sessionPeakStreak);
            set("rs-jokers", sessionJokers);
            set("rs-daily", userStreak);
            // Aktuelle Runde + bisherige Session
            const totalSec = sessionPlaySeconds + getRoundElapsedSeconds();
            set("rs-time", formatTimer(totalSec));

            // Labels
            const L = (id, deT, enT) => {
                const el = document.getElementById(id);
                if (el) el.innerText = de ? deT : enT;
            };
            L("ui-rs-time-label", "Spielzeit", "Play time");
            L("ui-rs-truth-label", "Wahrheiten", "Truths");
            L("ui-rs-dare-label", "Pflichten", "Dares");
            L("ui-rs-total-label", "Aufgaben", "Tasks");
            L("ui-rs-xp-label", "XP verdient", "XP earned");
            L("ui-rs-coins-label", "Coins verdient", "Coins earned");
            L("ui-rs-streak-label", "Beste Streak", "Best streak");
            L("ui-rs-jokers-label", "Joker genutzt", "Jokers used");
            L("ui-rs-daily-label", "Tages-Streak", "Daily Streak");
            const closeBtn = document.getElementById("ui-round-stats-close");
            if (closeBtn) closeBtn.innerText = "OK";

            try { recordSessionPlayTime(); } catch (e) {}
            modal.classList.remove("hidden");
            return true;
        }

        function closeRoundStatsModal() {
            const modal = document.getElementById("round-stats-modal");
            if (modal) modal.classList.add("hidden");
            const action = _roundStatsPendingAction;
            _roundStatsPendingAction = null;
            if (action === "leave") {
                _doLeaveLobbyCleanup();
            } else if (action === "leak" || action === "kick") {
                // Leak und Admin/Master-Kick: zurück zum Startbildschirm / Lobby-Setup
                kickEliminatedPlayerToSetup();
            }
        }

        async function leaveLobby() {
            if (!await customConfirm(currentLang === 'de' ? "Möchtest du die Lobby wirklich verlassen?" : "Do you really want to leave the lobby?")) {
                return;
            }
            // Runden-Stats zeigen, wenn in dieser Session etwas passiert ist
            const hadSession = (sessionTruth + sessionDare + sessionXp + sessionJokers) > 0 || gameStarted;
            if (hadSession && showRoundStatsModal("leave")) {
                _roundStatsPendingAction = "leave";
                return;
            }
            _doLeaveLobbyCleanup();
        }

        function _doLeaveLobbyCleanup() {
            try { recordSessionPlayTime(); } catch (e) {}
            stopRoundTimer(true);
            leavingLobbyManually = true;
            stopReconnectTimer();
            if (isHost) {
                try {
                    sendData({
                        type: 'LOBBY_CLOSED',
                        message: currentLang === 'de' ? 'Der Host hat die Lobby verlassen. Die Lobby wurde beendet.' : 'The host has left the lobby. The lobby has been closed.'
                    });
                } catch (e) {}
            } else if (!isSpectator) {
                try { sendData({ type: 'LEAVE_LOBBY', playerName: myName }); } catch (e) {}
            }
            clearSavedLobbySession();
            cleanupAndResetLobby(true);
            resetSessionStats();
        }

        function handleLobbyClosed(data) {
            if (activeLobbyCode && !isHost) {
                try { recordSessionPlayTime(); } catch (e) {}
                try { stopRoundTimer(false); } catch (e) {}
                const msgText = (data && data.message) || (currentLang === "de" ? "Der Host hat die Lobby verlassen. Die Lobby wurde beendet." : "The host has left the lobby. The lobby has been closed.");
                alert(msgText);
                cleanupAndResetLobby(true);
                resetSessionStats();
                document.getElementById("setup")?.classList.remove("hidden");
                document.getElementById("lobby-wait-box")?.classList.add("hidden");
                document.getElementById("leave-lobby-btn")?.classList.add("hidden");
                document.getElementById("woP-phase")?.classList.add("hidden");
                document.getElementById("wheel-phase")?.classList.add("hidden");
                document.getElementById("player-status-panel")?.classList.add("hidden");
                document.getElementById("chat-box-container")?.classList.add("hidden");
                document.getElementById("emergency-box")?.classList.add("hidden");
            }
        }
        window.handleLobbyClosed = handleLobbyClosed;

        function cleanupAndResetLobby(manual = false) {
            if (!_sessionPlayRecorded) {
                try { recordSessionPlayTime(); } catch (e) {}
            }
            clearTimeout(window.__autoNextTurnTimer);
            window.__autoNextTurnTimer = null;
            if (manual) leavingLobbyManually = true;
            stopReconnectTimer();
            clearLobbyJoinTimeout();
            stopFirestoreLobbyTransport();
            stopLobbyStateListener();
            if (saveStateTimer) {
                clearTimeout(saveStateTimer);
                saveStateTimer = null;
            }
            clearLobbyPresence();

            const prevLobbyCode = activeLobbyCode;
            if (window.wopSocket && window.wopSocket.connected && prevLobbyCode) {
                try {
                    window.wopSocket.emit("lobby:leave", { code: prevLobbyCode, playerName: myName, isHost: !!isHost, isSpectator: !!isSpectator });
                } catch (e) {}
            }
            window.activeLobbyCode = "";

            if (peer) {
                try { peer.destroy(); } catch(e) {}
                peer = null;
            }

            hostConnection = null;
            clientConnections = [];
            isHost = false;
            isSpectator = false;
            currentTaskCreator = "";
            hostMessageBuffer = [];
            clientMessageBuffer = [];
            players = [];
            currentPlayerIndex = 0;
            activeLobbyCode = "";
            gamePhase = "lobby";
            gameStarted = false;
            currentSharedResult = null;
            currentSharedResultKey = "";
            lastWheelResult = null;
            window.__wheelSpinScheduled = false;
            nextTurnVotedPlayers = [];
            nextRoundVotedPlayers = [];
            playerStatuses = {};
            recentTaskCreators = [];
            lastCreatorForTarget = {};
            lastCreatorByTargetAndChoice = {};
            creatorCounts = {};
            lastSavedStateHash = "";
            _lastPlayerListKey = "";
            _lastPlayerStatusKey = "";
            _lastSavedLobbySessionKey = "";
            _lastSavedLobbySessionAt = 0;

            if (manual) {
                clearSavedLobbySession();
                if (prevLobbyCode) {
                    try {
                        const clean = String(prevLobbyCode).trim().toLowerCase();
                        sessionStorage.removeItem("wop_lobby_chat_v1_" + clean);
                        localStorage.removeItem("wop_lobby_chat_v1_" + clean);
                    } catch (_) {}
                }
            }

            updateHUD();
            updateOnlineStatus(true);

            document.getElementById("lobby-wait-box").classList.add("hidden");
            document.getElementById("woP-phase").classList.add("hidden");
            document.getElementById("wheel-phase").classList.add("hidden");
            document.getElementById("emergency-box").classList.add("hidden");
            document.getElementById("chat-box-container").classList.add("hidden");
            document.getElementById("player-status-panel")?.classList.add("hidden");
            document.getElementById("leave-lobby-btn").classList.add("hidden");
            document.getElementById("start-btn").classList.add("hidden");
            document.getElementById("client-wait-msg").classList.add("hidden");
            document.getElementById("setup").classList.remove("hidden");
            document.getElementById("chat-messages").innerHTML = "";
            try {
                lobbyMode = normalizeLobbyMode(localStorage.getItem(LOBBY_MODE_STORAGE_KEY) || "adult");
            } catch (_) {
                lobbyMode = "adult";
            }
            applyLobbyModeUI();
        }

        function sendData(data, ack) {
            if (!data) return;

            if (isHost) {
                const t = data && data.type;
                broadcastLobbyData(data, ack);
                // CHAT/PRIVATE: bereits lokal gerendert + in chatSeenIds – kein zweites handleIncomingData
                if (t !== "CHAT_MSG" && t !== "PRIVATE_MSG") {
                    handleIncomingData(data);
                }
            } else {
                sendClientLobbyData(data, ack);
            }
        }

        // Legacy PeerJS hooks bleiben als No-Op erhalten.
        function setupHostConnectionEvents(c) {}
        function setupClientConnectionEvents(c) {}

        function handlePlayerLeaving(leftName) {
            if (!leftName) return;
            const currentList = Array.isArray(players) ? players : [];
            const removedIdx = currentList.findIndex(p => namesEqual(p, leftName) && !p.isSpectator);
            const wasActivePlayer = removedIdx >= 0;
            const currentTurnPlayer = currentList[currentPlayerIndex];
            const currentTurnName = currentTurnPlayer ? getUserDisplayName(currentTurnPlayer) : "";
            const wasCurrentTurn = wasActivePlayer && currentTurnName && namesEqual(currentTurnName, leftName);
            const wasTaskCreator = !!(currentTaskCreator && namesEqual(currentTaskCreator, leftName));

            players = currentList.filter(p => !namesEqual(p, leftName));
            if (!wasActivePlayer) {
                // Zuschauer verlassen lautlos – keine Systemmeldung & kein Playerlist-Spam
                return;
            }

            // Ausstehende Votes des gegangenen Spielers entfernen, damit niemand blockiert
            nextTurnVotedPlayers = (nextTurnVotedPlayers || []).filter(n => !namesEqual(n, leftName));
            nextRoundVotedPlayers = (nextRoundVotedPlayers || []).filter(n => !namesEqual(n, leftName));

            if (gameStarted && gamePhase === "wop") {
                if (wasCurrentTurn) {
                    currentSharedResult = null;
                    currentSharedResultKey = "";
                    pendingChoice = "";
                    currentTaskText = "";
                    currentTaskCreator = "";
                    taskCompleted = false;
                    try {
                        document.getElementById("result-feedback-area")?.classList.add("hidden");
                        document.getElementById("active-task-area")?.classList.add("hidden");
                        document.getElementById("creator-input-area")?.classList.add("hidden");
                        document.getElementById("wop-choice-area")?.classList.add("hidden");
                    } catch (_) {}
                    // Durch das Entfernen aus `players` zeigt currentPlayerIndex bereits auf den nächsten Spieler
                } else {
                    if (removedIdx < currentPlayerIndex && currentPlayerIndex > 0) {
                        currentPlayerIndex--;
                    }
                    if (wasTaskCreator && pendingChoice && !currentTaskText && !currentSharedResult) {
                        currentTaskCreator = "";
                        if (isHost && players[currentPlayerIndex]) {
                            const targetName = getUserDisplayName(players[currentPlayerIndex]);
                            if (targetName && typeof assignTaskCreator === "function") {
                                assignTaskCreator(targetName, pendingChoice);
                            }
                        }
                    }
                }
            }

            updatePlayerList();
            saveLobbyPlayers();
            appendChat("System", currentLang === 'de' ? `${leftName} hat die Lobby verlassen.` : `${leftName} has left the lobby.`);

            if (gameStarted && gamePhase === "wop") {
                const activePlayers = players.filter(p => !p.eliminated && !p.isSpectator);
                if (currentSharedResult) {
                    const countEl = document.getElementById("next-votes-count");
                    const totalEl = document.getElementById("next-votes-total");
                    if (countEl) countEl.innerText = String(nextTurnVotedPlayers.length);
                    if (totalEl) totalEl.innerText = String(activePlayers.length);
                }
                if (wasCurrentTurn || (wasTaskCreator && !currentTaskText && !currentSharedResult)) {
                    updateWopTurn();
                }
                if (isHost && currentSharedResult && activePlayers.length > 0 && nextTurnVotedPlayers.length >= activePlayers.length) {
                    const nextData = { type: "EXECUTE_NEXT_TURN" };
                    broadcastLobbyData(nextData);
                    handleIncomingData(nextData);
                }
            } else if (gameStarted && gamePhase === "wheel") {
                const activeCount = players.filter(p => !p.eliminated && !p.isSpectator).length;
                const countEl = document.getElementById("round-votes-count");
                const totalEl = document.getElementById("round-votes-total");
                if (countEl) countEl.innerText = String(nextRoundVotedPlayers.length);
                if (totalEl) totalEl.innerText = String(activeCount);
                if (isHost && activeCount > 0 && nextRoundVotedPlayers.length >= activeCount) {
                    sendData({ type: "NEXT_ROUND" });
                }
            }

            if (isHost) {
                broadcastLobbyData({ type: 'UPDATE_PLAYERS', players: serializePlayersForSync() });
                scheduleSaveGameState();
            }
        }

        function handleIncomingData(data) {
            window.handleIncomingData = handleIncomingData;
            if (data.type === 'ADD_LOCAL_PLAYER') {
                if (isHost && !gameStarted && data.player && data.player.name) {
                    const nm = getUserDisplayName(data.player);
                    if (nm && !players.some(p => namesEqual(p, nm))) {
                        players.push(normalizePlayerEntry(data.player));
                        updatePlayerList();
                        saveLobbyPlayers();
                        broadcastLobbyData({ type: "UPDATE_PLAYERS", players: serializePlayersForSync() });
                        scheduleSaveGameState();
                    }
                }
            } else if (data.type === 'REMOVE_LOCAL_PLAYER') {
                if (isHost && !gameStarted && data.playerName) {
                    const idx = players.findIndex(p => namesEqual(p, data.playerName) && isLocalSeat(p));
                    if (idx >= 0) {
                        players.splice(idx, 1);
                        updatePlayerList();
                        saveLobbyPlayers();
                        broadcastLobbyData({ type: "UPDATE_PLAYERS", players: serializePlayersForSync() });
                        scheduleSaveGameState();
                    }
                }
            } else if (data.type === 'UPDATE_PLAYERS') {
                const incoming = Array.isArray(data.players) ? data.players : [];
                const prevList = players || [];
                // Eingehende Liste + lokale Sitze mergen (Clients können isLocal verlieren)
                const merged = incoming.map(ip => {
                    const prev = prevList.find(p => namesEqual(p, ip));
                    return normalizePlayerEntry(ip, prev);
                });
                prevList.forEach(p => {
                    if (p && p.isLocal && !merged.some(m => namesEqual(m, p))) {
                        merged.push(normalizePlayerEntry(p, p));
                    }
                });
                players = merged;
                updatePlayerList();
            } else if (data.type === 'LEAVE_LOBBY') {
                handlePlayerLeaving(data.playerName);
            } else if (data.type === 'LOBBY_CLOSED') {
                handleLobbyClosed(data);
            } else if (data.type === 'SET_LOBBY_MODE') {
                if (data.lobbyMode) {
                    lobbyMode = normalizeLobbyMode(data.lobbyMode);
                    applyLobbyModeUI();
                    if (isHost) scheduleSaveGameState();
                }
            } else if (data.type === 'START_GAME') {
                if (data.lobbyMode) {
                    lobbyMode = normalizeLobbyMode(data.lobbyMode);
                    applyLobbyModeUI();
                }
                const incoming = Array.isArray(data.players) ? data.players : [];
                const prevList = players || [];
                players = incoming.map(ip => {
                    const prev = prevList.find(p => namesEqual(p, ip));
                    const entry = normalizePlayerEntry(ip, prev);
                    entry.eliminated = false;
                    return entry;
                });
                // Lokale Sitze nicht verlieren, falls Start-Payload unvollständig
                prevList.forEach(p => {
                    if (p && p.isLocal && !players.some(m => namesEqual(m, p))) {
                        const entry = normalizePlayerEntry(p, p);
                        entry.eliminated = false;
                        players.push(entry);
                    }
                });
                // Frischen Zug erzwingen (kein alter pendingChoice/Creator von vorheriger Runde)
                gamePhase = "wop";
                currentPlayerIndex = 0;
                pendingChoice = "";
                currentTaskText = "";
                currentTaskCreator = "";
                taskCompleted = false;
                currentSharedResult = null;
                nextTurnVotedPlayers = [];
                nextRoundVotedPlayers = [];
                startGameUI();
            } else if (data.type === 'SUBMIT_CHOICE') {
                pendingChoice = data.choice;
                if (isHost) {
                    assignTaskCreator(data.playerName, data.choice);
                }
            } else if (data.type === 'ASSIGN_CREATOR') {
                currentTaskCreator = data.creatorName;
                pendingChoice = data.choice;
                setupCreatorUI(data.targetPlayer, data.choice, data.creatorName);
            } else if (data.type === 'SHOW_TASK') {
                currentTaskText = data.taskText;
                displayTaskScreen(data.targetPlayer, data.choice, data.taskText, data.creator);
                if (isHost) {
                    scheduleSaveGameState();
                }
            } else if (data.type === 'SHOW_RESULT') {
                currentSharedResult = {
                    targetPlayer: data.targetPlayer,
                    choice: data.choice,
                    taskText: data.taskText,
                    resultText: data.resultText
                };
                showFeedbackScreen(
                    data.targetPlayer,
                    data.choice,
                    data.taskText,
                    data.resultText
                );
                if (isHost) scheduleSaveGameState();
            } else if (data.type === 'FORCE_SKIP') {
                // Nur der Host verarbeitet FORCE_SKIP autoritativ und sendet einmalig SHOW_RESULT an alle
                if (!isHost) return;
                const targetName = data.targetPlayer || "";
                const byName = data.byPlayer || "";
                taskCompleted = true;
                const choiceText = data.choice || pendingChoice || "";
                const fallbackTask = currentLang === "de"
                    ? "Vor Aufgabenwahl mit Force-Skip ausgesetzt"
                    : "Skipped with Force-Skip before task selection";
                const taskText = data.taskText || currentTaskText || fallbackTask;
                const resultData = {
                    type: "SHOW_RESULT",
                    targetPlayer: targetName,
                    choice: choiceText,
                    taskText: taskText,
                    resultText: currentLang === "de"
                        ? `🚫 Von ${byName} mit Force-Skip-Joker ausgesetzt!`
                        : `🚫 Force-skipped by ${byName}!`
                };
                // Lokal anzeigen und an alle Clients verteilen
                handleIncomingData(resultData);
                broadcastLobbyData(resultData);
                scheduleSaveGameState();
            } else if (data.type === 'VOTE_NEXT_TURN') {
                handleNextTurnVote(data.playerName);
            } else if (data.type === 'EXECUTE_NEXT_TURN') {
                executeProceedToNextTurn();
            } else if (data.type === 'START_WHEEL') {
                gamePhase = "wheel";
                document.getElementById("woP-phase").classList.add("hidden");
                document.getElementById("wheel-phase").classList.remove("hidden");
                const wt = translations[currentLang] || translations.de;
                const spinBtn = document.getElementById("spin-btn");
                if (spinBtn) {
                    spinBtn.disabled = true;
                    spinBtn.innerText = wt.wheelSpinningBtn || "🎡 Wheel spinning automatically...";
                }
                const wheelResult = document.getElementById("wheel-result-box");
                if (wheelResult) wheelResult.classList.add("hidden");
                if (isHost) {
                    scheduleSaveGameState();
                    if (!window.__wheelSpinScheduled) {
                        window.__wheelSpinScheduled = true;
                        setTimeout(() => {
                            window.__wheelSpinScheduled = false;
                            if (isHost && activeLobbyCode && gameStarted && gamePhase === "wheel" && !lastWheelResult) {
                                spinWheel();
                            }
                        }, 500);
                    }
                }
            } else if (data.type === 'SPIN_WHEEL') {
                runWheelAnimation(data.sector, data.rotation);
            } else if (data.type === 'VOTE_NEXT_ROUND') {
                handleNextRoundVote(data.playerName);
            } else if (data.type === 'NEXT_ROUND') {
                nextRound();
            } else if (data.type === 'ELIMINATE') {
                if (Array.isArray(data.players) && data.players.length) {
                    // Bestehende Flags mergen (eliminated nicht verlieren)
                    const incoming = data.players;
                    players = incoming.map(ip => {
                        const prev = (players || []).find(p => namesEqual(p, ip));
                        return normalizePlayerEntry(ip, prev);
                    });
                }
                updatePlayerList();
                applyEliminationSideEffects(data.eliminatedName || null, {
                    reason: data.eliminationReason || "leak",
                    byRole: data.byRole || "admin"
                });
                if (isHost) scheduleSaveGameState();
            } else if (data.type === 'PLAYER_STATUS') {
                if (data.playerName && data.playerName !== 'undefined') {
                    const clamp = v => Math.max(0, Math.min(100, Number(v) || 0));
                    playerStatuses[data.playerName] = {
                        toilet: clamp(data.toilet),
                        horny: clamp(data.horny),
                        alcohol: clamp(data.alcohol),
                        thirst: clamp(data.thirst),
                        energy: clamp(data.energy)
                    };
                    renderPlayerStatuses();
                    if (isHost) scheduleSaveGameState();
                }
            } else if (data.type === 'CHAT_MSG') {
                const msgId = data.id || (`in_${data.timestamp || Date.now()}_${String(data.sender || "")}_${String(data.text || "").slice(0, 24)}`);
                if (typeof chatSeenIds !== "undefined" && chatSeenIds.has(msgId)) return;
                appendChat(data.sender, data.text, false, {
                    id: msgId,
                    isOwn: namesEqual(data.sender, myName),
                    timestamp: data.timestamp || Date.now()
                });
            } else if (data.type === 'ADMIN_END_ROUND') {
                if (gameStarted || (gamePhase && gamePhase !== "lobby")) {
                    const reason = data.reason || (currentLang === "de"
                        ? "⏹ Die Runde wurde von einem Admin beendet."
                        : "⏹ Round was ended by an admin.");
                    endRoundToLobby(reason);
                    if (isHost && !data.relay) {
                        try { sendData({ type: "ADMIN_END_ROUND", by: data.by || "Admin", reason: reason, relay: true }); } catch (e) {}
                    }
                }
            } else if (data.type === 'CHAT_FILTER_SET') {
                // Nur von Admin/Master-Steuerung – Clients übernehmen den Schalter
                if (typeof data.enabled === "boolean") {
                    chatFilterEnabled = data.enabled;
                    try { localStorage.setItem("wop_chat_filter_v1", chatFilterEnabled ? "1" : "0"); } catch (e) {}
                    updateAdminChatFilterUI();
                }
            } else if (data.type === 'PRIVATE_MSG') {
                // Privatnachricht: nur Absender und Empfänger sehen sie in der UI.
                // (Übertragung läuft weiterhin über den Host – Filter ist clientseitig.)
                const toName = data.to || "";
                const fromName = data.sender || "";
                if (namesEqual(fromName, myName)) {
                    // Eigene PN wurde schon lokal angezeigt – keine Duplikate.
                    return;
                }
                if (namesEqual(toName, myName)) {
                    const pmId = data.id || (`pm_in_${data.timestamp || Date.now()}_${String(fromName)}_${String(data.text || "").slice(0, 24)}`);
                    if (typeof chatSeenIds !== "undefined" && chatSeenIds.has(pmId)) return;
                    appendPrivateChat(fromName, toName, data.text, false, false, {
                        id: pmId,
                        timestamp: data.timestamp || Date.now()
                    });
                }
            }
        }

        let _lastPlayerListKey = "";
        function updatePlayerList(force = false) {
            const list = document.getElementById("player-list");
            if (!list) return;
            const listKey = [
                currentLang,
                isHost ? 1 : 0,
                isSpectator ? 1 : 0,
                gameStarted ? 1 : 0,
                activeLobbyCode || "",
                ...(players || []).map(p => [
                    getUserDisplayName(p),
                    String(p.accessory || ""),
                    p.eliminated ? 1 : 0,
                    p.isSpectator ? 1 : 0,
                    p.isLocal ? 1 : 0,
                    p.localOwner || "",
                    Number(p.level) || (typeof namesEqual === "function" && namesEqual(p, myName) ? userLevel : 0)
                ].join(":"))
            ].join("|");
            if (!force && listKey === _lastPlayerListKey && list.children.length === (players || []).length) {
                return;
            }
            _lastPlayerListKey = listKey;

            const rows = [];
            let nonSpectatorCount = 0;
            players.forEach((p, index) => {
                const playerName = getUserDisplayName(p);
                const accessory = String(p.accessory || "");
                const isSpec = !!p.isSpectator;
                if (!isSpec) nonSpectatorCount++;
                const specText = currentLang === "de" ? "Zuschauer" : currentLang === "nl" ? "Toeschouwer" : "Spectator";
                const specBadge = isSpec ? ` <span style="font-size:10px;color:#b388ff;font-weight:normal;">[${specText}]</span>` : "";
                let localBadge = "";
                if (isLocalSeat(p)) {
                    const ownerLabel = p.localOwner
                        ? (currentLang === "de" ? `Gerät von ${p.localOwner}` : currentLang === "nl" ? `Apparaat van ${p.localOwner}` : `${p.localOwner}'s device`)
                        : (currentLang === "de" ? "dieses Gerät" : currentLang === "nl" ? "dit apparaat" : "this device");
                    localBadge = ` <span style="font-size:10px;color:#67e8f9;font-weight:normal;">[${ownerLabel}]</span>`;
                }
                let removeBtn = "";
                if (!gameStarted && isLocalSeat(p) && (ownsLocalSeat(p) || isHost)) {
                    const safe = String(playerName).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
                    removeBtn = ` <button type="button" onclick="removeLocalPlayer('${safe}')" style="padding:1px 6px;font-size:10px;margin-left:4px;cursor:pointer;">✕</button>`;
                }
                const pLevel = Number(p.level) || (typeof namesEqual === "function" && namesEqual(p, myName) ? userLevel : 0);
                const nameWithRank = (typeof formatNameWithRank === "function") ? formatNameWithRank(playerName, pLevel, currentLang) : playerName;
                rows.push(`<li><b>${index + 1}.</b> ${accessory} ${nameWithRank} ${p.eliminated ? '❌' : ''}${specBadge}${localBadge}${removeBtn}</li>`);
            });
            list.innerHTML = rows.join("");
            const localBox = document.getElementById("local-players-box");
            if (localBox) {
                // Jeder Mitspieler (nicht Zuschauer) darf vor dem Start lokale Namen hinzufügen
                if (!gameStarted && !isSpectator && activeLobbyCode) localBox.classList.remove("hidden");
                else localBox.classList.add("hidden");
            }
            if (isHost && nonSpectatorCount >= 1) {
                document.getElementById("start-btn").classList.remove("hidden");
            } else if (isHost) {
                document.getElementById("start-btn").classList.add("hidden");
            }
            renderPlayerStatuses();
            refreshChatRecipientSelect();
        }

        /** Dropdown „An:“ im Chat mit aktuellen Mitspielern füllen (ohne sich selbst). */
        function refreshChatRecipientSelect() {
            const sel = document.getElementById("chat-recipient");
            if (!sel) return;
            const prev = sel.value || "all";
            const t = translations[currentLang] || translations.de;
            const allLabel = t.chatToAll || (currentLang === "de" ? "🌐 Alle (öffentlich)" : currentLang === "nl" ? "🌐 Iedereen (openbaar)" : "🌐 Everyone (public)");

            // Bestehende Optionen außer „all“ entfernen
            while (sel.options.length > 1) {
                sel.remove(1);
            }
            const allOpt = sel.options[0];
            if (allOpt) {
                allOpt.value = "all";
                allOpt.id = "ui-chat-to-all";
                allOpt.textContent = allLabel;
            }

            (players || []).forEach(p => {
                const name = getUserDisplayName(p);
                if (!name || namesEqual(name, myName)) return;
                const opt = document.createElement("option");
                opt.value = name;
                const elim = p.eliminated ? " ❌" : "";
                const spec = p.isSpectator ? (currentLang === "de" ? " [Zuschauer]" : " [Spectator]") : "";
                opt.textContent = "🔒 " + name + elim + spec;
                sel.appendChild(opt);
            });

            // Vorherige Auswahl beibehalten, falls der Spieler noch da ist
            const stillThere = Array.from(sel.options).some(o => o.value === prev);
            sel.value = stillThere ? prev : "all";
        }

        function getControllableStatusPlayers() {
            const list = [];
            const seen = new Set();
            const add = (name) => {
                const n = String(name || "").trim();
                if (!n || seen.has(n.toLowerCase())) return;
                seen.add(n.toLowerCase());
                list.push(n);
            };
            add(myName);
            (players || []).forEach(p => {
                const name = typeof p === "string" ? p : (p && p.name);
                if (!name) return;
                if (typeof p === "object" && p.isLocal) {
                    // Lokale Sitze auf diesem Gerät: Owner = ich
                    if (!p.localOwner || namesEqual(p.localOwner, myName) || namesEqual(p.localOwnerEmail, myEmail)) {
                        add(name);
                    }
                }
            });
            return list;
        }
        function getSelectedStatusPlayerName() {
            const sel = document.getElementById("status-player-select");
            const v = (sel && sel.value) || myName;
            return String(v || myName || "").trim();
        }
        function fillStatusPlayerSelect(preferred) {
            const sel = document.getElementById("status-player-select");
            const wrap = document.getElementById("status-player-select-wrap");
            if (!sel) return;
            const opts = getControllableStatusPlayers();
            sel.innerHTML = "";
            opts.forEach(name => {
                const o = document.createElement("option");
                o.value = name;
                o.textContent = name;
                sel.appendChild(o);
            });
            const want = preferred && opts.some(n => namesEqual(n, preferred))
                ? preferred
                : (opts.includes(myName) ? myName : opts[0]);
            if (want) sel.value = want;
            if (wrap) wrap.style.display = opts.length > 1 ? "" : "none";
        }
        function loadStatusSlidersForPlayer(playerName) {
            const st = playerStatuses[playerName] || {};
            ["toilet", "horny", "alcohol", "thirst", "energy"].forEach(kind => {
                const input = document.getElementById(kind + "-level");
                if (input) {
                    input.value = Math.max(0, Math.min(100, Number(st[kind]) || 0));
                }
            });
            updateOwnStatusPreview();
        }
        function onStatusPlayerSelectChange() {
            loadStatusSlidersForPlayer(getSelectedStatusPlayerName());
        }
        window.onStatusPlayerSelectChange = onStatusPlayerSelectChange;

        function setModalScrollLock(on) {
            try {
                if (on) {
                    if (!document.body.dataset.wopScrollY) {
                        document.body.dataset.wopScrollY = String(window.scrollY || window.pageYOffset || 0);
                    }
                    document.body.classList.add("wop-modal-scroll-lock");
                    document.documentElement.classList.add("wop-modal-scroll-lock");
                } else {
                    const y = Number(document.body.dataset.wopScrollY || 0);
                    document.body.classList.remove("wop-modal-scroll-lock");
                    document.documentElement.classList.remove("wop-modal-scroll-lock");
                    delete document.body.dataset.wopScrollY;
                    try { window.scrollTo(0, y); } catch (_) {}
                }
            } catch (_) {}
        }

        function openStatusSettingsModal() {
            applyLobbyModeUI();
            fillStatusPlayerSelect(getSelectedStatusPlayerName() || myName);
            loadStatusSlidersForPlayer(getSelectedStatusPlayerName());
            const modal = document.getElementById("status-settings-modal");
            if (modal) {
                modal.classList.remove("hidden");
                modal.style.display = "flex";
            }
            setModalScrollLock(true);
        }

        function closeStatusSettingsModal() {
            const modal = document.getElementById("status-settings-modal");
            if (modal) {
                modal.classList.add("hidden");
                modal.style.display = "";
            }
            setModalScrollLock(false);
        }
        window.openStatusSettingsModal = openStatusSettingsModal;
        window.closeStatusSettingsModal = closeStatusSettingsModal;

        function updateOwnStatusPreview() {
            ["toilet", "horny", "alcohol", "thirst", "energy"].forEach(kind => {
                const input = document.getElementById(kind + "-level");
                const label = document.getElementById(kind + "-level-value");
                if (input && label) label.textContent = input.value + "%";
            });
        }

        let publishStatusDebounceTimer = null;
        function publishOwnStatus() {
            const playerName = getSelectedStatusPlayerName() || myName;
            if (!playerName) return;
            const read = id => Number(document.getElementById(id)?.value || 0);
            const toilet = read("toilet-level");
            const horny = isKidsMode() ? 0 : read("horny-level");
            const alcohol = isKidsMode() ? 0 : read("alcohol-level");
            const thirst = read("thirst-level");
            const energy = read("energy-level");
            playerStatuses[playerName] = { toilet, horny, alcohol, thirst, energy };
            renderPlayerStatuses();

            if (publishStatusDebounceTimer) clearTimeout(publishStatusDebounceTimer);
            publishStatusDebounceTimer = setTimeout(() => {
                publishStatusDebounceTimer = null;
                sendData({ type: "PLAYER_STATUS", playerName, toilet, horny, alcohol, thirst, energy });
            }, 250);
        }

        let _lastPlayerStatusKey = "";
        function renderPlayerStatuses() {
            const container = document.getElementById("player-status-list");
            if (!container) return;
            const kids = isKidsMode();
            const safe = value => Math.max(0, Math.min(100, Number(value) || 0));
            const statusKey = currentLang + "|" + (kids ? "kids" : "adult") + "|" + JSON.stringify((players || []).map(p => {
                const name = getUserDisplayName(p);
                return [name, playerStatuses[name] || null];
            }));
            if (statusKey === _lastPlayerStatusKey && container.children.length === (players || []).length) {
                return;
            }
            _lastPlayerStatusKey = statusKey;

            const t = translations[currentLang] || translations.de;
            const allBars = [
                { key: "toilet", icon: "💧", short: kids ? (t.kidsToiletShort || t.toiletShort || "Toilette") : (t.toiletShort || (currentLang === "de" ? "Blasenfüllstand/Pipi" : "Bladder/Pee")), color: "#35b8ff" },
                { key: "horny", icon: "🔥", short: t.hornyShort || (currentLang === "de" ? "Horny" : "Horny"), color: "#ff5b9b" },
                { key: "alcohol", icon: "🍺", short: t.alcoholShort || (currentLang === "de" ? "Alkohol" : "Alcohol"), color: "#f0a500" },
                { key: "thirst", icon: "💧", short: kids ? (t.kidsThirstShort || t.thirstShort || "Durst") : (t.thirstShort || (currentLang === "de" ? "Durst" : "Thirst")), color: "#4fc3f7" },
                { key: "energy", icon: "😴", short: t.energyShort || (currentLang === "de" ? "Müdigkeit" : "Tiredness"), color: "#9b59b6" }
            ];
            const bars = kids ? allBars.filter(b => b.key !== "horny" && b.key !== "alcohol") : allBars;
            const frag = document.createDocumentFragment();
            players.forEach(p => {
                const name = getUserDisplayName(p);
                const status = playerStatuses[name] || {};
                const row = document.createElement("div");
                row.style.cssText = "padding:7px;border-radius:8px;background:rgba(255,255,255,.06)";
                let html = `<strong></strong>`;
                bars.forEach(b => {
                    const val = safe(status[b.key]);
                    html += `<div style="font-size:11px;margin-top:5px">${b.icon} ${b.short} ${val}%</div><div style="height:6px;background:#333;border-radius:8px;overflow:hidden"><div style="height:100%;width:${val}%;background:${b.color}"></div></div>`;
                });
                row.innerHTML = html;
                row.querySelector("strong").textContent = name;
                frag.appendChild(row);
            });
            container.innerHTML = "";
            container.appendChild(frag);
        }

        function startOnlineGame() {
            if (!isHost) return;
            if (!Array.isArray(players) || players.filter(p => !p.isSpectator).length < 1) {
                alert(currentLang === "de" ? "Keine Spieler in der Lobby." : "No players in the lobby.");
                return;
            }
            // isLocal-Flags explizit sichern und Eliminierungen aus vorheriger Runde zurücksetzen
            players = players.map(p => {
                const entry = normalizePlayerEntry(p, p);
                entry.eliminated = false;
                return entry;
            });
            gameStarted = true;
            gamePhase = "wop";
            currentPlayerIndex = 0;
            currentSharedResult = null;
            lastWheelResult = null;
            nextTurnVotedPlayers = [];
            nextRoundVotedPlayers = [];
            recentTaskCreators = [];
            lastCreatorForTarget = {};
            lastCreatorByTargetAndChoice = {};
            creatorCounts = {};
            // Wichtig: Zug-Zustand leeren – sonst bleibt pendingChoice/Creator vom letzten Spiel
            // und alle hängen sofort in „Warte auf Aufgabe…“
            pendingChoice = "";
            currentTaskText = "";
            currentTaskCreator = "";
            taskCompleted = false;
            saveLobbyPlayers();
            sendData({ type: 'START_GAME', players: serializePlayersForSync(), lobbyMode: normalizeLobbyMode(lobbyMode) });
            // startGameUI wird über sendData→handleIncomingData(START_GAME) einmal ausgeführt (Host)
            scheduleSaveGameState();
        }

        function startGameUI() {
            try { recordSessionPlayTime(); } catch (e) {}
            resetSessionStats();
            gameStarted = true;
            gamePhase = gamePhase === "wheel" ? "wheel" : "wop";
            applyLobbyModeUI();
            document.getElementById("auth-modal").classList.add("hidden");
            document.getElementById("account-modal").classList.add("hidden");
            document.getElementById("setup").classList.add("hidden");
            document.getElementById("lobby-wait-box").classList.add("hidden");
            document.getElementById("woP-phase").classList.remove("hidden");
            document.getElementById("emergency-box").classList.remove("hidden");
            document.getElementById("chat-box-container").classList.remove("hidden");
            document.getElementById("player-status-panel")?.classList.remove("hidden");
            document.getElementById("leave-lobby-btn").classList.remove("hidden");
            startRoundTimer();
            updateWopTurn();
            try { restoreLobbyChat(activeLobbyCode); } catch (_) {}
            if (isHost) scheduleSaveGameState();
        }

// ==============================================================================
// 14. SPIELABLAUF: WAHRHEIT ODER PFLICHT RUNDENLOGIK
// ==============================================================================
        /** Pass & Play: lokaler Mitspieler auf diesem Gerät? */
        function isLocalSeat(p) {
            return !!(p && p.isLocal === true);
        }

        function normalizePlayerEntry(p, prev) {
            const prevMatch = prev || null;
            const owner = (p && p.localOwner) || (prevMatch && prevMatch.localOwner) || "";
            const ownerEmail = (p && p.localOwnerEmail) || (prevMatch && prevMatch.localOwnerEmail) || "";
            const xp = (p && p.xp != null) ? Number(p.xp) : (prevMatch && prevMatch.xp != null ? Number(prevMatch.xp) : 0);
            let level = (p && p.level != null) ? Number(p.level) : 0;
            if (!level && xp > 0 && typeof levelFromXp === "function") level = levelFromXp(xp);
            else if (!level && prevMatch && prevMatch.level) level = Number(prevMatch.level) || 0;
            const entryEmail = (p && p.email) || (prevMatch && prevMatch.email) || "";
            return {
                name: (p && p.name) != null ? p.name : (prevMatch && prevMatch.name) || "",
                email: entryEmail ? String(entryEmail).trim().toLowerCase() : "",
                accessory: (p && p.accessory) || (prevMatch && prevMatch.accessory) || "",
                eliminated: !!(p && p.eliminated) || !!(prevMatch && prevMatch.eliminated),
                isSpectator: !!(p && p.isSpectator) || !!(prevMatch && prevMatch.isSpectator),
                isLocal: !!(p && p.isLocal) || !!(prevMatch && prevMatch.isLocal),
                localOwner: owner,
                localOwnerEmail: ownerEmail,
                xp: xp || 0,
                level: level || 0
            };
        }

        /** Besitzt dieser Account den lokalen Pass-&-Play-Sitz? */
        function ownsLocalSeat(p) {
            if (!isLocalSeat(p)) return false;
            if (p.localOwnerEmail && myEmail &&
                String(p.localOwnerEmail).toLowerCase() === String(myEmail).toLowerCase()) {
                return true;
            }
            if (p.localOwner && namesEqual(p.localOwner, myName)) return true;
            // Alte Sitze ohne Owner: nur Host (Rückwärtskompatibilität)
            if (!p.localOwner && !p.localOwnerEmail && isHost) return true;
            return false;
        }

        /**
         * Darf dieser Client den Zug für playerName steuern?
         * - eigener Account immer
         * - lokale Sitze nur, wenn man sie selbst hinzugefügt hat
         */
        function canControlPlayer(playerName) {
            if (isSpectator) return false;
            if (!playerName) return false;
            if (namesEqual(playerName, myName)) return true;
            const p = players.find(x => namesEqual(x, playerName));
            return ownsLocalSeat(p);
        }

        /** Nächster Name auf diesem Gerät, der noch nicht abgestimmt hat (Pass & Play) */
        function getNextControllableUnvotedName(votedList) {
            const voted = Array.isArray(votedList) ? votedList : [];
            const active = (players || []).filter(p => !p.eliminated && !p.isSpectator);
            for (const p of active) {
                const n = getUserDisplayName(p);
                if (!n) continue;
                if (voted.some(v => namesEqual(v, n))) continue;
                if (canControlPlayer(n)) return n;
            }
            return null;
        }

        function serializePlayersForSync() {
            return (players || []).map(p => {
                const isMe = typeof namesEqual === "function" && namesEqual(p, myName);
                const xp = isMe ? (Number(userXP) || 0) : (Number(p.xp) || 0);
                let level = isMe ? (Number(userLevel) || 0) : (Number(p.level) || 0);
                if (!level && xp > 0 && typeof levelFromXp === "function") level = levelFromXp(xp);
                const pEmail = p.isLocal ? "" : (p.email || (isMe ? myEmail : ""));
                return {
                    name: getUserDisplayName(p),
                    email: pEmail ? String(pEmail).trim().toLowerCase() : "",
                    accessory: p.accessory || "",
                    eliminated: !!p.eliminated,
                    isSpectator: !!p.isSpectator,
                    isLocal: !!p.isLocal,
                    localOwner: p.localOwner || "",
                    localOwnerEmail: p.localOwnerEmail || "",
                    xp,
                    level
                };
            });
        }

        function addLocalPlayer() {
            if (isSpectator) {
                alert(currentLang === "de"
                    ? "Zuschauer können keine Spieler hinzufügen."
                    : "Spectators cannot add players.");
                return;
            }
            if (!activeLobbyCode) {
                alert(currentLang === "de"
                    ? "Zuerst einer Lobby beitreten oder eine erstellen."
                    : "Join or create a lobby first.");
                return;
            }
            if (gameStarted) {
                alert(currentLang === "de"
                    ? "Während des Spiels keine neuen Spieler mehr."
                    : "Cannot add players after the game has started.");
                return;
            }
            const input = document.getElementById("local-player-name-input");
            const raw = (input && input.value || "").trim();
            if (!raw || raw.length < 2) {
                alert(currentLang === "de" ? "Bitte einen Namen eingeben (min. 2 Zeichen)." : "Please enter a name (min. 2 characters).");
                return;
            }
            if (raw.length > 20) {
                alert(currentLang === "de" ? "Name zu lang (max. 20 Zeichen)." : "Name too long (max. 20 characters).");
                return;
            }
            if (players.some(p => namesEqual(p, raw))) {
                alert(currentLang === "de" ? "Dieser Name ist schon in der Lobby." : "That name is already in the lobby.");
                return;
            }
            const entry = {
                name: raw,
                accessory: "",
                eliminated: false,
                isSpectator: false,
                isLocal: true,
                localOwner: myName || "",
                localOwnerEmail: myEmail || ""
            };
            if (isHost) {
                players.push(entry);
                if (input) input.value = "";
                updatePlayerList();
                saveLobbyPlayers();
                broadcastLobbyData({ type: "UPDATE_PLAYERS", players: serializePlayersForSync() });
                scheduleSaveGameState();
            } else {
                // Client: an Host senden; optimistisch lokal anzeigen
                players.push(entry);
                if (input) input.value = "";
                updatePlayerList();
                sendData({ type: "ADD_LOCAL_PLAYER", player: entry });
            }
        }

        function removeLocalPlayer(name) {
            if (gameStarted) return;
            const idx = players.findIndex(p => namesEqual(p, name) && isLocalSeat(p));
            if (idx < 0) return;
            const seat = players[idx];
            if (!ownsLocalSeat(seat) && !isHost) {
                alert(currentLang === "de"
                    ? "Du kannst nur Spieler entfernen, die du selbst hinzugefügt hast."
                    : "You can only remove players you added yourself.");
                return;
            }
            if (isHost) {
                players.splice(idx, 1);
                updatePlayerList();
                saveLobbyPlayers();
                broadcastLobbyData({ type: "UPDATE_PLAYERS", players: serializePlayersForSync() });
                scheduleSaveGameState();
            } else {
                const seatName = getUserDisplayName(seat);
                players.splice(idx, 1);
                updatePlayerList();
                sendData({ type: "REMOVE_LOCAL_PLAYER", playerName: seatName });
            }
        }

        function updateWopTurn() {
            if (gameStarted && !roundTimerInterval && !roundTimerStart) {
                try { startRoundTimer(); } catch (_) {}
            }
            if (currentSharedResult) {
                showFeedbackScreen(
                    currentSharedResult.targetPlayer,
                    currentSharedResult.choice,
                    currentSharedResult.taskText,
                    currentSharedResult.resultText
                );
                return;
            }

            // Skip eliminated players and spectators for turns!
            while (currentPlayerIndex < players.length && (players[currentPlayerIndex].eliminated || players[currentPlayerIndex].isSpectator)) {
                currentPlayerIndex++;
            }
            if (currentPlayerIndex >= players.length) {
                if (isHost) {
                    gamePhase = "wheel";
                    lastWheelResult = null;
                    sendData({ type: 'START_WHEEL' });
                }
                return;
            }

            let currentP = players[currentPlayerIndex];
            const currentPlayerName = getUserDisplayName(currentP, "Spieler");
            const localHint = isLocalSeat(currentP)
                ? (currentLang === "de"
                    ? ` <span style="font-size:12px;color:#67e8f9;">(dieses Gerät – bitte weitergeben)</span>`
                    : ` <span style="font-size:12px;color:#67e8f9;">(this device – pass it over)</span>`)
                : "";
            document.getElementById("wop-turn-title").innerHTML = translations[currentLang].turnTitle + `<span style="color: var(--primary-color);">${escapeHtml(currentPlayerName)}</span>${localHint}`;
            
            document.getElementById("wop-choice-area").classList.add("hidden");
            document.getElementById("creator-input-area").classList.add("hidden");
            document.getElementById("active-task-area").classList.add("hidden");
            document.getElementById("result-feedback-area").classList.add("hidden");
            document.getElementById("waiting-for-player-box").classList.add("hidden"); updateMinigameVisibility();

            // Zwischenzustand: Aufgabe bereits zugewiesen → Task-Screen wiederherstellen
            if (currentTaskText && pendingChoice) {
                displayTaskScreen(currentPlayerName, pendingChoice, currentTaskText, currentTaskCreator || "");
                return;
            }

            // Zwischenzustand: Wahl bereits getroffen, Creator erstellt noch die Aufgabe
            if (pendingChoice) {
                if (currentTaskCreator && canControlPlayer(currentTaskCreator) && !isSpectator) {
                    setupCreatorUI(currentPlayerName, pendingChoice, currentTaskCreator);
                    return;
                }
                document.getElementById("waiting-for-player-box").classList.remove("hidden"); updateMinigameVisibility();
                const creatorHint = currentTaskCreator ? ` (${currentTaskCreator})` : "";
                document.getElementById("waiting-info-text").innerText = currentLang === "de"
                    ? (isSpectator
                        ? `[Zuschauer] Warte auf Aufgabe für ${currentPlayerName}${creatorHint}…`
                        : (canControlPlayer(currentPlayerName)
                            ? `Warte auf die Aufgabe von ${currentTaskCreator || "einem Mitspieler"}…`
                            : `Warte, bis die Aufgabe für ${currentPlayerName} erstellt wird…`))
                    : (isSpectator
                        ? `[Spectating] Waiting for task for ${currentPlayerName}${creatorHint}…`
                        : (canControlPlayer(currentPlayerName)
                            ? `Waiting for a task from ${currentTaskCreator || "another player"}…`
                            : `Waiting for a task to be created for ${currentPlayerName}…`));
                updateForceJokerUI(currentPlayerName);
                return;
            }

            // Frischer Zug: Wahrheits-/Pflicht-Auswahl
            if (isSpectator) {
                document.getElementById("waiting-for-player-box").classList.remove("hidden"); updateMinigameVisibility();
                document.getElementById("waiting-info-text").innerText = (currentLang === 'de'
                    ? `[Zuschauer] Warte, bis ${currentPlayerName} wählt...`
                    : `[Spectating] Waiting for ${currentPlayerName} to choose...`);
                updateForceJokerUI(currentPlayerName);
            } else if (canControlPlayer(currentPlayerName)) {
                const selectBtn = document.getElementById("ui-select-btn");
                if (selectBtn) { selectBtn.disabled = false; selectBtn.style.opacity = ""; selectBtn.style.pointerEvents = ""; }
                document.getElementById("wop-choice-area").classList.remove("hidden");
                updateForceJokerUI(currentPlayerName);
            } else {
                document.getElementById("waiting-for-player-box").classList.remove("hidden"); updateMinigameVisibility();
                document.getElementById("waiting-info-text").innerText = (currentLang === 'de' ? `Warte, bis ${currentPlayerName} wählt...` : `Waiting for ${currentPlayerName} to choose...`);
                updateForceJokerUI(currentPlayerName);
            }
        }

        
        async function copyLobbyCode() {
            const code = String(activeLobbyCode || document.getElementById("display-code")?.textContent || "").trim().toUpperCase();
            const btn = document.getElementById("ui-copy-code-btn");
            const t = (translations[currentLang] || translations.de);
            if (!code || code === "————" || code.indexOf("—") >= 0) return;
            let ok = false;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(code);
                    ok = true;
                }
            } catch (e) {}
            if (!ok) {
                try {
                    const ta = document.createElement("textarea");
                    ta.value = code;
                    ta.setAttribute("readonly", "");
                    ta.style.position = "fixed";
                    ta.style.left = "-9999px";
                    document.body.appendChild(ta);
                    ta.select();
                    ok = document.execCommand("copy");
                    document.body.removeChild(ta);
                } catch (e2) { ok = false; }
            }
            if (btn) {
                const prev = btn.textContent;
                btn.textContent = ok ? (t.copyCodeDone || "✅ Kopiert!") : (t.copyCodeFail || "Kopieren fehlgeschlagen");
                btn.disabled = true;
                setTimeout(() => {
                    btn.disabled = false;
                    btn.textContent = t.copyCodeBtn || prev;
                }, 1500);
            }
        }
        window.copyLobbyCode = copyLobbyCode;

        let _wopChoiceLockUntil = 0;
        function submitWopChoice() {
            if (isSpectator) return;
            if (Date.now() < _wopChoiceLockUntil) return;
            const currentP = players[currentPlayerIndex];
            if (!currentP || !canControlPlayer(getUserDisplayName(currentP))) return;

            const button = document.getElementById("ui-select-btn");
            if (button && button.disabled) return;

            const choice = document.getElementById("wop-choice").value;
            if (choice !== "truth" && choice !== "dare") return;

            // Doppelklick-Schutz: 1,2s sperren + Button disable
            _wopChoiceLockUntil = Date.now() + 1200;
            pendingChoice = choice;
            if (button) {
                button.disabled = true;
                button.style.opacity = "0.6";
                button.style.pointerEvents = "none";
            }
            // Sofort lokal warten, damit kein Doppelklick / kein erneutes Anzeigen der Auswahl
            document.getElementById("wop-choice-area")?.classList.add("hidden");
            document.getElementById("waiting-for-player-box")?.classList.remove("hidden"); updateMinigameVisibility();
            document.getElementById("waiting-info-text").innerText = currentLang === "de"
                ? "Warte auf die Aufgabe von einem Mitspieler…"
                : "Waiting for a task from another player…";

            const actingName = getUserDisplayName(currentP);
            sendData({ type: 'SUBMIT_CHOICE', playerName: actingName, choice: choice });
            if (isHost) scheduleSaveGameState();
        }

        function assignTaskCreator(targetName, choice) {
            const activeOthers = players.filter(p => !p.eliminated && !p.isSpectator && !namesEqual(p, targetName));
            const targetDisplayName = getUserDisplayName({ name: targetName }, targetName);
            let chosenPlayer = null;

            if (activeOthers.length === 2) {
                // Bei exakt 3 Spielern in der Lobby (1 Zielspieler + 2 verbleibende Mitspieler):
                // Die beiden verbleibenden Spieler stellen streng abwechselnd die Aufgaben für diesen Spieler.
                const p1 = activeOthers[0];
                const p2 = activeOthers[1];
                const n1 = getUserDisplayName(p1);
                const n2 = getUserDisplayName(p2);
                const lastForTarget = lastCreatorForTarget[targetDisplayName];
                const lastGlobal = recentTaskCreators.length > 0 ? recentTaskCreators[recentTaskCreators.length - 1] : null;

                if (lastForTarget && namesEqual(lastForTarget, n1)) {
                    // Beim letzten Mal hat p1 für diesen Spieler gestellt -> Jetzt ist p2 dran
                    chosenPlayer = p2;
                } else if (lastForTarget && namesEqual(lastForTarget, n2)) {
                    // Beim letzten Mal hat p2 für diesen Spieler gestellt -> Jetzt ist p1 dran
                    chosenPlayer = p1;
                } else {
                    // Erstes Mal für diesen Zielspieler in der Partie:
                    if (lastGlobal && namesEqual(lastGlobal, n1)) {
                        chosenPlayer = p2;
                    } else if (lastGlobal && namesEqual(lastGlobal, n2)) {
                        chosenPlayer = p1;
                    } else {
                        const activeList = players.filter(p => !p.eliminated && !p.isSpectator);
                        const targetIdx = activeList.findIndex(p => namesEqual(p, targetDisplayName));
                        const nextActive = (targetIdx >= 0 && activeList.length > 1)
                            ? activeList[(targetIdx + 1) % activeList.length]
                            : null;
                        if (nextActive && namesEqual(nextActive, n2)) {
                            chosenPlayer = p2;
                        } else {
                            chosenPlayer = p1;
                        }
                    }
                }
            } else if (activeOthers.length >= 3) {
                // Bei mehr als 3 Spielern in der Lobby (> 2 Mitspieler):
                // Ausgewogene, abwechslungsreiche Zufallslogik ohne Wiederholungen
                const targetKey = targetDisplayName + "_" + (choice || "any");
                const lastSameChoiceCreator = lastCreatorByTargetAndChoice[targetKey];
                const lastTargetCreator = lastCreatorForTarget[targetDisplayName];
                const lastGlobal = recentTaskCreators.length > 0 ? recentTaskCreators[recentTaskCreators.length - 1] : null;

                // 1. Strikter Filter: Weder derselbe wie beim letzten Mal für diesen Spieler,
                // noch derselbe für diese Wahl (Truth vs Dare), noch der unmittelbar vorherige globale Ersteller
                let eligible = activeOthers.filter(p => {
                    const n = getUserDisplayName(p);
                    if (lastSameChoiceCreator && namesEqual(n, lastSameChoiceCreator)) return false;
                    if (lastTargetCreator && namesEqual(n, lastTargetCreator)) return false;
                    if (lastGlobal && namesEqual(n, lastGlobal)) return false;
                    return true;
                });

                // 2. Falls keine übrig (z.B. bei schnellen Runden): globalen Ersteller lockern
                if (eligible.length === 0) {
                    eligible = activeOthers.filter(p => {
                        const n = getUserDisplayName(p);
                        if (lastSameChoiceCreator && namesEqual(n, lastSameChoiceCreator)) return false;
                        if (lastTargetCreator && namesEqual(n, lastTargetCreator)) return false;
                        return true;
                    });
                }

                // 3. Falls noch immer keine: nur dieselbe Wahl ausschließen
                if (eligible.length === 0) {
                    eligible = activeOthers.filter(p => {
                        const n = getUserDisplayName(p);
                        if (lastSameChoiceCreator && namesEqual(n, lastSameChoiceCreator)) return false;
                        return true;
                    });
                }

                // 4. Fallback: alle verbleibenden aktiven Mitspieler
                if (eligible.length === 0) {
                    eligible = activeOthers;
                }

                // Balancierung nach bisheriger Aufgabenhäufigkeit:
                // Spieler mit den bisher wenigsten gestellten Aufgaben bevorzugen
                let minCount = Infinity;
                eligible.forEach(p => {
                    const n = getUserDisplayName(p);
                    const cnt = creatorCounts[n] || 0;
                    if (cnt < minCount) minCount = cnt;
                });
                const bestCandidates = eligible.filter(p => (creatorCounts[getUserDisplayName(p)] || 0) <= minCount);

                chosenPlayer = bestCandidates[Math.floor(Math.random() * bestCandidates.length)];
            } else if (activeOthers.length === 1) {
                // Bei 2 aktiven Spielern: Immer der einzige andere Spieler
                chosenPlayer = activeOthers[0];
            }

            const creatorName = chosenPlayer
                ? getUserDisplayName(chosenPlayer)
                : targetDisplayName;

            currentTaskCreator = creatorName;
            pendingChoice = choice;

            // Tracking für Wechsel, Historie & Balancierung aktualisieren
            lastCreatorForTarget[targetDisplayName] = creatorName;
            lastCreatorByTargetAndChoice[targetDisplayName + "_" + (choice || "any")] = creatorName;
            creatorCounts[creatorName] = (creatorCounts[creatorName] || 0) + 1;

            if (activeOthers.length > 1) {
                recentTaskCreators.push(creatorName);
                if (recentTaskCreators.length > 10) recentTaskCreators.shift();
            }

            // Host: lokal sofort Creator-UI (Broadcast schließt Sender aus / Doppel-Send vermeiden)
            setupCreatorUI(targetDisplayName, choice, creatorName);
            // An alle anderen
            if (isHost) {
                broadcastLobbyData({ type: 'ASSIGN_CREATOR', targetPlayer: targetName, choice: choice, creatorName: creatorName });
                scheduleSaveGameState();
            } else {
                sendData({ type: 'ASSIGN_CREATOR', targetPlayer: targetName, choice: choice, creatorName: creatorName });
            }
        }

        function setupCreatorUI(targetPlayer, choice, creatorName) {
            currentTaskCreator = creatorName;
            pendingChoice = choice;
            targetPlayer = getUserDisplayName({ name: targetPlayer }, "Spieler");
            creatorName = getUserDisplayName({ name: creatorName }, "Spieler");
            const isTruth = choice === "truth";
            const instruction = currentLang === 'de'
                ? (isTruth ? `Wähle eine Wahrheitsfrage für ${targetPlayer}:` : `Wähle eine Pflicht-Aufgabe für ${targetPlayer}:`)
                : (isTruth ? `Choose a truth question for ${targetPlayer}:` : `Choose a dare for ${targetPlayer}:`);

            document.getElementById("wop-choice-area").classList.add("hidden");
            document.getElementById("waiting-for-player-box").classList.add("hidden"); updateMinigameVisibility();
            document.getElementById("creator-input-area").classList.add("hidden");
            document.getElementById("creator-instruction-title").innerText = instruction;
            document.getElementById("creator-target-info").innerText = currentLang === 'de'
                ? `${isTruth ? "Wahrheit" : "Pflicht"} für ${targetPlayer} · von ${creatorName}`
                : currentLang === 'nl'
                ? `${isTruth ? "Waarheid" : "Opdracht"} voor ${targetPlayer} · van ${creatorName}`
                : `${isTruth ? "Truth" : "Dare"} for ${targetPlayer} · by ${creatorName}`;

            if (canControlPlayer(creatorName) && !isSpectator) {
                document.getElementById("creator-input-area").classList.remove("hidden");
                const ideaBtn = document.getElementById("ui-task-idea-btn");
                if (ideaBtn) ideaBtn.classList.toggle("hidden", !isKidsMode());
                const customInp = document.getElementById("custom-task-input");
                if (customInp) {
                    if (!customInp.dataset.activeTarget || customInp.dataset.activeTarget !== targetPlayer || customInp.dataset.activeChoice !== choice) {
                        customInp.value = "";
                        customInp.dataset.activeTarget = targetPlayer;
                        customInp.dataset.activeChoice = choice;
                    }
                    customInp.placeholder = currentLang === 'de'
                        ? (isTruth ? `Wahrheitsfrage für ${targetPlayer} eingeben...` : `Pflicht-Aufgabe für ${targetPlayer} eingeben...`)
                        : (isTruth ? `Enter a truth question for ${targetPlayer}...` : `Enter a dare for ${targetPlayer}...`);
                    autoResizeTaskField(customInp);
                }
            } else {
                document.getElementById("waiting-for-player-box").classList.remove("hidden"); updateMinigameVisibility();
                document.getElementById("waiting-info-text").innerText = (currentLang === 'de'
                    ? (isSpectator ? `[Zuschauer] Warte auf ${creatorName}...` : `Warte auf ${creatorName}...`)
                    : (isSpectator ? `[Spectating] Waiting for ${creatorName}...` : `Waiting for ${creatorName}...`));
            }
            updateForceJokerUI(targetPlayer);
        }

        function sendCustomTask() {
            if (isSpectator) return;
            const customTaskEl = document.getElementById("custom-task-input");
            let taskText = (customTaskEl ? customTaskEl.value : "").trim();
            const t = translations[currentLang] || translations.de;
            if (!taskText) { alert(t.alertTask); return; }
            if (textContainsProfanity(taskText) || (isKidsMode() && textContainsKidsBlockedTerms(taskText))) {
                alert(isKidsMode()
                    ? (t.kidsTaskBlocked || "🧸 Im Kinder- & Familienmodus sind nur freundliche, alkoholfreie und jugendfreie Fragen & Aufgaben erlaubt!")
                    : (typeof msg === "function" ? msg("msgChatBlocked", "Nachricht blockiert: Beleidigungen sind nicht erlaubt.", "Message blocked: insults are not allowed.") : "Nachricht blockiert."));
                return;
            }
            const currentP = players[currentPlayerIndex];
            if (!currentP) return;
            let targetPlayer = getUserDisplayName(currentP);
            currentTaskText = taskText;
            document.getElementById("creator-input-area").classList.add("hidden");
            if (customTaskEl) {
                customTaskEl.value = "";
                autoResizeTaskField(customTaskEl);
            }
            const creatorName = currentTaskCreator || myName;
            sendData({ type: 'SHOW_TASK', targetPlayer: targetPlayer, choice: pendingChoice, taskText: taskText, creator: creatorName });
            if (!isHost) {
                displayTaskScreen(targetPlayer, pendingChoice, taskText, creatorName);
            } else {
                scheduleSaveGameState();
            }
        }

        function displayTaskScreen(targetPlayer, choice, taskText, creator) {
            pendingChoice = choice || pendingChoice || "";
            currentTaskText = taskText || currentTaskText || "";
            currentTaskCreator = creator || currentTaskCreator || "";
            taskCompleted = false;

            const ansBtn = document.getElementById("ui-submit-answer-btn");
            const dareBtn = document.getElementById("ui-dare-done-btn");
            if (ansBtn) ansBtn.disabled = isSpectator;
            if (dareBtn) dareBtn.disabled = isSpectator;

            document.getElementById("wop-choice-area").classList.add("hidden");
            document.getElementById("creator-input-area").classList.add("hidden");
            document.getElementById("waiting-for-player-box").classList.add("hidden"); updateMinigameVisibility();
            document.getElementById("result-feedback-area")?.classList.add("hidden");

            if (canControlPlayer(targetPlayer) && !isSpectator) {
                document.getElementById("active-task-area").classList.remove("hidden");
                document.getElementById("task-title-text").innerText = choice === "truth"
                    ? (currentLang === 'de' ? "💡 WAHRHEIT" : currentLang === 'nl' ? "💡 WAARHEID" : "💡 TRUTH")
                    : (currentLang === 'de' ? "🔥 PFLICHT" : currentLang === 'nl' ? "🔥 OPDRACHT" : "🔥 DARE");
                document.getElementById("task-assigner-info").innerText = creator
                    ? ((currentLang === 'de' ? "Von: " : currentLang === 'nl' ? "Van: " : "From: ") + creator)
                    : "";
                document.getElementById("task-content-desc").innerText = taskText;
                
                if (choice === "truth") {
                    document.getElementById("answer-box").classList.remove("hidden");
                    document.getElementById("dare-box").classList.add("hidden");
                    const ansInp = document.getElementById("player-answer-input");
                    if (ansInp) {
                        ansInp.value = "";
                        autoResizeTaskField(ansInp);
                    }
                } else {
                    document.getElementById("answer-box").classList.add("hidden");
                    document.getElementById("dare-box").classList.remove("hidden");
                }

                // Skip-Joker-Button anzeigen, wenn Joker vorhanden
                const skipBox = document.getElementById("joker-skip-box");
                if (skipBox) {
                    if (jokerSkipCount > 0) {
                        skipBox.classList.remove("hidden");
                        const cnt = document.getElementById("joker-skip-btn-count");
                        if (cnt) cnt.innerText = String(jokerSkipCount);
                    } else {
                        skipBox.classList.add("hidden");
                    }
                }
                document.getElementById("joker-force-box")?.classList.add("hidden");
                document.getElementById("creator-joker-force-box")?.classList.add("hidden");
            } else {
                document.getElementById("active-task-area").classList.add("hidden");
                document.getElementById("waiting-for-player-box").classList.remove("hidden"); updateMinigameVisibility();
                const tp = getUserDisplayName({ name: targetPlayer }, targetPlayer);
                const rolePrefix = isSpectator ? (currentLang === 'de' ? "[Zuschauer] " : currentLang === 'nl' ? "[Toeschouwer] " : "[Spectator] ") : "";
                document.getElementById("waiting-info-text").innerText = currentLang === 'de'
                    ? `${rolePrefix}${tp} führt aus: „${taskText}“`
                    : currentLang === 'nl'
                    ? `${rolePrefix}${tp} voert uit: „${taskText}“`
                    : `${rolePrefix}${tp}'s task: "${taskText}"`;

                updateForceJokerUI(targetPlayer);
                document.getElementById("joker-skip-box")?.classList.add("hidden");
            }
        }

        function submitAnswer() {
            if (isSpectator || taskCompleted) return;
            const currentP = players[currentPlayerIndex];
            if (!currentP || !canControlPlayer(getUserDisplayName(currentP))) return;
            if (!pendingChoice || pendingChoice !== "truth") return;

            const ans = document.getElementById("player-answer-input").value.trim();
            if (!ans) { alert(translations[currentLang].alertAnswer); return; }
            if (textContainsProfanity(ans) || (isKidsMode() && textContainsKidsBlockedTerms(ans))) {
                notifyChatBlocked();
                return;
            }

            taskCompleted = true;
            const ansBtn = document.getElementById("ui-submit-answer-btn");
            const dareBtn = document.getElementById("ui-dare-done-btn");
            if (ansBtn) ansBtn.disabled = true;
            if (dareBtn) dareBtn.disabled = true;

            const choiceCopy = pendingChoice;
            const targetPlayerName = getUserDisplayName(currentP);
            const resultData = {
                type: 'SHOW_RESULT',
                targetPlayer: targetPlayerName,
                choice: choiceCopy,
                taskText: currentTaskText,
                resultText: currentLang === 'de' ? `Antwort: "${ans}"` : currentLang === 'nl' ? `Antwoord: "${ans}"` : `Answer: "${ans}"`
            };

            // Zuerst über WebSocket verteilen, dann sofort UI umschalten
            if (!isHost) {
                sendClientLobbyData(resultData);
            } else {
                broadcastLobbyData(resultData);
                scheduleSaveGameState();
            }
            handleIncomingData(resultData);

            // Belohnungs-/Cloud-Sync entkoppelt nach dem Frame, damit Umschalten ohne Verzögerung greift
            setTimeout(() => {
                try { finishTaskAndReward(choiceCopy, targetPlayerName); } catch (e) {}
            }, 0);
        }

        function submitDareDone() {
            if (isSpectator || taskCompleted) return;
            const currentP = players[currentPlayerIndex];
            if (!currentP || !canControlPlayer(getUserDisplayName(currentP))) return;
            if (!pendingChoice || pendingChoice !== "dare") return;

            taskCompleted = true;
            const ansBtn = document.getElementById("ui-submit-answer-btn");
            const dareBtn = document.getElementById("ui-dare-done-btn");
            if (ansBtn) ansBtn.disabled = true;
            if (dareBtn) dareBtn.disabled = true;

            const choiceCopy = pendingChoice;
            const targetPlayerName = getUserDisplayName(currentP);
            const resultData = {
                type: 'SHOW_RESULT',
                targetPlayer: targetPlayerName,
                choice: choiceCopy,
                taskText: currentTaskText,
                resultText: (currentLang === 'de' ? "Erfolgreich erfüllt! ✅" : currentLang === 'nl' ? "Succesvol voltooid! ✅" : "Successfully completed! ✅")
            };

            // Zuerst über WebSocket verteilen, dann sofort UI umschalten
            if (!isHost) {
                sendClientLobbyData(resultData);
            } else {
                broadcastLobbyData(resultData);
                scheduleSaveGameState();
            }
            handleIncomingData(resultData);

            setTimeout(() => {
                try { finishTaskAndReward(choiceCopy, targetPlayerName); } catch (e) {}
            }, 0);
        }

        function finishTaskAndReward(choice, explicitPlayerName) {
            const pName = explicitPlayerName || (players[currentPlayerIndex] ? getUserDisplayName(players[currentPlayerIndex]) : "");
            if (!pName || !canControlPlayer(pName)) return;
            // Cloud-Fortschritt und Session-Stats nur für den eingeloggten Account, nicht für Pass-&-Play-Gäste
            if (namesEqual(pName, myName)) {
                addRewards(choice === "dare");
            }
        }

        function showFeedbackScreen(targetPlayer, choice, taskText, resultText) {
            const resultKey = [
                String(targetPlayer || ""),
                String(choice || ""),
                String(taskText || ""),
                String(resultText || "")
            ].join("|");

            const isNewResult = resultKey !== currentSharedResultKey;
            currentSharedResult = {
                targetPlayer,
                choice,
                taskText,
                resultText
            };
            currentSharedResultKey = resultKey;

            document.getElementById("active-task-area").classList.add("hidden");
            document.getElementById("creator-input-area").classList.add("hidden");
            document.getElementById("wop-choice-area").classList.add("hidden");
            document.getElementById("waiting-for-player-box").classList.add("hidden"); updateMinigameVisibility();
            document.getElementById("joker-skip-box")?.classList.add("hidden");
            document.getElementById("joker-force-box")?.classList.add("hidden");
            document.getElementById("creator-joker-force-box")?.classList.add("hidden");
            document.getElementById("result-feedback-area").classList.remove("hidden");

            if (isNewResult) {
                const activeCount = players.filter(p => !p.eliminated && !p.isSpectator).length;
                const normalizedTarget = getUserDisplayName({ name: targetPlayer }, targetPlayer);
                if (activeCount > 1 && normalizedTarget) {
                    // Der aktive Spieler, der die Antwort gegeben oder Pflicht erfüllt hat,
                    // ist automatisch bestätigt und muss nicht erneut bestätigen.
                    nextTurnVotedPlayers = [normalizedTarget];
                } else {
                    nextTurnVotedPlayers = [];
                }
            }

            document.getElementById("feedback-player-name").innerText =
                currentLang === 'de'
                    ? `${targetPlayer} hat abgeschlossen!`
                    : currentLang === 'nl'
                    ? `${targetPlayer} is klaar!`
                    : `${targetPlayer} finished!`;

            document.getElementById("feedback-task-info").innerText =
                currentLang === 'de'
                    ? (taskText ? `Aufgabe: "${taskText}"` : "Vor Aufgabenwahl mit Force-Skip ausgesetzt")
                    : currentLang === 'nl'
                    ? (taskText ? `Opdracht: "${taskText}"` : "Overgeslagen met Force-Skip vóór taakkeuze")
                    : (taskText ? `Task: "${taskText}"` : "Skipped with Force-Skip before task selection");

            document.getElementById("feedback-result-box").innerText = resultText;

            const nextBtn = document.getElementById("next-turn-btn");
            const hasControllableUnvoted = getNextControllableUnvotedName(nextTurnVotedPlayers);

            if (isSpectator) {
                if (nextBtn) {
                    nextBtn.disabled = true;
                    nextBtn.innerText = currentLang === 'de' ? "👁️ [Zuschauer]" : currentLang === 'nl' ? "👁️ [Toeschouwer]" : "👁️ [Spectator]";
                }
            } else if (!hasControllableUnvoted) {
                if (nextBtn) {
                    nextBtn.disabled = true;
                    const isSelfTarget = canControlPlayer(targetPlayer);
                    nextBtn.innerText = isSelfTarget
                        ? (currentLang === 'de' ? "✅ Erledigt (Warte auf Mitspieler…)" : currentLang === 'nl' ? "✅ Klaar (Wachten op spelers…)" : "✅ Done (Waiting for players…)")
                        : (currentLang === 'de' ? "✅ Bestätigt" : currentLang === 'nl' ? "✅ Bevestigd" : "✅ Confirmed");
                }
            } else {
                if (nextBtn) {
                    nextBtn.disabled = false;
                    nextBtn.innerText = currentLang === 'de' ? "Weiter" : currentLang === 'nl' ? "Volgende" : "Next";
                }
            }

            const activeCount = players.filter(p => !p.eliminated && !p.isSpectator).length;
            document.getElementById("next-votes-count").innerText = String(nextTurnVotedPlayers.length);
            document.getElementById("next-votes-total").innerText = String(activeCount);

            if (isHost && activeCount > 0 && nextTurnVotedPlayers.length >= activeCount) {
                const nextData = { type: 'EXECUTE_NEXT_TURN' };
                broadcastLobbyData(nextData);
                handleIncomingData(nextData);
            }
        }

        function voteNextTurn() {
            if (isSpectator) return;
            if (!currentSharedResult) return;

            // Pass & Play: nächster noch offener Sitz auf diesem Gerät
            const voterName = getNextControllableUnvotedName(nextTurnVotedPlayers);
            if (!voterName) return;

            document.getElementById("next-turn-btn").disabled = true;

            const voteData = { type: 'VOTE_NEXT_TURN', playerName: voterName };

            // Eigene Bestätigung sofort lokal registrieren.
            handleIncomingData(voteData);

            // Host verarbeitet/broadcastet sie; Client sendet sie nur an den Host.
            if (!isHost) {
                sendClientLobbyData(voteData);
            } else {
                broadcastLobbyData(voteData);
            }
        }

        function handleNextTurnVote(pName) {
            const activePlayers = players.filter(p => !p.eliminated && !p.isSpectator);
            const activeNames = activePlayers.map(p => getUserDisplayName(p));
            if (!activeNames.some(n => namesEqual(n, pName))) return;
            if (!nextTurnVotedPlayers.some(n => namesEqual(n, pName))) {
                nextTurnVotedPlayers.push(getUserDisplayName({ name: pName }, pName));
            }

            document.getElementById("next-votes-count").innerText = nextTurnVotedPlayers.length;
            document.getElementById("next-votes-total").innerText = activePlayers.length;

            // Button wieder freigeben, solange auf diesem Gerät noch Stimmen fehlen (Pass & Play)
            {
                const nb = document.getElementById("next-turn-btn");
                if (nb && !isSpectator) {
                    const hasUnvoted = getNextControllableUnvotedName(nextTurnVotedPlayers);
                    nb.disabled = !hasUnvoted;
                    if (!hasUnvoted) {
                        const isSelfTarget = currentSharedResult && canControlPlayer(currentSharedResult.targetPlayer);
                        nb.innerText = isSelfTarget
                            ? (currentLang === 'de' ? "✅ Erledigt (Warte auf Mitspieler…)" : currentLang === 'nl' ? "✅ Klaar (Wachten op spelers…)" : "✅ Done (Waiting for players…)")
                            : (currentLang === 'de' ? "✅ Bestätigt" : currentLang === 'nl' ? "✅ Bevestigd" : "✅ Confirmed");
                    } else {
                        nb.innerText = currentLang === 'de' ? "Weiter" : currentLang === 'nl' ? "Volgende" : "Next";
                    }
                }
            }

            // Erst wenn wirklich jeder aktive Spieler bestätigt hat, geht es weiter.
            if (isHost && activePlayers.length > 0 && nextTurnVotedPlayers.length >= activePlayers.length) {
                const nextData = { type: 'EXECUTE_NEXT_TURN' };

                // Zuerst an alle Clients senden, damit Umschalten ohne lokale DOM-Verzögerung startet.
                broadcastLobbyData(nextData);
                handleIncomingData(nextData);

                // executeProceedToNextTurn() setzt den Vote-Status wieder zurück.
            }
        }

        function executeProceedToNextTurn() {
            currentSharedResult = null;
            currentSharedResultKey = "";
            pendingChoice = "";
            currentTaskText = "";
            taskCompleted = false;
            document.getElementById("result-feedback-area").classList.add("hidden");
            document.getElementById("active-task-area").classList.add("hidden");
            document.getElementById("creator-input-area").classList.add("hidden");
            document.getElementById("waiting-for-player-box").classList.add("hidden"); updateMinigameVisibility();
            document.getElementById("wop-choice-area")?.classList.add("hidden");
            const nextBtn = document.getElementById("next-turn-btn");
            if (nextBtn) {
                nextBtn.disabled = false;
                nextBtn.innerText = currentLang === 'de' ? "Weiter" : currentLang === 'nl' ? "Volgende" : "Next";
            }
            const selectBtn = document.getElementById("ui-select-btn");
            if (selectBtn) { selectBtn.disabled = false; selectBtn.style.opacity = ""; selectBtn.style.pointerEvents = ""; }
            nextTurnVotedPlayers = [];
            currentPlayerIndex++;
            updateWopTurn();
            if (isHost) scheduleSaveGameState();
        }

// ==============================================================================
// 15. GLÜCKSRAD-PHASE (ANIMATION & ABSTIMMUNG)
// ==============================================================================

        function getActiveWheelSectors() {
            const t = translations[currentLang] || translations.de;
            const kids = isKidsMode();
            const base = kids
                ? (Array.isArray(t.kidsWheelSectors) ? t.kidsWheelSectors.slice() : (translations.de.kidsWheelSectors || []).slice())
                : (Array.isArray(t.wheelSectors) ? t.wheelSectors.slice() : (translations.de.wheelSectors || []).slice());
            // Weihnachts-Sektoren zusätzlich nur bis 28.12.2026 (Europe/Berlin)
            if (typeof isChristmasDefaultSeason === "function" && isChristmasDefaultSeason()) {
                const x = kids ? t.kidsXmasWheelSectors : t.xmasWheelSectors;
                if (Array.isArray(x) && x.length > 0) return base.concat(x);
            }
            // Silvester-Sektoren zusätzlich 29.12.2026–01.01.2027 (ab 02.01.2027 wieder normal)
            if (typeof isSilvesterSeason === "function" && isSilvesterSeason()) {
                const s = kids ? t.kidsSilvesterWheelSectors : t.silvesterWheelSectors;
                if (Array.isArray(s) && s.length > 0) return base.concat(s);
            }
            return base;
        }

        function findWheelSectorIndexByTitle(title) {
            const clean = String(title || "").trim();
            if (!clean) return -1;
            const langs = ["de", "en", "nl"];
            const kids = isKidsMode();
            for (const l of langs) {
                const lt = translations[l];
                if (!lt) continue;
                let pool = kids
                    ? (Array.isArray(lt.kidsWheelSectors) ? lt.kidsWheelSectors.slice() : [])
                    : (Array.isArray(lt.wheelSectors) ? lt.wheelSectors.slice() : []);
                if (typeof isChristmasDefaultSeason === "function" && isChristmasDefaultSeason()) {
                    const x = kids ? lt.kidsXmasWheelSectors : lt.xmasWheelSectors;
                    if (Array.isArray(x)) pool = pool.concat(x);
                }
                if (typeof isSilvesterSeason === "function" && isSilvesterSeason()) {
                    const s = kids ? lt.kidsSilvesterWheelSectors : lt.silvesterWheelSectors;
                    if (Array.isArray(s)) pool = pool.concat(s);
                }
                const idx = pool.findIndex(item => item && String(item.title || "").trim() === clean);
                if (idx >= 0) return idx;
            }
            return -1;
        }

        function resolveWheelSector(sectorIndex, fallbackResult) {
            const sectors = getActiveWheelSectors();
            let idx = Number(sectorIndex);
            if (!Number.isInteger(idx) || idx < 0 || idx >= sectors.length) {
                if (fallbackResult && fallbackResult.title) {
                    idx = findWheelSectorIndexByTitle(fallbackResult.title);
                }
            }
            if (Number.isInteger(idx) && idx >= 0 && idx < sectors.length && sectors[idx]) {
                return sectors[idx];
            }
            if (fallbackResult && (fallbackResult.title || fallbackResult.desc)) {
                return { title: String(fallbackResult.title || ""), desc: String(fallbackResult.desc || "") };
            }
            return sectors[0] || { title: "", desc: "" };
        }

        function spinWheel() {
            if (isSpectator) return;
            window.__wheelSpinScheduled = false;
            const wt = translations[currentLang] || translations.de;
            const button = document.getElementById("spin-btn");
            if (button) {
                button.disabled = true;
                button.innerText = wt.wheelSpinningBtn || "🎡 Wheel spinning automatically...";
            }

            let sectors = getActiveWheelSectors();
            let idx = Math.floor(Math.random() * sectors.length);
            currentRotation += 1800 + (idx * (360 / sectors.length));
            sendData({ type: 'SPIN_WHEEL', sector: idx, rotation: currentRotation });
        }

        function runWheelAnimation(sectorIndex, rotationVal) {
            window.__wheelSpinScheduled = false;
            const spinLobbyCode = activeLobbyCode;
            const wt = translations[currentLang] || translations.de;
            const spinBtn = document.getElementById("spin-btn");
            if (spinBtn) {
                spinBtn.disabled = true;
                spinBtn.innerText = wt.wheelSpinningBtn || "🎡 Wheel spinning automatically...";
            }
            let wheel = document.getElementById("wheel-container");
            wheel.style.transform = `rotate(-${rotationVal}deg)`;
            setTimeout(() => {
                if (!activeLobbyCode || activeLobbyCode !== spinLobbyCode || gamePhase !== "wheel") return;
                const liveT = translations[currentLang] || translations.de;
                if (spinBtn) {
                    spinBtn.disabled = true;
                    spinBtn.innerText = liveT.wheelRoundFinishedBtn || "🎡 Round finished";
                }
                const selected = resolveWheelSector(sectorIndex, null);
                lastWheelResult = {
                    sectorIndex,
                    title: selected.title || "",
                    desc: selected.desc || "",
                    rotation: Number(rotationVal) || 0
                };
                wheel.innerText = liveT.wheelResultBadge || "RESULT!";
                document.getElementById("wheel-action-title").innerText = selected.title || "";
                document.getElementById("wheel-action-desc").innerText = selected.desc || "";
                document.getElementById("wheel-result-box").classList.remove("hidden");
                const nextRoundBtn = document.getElementById("next-round-btn");
                if (nextRoundBtn) {
                    const hasUnvoted = getNextControllableUnvotedName(nextRoundVotedPlayers);
                    nextRoundBtn.disabled = isSpectator || !hasUnvoted;
                    if (!hasUnvoted && nextRoundVotedPlayers.length > 0) {
                        nextRoundBtn.innerText = liveT.wheelNextConfirmedBtn || "✅ Confirmed (Waiting for players…)";
                    } else {
                        nextRoundBtn.innerText = liveT.nextRoundBtn || "➡️ Next Round!";
                    }
                }
                const countEl = document.getElementById("round-votes-count");
                const totalEl = document.getElementById("round-votes-total");
                const activeCount = players.filter(p => !p.eliminated && !p.isSpectator).length;
                if (countEl) countEl.innerText = String(nextRoundVotedPlayers.length);
                if (totalEl) totalEl.innerText = String(activeCount);
                if (!isSpectator) {
                    // Nur XP fürs Rad – keine Coins mehr (Coins nur noch über Wahrheit/Pflicht)
                    userXP += isHeiligabendSpecial() ? 50 : 25;
                    calculateLevel();
                    updateHUD();
                    updateProfileModal();
                    saveUserDataToCloud();
                }
                if (isHost) scheduleSaveGameState();
            }, 3000);
        }

        function voteNextRound() {
            if (isSpectator) return;
            const voterName = getNextControllableUnvotedName(nextRoundVotedPlayers);
            if (!voterName) return;
            const voteData = { type: 'VOTE_NEXT_ROUND', playerName: voterName };

            // 1) Eigene Bestätigung SOFORT lokal registrieren (analog zu voteNextTurn)
            handleIncomingData(voteData);

            // 2) An Mitspieler / Host verteilen
            if (!isHost) {
                sendClientLobbyData(voteData);
            } else {
                broadcastLobbyData(voteData);
            }
        }

        function handleNextRoundVote(pName) {
            const activePlayers = players.filter(p => !p.eliminated && !p.isSpectator);
            const activeNames = activePlayers.map(p => getUserDisplayName(p));
            if (!activeNames.some(n => namesEqual(n, pName))) return;
            const normalized = getUserDisplayName({ name: pName }, pName);
            if (!nextRoundVotedPlayers.some(n => namesEqual(n, normalized))) {
                nextRoundVotedPlayers.push(normalized);
            }
            let activeCount = activePlayers.length;
            
            const countEl = document.getElementById("round-votes-count");
            const totalEl = document.getElementById("round-votes-total");
            if (countEl) countEl.innerText = String(nextRoundVotedPlayers.length);
            if (totalEl) totalEl.innerText = String(activeCount);

            const nrb = document.getElementById("next-round-btn");
            if (nrb && !isSpectator) {
                const wt = translations[currentLang] || translations.de;
                const hasUnvoted = getNextControllableUnvotedName(nextRoundVotedPlayers);
                nrb.disabled = !hasUnvoted;
                if (!hasUnvoted) {
                    nrb.innerText = wt.wheelNextConfirmedBtn || "✅ Confirmed (Waiting for players…)";
                } else {
                    nrb.innerText = wt.nextRoundBtn || "➡️ Next Round!";
                }
            }

            if (isHost) {
                scheduleSaveGameState();
                if (activeCount > 0 && nextRoundVotedPlayers.length >= activeCount) {
                    sendData({ type: 'NEXT_ROUND' });
                }
            }
        }

        function nextRound() {
            // Timer läuft weiter bis die ganze Spielsession endet (nicht nach jedem Glücksrad)
            window.__wheelSpinScheduled = false;
            currentPlayerIndex = 0;
            nextRoundVotedPlayers = [];
            pendingChoice = "";
            currentTaskText = "";
            currentSharedResult = null;
            currentSharedResultKey = "";
            lastWheelResult = null;
            taskCompleted = false;
            gamePhase = "wop";
            const wheelEl = document.getElementById("wheel-container");
            if (wheelEl) {
                wheelEl.innerText = (translations[currentLang] && translations[currentLang].wheelReady) || "Rad bereit!";
            }
            const spinBtnEl = document.getElementById("spin-btn");
            if (spinBtnEl) {
                spinBtnEl.disabled = false;
                spinBtnEl.innerText = (translations[currentLang] && translations[currentLang].spinBtn) || "Glücksrad jetzt drehen 🎡";
            }
            document.getElementById("wheel-result-box").classList.add("hidden");
            document.getElementById("wheel-phase").classList.add("hidden");
            document.getElementById("woP-phase").classList.remove("hidden");
            document.getElementById("joker-force-box")?.classList.add("hidden");
            document.getElementById("creator-joker-force-box")?.classList.add("hidden");
            const selectBtn = document.getElementById("ui-select-btn");
            if (selectBtn) { selectBtn.disabled = false; selectBtn.style.opacity = ""; selectBtn.style.pointerEvents = ""; }
            updateWopTurn();
            if (isHost) scheduleSaveGameState();
        }

        function findPlayerByNameInput(input) {
            // Optionalen Pass-&-Play-Zusatz "[...]" aus dem Kick-Prompt entfernen
            let q = String(input || "").trim();
            q = q.replace(/\s*\[[^\]]*\]\s*$/, "").trim().toLowerCase();
            if (!q) return null;
            // 1) Exakter Match (ohne Groß/Klein)
            let target = players.find(p => String(p.name || "").trim().toLowerCase() === q);
            if (target) return target;
            // 2) Display-Name / getUserDisplayName
            target = players.find(p => String(getUserDisplayName(p) || "").trim().toLowerCase() === q);
            if (target) return target;
            // 3) Enthält-Match (wenn eindeutig)
            const partial = players.filter(p => {
                const n = String(p.name || "").trim().toLowerCase();
                const d = String(getUserDisplayName(p) || "").trim().toLowerCase();
                return n.includes(q) || d.includes(q);
            });
            if (partial.length === 1) return partial[0];
            return null;
        }



// ==============================================================================
// WARTE-MINISPIEL: Blitz-Reaktion (bei >3 aktiven Spielern)
// ==============================================================================
        let miniState = "idle"; // idle | wait | go | done
        let miniTimer = null;
        let miniGoAt = 0;
        let miniBestMs = null;

        function getActivePlayerCount() {
            return (players || []).filter(p => !p.eliminated && !p.isSpectator).length;
        }

        // Minispiel entfernt – Stubs bleiben, damit alte Aufrufe nicht crashen
        function shouldShowMinigame() { return false; }
        function resetMinigameUI() {}
        function updateMinigameVisibility() {
            const mini = document.getElementById("mini-wait-game");
            if (mini) mini.classList.add("hidden");
        }
        function refreshMiniGameLabels() {}
        function miniGameClick() {}

        let lastEliminatedChatKey = "";
        let lastEliminatedAt = 0;

        function applyEliminationSideEffects(eliminatedName, options = {}) {
            const name = eliminatedName || null;
            const elimReason = (options && options.reason) || "leak";
            const byRole = (options && options.byRole) || "admin";
            // Merken für Setup-Hinweis nach Kick (nicht „ausgeschieden durch Leak“)
            if (name && namesEqual(name, myName)) {
                window._lastEliminationReason = elimReason;
                window._lastEliminationByRole = byRole;
            }
            // Schutz vor Doppel-Anwendung (Host sendData + Broadcast / Race)
            if (name) {
                const chatKey = String(name) + "|" + (currentPlayerIndex || 0);
                const now = Date.now();
                if (chatKey === lastEliminatedChatKey && (now - lastEliminatedAt) < 2500) {
                    return;
                }
                lastEliminatedChatKey = chatKey;
                lastEliminatedAt = now;
                if (elimReason === "kick") {
                    const roleLbl = String(byRole || "").toLowerCase() === "master"
                        ? (currentLang === "de" ? "Master" : "Master")
                        : (currentLang === "de" ? "Admin" : "Admin");
                    appendChat(
                        "System",
                        currentLang === "de"
                            ? `🛡️ ${name} wurde von ${roleLbl}/Moderation wegen eines Regelverstoßes aus der Runde entfernt (kein Leak).`
                            : `🛡️ ${name} was removed by ${roleLbl}/moderation for a rule violation (not a leak).`
                    );
                } else {
                    appendChat(
                        "System",
                        currentLang === "de"
                            ? `${name} ist raus (Leak / aufgegeben). ❌`
                            : `${name} is out (leaked / gave up). ❌`
                    );
                }
            }

            // Votes des Ausgeschiedenen entfernen, damit die Runde nicht blockiert
            if (name) {
                nextTurnVotedPlayers = nextTurnVotedPlayers.filter(n => !namesEqual(n, name));
                nextRoundVotedPlayers = nextRoundVotedPlayers.filter(n => !namesEqual(n, name));
            }

            // Wenn die laufende Runde den ausgeschiedenen Spieler betrifft → weiter
            const current = players[currentPlayerIndex];
            const currentName = current ? getUserDisplayName(current) : "";
            const wasCurrentTurn = !!(name && currentName && namesEqual(currentName, name));
            const wasTaskCreator = !!(name && currentTaskCreator && namesEqual(currentTaskCreator, name));
            if (wasCurrentTurn) {
                currentSharedResult = null;
                currentSharedResultKey = "";
                pendingChoice = "";
                currentTaskText = "";
                currentTaskCreator = "";
                taskCompleted = false;
                document.getElementById("result-feedback-area")?.classList.add("hidden");
                document.getElementById("active-task-area")?.classList.add("hidden");
                document.getElementById("creator-input-area")?.classList.add("hidden");
                document.getElementById("wop-choice-area")?.classList.add("hidden");
                currentPlayerIndex++;
            } else if (wasTaskCreator && pendingChoice && !currentTaskText && !currentSharedResult) {
                currentTaskCreator = "";
                if (isHost && currentName && typeof assignTaskCreator === "function") {
                    assignTaskCreator(currentName, pendingChoice);
                }
            }

            // Andere Spieler: Runde fortsetzen
            if (!(name && namesEqual(name, myName))) {
                if (gameStarted && gamePhase === "wop") {
                    updateWopTurn();
                } else if (gameStarted && gamePhase === "wheel") {
                    const activeCount = players.filter(p => !p.eliminated && !p.isSpectator).length;
                    const countEl = document.getElementById("round-votes-count");
                    const totalEl = document.getElementById("round-votes-total");
                    if (countEl) countEl.innerText = String(nextRoundVotedPlayers.length);
                    if (totalEl) totalEl.innerText = String(activeCount);
                    if (isHost && activeCount > 0 && nextRoundVotedPlayers.length >= activeCount) {
                        sendData({ type: "NEXT_ROUND" });
                    }
                }
                if (gameStarted && gamePhase === "wop" && isHost) {
                    const activePlayers = players.filter(p => !p.eliminated && !p.isSpectator);
                    if (currentSharedResult && nextTurnVotedPlayers.length >= activePlayers.length && activePlayers.length > 0) {
                        const nextData = { type: "EXECUTE_NEXT_TURN" };
                        handleIncomingData(nextData);
                        broadcastLobbyData(nextData);
                    }
                }
            }

            // Der ausgeschiedene Spieler selbst → Runden-Stats, dann Setup
            if (name && namesEqual(name, myName)) {
                // Peak-Streak vor Reset merken (gameStreak wird ggf. schon 0)
                if ((Number(gameStreak) || 0) > sessionPeakStreak) {
                    sessionPeakStreak = Number(gameStreak) || 0;
                }
                const statsReason = elimReason === "kick" ? "kick" : "leak";
                if (showRoundStatsModal(statsReason)) {
                    _roundStatsPendingAction = statsReason;
                } else {
                    setTimeout(() => kickEliminatedPlayerToSetup(), 300);
                }
            }
        }

        /** Nach Leak/Klo: eigenen Client aus der Lobby werfen und Setup-Screen zeigen */
        function kickEliminatedPlayerToSetup() {
            try {
                try { recordSessionPlayTime(); } catch (e) {}
                try { stopRoundTimer(false); } catch (e) {}
                // Mitspieler informieren, dass wir die Lobby verlassen (Host beendet die Lobby)
                if (isHost) {
                    try {
                        sendData({
                            type: "LOBBY_CLOSED",
                            message: currentLang === "de"
                                ? "Der Host ist ausgeschieden. Die Lobby wurde beendet."
                                : "The host was eliminated. The lobby has been closed."
                        });
                    } catch (e) {}
                } else if (!isSpectator) {
                    try {
                        sendData({ type: "LEAVE_LOBBY", playerName: myName });
                    } catch (e) {}
                }

                if (window.wopSocket && window.wopSocket.connected && activeLobbyCode) {
                    try {
                        window.wopSocket.emit("lobby:leave", { code: activeLobbyCode, playerName: myName, isHost: !!isHost, isSpectator: !!isSpectator });
                    } catch (e) {}
                }
                window.activeLobbyCode = "";

                leavingLobbyManually = true;
                stopReconnectTimer();
                clearLobbyJoinTimeout();
                stopFirestoreLobbyTransport();
                stopLobbyStateListener();
                if (saveStateTimer) {
                    clearTimeout(saveStateTimer);
                    saveStateTimer = null;
                }
                clearLobbyPresence();
                clearSavedLobbySession();

                if (peer) {
                    try { peer.destroy(); } catch (e) {}
                    peer = null;
                }
                hostConnection = null;
                clientConnections = [];
                isHost = false;
                players = [];
                currentPlayerIndex = 0;
                activeLobbyCode = "";
                gamePhase = "lobby";
                gameStarted = false;
                currentSharedResult = null;
                currentSharedResultKey = "";
                nextTurnVotedPlayers = [];
                nextRoundVotedPlayers = [];
                playerStatuses = {};
                lastSavedStateHash = "";
            _lastPlayerListKey = "";
            _lastPlayerStatusKey = "";
            _lastSavedLobbySessionKey = "";
            _lastSavedLobbySessionAt = 0;
                pendingChoice = "";
                currentTaskText = "";
                taskCompleted = false;

                // Alle Spiel-Phasen ausblenden, Setup (Lobby erstellen / Code) einblenden
                document.getElementById("lobby-wait-box")?.classList.add("hidden");
                document.getElementById("woP-phase")?.classList.add("hidden");
                document.getElementById("wheel-phase")?.classList.add("hidden");
                document.getElementById("emergency-box")?.classList.add("hidden");
                document.getElementById("chat-box-container")?.classList.add("hidden");
                document.getElementById("player-status-panel")?.classList.add("hidden");
                document.getElementById("leave-lobby-btn")?.classList.add("hidden");
                document.getElementById("start-btn")?.classList.add("hidden");
                document.getElementById("client-wait-msg")?.classList.add("hidden");
                document.getElementById("setup")?.classList.remove("hidden");
                resetSessionStats();
                const chatMsgs = document.getElementById("chat-messages");
                if (chatMsgs) chatMsgs.innerHTML = "";

                updateOnlineStatus(true);

                const wasKick = String(window._lastEliminationReason || "") === "kick";
                const roleLabel = (String(window._lastEliminationByRole || "").toLowerCase() === "master")
                    ? (currentLang === "de" ? "Master" : "Master")
                    : (currentLang === "de" ? "Admin" : "Admin");
                alert(
                    wasKick
                        ? (currentLang === "de"
                            ? `🛡️ Entfernung durch ${roleLabel}/Moderation\n\nDu wurdest wegen eines Regelverstoßes aus der laufenden Runde entfernt.\nDas zählt nicht als Leak-Ausscheiden – deine Tages-Streak bleibt erhalten.\nBitte halte dich an Fairplay und die Spielregeln.\n\nDu kannst eine neue Lobby erstellen oder mit einem Code erneut beitreten.`
                            : `🛡️ Removed by ${roleLabel}/moderation\n\nYou were removed from the ongoing round for a rule violation.\nThis does not count as a leak elimination – your daily streak stays.\nPlease stick to fair play and the game rules.\n\nYou can create a new lobby or join again with a code.`)
                        : (currentLang === "de"
                            ? "Du bist ausgeschieden (Leak / Klo) und wurdest aus der Runde entfernt.\nDu kannst eine neue Lobby erstellen oder einem Code beitreten."
                            : "You are eliminated (leak / restroom) and were removed from the round.\nYou can create a new lobby or join with a code.")
                );
                try { window._lastEliminationReason = ""; window._lastEliminationByRole = ""; } catch (_) {}

                // Kurzer Moment, dann wieder normale Leave-Logik erlauben
                setTimeout(() => {
                    leavingLobbyManually = false;
                }, 500);
            } catch (e) {
                console.error("kickEliminatedPlayerToSetup:", e);
                // Fallback: zumindest Setup zeigen
                document.getElementById("woP-phase")?.classList.add("hidden");
                document.getElementById("wheel-phase")?.classList.add("hidden");
                document.getElementById("emergency-box")?.classList.add("hidden");
                document.getElementById("chat-box-container")?.classList.add("hidden");
                document.getElementById("player-status-panel")?.classList.add("hidden");
                document.getElementById("lobby-wait-box")?.classList.add("hidden");
                document.getElementById("setup")?.classList.remove("hidden");
            }
        }

        async function triggerLeak() {
            // Zuschauer dürfen normalerweise nicht eliminieren – Ausnahme: Admin/Master
            if (isSpectator && myRole !== "admin" && myRole !== "master") return;
            await performPlayerElimination({ reason: "leak" });
        }

        /** Admin/Master-Kick (auch im Zuschauermodus nutzbar) */
        async function adminKickPlayer() {
            if (myRole !== "admin" && myRole !== "master") {
                alert(msg("msgNoPermission", "Keine Berechtigung.", "No permission."));
                return;
            }
            await performPlayerElimination({ reason: "kick" });
        }

        /**
         * Gemeinsame Eliminierungs-Logik für Leak und Admin-Kick.
         * @param {{ reason: "leak" | "kick" }} options
         */
        async function performPlayerElimination(options = {}) {
            const reason = options.reason || "leak";
            // Alle aktiven Spieler inkl. Pass-&-Play/lokale Sitze (wichtig für Admin/Master)
            const activePlayersForAction = players.filter(p => !p.eliminated && !p.isSpectator);
            const activeNames = activePlayersForAction.map(p => {
                const n = getUserDisplayName(p);
                if (!n) return "";
                if (isLocalSeat(p)) {
                    const owner = p.localOwner || (currentLang === "de" ? "Pass & Play" : "Pass & Play");
                    return `${n} [${owner}]`;
                }
                return n;
            }).filter(Boolean);

            if (!activeNames.length) {
                alert(currentLang === "de" ? "Keine aktiven Spieler mehr." : "No active players left.");
                return;
            }

            const promptMsg = reason === "kick"
                ? (currentLang === "de"
                    ? `Welchen Spieler möchtest du kicken?\n\nAktive Spieler:\n• ${activeNames.join("\n• ")}\n\nGenauen Namen eingeben:`
                    : `Which player do you want to kick?\n\nActive players:\n• ${activeNames.join("\n• ")}\n\nEnter exact name:`)
                : (currentLang === "de"
                    ? `Wer hat geleakt / aufgegeben?\n\nAktive Spieler:\n• ${activeNames.join("\n• ")}\n\nGenauen Namen eingeben:`
                    : `Who leaked / gave up?\n\nActive players:\n• ${activeNames.join("\n• ")}\n\nEnter exact name:`);

            const targetName = await customPrompt(promptMsg, "");
            if (targetName === null) return; // Abbrechen

            const target = findPlayerByNameInput(targetName);
            if (!target) {
                alert(
                    currentLang === "de"
                        ? `Spieler „${String(targetName || "").trim()}“ nicht gefunden.\nBitte den genauen Namen aus der Liste eingeben.`
                        : `Player "${String(targetName || "").trim()}" not found.\nPlease enter the exact name from the list.`
                );
                return;
            }

            if (target.eliminated) {
                alert(
                    currentLang === "de"
                        ? `${getUserDisplayName(target)} ist bereits ausgeschieden.`
                        : `${getUserDisplayName(target)} is already eliminated.`
                );
                return;
            }

            // Admin/Master dürfen sich nicht selbst per Kick entfernen (nur über Leak-Flow)
            if (reason === "kick" && namesEqual(target, myName)) {
                alert(currentLang === "de"
                    ? "Du kannst dich nicht selbst kicken."
                    : "You cannot kick yourself.");
                return;
            }

            target.eliminated = true;
            const eliminatedName = getUserDisplayName(target);

            // Spiel-Streak (HUD) bei Leak/Ausscheiden zurücksetzen; Tages-Streak bleibt.
            if (namesEqual(target, myName) || namesEqual(eliminatedName, myName)) {
                gameStreak = 0;
                try { await saveUserDataToCloud(); } catch (e) {}
                updateHUD();
                updateProfileModal();
            }

            // Host: sendData → handleIncomingData (einmal Side-Effects).
            // Client: lokal anwenden + an Host senden (Host broadcastet, Client filtert Duplikat).
            updatePlayerList();
            if (isHost) {
                sendData({
                    type: "ELIMINATE",
                    players: serializePlayersForSync(),
                    eliminatedName: eliminatedName,
                    eliminationReason: reason,
                    byRole: myRole || "admin"
                });
                scheduleSaveGameState();
            } else {
                applyEliminationSideEffects(eliminatedName, { reason: reason, byRole: myRole || "admin" });
                sendData({
                    type: "ELIMINATE",
                    players: serializePlayersForSync(),
                    eliminatedName: eliminatedName,
                    eliminationReason: reason,
                    byRole: myRole || "admin"
                });
            }
        }


        const PROFANITY_WORDS = [
            "arschloch", "arsch", "wichser", "hurensohn", "hure", "schlampe", "fotze", "ficken", "gefickt",
            "scheisse", "scheiße", "scheiß", "idiot", "vollidiot", "drecksau", "bastard", "spast", "spasti",
            "nigger", "neger", "schwuchtel", "fuck", "fucker", "fucking", "motherfucker", "shit", "bitch",
            "asshole", "cunt", "dickhead", "whore", "slut", "faggot", "retard", "nazi"
        ];
        function normalizeProfanityText(text) {
            let s = String(text || "").toLowerCase();
            s = s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
            s = s.replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/\$/g, "s");
            s = s.replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
            return s;
        }
        function textContainsProfanity(text) {
            const n = " " + normalizeProfanityText(text) + " ";
            for (let i = 0; i < PROFANITY_WORDS.length; i++) {
                if (PROFANITY_WORDS[i] && n.indexOf(PROFANITY_WORDS[i]) !== -1) return true;
            }
            return false;
        }
        const KIDS_BLOCKED_WHOLE_WORDS = new Set([
            "alkohol", "alcohol", "bier", "beer", "wein", "wine", "wijn", "vodka", "wodka", "tequila",
            "whiskey", "whisky", "rum", "gin", "schnaps", "likoer", "likor", "sekt", "champagner",
            "champagne", "prosecco", "gluehwein", "cocktail", "cocktails", "saufen", "besoffen",
            "betrunken", "drunk", "dronken", "shot", "shots", "promille", "kater", "sex", "sexy",
            "horny", "geil", "porn", "porno", "nackt", "naked", "naakt", "nude", "nudes", "brust",
            "brueste", "boobs", "titten", "penis", "vagina", "dick", "cock", "pussy", "dildo",
            "vibrator", "orgasmus", "orgasm", "blasen", "blowjob", "handjob", "fick", "ficken",
            "fuck", "strip", "strippen", "dessous", "unterwaesche", "lingerie", "knutschen",
            "fummeln", "petting", "fetisch", "fetish", "bdsm", "swinger", "kondom", "condom",
            "twerk", "lapdance", "saufspiel", "komasaufen", "zigarette", "cigarette", "zigarre",
            "shisha", "joint", "weed", "kiffen", "cannabis", "kokain", "cocaine", "drogen", "drugs"
        ]);
        const KIDS_BLOCKED_STEMS = [
            "alkohol", "alcohol", "gluehwein", "gluhwein", "horny", "porno", "masturb",
            "onani", "blowjob", "handjob", "saufspiel", "komasaufen", "lapdance", "vibrator"
        ];
        function textContainsKidsBlockedTerms(text) {
            const norm = normalizeProfanityText(text);
            if (!norm) return false;
            const words = norm.split(" ").filter(Boolean);
            for (let i = 0; i < words.length; i++) {
                if (KIDS_BLOCKED_WHOLE_WORDS.has(words[i])) return true;
            }
            for (let j = 0; j < KIDS_BLOCKED_STEMS.length; j++) {
                if (norm.indexOf(KIDS_BLOCKED_STEMS[j]) !== -1) return true;
            }
            return false;
        }
        function passChatFilter(text, opts) {
            opts = opts || {};
            if (opts.system) return true;
            if (isKidsMode()) {
                if (textContainsProfanity(text) || textContainsKidsBlockedTerms(text)) return false;
                return true;
            }
            if (!chatFilterEnabled) return true;
            return !textContainsProfanity(text);
        }
        function notifyChatBlocked() {
            if (isKidsMode()) {
                const t = translations[currentLang] || translations.de;
                alert(t.kidsTaskBlocked || "🧸 Im Kinder- & Familienmodus sind nur freundliche, alkoholfreie und jugendfreie Nachrichten erlaubt!");
                return;
            }
            alert(typeof msg === "function"
                ? msg("msgChatBlocked", "Nachricht blockiert: Beleidigungen sind nicht erlaubt.", "Message blocked: insults are not allowed.")
                : "Nachricht blockiert.");
        }

        const LOBBY_CHAT_STORAGE_PREFIX = "wop_lobby_chat_v1_";

        function getLobbyChatHistory(code) {
            const clean = String(code || activeLobbyCode || "").trim().toLowerCase();
            if (!clean) return [];
            try {
                const raw = sessionStorage.getItem(LOBBY_CHAT_STORAGE_PREFIX + clean) || localStorage.getItem(LOBBY_CHAT_STORAGE_PREFIX + clean);
                return raw ? JSON.parse(raw) : [];
            } catch (_) {
                return [];
            }
        }

        function saveLobbyChatMessage(code, msg) {
            const clean = String(code || activeLobbyCode || "").trim().toLowerCase();
            if (!clean || !msg || !msg.text) return;
            try {
                const list = getLobbyChatHistory(clean);
                const exists = list.some(m => (msg.id && m.id === msg.id) || (m.timestamp && m.timestamp === msg.timestamp && m.sender === msg.sender && m.text === msg.text));
                if (!exists) {
                    list.push(msg);
                    if (list.length > 100) list.shift();
                    sessionStorage.setItem(LOBBY_CHAT_STORAGE_PREFIX + clean, JSON.stringify(list));
                    localStorage.setItem(LOBBY_CHAT_STORAGE_PREFIX + clean, JSON.stringify(list));
                }
            } catch (_) {}
        }

        function mergeIncomingLobbyChatHistory(code, incomingMessages) {
            const clean = String(code || activeLobbyCode || "").trim().toLowerCase();
            if (!clean || !Array.isArray(incomingMessages) || !incomingMessages.length) return;
            let list = getLobbyChatHistory(clean);
            const knownIds = new Set(list.map(m => m && m.id).filter(Boolean));
            const knownSigs = new Set(
                list.map(m => `${m && m.timestamp ? m.timestamp : ""}|${String(m && m.sender || "")}|${String(m && m.text || "")}`)
            );
            const added = [];
            incomingMessages.forEach(raw => {
                if (!raw || !raw.text) return;
                const sig = `${raw.timestamp || ""}|${String(raw.sender || "")}|${String(raw.text || "")}`;
                if (raw.id && knownIds.has(raw.id)) return;
                if (!raw.id && knownSigs.has(sig)) return;
                const normalized = {
                    id: raw.id || ("chat_" + (raw.timestamp || Date.now()) + "_" + Math.random().toString(36).slice(2, 6)),
                    sender: raw.sender,
                    to: raw.to,
                    text: raw.text,
                    isPrivate: !!raw.isPrivate,
                    timestamp: raw.timestamp || Date.now()
                };
                knownIds.add(normalized.id);
                knownSigs.add(sig);
                list.push(normalized);
                added.push(normalized);
            });
            if (!added.length) return;
            if (list.length > 100) list = list.slice(list.length - 100);
            try {
                const json = JSON.stringify(list);
                sessionStorage.setItem(LOBBY_CHAT_STORAGE_PREFIX + clean, json);
                localStorage.setItem(LOBBY_CHAT_STORAGE_PREFIX + clean, json);
            } catch (_) {}

            const box = document.getElementById("chat-messages");
            if (!box) return;
            if (box.children.length === 0) {
                restoreLobbyChat(clean);
                return;
            }
            added.forEach(msg => {
                if (chatSeenIds.has(msg.id)) return;
                const isOwnMsg = Boolean(msg.sender && typeof namesEqual === "function" && namesEqual(msg.sender, myName));
                if (msg.isPrivate) {
                    appendPrivateChat(msg.sender, msg.to, msg.text, isOwnMsg, true, { id: msg.id, status: isOwnMsg ? "sent" : "", timestamp: msg.timestamp });
                } else {
                    appendChat(msg.sender, msg.text, true, { id: msg.id, isOwn: isOwnMsg, status: isOwnMsg ? "sent" : "", timestamp: msg.timestamp });
                }
            });
        }

        function restoreLobbyChat(code) {
            const clean = String(code || activeLobbyCode || "").trim().toLowerCase();
            if (!clean) return;
            const list = getLobbyChatHistory(clean);
            const box = document.getElementById("chat-messages");
            if (!box) return;
            box.innerHTML = "";
            try {
                if (typeof chatSeenIds !== "undefined" && chatSeenIds.clear) chatSeenIds.clear();
            } catch (_) {}
            const frag = document.createDocumentFragment();
            list.forEach(msg => {
                if (!msg || !msg.text) return;
                const msgId = msg.id || ("chat_" + (msg.timestamp || Date.now()) + "_" + Math.random().toString(36).slice(2, 6));
                chatSeenIds.add(msgId);
                const isOwnMsg = Boolean(msg.sender && String(msg.sender).toLowerCase() !== "system" && typeof namesEqual === "function" && namesEqual(msg.sender, myName));
                if (msg.isPrivate) {
                    appendPrivateChat(msg.sender, msg.to, msg.text, isOwnMsg, true, { id: msgId, status: isOwnMsg ? "sent" : "", container: frag, timestamp: msg.timestamp });
                } else {
                    appendChat(msg.sender, msg.text, true, { id: msgId, isOwn: isOwnMsg, status: isOwnMsg ? "sent" : "", container: frag, timestamp: msg.timestamp });
                }
            });
            box.appendChild(frag);
            box.scrollTop = box.scrollHeight;
        }

        if (typeof window !== "undefined") {
            window.addEventListener("wop:chat_history", (ev) => {
                const data = (ev && ev.detail) || {};
                const code = data.code || activeLobbyCode;
                const messages = Array.isArray(data.messages) ? data.messages : [];
                if (!messages.length) return;
                mergeIncomingLobbyChatHistory(code, messages);
            });
        }

        function getChatStatusMeta(status) {
            if (status === "pending") {
                return {
                    cls: "chat-msg-status chat-status-pending",
                    icon: "⏳",
                    title: currentLang === "de" ? "Wird gesendet…" : currentLang === "nl" ? "Verzenden…" : "Sending…"
                };
            }
            if (status === "sent") {
                return {
                    cls: "chat-msg-status chat-status-sent",
                    icon: "✓",
                    title: currentLang === "de" ? "Gesendet" : currentLang === "nl" ? "Verzonden" : "Sent"
                };
            }
            if (status === "failed") {
                return {
                    cls: "chat-msg-status chat-status-failed",
                    icon: "⚠️",
                    title: currentLang === "de" ? "Nicht zugestellt (Verbindung prüfen)" : currentLang === "nl" ? "Niet bezorgd (controleer verbinding)" : "Not delivered (check connection)"
                };
            }
            return null;
        }

        function updateChatMessageStatus(msgId, status) {
            if (!msgId) return;
            const meta = getChatStatusMeta(status);
            if (!meta) return;
            const els = document.querySelectorAll('.chat-msg-status');
            for (let i = 0; i < els.length; i++) {
                const el = els[i];
                if (el.getAttribute("data-chat-id") === msgId) {
                    el.className = meta.cls;
                    el.textContent = meta.icon;
                    el.title = meta.title;
                }
            }
        }

        function appendChat(sender, text, isRestoring = false, opts = {}) {
            const box = document.getElementById("chat-messages");
            const targetContainer = (opts && opts.container) || box;
            if (!targetContainer) return;
            const isSystem = String(sender || "").toLowerCase() === "system";
            if (!isSystem && typeof passChatFilter === "function" && !passChatFilter(text)) {
                return;
            }
            const msgId = (opts && opts.id) || ("chat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6));
            if (isRestoring) {
                if (typeof chatSeenIds !== "undefined") chatSeenIds.add(msgId);
            } else {
                if (typeof chatSeenIds !== "undefined" && chatSeenIds.has(msgId)) return;
                if (typeof chatSeenIds !== "undefined") chatSeenIds.add(msgId);
            }
            if (!isRestoring && activeLobbyCode) {
                saveLobbyChatMessage(activeLobbyCode, {
                    id: msgId,
                    sender: sender,
                    text: text,
                    timestamp: (opts && opts.timestamp) || Date.now()
                });
            }
            const div = document.createElement("div");
            const isOwnMsg = !isSystem && Boolean((opts && opts.isOwn) || (typeof namesEqual === "function" && namesEqual(sender, myName)));
            div.className = "chat-msg" + (isOwnMsg ? " chat-msg-own" : "") + (isSystem ? " chat-msg-system" : "");
            const bold = document.createElement("b");
            bold.textContent = `${String(sender || "")}:`;
            div.appendChild(bold);
            div.appendChild(document.createTextNode(" " + String(text || "")));

            if (isOwnMsg && opts && opts.status) {
                const meta = getChatStatusMeta(opts.status);
                if (meta) {
                    const st = document.createElement("span");
                    st.className = meta.cls;
                    st.setAttribute("data-chat-id", msgId);
                    st.textContent = meta.icon;
                    st.title = meta.title;
                    div.appendChild(st);
                }
            }

            targetContainer.appendChild(div);
            if (!opts || !opts.container) {
                box.scrollTop = box.scrollHeight;
            }
        }

        /**
         * Private Nachricht im Chat anzeigen (nur für Absender / Empfänger).
         * @param {string} fromName
         * @param {string} toName
         * @param {string} text
         * @param {boolean} isOwn – true = ich habe gesendet
         * @param {boolean} [isRestoring=false] – true = aus Speicher wiederherstellen
         * @param {object} [opts]
         */
        function appendPrivateChat(fromName, toName, text, isOwn, isRestoring = false, opts = {}) {
            const box = document.getElementById("chat-messages");
            const targetContainer = (opts && opts.container) || box;
            if (!targetContainer) return;
            if (typeof passChatFilter === "function" && !passChatFilter(text)) {
                return;
            }
            const msgId = (opts && opts.id) || ("pm_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6));
            if (isRestoring) {
                if (typeof chatSeenIds !== "undefined") chatSeenIds.add(msgId);
            } else {
                if (typeof chatSeenIds !== "undefined" && chatSeenIds.has(msgId)) return;
                if (typeof chatSeenIds !== "undefined") chatSeenIds.add(msgId);
            }
            if (!isRestoring && activeLobbyCode) {
                saveLobbyChatMessage(activeLobbyCode, {
                    id: msgId,
                    sender: fromName,
                    to: toName,
                    text: text,
                    isPrivate: true,
                    timestamp: (opts && opts.timestamp) || Date.now()
                });
            }
            const t = translations[currentLang] || translations.de;
            const label = isOwn
                ? `${t.chatPrivateSelf || "🔒 Du →"} ${String(toName || "")}`
                : `${t.chatPrivateFrom || "🔒 Privat von"} ${String(fromName || "")}`;
            const div = document.createElement("div");
            div.className = "chat-msg-private" + (isOwn ? " chat-msg-own" : "");
            const lock = document.createElement("span");
            lock.className = "pm-lock";
            div.appendChild(lock);
            const bold = document.createElement("b");
            bold.textContent = `${label}:`;
            div.appendChild(bold);
            div.appendChild(document.createTextNode(" " + String(text || "")));

            if (isOwn && opts && opts.status) {
                const meta = getChatStatusMeta(opts.status);
                if (meta) {
                    const st = document.createElement("span");
                    st.className = meta.cls;
                    st.setAttribute("data-chat-id", msgId);
                    st.textContent = meta.icon;
                    st.title = meta.title;
                    div.appendChild(st);
                }
            }

            targetContainer.appendChild(div);
            if (!opts || !opts.container) {
                box.scrollTop = box.scrollHeight;
            }
        }

        const chatSeenIds = (window.__wopChatSeenIds = window.__wopChatSeenIds || new Set());

        function sendChatMessage() {
            if (!activeLobbyCode) return;
            const myPlayer = (players || []).find(p => namesEqual(p, myName));
            if (myPlayer && myPlayer.eliminated) {
                alert(currentLang === "de"
                    ? "Du bist ausgeschieden und kannst nicht mehr im Chat schreiben."
                    : currentLang === "nl"
                    ? "Je bent uitgeschakeld en kunt niet meer in de chat schrijven."
                    : "You are eliminated and cannot write in the chat.");
                return;
            }
            const input = document.getElementById("chat-input");
            if (!input) return;
            const text = input.value.trim();
            if (!text) return;
            if (typeof passChatFilter === "function" && !passChatFilter(text)) {
                notifyChatBlocked();
                return;
            }

            const sel = document.getElementById("chat-recipient");
            const recipient = sel ? (sel.value || "all") : "all";
            const now = Date.now();
            const isConnected = Boolean(window.wopSocket && window.wopSocket.connected);
            const initialStatus = isConnected ? "pending" : "failed";

            const watchAckTimeout = (msgId) => {
                if (!isConnected) return;
                setTimeout(() => {
                    const els = document.querySelectorAll('.chat-msg-status');
                    for (let i = 0; i < els.length; i++) {
                        if (els[i].getAttribute("data-chat-id") === msgId && els[i].classList.contains("chat-status-pending")) {
                            updateChatMessageStatus(msgId, "failed");
                        }
                    }
                }, 5000);
            };

            if (recipient === "all") {
                const msgId = "chat_" + now + "_" + Math.random().toString(36).slice(2, 6);
                appendChat(myName, text, false, { id: msgId, isOwn: true, status: initialStatus, timestamp: now });
                sendData(
                    { id: msgId, type: "CHAT_MSG", sender: myName, text: text, timestamp: now },
                    (res) => updateChatMessageStatus(msgId, (res && res.ok) ? "sent" : "failed")
                );
                watchAckTimeout(msgId);
            } else {
                // Privatnachricht an einen Mitspieler
                if (namesEqual(recipient, myName)) {
                    alert(currentLang === "de"
                        ? "Du kannst dir keine private Nachricht an dich selbst schicken."
                        : currentLang === "nl"
                        ? "Je kunt jezelf geen privébericht sturen."
                        : "You cannot send a private message to yourself.");
                    return;
                }
                const targetExists = (players || []).some(p => namesEqual(p, recipient));
                if (!targetExists) {
                    alert(currentLang === "de"
                        ? "Dieser Spieler ist nicht mehr in der Lobby."
                        : currentLang === "nl"
                        ? "Deze speler is niet meer in de lobby."
                        : "That player is no longer in the lobby.");
                    refreshChatRecipientSelect();
                    return;
                }
                const msgId = "pm_" + now + "_" + Math.random().toString(36).slice(2, 6);
                appendPrivateChat(myName, recipient, text, true, false, { id: msgId, status: initialStatus, timestamp: now });
                sendData(
                    { id: msgId, type: "PRIVATE_MSG", sender: myName, to: recipient, text: text, timestamp: now },
                    (res) => updateChatMessageStatus(msgId, (res && res.ok) ? "sent" : "failed")
                );
                watchAckTimeout(msgId);
            }
            input.value = "";
            try { input.focus(); } catch (_) {}
        }

        // ==============================================================================
        // MONATS- & JAHRESRÜCKBLICK + ADMIN TAGES-DURCHSCHNITT
        // ==============================================================================
        let _recapState = {
            type: "month",
            periodKey: "",
            markSeenOnClose: false,
            autoQueue: [],
            data: null
        };
        let _recapPopupChecked = false;

        function applyRecapLanguageUI() {
            const t = translations[currentLang] || translations.de || {};
            const titleFallback = _recapState.type === "year"
                ? (t.recapEyebrowYear || "🎆 Jahresrückblick")
                : (t.recapEyebrowMonth || "📅 Monatsrückblick");
            const map = {
                "recap-modal-title": titleFallback,
                "ui-recap-avg-head": t.recapAvgHead || "📈 Dein Durchschnitt in diesem Zeitraum",
                "ui-recap-close-btn": t.recapCloseBtn || t.profileClose || "Schließen"
            };
            Object.entries(map).forEach(([id, txt]) => {
                const el = document.getElementById(id);
                if (el && txt) el.innerText = txt;
            });
        }

        function formatRecapPeriodLabel(type, periodKey, lang) {
            if (!periodKey) return "—";
            if (type === "year") return String(periodKey);
            const parts = String(periodKey).split("-");
            if (parts.length !== 2) return String(periodKey);
            const y = Number(parts[0]);
            const m = Number(parts[1]);
            if (!y || !m) return String(periodKey);
            const locale = lang === "nl" ? "nl-NL" : lang === "en" ? "en-US" : "de-DE";
            try {
                const d = new Date(Date.UTC(y, m - 1, 15));
                return new Intl.DateTimeFormat(locale, {
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC"
                }).format(d);
            } catch (_) {
                return String(periodKey);
            }
        }

        function buildStatCardsHtml(items) {
            return items.map(item => (
                `<div class="stat-card">` +
                `<span class="stat-label">${escapeHtml(item.label)}</span>` +
                `<span class="stat-value">${escapeHtml(String(item.value))}</span>` +
                `</div>`
            )).join("");
        }

        function renderRecapData(data) {
            _recapState.data = data;
            const t = translations[currentLang] || translations.de || {};
            const type = data.type === "year" ? "year" : "month";
            const totals = data.totals || {};
            const averages = data.averages || {};

            const modalTitleEl = document.getElementById("recap-modal-title");
            if (modalTitleEl) {
                modalTitleEl.textContent = type === "year"
                    ? `🎆 ${t.recapEyebrowYear || "Jahresrückblick"}`
                    : `📅 ${t.recapEyebrowMonth || "Monatsrückblick"}`;
            }

            const eyebrowEl = document.getElementById("recap-hero-eyebrow");
            const titleEl = document.getElementById("recap-hero-title");
            const subEl = document.getElementById("recap-hero-sub");
            if (eyebrowEl) {
                eyebrowEl.textContent = type === "year"
                    ? (t.recapEyebrowYear || "Jahresrückblick")
                    : (t.recapEyebrowMonth || "Monatsrückblick");
            }
            if (titleEl) {
                titleEl.textContent = formatRecapPeriodLabel(type, data.periodKey, currentLang);
            }
            if (subEl) {
                subEl.textContent = data.isCurrentPeriod
                    ? (t.recapSubCurrent || "Aktueller Zeitraum – wird live mitgezählt.")
                    : (t.recapSubClosed || "Abgeschlossener Zeitraum.");
            }

            const playDur = (typeof formatPlayDuration === "function"
                ? formatPlayDuration(totals.playSeconds || 0)
                : formatTimer(totals.playSeconds || 0));
            const avgDayDur = (averages.playSecondsPerActiveDay || 0) > 0
                ? (typeof formatPlayDuration === "function"
                    ? formatPlayDuration(averages.playSecondsPerActiveDay)
                    : formatTimer(averages.playSecondsPerActiveDay))
                : "—";

            const totalsGrid = document.getElementById("recap-totals-grid");
            if (totalsGrid) {
                totalsGrid.innerHTML = buildStatCardsHtml([
                    { label: t.recapTotalXp || "XP verdient", value: totals.xpEarned || 0 },
                    { label: t.recapTotalCoins || "Coins verdient", value: totals.coinsEarned || 0 },
                    { label: t.recapTotalTasks || "Aufgaben gesamt", value: totals.totalTasks || 0 },
                    { label: t.statTruth || "Wahrheiten", value: totals.truthCount || 0 },
                    { label: t.statDare || "Pflichten", value: totals.dareCount || 0 },
                    { label: t.recapTotalPlay || "Spielzeit", value: playDur },
                    { label: t.recapTotalSessions || "Sitzungen", value: totals.sessionCount || 0 },
                    { label: t.recapActiveDays || "Aktive Tage", value: totals.activeDaysCount || 0 },
                    { label: t.recapBestStreak || "Beste Streak", value: totals.bestStreak || 0 },
                    { label: t.recapJokersUsed || "Joker genutzt", value: totals.jokersUsed || 0 }
                ]);
            }

            const avgItems = [
                { label: t.recapAvgXpDay || "Ø XP / Aktiv-Tag", value: averages.xpPerActiveDay || 0 },
                { label: t.recapAvgCoinsDay || "Ø Coins / Aktiv-Tag", value: averages.coinsPerActiveDay || 0 },
                { label: t.recapAvgTasksDay || "Ø Aufgaben / Aktiv-Tag", value: averages.tasksPerActiveDay || 0 },
                { label: t.recapAvgPlayDay || "Ø Spielzeit / Aktiv-Tag", value: avgDayDur },
                { label: t.recapAvgXpSession || "Ø XP / Sitzung", value: (totals.sessionCount || 0) > 0 ? (averages.xpPerSession || 0) : "—" },
                { label: t.recapAvgCoinsSession || "Ø Coins / Sitzung", value: (totals.sessionCount || 0) > 0 ? (averages.coinsPerSession || 0) : "—" },
                { label: t.recapAvgTasksSession || "Ø Aufgaben / Sitzung", value: (totals.sessionCount || 0) > 0 ? (averages.tasksPerSession || 0) : "—" }
            ];
            if (type === "year") {
                avgItems.push({ label: t.recapAvgCoinsMonth || "Ø Coins / Monat", value: averages.coinsPerMonth || 0 });
            }

            const avgGrid = document.getElementById("recap-averages-grid");
            if (avgGrid) {
                avgGrid.innerHTML = buildStatCardsHtml(avgItems);
            }

            const splitWrap = document.getElementById("recap-split-wrap");
            if (splitWrap) {
                if ((totals.totalTasks || 0) > 0) {
                    const tPct = Number(averages.truthSharePct) || 0;
                    const dPct = Number(averages.dareSharePct) || (100 - tPct);
                    splitWrap.classList.remove("hidden");
                    const tl = document.getElementById("recap-split-truth-label");
                    const dl = document.getElementById("recap-split-dare-label");
                    const tb = document.getElementById("recap-split-truth-bar");
                    const db = document.getElementById("recap-split-dare-bar");
                    if (tl) tl.textContent = `💡 ${t.statTruth || "Wahrheit"}: ${tPct}%`;
                    if (dl) dl.textContent = `🔥 ${t.statDare || "Pflicht"}: ${dPct}%`;
                    if (tb) tb.style.width = `${tPct}%`;
                    if (db) db.style.width = `${dPct}%`;
                } else {
                    splitWrap.classList.add("hidden");
                }
            }

            const emptyHint = document.getElementById("recap-empty-hint");
            if (emptyHint) {
                const isEmpty = (totals.totalTasks || 0) === 0
                    && (totals.xpEarned || 0) === 0
                    && (totals.coinsEarned || 0) === 0
                    && (totals.playSeconds || 0) === 0;
                emptyHint.textContent = t.recapEmptyHint || "Für diesen Zeitraum liegen noch keine aufgezeichneten Spielaktivitäten vor.";
                emptyHint.classList.toggle("hidden", !isEmpty);
            }
        }

        async function loadAndRenderRecap(type = "month", periodKey = "") {
            if (!myEmail) return;
            const totalsGrid = document.getElementById("recap-totals-grid");
            const avgGrid = document.getElementById("recap-averages-grid");
            const loadingText = currentLang === "de" ? "Lade…" : currentLang === "nl" ? "Laden…" : "Loading…";
            if (totalsGrid) totalsGrid.innerHTML = `<div class="stat-card" style="grid-column:1/-1;"><span class="stat-value" style="font-size:13px;">${escapeHtml(loadingText)}</span></div>`;
            if (avgGrid) avgGrid.innerHTML = "";
            try {
                const url = `/api/user/recap?email=${encodeURIComponent(myEmail)}&type=${encodeURIComponent(type)}${periodKey ? "&period=" + encodeURIComponent(periodKey) : ""}`;
                const res = await fetch(url);
                if (!res.ok) throw new Error("HTTP " + res.status);
                const data = await res.json();
                renderRecapData(data);
            } catch (e) {
                console.warn("loadAndRenderRecap", e);
                if (totalsGrid) totalsGrid.innerHTML = `<div class="stat-card" style="grid-column:1/-1;"><span class="stat-value" style="font-size:13px;color:#f87171;">Fehler beim Laden</span></div>`;
            }
        }

        async function openRecapModal(type = "month", periodKey = "", markSeenOnClose = true) {
            if (!myEmail) return;
            _recapState.type = type === "year" ? "year" : "month";
            _recapState.periodKey = periodKey || "";
            _recapState.markSeenOnClose = Boolean(markSeenOnClose);
            applyRecapLanguageUI();
            const modal = document.getElementById("recap-modal");
            if (modal) modal.classList.remove("hidden");
            await loadAndRenderRecap(_recapState.type, _recapState.periodKey);
        }
        window.openRecapModal = openRecapModal;

        async function closeRecapModal() {
            const modal = document.getElementById("recap-modal");
            if (modal) modal.classList.add("hidden");
            if (_recapState.markSeenOnClose && myEmail) {
                const seenType = _recapState.type;
                const seenPeriod = (_recapState.data && _recapState.data.periodKey) || _recapState.periodKey;
                _recapState.markSeenOnClose = false;
                if (seenPeriod) {
                    try {
                        localStorage.setItem(`wop_recap_seen_${seenType}_${myEmail.toLowerCase()}`, seenPeriod);
                    } catch (_) {}
                    if (seenType === "year") lastYearlyRecapSeen = seenPeriod;
                    else lastMonthlyRecapSeen = seenPeriod;
                    try {
                        await fetch("/api/user/recap/seen", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ email: myEmail, type: seenType, periodKey: seenPeriod })
                        });
                    } catch (_) {}
                }
            }
            if (_recapState.autoQueue && _recapState.autoQueue.length > 0) {
                const next = _recapState.autoQueue.shift();
                setTimeout(() => {
                    openRecapModal(next.type, next.periodKey, true);
                }, 250);
            }
        }
        window.closeRecapModal = closeRecapModal;

        async function checkRecapPopups() {
            if (_recapPopupChecked || !myEmail) return;
            if (typeof gameStarted !== "undefined" && gameStarted) return;
            const authModal = document.getElementById("auth-modal");
            if (authModal && !authModal.classList.contains("hidden")) return;
            const adventModal = document.getElementById("advent-modal");
            const hbModal = document.getElementById("heiligabend-modal");
            if ((adventModal && !adventModal.classList.contains("hidden")) ||
                (hbModal && !hbModal.classList.contains("hidden"))) {
                return;
            }
            _recapPopupChecked = true;
            try {
                const res = await fetch("/api/user/recap-status?email=" + encodeURIComponent(myEmail));
                if (!res.ok) return;
                const status = await res.json();
                const queue = [];
                const cleanEmail = myEmail.toLowerCase();
                let seenYearLocal = "";
                let seenMonthLocal = "";
                try {
                    seenYearLocal = localStorage.getItem(`wop_recap_seen_year_${cleanEmail}`) || "";
                    seenMonthLocal = localStorage.getItem(`wop_recap_seen_month_${cleanEmail}`) || "";
                } catch (_) {}

                if (status.shouldShowYearly && status.targetYearKey && seenYearLocal !== status.targetYearKey) {
                    queue.push({ type: "year", periodKey: status.targetYearKey });
                }
                if (status.shouldShowMonthly && status.targetMonthKey && seenMonthLocal !== status.targetMonthKey) {
                    queue.push({ type: "month", periodKey: status.targetMonthKey });
                }
                if (queue.length > 0) {
                    const first = queue.shift();
                    _recapState.autoQueue = queue;
                    openRecapModal(first.type, first.periodKey, true);
                }
            } catch (e) {
                console.warn("checkRecapPopups", e);
            }
        }
        window.checkRecapPopups = checkRecapPopups;


