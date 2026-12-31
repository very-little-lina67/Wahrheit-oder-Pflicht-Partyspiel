import {
    textContainsProfanity,
    textContainsKidsBlockedTerms,
    passChatFilter
} from './content-filter.mjs';

export function getBerlinDateKey(d = new Date()) {
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Europe/Berlin',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(d);
    } catch (_) {
        return d.toISOString().slice(0, 10);
    }
}

function normalizeDayKeyInput(input = new Date()) {
    if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}/.test(input.trim())) {
        return input.trim().slice(0, 10);
    }
    return getBerlinDateKey(input instanceof Date ? input : new Date(input));
}

/** Berechnet alle 4 Adventssonntage (YYYY-MM-DD) für ein beliebiges Jahr (4. Advent = letzter Sonntag vor dem 25.12.). */
export function getAdventSundaysForYear(year) {
    const y = Number(year);
    if (!Number.isFinite(y) || y < 1970 || y > 2999) return [];
    const dec25 = new Date(Date.UTC(y, 11, 25));
    const dow = dec25.getUTCDay(); // 0 = So, 1 = Mo, ..., 6 = Sa
    const daysToFourth = dow === 0 ? 7 : dow;
    const fourthMs = Date.UTC(y, 11, 25 - daysToFourth);
    const out = [];
    for (let i = 3; i >= 0; i--) {
        out.push(new Date(fourthMs - i * 7 * 86400000).toISOString().slice(0, 10));
    }
    return out;
}

export function getAdventSundayIndex(input = new Date()) {
    const key = normalizeDayKeyInput(input);
    const year = Number(key.slice(0, 4));
    const sundays = getAdventSundaysForYear(year);
    const idx = sundays.indexOf(key);
    return idx >= 0 ? idx + 1 : 0;
}

export function isAdventSunday(input = new Date()) {
    return getAdventSundayIndex(input) > 0;
}

/** Startdatum der jährlichen Weihnachtszeit: 29.11., oder früher falls der 1. Advent auf den 27./28.11. fällt. */
export function getChristmasSeasonStartKey(year) {
    const y = Number(year);
    const fixed = `${y}-11-29`;
    const sundays = getAdventSundaysForYear(y);
    const firstAdvent = sundays[0] || fixed;
    return firstAdvent < fixed ? firstAdvent : fixed;
}

/** Weihnachtsspecial / Weihnachts-Hintergrund: jedes Jahr ab 1. Advent (bzw. 29.11.) bis einschließlich 28.12. */
export function isXmasAdultSeason(d = new Date()) {
    const key = normalizeDayKeyInput(d);
    const year = Number(key.slice(0, 4));
    const startKey = getChristmasSeasonStartKey(year);
    return key >= startKey && key <= `${year}-12-28`;
}

/** Heiligabend-Special: jedes Jahr am 24.12. (Europe/Berlin). */
export function isHeiligabendSpecial(d = new Date()) {
    const key = normalizeDayKeyInput(d);
    return key.slice(5, 10) === '12-24';
}

export function getHeiligabendBadgeId(d = new Date()) {
    const key = normalizeDayKeyInput(d);
    const year = key.slice(0, 4);
    return `🎄 Heiligabend ${year}`;
}

/** Silvester-Edition: jedes Jahr vom 29.12. bis einschließlich 01.01. (Europe/Berlin). */
export function isSilvesterSeason(d = new Date()) {
    const md = normalizeDayKeyInput(d).slice(5, 10);
    return md >= '12-29' || md <= '01-01';
}

/** Feuerwerk-Hintergrund: jedes Jahr vom 29.12. bis einschließlich 01.01. (Europe/Berlin), ab 02.01. wieder aus. */
export function isSilvesterFireworksDay(d = new Date()) {
    const md = normalizeDayKeyInput(d).slice(5, 10);
    return md >= '12-29' || md <= '01-01';
}

export function normalizeLobbyMode(mode, d = new Date()) {
    const clean = String(mode || '').trim().toLowerCase();
    if (clean === 'kids') return 'kids';
    if (clean === 'silvester_kids' || clean === 'silvester-kids' || clean === 'newyear_kids' || clean === 'newyear-kids' || clean === 'nye_kids' || clean === 'nye-kids') {
        return isSilvesterSeason(d) ? 'silvester_kids' : 'kids';
    }
    if (clean === 'silvester_adult' || clean === 'silvester-adult' || clean === 'newyear_adult' || clean === 'newyear-adult' || clean === 'nye_adult' || clean === 'nye-adult') {
        return isSilvesterSeason(d) ? 'silvester_adult' : 'adult';
    }
    if (clean === 'xmas_adult' || clean === 'xmas-adult' || clean === 'christmas_adult' || clean === 'christmas-adult') {
        return isXmasAdultSeason(d) ? 'xmas_adult' : 'adult';
    }
    return 'adult';
}

