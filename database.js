import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import webpush from 'web-push';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '.data');
const STORE_FILE = path.join(DATA_DIR, 'wop-store.json');

// Persistent JSON-backed in-memory data store replacing native sqlite3 for AI Studio container compatibility.
// Data is loaded from .data/wop-store.json on startup and saved automatically on mutations.
const store = {
    users: new Map(),           // email -> user record
    friends: new Map(),         // email -> Set<friendEmail>
    friendRequests: [],         // { id, fromEmail, fromName, toEmail, createdAt }
    directMessages: [],         // { id, fromEmail, fromName, toEmail, text, read, createdAt }
    invites: [],                // { id, fromEmail, fromName, toEmail, lobbyCode, createdAt }
    feedback: [],               // { id, email, name, type, text, errorCode, analysis, meta, createdAt }
    lobbies: new Map(),         // code -> { code, hostEmail, settings, state, updatedAt }
    serverSettings: new Map(),  // key -> value
    pushSubscriptions: [],      // { id, email, endpoint, p256dh, auth, createdAt }
    userReports: [],            // { id, reporterEmail, reporterName, targetEmail, targetName, reason, details, status, createdAt, resolvedAt, resolvedBy }
    banAppeals: [],             // { id, email, name, banReason, message, status, createdAt, expiresAt, resolvedAt, resolvedBy, resolution }
    appealVotes: [],            // { appealId, voterEmail, vote, voterRole, createdAt }
    adminApplications: [],      // { id, email, name, answers, status, createdAt, expiresAt, resolvedAt, resolvedBy, resolution }
    applicationVotes: [],       // { applicationId, voterEmail, vote, voterRole, createdAt }
    ipBans: new Map(),          // ip -> { ip, reason, bannedBy, relatedEmail, createdAt }
    userIpHistory: [],          // { id, email, ip, seenAt }
    seq: {
        friendRequest: 1,
        dm: 1,
        invite: 1,
        feedback: 1,
        push: 1,
        report: 1,
        appeal: 1,
        application: 1,
        ipHistory: 1
    }
};

// Mock db interface compatible with sqlite3 / better-sqlite3 signatures
export const db = {
    prepare: () => ({ get: () => null, all: () => [], run: () => ({ changes: 0 }) }),
    configure: () => {},
    serialize: (fn) => { if (typeof fn === 'function') fn(); },
    get: (sql, params, cb) => {
        const callback = typeof params === 'function' ? params : cb;
        const p = Array.isArray(params) ? params : [];
        dbGet(sql, p).then(r => callback && callback(null, r)).catch(e => callback && callback(e));
    },
    all: (sql, params, cb) => {
        const callback = typeof params === 'function' ? params : cb;
        const p = Array.isArray(params) ? params : [];
        dbAll(sql, p).then(r => callback && callback(null, r)).catch(e => callback && callback(e));
    },
    run: (sql, params, cb) => {
        const callback = typeof params === 'function' ? params : cb;
        const p = Array.isArray(params) ? params : [];
        dbRun(sql, p).then(r => callback && callback.call(r, null)).catch(e => callback && callback(e));
    }
};

export async function dbGet(sql, params = []) {
    const s = String(sql || '').trim();
    if (/SELECT\s+currentLobby\s+FROM\s+users\s+WHERE\s+email\s*=\s*\?/i.test(s)) {
        const clean = String(params[0] || '').trim().toLowerCase();
        const u = store.users.get(clean);
        return u ? { currentLobby: u.currentLobby || '' } : undefined;
    }
    return undefined;
}

export async function dbAll(_sql, _params = []) {
    return [];
}

export async function dbRun(_sql, _params = []) {
    return { lastID: 0, changes: 0 };
}

let _persistTimer = null;

function serializeStore() {
    return JSON.stringify({
        users: Array.from(store.users.entries()),
        friends: Array.from(store.friends.entries()).map(([k, set]) => [k, Array.from(set)]),
        friendRequests: store.friendRequests,
        directMessages: store.directMessages,
        invites: store.invites,
        feedback: store.feedback,
        lobbies: Array.from(store.lobbies.entries()),
        serverSettings: Array.from(store.serverSettings.entries()),
        pushSubscriptions: store.pushSubscriptions,
        userReports: store.userReports,
        banAppeals: store.banAppeals,
        appealVotes: store.appealVotes,
        adminApplications: store.adminApplications,
        applicationVotes: store.applicationVotes,
        ipBans: Array.from(store.ipBans.entries()),
        userIpHistory: store.userIpHistory,
        seq: store.seq
    });
}

