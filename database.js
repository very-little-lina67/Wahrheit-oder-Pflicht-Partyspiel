import sqlite3Pkg from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import webpush from 'web-push';

const sqlite3 = sqlite3Pkg.verbose();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// .env vor dem Öffnen der SQLite-DB laden, damit DATABASE_PATH zuverlässig greift
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config();

const rawDbPath = (process.env.DATABASE_PATH || '').trim();
const dbPath = rawDbPath
    ? (path.isAbsolute(rawDbPath) ? rawDbPath : path.resolve(__dirname, rawDbPath))
    : path.resolve(__dirname, 'wop.sqlite');

export const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Fehler beim Öffnen der SQLite-Datenbank:', err.message);
    } else {
        console.log('✅ SQLite-Datenbank erfolgreich initialisiert:', dbPath);
    }
});

// SQLite-Performance & Concurrency (WAL-Modus, Timeout)
db.configure('busyTimeout', 10000);
db.run('PRAGMA busy_timeout = 10000;');
db.run('PRAGMA journal_mode = WAL;');
db.run('PRAGMA synchronous = NORMAL;');
db.run('PRAGMA temp_store = MEMORY;');
db.run('PRAGMA cache_size = -16000;');

// Promisified DB Helpers
export function dbGet(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
}

export function dbAll(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows || []);
        });
    });
}

export function dbRun(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve({ lastID: this.lastID, changes: this.changes });
        });
    });
}