export function getLobbyMode(lobby) {
    if (!lobby || typeof lobby !== 'object') return 'adult';
    if (lobby.settings && lobby.settings.lobbyMode) {
        return normalizeLobbyMode(lobby.settings.lobbyMode);
    }
    if (lobby.state && lobby.state.lobbyMode) {
        return normalizeLobbyMode(lobby.state.lobbyMode);
    }
    return 'adult';
}

export function isLobbyKidsMode(lobby) {
    const mode = getLobbyMode(lobby);
    return mode === 'kids' || mode === 'silvester_kids';
}

export function isLobbySilvesterKidsMode(lobby) {
    return getLobbyMode(lobby) === 'silvester_kids';
}

export function isLobbySilvesterAdultMode(lobby) {
    return getLobbyMode(lobby) === 'silvester_adult';
}

export function isLobbyXmasAdultMode(lobby) {
    return getLobbyMode(lobby) === 'xmas_adult';
}

export function isLobbyStarted(lobby) {
    return Boolean(lobby && lobby.state && (lobby.state.started || lobby.state.gameStarted));
}

function getBlockedMessage({ isKids = false, isKidsBlocked = false } = {}) {
    if (isKids && isKidsBlocked) {
        return 'Im Kinder- & Familienmodus sind nur freundliche, alkoholfreie und jugendfreie Inhalte erlaubt.';
    }
    return 'Nachricht blockiert: Beleidigungen sind nicht erlaubt.';
}

export function getLobbyFilterFlags(lobby) {
    const state = (lobby && lobby.state && typeof lobby.state === 'object') ? lobby.state : {};
    return {
        chatFilterEnabled: typeof state.chatFilterEnabled === 'boolean' ? state.chatFilterEnabled : true,
        kidsFilterEnabled: typeof state.kidsFilterEnabled === 'boolean' ? state.kidsFilterEnabled : true
    };
}

export function isTextAllowedForPolicy(text, { isKids = false, checkProfanity = true, checkKidsTerms = true } = {}) {
    if (!text) return true;
    if (checkProfanity && textContainsProfanity(text)) return false;
    if (isKids && checkKidsTerms && textContainsKidsBlockedTerms(text)) return false;
    return true;
}

export function sanitizePlayerStatusesForPolicy(playerStatuses, isKids) {
    if (!playerStatuses || typeof playerStatuses !== 'object') return {};
    if (!isKids) return playerStatuses;
    const out = {};
    for (const [name, status] of Object.entries(playerStatuses)) {
        if (!status || typeof status !== 'object') {
            out[name] = status;
            continue;
        }
        out[name] = {
            ...status,
            horny: 0,
            alcohol: 0
        };
    }
    return out;
}

/**
 * Evaluates and normalizes a lobby:data payload against server-authoritative lobby policy.
 * Returns { allowed: boolean, blocked?: boolean, reason?: string, error?: string, data: object }.
 */