function persistStoreSync() {
    try {
        if (_persistTimer) {
            clearTimeout(_persistTimer);
            _persistTimer = null;
        }
        if (!fs.existsSync(DATA_DIR)) {
            fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        const tmpFile = `${STORE_FILE}.tmp`;
        fs.writeFileSync(tmpFile, serializeStore(), 'utf8');
        fs.renameSync(tmpFile, STORE_FILE);
    } catch (err) {
        console.warn('Persistenz-Schreibwarnung:', err && err.message ? err.message : err);
    }
}

function schedulePersist(immediate = false) {
    if (immediate) {
        persistStoreSync();
        return;
    }
    if (_persistTimer) return;
    _persistTimer = setTimeout(() => {
        _persistTimer = null;
        persistStoreSync();
    }, 100);
}

function loadStoreFromDisk() {
    try {
        if (!fs.existsSync(STORE_FILE)) return false;
        const raw = fs.readFileSync(STORE_FILE, 'utf8');
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return false;

        if (Array.isArray(parsed.users)) {
            store.users = new Map(parsed.users.map(([k, v]) => [String(k).trim().toLowerCase(), v]));
        }
        if (Array.isArray(parsed.friends)) {
            store.friends = new Map(
                parsed.friends.map(([k, arr]) => [String(k).trim().toLowerCase(), new Set(Array.isArray(arr) ? arr : [])])
            );
        }
        if (Array.isArray(parsed.friendRequests)) store.friendRequests = parsed.friendRequests;
        if (Array.isArray(parsed.directMessages)) store.directMessages = parsed.directMessages;
        if (Array.isArray(parsed.invites)) store.invites = parsed.invites;
        if (Array.isArray(parsed.feedback)) store.feedback = parsed.feedback;
        if (Array.isArray(parsed.lobbies)) store.lobbies = new Map(parsed.lobbies);
        if (Array.isArray(parsed.serverSettings)) store.serverSettings = new Map(parsed.serverSettings);
        if (Array.isArray(parsed.pushSubscriptions)) store.pushSubscriptions = parsed.pushSubscriptions;
        if (Array.isArray(parsed.userReports)) store.userReports = parsed.userReports;
        if (Array.isArray(parsed.banAppeals)) store.banAppeals = parsed.banAppeals;
        if (Array.isArray(parsed.appealVotes)) store.appealVotes = parsed.appealVotes;
        if (Array.isArray(parsed.adminApplications)) store.adminApplications = parsed.adminApplications;
        if (Array.isArray(parsed.applicationVotes)) store.applicationVotes = parsed.applicationVotes;
        if (Array.isArray(parsed.ipBans)) store.ipBans = new Map(parsed.ipBans);
        if (Array.isArray(parsed.userIpHistory)) store.userIpHistory = parsed.userIpHistory;
        if (parsed.seq && typeof parsed.seq === 'object') {
            store.seq = { ...store.seq, ...parsed.seq };
        }
        return true;
    } catch (err) {
        console.warn('Persistenz-Ladewarnung:', err && err.message ? err.message : err);
        return false;
    }
}

process.on('exit', () => {
    persistStoreSync();
});

export async function initializeDatabase() {
    const loadedFromDisk = loadStoreFromDisk();
    for (const u of store.users.values()) {
        u.isOnline = 0;
        u.currentLobby = '';
    }
    const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
    const testAccounts = [
        {
            email: 'spieler@wop.test',
            name: 'TestSpieler',
            passHash: sha256('TestPassword123!'),
            role: 'user',
            coins: 500,
            xp: 120,
            avatarEmote: '😎'
        },
        {
            email: 'spieler2@wop.test',
            name: 'TestSpieler2',
            passHash: sha256('TestPassword123!'),
            role: 'user',
            coins: 500,
            xp: 80,
            avatarEmote: '🥳'
        },
        {
            email: 'master@vibe.party',
            name: 'MasterAdmin',
            passHash: sha256('MasterPassword123!'),
            role: 'master',
            coins: 1000,
            xp: 500,
            avatarEmote: '👑'
        }
    ];
    let seeded = false;
    for (const acc of testAccounts) {
        if (!store.users.has(acc.email)) {
            await createUser({
                email: acc.email,
                name: acc.name,
                passHash: acc.passHash,
                role: acc.role,
                emailVerified: 1
            });
            const raw = store.users.get(acc.email);
            if (raw) {
                raw.coins = acc.coins;
                raw.xp = acc.xp;
                raw.avatarEmote = acc.avatarEmote;
            }
            seeded = true;
        }
    }
    if (!loadedFromDisk || seeded) {
        if (!store.friends.has('spieler@wop.test') && !store.friends.has('spieler2@wop.test')) {
            await addFriendPair('spieler@wop.test', 'spieler2@wop.test');
        }
    }
    persistStoreSync();
    console.log(`✅ Persistente In-Memory-Datenbank initialisiert (${store.users.size} Konten geladen).`);
}

// ==============================================================================
// User Management
// ==============================================================================

function formatUser(row) {
    if (!row) return null;
    const cleanEmail = String(row.email).trim().toLowerCase();
    const friendSet = store.friends.get(cleanEmail);
    const friends = friendSet ? Array.from(friendSet) : [];
    const presenceStatus = normalizePresenceStatus(row.presenceStatus);
    return {
        ...row,
        friends,
        items: Array.isArray(row.items) ? [...row.items] : parseJsonArray(row.items),
        themes: Array.isArray(row.themes) ? [...row.themes] : parseJsonArray(row.themes),
        badges: Array.isArray(row.badges) ? [...row.badges] : parseJsonArray(row.badges),
        emotes: Array.isArray(row.emotes) ? [...row.emotes] : parseJsonArray(row.emotes),
        isOnline: Boolean(row.isOnline),
        presenceStatus,
        emailVerified: row.emailVerified === undefined || row.emailVerified === null ? true : Boolean(row.emailVerified),
        banned: Boolean(row.banned),
        warnCount: Number(row.warnCount) || 0,
        lastIp: row.lastIp || '',
        banReason: row.banReason || '',
        bannedAt: row.bannedAt || '',
        bannedBy: row.bannedBy || '',
        warnNotes: row.warnNotes || '[]'
    };
}

export async function getUserByEmail(email) {
    if (!email) return null;
    const cleanEmail = String(email).trim().toLowerCase();
    const row = store.users.get(cleanEmail);
    return formatUser(row);
}

export async function getUsersByEmailOrName(identifier) {
    if (!identifier) return [];
    const clean = String(identifier).trim().toLowerCase();
    if (!clean) return [];
    const direct = store.users.get(clean);
    if (direct) return [formatUser(direct)];
    if (!clean.includes('@')) {
        const matches = [];
        for (const row of store.users.values()) {
            if (String(row.name || '').trim().toLowerCase() === clean) {
                matches.push(formatUser(row));
            }
        }
        return matches;
    }
    return [];
}

export async function getUserByEmailOrName(identifier) {
    const matches = await getUsersByEmailOrName(identifier);
    return matches.length === 1 ? matches[0] : null;
}

/** @param {string|null|undefined} value */
export function normalizePresenceStatus(value) {
    const v = String(value || 'online').toLowerCase().trim();
    if (v === 'away' || v === 'abwesend' || v === 'idle') return 'away';
    if (v === 'dnd' || v === 'do_not_disturb' || v === 'bitte_nicht_stören' || v === 'bitte nicht stören') return 'dnd';
    if (v === 'offline' || v === 'invisible') return 'offline';
    return 'online';
}

export async function createUser({ email, name, passHash, role = 'user', emailVerified = 1, verificationCode = '', verificationExpires = '' }) {
    const cleanEmail = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    const verified = emailVerified ? 1 : 0;
    const userRow = {
        email: cleanEmail,
        name: String(name || '').trim(),
        passHash,
        role,
        xp: 0,
        coins: 50,
        monthlyCoins: 0,
        monthlyCoinsMonth: '',
        bestMonthlyCoins: 0,
        bestMonthlyMonth: '',
        streak: 0,
        gameStreak: 0,
        accessory: '',
        avatarEmote: '😊',
        items: '[]',
        themes: '[]',
        badges: '[]',
        emotes: '[]',
        truthCount: 0,
        dareCount: 0,
        jokerSkip: 0,
        jokerForce: 0,
        jokersUsedSkip: 0,
        jokersUsedForce: 0,
        lastLoginDate: '',
        theme: 'theme-default',
        isOnline: 0,
        currentLobby: '',
        presenceStatus: 'online',
        totalPlaySeconds: 0,
        playSessionCount: 0,
        emailVerified: verified,
        verificationCode: verificationCode || '',
        verificationExpires: verificationExpires || '',
        lastIp: '',
        banned: 0,
        banReason: '',
        bannedAt: '',
        bannedBy: '',
        warnCount: 0,
        warnNotes: '[]',
        adventClaimDate: '',
        resetCode: '',
        resetExpires: '',
        resetAttempts: 0,
        lastActive: now,
        createdAt: now,
        updatedAt: now
    };
    store.users.set(cleanEmail, userRow);
    schedulePersist(true);
    return getUserByEmail(cleanEmail);
}

export function generateVerificationCode() {
    return String(Math.floor(100000 + Math.random() * 900000));
}

export async function setVerificationCode(email, code, expiresIso) {
    const cleanEmail = String(email).trim().toLowerCase();
    const u = store.users.get(cleanEmail);
    if (!u) return;
    u.verificationCode = code;
    u.verificationExpires = expiresIso;
    u.updatedAt = new Date().toISOString();
    schedulePersist(true);
}

export async function markEmailVerified(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    const u = store.users.get(cleanEmail);
    if (u) {
        u.emailVerified = 1;
        u.verificationCode = '';
        u.verificationExpires = '';
        u.updatedAt = new Date().toISOString();
        schedulePersist(true);
    }
    return getUserByEmail(cleanEmail);
}

export async function updateUnverifiedRegistration(email, { name, passHash, verificationCode = '', verificationExpires = '' }) {
    const cleanEmail = String(email).trim().toLowerCase();
    const u = store.users.get(cleanEmail);
    if (u && !u.emailVerified) {
        u.name = String(name || '').trim();
        u.passHash = passHash;
        u.verificationCode = verificationCode || '';
        u.verificationExpires = verificationExpires || '';
        u.updatedAt = new Date().toISOString();
        schedulePersist(true);
    }
    return getUserByEmail(cleanEmail);
}

export async function updateUserProfile(email, data) {
    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await getUserByEmail(cleanEmail);
    const raw = store.users.get(cleanEmail);
    if (!existing || !raw) return null;

    if (Array.isArray(data.friendsToAdd)) {
        for (const f of data.friendsToAdd) {
            await addFriendPair(cleanEmail, f);
        }
    }
    if (Array.isArray(data.friendsToRemove)) {
        for (const f of data.friendsToRemove) {
            await removeFriendPair(cleanEmail, f);
        }
    }

    const now = new Date().toISOString();
    raw.name = data.name !== undefined ? data.name : existing.name;
    raw.passHash = data.passHash !== undefined ? data.passHash : existing.passHash;
    raw.role = data.role !== undefined ? data.role : existing.role;
    raw.xp = data.xp !== undefined ? Number(data.xp) : existing.xp;
    raw.coins = data.coins !== undefined ? Number(data.coins) : existing.coins;
    raw.monthlyCoins = data.monthlyCoins !== undefined ? Number(data.monthlyCoins) : existing.monthlyCoins;
    raw.monthlyCoinsMonth = data.monthlyCoinsMonth !== undefined ? data.monthlyCoinsMonth : existing.monthlyCoinsMonth;
    raw.bestMonthlyCoins = data.bestMonthlyCoins !== undefined ? Number(data.bestMonthlyCoins) : (Number(existing.bestMonthlyCoins) || 0);
    raw.bestMonthlyMonth = data.bestMonthlyMonth !== undefined ? String(data.bestMonthlyMonth || '') : (existing.bestMonthlyMonth || '');
    raw.streak = data.streak !== undefined ? Number(data.streak) : existing.streak;
    raw.gameStreak = data.gameStreak !== undefined ? Number(data.gameStreak) : existing.gameStreak;
    raw.accessory = data.accessory !== undefined ? data.accessory : existing.accessory;
    raw.avatarEmote = data.avatarEmote !== undefined ? data.avatarEmote : existing.avatarEmote;
    raw.items = JSON.stringify(Array.isArray(data.items) ? data.items : existing.items);
    raw.themes = JSON.stringify(Array.isArray(data.themes) ? data.themes : existing.themes);
    raw.badges = JSON.stringify(Array.isArray(data.badges) ? data.badges : existing.badges);
    raw.emotes = JSON.stringify(Array.isArray(data.emotes) ? data.emotes : existing.emotes);
    raw.truthCount = data.truthCount !== undefined ? Number(data.truthCount) : existing.truthCount;
    raw.dareCount = data.dareCount !== undefined ? Number(data.dareCount) : existing.dareCount;
    raw.jokerSkip = data.jokerSkip !== undefined ? Number(data.jokerSkip) : existing.jokerSkip;
    raw.jokerForce = data.jokerForce !== undefined ? Number(data.jokerForce) : existing.jokerForce;
    raw.jokersUsedSkip = data.jokersUsedSkip !== undefined ? Number(data.jokersUsedSkip) : existing.jokersUsedSkip;
    raw.jokersUsedForce = data.jokersUsedForce !== undefined ? Number(data.jokersUsedForce) : existing.jokersUsedForce;
    raw.lastLoginDate = data.lastLoginDate !== undefined ? data.lastLoginDate : existing.lastLoginDate;
    raw.theme = data.theme !== undefined ? data.theme : existing.theme;
    raw.isOnline = data.isOnline !== undefined ? (data.isOnline ? 1 : 0) : (existing.isOnline ? 1 : 0);
    raw.currentLobby = data.currentLobby !== undefined ? data.currentLobby : existing.currentLobby;
    raw.presenceStatus = data.presenceStatus !== undefined
        ? normalizePresenceStatus(data.presenceStatus)
        : normalizePresenceStatus(existing.presenceStatus);
    raw.totalPlaySeconds = data.totalPlaySeconds !== undefined
        ? Math.max(0, Number(data.totalPlaySeconds) || 0)
        : Math.max(0, Number(existing.totalPlaySeconds) || 0);
    raw.playSessionCount = data.playSessionCount !== undefined
        ? Math.max(0, Number(data.playSessionCount) || 0)
        : Math.max(0, Number(existing.playSessionCount) || 0);
    raw.lastActive = now;
    raw.updatedAt = now;
    schedulePersist(false);

    return getUserByEmail(cleanEmail);
}

export async function setOnlineStatus(email, isOnline, currentLobby = null, presenceStatus = null) {
    if (!email) return;
    const cleanEmail = String(email).trim().toLowerCase();
    const u = store.users.get(cleanEmail);
    if (!u) return;
    const now = new Date().toISOString();
    u.isOnline = isOnline ? 1 : 0;
    u.lastActive = now;
    if (currentLobby !== null && currentLobby !== undefined) {
        u.currentLobby = currentLobby;
    }
    if (presenceStatus !== null && presenceStatus !== undefined) {
        u.presenceStatus = normalizePresenceStatus(presenceStatus);
    }
}

export async function setPresenceStatus(email, presenceStatus) {
    if (!email) return null;
    const cleanEmail = String(email).trim().toLowerCase();
    const u = store.users.get(cleanEmail);
    if (!u) return null;
    const status = normalizePresenceStatus(presenceStatus);
    u.presenceStatus = status;
    u.isOnline = status === 'offline' ? 0 : 1;
    u.lastActive = new Date().toISOString();
    return getUserByEmail(cleanEmail);
}

export async function setUserCurrentLobby(email, lobbyCode = '') {
    if (!email) return;
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanCode = String(lobbyCode || '').trim().toLowerCase();
    const u = store.users.get(cleanEmail);
    if (u) u.currentLobby = cleanCode;
}

export async function clearLobbyForUsers(lobbyCode) {
    if (!lobbyCode) return;
    const cleanCode = String(lobbyCode || '').trim().toLowerCase();
    for (const u of store.users.values()) {
        if (u.currentLobby === cleanCode) u.currentLobby = '';
    }
}

export async function searchUsers(query, limit = 40) {
    const q = String(query || '').trim().toLowerCase();
    const all = Array.from(store.users.values());
    const filtered = q
        ? all.filter(r => r.email.includes(q) || String(r.name || '').toLowerCase().includes(q))
        : all;
    return filtered.slice(0, limit).map(r => ({
        email: r.email,
        name: r.name,
        role: r.role,
        isOnline: Boolean(r.isOnline),
        avatarEmote: r.avatarEmote,
        presenceStatus: normalizePresenceStatus(r.presenceStatus)
    }));
}

export async function getAllUsers() {
    const rows = Array.from(store.users.values()).sort((a, b) =>
        String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );
    return rows.map(r => ({
        email: r.email,
        name: r.name,
        role: r.role,
        emailVerified: Boolean(r.emailVerified),
        xp: r.xp,
        coins: r.coins,
        monthlyCoins: r.monthlyCoins,
        monthlyCoinsMonth: r.monthlyCoinsMonth,
        streak: r.streak,
        truthCount: r.truthCount,
        dareCount: r.dareCount,
        accessory: r.accessory,
        avatarEmote: r.avatarEmote,
        isOnline: Boolean(r.isOnline),
        currentLobby: r.currentLobby,
        lastActive: r.lastActive,
        createdAt: r.createdAt,
        presenceStatus: normalizePresenceStatus(r.presenceStatus),
        lastIp: r.lastIp,
        banned: r.banned,
        banReason: r.banReason,
        bannedAt: r.bannedAt,
        bannedBy: r.bannedBy,
        warnCount: r.warnCount,
        warnNotes: r.warnNotes
    }));
}

export async function getLeaderboardUsers() {
    return Array.from(store.users.values()).map(r => ({
        email: r.email,
        name: r.name,
        xp: Number(r.xp) || 0,
        coins: Number(r.coins) || 0,
        monthlyCoins: Number(r.monthlyCoins) || 0,
        monthlyCoinsMonth: r.monthlyCoinsMonth || '',
        bestMonthlyCoins: Number(r.bestMonthlyCoins) || 0,
        bestMonthlyMonth: r.bestMonthlyMonth || '',
        streak: Number(r.streak) || 0,
        accessory: r.accessory || '',
        avatarEmote: r.avatarEmote || '😊'
    }));
}

export async function updateUserRole(email, newRole) {
    const cleanEmail = String(email).trim().toLowerCase();
    const role = String(newRole || 'user').trim().toLowerCase();
    const u = store.users.get(cleanEmail);
    if (u) {
        u.role = role;
        u.updatedAt = new Date().toISOString();
        schedulePersist(true);
    }
}

export async function updateUserPassword(email, newPassHash) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const hash = String(newPassHash || '').trim();
    if (!cleanEmail || !hash) return null;
    const u = store.users.get(cleanEmail);
    if (u) {
        u.passHash = hash;
        u.updatedAt = new Date().toISOString();
        schedulePersist(true);
    }
    return getUserByEmail(cleanEmail);
}