export async function initializeDatabase() {
    return new Promise((resolve) => {
        db.serialize(() => {
            // 1. Users Tabelle
            db.run(`
                CREATE TABLE IF NOT EXISTS users (
                    email TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    passHash TEXT NOT NULL,
                    role TEXT DEFAULT 'user',
                    xp INTEGER DEFAULT 0,
                    coins INTEGER DEFAULT 50,
                    monthlyCoins INTEGER DEFAULT 0,
                    monthlyCoinsMonth TEXT DEFAULT '',
                    streak INTEGER DEFAULT 0,
                    gameStreak INTEGER DEFAULT 0,
                    accessory TEXT DEFAULT '',
                    avatarEmote TEXT DEFAULT '😊',
                    items TEXT DEFAULT '[]',
                    themes TEXT DEFAULT '[]',
                    badges TEXT DEFAULT '[]',
                    emotes TEXT DEFAULT '[]',
                    truthCount INTEGER DEFAULT 0,
                    dareCount INTEGER DEFAULT 0,
                    jokerSkip INTEGER DEFAULT 0,
                    jokerForce INTEGER DEFAULT 0,
                    jokersUsedSkip INTEGER DEFAULT 0,
                    jokersUsedForce INTEGER DEFAULT 0,
                    lastLoginDate TEXT DEFAULT '',
                    theme TEXT DEFAULT 'theme-default',
                    isOnline INTEGER DEFAULT 0,
                    currentLobby TEXT DEFAULT '',
                    lastActive DATETIME DEFAULT CURRENT_TIMESTAMP,
                    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // 2. Friends Tabelle
            db.run(`
                CREATE TABLE IF NOT EXISTS friends (
                    userEmail TEXT NOT NULL,
                    friendEmail TEXT NOT NULL,
                    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (userEmail, friendEmail)
                )
            `);

            // 3. Friend Requests Tabelle
            db.run(`
                CREATE TABLE IF NOT EXISTS friend_requests (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    fromEmail TEXT NOT NULL,
                    fromName TEXT DEFAULT '',
                    toEmail TEXT NOT NULL,
                    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // 4. Direct Messages
            db.run(`
                CREATE TABLE IF NOT EXISTS direct_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    fromEmail TEXT NOT NULL,
                    fromName TEXT DEFAULT '',
                    toEmail TEXT NOT NULL,
                    text TEXT NOT NULL,
                    read INTEGER DEFAULT 0,
                    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // 5. Game Invites
            db.run(`
                CREATE TABLE IF NOT EXISTS invites (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    fromEmail TEXT NOT NULL,
                    fromName TEXT DEFAULT '',
                    toEmail TEXT NOT NULL,
                    lobbyCode TEXT NOT NULL,
                    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // 6. User Feedback / Bug Reports
            db.run(`
                CREATE TABLE IF NOT EXISTS feedback (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT NOT NULL,
                    name TEXT DEFAULT '',
                    type TEXT NOT NULL,
                    text TEXT NOT NULL,
                    errorCode TEXT DEFAULT '',
                    analysis TEXT DEFAULT '',
                    meta TEXT DEFAULT '',
                    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);
            // Migration für bestehende DBs (ignoriert Fehler wenn Spalte schon existiert)
            db.run(`ALTER TABLE feedback ADD COLUMN errorCode TEXT DEFAULT ''`, () => {});
            db.run(`ALTER TABLE feedback ADD COLUMN analysis TEXT DEFAULT ''`, () => {});
            db.run(`ALTER TABLE feedback ADD COLUMN meta TEXT DEFAULT ''`, () => {});

            // 7. Lobbies (Persistenz / Wiederherstellung)
            db.run(`
                CREATE TABLE IF NOT EXISTS lobbies (
                    code TEXT PRIMARY KEY,
                    hostEmail TEXT NOT NULL,
                    settings TEXT DEFAULT '{}',
                    state TEXT DEFAULT '{}',
                    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // 8. Server-Settings (z. B. persistente VAPID Web-Push Keys)
            db.run(`
                CREATE TABLE IF NOT EXISTS server_settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                )
            `);

            // 9. Web Push Subscriptions (für mobile Hintergrund-Benachrichtigungen)
            db.run(`
                CREATE TABLE IF NOT EXISTS push_subscriptions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT NOT NULL,
                    endpoint TEXT NOT NULL UNIQUE,
                    p256dh TEXT NOT NULL,
                    auth TEXT NOT NULL,
                    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Indizes für schnelle Abfragen
            db.run(`CREATE INDEX IF NOT EXISTS idx_dm_emails ON direct_messages(fromEmail, toEmail)`);
            db.run(`CREATE INDEX IF NOT EXISTS idx_dm_unread ON direct_messages(toEmail, read)`);
            db.run(`CREATE INDEX IF NOT EXISTS idx_invites_to ON invites(toEmail)`);
            db.run(`CREATE INDEX IF NOT EXISTS idx_requests_to ON friend_requests(toEmail)`);
            db.run(`CREATE INDEX IF NOT EXISTS idx_friends_user ON friends(userEmail)`);
            db.run(`CREATE INDEX IF NOT EXISTS idx_push_email ON push_subscriptions(email)`);

            // Migration: presenceStatus (online | away | dnd | offline)
            db.run(`ALTER TABLE users ADD COLUMN presenceStatus TEXT DEFAULT 'online'`, (err) => {
                // Ignore "duplicate column" on existing DBs
                if (err && !String(err.message || '').includes('duplicate column')) {
                    console.warn('presenceStatus migration:', err.message);
                }
            });

            db.run(`ALTER TABLE users ADD COLUMN bestMonthlyCoins INTEGER DEFAULT 0`, (err) => {});
            db.run(`ALTER TABLE users ADD COLUMN bestMonthlyMonth TEXT DEFAULT ''`, (err) => {});
            db.run(`ALTER TABLE users ADD COLUMN totalPlaySeconds INTEGER DEFAULT 0`, (err) => {});
            db.run(`ALTER TABLE users ADD COLUMN playSessionCount INTEGER DEFAULT 0`, (err) => {});

            // Migration: E-Mail-Verifizierung (bestehende Accounts = bereits verifiziert)
            db.run(`ALTER TABLE users ADD COLUMN emailVerified INTEGER DEFAULT 1`, (err) => {
                if (err && !String(err.message || '').includes('duplicate column')) {
                    console.warn('emailVerified migration:', err.message);
                }
            });
            db.run(`ALTER TABLE users ADD COLUMN verificationCode TEXT DEFAULT ''`, (err) => {
                if (err && !String(err.message || '').includes('duplicate column')) {
                    console.warn('verificationCode migration:', err.message);
                }
            });
            db.run(`ALTER TABLE users ADD COLUMN verificationExpires TEXT DEFAULT ''`, (err) => {
                if (err && !String(err.message || '').includes('duplicate column')) {
                    console.warn('verificationExpires migration:', err.message);
                }
            });

            db.run(`ALTER TABLE users ADD COLUMN lastIp TEXT DEFAULT ''`, (err) => {
                if (err && !String(err.message).includes('duplicate')) console.warn('lastIp migration:', err.message);
            });
            db.run(`ALTER TABLE users ADD COLUMN banned INTEGER DEFAULT 0`, (err) => {
                if (err && !String(err.message).includes('duplicate')) console.warn('banned migration:', err.message);
            });
            db.run(`ALTER TABLE users ADD COLUMN banReason TEXT DEFAULT ''`, (err) => {
                if (err && !String(err.message).includes('duplicate')) console.warn('banReason migration:', err.message);
            });
            db.run(`ALTER TABLE users ADD COLUMN bannedAt TEXT DEFAULT ''`, (err) => {
                if (err && !String(err.message).includes('duplicate')) console.warn('bannedAt migration:', err.message);
            });
            db.run(`ALTER TABLE users ADD COLUMN bannedBy TEXT DEFAULT ''`, (err) => {
                if (err && !String(err.message).includes('duplicate')) console.warn('bannedBy migration:', err.message);
            });
            db.run(`ALTER TABLE users ADD COLUMN warnCount INTEGER DEFAULT 0`, (err) => {
                if (err && !String(err.message).includes('duplicate')) console.warn('warnCount migration:', err.message);
            });
            db.run(`ALTER TABLE users ADD COLUMN warnNotes TEXT DEFAULT '[]'`, (err) => {
                if (err && !String(err.message).includes('duplicate')) console.warn('warnNotes migration:', err.message);
            });

            db.run(`ALTER TABLE users ADD COLUMN adventClaimDate TEXT DEFAULT ''`, (err) => {
                if (err && !String(err.message).includes('duplicate')) console.warn('adventClaimDate migration:', err.message);
            });

            // Migration: Passwort-Reset-Codes (6-stelliger Einmal-Code, 15 Min. gültig, SHA-256 gehasht)
            db.run(`ALTER TABLE users ADD COLUMN resetCode TEXT DEFAULT ''`, (err) => {
                if (err && !String(err.message || '').includes('duplicate')) console.warn('resetCode migration:', err.message);
            });
            db.run(`ALTER TABLE users ADD COLUMN resetExpires TEXT DEFAULT ''`, (err) => {
                if (err && !String(err.message || '').includes('duplicate')) console.warn('resetExpires migration:', err.message);
            });
            db.run(`ALTER TABLE users ADD COLUMN resetAttempts INTEGER DEFAULT 0`, (err) => {
                if (err && !String(err.message || '').includes('duplicate')) console.warn('resetAttempts migration:', err.message);
            });


            // User-Meldungen
            db.run(`
                CREATE TABLE IF NOT EXISTS user_reports (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    reporterEmail TEXT NOT NULL,
                    reporterName TEXT DEFAULT '',
                    targetEmail TEXT NOT NULL,
                    targetName TEXT DEFAULT '',
                    reason TEXT NOT NULL,
                    details TEXT DEFAULT '',
                    status TEXT DEFAULT 'open',
                    createdAt TEXT DEFAULT '',
                    resolvedAt TEXT DEFAULT '',
                    resolvedBy TEXT DEFAULT ''
                )
            `);

            // Bann-Einsprüche
            db.run(`
                CREATE TABLE IF NOT EXISTS ban_appeals (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT NOT NULL,
                    name TEXT DEFAULT '',
                    banReason TEXT DEFAULT '',
                    message TEXT NOT NULL,
                    status TEXT DEFAULT 'open',
                    createdAt TEXT DEFAULT '',
                    resolvedAt TEXT DEFAULT '',
                    resolvedBy TEXT DEFAULT '',
                    resolution TEXT DEFAULT ''
                )
            `);

            db.run(`ALTER TABLE ban_appeals ADD COLUMN expiresAt TEXT DEFAULT ''`, () => {});

            // Stimmen zu Einsprüchen (Admin/Master)
            db.run(`
                CREATE TABLE IF NOT EXISTS appeal_votes (
                    appealId INTEGER NOT NULL,
                    voterEmail TEXT NOT NULL,
                    vote TEXT NOT NULL,
                    voterRole TEXT DEFAULT '',
                    createdAt TEXT DEFAULT '',
                    PRIMARY KEY (appealId, voterEmail)
                )
            `);

            // Admin-Bewerbungen (Bewerbungsverfahren)
            db.run(`
                CREATE TABLE IF NOT EXISTS admin_applications (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT NOT NULL,
                    name TEXT DEFAULT '',
                    answers TEXT DEFAULT '',
                    status TEXT DEFAULT 'open',
                    createdAt TEXT DEFAULT '',
                    expiresAt TEXT DEFAULT '',
                    resolvedAt TEXT DEFAULT '',
                    resolvedBy TEXT DEFAULT '',
                    resolution TEXT DEFAULT ''
                )
            `);

            // Stimmen zu Admin-Bewerbungen (Admin/Master)
            db.run(`
                CREATE TABLE IF NOT EXISTS application_votes (
                    applicationId INTEGER NOT NULL,
                    voterEmail TEXT NOT NULL,
                    vote TEXT NOT NULL,
                    voterRole TEXT DEFAULT '',
                    createdAt TEXT DEFAULT '',
                    PRIMARY KEY (applicationId, voterEmail)
                )
            `);

            // IP-Bans (verhindert neue Accounts von derselben IP)
            db.run(`
                CREATE TABLE IF NOT EXISTS ip_bans (
                    ip TEXT PRIMARY KEY,
                    reason TEXT DEFAULT '',
                    bannedBy TEXT DEFAULT '',
                    relatedEmail TEXT DEFAULT '',
                    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // IP-Historie pro Account (max. 14 Tage)
            db.run(`
                CREATE TABLE IF NOT EXISTS user_ip_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT NOT NULL,
                    ip TEXT NOT NULL,
                    seenAt TEXT NOT NULL
                )
            `);
            db.run(`CREATE INDEX IF NOT EXISTS idx_user_ip_hist_email ON user_ip_history(email)`);
            db.run(`CREATE INDEX IF NOT EXISTS idx_user_ip_hist_seen ON user_ip_history(seenAt)`);
            db.run(`CREATE INDEX IF NOT EXISTS idx_user_ip_hist_ip ON user_ip_history(ip)`);


            // Beim Serverstart alle User als offline markieren (da noch keine WebSockets verbunden sind)
            db.run(`UPDATE users SET isOnline = 0, currentLobby = ''`);

            console.log('✅ SQLite-Tabellen & Indizes erfolgreich angelegt/geprüft.');
            resolve();
        });
    });
}

// ==============================================================================
// User Management
// ==============================================================================

export async function getUserByEmail(email) {
    if (!email) return null;
    const cleanEmail = String(email).trim().toLowerCase();
    const row = await dbGet('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (!row) return null;

    // Freunde ermitteln
    const friendRows = await dbAll('SELECT friendEmail FROM friends WHERE userEmail = ?', [cleanEmail]);
    const friends = friendRows.map(r => r.friendEmail);

    // JSON Felder parsen
    const presenceStatus = normalizePresenceStatus(row.presenceStatus);
    return {
        ...row,
        friends,
        items: parseJsonArray(row.items),
        themes: parseJsonArray(row.themes),
        badges: parseJsonArray(row.badges),
        emotes: parseJsonArray(row.emotes),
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

/** Lädt ein Benutzerkonto anhand von E-Mail oder eindeutigem Benutzernamen */
export async function getUserByEmailOrName(identifier) {
    if (!identifier) return null;
    const clean = String(identifier).trim().toLowerCase();
    if (!clean) return null;

    const direct = await getUserByEmail(clean);
    if (direct) return direct;

    if (!clean.includes('@')) {
        const matches = await dbAll(
            'SELECT email FROM users WHERE LOWER(TRIM(name)) = ? LIMIT 2',
            [clean]
        );
        if (matches.length === 1 && matches[0].email) {
            return getUserByEmail(matches[0].email);
        }
    }
    return null;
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
    await dbRun(
        `INSERT INTO users (email, name, passHash, role, emailVerified, verificationCode, verificationExpires, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [cleanEmail, name.trim(), passHash, role, verified, verificationCode || '', verificationExpires || '', now, now]
    );
    return getUserByEmail(cleanEmail);
}

export function generateVerificationCode() {
    return String(Math.floor(100000 + Math.random() * 900000));
}

export async function setVerificationCode(email, code, expiresIso) {
    const cleanEmail = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    await dbRun(
        `UPDATE users SET verificationCode = ?, verificationExpires = ?, updatedAt = ? WHERE email = ?`,
        [code, expiresIso, now, cleanEmail]
    );
}

export async function markEmailVerified(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    await dbRun(
        `UPDATE users SET emailVerified = 1, verificationCode = '', verificationExpires = '', updatedAt = ? WHERE email = ?`,
        [now, cleanEmail]
    );
    return getUserByEmail(cleanEmail);
}

/** Aktualisiert eine unbestätigte Registrierung (Name, Passwort-Hash, neuer Code), ohne verifizierte Konten zu überschreiben */
export async function updateUnverifiedRegistration(email, { name, passHash, verificationCode = '', verificationExpires = '' }) {
    const cleanEmail = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    await dbRun(
        `UPDATE users
         SET name = ?, passHash = ?, verificationCode = ?, verificationExpires = ?, updatedAt = ?
         WHERE email = ? AND emailVerified = 0`,
        [String(name || '').trim(), passHash, verificationCode || '', verificationExpires || '', now, cleanEmail]
    );
    return getUserByEmail(cleanEmail);
}

export async function updateUserProfile(email, data) {
    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await getUserByEmail(cleanEmail);
    if (!existing) return null;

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

    const name = data.name !== undefined ? data.name : existing.name;
    const passHash = data.passHash !== undefined ? data.passHash : existing.passHash;
    const role = data.role !== undefined ? data.role : existing.role;
    const xp = data.xp !== undefined ? Number(data.xp) : existing.xp;
    const coins = data.coins !== undefined ? Number(data.coins) : existing.coins;
    const monthlyCoins = data.monthlyCoins !== undefined ? Number(data.monthlyCoins) : existing.monthlyCoins;
    const monthlyCoinsMonth = data.monthlyCoinsMonth !== undefined ? data.monthlyCoinsMonth : existing.monthlyCoinsMonth;
    const bestMonthlyCoins = data.bestMonthlyCoins !== undefined ? Number(data.bestMonthlyCoins) : (Number(existing.bestMonthlyCoins) || 0);
    const bestMonthlyMonth = data.bestMonthlyMonth !== undefined ? String(data.bestMonthlyMonth || '') : (existing.bestMonthlyMonth || '');
    const streak = data.streak !== undefined ? Number(data.streak) : existing.streak;
    const gameStreak = data.gameStreak !== undefined ? Number(data.gameStreak) : existing.gameStreak;
    const accessory = data.accessory !== undefined ? data.accessory : existing.accessory;
    const avatarEmote = data.avatarEmote !== undefined ? data.avatarEmote : existing.avatarEmote;
    const items = JSON.stringify(Array.isArray(data.items) ? data.items : existing.items);
    const themes = JSON.stringify(Array.isArray(data.themes) ? data.themes : existing.themes);
    const badges = JSON.stringify(Array.isArray(data.badges) ? data.badges : existing.badges);
    const emotes = JSON.stringify(Array.isArray(data.emotes) ? data.emotes : existing.emotes);
    const truthCount = data.truthCount !== undefined ? Number(data.truthCount) : existing.truthCount;
    const dareCount = data.dareCount !== undefined ? Number(data.dareCount) : existing.dareCount;
    const jokerSkip = data.jokerSkip !== undefined ? Number(data.jokerSkip) : existing.jokerSkip;
    const jokerForce = data.jokerForce !== undefined ? Number(data.jokerForce) : existing.jokerForce;
    const jokersUsedSkip = data.jokersUsedSkip !== undefined ? Number(data.jokersUsedSkip) : existing.jokersUsedSkip;
    const jokersUsedForce = data.jokersUsedForce !== undefined ? Number(data.jokersUsedForce) : existing.jokersUsedForce;
    const lastLoginDate = data.lastLoginDate !== undefined ? data.lastLoginDate : existing.lastLoginDate;
    const theme = data.theme !== undefined ? data.theme : existing.theme;
    const isOnline = data.isOnline !== undefined ? (data.isOnline ? 1 : 0) : (existing.isOnline ? 1 : 0);
    const currentLobby = data.currentLobby !== undefined ? data.currentLobby : existing.currentLobby;
    const presenceStatus = data.presenceStatus !== undefined
        ? normalizePresenceStatus(data.presenceStatus)
        : normalizePresenceStatus(existing.presenceStatus);
    const totalPlaySeconds = data.totalPlaySeconds !== undefined
        ? Math.max(0, Number(data.totalPlaySeconds) || 0)
        : Math.max(0, Number(existing.totalPlaySeconds) || 0);
    const playSessionCount = data.playSessionCount !== undefined
        ? Math.max(0, Number(data.playSessionCount) || 0)
        : Math.max(0, Number(existing.playSessionCount) || 0);
    const now = new Date().toISOString();

    await dbRun(
        `UPDATE users SET
            name = ?, passHash = ?, role = ?, xp = ?, coins = ?, monthlyCoins = ?, monthlyCoinsMonth = ?,
            bestMonthlyCoins = ?, bestMonthlyMonth = ?,
            streak = ?, gameStreak = ?, accessory = ?, avatarEmote = ?, items = ?, themes = ?,
            badges = ?, emotes = ?, truthCount = ?, dareCount = ?, jokerSkip = ?, jokerForce = ?,
            jokersUsedSkip = ?, jokersUsedForce = ?, lastLoginDate = ?, theme = ?, isOnline = ?,
            currentLobby = ?, lastActive = ?, updatedAt = ?, presenceStatus = ?,
            totalPlaySeconds = ?, playSessionCount = ?
         WHERE email = ?`,
        [
            name, passHash, role, xp, coins, monthlyCoins, monthlyCoinsMonth, bestMonthlyCoins, bestMonthlyMonth, streak, gameStreak,
            accessory, avatarEmote, items, themes, badges, emotes, truthCount, dareCount,
            jokerSkip, jokerForce, jokersUsedSkip, jokersUsedForce, lastLoginDate, theme,
            isOnline, currentLobby, now, now, presenceStatus, totalPlaySeconds, playSessionCount, cleanEmail
        ]
    );

    return getUserByEmail(cleanEmail);
}

/**
 * Setzt Online-Flag und optional presenceStatus.
 * @param {string} email
 * @param {boolean} isOnline
 * @param {string} [currentLobby='']
 * @param {string|null} [currentLobby=null] – wenn angegeben, wird die Lobby gesetzt; wenn null, bleibt currentLobby unverändert
 * @param {string|null} [presenceStatus=null] – wenn gesetzt, wird der Status mitgeschrieben
 */
export async function setOnlineStatus(email, isOnline, currentLobby = null, presenceStatus = null) {
    if (!email) return;
    const cleanEmail = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    const updateLobby = (currentLobby !== null && currentLobby !== undefined);

    if (presenceStatus !== null && presenceStatus !== undefined) {
        const status = normalizePresenceStatus(presenceStatus);
        if (updateLobby) {
            await dbRun(
                `UPDATE users SET isOnline = ?, currentLobby = ?, lastActive = ?, presenceStatus = ? WHERE email = ?`,
                [isOnline ? 1 : 0, currentLobby, now, status, cleanEmail]
            );
        } else {
            await dbRun(
                `UPDATE users SET isOnline = ?, lastActive = ?, presenceStatus = ? WHERE email = ?`,
                [isOnline ? 1 : 0, now, status, cleanEmail]
            );
        }
    } else {
        if (updateLobby) {
            await dbRun(
                `UPDATE users SET isOnline = ?, currentLobby = ?, lastActive = ? WHERE email = ?`,
                [isOnline ? 1 : 0, currentLobby, now, cleanEmail]
            );
        } else {
            await dbRun(
                `UPDATE users SET isOnline = ?, lastActive = ? WHERE email = ?`,
                [isOnline ? 1 : 0, now, cleanEmail]
            );
        }
    }
}

export async function setPresenceStatus(email, presenceStatus) {
    if (!email) return null;
    const cleanEmail = String(email).trim().toLowerCase();
    const status = normalizePresenceStatus(presenceStatus);
    const now = new Date().toISOString();
    // Manuelles Offline: isOnline=0; sonst isOnline=1 (verbunden)
    const isOnline = status === 'offline' ? 0 : 1;
    await dbRun(
        `UPDATE users SET presenceStatus = ?, isOnline = ?, lastActive = ? WHERE email = ?`,
        [status, isOnline, now, cleanEmail]
    );
    return getUserByEmail(cleanEmail);
}

export async function setUserCurrentLobby(email, lobbyCode = '') {
    if (!email) return;
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanCode = String(lobbyCode || '').trim().toLowerCase();
    await dbRun('UPDATE users SET currentLobby = ? WHERE email = ?', [cleanCode, cleanEmail]);
}

export async function clearLobbyForUsers(lobbyCode) {
    if (!lobbyCode) return;
    const cleanCode = String(lobbyCode || '').trim().toLowerCase();
    await dbRun('UPDATE users SET currentLobby = "" WHERE currentLobby = ?', [cleanCode]);
}

export async function searchUsers(query, limit = 40) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) {
        const rows = await dbAll('SELECT email, name, role, isOnline, avatarEmote, presenceStatus FROM users LIMIT ?', [limit]);
        return rows.map(r => ({ ...r, isOnline: Boolean(r.isOnline), presenceStatus: normalizePresenceStatus(r.presenceStatus) }));
    }
    const rows = await dbAll(
        `SELECT email, name, role, isOnline, avatarEmote, presenceStatus FROM users
         WHERE email LIKE ? OR LOWER(name) LIKE ?
         LIMIT ?`,
        [`%${q}%`, `%${q}%`, limit]
    );
    return rows.map(r => ({ ...r, isOnline: Boolean(r.isOnline), presenceStatus: normalizePresenceStatus(r.presenceStatus) }));
}

export async function getAllUsers() {
    const rows = await dbAll(`
        SELECT email, name, role, emailVerified, xp, coins, monthlyCoins, monthlyCoinsMonth,
               streak, truthCount, dareCount, accessory, avatarEmote,
               isOnline, currentLobby, lastActive, createdAt, presenceStatus,
               lastIp, banned, banReason, bannedAt, bannedBy, warnCount, warnNotes
        FROM users ORDER BY createdAt DESC
    `);
    return rows.map(r => ({
        ...r,
        emailVerified: Boolean(r.emailVerified),
        isOnline: Boolean(r.isOnline),
        presenceStatus: normalizePresenceStatus(r.presenceStatus)
    }));
}

/** Öffentliche Rangliste – ohne sensible Felder (Passwort etc.) */
export async function getLeaderboardUsers() {
    const rows = await dbAll(`
        SELECT email, name, xp, coins, monthlyCoins, monthlyCoinsMonth,
               bestMonthlyCoins, bestMonthlyMonth,
               streak, accessory, avatarEmote
        FROM users
    `);
    return rows.map(r => ({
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
    await dbRun('UPDATE users SET role = ?, updatedAt = ? WHERE email = ?', [role, new Date().toISOString(), cleanEmail]);
}

export async function updateUserPassword(email, newPassHash) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const hash = String(newPassHash || '').trim();
    if (!cleanEmail || !hash) return null;
    await dbRun('UPDATE users SET passHash = ?, updatedAt = ? WHERE email = ?', [hash, new Date().toISOString(), cleanEmail]);
    return getUserByEmail(cleanEmail);
}

export async function setPasswordResetCode(email, codeHash, expiresIso) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !codeHash) return;
    await dbRun(
        `UPDATE users SET resetCode = ?, resetExpires = ?, resetAttempts = 0, updatedAt = ? WHERE email = ?`,
        [String(codeHash), String(expiresIso || ''), new Date().toISOString(), cleanEmail]
    );
}

export async function incrementPasswordResetAttempts(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return 0;
    const now = new Date().toISOString();
    await dbRun(
        `UPDATE users SET resetAttempts = COALESCE(resetAttempts, 0) + 1, updatedAt = ? WHERE email = ?`,
        [now, cleanEmail]
    );
    const row = await dbGet('SELECT resetAttempts FROM users WHERE email = ?', [cleanEmail]);
    const attempts = Number(row && row.resetAttempts) || 0;
    if (attempts >= 5) {
        await dbRun(
            `UPDATE users SET resetCode = '', resetExpires = '', updatedAt = ? WHERE email = ?`,
            [now, cleanEmail]
        );
    }
    return attempts;
}

export async function clearPasswordResetCode(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return;
    await dbRun(
        `UPDATE users SET resetCode = '', resetExpires = '', resetAttempts = 0, updatedAt = ? WHERE email = ?`,
        [new Date().toISOString(), cleanEmail]
    );
}

export async function completePasswordReset(email, newPassHash) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const hash = String(newPassHash || '').trim();
    if (!cleanEmail || !hash) return null;
    await dbRun(
        `UPDATE users
         SET passHash = ?, emailVerified = 1, verificationCode = '', verificationExpires = '',
             resetCode = '', resetExpires = '', resetAttempts = 0, updatedAt = ?
         WHERE email = ?`,
        [hash, new Date().toISOString(), cleanEmail]
    );
    return getUserByEmail(cleanEmail);
}

export async function deleteUser(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    await dbRun('DELETE FROM users WHERE email = ?', [cleanEmail]);
    await dbRun('DELETE FROM friends WHERE userEmail = ? OR friendEmail = ?', [cleanEmail, cleanEmail]);
    await dbRun('DELETE FROM friend_requests WHERE fromEmail = ? OR toEmail = ?', [cleanEmail, cleanEmail]);
    await dbRun('DELETE FROM direct_messages WHERE fromEmail = ? OR toEmail = ?', [cleanEmail, cleanEmail]);
    await dbRun('DELETE FROM invites WHERE fromEmail = ? OR toEmail = ?', [cleanEmail, cleanEmail]);
    await dbRun('DELETE FROM feedback WHERE email = ?', [cleanEmail]);
    await dbRun('DELETE FROM push_subscriptions WHERE email = ?', [cleanEmail]);
    await dbRun('DELETE FROM lobbies WHERE hostEmail = ?', [cleanEmail]);
    await dbRun('DELETE FROM user_ip_history WHERE email = ?', [cleanEmail]).catch(() => {});
}

// ==============================================================================
// Friends & Social
// ==============================================================================

export async function getFriends(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    const rows = await dbAll(
        `SELECT u.email, u.name, u.role, u.isOnline, u.currentLobby, u.avatarEmote, u.presenceStatus, u.lastActive
         FROM friends f
         JOIN users u ON u.email = f.friendEmail
         WHERE f.userEmail = ?`,
        [cleanEmail]
    );
    return rows.map(r => ({
        ...r,
        isOnline: Boolean(r.isOnline),
        presenceStatus: normalizePresenceStatus(r.presenceStatus)
    }));
}

export async function addFriendPair(email1, email2) {
    const e1 = String(email1 || '').trim().toLowerCase();
    const e2 = String(email2 || '').trim().toLowerCase();
    if (!e1 || !e2 || e1 === e2) return;
    await dbRun('INSERT OR IGNORE INTO friends (userEmail, friendEmail) VALUES (?, ?)', [e1, e2]);
    await dbRun('INSERT OR IGNORE INTO friends (userEmail, friendEmail) VALUES (?, ?)', [e2, e1]);
}

export async function removeFriendPair(email1, email2) {
    const e1 = String(email1 || '').trim().toLowerCase();
    const e2 = String(email2 || '').trim().toLowerCase();
    if (!e1 || !e2) return;
    await dbRun('DELETE FROM friends WHERE (userEmail = ? AND friendEmail = ?) OR (userEmail = ? AND friendEmail = ?)', [e1, e2, e2, e1]);
}

export async function createFriendRequest(fromEmail, fromName, toEmail) {
    const fEmail = String(fromEmail).trim().toLowerCase();
    const tEmail = String(toEmail).trim().toLowerCase();
    if (fEmail === tEmail) return null;

    // Prüfen ob bereits befreundet
    const alreadyFriends = await dbGet('SELECT 1 FROM friends WHERE userEmail = ? AND friendEmail = ?', [fEmail, tEmail]);
    if (alreadyFriends) return { alreadyFriends: true };

    // Prüfen ob bereits eine offene Anfrage existiert
    const existing = await dbGet('SELECT * FROM friend_requests WHERE fromEmail = ? AND toEmail = ?', [fEmail, tEmail]);
    if (existing) return existing;

    const res = await dbRun(
        'INSERT INTO friend_requests (fromEmail, fromName, toEmail) VALUES (?, ?, ?)',
        [fEmail, fromName || '', tEmail]
    );
    return { id: res.lastID, fromEmail: fEmail, fromName, toEmail: tEmail };
}

export async function getFriendRequests(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    return dbAll(
        'SELECT * FROM friend_requests WHERE toEmail = ? ORDER BY createdAt DESC',
        [cleanEmail]
    );
}

export async function deleteFriendRequest(id) {
    await dbRun('DELETE FROM friend_requests WHERE id = ?', [id]);
}

// ==============================================================================
// Direct Messages
// ==============================================================================

export async function saveDirectMessage(fromEmail, fromName, toEmail, text) {
    const fEmail = String(fromEmail).trim().toLowerCase();
    const tEmail = String(toEmail).trim().toLowerCase();
    const res = await dbRun(
        `INSERT INTO direct_messages (fromEmail, fromName, toEmail, text, read)
         VALUES (?, ?, ?, ?, 0)`,
        [fEmail, fromName || '', tEmail, text]
    );
    return dbGet('SELECT * FROM direct_messages WHERE id = ?', [res.lastID]);
}

export async function getDirectMessages(me, other, limit = 50) {
    const m = String(me).trim().toLowerCase();
    const o = String(other).trim().toLowerCase();
    const lim = Math.max(1, Math.min(parseInt(limit, 10) || 50, 500));
    // Neueste N Nachrichten holen, dann aufsteigend sortieren (Chat-Reihenfolge)
    const rows = await dbAll(
        `SELECT * FROM (
            SELECT * FROM direct_messages
            WHERE (fromEmail = ? AND toEmail = ?) OR (fromEmail = ? AND toEmail = ?)
            ORDER BY datetime(createdAt) DESC, id DESC
            LIMIT ${lim}
         ) AS recent
         ORDER BY datetime(createdAt) ASC, id ASC`,
        [m, o, o, m]
    );
    return rows;
}

export async function markDirectMessagesRead(me, other) {
    const m = String(me).trim().toLowerCase();
    const o = String(other).trim().toLowerCase();
    await dbRun(
        'UPDATE direct_messages SET read = 1 WHERE toEmail = ? AND fromEmail = ?',
        [m, o]
    );
}

export async function getUnreadDmCount(email) {
    const m = String(email).trim().toLowerCase();
    const row = await dbGet('SELECT COUNT(*) as count FROM direct_messages WHERE toEmail = ? AND read = 0', [m]);
    return row?.count || 0;
}

export async function getDmConversations(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return [];
    const sql = `
        SELECT 
            m.id, m.fromEmail, m.fromName, m.toEmail, m.text, m.read, m.createdAt,
            u.name as partnerName,
            u.avatarEmote as partnerAvatar,
            u.isOnline as partnerOnline,
            CASE WHEN m.fromEmail = ? THEN m.toEmail ELSE m.fromEmail END as otherEmail,
            (SELECT COUNT(*) FROM direct_messages unread_dm 
             WHERE unread_dm.toEmail = ? 
               AND unread_dm.fromEmail = (CASE WHEN m.fromEmail = ? THEN m.toEmail ELSE m.fromEmail END) 
               AND unread_dm.read = 0) as unreadCount
        FROM direct_messages m
        LEFT JOIN users u ON u.email = (CASE WHEN m.fromEmail = ? THEN m.toEmail ELSE m.fromEmail END)
        WHERE m.id IN (
            SELECT MAX(id)
            FROM direct_messages
            WHERE fromEmail = ? OR toEmail = ?
            GROUP BY (CASE WHEN fromEmail = ? THEN toEmail ELSE fromEmail END)
        )
        ORDER BY m.createdAt DESC
    `;
    const rows = await dbAll(sql, [cleanEmail, cleanEmail, cleanEmail, cleanEmail, cleanEmail, cleanEmail, cleanEmail]);
    return rows.map(r => ({
        ...r,
        partnerOnline: Boolean(r.partnerOnline)
    }));
}

// ==============================================================================
// Game Invites
// ==============================================================================

export async function createInvite(fromEmail, fromName, toEmail, lobbyCode) {
    const fEmail = String(fromEmail).trim().toLowerCase();
    const tEmail = String(toEmail).trim().toLowerCase();
    const code = String(lobbyCode).trim().toUpperCase();

    const res = await dbRun(
        'INSERT INTO invites (fromEmail, fromName, toEmail, lobbyCode) VALUES (?, ?, ?, ?)',
        [fEmail, fromName || '', tEmail, code]
    );
    return { id: res.lastID, fromEmail: fEmail, fromName, toEmail: tEmail, lobbyCode: code };
}

export async function getInvites(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    return dbAll('SELECT * FROM invites WHERE toEmail = ? ORDER BY createdAt DESC', [cleanEmail]);
}

export async function deleteInvite(id) {
    await dbRun('DELETE FROM invites WHERE id = ?', [id]);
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

    // Eine Sterne-Bewertung pro Account (E-Mail), nicht pro Gerät
    if (String(cleanType).toLowerCase() === 'rating') {
        const existing = await dbGet(
            `SELECT id FROM feedback WHERE lower(email) = ? AND lower(type) = 'rating' LIMIT 1`,
            [cleanEmail]
        );
        if (existing) {
            const err = new Error('ALREADY_RATED');
            err.code = 'ALREADY_RATED';
            throw err;
        }
    }

    const res = await dbRun(
        `INSERT INTO feedback (email, name, type, text, errorCode, analysis, meta)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
            cleanEmail,
            name || '',
            cleanType,
            text,
            errorCode,
            analysis,
            meta
        ]
    );
    return { id: res.lastID, success: true, errorCode };
}

export async function getAllFeedback() {
    return dbAll('SELECT * FROM feedback ORDER BY createdAt DESC');
}

export async function deleteFeedback(id) {
    await dbRun('DELETE FROM feedback WHERE id = ?', [id]);
}

/** Öffentliche Sterne-Zusammenfassung (Durchschnitt + Anzahl). */
export async function getRatingSummary() {
    const rows = await dbAll(
        `SELECT analysis, meta, text FROM feedback WHERE lower(type) = 'rating'`
    );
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

/** Prüft, ob diese E-Mail bereits eine Sterne-Bewertung abgegeben hat. */
export async function hasUserRated(email) {
    const clean = String(email || '').trim().toLowerCase();
    if (!clean) return false;
    const row = await dbGet(
        `SELECT id FROM feedback WHERE lower(email) = ? AND lower(type) = 'rating' LIMIT 1`,
        [clean]
    );
    return !!row;
}

// ==============================================================================
// Lobby State Storage
// ==============================================================================

export async function saveLobbyState(code, hostEmail, settings = {}, state = {}) {
    const cleanCode = String(code).trim().toLowerCase();
    const now = new Date().toISOString();
    await dbRun(
        `INSERT INTO lobbies (code, hostEmail, settings, state, updatedAt)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(code) DO UPDATE SET
            hostEmail = excluded.hostEmail,
            settings = excluded.settings,
            state = excluded.state,
            updatedAt = excluded.updatedAt`,
        [cleanCode, hostEmail, JSON.stringify(settings), JSON.stringify(state), now]
    );
}

export async function getLobbyState(code) {
    const cleanCode = String(code).trim().toLowerCase();
    const row = await dbGet('SELECT * FROM lobbies WHERE code = ?', [cleanCode]);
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
    await dbRun('DELETE FROM lobbies WHERE code = ?', [cleanCode]);
}

// ==============================================================================
// Web Push Notifications & VAPID Management
// ==============================================================================

export async function getOrInitVapidKeys() {
    const pubRow = await dbGet('SELECT value FROM server_settings WHERE key = ?', ['vapid_public_key']);
    const privRow = await dbGet('SELECT value FROM server_settings WHERE key = ?', ['vapid_private_key']);
    if (pubRow && privRow && pubRow.value && privRow.value) {
        return { publicKey: pubRow.value, privateKey: privRow.value };
    }
    const newKeys = webpush.generateVAPIDKeys();
    await dbRun('INSERT OR REPLACE INTO server_settings (key, value) VALUES (?, ?)', ['vapid_public_key', newKeys.publicKey]);
    await dbRun('INSERT OR REPLACE INTO server_settings (key, value) VALUES (?, ?)', ['vapid_private_key', newKeys.privateKey]);
    return newKeys;
}

export async function savePushSubscription(email, subscription) {
    if (!email || !subscription || !subscription.endpoint) return;
    const cleanEmail = String(email).trim().toLowerCase();
    const endpoint = subscription.endpoint;
    const keys = subscription.keys || {};
    const p256dh = keys.p256dh || '';
    const auth = keys.auth || '';
    await dbRun(
        `INSERT INTO push_subscriptions (email, endpoint, p256dh, auth)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(endpoint) DO UPDATE SET
            email = excluded.email,
            p256dh = excluded.p256dh,
            auth = excluded.auth`,
        [cleanEmail, endpoint, p256dh, auth]
    );
}

export async function deletePushSubscription(endpoint) {
    if (!endpoint) return;
    await dbRun('DELETE FROM push_subscriptions WHERE endpoint = ?', [endpoint]);
}

export async function getPushSubscriptionsForUser(email) {
    if (!email) return [];
    const cleanEmail = String(email).trim().toLowerCase();
    return dbAll('SELECT * FROM push_subscriptions WHERE email = ?', [cleanEmail]);
}

export async function sendWebPushNotification(email, payload) {
    if (!email) return;
    const subs = await getPushSubscriptionsForUser(email);
    if (!subs || !subs.length) return;
    const jsonPayload = JSON.stringify(payload);
    for (const sub of subs) {
        const pushSubscription = {
            endpoint: sub.endpoint,
            keys: {
                p256dh: sub.p256dh,
                auth: sub.auth
            }
        };
        try {
            await webpush.sendNotification(pushSubscription, jsonPayload);
        } catch (err) {
            // 410 Gone / 404 Not Found: Subscription ist ungültig oder abgelaufen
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
    await dbRun(`UPDATE users SET lastIp = ?, updatedAt = ? WHERE email = ?`, [cleanIp, now, cleanEmail]);
    try {
        await dbRun(
            `INSERT INTO user_ip_history (email, ip, seenAt) VALUES (?, ?, ?)`,
            [cleanEmail, cleanIp, now]
        );
        const cutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
        await dbRun(`DELETE FROM user_ip_history WHERE seenAt < ?`, [cutoff]);
    } catch (e) {
        console.warn('ip history:', e && e.message ? e.message : e);
    }
}

/** Alle IPs eines Users der letzten 14 Tage (neueste zuerst) */
export async function getUserIpHistory(email, days = 14) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return [];
    const cutoff = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000).toISOString();
    try { await dbRun(`DELETE FROM user_ip_history WHERE seenAt < ?`, [cutoff]); } catch (_) {}
    try {
        return await dbAll(
            `SELECT ip, seenAt FROM user_ip_history WHERE email = ? AND seenAt >= ? ORDER BY seenAt DESC`,
            [cleanEmail, cutoff]
        );
    } catch (_) { return []; }
}

export async function getEmailsForIp(ip, days = 14) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return [];
    const cutoff = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000).toISOString();
    try {
        const rows = await dbAll(
            `SELECT DISTINCT email FROM user_ip_history WHERE ip = ? AND seenAt >= ?`,
            [cleanIp, cutoff]
        );
        return (rows || []).map(r => r.email);
    } catch (_) { return []; }
}

export async function purgeOldIpHistory(days = 14) {
    const cutoff = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000).toISOString();
    try { return await dbRun(`DELETE FROM user_ip_history WHERE seenAt < ?`, [cutoff]); }
    catch (e) { console.warn('purgeOldIpHistory', e.message); return null; }
}

export async function isIpBanned(ip) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return null;
    const row = await dbGet(`SELECT * FROM ip_bans WHERE ip = ?`, [cleanIp]);
    return row || null;
}

export async function banIp(ip, reason, bannedBy, relatedEmail) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return;
    const now = new Date().toISOString();
    await dbRun(
        `INSERT INTO ip_bans (ip, reason, bannedBy, relatedEmail, createdAt)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(ip) DO UPDATE SET reason = excluded.reason, bannedBy = excluded.bannedBy, relatedEmail = excluded.relatedEmail, createdAt = excluded.createdAt`,
        [cleanIp, String(reason || '').slice(0, 500), String(bannedBy || '').toLowerCase(), String(relatedEmail || '').toLowerCase(), now]
    );
}

export async function unbanIp(ip) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return;
    await dbRun(`DELETE FROM ip_bans WHERE ip = ?`, [cleanIp]);
}

export async function banUser(email, reason, bannedBy, alsoBanIp = true) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const now = new Date().toISOString();
    const user = await getUserByEmail(cleanEmail);
    if (!user) return null;
    await dbRun(
        `UPDATE users SET banned = 1, banReason = ?, bannedAt = ?, bannedBy = ?, updatedAt = ? WHERE email = ?`,
        [String(reason || '').slice(0, 500), now, String(bannedBy || '').toLowerCase(), now, cleanEmail]
    );
    if (alsoBanIp && user.lastIp) {
        await banIp(user.lastIp, reason, bannedBy, cleanEmail);
    }
    return getUserByEmail(cleanEmail);
}

export async function unbanUser(email, alsoUnbanIp = true) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const user = await getUserByEmail(cleanEmail);
    if (!user) return null;
    const now = new Date().toISOString();
    await dbRun(
        `UPDATE users SET banned = 0, banReason = '', bannedAt = '', bannedBy = '', updatedAt = ? WHERE email = ?`,
        [now, cleanEmail]
    );
    if (alsoUnbanIp && user.lastIp) {
        await unbanIp(user.lastIp);
    }
    return getUserByEmail(cleanEmail);
}

export async function warnUser(email, note, warnedBy) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const user = await getUserByEmail(cleanEmail);
    if (!user) return null;
    let notes = [];
    try {
        notes = typeof user.warnNotes === 'string' ? JSON.parse(user.warnNotes || '[]') : (user.warnNotes || []);
        if (!Array.isArray(notes)) notes = [];
    } catch (_) { notes = []; }
    notes.push({
        note: String(note || '').slice(0, 500),
        by: String(warnedBy || '').toLowerCase(),
        at: new Date().toISOString()
    });
    if (notes.length > 50) notes = notes.slice(-50);
    const count = notes.length;
    const now = new Date().toISOString();
    await dbRun(
        `UPDATE users SET warnCount = ?, warnNotes = ?, updatedAt = ? WHERE email = ?`,
        [count, JSON.stringify(notes), now, cleanEmail]
    );
    return getUserByEmail(cleanEmail);
}

export async function getUsersByIp(ip) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return [];
    const rows = await dbAll(
        `SELECT email, name, role, banned, banReason, warnCount, lastIp, createdAt, lastActive
         FROM users WHERE lastIp = ? ORDER BY createdAt DESC`,
        [cleanIp]
    );
    return rows || [];
}

export async function getIpBanList() {
    return dbAll(`SELECT * FROM ip_bans ORDER BY createdAt DESC`) || [];
}


export async function claimAdventReward(email, dayKey) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const key = String(dayKey || '').trim();
    if (!cleanEmail || !key) return { ok: false, error: 'invalid' };
    const user = await getUserByEmail(cleanEmail);
    if (!user) return { ok: false, error: 'not_found' };
    if (user.banned) return { ok: false, error: 'banned' };
    const already = String(user.adventClaimDate || '').trim();
    if (already === key) {
        return { ok: false, error: 'already_claimed', xp: Number(user.xp) || 0, adventClaimDate: already };
    }
    const xpGain = 20;
    const newXp = (Number(user.xp) || 0) + xpGain;
    const now = new Date().toISOString();
    await dbRun(
        `UPDATE users SET xp = ?, adventClaimDate = ?, updatedAt = ? WHERE email = ?`,
        [newXp, key, now, cleanEmail]
    );
    const updated = await getUserByEmail(cleanEmail);
    return { ok: true, xpGain, xp: Number(updated.xp) || newXp, adventClaimDate: key };
}

