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

export function isXmasAdultSeason(d = new Date()) {
    const key = getBerlinDateKey(d);
    return key >= '2026-11-29' && key <= '2026-12-28';
}

export function normalizeLobbyMode(mode, d = new Date()) {
    const clean = String(mode || '').trim().toLowerCase();
    if (clean === 'kids') return 'kids';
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
    return getLobbyMode(lobby) === 'kids';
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
    const isKids = currentMode === 'kids';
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
    const isKids = authoritativeMode === 'kids';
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