export async function setPasswordResetCode(email, codeHash, expiresIso) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !codeHash) return;
    const u = store.users.get(cleanEmail);
    if (u) {
        u.resetCode = String(codeHash);
        u.resetExpires = String(expiresIso || '');
        u.resetAttempts = 0;
        u.updatedAt = new Date().toISOString();
        schedulePersist(false);
    }
}

export async function incrementPasswordResetAttempts(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return 0;
    const u = store.users.get(cleanEmail);
    if (!u) return 0;
    const now = new Date().toISOString();
    u.resetAttempts = (Number(u.resetAttempts) || 0) + 1;
    u.updatedAt = now;
    if (u.resetAttempts >= 5) {
        u.resetCode = '';
        u.resetExpires = '';
    }
    schedulePersist(false);
    return u.resetAttempts;
}

export async function clearPasswordResetCode(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return;
    const u = store.users.get(cleanEmail);
    if (u) {
        u.resetCode = '';
        u.resetExpires = '';
        u.resetAttempts = 0;
        u.updatedAt = new Date().toISOString();
        schedulePersist(false);
    }
}

export async function completePasswordReset(email, newPassHash) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const hash = String(newPassHash || '').trim();
    if (!cleanEmail || !hash) return null;
    const u = store.users.get(cleanEmail);
    if (u) {
        u.passHash = hash;
        u.emailVerified = 1;
        u.verificationCode = '';
        u.verificationExpires = '';
        u.resetCode = '';
        u.resetExpires = '';
        u.resetAttempts = 0;
        u.updatedAt = new Date().toISOString();
        schedulePersist(true);
    }
    return getUserByEmail(cleanEmail);
}