/**
 * Master-only: XP an einen Account vergeben (oder abziehen).
 * amount kann positiv oder negativ sein; XP fällt nie unter 0.
 */
export async function grantUserXp(email, amount) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const delta = Math.trunc(Number(amount));
    if (!cleanEmail || !Number.isFinite(delta) || delta === 0) {
        return { ok: false, error: 'invalid' };
    }
    // Sicherheit: einzelne Vergabe begrenzen
    if (Math.abs(delta) > 100000) {
        return { ok: false, error: 'amount_too_large' };
    }
    const user = await getUserByEmail(cleanEmail);
    if (!user) return { ok: false, error: 'not_found' };
    const prevXp = Math.max(0, Number(user.xp) || 0);
    const newXp = Math.max(0, prevXp + delta);
    const now = new Date().toISOString();
    await dbRun(
        `UPDATE users SET xp = ?, updatedAt = ? WHERE email = ?`,
        [newXp, now, cleanEmail]
    );
    const updated = await getUserByEmail(cleanEmail);
    return {
        ok: true,
        email: cleanEmail,
        xpGain: newXp - prevXp,
        xp: Number(updated?.xp) || newXp,
        previousXp: prevXp
    };
}


// --- User reports ---
export async function createUserReport({ reporterEmail, reporterName, targetEmail, targetName, reason, details }) {
    const reporter = String(reporterEmail || '').trim().toLowerCase();
    const target = String(targetEmail || '').trim().toLowerCase();
    if (!reporter || !target || !reason) return { ok: false, error: 'invalid' };
    if (reporter === target) return { ok: false, error: 'self' };
    // Rate limit: max 5 open reports per reporter
    const openCount = await dbGet(
        `SELECT COUNT(*) AS c FROM user_reports WHERE reporterEmail = ? AND status = 'open'`,
        [reporter]
    );
    if ((Number(openCount?.c) || 0) >= 5) return { ok: false, error: 'limit' };
    // Duplicate open report same target
    const dup = await dbGet(
        `SELECT id FROM user_reports WHERE reporterEmail = ? AND targetEmail = ? AND status = 'open'`,
        [reporter, target]
    );
    if (dup) return { ok: false, error: 'duplicate' };
    const now = new Date().toISOString();
    const r = await dbRun(
        `INSERT INTO user_reports (reporterEmail, reporterName, targetEmail, targetName, reason, details, status, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`,
        [reporter, String(reporterName || '').slice(0, 80), target, String(targetName || '').slice(0, 80),
         String(reason).slice(0, 120), String(details || '').slice(0, 1000), now]
    );
    return { ok: true, id: r?.lastID };
}

