import {
    textContainsProfanity,
    textContainsKidsBlockedTerms,
    passChatFilter
} from './content-filter.mjs';

export function normalizeLobbyMode(mode) {
    return String(mode || '').trim().toLowerCase() === 'kids' ? 'kids' : 'adult';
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

export function isLobbyStarted(lobby) {
    return Boolean(lobby && lobby.state && (lobby.state.started || lobby.state.gameStarted));
}

function getBlockedMessage(isKids) {
    return isKids
        ? 'Im Kinder- & Familienmodus sind nur freundliche, alkoholfreie und jugendfreie Inhalte erlaubt.'
        : 'Nachricht blockiert: Beleidigungen sind nicht erlaubt.';
}

export function isTextAllowedForPolicy(text, { isKids = false, checkProfanity = true } = {}) {
    if (!text) return true;
    if (checkProfanity && textContainsProfanity(text)) return false;
    if (isKids && textContainsKidsBlockedTerms(text)) return false;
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
    const chatFilterEnabled = (lobby && lobby.state && typeof lobby.state.chatFilterEnabled === 'boolean')
        ? lobby.state.chatFilterEnabled
        : true;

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
        if (!passChatFilter(text, { isKidsMode: isKids, chatFilterEnabled })) {
            return {
                allowed: false,
                blocked: true,
                reason: isKids ? 'kids_mode' : 'profanity',
                error: getBlockedMessage(isKids),
                data
            };
        }
        return { allowed: true, data };
    }

    if (type === 'SHOW_TASK') {
        const taskText = String(data.taskText || '');
        if (!isTextAllowedForPolicy(taskText, { isKids, checkProfanity: true })) {
            return {
                allowed: false,
                blocked: true,
                reason: isKids ? 'kids_mode' : 'profanity',
                error: getBlockedMessage(isKids),
                data
            };
        }
        return { allowed: true, data };
    }

    if (type === 'SHOW_RESULT') {
        const taskText = String(data.taskText || '');
        const resultText = String(data.resultText || '');
        if (
            !isTextAllowedForPolicy(taskText, { isKids, checkProfanity: true }) ||
            !isTextAllowedForPolicy(resultText, { isKids, checkProfanity: true })
        ) {
            return {
                allowed: false,
                blocked: true,
                reason: isKids ? 'kids_mode' : 'profanity',
                error: getBlockedMessage(isKids),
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
 * cannot overwrite kids mode to adult or persist blocked tasks, chat, or 18+/alcohol statuses.
 */
export function sanitizeLobbyStateForPolicy(lobby, incomingState) {
    if (!incomingState || typeof incomingState !== 'object') return {};
    const authoritativeMode = getLobbyMode(lobby);
    const isKids = authoritativeMode === 'kids';
    const next = {
        ...incomingState,
        lobbyMode: authoritativeMode
    };

    if (isKids) {
        if (next.playerStatuses && typeof next.playerStatuses === 'object') {
            next.playerStatuses = sanitizePlayerStatusesForPolicy(next.playerStatuses, true);
        }
        if (Array.isArray(next.chatMessages)) {
            next.chatMessages = next.chatMessages.filter((m) => {
                if (!m || !m.text) return false;
                const isSystem = String(m.sender || '').toLowerCase() === 'system';
                return isSystem || passChatFilter(String(m.text), { isKidsMode: true });
            });
        }
        if (next.currentTaskText && !isTextAllowedForPolicy(String(next.currentTaskText), { isKids: true, checkProfanity: true })) {
            next.currentTaskText = '';
        }
        if (next.currentSharedResult && typeof next.currentSharedResult === 'object') {
            const r = { ...next.currentSharedResult };
            if (r.taskText && !isTextAllowedForPolicy(String(r.taskText), { isKids: true, checkProfanity: true })) {
                r.taskText = '';
            }
            if (r.resultText && !isTextAllowedForPolicy(String(r.resultText), { isKids: true, checkProfanity: true })) {
                r.resultText = '';
            }
            next.currentSharedResult = r;
        }
    }

    return next;
}
