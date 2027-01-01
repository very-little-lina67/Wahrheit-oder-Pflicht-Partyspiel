/* DSGVO / TDDDG Cookie Consent Manager (DE / EN / NL / JA) */
(function () {
    "use strict";

    var CONSENT_KEY = "wop_cookie_consent_v1";
    var OPTIONAL_LS_KEYS = [
        "wop_active_page_v2",
        "wop_progress_backup_v1",
        "wop_snow_enabled_v1"
    ];
    var OPTIONAL_SS_KEYS = [
        "wop_active_page_v2"
    ];
    var MAX_AGE_SEC = 365 * 24 * 60 * 60; // 12 Monate

    var TEXTS = {
        de: {
            title: "🍪 Cookie- & Datenschutzeinstellungen",
            intro: "Wir verwenden technisch notwendige Cookies und lokale Speicherdaten für Login, laufende Spielrunden, Sprache und Sicherheit. Mit deiner Zustimmung nutzen wir zusätzlich optionale Komfort-Speicherungen und rufen den Discord-Live-Status (api.lanyard.rest) ab.",
            detailsSummary: "Details zu den Kategorien anzeigen",
            essTitle: "Technisch notwendig (immer aktiv)",
            essDesc: "Session-Cookie für Lobbys (wop_lobby_session_v8), Consent-Speicher (wop_cookie_consent_v1), Login-Identität, aktive Spielrunde, Chat-Filter und Sprachauswahl.",
            optTitle: "Optional / Komfort & externe Dienste",
            optDesc: "Merkt sich die zuletzt geöffnete Unterseite, speichert lokale Fortschritts-Backups und Schnee-Einstellungen und lädt den Discord-Live-Status über api.lanyard.rest (Übertragung der IP-Adresse).",
            privacy: "Datenschutz",
            imprint: "Impressum",
            btnNecessary: "Nur notwendige Cookies",
            btnAll: "Alle akzeptieren",
            closeAria: "Dialog schließen"
        },
        en: {
            title: "🍪 Cookie & Privacy Settings",
            intro: "We use strictly necessary cookies and local storage for sign-in, active multiplayer rounds, language, and security. With your consent, we also store optional comfort preferences and fetch the live Discord status (api.lanyard.rest).",
            detailsSummary: "Show category details",
            essTitle: "Strictly necessary (always active)",
            essDesc: "Lobby session cookie (wop_lobby_session_v8), consent state (wop_cookie_consent_v1), login identity, active game state, chat filter, and language preference.",
            optTitle: "Optional / Comfort & external services",
            optDesc: "Restores your last opened subpage, stores local progress backups and snow preferences, and loads the live Discord status via api.lanyard.rest (transmits your IP address).",
            privacy: "Privacy Policy",
            imprint: "Imprint",
            btnNecessary: "Necessary cookies only",
            btnAll: "Accept all",
            closeAria: "Close dialog"
        },
        nl: {
            title: "🍪 Cookie- & privacy-instellingen",
            intro: "Wij gebruiken technisch noodzakelijke cookies en lokale opslag voor inloggen, actieve spelrondes, taal en beveiliging. Met jouw toestemming gebruiken we ook optionele comfortopslag en halen we de Discord-livestatus op (api.lanyard.rest).",
            detailsSummary: "Details van categorieën tonen",
            essTitle: "Technisch noodzakelijk (altijd actief)",
            essDesc: "Lobbysessie-cookie (wop_lobby_session_v8), toestemmingsstatus (wop_cookie_consent_v1), inlogidentiteit, actieve spelronde, chatfilter en taalkeuze.",
            optTitle: "Optioneel / Comfort & externe diensten",
            optDesc: "Onthoudt je laatst geopende subpagina, slaat lokale voortgangsback-ups en sneeuwvoorkeuren op en laadt de Discord-livestatus via api.lanyard.rest (geeft IP-adres door).",
            privacy: "Privacybeleid",
            imprint: "Colofon",
            btnNecessary: "Alleen noodzakelijke cookies",
            btnAll: "Alles accepteren",
            closeAria: "Dialoog sluiten"
        },
        ja: {
            title: "🍪 Cookie・プライバシー設定",
            intro: "ログイン、進行中のラウンド、言語、セキュリティのために必須のCookieとローカルストレージを使用します。同意いただいた場合のみ、便利な設定保存およびDiscordライブステータス（api.lanyard.rest）の取得を行います。",
            detailsSummary: "カテゴリの詳細を表示",
            essTitle: "必須（常に有効）",
            essDesc: "ロビーセッションCookie（wop_lobby_session_v8）、同意状態（wop_cookie_consent_v1）、ログイン情報、進行中のゲーム、チャットフィルター、言語設定。",
            optTitle: "任意 / 快適機能・外部サービス",
            optDesc: "最後に開いたページの復元、ローカル進行状況バックアップ、雪エフェクト設定、およびapi.lanyard.restを通じたDiscordライブステータス表示（IPアドレスが送信されます）。",
            privacy: "プライバシーポリシー",
            imprint: "運営情報",
            btnNecessary: "必須Cookieのみ",
            btnAll: "すべて許可",
            closeAria: "ダイアログを閉じる"
        }
    };

    var listeners = [];
    var dialogEl = null;
    var allowDismissCurrent = false;
    var currentLang = detectLang();

    function normalizeLang(lang) {
        return (lang === "en" || lang === "nl" || lang === "ja") ? lang : "de";
    }

    function detectLang() {
        try {
            var docLang = document.documentElement && document.documentElement.lang;
            var stored = localStorage.getItem("wop_lang") || localStorage.getItem("lang") || localStorage.getItem("wop_legal_lang") || localStorage.getItem("wop_rules_lang") || localStorage.getItem("wop_changelog_lang");
            if (stored === "de" || stored === "en" || stored === "nl" || stored === "ja") return stored;
            if (docLang === "en" || docLang === "nl" || docLang === "ja") return docLang;
            if (typeof navigator !== "undefined" && navigator.language) {
                var nav = String(navigator.language).toLowerCase();
                if (nav.indexOf("ja") === 0) return "ja";
                if (nav.indexOf("nl") === 0) return "nl";
                if (nav.indexOf("en") === 0) return "en";
            }
        } catch (e) {}
        return "de";
    }

    function readCookie(name) {
        try {
            var re = new RegExp("(?:^|; )" + name.replace(/([.$?*|{}()[\]\\/+^])/g, "\\$1") + "=([^;]*)");
            var m = document.cookie.match(re);
            return m ? decodeURIComponent(m[1]) : null;
        } catch (e) {
            return null;
        }
    }

    function writeCookie(name, value, maxAgeSec) {
        try {
            var sec = (typeof location !== "undefined" && location.protocol === "https:") ? "; Secure" : "";
            document.cookie = name + "=" + encodeURIComponent(value) + "; path=/; max-age=" + maxAgeSec + "; SameSite=Lax" + sec;
        } catch (e) {}
    }

    function getStoredConsent() {
        try {
            var c = readCookie(CONSENT_KEY);
            if (c === "all" || c === "necessary") return c;
            var raw = localStorage.getItem(CONSENT_KEY);
            if (!raw) return null;
            if (raw === "all" || raw === "necessary") return raw;
            var parsed = JSON.parse(raw);
            if (parsed && (parsed.choice === "all" || parsed.choice === "necessary")) {
                return parsed.choice;
            }
        } catch (e) {}
        return null;
    }

    function purgeOptionalStorage() {
        OPTIONAL_LS_KEYS.forEach(function (k) {
            try { localStorage.removeItem(k); } catch (e) {}
        });
        OPTIONAL_SS_KEYS.forEach(function (k) {
            try { sessionStorage.removeItem(k); } catch (e) {}
        });
    }

    function saveConsent(choice) {
        var normalized = choice === "all" ? "all" : "necessary";
        writeCookie(CONSENT_KEY, normalized, MAX_AGE_SEC);
        try {
            localStorage.setItem(CONSENT_KEY, JSON.stringify({
                choice: normalized,
                version: 1,
                updatedAt: new Date().toISOString()
            }));
        } catch (e) {}
        if (normalized === "necessary") {
            purgeOptionalStorage();
        }
        for (var i = 0; i < listeners.length; i++) {
            try { listeners[i](normalized); } catch (e) {}
        }
        try {
            window.dispatchEvent(new CustomEvent("wop:cookie-consent", { detail: { choice: normalized } }));
        } catch (e) {}
    }

    function isLegalInspectionPage() {
        try {
            var p = String((location && location.pathname) || "").toLowerCase();
            return p.indexOf("datenschutz") !== -1 || p.indexOf("impressum") !== -1;
        } catch (e) {
            return false;
        }
    }

    function injectStyles() {
        if (document.getElementById("wop-cc-styles")) return;
        var style = document.createElement("style");
        style.id = "wop-cc-styles";
        style.textContent = [
            "#wop-cookie-consent-dialog {",
            "  border: 1px solid rgba(167, 139, 250, 0.35);",
            "  border-radius: 18px;",
            "  background: linear-gradient(160deg, rgba(20, 18, 48, 0.98), rgba(15, 23, 42, 0.98));",
            "  color: #f1f5f9;",
            "  padding: 20px;",
            "  width: min(94vw, 520px);",
            "  max-width: min(94vw, 520px);",
            "  max-height: min(90vh, 660px);",
            "  max-height: min(90dvh, 660px);",
            "  overflow-y: auto;",
            "  overflow-wrap: anywhere;",
            "  word-break: break-word;",
            "  box-sizing: border-box;",
            "  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.72);",
            "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
            "  margin: auto;",
            "}",
            "#wop-cookie-consent-dialog:modal { overscroll-behavior: contain; }",
            "#wop-cookie-consent-dialog::backdrop {",
            "  background: rgba(5, 6, 20, 0.78);",
            "  backdrop-filter: blur(6px);",
            "  -webkit-backdrop-filter: blur(6px);",
            "  overflow: hidden;",
            "  overscroll-behavior: contain;",
            "}",
            ".wop-cc-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 10px; }",
            ".wop-cc-title { margin: 0; font-size: 1.08rem; color: #67e8f9; line-height: 1.3; min-width: 0; flex: 1 1 180px; overflow-wrap: anywhere; }",
            ".wop-cc-head-right { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }",
            ".wop-cc-lang { display: inline-flex; gap: 4px; }",
            ".wop-cc-lang button { appearance: none; border: 1px solid rgba(255,255,255,0.16); background: rgba(255,255,255,0.07); color: #e2e8f0; border-radius: 999px; padding: 3px 8px; font-size: 11px; font-weight: 600; cursor: pointer; width: auto; margin: 0; }",
            ".wop-cc-lang button.active { background: #7c3aed; border-color: rgba(221,214,254,0.5); color: #fff; }",
            ".wop-cc-close { appearance: none; border: 1px solid rgba(255,255,255,0.18); background: rgba(255,255,255,0.08); color: #e2e8f0; border-radius: 999px; width: 28px; height: 28px; font-size: 16px; line-height: 1; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0; margin: 0; }",
            ".wop-cc-close.hidden { display: none; }",
            ".wop-cc-intro { margin: 0 0 12px; font-size: 0.88rem; color: #cbd5e1; line-height: 1.5; }",
            ".wop-cc-details { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 10px 12px; margin-bottom: 12px; font-size: 0.82rem; }",
            ".wop-cc-details summary { cursor: pointer; color: #c084fc; font-weight: 600; }",
            ".wop-cc-cat { margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.08); }",
            ".wop-cc-cat strong { display: block; color: #fde68a; margin-bottom: 2px; }",
            ".wop-cc-cat p { margin: 0; color: #94a3b8; line-height: 1.45; }",
            ".wop-cc-links { display: flex; flex-wrap: wrap; gap: 10px; font-size: 0.8rem; margin-bottom: 14px; }",
            ".wop-cc-links a { color: #67e8f9; text-decoration: underline; text-underline-offset: 2px; }",
            ".wop-cc-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }",
            ".wop-cc-btn { appearance: none; border-radius: 10px; padding: 11px 12px; font-size: 0.88rem; font-weight: 700; cursor: pointer; border: 1px solid transparent; text-align: center; width: 100%; margin: 0; }",
            ".wop-cc-btn-nec { background: rgba(51, 65, 85, 0.9); border-color: rgba(148, 163, 184, 0.45); color: #f8fafc; }",
            ".wop-cc-btn-nec:hover { background: rgba(71, 85, 105, 0.95); }",
            ".wop-cc-btn-all { background: linear-gradient(135deg, #059669, #10b981); border-color: rgba(110, 231, 183, 0.5); color: #ffffff; }",
            ".wop-cc-btn-all:hover { filter: brightness(1.08); }",
            "@media (max-width: 460px) { .wop-cc-actions { grid-template-columns: 1fr; } }"
        ].join("\n");
        (document.head || document.documentElement).appendChild(style);
    }

    function ensureDialog() {
        if (dialogEl && document.body.contains(dialogEl)) return dialogEl;
        injectStyles();

        var existing = document.getElementById("wop-cookie-consent-dialog");
        if (existing) {
            dialogEl = existing;
            return dialogEl;
        }

        var dlg = document.createElement("dialog");
        dlg.id = "wop-cookie-consent-dialog";
        dlg.setAttribute("closedby", "none");
        dlg.setAttribute("aria-labelledby", "wop-cc-title");
        dlg.innerHTML = [
            '<div class="wop-cc-head">',
            '  <h1 id="wop-cc-title" class="wop-cc-title"></h1>',
            '  <div class="wop-cc-head-right">',
            '    <div class="wop-cc-lang" role="group" aria-label="Language">',
            '      <button type="button" data-cc-lang="de">DE</button>',
            '      <button type="button" data-cc-lang="en">EN</button>',
            '      <button type="button" data-cc-lang="nl">NL</button>',
            '      <button type="button" data-cc-lang="ja">JA</button>',
            '    </div>',
            '    <button type="button" id="wop-cc-close-btn" class="wop-cc-close hidden">×</button>',
            '  </div>',
            '</div>',
            '<p id="wop-cc-intro" class="wop-cc-intro"></p>',
            '<details class="wop-cc-details">',
            '  <summary id="wop-cc-details-summary"></summary>',
            '  <div class="wop-cc-cat">',
            '    <strong id="wop-cc-ess-title"></strong>',
            '    <p id="wop-cc-ess-desc"></p>',
            '  </div>',
            '  <div class="wop-cc-cat">',
            '    <strong id="wop-cc-opt-title"></strong>',
            '    <p id="wop-cc-opt-desc"></p>',
            '  </div>',
            '</details>',
            '<div class="wop-cc-links">',
            '  <a id="wop-cc-link-privacy" href="datenschutz.html"></a>',
            '  <a id="wop-cc-link-imprint" href="impressum.html"></a>',
            '</div>',
            '<div class="wop-cc-actions">',
            '  <button type="button" id="wop-cc-btn-necessary" class="wop-cc-btn wop-cc-btn-nec" data-consent="necessary"></button>',
            '  <button type="button" id="wop-cc-btn-all" class="wop-cc-btn wop-cc-btn-all" data-consent="all"></button>',
            '</div>'
        ].join("");

        dlg.addEventListener("cancel", function (ev) {
            if (!allowDismissCurrent && !getStoredConsent()) {
                ev.preventDefault();
            }
        });

        dlg.querySelector("#wop-cc-close-btn").addEventListener("click", function () {
            if (allowDismissCurrent || getStoredConsent()) {
                try { dlg.close(); } catch (e) {}
            }
        });

        dlg.querySelector("#wop-cc-btn-necessary").addEventListener("click", function () {
            saveConsent("necessary");
            try { dlg.close(); } catch (e) {}
        });

        dlg.querySelector("#wop-cc-btn-all").addEventListener("click", function () {
            saveConsent("all");
            try { dlg.close(); } catch (e) {}
        });

        var langBtns = dlg.querySelectorAll("[data-cc-lang]");
        for (var i = 0; i < langBtns.length; i++) {
            langBtns[i].addEventListener("click", function () {
                var lang = this.getAttribute("data-cc-lang");
                updateLang(lang);
                syncPageLanguage(lang);
            });
        }

        document.body.appendChild(dlg);
        dialogEl = dlg;
        renderTexts();
        return dlg;
    }

    function syncPageLanguage(lang) {
        try {
            if (typeof window.changeLanguage === "function") {
                window.changeLanguage(lang);
            } else if (typeof window.setLang === "function") {
                window.setLang(lang);
            } else if (typeof window.setRulesLang === "function") {
                window.setRulesLang(lang);
            } else if (typeof window.setChangelogLang === "function") {
                window.setChangelogLang(lang);
            }
        } catch (e) {}
    }

    function renderTexts() {
        if (!dialogEl) return;
        var t = TEXTS[currentLang] || TEXTS.de;
        var setText = function (id, val) {
            var el = dialogEl.querySelector("#" + id);
            if (el) el.textContent = val;
        };
        setText("wop-cc-title", t.title);
        setText("wop-cc-intro", t.intro);
        setText("wop-cc-details-summary", t.detailsSummary);
        setText("wop-cc-ess-title", t.essTitle);
        setText("wop-cc-ess-desc", t.essDesc);
        setText("wop-cc-opt-title", t.optTitle);
        setText("wop-cc-opt-desc", t.optDesc);
        setText("wop-cc-link-privacy", t.privacy);
        setText("wop-cc-link-imprint", t.imprint);
        setText("wop-cc-btn-necessary", t.btnNecessary);
        setText("wop-cc-btn-all", t.btnAll);

        var closeBtn = dialogEl.querySelector("#wop-cc-close-btn");
        if (closeBtn) {
            closeBtn.setAttribute("aria-label", t.closeAria);
            closeBtn.classList.toggle("hidden", !(allowDismissCurrent || !!getStoredConsent()));
        }

        var langBtns = dialogEl.querySelectorAll("[data-cc-lang]");
        for (var i = 0; i < langBtns.length; i++) {
            var b = langBtns[i];
            b.classList.toggle("active", b.getAttribute("data-cc-lang") === currentLang);
        }
    }

    function open(allowDismiss) {
        if (!document.body) return;
        allowDismissCurrent = Boolean(allowDismiss) && Boolean(getStoredConsent());
        currentLang = detectLang();
        var dlg = ensureDialog();
        dlg.setAttribute("closedby", allowDismissCurrent ? "any" : "none");
        renderTexts();
        if (!dlg.open) {
            try { dlg.showModal(); } catch (e) {}
        }
    }

    function updateLang(lang) {
        currentLang = normalizeLang(lang);
        if (dialogEl) renderTexts();
    }

    function boot() {
        if (!getStoredConsent() && !isLegalInspectionPage()) {
            open(false);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }

    window.wopCookieConsent = {
        get: getStoredConsent,
        hasOptional: function () { return getStoredConsent() === "all"; },
        set: function (choice) {
            saveConsent(choice);
            if (dialogEl && dialogEl.open) {
                try { dialogEl.close(); } catch (e) {}
            }
        },
        open: function (allowDismiss) {
            allowDismissCurrent = Boolean(allowDismiss);
            currentLang = detectLang();
            var dlg = ensureDialog();
            var canDismiss = allowDismissCurrent || Boolean(getStoredConsent());
            allowDismissCurrent = canDismiss;
            dlg.setAttribute("closedby", canDismiss ? "any" : "none");
            renderTexts();
            if (!dlg.open) {
                try { dlg.showModal(); } catch (e) {}
            }
        },
        updateLang: updateLang,
        onChange: function (fn) {
            if (typeof fn === "function") listeners.push(fn);
        }
    };
})();