export async function listUserReports(status = 'open') {
    const st = String(status || 'open').toLowerCase();
    if (st === 'all') {
        return dbAll(`SELECT * FROM user_reports ORDER BY createdAt DESC LIMIT 200`) || [];
    }
    return dbAll(`SELECT * FROM user_reports WHERE status = ? ORDER BY createdAt DESC LIMIT 200`, [st]) || [];
}

export async function resolveUserReport(id, resolvedBy, status = 'resolved') {
    const now = new Date().toISOString();
    await dbRun(
        `UPDATE user_reports SET status = ?, resolvedAt = ?, resolvedBy = ? WHERE id = ?`,
        [status, now, String(resolvedBy || '').toLowerCase(), Number(id)]
    );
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
    const existing = await dbGet(
        `SELECT id, status FROM ban_appeals WHERE email = ? AND status = 'open'`,
        [clean]
    );
    if (existing) return { ok: false, error: 'already_open', id: existing.id };
    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + 24 * 60 * 60 * 1000).toISOString();
    const r = await dbRun(
        `INSERT INTO ban_appeals (email, name, banReason, message, status, createdAt, expiresAt)
         VALUES (?, ?, ?, ?, 'open', ?, ?)`,
        [clean, String(name || user.name || '').slice(0, 80), String(banReason || user.banReason || '').slice(0, 300), msg.slice(0, 1500), now, expiresAt]
    );
    return { ok: true, id: r?.lastID, expiresAt };
}