export async function deleteUser(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    store.users.delete(cleanEmail);
    store.friends.delete(cleanEmail);
    for (const set of store.friends.values()) {
        set.delete(cleanEmail);
    }
    store.friendRequests = store.friendRequests.filter(r => r.fromEmail !== cleanEmail && r.toEmail !== cleanEmail);
    store.directMessages = store.directMessages.filter(m => m.fromEmail !== cleanEmail && m.toEmail !== cleanEmail);
    store.invites = store.invites.filter(i => i.fromEmail !== cleanEmail && i.toEmail !== cleanEmail);
    store.feedback = store.feedback.filter(f => f.email !== cleanEmail);
    store.pushSubscriptions = store.pushSubscriptions.filter(p => p.email !== cleanEmail);
    for (const [code, l] of store.lobbies.entries()) {
        if (l.hostEmail === cleanEmail) store.lobbies.delete(code);
    }
    store.userIpHistory = store.userIpHistory.filter(h => h.email !== cleanEmail);
    schedulePersist(true);
}

// ==============================================================================
// Friends & Social
// ==============================================================================

export async function getFriends(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    const friendSet = store.friends.get(cleanEmail);
    if (!friendSet) return [];
    const out = [];
    for (const fEmail of friendSet) {
        const u = store.users.get(fEmail);
        if (u) {
            out.push({
                email: u.email,
                name: u.name,
                role: u.role,
                isOnline: Boolean(u.isOnline),
                currentLobby: u.currentLobby,
                avatarEmote: u.avatarEmote,
                presenceStatus: normalizePresenceStatus(u.presenceStatus),
                lastActive: u.lastActive
            });
        }
    }
    return out;
}

export async function addFriendPair(email1, email2) {
    const e1 = String(email1 || '').trim().toLowerCase();
    const e2 = String(email2 || '').trim().toLowerCase();
    if (!e1 || !e2 || e1 === e2) return;
    if (!store.friends.has(e1)) store.friends.set(e1, new Set());
    if (!store.friends.has(e2)) store.friends.set(e2, new Set());
    store.friends.get(e1).add(e2);
    store.friends.get(e2).add(e1);
    schedulePersist(false);
}

export async function removeFriendPair(email1, email2) {
    const e1 = String(email1 || '').trim().toLowerCase();
    const e2 = String(email2 || '').trim().toLowerCase();
    if (!e1 || !e2) return;
    store.friends.get(e1)?.delete(e2);
    store.friends.get(e2)?.delete(e1);
    schedulePersist(false);
}

export async function createFriendRequest(fromEmail, fromName, toEmail) {
    const fEmail = String(fromEmail).trim().toLowerCase();
    const tEmail = String(toEmail).trim().toLowerCase();
    if (fEmail === tEmail) return null;

    if (store.friends.get(fEmail)?.has(tEmail)) {
        return { alreadyFriends: true };
    }

    const existing = store.friendRequests.find(r => r.fromEmail === fEmail && r.toEmail === tEmail);
    if (existing) return existing;

    const req = {
        id: store.seq.friendRequest++,
        fromEmail: fEmail,
        fromName: fromName || '',
        toEmail: tEmail,
        createdAt: new Date().toISOString()
    };
    store.friendRequests.push(req);
    schedulePersist(false);
    return { id: req.id, fromEmail: fEmail, fromName, toEmail: tEmail };
}