export function evaluateLobbyDataPolicy(lobby, rawData, { isHostSender = false, isAdminSender = false } = {}) {
    if (!rawData || typeof rawData !== 'object') {
        return { allowed: false, error: 'Ungültige Anfrage.', data: rawData };
    }

    const data = { ...rawData };
    const type = String(data.type || '');
    const currentMode = getLobbyMode(lobby);
    const isKids = currentMode === 'kids' || currentMode === 'silvester_kids';
    const { chatFilterEnabled, kidsFilterEnabled } = getLobbyFilterFlags(lobby);

    if (type === 'SET_LOBBY_MODE') {
        if (!isHostSender) {
            return { allowed: false, error: 'Nur der Host darf den Spielmodus ändern.', data };
        }
        if (isLobbyStarted(lobby)) {
            return { allowed: false, error: 'Der Spielmodus kann nach Spielstart nicht mehr geändert werden.', data };
        }
        data.lobbyMode = normalizeLobbyMode(data.lobbyMode);
        return { allowed: true, data };
    }

    if (type === 'CHAT_FILTER_SET') {
        if (!isAdminSender) {
            return { allowed: false, error: 'Nur Admins oder Master dürfen den Chat-Filter umschalten.', data };
        }
        data.enabled = Boolean(data.enabled);
        return { allowed: true, data };
    }

    if (type === 'KIDS_FILTER_SET') {
        if (!isAdminSender) {
            return { allowed: false, error: 'Nur Admins oder Master dürfen den Kinder- & Familienfilter umschalten.', data };
        }
        data.enabled = Boolean(data.enabled);
        return { allowed: true, data };
    }

    if (type === 'CONTENT_FILTERS_SET') {
        if (!isAdminSender) {
            return { allowed: false, error: 'Nur Admins oder Master dürfen die Filter umschalten.', data };
        }
        if (typeof data.chatFilterEnabled === 'boolean') {
            data.chatFilterEnabled = Boolean(data.chatFilterEnabled);
        }
        if (typeof data.kidsFilterEnabled === 'boolean') {
            data.kidsFilterEnabled = Boolean(data.kidsFilterEnabled);
        }
        return { allowed: true, data };
    }

    if (type === 'START_GAME') {
        if (!isHostSender) {
            return { allowed: false, error: 'Nur der Host darf das Spiel starten.', data };
        }
        const effectiveMode = (!isLobbyStarted(lobby) && data.lobbyMode)
            ? normalizeLobbyMode(data.lobbyMode)
            : currentMode;
        data.lobbyMode = effectiveMode;
        return { allowed: true, data };
    }

    if (type === 'CHAT_MSG' || type === 'PRIVATE_MSG') {
        const text = String(data.text || '');
        if (!passChatFilter(text, { isKidsMode: isKids, chatFilterEnabled, kidsFilterEnabled })) {
            const isKidsBlocked = isKids && kidsFilterEnabled && textContainsKidsBlockedTerms(text);
            return {
                allowed: false,
                blocked: true,
                reason: isKidsBlocked ? 'kids_mode' : 'profanity',
                error: getBlockedMessage({ isKids, isKidsBlocked }),
                data
            };
        }
        return { allowed: true, data };
    }

    if (type === 'SHOW_TASK') {
        const taskText = String(data.taskText || '');
        if (!passChatFilter(taskText, { isKidsMode: isKids, chatFilterEnabled, kidsFilterEnabled })) {
            const isKidsBlocked = isKids && kidsFilterEnabled && textContainsKidsBlockedTerms(taskText);
            return {
                allowed: false,
                blocked: true,
                reason: isKidsBlocked ? 'kids_mode' : 'profanity',
                error: getBlockedMessage({ isKids, isKidsBlocked }),
                data
            };
        }
        return { allowed: true, data };
    }

    if (type === 'SHOW_RESULT') {
        const taskText = String(data.taskText || '');
        const resultText = String(data.resultText || '');
        const taskOk = passChatFilter(taskText, { isKidsMode: isKids, chatFilterEnabled, kidsFilterEnabled });
        const resultOk = passChatFilter(resultText, { isKidsMode: isKids, chatFilterEnabled, kidsFilterEnabled });
        if (!taskOk || !resultOk) {
            const isKidsBlocked = isKids && kidsFilterEnabled && (
                textContainsKidsBlockedTerms(taskText) || textContainsKidsBlockedTerms(resultText)
            );
            return {
                allowed: false,
                blocked: true,
                reason: isKidsBlocked ? 'kids_mode' : 'profanity',
                error: getBlockedMessage({ isKids, isKidsBlocked }),
                data
            };
        }
        return { allowed: true, data };
    }

    if (type === 'PLAYER_STATUS') {
        if (isKids) {
            data.horny = 0;
            data.alcohol = 0;
        }
        return { allowed: true, data };
    }

    return { allowed: true, data };
}

/**
 * Sanitizes shared lobby state during lobby:state_sync or DB restore so a modified host client
 * cannot overwrite kids mode to adult, overwrite admin filter toggles, or persist blocked tasks, chat, or 18+/alcohol statuses.
 */
export function sanitizeLobbyStateForPolicy(lobby, incomingState) {
    if (!incomingState || typeof incomingState !== 'object') return {};
    const authoritativeMode = getLobbyMode(lobby);
    const isKids = authoritativeMode === 'kids' || authoritativeMode === 'silvester_kids';
    const { chatFilterEnabled, kidsFilterEnabled } = getLobbyFilterFlags(lobby);
    const next = {
        ...incomingState,
        lobbyMode: authoritativeMode,
        chatFilterEnabled,
        kidsFilterEnabled
    };

    if (isKids && next.playerStatuses && typeof next.playerStatuses === 'object') {
        next.playerStatuses = sanitizePlayerStatusesForPolicy(next.playerStatuses, true);
    }

    const filterOpts = {
        isKidsMode: isKids,
        chatFilterEnabled,
        kidsFilterEnabled
    };

    if (Array.isArray(next.chatMessages)) {
        next.chatMessages = next.chatMessages.filter((m) => {
            if (!m || !m.text) return false;
            const isSystem = String(m.sender || '').toLowerCase() === 'system';
            return isSystem || passChatFilter(String(m.text), filterOpts);
        });
    }
    if (next.currentTaskText && !passChatFilter(String(next.currentTaskText), filterOpts)) {
        next.currentTaskText = '';
    }
    if (next.currentSharedResult && typeof next.currentSharedResult === 'object') {
        const r = { ...next.currentSharedResult };
        if (r.taskText && !passChatFilter(String(r.taskText), filterOpts)) {
            r.taskText = '';
        }
        if (r.resultText && !passChatFilter(String(r.resultText), filterOpts)) {
            r.resultText = '';
        }
        next.currentSharedResult = r;
    }

    return next;
}