/** Einsprüche älter als 24h (oder expiresAt) als abgelaufen schließen → Bann bleibt */
export async function expireOpenAppeals() {
    const now = Date.now();
    const open = await dbAll(`SELECT id, createdAt, expiresAt FROM ban_appeals WHERE status = 'open'`) || [];
    let n = 0;
    for (const a of open) {
        let expMs = a.expiresAt ? Date.parse(a.expiresAt) : NaN;
        if (!Number.isFinite(expMs) && a.createdAt) {
            expMs = Date.parse(a.createdAt) + 24 * 60 * 60 * 1000;
        }
        if (Number.isFinite(expMs) && now >= expMs) {
            await dbRun(
                `UPDATE ban_appeals SET status = 'expired', resolvedAt = ?, resolvedBy = 'system', resolution = 'expired' WHERE id = ? AND status = 'open'`,
                [new Date().toISOString(), a.id]
            );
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
    try { await expireOpenAppeals(); } catch (_) {}
    const st = String(status || 'open').toLowerCase();
    let appeals;
    if (st === 'all') {
        appeals = await dbAll(`SELECT * FROM ban_appeals ORDER BY createdAt DESC LIMIT 100`) || [];
    } else {
        appeals = await dbAll(`SELECT * FROM ban_appeals WHERE status = ? ORDER BY createdAt DESC LIMIT 100`, [st]) || [];
    }
    const out = [];
    for (const a of appeals) {
        const votes = await dbAll(`SELECT * FROM appeal_votes WHERE appealId = ?`, [a.id]) || [];
        const exp = getAppealExpiryInfo(a);
        out.push({ ...a, votes, expiresAt: exp.expiresAt || a.expiresAt || '', remainingMs: exp.remainingMs });
    }
    return out;
}

export async function getBanAppeal(id) {
    const a = await dbGet(`SELECT * FROM ban_appeals WHERE id = ?`, [Number(id)]);
    if (!a) return null;
    const votes = await dbAll(`SELECT * FROM appeal_votes WHERE appealId = ?`, [a.id]) || [];
    return { ...a, votes };
}


/** Offene Einsprüche, bei denen der Admin/Master noch nicht abgestimmt hat */
export async function listPendingAppealsForVoter(voterEmail) {
    try { await expireOpenAppeals(); } catch (_) {}
    const voter = String(voterEmail || '').trim().toLowerCase();
    if (!voter) return [];
    const open = await dbAll(`SELECT * FROM ban_appeals WHERE status = 'open' ORDER BY createdAt ASC`) || [];
    const out = [];
    for (const a of open) {
        const exp = getAppealExpiryInfo(a);
        if (exp.expired) continue;
        const myVote = await dbGet(
            `SELECT vote FROM appeal_votes WHERE appealId = ? AND voterEmail = ?`,
            [a.id, voter]
        );
        if (myVote) continue;
        const votes = await dbAll(`SELECT * FROM appeal_votes WHERE appealId = ?`, [a.id]) || [];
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
    try { await expireOpenAppeals(); } catch (_) {}
    const appeal = await getBanAppeal(id);
    if (!appeal) return { ok: false, error: 'not_found' };
    if (appeal.status !== 'open') return { ok: false, error: 'closed', appeal };
    const exp = getAppealExpiryInfo(appeal);
    if (exp.expired) {
        await dbRun(
            `UPDATE ban_appeals SET status = 'expired', resolvedAt = ?, resolvedBy = 'system', resolution = 'expired' WHERE id = ? AND status = 'open'`,
            [new Date().toISOString(), id]
        );
        return { ok: false, error: 'expired', appeal: await getBanAppeal(id) };
    }
    // upsert vote
    const now = new Date().toISOString();
    const existing = await dbGet(`SELECT vote FROM appeal_votes WHERE appealId = ? AND voterEmail = ?`, [id, voter]);
    if (existing) {
        await dbRun(`UPDATE appeal_votes SET vote = ?, voterRole = ?, createdAt = ? WHERE appealId = ? AND voterEmail = ?`,
            [v, String(voterRole || ''), now, id, voter]);
    } else {
        await dbRun(`INSERT INTO appeal_votes (appealId, voterEmail, vote, voterRole, createdAt) VALUES (?, ?, ?, ?, ?)`,
            [id, voter, v, String(voterRole || ''), now]);
    }
    const updated = await getBanAppeal(id);
    // Weight: master = 2, admin = 1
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
        await dbRun(
            `UPDATE ban_appeals SET status = 'resolved_unban', resolvedAt = ?, resolvedBy = ?, resolution = 'unban' WHERE id = ?`,
            [now, voter, id]
        );
        await unbanUser(appeal.email, true);
        return { ok: true, resolved: 'unban', appeal: await getBanAppeal(id) };
    }
    if (resolved === 'keep') {
        await dbRun(
            `UPDATE ban_appeals SET status = 'resolved_keep', resolvedAt = ?, resolvedBy = ?, resolution = 'keep' WHERE id = ?`,
            [now, voter, id]
        );
        return { ok: true, resolved: 'keep', appeal: await getBanAppeal(id) };
    }
    return { ok: true, resolved: null, appeal: updated, weights: { unban: unbanW, keep: keepW } };
}


// ==============================================================================
// Admin Applications (Bewerbungsverfahren)
// ==============================================================================

const ADMIN_APP_DURATION_MS = 3 * 24 * 60 * 60 * 1000; // 3 Tage

export async function createAdminApplication({ email, name, answers }) {
    const clean = String(email || '').trim().toLowerCase();
    if (!clean) return { ok: false, error: 'invalid' };
    const user = await getUserByEmail(clean);
    if (!user) return { ok: false, error: 'not_found' };
    const role = String(user.role || 'user').toLowerCase();
    if (role === 'admin' || role === 'master') return { ok: false, error: 'already_staff' };
    if (user.banned) return { ok: false, error: 'banned' };

    // Nur eine offene Bewerbung pro Account
    const existing = await dbGet(
        `SELECT id FROM admin_applications WHERE lower(email) = ? AND status = 'open' LIMIT 1`,
        [clean]
    );
    if (existing) return { ok: false, error: 'already_open', id: existing.id };

    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + ADMIN_APP_DURATION_MS).toISOString();
    const answersJson = typeof answers === 'string' ? answers : JSON.stringify(answers || {});
    const r = await dbRun(
        `INSERT INTO admin_applications (email, name, answers, status, createdAt, expiresAt)
         VALUES (?, ?, ?, 'open', ?, ?)`,
        [clean, String(name || user.name || '').slice(0, 80), answersJson.slice(0, 8000), now, expiresAt]
    );
    return { ok: true, id: r?.lastID, expiresAt };
}

/** Offene Bewerbungen ablaufen lassen (3 Tage): nach Stimmen entscheiden, sonst ablehnen */
export async function expireOpenApplications() {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const open = await dbAll(`SELECT id, email, createdAt, expiresAt FROM admin_applications WHERE status = 'open'`) || [];
    let n = 0;
    for (const a of open) {
        let expMs = a.expiresAt ? Date.parse(a.expiresAt) : NaN;
        if (!Number.isFinite(expMs) && a.createdAt) {
            expMs = Date.parse(a.createdAt) + ADMIN_APP_DURATION_MS;
        }
        if (!(Number.isFinite(expMs) && nowMs >= expMs)) continue;

        const votes = await dbAll(`SELECT * FROM application_votes WHERE applicationId = ?`, [a.id]) || [];
        let approveW = 0, rejectW = 0;
        for (const vo of votes) {
            const w = String(vo.voterRole || '').toLowerCase() === 'master' ? 2 : 1;
            if (vo.vote === 'approve') approveW += w;
            else if (vo.vote === 'reject') rejectW += w;
        }
        // Nach Frist: Mehrheit der Gewichtungen; bei Gleichstand oder ohne Stimmen → ablehnen
        if (approveW > rejectW) {
            await dbRun(
                `UPDATE admin_applications SET status = 'resolved_approve', resolvedAt = ?, resolvedBy = 'system', resolution = 'approve' WHERE id = ? AND status = 'open'`,
                [nowIso, a.id]
            );
            try { await updateUserRole(a.email, 'admin'); } catch (_) {}
        } else {
            await dbRun(
                `UPDATE admin_applications SET status = 'expired', resolvedAt = ?, resolvedBy = 'system', resolution = 'reject' WHERE id = ? AND status = 'open'`,
                [nowIso, a.id]
            );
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
    const a = await dbGet(`SELECT * FROM admin_applications WHERE id = ?`, [Number(id)]);
    if (!a) return null;
    const votes = await dbAll(`SELECT * FROM application_votes WHERE applicationId = ?`, [a.id]) || [];
    let answers = a.answers;
    try {
        if (typeof answers === 'string') answers = JSON.parse(answers || '{}');
    } catch (_) {
        answers = {};
    }
    return { ...a, answers, votes };
}

export async function listAdminApplications(status = 'open', viewerEmail = '') {
    try { await expireOpenApplications(); } catch (_) {}
    const st = String(status || 'open').toLowerCase();
    let apps;
    if (st === 'all') {
        apps = await dbAll(`SELECT * FROM admin_applications ORDER BY createdAt DESC LIMIT 100`) || [];
    } else {
        apps = await dbAll(`SELECT * FROM admin_applications WHERE status = ? ORDER BY createdAt DESC LIMIT 100`, [st]) || [];
    }
    const staffCount = await countStaffVoters();
    const out = [];
    for (const a of apps) {
        const votes = await dbAll(`SELECT * FROM application_votes WHERE applicationId = ?`, [a.id]) || [];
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

/** Offene Bewerbungen, bei denen der Admin/Master noch nicht abgestimmt hat */
export async function listPendingApplicationsForVoter(voterEmail) {
    try { await expireOpenApplications(); } catch (_) {}
    const voter = String(voterEmail || '').trim().toLowerCase();
    if (!voter) return [];
    const open = await dbAll(`SELECT * FROM admin_applications WHERE status = 'open' ORDER BY createdAt ASC`) || [];
    const staffCount = await countStaffVoters();
    const out = [];
    for (const a of open) {
        const exp = getApplicationExpiryInfo(a);
        if (exp.expired) continue;
        const myVote = await dbGet(
            `SELECT vote FROM application_votes WHERE applicationId = ? AND voterEmail = ?`,
            [a.id, voter]
        );
        if (myVote) continue;
        const votes = await dbAll(`SELECT * FROM application_votes WHERE applicationId = ?`, [a.id]) || [];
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

/** Anzahl aktueller Admins + Masters (für „alle haben abgestimmt“) */
export async function countStaffVoters() {
    const rows = await dbAll(
        `SELECT email, role FROM users WHERE lower(role) IN ('admin', 'master') AND (banned IS NULL OR banned = 0 OR banned = '0')`
    ) || [];
    return rows.length;
}

export async function voteOnAdminApplication({ applicationId, voterEmail, vote, voterRole }) {
    const id = Number(applicationId);
    const voter = String(voterEmail || '').trim().toLowerCase();
    const v = String(vote || '').trim().toLowerCase();
    if (!id || !voter || !['approve', 'reject'].includes(v)) return { ok: false, error: 'invalid' };
    try { await expireOpenApplications(); } catch (_) {}
    const app = await getAdminApplication(id);
    if (!app) return { ok: false, error: 'not_found' };
    if (app.status !== 'open') return { ok: false, error: 'closed', application: app };
    const exp = getApplicationExpiryInfo(app);
    if (exp.expired) {
        await dbRun(
            `UPDATE admin_applications SET status = 'expired', resolvedAt = ?, resolvedBy = 'system', resolution = 'reject' WHERE id = ? AND status = 'open'`,
            [new Date().toISOString(), id]
        );
        return { ok: false, error: 'expired', application: await getAdminApplication(id) };
    }
    // upsert vote
    const now = new Date().toISOString();
    const existing = await dbGet(`SELECT vote FROM application_votes WHERE applicationId = ? AND voterEmail = ?`, [id, voter]);
    if (existing) {
        await dbRun(
            `UPDATE application_votes SET vote = ?, voterRole = ?, createdAt = ? WHERE applicationId = ? AND voterEmail = ?`,
            [v, String(voterRole || ''), now, id, voter]
        );
    } else {
        await dbRun(
            `INSERT INTO application_votes (applicationId, voterEmail, vote, voterRole, createdAt) VALUES (?, ?, ?, ?, ?)`,
            [id, voter, v, String(voterRole || ''), now]
        );
    }
    const updated = await getAdminApplication(id);
    // Weight: master = 2, admin = 1
    let approveW = 0, rejectW = 0;
    for (const vo of (updated.votes || [])) {
        const w = String(vo.voterRole || '').toLowerCase() === 'master' ? 2 : 1;
        if (vo.vote === 'approve') approveW += w;
        else if (vo.vote === 'reject') rejectW += w;
    }

    const staffCount = await countStaffVoters();
    const uniqueVoters = (updated.votes || []).length;
    // Entscheidung erst, wenn ALLE Admins/Masters abgestimmt haben (oder nach Frist in expireOpenApplications)
    const allVoted = staffCount > 0 && uniqueVoters >= staffCount;

    let resolved = null;
    if (allVoted) {
        if (approveW > rejectW) resolved = 'approve';
        else resolved = 'reject'; // Gleichstand oder mehr Reject → ablehnen
    }

    if (resolved === 'approve') {
        await dbRun(
            `UPDATE admin_applications SET status = 'resolved_approve', resolvedAt = ?, resolvedBy = ?, resolution = 'approve' WHERE id = ?`,
            [now, voter, id]
        );
        // Rolle auf admin setzen
        await updateUserRole(app.email, 'admin');
        return { ok: true, resolved: 'approve', application: sanitizeApplicationForClient(await getAdminApplication(id), voter), weights: { approve: approveW, reject: rejectW }, staffCount, allVoted: true };
    }
    if (resolved === 'reject') {
        await dbRun(
            `UPDATE admin_applications SET status = 'resolved_reject', resolvedAt = ?, resolvedBy = ?, resolution = 'reject' WHERE id = ?`,
            [now, voter, id]
        );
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

/** Bewerber-E-Mail und Voter-E-Mails für Client-Antworten entfernen */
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
    // Keine E-Mails an den Client – nur aggregierte Infos
    const votesPublic = rawVotes.map((v) => ({
        vote: v.vote,
        voterRole: v.voterRole,
        createdAt: v.createdAt || null
    }));
    const { email, ...rest } = app;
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