export async function getFriendRequests(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    return store.friendRequests
        .filter(r => r.toEmail === cleanEmail)
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function deleteFriendRequest(id) {
    const numId = Number(id);
    store.friendRequests = store.friendRequests.filter(r => r.id !== numId);
    schedulePersist(false);
}

// ==============================================================================
// Direct Messages
// ==============================================================================

export async function saveDirectMessage(fromEmail, fromName, toEmail, text) {
    const fEmail = String(fromEmail).trim().toLowerCase();
    const tEmail = String(toEmail).trim().toLowerCase();
    const msg = {
        id: store.seq.dm++,
        fromEmail: fEmail,
        fromName: fromName || '',
        toEmail: tEmail,
        text,
        read: 0,
        createdAt: new Date().toISOString()
    };
    store.directMessages.push(msg);
    return { ...msg };
}

export async function getDirectMessages(me, other, limit = 50) {
    const m = String(me).trim().toLowerCase();
    const o = String(other).trim().toLowerCase();
    const lim = Math.max(1, Math.min(parseInt(limit, 10) || 50, 500));
    const matches = store.directMessages.filter(
        msg => (msg.fromEmail === m && msg.toEmail === o) || (msg.fromEmail === o && msg.toEmail === m)
    );
    return matches.slice(-lim).map(msg => ({ ...msg }));
}

export async function markDirectMessagesRead(me, other) {
    const m = String(me).trim().toLowerCase();
    const o = String(other).trim().toLowerCase();
    for (const msg of store.directMessages) {
        if (msg.toEmail === m && msg.fromEmail === o) {
            msg.read = 1;
        }
    }
}

export async function getUnreadDmCount(email) {
    const m = String(email).trim().toLowerCase();
    return store.directMessages.filter(msg => msg.toEmail === m && msg.read === 0).length;
}

export async function getDmConversations(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return [];
    const byOther = new Map();
    for (const m of store.directMessages) {
        if (m.fromEmail !== cleanEmail && m.toEmail !== cleanEmail) continue;
        const otherEmail = m.fromEmail === cleanEmail ? m.toEmail : m.fromEmail;
        const prev = byOther.get(otherEmail);
        if (!prev || m.id > prev.id) {
            byOther.set(otherEmail, m);
        }
    }
    const out = [];
    for (const [otherEmail, m] of byOther.entries()) {
        const u = store.users.get(otherEmail);
        const unreadCount = store.directMessages.filter(
            dm => dm.toEmail === cleanEmail && dm.fromEmail === otherEmail && dm.read === 0
        ).length;
        out.push({
            ...m,
            partnerName: u?.name || null,
            partnerAvatar: u?.avatarEmote || null,
            partnerOnline: Boolean(u?.isOnline),
            otherEmail,
            unreadCount
        });
    }
    return out.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

// ==============================================================================
// Game Invites
// ==============================================================================

export async function createInvite(fromEmail, fromName, toEmail, lobbyCode) {
    const fEmail = String(fromEmail).trim().toLowerCase();
    const tEmail = String(toEmail).trim().toLowerCase();
    const code = String(lobbyCode).trim().toUpperCase();
    const inv = {
        id: store.seq.invite++,
        fromEmail: fEmail,
        fromName: fromName || '',
        toEmail: tEmail,
        lobbyCode: code,
        createdAt: new Date().toISOString()
    };
    store.invites.push(inv);
    return { id: inv.id, fromEmail: fEmail, fromName, toEmail: tEmail, lobbyCode: code };
}

export async function getInvites(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    return store.invites
        .filter(i => i.toEmail === cleanEmail)
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function deleteInvite(id) {
    const numId = Number(id);
    store.invites = store.invites.filter(i => i.id !== numId);
}

// ==============================================================================
// Feedback
// ==============================================================================

export async function saveFeedback(email, name, type, text, extra = {}) {
    const errorCode = extra.errorCode || '';
    const analysis = extra.analysis || '';
    const meta = typeof extra.meta === 'string' ? extra.meta : JSON.stringify(extra.meta || {});
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanType = type || 'general';

    if (String(cleanType).toLowerCase() === 'rating') {
        const existing = store.feedback.find(
            f => String(f.email).toLowerCase() === cleanEmail && String(f.type).toLowerCase() === 'rating'
        );
        if (existing) {
            const err = new Error('ALREADY_RATED');
            err.code = 'ALREADY_RATED';
            throw err;
        }
    }

    const item = {
        id: store.seq.feedback++,
        email: cleanEmail,
        name: name || '',
        type: cleanType,
        text,
        errorCode,
        analysis,
        meta,
        createdAt: new Date().toISOString()
    };
    store.feedback.push(item);
    schedulePersist(false);
    return { id: item.id, success: true, errorCode };
}

export async function getAllFeedback() {
    return [...store.feedback].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function deleteFeedback(id) {
    const numId = Number(id);
    store.feedback = store.feedback.filter(f => f.id !== numId);
    schedulePersist(false);
}

export async function getRatingSummary() {
    const rows = store.feedback.filter(f => String(f.type).toLowerCase() === 'rating');
    let sum = 0;
    let count = 0;
    for (const row of rows) {
        let stars = 0;
        try {
            const meta = typeof row.meta === 'string' ? JSON.parse(row.meta || '{}') : (row.meta || {});
            stars = Number(meta.rating) || 0;
        } catch (_) {}
        if (!stars && row.analysis && String(row.analysis).startsWith('rating=')) {
            stars = Number(String(row.analysis).replace('rating=', '')) || 0;
        }
        if (!stars && row.text) {
            const m = String(row.text).match(/(\d)\s*\/\s*5/);
            if (m) stars = Number(m[1]) || 0;
        }
        stars = Math.max(0, Math.min(5, stars));
        if (stars > 0) {
            sum += stars;
            count += 1;
        }
    }
    const average = count ? Math.round((sum / count) * 100) / 100 : 0;
    return { average, count, sum };
}

export async function hasUserRated(email) {
    const clean = String(email || '').trim().toLowerCase();
    if (!clean) return false;
    return store.feedback.some(
        f => String(f.email).toLowerCase() === clean && String(f.type).toLowerCase() === 'rating'
    );
}

// ==============================================================================
// Lobby State Storage
// ==============================================================================

export async function saveLobbyState(code, hostEmail, settings = {}, state = {}) {
    const cleanCode = String(code).trim().toLowerCase();
    const now = new Date().toISOString();
    store.lobbies.set(cleanCode, {
        code: cleanCode,
        hostEmail,
        settings: JSON.stringify(settings),
        state: JSON.stringify(state),
        updatedAt: now
    });
}

export async function getLobbyState(code) {
    const cleanCode = String(code).trim().toLowerCase();
    const row = store.lobbies.get(cleanCode);
    if (!row) return null;
    return {
        code: row.code,
        hostEmail: row.hostEmail,
        settings: safeJsonParse(row.settings, {}),
        state: safeJsonParse(row.state, {}),
        updatedAt: row.updatedAt
    };
}

export async function deleteLobbyState(code) {
    const cleanCode = String(code).trim().toLowerCase();
    store.lobbies.delete(cleanCode);
}

// ==============================================================================
// Web Push Notifications & VAPID Management
// ==============================================================================

export async function getOrInitVapidKeys() {
    const pub = store.serverSettings.get('vapid_public_key');
    const priv = store.serverSettings.get('vapid_private_key');
    if (pub && priv) {
        return { publicKey: pub, privateKey: priv };
    }
    const newKeys = webpush.generateVAPIDKeys();
    store.serverSettings.set('vapid_public_key', newKeys.publicKey);
    store.serverSettings.set('vapid_private_key', newKeys.privateKey);
    schedulePersist(true);
    return newKeys;
}

export async function savePushSubscription(email, subscription) {
    if (!email || !subscription || !subscription.endpoint) return;
    const cleanEmail = String(email).trim().toLowerCase();
    const endpoint = subscription.endpoint;
    const keys = subscription.keys || {};
    const p256dh = keys.p256dh || '';
    const auth = keys.auth || '';
    const existing = store.pushSubscriptions.find(s => s.endpoint === endpoint);
    if (existing) {
        existing.email = cleanEmail;
        existing.p256dh = p256dh;
        existing.auth = auth;
    } else {
        store.pushSubscriptions.push({
            id: store.seq.push++,
            email: cleanEmail,
            endpoint,
            p256dh,
            auth,
            createdAt: new Date().toISOString()
        });
    }
}

export async function deletePushSubscription(endpoint) {
    if (!endpoint) return;
    store.pushSubscriptions = store.pushSubscriptions.filter(s => s.endpoint !== endpoint);
}

export async function getPushSubscriptionsForUser(email) {
    if (!email) return [];
    const cleanEmail = String(email).trim().toLowerCase();
    return store.pushSubscriptions.filter(s => s.email === cleanEmail);
}

export async function sendWebPushNotification(email, payload) {
    if (!email) return;
    const subs = await getPushSubscriptionsForUser(email);
    if (!subs || !subs.length) return;
    const jsonPayload = JSON.stringify(payload);
    for (const sub of subs) {
        const pushSubscription = {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth }
        };
        try {
            await webpush.sendNotification(pushSubscription, jsonPayload);
        } catch (err) {
            if (err.statusCode === 410 || err.statusCode === 404) {
                await deletePushSubscription(sub.endpoint);
            } else {
                console.warn('WebPush Zustellwarnung:', sub.endpoint, err.message);
            }
        }
    }
}

// ==============================================================================
// Utility Functions
// ==============================================================================

function parseJsonArray(val) {
    if (!val) return [];
    try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function safeJsonParse(val, fallback = {}) {
    if (!val) return fallback;
    try {
        return JSON.parse(val);
    } catch {
        return fallback;
    }
}

// ==============================================================================
// BAN / WARN / IP TRACKING
// ==============================================================================

export async function updateUserLastIp(email, ip) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanIp = String(ip || '').trim().slice(0, 64);
    if (!cleanEmail || !cleanIp) return;
    const now = new Date().toISOString();
    const u = store.users.get(cleanEmail);
    if (u) {
        u.lastIp = cleanIp;
        u.updatedAt = now;
    }
    store.userIpHistory.push({ id: store.seq.ipHistory++, email: cleanEmail, ip: cleanIp, seenAt: now });
    const cutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
    store.userIpHistory = store.userIpHistory.filter(h => h.seenAt >= cutoff);
}

export async function getUserIpHistory(email, days = 14) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return [];
    const cutoff = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000).toISOString();
    store.userIpHistory = store.userIpHistory.filter(h => h.seenAt >= cutoff);
    return store.userIpHistory
        .filter(h => h.email === cleanEmail && h.seenAt >= cutoff)
        .sort((a, b) => String(b.seenAt).localeCompare(String(a.seenAt)))
        .map(h => ({ ip: h.ip, seenAt: h.seenAt }));
}

export async function getEmailsForIp(ip, days = 14) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return [];
    const cutoff = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000).toISOString();
    const emails = new Set(
        store.userIpHistory
            .filter(h => h.ip === cleanIp && h.seenAt >= cutoff)
            .map(h => h.email)
    );
    return Array.from(emails);
}

export async function purgeOldIpHistory(days = 14) {
    const cutoff = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000).toISOString();
    const before = store.userIpHistory.length;
    store.userIpHistory = store.userIpHistory.filter(h => h.seenAt >= cutoff);
    return { changes: before - store.userIpHistory.length };
}

export async function isIpBanned(ip) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return null;
    return store.ipBans.get(cleanIp) || null;
}

export async function banIp(ip, reason, bannedBy, relatedEmail) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return;
    store.ipBans.set(cleanIp, {
        ip: cleanIp,
        reason: String(reason || '').slice(0, 500),
        bannedBy: String(bannedBy || '').toLowerCase(),
        relatedEmail: String(relatedEmail || '').toLowerCase(),
        createdAt: new Date().toISOString()
    });
}

export async function unbanIp(ip) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return;
    store.ipBans.delete(cleanIp);
}

export async function banUser(email, reason, bannedBy, alsoBanIp = true) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const now = new Date().toISOString();
    const u = store.users.get(cleanEmail);
    if (!u) return null;
    u.banned = 1;
    u.banReason = String(reason || '').slice(0, 500);
    u.bannedAt = now;
    u.bannedBy = String(bannedBy || '').toLowerCase();
    u.updatedAt = now;
    if (alsoBanIp && u.lastIp) {
        await banIp(u.lastIp, reason, bannedBy, cleanEmail);
    }
    schedulePersist(true);
    return getUserByEmail(cleanEmail);
}

export async function unbanUser(email, alsoUnbanIp = true) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const u = store.users.get(cleanEmail);
    if (!u) return null;
    u.banned = 0;
    u.banReason = '';
    u.bannedAt = '';
    u.bannedBy = '';
    u.updatedAt = new Date().toISOString();
    if (alsoUnbanIp && u.lastIp) {
        await unbanIp(u.lastIp);
    }
    schedulePersist(true);
    return getUserByEmail(cleanEmail);
}

export async function warnUser(email, note, warnedBy) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const u = store.users.get(cleanEmail);
    if (!u) return null;
    let notes = [];
    try {
        notes = typeof u.warnNotes === 'string' ? JSON.parse(u.warnNotes || '[]') : (u.warnNotes || []);
        if (!Array.isArray(notes)) notes = [];
    } catch (_) { notes = []; }
    notes.push({
        note: String(note || '').slice(0, 500),
        by: String(warnedBy || '').toLowerCase(),
        at: new Date().toISOString()
    });
    if (notes.length > 50) notes = notes.slice(-50);
    u.warnCount = notes.length;
    u.warnNotes = JSON.stringify(notes);
    u.updatedAt = new Date().toISOString();
    schedulePersist(true);
    return getUserByEmail(cleanEmail);
}

export async function getUsersByIp(ip) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return [];
    return Array.from(store.users.values())
        .filter(u => u.lastIp === cleanIp)
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
        .map(u => ({
            email: u.email,
            name: u.name,
            role: u.role,
            banned: u.banned,
            banReason: u.banReason,
            warnCount: u.warnCount,
            lastIp: u.lastIp,
            createdAt: u.createdAt,
            lastActive: u.lastActive
        }));
}

export async function getIpBanList() {
    return Array.from(store.ipBans.values()).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function claimAdventReward(email, dayKey) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const key = String(dayKey || '').trim();
    if (!cleanEmail || !key) return { ok: false, error: 'invalid' };
    const u = store.users.get(cleanEmail);
    if (!u) return { ok: false, error: 'not_found' };
    if (u.banned) return { ok: false, error: 'banned' };
    const already = String(u.adventClaimDate || '').trim();
    if (already === key) {
        return { ok: false, error: 'already_claimed', xp: Number(u.xp) || 0, adventClaimDate: already };
    }
    const xpGain = 20;
    const newXp = (Number(u.xp) || 0) + xpGain;
    u.xp = newXp;
    u.adventClaimDate = key;
    u.updatedAt = new Date().toISOString();
    return { ok: true, xpGain, xp: newXp, adventClaimDate: key };
}

export async function grantUserXp(email, amount) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const delta = Math.trunc(Number(amount));
    if (!cleanEmail || !Number.isFinite(delta) || delta === 0) {
        return { ok: false, error: 'invalid' };
    }
    if (Math.abs(delta) > 100000) {
        return { ok: false, error: 'amount_too_large' };
    }
    const u = store.users.get(cleanEmail);
    if (!u) return { ok: false, error: 'not_found' };
    const prevXp = Math.max(0, Number(u.xp) || 0);
    const newXp = Math.max(0, prevXp + delta);
    u.xp = newXp;
    u.updatedAt = new Date().toISOString();
    return {
        ok: true,
        email: cleanEmail,
        xpGain: newXp - prevXp,
        xp: newXp,
        previousXp: prevXp
    };
}

// --- User reports ---
export async function createUserReport({ reporterEmail, reporterName, targetEmail, targetName, reason, details }) {
    const reporter = String(reporterEmail || '').trim().toLowerCase();
    const target = String(targetEmail || '').trim().toLowerCase();
    if (!reporter || !target || !reason) return { ok: false, error: 'invalid' };
    if (reporter === target) return { ok: false, error: 'self' };
    const openCount = store.userReports.filter(r => r.reporterEmail === reporter && r.status === 'open').length;
    if (openCount >= 5) return { ok: false, error: 'limit' };
    const dup = store.userReports.find(r => r.reporterEmail === reporter && r.targetEmail === target && r.status === 'open');
    if (dup) return { ok: false, error: 'duplicate' };
    const id = store.seq.report++;
    store.userReports.push({
        id,
        reporterEmail: reporter,
        reporterName: String(reporterName || '').slice(0, 80),
        targetEmail: target,
        targetName: String(targetName || '').slice(0, 80),
        reason: String(reason).slice(0, 120),
        details: String(details || '').slice(0, 1000),
        status: 'open',
        createdAt: new Date().toISOString(),
        resolvedAt: '',
        resolvedBy: ''
    });
    return { ok: true, id };
}

export async function listUserReports(status = 'open') {
    const st = String(status || 'open').toLowerCase();
    const list = st === 'all'
        ? store.userReports
        : store.userReports.filter(r => r.status === st);
    return [...list].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 200);
}

export async function resolveUserReport(id, resolvedBy, status = 'resolved') {
    const r = store.userReports.find(item => item.id === Number(id));
    if (r) {
        r.status = status;
        r.resolvedAt = new Date().toISOString();
        r.resolvedBy = String(resolvedBy || '').toLowerCase();
    }
    return true;
}

// --- Ban appeals ---
export async function createBanAppeal({ email, name, banReason, message }) {
    const clean = String(email || '').trim().toLowerCase();
    const msg = String(message || '').trim();
    if (!clean || msg.length < 10) return { ok: false, error: 'invalid' };
    const user = await getUserByEmail(clean);
    if (!user) return { ok: false, error: 'not_found' };
    if (!user.banned) return { ok: false, error: 'not_banned' };
    const existing = store.banAppeals.find(a => a.email === clean && a.status === 'open');
    if (existing) return { ok: false, error: 'already_open', id: existing.id };
    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + 24 * 60 * 60 * 1000).toISOString();
    const id = store.seq.appeal++;
    store.banAppeals.push({
        id,
        email: clean,
        name: String(name || user.name || '').slice(0, 80),
        banReason: String(banReason || user.banReason || '').slice(0, 300),
        message: msg.slice(0, 1500),
        status: 'open',
        createdAt: now,
        expiresAt,
        resolvedAt: '',
        resolvedBy: '',
        resolution: ''
    });
    return { ok: true, id, expiresAt };
}

export async function expireOpenAppeals() {
    const now = Date.now();
    let n = 0;
    for (const a of store.banAppeals) {
        if (a.status !== 'open') continue;
        let expMs = a.expiresAt ? Date.parse(a.expiresAt) : NaN;
        if (!Number.isFinite(expMs) && a.createdAt) {
            expMs = Date.parse(a.createdAt) + 24 * 60 * 60 * 1000;
        }
        if (Number.isFinite(expMs) && now >= expMs) {
            a.status = 'expired';
            a.resolvedAt = new Date().toISOString();
            a.resolvedBy = 'system';
            a.resolution = 'expired';
            n++;
        }
    }
    return n;
}

export function getAppealExpiryInfo(appeal) {
    if (!appeal) return { expired: true, expiresAt: null, remainingMs: 0 };
    let expMs = appeal.expiresAt ? Date.parse(appeal.expiresAt) : NaN;
    if (!Number.isFinite(expMs) && appeal.createdAt) {
        expMs = Date.parse(appeal.createdAt) + 24 * 60 * 60 * 1000;
    }
    if (!Number.isFinite(expMs)) return { expired: false, expiresAt: null, remainingMs: null };
    const remainingMs = Math.max(0, expMs - Date.now());
    return {
        expired: remainingMs <= 0,
        expiresAt: new Date(expMs).toISOString(),
        remainingMs
    };
}

export async function listBanAppeals(status = 'open') {
    await expireOpenAppeals();
    const st = String(status || 'open').toLowerCase();
    const appeals = (st === 'all' ? store.banAppeals : store.banAppeals.filter(a => a.status === st))
        .slice()
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
        .slice(0, 100);
    return appeals.map(a => {
        const votes = store.appealVotes.filter(v => v.appealId === a.id);
        const exp = getAppealExpiryInfo(a);
        return { ...a, votes, expiresAt: exp.expiresAt || a.expiresAt || '', remainingMs: exp.remainingMs };
    });
}

export async function getBanAppeal(id) {
    const a = store.banAppeals.find(item => item.id === Number(id));
    if (!a) return null;
    const votes = store.appealVotes.filter(v => v.appealId === a.id);
    return { ...a, votes };
}

export async function listPendingAppealsForVoter(voterEmail) {
    await expireOpenAppeals();
    const voter = String(voterEmail || '').trim().toLowerCase();
    if (!voter) return [];
    const open = store.banAppeals
        .filter(a => a.status === 'open')
        .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    const out = [];
    for (const a of open) {
        const exp = getAppealExpiryInfo(a);
        if (exp.expired) continue;
        const votes = store.appealVotes.filter(v => v.appealId === a.id);
        if (votes.some(v => v.voterEmail === voter)) continue;
        out.push({
            ...a,
            votes,
            expiresAt: exp.expiresAt || a.expiresAt || '',
            remainingMs: exp.remainingMs
        });
    }
    return out;
}

export async function voteOnBanAppeal({ appealId, voterEmail, vote, voterRole }) {
    const id = Number(appealId);
    const voter = String(voterEmail || '').trim().toLowerCase();
    const v = String(vote || '').trim().toLowerCase();
    if (!id || !voter || !['unban', 'keep'].includes(v)) return { ok: false, error: 'invalid' };
    await expireOpenAppeals();
    const raw = store.banAppeals.find(item => item.id === id);
    if (!raw) return { ok: false, error: 'not_found' };
    if (raw.status !== 'open') return { ok: false, error: 'closed', appeal: await getBanAppeal(id) };
    const exp = getAppealExpiryInfo(raw);
    if (exp.expired) {
        raw.status = 'expired';
        raw.resolvedAt = new Date().toISOString();
        raw.resolvedBy = 'system';
        raw.resolution = 'expired';
        return { ok: false, error: 'expired', appeal: await getBanAppeal(id) };
    }
    const now = new Date().toISOString();
    const existing = store.appealVotes.find(vo => vo.appealId === id && vo.voterEmail === voter);
    if (existing) {
        existing.vote = v;
        existing.voterRole = String(voterRole || '');
        existing.createdAt = now;
    } else {
        store.appealVotes.push({ appealId: id, voterEmail: voter, vote: v, voterRole: String(voterRole || ''), createdAt: now });
    }
    const updated = await getBanAppeal(id);
    let unbanW = 0, keepW = 0;
    for (const vo of (updated.votes || [])) {
        const w = String(vo.voterRole || '').toLowerCase() === 'master' ? 2 : 1;
        if (vo.vote === 'unban') unbanW += w;
        else if (vo.vote === 'keep') keepW += w;
    }
    let resolved = null;
    if (unbanW >= 2 && unbanW > keepW) resolved = 'unban';
    else if (keepW >= 2 && keepW >= unbanW) resolved = 'keep';

    if (resolved === 'unban') {
        raw.status = 'resolved_unban';
        raw.resolvedAt = now;
        raw.resolvedBy = voter;
        raw.resolution = 'unban';
        await unbanUser(raw.email, true);
        return { ok: true, resolved: 'unban', appeal: await getBanAppeal(id) };
    }
    if (resolved === 'keep') {
        raw.status = 'resolved_keep';
        raw.resolvedAt = now;
        raw.resolvedBy = voter;
        raw.resolution = 'keep';
        return { ok: true, resolved: 'keep', appeal: await getBanAppeal(id) };
    }
    return { ok: true, resolved: null, appeal: updated, weights: { unban: unbanW, keep: keepW } };
}

// ==============================================================================
// Admin Applications (Bewerbungsverfahren)
// ==============================================================================

const ADMIN_APP_DURATION_MS = 3 * 24 * 60 * 60 * 1000;

export async function createAdminApplication({ email, name, answers }) {
    const clean = String(email || '').trim().toLowerCase();
    if (!clean) return { ok: false, error: 'invalid' };
    const user = await getUserByEmail(clean);
    if (!user) return { ok: false, error: 'not_found' };
    const role = String(user.role || 'user').toLowerCase();
    if (role === 'admin' || role === 'master') return { ok: false, error: 'already_staff' };
    if (user.banned) return { ok: false, error: 'banned' };

    const existing = store.adminApplications.find(a => a.email.toLowerCase() === clean && a.status === 'open');
    if (existing) return { ok: false, error: 'already_open', id: existing.id };

    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + ADMIN_APP_DURATION_MS).toISOString();
    const answersJson = typeof answers === 'string' ? answers : JSON.stringify(answers || {});
    const id = store.seq.application++;
    store.adminApplications.push({
        id,
        email: clean,
        name: String(name || user.name || '').slice(0, 80),
        answers: answersJson.slice(0, 8000),
        status: 'open',
        createdAt: now,
        expiresAt,
        resolvedAt: '',
        resolvedBy: '',
        resolution: ''
    });
    return { ok: true, id, expiresAt };
}

export async function expireOpenApplications() {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    let n = 0;
    for (const a of store.adminApplications) {
        if (a.status !== 'open') continue;
        let expMs = a.expiresAt ? Date.parse(a.expiresAt) : NaN;
        if (!Number.isFinite(expMs) && a.createdAt) {
            expMs = Date.parse(a.createdAt) + ADMIN_APP_DURATION_MS;
        }
        if (!(Number.isFinite(expMs) && nowMs >= expMs)) continue;

        const votes = store.applicationVotes.filter(v => v.applicationId === a.id);
        let approveW = 0, rejectW = 0;
        for (const vo of votes) {
            const w = String(vo.voterRole || '').toLowerCase() === 'master' ? 2 : 1;
            if (vo.vote === 'approve') approveW += w;
            else if (vo.vote === 'reject') rejectW += w;
        }
        if (approveW > rejectW) {
            a.status = 'resolved_approve';
            a.resolvedAt = nowIso;
            a.resolvedBy = 'system';
            a.resolution = 'approve';
            try { await updateUserRole(a.email, 'admin'); } catch (_) {}
        } else {
            a.status = 'expired';
            a.resolvedAt = nowIso;
            a.resolvedBy = 'system';
            a.resolution = 'reject';
        }
        n++;
    }
    return n;
}

export function getApplicationExpiryInfo(app) {
    if (!app) return { expired: true, expiresAt: null, remainingMs: 0 };
    let expMs = app.expiresAt ? Date.parse(app.expiresAt) : NaN;
    if (!Number.isFinite(expMs) && app.createdAt) {
        expMs = Date.parse(app.createdAt) + ADMIN_APP_DURATION_MS;
    }
    if (!Number.isFinite(expMs)) return { expired: false, expiresAt: null, remainingMs: null };
    const remainingMs = Math.max(0, expMs - Date.now());
    return {
        expired: remainingMs <= 0,
        expiresAt: new Date(expMs).toISOString(),
        remainingMs
    };
}

export async function getAdminApplication(id) {
    const a = store.adminApplications.find(item => item.id === Number(id));
    if (!a) return null;
    const votes = store.applicationVotes.filter(v => v.applicationId === a.id);
    let answers = a.answers;
    try {
        if (typeof answers === 'string') answers = JSON.parse(answers || '{}');
    } catch (_) {
        answers = {};
    }
    return { ...a, answers, votes };
}

export async function listAdminApplications(status = 'open', viewerEmail = '') {
    await expireOpenApplications();
    const st = String(status || 'open').toLowerCase();
    const apps = (st === 'all' ? store.adminApplications : store.adminApplications.filter(a => a.status === st))
        .slice()
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
        .slice(0, 100);
    const staffCount = await countStaffVoters();
    const out = [];
    for (const a of apps) {
        const votes = store.applicationVotes.filter(v => v.applicationId === a.id);
        const exp = getApplicationExpiryInfo(a);
        let answers = a.answers;
        try {
            if (typeof answers === 'string') answers = JSON.parse(answers || '{}');
        } catch (_) {
            answers = {};
        }
        let approveW = 0, rejectW = 0;
        for (const vo of votes) {
            const w = String(vo.voterRole || '').toLowerCase() === 'master' ? 2 : 1;
            if (vo.vote === 'approve') approveW += w;
            else if (vo.vote === 'reject') rejectW += w;
        }
        const full = {
            ...a,
            answers,
            votes,
            expiresAt: exp.expiresAt || a.expiresAt || '',
            remainingMs: exp.remainingMs,
            staffCount,
            weights: { approve: approveW, reject: rejectW }
        };
        out.push(sanitizeApplicationForClient(full, viewerEmail));
    }
    return out;
}

export async function listPendingApplicationsForVoter(voterEmail) {
    await expireOpenApplications();
    const voter = String(voterEmail || '').trim().toLowerCase();
    if (!voter) return [];
    const open = store.adminApplications
        .filter(a => a.status === 'open')
        .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    const staffCount = await countStaffVoters();
    const out = [];
    for (const a of open) {
        const exp = getApplicationExpiryInfo(a);
        if (exp.expired) continue;
        const votes = store.applicationVotes.filter(v => v.applicationId === a.id);
        if (votes.some(v => v.voterEmail === voter)) continue;
        let answers = a.answers;
        try {
            if (typeof answers === 'string') answers = JSON.parse(answers || '{}');
        } catch (_) {
            answers = {};
        }
        let approveW = 0, rejectW = 0;
        for (const vo of votes) {
            const w = String(vo.voterRole || '').toLowerCase() === 'master' ? 2 : 1;
            if (vo.vote === 'approve') approveW += w;
            else if (vo.vote === 'reject') rejectW += w;
        }
        const full = {
            ...a,
            answers,
            votes,
            expiresAt: exp.expiresAt || a.expiresAt || '',
            remainingMs: exp.remainingMs,
            staffCount,
            weights: { approve: approveW, reject: rejectW }
        };
        out.push(sanitizeApplicationForClient(full, voter));
    }
    return out;
}

export async function countStaffVoters() {
    let count = 0;
    for (const u of store.users.values()) {
        const r = String(u.role || '').toLowerCase();
        if ((r === 'admin' || r === 'master') && !u.banned) {
            count++;
        }
    }
    return count;
}

export async function voteOnAdminApplication({ applicationId, voterEmail, vote, voterRole }) {
    const id = Number(applicationId);
    const voter = String(voterEmail || '').trim().toLowerCase();
    const v = String(vote || '').trim().toLowerCase();
    if (!id || !voter || !['approve', 'reject'].includes(v)) return { ok: false, error: 'invalid' };
    await expireOpenApplications();
    const raw = store.adminApplications.find(item => item.id === id);
    if (!raw) return { ok: false, error: 'not_found' };
    if (raw.status !== 'open') return { ok: false, error: 'closed', application: await getAdminApplication(id) };
    const exp = getApplicationExpiryInfo(raw);
    if (exp.expired) {
        raw.status = 'expired';
        raw.resolvedAt = new Date().toISOString();
        raw.resolvedBy = 'system';
        raw.resolution = 'reject';
        return { ok: false, error: 'expired', application: await getAdminApplication(id) };
    }
    const now = new Date().toISOString();
    const existing = store.applicationVotes.find(vo => vo.applicationId === id && vo.voterEmail === voter);
    if (existing) {
        existing.vote = v;
        existing.voterRole = String(voterRole || '');
        existing.createdAt = now;
    } else {
        store.applicationVotes.push({ applicationId: id, voterEmail: voter, vote: v, voterRole: String(voterRole || ''), createdAt: now });
    }
    const updated = await getAdminApplication(id);
    let approveW = 0, rejectW = 0;
    for (const vo of (updated.votes || [])) {
        const w = String(vo.voterRole || '').toLowerCase() === 'master' ? 2 : 1;
        if (vo.vote === 'approve') approveW += w;
        else if (vo.vote === 'reject') rejectW += w;
    }

    const staffCount = await countStaffVoters();
    const uniqueVoters = (updated.votes || []).length;
    const allVoted = staffCount > 0 && uniqueVoters >= staffCount;

    let resolved = null;
    if (allVoted) {
        if (approveW > rejectW) resolved = 'approve';
        else resolved = 'reject';
    }

    if (resolved === 'approve') {
        raw.status = 'resolved_approve';
        raw.resolvedAt = now;
        raw.resolvedBy = voter;
        raw.resolution = 'approve';
        await updateUserRole(raw.email, 'admin');
        return { ok: true, resolved: 'approve', application: sanitizeApplicationForClient(await getAdminApplication(id), voter), weights: { approve: approveW, reject: rejectW }, staffCount, allVoted: true };
    }
    if (resolved === 'reject') {
        raw.status = 'resolved_reject';
        raw.resolvedAt = now;
        raw.resolvedBy = voter;
        raw.resolution = 'reject';
        return { ok: true, resolved: 'reject', application: sanitizeApplicationForClient(await getAdminApplication(id), voter), weights: { approve: approveW, reject: rejectW }, staffCount, allVoted: true };
    }
    return {
        ok: true,
        resolved: null,
        application: sanitizeApplicationForClient(updated, voter),
        weights: { approve: approveW, reject: rejectW },
        allVoted,
        staffCount
    };
}

export function sanitizeApplicationForClient(app, viewerEmail = '') {
    if (!app) return app;
    const viewer = String(viewerEmail || '').trim().toLowerCase();
    const rawVotes = app.votes || [];
    let iVoted = false;
    let myVote = null;
    for (const v of rawVotes) {
        if (viewer && String(v.voterEmail || '').toLowerCase() === viewer) {
            iVoted = true;
            myVote = v.vote || null;
        }
    }
    const votesPublic = rawVotes.map((v) => ({
        vote: v.vote,
        voterRole: v.voterRole,
        createdAt: v.createdAt || null
    }));
    const { email: _email, ...rest } = app;
    return {
        ...rest,
        email: undefined,
        name: app.name || '',
        votes: votesPublic,
        iVoted,
        myVote,
        voteCount: rawVotes.length
    };
}
