import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import dotenv from 'dotenv';
import webpush from 'web-push';
import {
    getBerlinDayKey,
    getBerlinWeekKey,
    getBerlinSeasonKey,
    getDayEndIso,
    getWeekEndIso,
    getSeasonInfo,
    getSeasonTiers,
    computeSeasonTier,
    getDailyChallengesForKey,
    getWeeklyChallengesForKey,
    ACHIEVEMENT_REWARDS,
    parseJsonArray,
    parseJsonObject,
    filterActiveTempBadges
} from './lib/progression.mjs';
import {
    isHeiligabendSpecial,
    getHeiligabendBadgeId,
    isValidBirthDateString,
    isBirthdayToday,
    getBirthdayBadgeId
} from './lib/lobby-policy.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config();

function resolveDatabasePath() {
    const raw = String(process.env.DATABASE_PATH || 'wop.sqlite').trim();
    return path.isAbsolute(raw) ? raw : path.resolve(__dirname, raw);
}

let _driverType = null; // 'sqlite3' | 'node:sqlite'
let _sqlite3Db = null;
let _nodeSqliteDb = null;
let _initPromise = null;

function sanitizeParams(params = []) {
    if (!Array.isArray(params)) return [];
    return params.map((v) => {
        if (v === undefined) return null;
        if (typeof v === 'boolean') return v ? 1 : 0;
        return v;
    });
}

async function openSqliteConnection() {
    if (_driverType && (_sqlite3Db || _nodeSqliteDb)) return;

    const dbPath = resolveDatabasePath();
    const dbDir = path.dirname(dbPath);
    if (dbDir && !fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
    }

    // 1) Primär: natives sqlite3-Modul (wie im Original / Ubuntu-Server)
    try {
        const sqlite3Mod = await import('sqlite3');
        const sqlite3 = (sqlite3Mod.default || sqlite3Mod).verbose();
        const candidate = await new Promise((resolve, reject) => {
            const conn = new sqlite3.Database(dbPath, (err) => {
                if (err) return reject(err);
                conn.get('SELECT 1 AS ok', (err2) => {
                    if (err2) return reject(err2);
                    resolve(conn);
                });
            });
        });
        _sqlite3Db = candidate;
        _driverType = 'sqlite3';
        await dbExec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 10000; PRAGMA foreign_keys = OFF;');
        console.log(`✅ SQLite-Datenbankverbindung hergestellt (sqlite3): ${dbPath}`);
        return;
    } catch (sqlite3Err) {
        // Fallback auf Node 22+ built-in node:sqlite (öffnet exakt dieselbe wop.sqlite-Datei ohne GLIBC_2.38-Abhängigkeit)
        try {
            const nodeSqlite = await import('node:sqlite');
            const DatabaseSync = nodeSqlite.DatabaseSync;
            const candidate = new DatabaseSync(dbPath);
            candidate.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 10000; PRAGMA foreign_keys = OFF;');
            _nodeSqliteDb = candidate;
            _driverType = 'node:sqlite';
            console.log(`✅ SQLite-Datenbankverbindung hergestellt (node:sqlite): ${dbPath}`);
            return;
        } catch (nodeSqliteErr) {
            console.error('❌ SQLite-Verbindung fehlgeschlagen (sqlite3 & node:sqlite):', sqlite3Err?.message, nodeSqliteErr?.message);
            throw sqlite3Err;
        }
    }
}

async function ensureConnected() {
    if (_driverType && (_sqlite3Db || _nodeSqliteDb)) return;
    if (!_initPromise) {
        _initPromise = openSqliteConnection().catch((err) => {
            _initPromise = null;
            throw err;
        });
    }
    await _initPromise;
}

async function dbExec(sql) {
    await ensureConnected();
    if (_driverType === 'sqlite3') {
        return new Promise((resolve, reject) => {
            _sqlite3Db.exec(sql, (err) => (err ? reject(err) : resolve()));
        });
    }
    _nodeSqliteDb.exec(sql);
}

export async function dbRun(sql, params = []) {
    await ensureConnected();
    const p = sanitizeParams(params);
    if (_driverType === 'sqlite3') {
        return new Promise((resolve, reject) => {
            _sqlite3Db.run(sql, p, function (err) {
                if (err) return reject(err);
                resolve({ lastID: Number(this?.lastID || 0), changes: Number(this?.changes || 0) });
            });
        });
    }
    const stmt = _nodeSqliteDb.prepare(sql);
    const info = stmt.run(...p);
    return {
        lastID: Number(info?.lastInsertRowid || 0),
        changes: Number(info?.changes || 0)
    };
}

export async function dbGet(sql, params = []) {
    await ensureConnected();
    const p = sanitizeParams(params);
    if (_driverType === 'sqlite3') {
        return new Promise((resolve, reject) => {
            _sqlite3Db.get(sql, p, (err, row) => {
                if (err) return reject(err);
                resolve(row ? { ...row } : undefined);
            });
        });
    }
    const stmt = _nodeSqliteDb.prepare(sql);
    const row = stmt.get(...p);
    return row ? { ...row } : undefined;
}

export async function dbAll(sql, params = []) {
    await ensureConnected();
    const p = sanitizeParams(params);
    if (_driverType === 'sqlite3') {
        return new Promise((resolve, reject) => {
            _sqlite3Db.all(sql, p, (err, rows) => {
                if (err) return reject(err);
                resolve(Array.isArray(rows) ? rows.map(r => ({ ...r })) : []);
            });
        });
    }
    const stmt = _nodeSqliteDb.prepare(sql);
    const rows = stmt.all(...p);
    return Array.isArray(rows) ? rows.map(r => ({ ...r })) : [];
}

// Kompatibles db-Interface für sqlite3-Signaturen
export const db = {
    configure: () => {},
    serialize: (fn) => { if (typeof fn === 'function') fn(); },
    prepare: (sql) => ({
        get: (...args) => {
            if (_nodeSqliteDb) return _nodeSqliteDb.prepare(sql).get(...sanitizeParams(args));
            return null;
        },
        all: (...args) => {
            if (_nodeSqliteDb) return _nodeSqliteDb.prepare(sql).all(...sanitizeParams(args));
            return [];
        },
        run: (...args) => {
            if (_nodeSqliteDb) return _nodeSqliteDb.prepare(sql).run(...sanitizeParams(args));
            return { changes: 0 };
        }
    }),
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

async function ensureColumns(tableName, columns) {
    const existing = await dbAll(`PRAGMA table_info(${tableName})`);
    const existingNames = new Set(existing.map(c => String(c.name || '').toLowerCase()));
    for (const [colName, colDef] of columns) {
        if (!existingNames.has(colName.toLowerCase())) {
            await dbRun(`ALTER TABLE ${tableName} ADD COLUMN ${colName} ${colDef}`);
        }
    }
}

export async function initializeDatabase() {
    await ensureConnected();

    await dbExec(`
        CREATE TABLE IF NOT EXISTS users (
            email TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            passHash TEXT NOT NULL,
            role TEXT DEFAULT 'user',
            xp INTEGER DEFAULT 0,
            coins INTEGER DEFAULT 50,
            monthlyCoins INTEGER DEFAULT 0,
            monthlyCoinsMonth TEXT DEFAULT '',
            bestMonthlyCoins INTEGER DEFAULT 0,
            bestMonthlyMonth TEXT DEFAULT '',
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
            presenceStatus TEXT DEFAULT 'online',
            totalPlaySeconds INTEGER DEFAULT 0,
            playSessionCount INTEGER DEFAULT 0,
            emailVerified INTEGER DEFAULT 1,
            verificationCode TEXT DEFAULT '',
            verificationExpires TEXT DEFAULT '',
            verificationAttempts INTEGER DEFAULT 0,
            lastIp TEXT DEFAULT '',
            banned INTEGER DEFAULT 0,
            banReason TEXT DEFAULT '',
            bannedAt TEXT DEFAULT '',
            bannedBy TEXT DEFAULT '',
            warnCount INTEGER DEFAULT 0,
            warnNotes TEXT DEFAULT '[]',
            adventClaimDate TEXT DEFAULT '',
            heiligabendClaimDate TEXT DEFAULT '',
            birthDate TEXT DEFAULT '',
            birthdayClaimYear TEXT DEFAULT '',
            resetCode TEXT DEFAULT '',
            resetExpires TEXT DEFAULT '',
            resetAttempts INTEGER DEFAULT 0,
            eliminationWins INTEGER DEFAULT 0,
            eliminationPlayed INTEGER DEFAULT 0,
            leaksTriggered INTEGER DEFAULT 0,
            investigatorPoints INTEGER DEFAULT 0,
            roundsSurvived INTEGER DEFAULT 0,
            challengesCompleted INTEGER DEFAULT 0,
            seasonKey TEXT DEFAULT '',
            seasonXp INTEGER DEFAULT 0,
            seasonClaimedTiers TEXT DEFAULT '[]',
            challengeProgress TEXT DEFAULT '{}',
            tempBadges TEXT DEFAULT '[]',
            claimedAchievements TEXT DEFAULT '[]',
            lastActive DATETIME DEFAULT CURRENT_TIMESTAMP,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS friends (
            userEmail TEXT NOT NULL,
            friendEmail TEXT NOT NULL,
            PRIMARY KEY (userEmail, friendEmail)
        );

        CREATE TABLE IF NOT EXISTS friend_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fromEmail TEXT NOT NULL,
            fromName TEXT DEFAULT '',
            toEmail TEXT NOT NULL,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS direct_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fromEmail TEXT NOT NULL,
            fromName TEXT DEFAULT '',
            toEmail TEXT NOT NULL,
            text TEXT NOT NULL,
            read INTEGER DEFAULT 0,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS invites (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fromEmail TEXT NOT NULL,
            fromName TEXT DEFAULT '',
            toEmail TEXT NOT NULL,
            lobbyCode TEXT NOT NULL,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS feedback (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            name TEXT DEFAULT '',
            type TEXT NOT NULL,
            text TEXT NOT NULL,
            errorCode TEXT DEFAULT '',
            analysis TEXT DEFAULT '',
            meta TEXT DEFAULT '',
            status TEXT DEFAULT 'open',
            statusUpdatedAt TEXT DEFAULT '',
            statusUpdatedBy TEXT DEFAULT '',
            statusPendingNotify INTEGER DEFAULT 0,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS lobbies (
            code TEXT PRIMARY KEY,
            hostEmail TEXT NOT NULL,
            settings TEXT DEFAULT '{}',
            state TEXT DEFAULT '{}',
            updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS server_settings (
            key TEXT PRIMARY KEY,
            value TEXT
        );

        CREATE TABLE IF NOT EXISTS push_subscriptions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            endpoint TEXT UNIQUE NOT NULL,
            p256dh TEXT DEFAULT '',
            auth TEXT DEFAULT '',
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS user_reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            reporterEmail TEXT NOT NULL,
            reporterName TEXT DEFAULT '',
            targetEmail TEXT NOT NULL,
            targetName TEXT DEFAULT '',
            reason TEXT NOT NULL,
            details TEXT DEFAULT '',
            status TEXT DEFAULT 'open',
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            resolvedAt TEXT DEFAULT '',
            resolvedBy TEXT DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS ban_appeals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            name TEXT DEFAULT '',
            banReason TEXT DEFAULT '',
            message TEXT NOT NULL,
            status TEXT DEFAULT 'open',
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            expiresAt TEXT DEFAULT '',
            resolvedAt TEXT DEFAULT '',
            resolvedBy TEXT DEFAULT '',
            resolution TEXT DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS appeal_votes (
            appealId INTEGER NOT NULL,
            voterEmail TEXT NOT NULL,
            vote TEXT NOT NULL,
            voterRole TEXT DEFAULT '',
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (appealId, voterEmail)
        );

        CREATE TABLE IF NOT EXISTS admin_applications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            name TEXT DEFAULT '',
            answers TEXT DEFAULT '{}',
            status TEXT DEFAULT 'open',
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            expiresAt TEXT DEFAULT '',
            resolvedAt TEXT DEFAULT '',
            resolvedBy TEXT DEFAULT '',
            resolution TEXT DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS application_votes (
            applicationId INTEGER NOT NULL,
            voterEmail TEXT NOT NULL,
            vote TEXT NOT NULL,
            voterRole TEXT DEFAULT '',
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (applicationId, voterEmail)
        );

        CREATE TABLE IF NOT EXISTS ip_bans (
            ip TEXT PRIMARY KEY,
            reason TEXT DEFAULT '',
            bannedBy TEXT DEFAULT '',
            relatedEmail TEXT DEFAULT '',
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS user_ip_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            ip TEXT NOT NULL,
            seenAt DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS user_period_stats (
            email TEXT NOT NULL,
            periodType TEXT NOT NULL,
            periodKey TEXT NOT NULL,
            xpEarned INTEGER DEFAULT 0,
            coinsEarned INTEGER DEFAULT 0,
            truthCount INTEGER DEFAULT 0,
            dareCount INTEGER DEFAULT 0,
            playSeconds INTEGER DEFAULT 0,
            sessionCount INTEGER DEFAULT 0,
            activeDays TEXT DEFAULT '[]',
            bestStreak INTEGER DEFAULT 0,
            jokersUsed INTEGER DEFAULT 0,
            updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (email, periodType, periodKey)
        );

        CREATE TABLE IF NOT EXISTS custom_stickers (
            id TEXT PRIMARY KEY,
            slot INTEGER NOT NULL UNIQUE,
            label TEXT NOT NULL,
            labelDe TEXT DEFAULT '',
            labelEn TEXT DEFAULT '',
            labelNl TEXT DEFAULT '',
            src TEXT NOT NULL,
            createdBy TEXT DEFAULT '',
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS season_history (
            email TEXT NOT NULL,
            seasonKey TEXT NOT NULL,
            seasonXp INTEGER DEFAULT 0,
            maxTier INTEGER DEFAULT 0,
            eliminationWins INTEGER DEFAULT 0,
            investigatorPoints INTEGER DEFAULT 0,
            finishedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (email, seasonKey)
        );

        CREATE INDEX IF NOT EXISTS idx_users_name_lower ON users(LOWER(name));
        CREATE INDEX IF NOT EXISTS idx_dm_pair ON direct_messages(fromEmail, toEmail);
        CREATE INDEX IF NOT EXISTS idx_ip_history_email ON user_ip_history(email, seenAt);
        CREATE INDEX IF NOT EXISTS idx_ip_history_ip ON user_ip_history(ip, seenAt);
        CREATE INDEX IF NOT EXISTS idx_period_stats_email ON user_period_stats(email, periodType, periodKey);
        CREATE INDEX IF NOT EXISTS idx_custom_stickers_slot ON custom_stickers(slot);
        CREATE INDEX IF NOT EXISTS idx_season_history_email ON season_history(email, seasonKey);
    `);

    // Schema-Migrationen für bestehende ältere wop.sqlite-Datenbanken
    await ensureColumns('users', [
        ['bestMonthlyCoins', 'INTEGER DEFAULT 0'],
        ['bestMonthlyMonth', "TEXT DEFAULT ''"],
        ['presenceStatus', "TEXT DEFAULT 'online'"],
        ['totalPlaySeconds', 'INTEGER DEFAULT 0'],
        ['playSessionCount', 'INTEGER DEFAULT 0'],
        ['emailVerified', 'INTEGER DEFAULT 1'],
        ['verificationCode', "TEXT DEFAULT ''"],
        ['verificationExpires', "TEXT DEFAULT ''"],
        ['verificationAttempts', 'INTEGER DEFAULT 0'],
        ['lastIp', "TEXT DEFAULT ''"],
        ['banned', 'INTEGER DEFAULT 0'],
        ['banReason', "TEXT DEFAULT ''"],
        ['bannedAt', "TEXT DEFAULT ''"],
        ['bannedBy', "TEXT DEFAULT ''"],
        ['warnCount', 'INTEGER DEFAULT 0'],
        ['warnNotes', "TEXT DEFAULT '[]'"],
        ['adventClaimDate', "TEXT DEFAULT ''"],
        ['heiligabendClaimDate', "TEXT DEFAULT ''"],
        ['birthDate', "TEXT DEFAULT ''"],
        ['birthdayClaimYear', "TEXT DEFAULT ''"],
        ['resetCode', "TEXT DEFAULT ''"],
        ['resetExpires', "TEXT DEFAULT ''"],
        ['resetAttempts', 'INTEGER DEFAULT 0'],
        ['lastMonthlyRecapSeen', "TEXT DEFAULT ''"],
        ['lastYearlyRecapSeen', "TEXT DEFAULT ''"],
        ['privacyPolicyVersion', "TEXT DEFAULT ''"],
        ['privacyPolicyAcceptedAt', "TEXT DEFAULT ''"],
        ['eliminationWins', 'INTEGER DEFAULT 0'],
        ['eliminationPlayed', 'INTEGER DEFAULT 0'],
        ['leaksTriggered', 'INTEGER DEFAULT 0'],
        ['investigatorPoints', 'INTEGER DEFAULT 0'],
        ['roundsSurvived', 'INTEGER DEFAULT 0'],
        ['challengesCompleted', 'INTEGER DEFAULT 0'],
        ['seasonKey', "TEXT DEFAULT ''"],
        ['seasonXp', 'INTEGER DEFAULT 0'],
        ['seasonClaimedTiers', "TEXT DEFAULT '[]'"],
        ['challengeProgress', "TEXT DEFAULT '{}'"],
        ['tempBadges', "TEXT DEFAULT '[]'"],
        ['claimedAchievements', "TEXT DEFAULT '[]'"],
        ['lastActive', 'DATETIME DEFAULT CURRENT_TIMESTAMP']
    ]);

    await ensureColumns('feedback', [
        ['errorCode', "TEXT DEFAULT ''"],
        ['analysis', "TEXT DEFAULT ''"],
        ['meta', "TEXT DEFAULT ''"],
        ['status', "TEXT DEFAULT 'open'"],
        ['statusUpdatedAt', "TEXT DEFAULT ''"],
        ['statusUpdatedBy', "TEXT DEFAULT ''"],
        ['statusPendingNotify', 'INTEGER DEFAULT 0']
    ]);

    await ensureColumns('ban_appeals', [
        ['expiresAt', "TEXT DEFAULT ''"]
    ]);

    // Veraltete Online-/Lobby-Flags beim Serverstart bereinigen
    await dbRun("UPDATE users SET isOnline = 0, currentLobby = ''");

    // Nur in Entwicklungsumgebung & bei komplett leerer Datenbank ein einziges Testkonto anlegen
    const isProductionEnv = String(process.env.NODE_ENV || '').trim().toLowerCase() === 'production';
    const countRow = await dbGet('SELECT COUNT(*) AS cnt FROM users');
    const existingCount = Number(countRow?.cnt || 0);
    if (!isProductionEnv && existingCount === 0) {
        const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
        const devTestAccount = {
            email: 'spieler@wop.test',
            name: 'TestSpieler',
            passHash: hashPasswordServer(sha256('TestPassword123!')),
            role: 'user',
            coins: 500,
            xp: 120,
            avatarEmote: '😎'
        };
        await createUser({
            email: devTestAccount.email,
            name: devTestAccount.name,
            passHash: devTestAccount.passHash,
            role: devTestAccount.role,
            emailVerified: 1
        });
        await dbRun(
            'UPDATE users SET coins = ?, xp = ?, avatarEmote = ? WHERE email = ?',
            [devTestAccount.coins, devTestAccount.xp, devTestAccount.avatarEmote, devTestAccount.email]
        );
    }

    const totalUsers = await dbGet('SELECT COUNT(*) AS cnt FROM users');
    console.log(`✅ SQLite-Datenbank initialisiert (${Number(totalUsers?.cnt || 0)} Konten geladen).`);
}

// ==============================================================================
// User Management
// ==============================================================================

async function formatUser(row) {
    if (!row) return null;
    const cleanEmail = String(row.email).trim().toLowerCase();
    const friendRows = await dbAll('SELECT friendEmail FROM friends WHERE userEmail = ?', [cleanEmail]);
    const friends = friendRows.map(f => f.friendEmail);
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
    const row = await dbGet('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    return formatUser(row);
}

export async function setPrivacyPolicyConsent(email, version) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) throw new Error('E-Mail-Adresse fehlt.');
    const acceptedAt = new Date().toISOString();
    await dbRun(
        'UPDATE users SET privacyPolicyVersion = ?, privacyPolicyAcceptedAt = ?, updatedAt = ? WHERE email = ?',
        [String(version), acceptedAt, acceptedAt, cleanEmail]
    );
    return acceptedAt;
}

export async function getUsersByEmailOrName(identifier) {
    if (!identifier) return [];
    const clean = String(identifier).trim().toLowerCase();
    if (!clean) return [];
    const direct = await dbGet('SELECT * FROM users WHERE email = ?', [clean]);
    if (direct) return [await formatUser(direct)];
    if (!clean.includes('@')) {
        const rows = await dbAll('SELECT * FROM users WHERE LOWER(TRIM(name)) = ?', [clean]);
        const formatted = [];
        for (const row of rows) {
            formatted.push(await formatUser(row));
        }
        return formatted;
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

export function sha256Hex(value) {
    return crypto.createHash('sha256').update(String(value || '')).digest('hex');
}

export function normalizeClientPassDigest({ password, passHash } = {}) {
    const h = String(passHash || '').trim().toLowerCase();
    if (/^[a-f0-9]{64}$/.test(h)) return h;
    if (password !== undefined && password !== null && String(password) !== '') {
        return sha256Hex(String(password));
    }
    return '';
}

export function hashPasswordServer(digestOrRaw) {
    const raw = String(digestOrRaw || '').trim();
    if (!raw) throw new Error('Password required');
    const digest = /^[a-f0-9]{64}$/i.test(raw) ? raw.toLowerCase() : sha256Hex(raw);
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(digest, salt, 64).toString('hex');
    return `scrypt$${salt}$${derived}`;
}

export function verifyPasswordServer({ password, passHash } = {}, storedHash = '') {
    const stored = String(storedHash || '').trim();
    const clientDigest = normalizeClientPassDigest({ password, passHash });
    if (!stored || !clientDigest) return { valid: false, needsUpgrade: false };

    if (stored.startsWith('scrypt$')) {
        const parts = stored.split('$');
        if (parts.length !== 3) return { valid: false, needsUpgrade: false };
        const [, salt, expectedHex] = parts;
        if (!salt || !/^[a-f0-9]+$/i.test(expectedHex)) return { valid: false, needsUpgrade: false };
        try {
            const actualBuf = crypto.scryptSync(clientDigest, salt, 64);
            const expectedBuf = Buffer.from(expectedHex, 'hex');
            if (actualBuf.length !== expectedBuf.length) return { valid: false, needsUpgrade: false };
            return { valid: crypto.timingSafeEqual(actualBuf, expectedBuf), needsUpgrade: false };
        } catch (_) {
            return { valid: false, needsUpgrade: false };
        }
    }

    if (/^[a-f0-9]{64}$/i.test(stored)) {
        try {
            const a = Buffer.from(clientDigest, 'utf8');
            const b = Buffer.from(stored.toLowerCase(), 'utf8');
            if (a.length !== b.length) return { valid: false, needsUpgrade: false };
            const valid = crypto.timingSafeEqual(a, b);
            return { valid, needsUpgrade: valid };
        } catch (_) {
            return { valid: false, needsUpgrade: false };
        }
    }

    return { valid: false, needsUpgrade: false };
}

export async function createUser({ email, name, passHash, role = 'user', emailVerified = 1, verificationCode = '', verificationExpires = '' }) {
    const cleanEmail = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    const verified = emailVerified ? 1 : 0;
    const storedPassHash = String(passHash || '').startsWith('scrypt$') ? passHash : hashPasswordServer(passHash);
    await dbRun(
        `INSERT INTO users (
            email, name, passHash, role, xp, coins, monthlyCoins, monthlyCoinsMonth,
            bestMonthlyCoins, bestMonthlyMonth, streak, gameStreak, accessory, avatarEmote,
            items, themes, badges, emotes, truthCount, dareCount, jokerSkip, jokerForce,
            jokersUsedSkip, jokersUsedForce, lastLoginDate, theme, isOnline, currentLobby,
            presenceStatus, totalPlaySeconds, playSessionCount, emailVerified, verificationCode,
            verificationExpires, verificationAttempts, lastIp, banned, banReason, bannedAt, bannedBy, warnCount, warnNotes,
            adventClaimDate, heiligabendClaimDate, birthDate, birthdayClaimYear, resetCode, resetExpires, resetAttempts, lastActive, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, 0, 50, 0, '', 0, '', 0, 0, '', '😊', '[]', '[]', '[]', '[]', 0, 0, 0, 0, 0, 0, '', 'theme-default', 0, '', 'online', 0, 0, ?, ?, ?, 0, '', 0, '', '', '', 0, '[]', '', '', '', '', '', '', 0, ?, ?, ?)`,
        [
            cleanEmail,
            String(name || '').trim(),
            storedPassHash,
            role,
            verified,
            verificationCode || '',
            verificationExpires || '',
            now,
            now,
            now
        ]
    );
    return getUserByEmail(cleanEmail);
}

export function generateVerificationCode() {
    return String(crypto.randomInt(100000, 1000000));
}

export async function setVerificationCode(email, code, expiresIso) {
    const cleanEmail = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    await dbRun(
        'UPDATE users SET verificationCode = ?, verificationExpires = ?, verificationAttempts = 0, updatedAt = ? WHERE email = ?',
        [code, expiresIso, now, cleanEmail]
    );
}

export async function incrementVerificationAttempts(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return 0;
    const row = await dbGet('SELECT verificationAttempts FROM users WHERE email = ?', [cleanEmail]);
    if (!row) return 0;
    const now = new Date().toISOString();
    const next = (Number(row.verificationAttempts) || 0) + 1;
    if (next >= 5) {
        await dbRun(
            "UPDATE users SET verificationAttempts = ?, verificationCode = '', verificationExpires = '', updatedAt = ? WHERE email = ?",
            [next, now, cleanEmail]
        );
    } else {
        await dbRun(
            'UPDATE users SET verificationAttempts = ?, updatedAt = ? WHERE email = ?',
            [next, now, cleanEmail]
        );
    }
    return next;
}

export async function markEmailVerified(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    await dbRun(
        "UPDATE users SET emailVerified = 1, verificationCode = '', verificationExpires = '', verificationAttempts = 0, updatedAt = ? WHERE email = ?",
        [now, cleanEmail]
    );
    return getUserByEmail(cleanEmail);
}

export async function updateUnverifiedRegistration(email, { name, passHash, verificationCode = '', verificationExpires = '' }) {
    const cleanEmail = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    const storedPassHash = String(passHash || '').startsWith('scrypt$') ? passHash : hashPasswordServer(passHash);
    await dbRun(
        'UPDATE users SET name = ?, passHash = ?, verificationCode = ?, verificationExpires = ?, verificationAttempts = 0, updatedAt = ? WHERE email = ? AND emailVerified = 0',
        [String(name || '').trim(), storedPassHash, verificationCode || '', verificationExpires || '', now, cleanEmail]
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

    const now = new Date().toISOString();
    const nonNegInt = (val, fallback) => {
        if (val === undefined) return fallback;
        const n = Number(val);
        if (!Number.isFinite(n)) return fallback;
        return Math.max(0, Math.floor(n));
    };
    const name = data.name !== undefined ? String(data.name).trim().slice(0, 48) : existing.name;
    const passHash = existing.passHash;
    const role = existing.role;
    const xp = nonNegInt(data.xp, existing.xp);
    const coins = nonNegInt(data.coins, existing.coins);
    const monthlyCoins = nonNegInt(data.monthlyCoins, existing.monthlyCoins);
    const monthlyCoinsMonth = data.monthlyCoinsMonth !== undefined ? String(data.monthlyCoinsMonth || '').slice(0, 16) : existing.monthlyCoinsMonth;
    const bestMonthlyCoins = nonNegInt(data.bestMonthlyCoins, Number(existing.bestMonthlyCoins) || 0);
    const bestMonthlyMonth = data.bestMonthlyMonth !== undefined ? String(data.bestMonthlyMonth || '').slice(0, 16) : (existing.bestMonthlyMonth || '');
    const streak = nonNegInt(data.streak, existing.streak);
    const gameStreak = nonNegInt(data.gameStreak, existing.gameStreak);
    const accessory = data.accessory !== undefined ? String(data.accessory || '').slice(0, 64) : existing.accessory;
    const avatarEmote = data.avatarEmote !== undefined ? String(data.avatarEmote || '').slice(0, 32) : existing.avatarEmote;
    const sanitizeStringList = (arr, fallback, maxLen = 200, itemMax = 80) => {
        if (!Array.isArray(arr)) return JSON.stringify(Array.isArray(fallback) ? fallback : []);
        const seen = new Set();
        const out = [];
        for (const entry of arr) {
            if (typeof entry !== 'string') continue;
            const s = entry.trim().slice(0, itemMax);
            if (!s || seen.has(s)) continue;
            seen.add(s);
            out.push(s);
            if (out.length >= maxLen) break;
        }
        return JSON.stringify(out);
    };
    const items = sanitizeStringList(data.items, existing.items, 120, 80);
    const themes = sanitizeStringList(data.themes, existing.themes, 60, 64);
    const badges = sanitizeStringList(data.badges, existing.badges, 100, 80);
    const emotes = sanitizeStringList(data.emotes, existing.emotes, 80, 32);
    const truthCount = nonNegInt(data.truthCount, existing.truthCount);
    const dareCount = nonNegInt(data.dareCount, existing.dareCount);
    const jokerSkip = nonNegInt(data.jokerSkip, existing.jokerSkip);
    const jokerForce = nonNegInt(data.jokerForce, existing.jokerForce);
    const jokersUsedSkip = nonNegInt(data.jokersUsedSkip, existing.jokersUsedSkip);
    const jokersUsedForce = nonNegInt(data.jokersUsedForce, existing.jokersUsedForce);
    const lastLoginDate = data.lastLoginDate !== undefined ? String(data.lastLoginDate || '').slice(0, 32) : existing.lastLoginDate;
    const theme = data.theme !== undefined ? String(data.theme || '').slice(0, 64) : existing.theme;
    const isOnline = data.isOnline !== undefined ? (data.isOnline ? 1 : 0) : (existing.isOnline ? 1 : 0);
    const currentLobby = data.currentLobby !== undefined ? String(data.currentLobby || '').slice(0, 32) : existing.currentLobby;
    const presenceStatus = data.presenceStatus !== undefined
        ? normalizePresenceStatus(data.presenceStatus)
        : normalizePresenceStatus(existing.presenceStatus);
    const existingPlaySec = Math.max(0, Number(existing.totalPlaySeconds) || 0);
    const existingSessions = Math.max(0, Number(existing.playSessionCount) || 0);
    const totalPlaySeconds = data.totalPlaySeconds !== undefined
        ? Math.max(existingPlaySec, Math.max(0, Number(data.totalPlaySeconds) || 0))
        : existingPlaySec;
    const playSessionCount = data.playSessionCount !== undefined
        ? Math.max(existingSessions, Math.max(0, Number(data.playSessionCount) || 0))
        : existingSessions;

    await dbRun(
        `UPDATE users SET
            name = ?, passHash = ?, role = ?, xp = ?, coins = ?, monthlyCoins = ?, monthlyCoinsMonth = ?,
            bestMonthlyCoins = ?, bestMonthlyMonth = ?, streak = ?, gameStreak = ?, accessory = ?, avatarEmote = ?,
            items = ?, themes = ?, badges = ?, emotes = ?, truthCount = ?, dareCount = ?, jokerSkip = ?, jokerForce = ?,
            jokersUsedSkip = ?, jokersUsedForce = ?, lastLoginDate = ?, theme = ?, isOnline = ?, currentLobby = ?,
            presenceStatus = ?, totalPlaySeconds = ?, playSessionCount = ?, lastActive = ?, updatedAt = ?
        WHERE email = ?`,
        [
            name, passHash, role, xp, coins, monthlyCoins, monthlyCoinsMonth,
            bestMonthlyCoins, bestMonthlyMonth, streak, gameStreak, accessory, avatarEmote,
            items, themes, badges, emotes, truthCount, dareCount, jokerSkip, jokerForce,
            jokersUsedSkip, jokersUsedForce, lastLoginDate, theme, isOnline, currentLobby,
            presenceStatus, totalPlaySeconds, playSessionCount, now, now, cleanEmail
        ]
    );

    try {
        const deltaXp = Math.max(0, (Number(xp) || 0) - (Number(existing.xp) || 0));
        const sameMonth = String(monthlyCoinsMonth || '') === String(existing.monthlyCoinsMonth || '');
        const deltaMonthlyCoins = sameMonth
            ? Math.max(0, (Number(monthlyCoins) || 0) - (Number(existing.monthlyCoins) || 0))
            : Math.max(0, Number(monthlyCoins) || 0);
        const deltaRawCoins = Math.max(0, (Number(coins) || 0) - (Number(existing.coins) || 0));
        const deltaCoins = Math.max(deltaMonthlyCoins, deltaRawCoins);
        const deltaTruth = Math.max(0, (Number(truthCount) || 0) - (Number(existing.truthCount) || 0));
        const deltaDare = Math.max(0, (Number(dareCount) || 0) - (Number(existing.dareCount) || 0));
        const prevJokers = (Number(existing.jokersUsedSkip) || 0) + (Number(existing.jokersUsedForce) || 0);
        const nextJokers = (Number(jokersUsedSkip) || 0) + (Number(jokersUsedForce) || 0);
        const deltaJokers = Math.max(0, nextJokers - prevJokers);
        const peakStreak = Math.max(Number(streak) || 0, Number(gameStreak) || 0);
        const loginChanged = lastLoginDate && lastLoginDate !== (existing.lastLoginDate || '');
        if (deltaXp > 0 || deltaCoins > 0 || deltaTruth > 0 || deltaDare > 0 || deltaJokers > 0 || loginChanged) {
            await recordPeriodStatsDelta(cleanEmail, {
                xpEarned: deltaXp,
                coinsEarned: deltaCoins,
                truthCount: deltaTruth,
                dareCount: deltaDare,
                jokersUsed: deltaJokers,
                bestStreak: peakStreak,
                markActiveDay: true
            });
        }
    } catch (_) {}

    return getUserByEmail(cleanEmail);
}

export async function recordUserPlayTime(email, elapsedSeconds) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const sec = Math.min(43200, Math.max(0, Math.floor(Number(elapsedSeconds) || 0)));
    if (!cleanEmail || sec < 1) return { ok: false, error: 'invalid' };
    const existing = await dbGet('SELECT totalPlaySeconds, playSessionCount FROM users WHERE email = ?', [cleanEmail]);
    if (!existing) return { ok: false, error: 'not_found' };
    const newTotal = Math.max(0, Number(existing.totalPlaySeconds) || 0) + sec;
    const newCount = Math.max(0, Number(existing.playSessionCount) || 0) + 1;
    const now = new Date().toISOString();
    await dbRun(
        'UPDATE users SET totalPlaySeconds = ?, playSessionCount = ?, lastActive = ?, updatedAt = ? WHERE email = ?',
        [newTotal, newCount, now, now, cleanEmail]
    );
    try {
        await recordPeriodStatsDelta(cleanEmail, {
            playSeconds: sec,
            sessionCount: 1,
            markActiveDay: true
        });
    } catch (_) {}
    return {
        ok: true,
        addedSeconds: sec,
        totalPlaySeconds: newTotal,
        playSessionCount: newCount
    };
}

export async function setOnlineStatus(email, isOnline, currentLobby = null, presenceStatus = null) {
    if (!email) return;
    const cleanEmail = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    const sets = ['isOnline = ?', 'lastActive = ?'];
    const params = [isOnline ? 1 : 0, now];
    if (currentLobby !== null && currentLobby !== undefined) {
        sets.push('currentLobby = ?');
        params.push(currentLobby);
    }
    if (presenceStatus !== null && presenceStatus !== undefined) {
        sets.push('presenceStatus = ?');
        params.push(normalizePresenceStatus(presenceStatus));
    }
    params.push(cleanEmail);
    await dbRun(`UPDATE users SET ${sets.join(', ')} WHERE email = ?`, params);
}

export async function setPresenceStatus(email, presenceStatus) {
    if (!email) return null;
    const cleanEmail = String(email).trim().toLowerCase();
    const status = normalizePresenceStatus(presenceStatus);
    const isOnline = status === 'offline' ? 0 : 1;
    const now = new Date().toISOString();
    await dbRun(
        'UPDATE users SET presenceStatus = ?, isOnline = ?, lastActive = ? WHERE email = ?',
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
    await dbRun("UPDATE users SET currentLobby = '' WHERE currentLobby = ?", [cleanCode]);
}

export async function searchUsers(query, limit = 40) {
    const q = String(query || '').trim().toLowerCase();
    const lim = Math.max(1, Math.min(parseInt(limit, 10) || 40, 200));
    const rows = q
        ? await dbAll(
            'SELECT email, name, role, isOnline, avatarEmote, presenceStatus FROM users WHERE email LIKE ? OR LOWER(name) LIKE ? LIMIT ?',
            [`%${q}%`, `%${q}%`, lim]
        )
        : await dbAll(
            'SELECT email, name, role, isOnline, avatarEmote, presenceStatus FROM users LIMIT ?',
            [lim]
        );
    return rows.map(r => ({
        email: r.email,
        name: r.name,
        role: r.role,
        isOnline: Boolean(r.isOnline),
        avatarEmote: r.avatarEmote,
        presenceStatus: normalizePresenceStatus(r.presenceStatus)
    }));
}

export async function getAllUsers() {
    const rows = await dbAll('SELECT * FROM users ORDER BY createdAt DESC');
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
    const rows = await dbAll(
        `SELECT email, name, xp, coins, monthlyCoins, monthlyCoinsMonth, bestMonthlyCoins, bestMonthlyMonth,
                streak, accessory, avatarEmote, eliminationWins, eliminationPlayed, leaksTriggered,
                investigatorPoints, roundsSurvived, challengesCompleted, seasonKey, seasonXp, tempBadges
         FROM users`
    );
    const nowMs = Date.now();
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
        avatarEmote: r.avatarEmote || '😊',
        eliminationWins: Number(r.eliminationWins) || 0,
        eliminationPlayed: Number(r.eliminationPlayed) || 0,
        leaksTriggered: Number(r.leaksTriggered) || 0,
        investigatorPoints: Number(r.investigatorPoints) || 0,
        roundsSurvived: Number(r.roundsSurvived) || 0,
        challengesCompleted: Number(r.challengesCompleted) || 0,
        seasonKey: r.seasonKey || '',
        seasonXp: Number(r.seasonXp) || 0,
        tempBadges: filterActiveTempBadges(r.tempBadges, nowMs)
    }));
}

export async function updateUserRole(email, newRole) {
    const cleanEmail = String(email).trim().toLowerCase();
    const role = String(newRole || 'user').trim().toLowerCase();
    const now = new Date().toISOString();
    await dbRun('UPDATE users SET role = ?, updatedAt = ? WHERE email = ?', [role, now, cleanEmail]);
}

export async function updateUserPassword(email, newPassHash) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawHash = String(newPassHash || '').trim();
    if (!cleanEmail || !rawHash) return null;
    const storedPassHash = rawHash.startsWith('scrypt$') ? rawHash : hashPasswordServer(rawHash);
    const now = new Date().toISOString();
    await dbRun('UPDATE users SET passHash = ?, updatedAt = ? WHERE email = ?', [storedPassHash, now, cleanEmail]);
    return getUserByEmail(cleanEmail);
}

export async function setPasswordResetCode(email, codeHash, expiresIso) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !codeHash) return;
    const now = new Date().toISOString();
    await dbRun(
        'UPDATE users SET resetCode = ?, resetExpires = ?, resetAttempts = 0, updatedAt = ? WHERE email = ?',
        [String(codeHash), String(expiresIso || ''), now, cleanEmail]
    );
}

export async function incrementPasswordResetAttempts(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return 0;
    const row = await dbGet('SELECT resetAttempts FROM users WHERE email = ?', [cleanEmail]);
    if (!row) return 0;
    const now = new Date().toISOString();
    const next = (Number(row.resetAttempts) || 0) + 1;
    if (next >= 5) {
        await dbRun(
            "UPDATE users SET resetAttempts = ?, resetCode = '', resetExpires = '', updatedAt = ? WHERE email = ?",
            [next, now, cleanEmail]
        );
    } else {
        await dbRun(
            'UPDATE users SET resetAttempts = ?, updatedAt = ? WHERE email = ?',
            [next, now, cleanEmail]
        );
    }
    return next;
}

export async function clearPasswordResetCode(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return;
    const now = new Date().toISOString();
    await dbRun(
        "UPDATE users SET resetCode = '', resetExpires = '', resetAttempts = 0, updatedAt = ? WHERE email = ?",
        [now, cleanEmail]
    );
}

export async function completePasswordReset(email, newPassHash) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawHash = String(newPassHash || '').trim();
    if (!cleanEmail || !rawHash) return null;
    const storedPassHash = rawHash.startsWith('scrypt$') ? rawHash : hashPasswordServer(rawHash);
    const now = new Date().toISOString();
    await dbRun(
        "UPDATE users SET passHash = ?, emailVerified = 1, verificationCode = '', verificationExpires = '', verificationAttempts = 0, resetCode = '', resetExpires = '', resetAttempts = 0, updatedAt = ? WHERE email = ?",
        [storedPassHash, now, cleanEmail]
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
    await dbRun('DELETE FROM user_ip_history WHERE email = ?', [cleanEmail]);
    await dbRun('DELETE FROM user_reports WHERE reporterEmail = ? OR targetEmail = ?', [cleanEmail, cleanEmail]);
    await dbRun('DELETE FROM appeal_votes WHERE voterEmail = ? OR appealId IN (SELECT id FROM ban_appeals WHERE email = ?)', [cleanEmail, cleanEmail]);
    await dbRun('DELETE FROM ban_appeals WHERE email = ?', [cleanEmail]);
    await dbRun('DELETE FROM application_votes WHERE voterEmail = ? OR applicationId IN (SELECT id FROM admin_applications WHERE LOWER(email) = ?)', [cleanEmail, cleanEmail]);
    await dbRun('DELETE FROM admin_applications WHERE LOWER(email) = ?', [cleanEmail]);
    await dbRun('DELETE FROM user_period_stats WHERE email = ?', [cleanEmail]);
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
    return rows.map(u => ({
        email: u.email,
        name: u.name,
        role: u.role,
        isOnline: Boolean(u.isOnline),
        currentLobby: u.currentLobby,
        avatarEmote: u.avatarEmote,
        presenceStatus: normalizePresenceStatus(u.presenceStatus),
        lastActive: u.lastActive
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

    const already = await dbGet('SELECT 1 AS ok FROM friends WHERE userEmail = ? AND friendEmail = ?', [fEmail, tEmail]);
    if (already) return { alreadyFriends: true };

    const existing = await dbGet('SELECT * FROM friend_requests WHERE fromEmail = ? AND toEmail = ?', [fEmail, tEmail]);
    if (existing) return existing;

    const now = new Date().toISOString();
    const res = await dbRun(
        'INSERT INTO friend_requests (fromEmail, fromName, toEmail, createdAt) VALUES (?, ?, ?, ?)',
        [fEmail, fromName || '', tEmail, now]
    );
    return { id: res.lastID, fromEmail: fEmail, fromName, toEmail: tEmail };
}

export async function getFriendRequests(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    return dbAll('SELECT * FROM friend_requests WHERE toEmail = ? ORDER BY createdAt DESC', [cleanEmail]);
}

export async function deleteFriendRequest(id) {
    const numId = Number(id);
    await dbRun('DELETE FROM friend_requests WHERE id = ?', [numId]);
}

// ==============================================================================
// Direct Messages
// ==============================================================================

export async function saveDirectMessage(fromEmail, fromName, toEmail, text) {
    const fEmail = String(fromEmail).trim().toLowerCase();
    const tEmail = String(toEmail).trim().toLowerCase();
    const now = new Date().toISOString();
    const res = await dbRun(
        'INSERT INTO direct_messages (fromEmail, fromName, toEmail, text, read, createdAt) VALUES (?, ?, ?, ?, 0, ?)',
        [fEmail, fromName || '', tEmail, text, now]
    );
    return {
        id: res.lastID,
        fromEmail: fEmail,
        fromName: fromName || '',
        toEmail: tEmail,
        text,
        read: 0,
        createdAt: now
    };
}

export async function getDirectMessages(me, other, limit = 50) {
    const m = String(me).trim().toLowerCase();
    const o = String(other).trim().toLowerCase();
    const lim = Math.max(1, Math.min(parseInt(limit, 10) || 50, 500));
    const rows = await dbAll(
        `SELECT * FROM (
            SELECT * FROM direct_messages
            WHERE (fromEmail = ? AND toEmail = ?) OR (fromEmail = ? AND toEmail = ?)
            ORDER BY id DESC
            LIMIT ?
        ) ORDER BY id ASC`,
        [m, o, o, m, lim]
    );
    return rows;
}

export async function markDirectMessagesRead(me, other) {
    const m = String(me).trim().toLowerCase();
    const o = String(other).trim().toLowerCase();
    await dbRun('UPDATE direct_messages SET read = 1 WHERE toEmail = ? AND fromEmail = ? AND read = 0', [m, o]);
}

export async function getUnreadDmCount(email) {
    const m = String(email).trim().toLowerCase();
    const row = await dbGet('SELECT COUNT(*) AS cnt FROM direct_messages WHERE toEmail = ? AND read = 0', [m]);
    return Number(row?.cnt || 0);
}

export async function getDmConversations(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return [];
    const rows = await dbAll(
        'SELECT * FROM direct_messages WHERE fromEmail = ? OR toEmail = ? ORDER BY id DESC',
        [cleanEmail, cleanEmail]
    );
    const byOther = new Map();
    for (const m of rows) {
        const otherEmail = m.fromEmail === cleanEmail ? m.toEmail : m.fromEmail;
        if (!byOther.has(otherEmail)) {
            byOther.set(otherEmail, m);
        }
    }
    const out = [];
    for (const [otherEmail, m] of byOther.entries()) {
        const u = await dbGet('SELECT name, avatarEmote, isOnline, presenceStatus FROM users WHERE email = ?', [otherEmail]);
        const unreadRow = await dbGet(
            'SELECT COUNT(*) AS cnt FROM direct_messages WHERE toEmail = ? AND fromEmail = ? AND read = 0',
            [cleanEmail, otherEmail]
        );
        out.push({
            ...m,
            partnerName: u?.name || null,
            partnerAvatar: u?.avatarEmote || null,
            partnerOnline: Boolean(u?.isOnline),
            partnerPresenceStatus: normalizePresenceStatus(u?.presenceStatus),
            otherEmail,
            unreadCount: Number(unreadRow?.cnt || 0)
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
    const now = new Date().toISOString();
    const res = await dbRun(
        'INSERT INTO invites (fromEmail, fromName, toEmail, lobbyCode, createdAt) VALUES (?, ?, ?, ?, ?)',
        [fEmail, fromName || '', tEmail, code, now]
    );
    return { id: res.lastID, fromEmail: fEmail, fromName, toEmail: tEmail, lobbyCode: code };
}

export async function getInvites(email) {
    const cleanEmail = String(email).trim().toLowerCase();
    return dbAll('SELECT * FROM invites WHERE toEmail = ? ORDER BY createdAt DESC', [cleanEmail]);
}

export async function deleteInvite(id) {
    const numId = Number(id);
    await dbRun('DELETE FROM invites WHERE id = ?', [numId]);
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
        const existing = await dbGet(
            "SELECT id FROM feedback WHERE LOWER(email) = ? AND LOWER(type) = 'rating' LIMIT 1",
            [cleanEmail]
        );
        if (existing) {
            const err = new Error('ALREADY_RATED');
            err.code = 'ALREADY_RATED';
            throw err;
        }
    }

    const now = new Date().toISOString();
    const res = await dbRun(
        'INSERT INTO feedback (email, name, type, text, errorCode, analysis, meta, status, statusUpdatedAt, statusUpdatedBy, statusPendingNotify, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [cleanEmail, name || '', cleanType, text, errorCode, analysis, meta, 'open', '', '', 0, now]
    );
    return { id: res.lastID, success: true, errorCode, status: 'open' };
}

export async function getAllFeedback() {
    return dbAll('SELECT * FROM feedback ORDER BY createdAt DESC');
}

export async function getFeedbackById(id) {
    const numId = Number(id);
    if (!Number.isFinite(numId) || numId <= 0) return null;
    return dbGet('SELECT * FROM feedback WHERE id = ?', [numId]);
}

export async function updateFeedbackStatus(id, status, updatedBy = '') {
    const numId = Number(id);
    const normalized = ['open', 'in_progress', 'resolved'].includes(String(status || '').trim().toLowerCase())
        ? String(status).trim().toLowerCase()
        : null;
    if (!Number.isFinite(numId) || numId <= 0 || !normalized) return null;
    const existing = await getFeedbackById(numId);
    if (!existing) return null;
    const now = new Date().toISOString();
    const cleanUpdater = String(updatedBy || '').trim().toLowerCase();
    const pendingNotify = (normalized === 'in_progress' && String(existing.status || 'open').toLowerCase() !== 'in_progress') ? 1 : (normalized === 'in_progress' ? Number(existing.statusPendingNotify || 0) : 0);
    await dbRun(
        'UPDATE feedback SET status = ?, statusUpdatedAt = ?, statusUpdatedBy = ?, statusPendingNotify = ? WHERE id = ?',
        [normalized, now, cleanUpdater, pendingNotify, numId]
    );
    return getFeedbackById(numId);
}

export async function getUserFeedback(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return [];
    return dbAll(
        "SELECT id, email, name, type, text, errorCode, status, statusUpdatedAt, statusUpdatedBy, statusPendingNotify, createdAt FROM feedback WHERE LOWER(email) = ? AND LOWER(type) != 'rating' ORDER BY createdAt DESC",
        [cleanEmail]
    );
}

export async function getPendingFeedbackNotifications(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return [];
    return dbAll(
        "SELECT id, type, text, errorCode, status, statusUpdatedAt, statusUpdatedBy, createdAt FROM feedback WHERE LOWER(email) = ? AND status = 'in_progress' AND statusPendingNotify = 1 ORDER BY statusUpdatedAt DESC",
        [cleanEmail]
    );
}

export async function ackFeedbackNotifications(email, ids = null) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return;
    if (Array.isArray(ids) && ids.length > 0) {
        const cleanIds = ids.map(n => Number(n)).filter(n => Number.isFinite(n) && n > 0);
        if (!cleanIds.length) return;
        const placeholders = cleanIds.map(() => '?').join(',');
        await dbRun(
            `UPDATE feedback SET statusPendingNotify = 0 WHERE LOWER(email) = ? AND id IN (${placeholders})`,
            [cleanEmail, ...cleanIds]
        );
    } else {
        await dbRun(
            'UPDATE feedback SET statusPendingNotify = 0 WHERE LOWER(email) = ?',
            [cleanEmail]
        );
    }
}

export async function deleteFeedback(id) {
    const numId = Number(id);
    await dbRun('DELETE FROM feedback WHERE id = ?', [numId]);
}

export async function getRatingSummary() {
    const rows = await dbAll("SELECT * FROM feedback WHERE LOWER(type) = 'rating'");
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
    const row = await dbGet(
        "SELECT id FROM feedback WHERE LOWER(email) = ? AND LOWER(type) = 'rating' LIMIT 1",
        [clean]
    );
    return Boolean(row);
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
    const pubRow = await dbGet("SELECT value FROM server_settings WHERE key = 'vapid_public_key'");
    const privRow = await dbGet("SELECT value FROM server_settings WHERE key = 'vapid_private_key'");
    if (pubRow?.value && privRow?.value) {
        return { publicKey: pubRow.value, privateKey: privRow.value };
    }
    const newKeys = webpush.generateVAPIDKeys();
    await dbRun(
        "INSERT INTO server_settings (key, value) VALUES ('vapid_public_key', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [newKeys.publicKey]
    );
    await dbRun(
        "INSERT INTO server_settings (key, value) VALUES ('vapid_private_key', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [newKeys.privateKey]
    );
    return newKeys;
}

export async function getOrInitSessionSecret() {
    const row = await dbGet("SELECT value FROM server_settings WHERE key = 'session_secret'");
    if (row?.value && String(row.value).trim().length >= 32) {
        return String(row.value).trim();
    }
    const secret = crypto.randomBytes(32).toString('hex');
    await dbRun(
        "INSERT INTO server_settings (key, value) VALUES ('session_secret', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [secret]
    );
    return secret;
}

const DEFAULT_CONTENT_FILTER_SETTINGS = {
    chatFilterEnabled: true,
    kidsFilterEnabled: true,
    updatedAt: null,
    updatedBy: ''
};

export async function getContentFilterSettings() {
    try {
        const row = await dbGet("SELECT value FROM server_settings WHERE key = 'content_filter_settings'");
        if (!row?.value) {
            return { ...DEFAULT_CONTENT_FILTER_SETTINGS };
        }
        const parsed = safeJsonParse(row.value, {});
        return {
            chatFilterEnabled: typeof parsed.chatFilterEnabled === 'boolean' ? parsed.chatFilterEnabled : true,
            kidsFilterEnabled: typeof parsed.kidsFilterEnabled === 'boolean' ? parsed.kidsFilterEnabled : true,
            updatedAt: parsed.updatedAt || null,
            updatedBy: parsed.updatedBy || ''
        };
    } catch (_) {
        return { ...DEFAULT_CONTENT_FILTER_SETTINGS };
    }
}

export async function setContentFilterSettings(patch = {}) {
    const current = await getContentFilterSettings();
    const next = {
        chatFilterEnabled: typeof patch.chatFilterEnabled === 'boolean' ? patch.chatFilterEnabled : current.chatFilterEnabled,
        kidsFilterEnabled: typeof patch.kidsFilterEnabled === 'boolean' ? patch.kidsFilterEnabled : current.kidsFilterEnabled,
        updatedAt: new Date().toISOString(),
        updatedBy: String(patch.updatedBy || current.updatedBy || '').trim().toLowerCase()
    };
    await dbRun(
        "INSERT INTO server_settings (key, value) VALUES ('content_filter_settings', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [JSON.stringify(next)]
    );
    return next;
}

const DEFAULT_ADMIN_EVENT_SETTINGS = {
    doubleXpEnabled: false,
    doubleCoinsEnabled: false,
    applicationsOpen: true,
    updatedAt: null,
    updatedBy: ''
};

export async function getAdminEventSettings() {
    try {
        const row = await dbGet("SELECT value FROM server_settings WHERE key = 'admin_event_settings'");
        if (!row?.value) {
            return { ...DEFAULT_ADMIN_EVENT_SETTINGS };
        }
        const parsed = safeJsonParse(row.value, {});
        return {
            doubleXpEnabled: typeof parsed.doubleXpEnabled === 'boolean' ? parsed.doubleXpEnabled : false,
            doubleCoinsEnabled: typeof parsed.doubleCoinsEnabled === 'boolean' ? parsed.doubleCoinsEnabled : false,
            applicationsOpen: typeof parsed.applicationsOpen === 'boolean' ? parsed.applicationsOpen : true,
            updatedAt: parsed.updatedAt || null,
            updatedBy: parsed.updatedBy || ''
        };
    } catch (_) {
        return { ...DEFAULT_ADMIN_EVENT_SETTINGS };
    }
}

export async function setAdminEventSettings(patch = {}) {
    const current = await getAdminEventSettings();
    const next = {
        doubleXpEnabled: typeof patch.doubleXpEnabled === 'boolean' ? patch.doubleXpEnabled : current.doubleXpEnabled,
        doubleCoinsEnabled: typeof patch.doubleCoinsEnabled === 'boolean' ? patch.doubleCoinsEnabled : current.doubleCoinsEnabled,
        applicationsOpen: typeof patch.applicationsOpen === 'boolean' ? patch.applicationsOpen : current.applicationsOpen,
        updatedAt: new Date().toISOString(),
        updatedBy: String(patch.updatedBy || current.updatedBy || '').trim().toLowerCase()
    };
    await dbRun(
        "INSERT INTO server_settings (key, value) VALUES ('admin_event_settings', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [JSON.stringify(next)]
    );
    return next;
}

export async function savePushSubscription(email, subscription) {
    if (!email || !subscription || !subscription.endpoint) return;
    const cleanEmail = String(email).trim().toLowerCase();
    const endpoint = subscription.endpoint;
    const keys = subscription.keys || {};
    const p256dh = keys.p256dh || '';
    const auth = keys.auth || '';
    const now = new Date().toISOString();
    await dbRun(
        `INSERT INTO push_subscriptions (email, endpoint, p256dh, auth, createdAt)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(endpoint) DO UPDATE SET
            email = excluded.email,
            p256dh = excluded.p256dh,
            auth = excluded.auth`,
        [cleanEmail, endpoint, p256dh, auth, now]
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
    await dbRun('UPDATE users SET lastIp = ?, updatedAt = ? WHERE email = ?', [cleanIp, now, cleanEmail]);
    await dbRun('INSERT INTO user_ip_history (email, ip, seenAt) VALUES (?, ?, ?)', [cleanEmail, cleanIp, now]);
    const cutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
    await dbRun('DELETE FROM user_ip_history WHERE seenAt < ?', [cutoff]);
}

export async function getUserIpHistory(email, days = 14) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return [];
    const cutoff = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000).toISOString();
    await dbRun('DELETE FROM user_ip_history WHERE seenAt < ?', [cutoff]);
    return dbAll(
        'SELECT ip, seenAt FROM user_ip_history WHERE email = ? AND seenAt >= ? ORDER BY seenAt DESC',
        [cleanEmail, cutoff]
    );
}

export async function getEmailsForIp(ip, days = 14) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return [];
    const cutoff = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000).toISOString();
    const rows = await dbAll(
        'SELECT DISTINCT email FROM user_ip_history WHERE ip = ? AND seenAt >= ?',
        [cleanIp, cutoff]
    );
    return rows.map(r => r.email);
}

export async function purgeOldIpHistory(days = 14) {
    const cutoff = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000).toISOString();
    const res = await dbRun('DELETE FROM user_ip_history WHERE seenAt < ?', [cutoff]);
    return { changes: res.changes };
}

export async function isIpBanned(ip) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return null;
    const row = await dbGet('SELECT * FROM ip_bans WHERE ip = ?', [cleanIp]);
    return row || null;
}

export async function banIp(ip, reason, bannedBy, relatedEmail) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return;
    const now = new Date().toISOString();
    await dbRun(
        `INSERT INTO ip_bans (ip, reason, bannedBy, relatedEmail, createdAt)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(ip) DO UPDATE SET
            reason = excluded.reason,
            bannedBy = excluded.bannedBy,
            relatedEmail = excluded.relatedEmail,
            createdAt = excluded.createdAt`,
        [
            cleanIp,
            String(reason || '').slice(0, 500),
            String(bannedBy || '').toLowerCase(),
            String(relatedEmail || '').toLowerCase(),
            now
        ]
    );
}

export async function unbanIp(ip) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return;
    await dbRun('DELETE FROM ip_bans WHERE ip = ?', [cleanIp]);
}

export async function banUser(email, reason, bannedBy, alsoBanIp = true) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const u = await dbGet('SELECT lastIp FROM users WHERE email = ?', [cleanEmail]);
    if (!u) return null;
    const now = new Date().toISOString();
    await dbRun(
        'UPDATE users SET banned = 1, banReason = ?, bannedAt = ?, bannedBy = ?, updatedAt = ? WHERE email = ?',
        [String(reason || '').slice(0, 500), now, String(bannedBy || '').toLowerCase(), now, cleanEmail]
    );
    if (alsoBanIp && u.lastIp) {
        await banIp(u.lastIp, reason, bannedBy, cleanEmail);
    }
    return getUserByEmail(cleanEmail);
}

export async function unbanUser(email, alsoUnbanIp = true) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const u = await dbGet('SELECT lastIp FROM users WHERE email = ?', [cleanEmail]);
    if (!u) return null;
    const now = new Date().toISOString();
    await dbRun(
        "UPDATE users SET banned = 0, banReason = '', bannedAt = '', bannedBy = '', updatedAt = ? WHERE email = ?",
        [now, cleanEmail]
    );
    if (alsoUnbanIp && u.lastIp) {
        await unbanIp(u.lastIp);
    }
    return getUserByEmail(cleanEmail);
}

export async function warnUser(email, note, warnedBy) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const u = await dbGet('SELECT warnNotes FROM users WHERE email = ?', [cleanEmail]);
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
    const now = new Date().toISOString();
    await dbRun(
        'UPDATE users SET warnCount = ?, warnNotes = ?, updatedAt = ? WHERE email = ?',
        [notes.length, JSON.stringify(notes), now, cleanEmail]
    );
    return getUserByEmail(cleanEmail);
}

export async function getUsersByIp(ip) {
    const cleanIp = String(ip || '').trim();
    if (!cleanIp) return [];
    return dbAll(
        'SELECT email, name, role, banned, banReason, warnCount, lastIp, createdAt, lastActive FROM users WHERE lastIp = ? ORDER BY createdAt DESC',
        [cleanIp]
    );
}

export async function getIpBanList() {
    return dbAll('SELECT * FROM ip_bans ORDER BY createdAt DESC');
}

export async function claimAdventReward(email, dayKey) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const key = String(dayKey || '').trim();
    if (!cleanEmail || !key) return { ok: false, error: 'invalid' };
    const u = await dbGet(
        'SELECT xp, coins, monthlyCoins, monthlyCoinsMonth, bestMonthlyCoins, bestMonthlyMonth, banned, adventClaimDate FROM users WHERE email = ?',
        [cleanEmail]
    );
    if (!u) return { ok: false, error: 'not_found' };
    if (u.banned) return { ok: false, error: 'banned' };
    const already = String(u.adventClaimDate || '').trim();
    if (already === key) {
        return {
            ok: false,
            error: 'already_claimed',
            xp: Number(u.xp) || 0,
            coins: Number(u.coins) || 0,
            adventClaimDate: already
        };
    }
    const xpGain = 20;
    const coinGain = 15;
    const newXp = (Number(u.xp) || 0) + xpGain;
    const newCoins = (Number(u.coins) || 0) + coinGain;
    const currentMonth = key.slice(0, 7);
    let monthlyCoins = Number(u.monthlyCoins) || 0;
    let monthlyCoinsMonth = String(u.monthlyCoinsMonth || '').trim();
    let bestMonthlyCoins = Number(u.bestMonthlyCoins) || 0;
    let bestMonthlyMonth = String(u.bestMonthlyMonth || '').trim();
    if (monthlyCoinsMonth !== currentMonth) {
        if (monthlyCoins > bestMonthlyCoins) {
            bestMonthlyCoins = monthlyCoins;
            bestMonthlyMonth = monthlyCoinsMonth;
        }
        monthlyCoins = 0;
        monthlyCoinsMonth = currentMonth;
    }
    monthlyCoins += coinGain;
    const now = new Date().toISOString();
    await dbRun(
        `UPDATE users SET
            xp = ?, coins = ?, monthlyCoins = ?, monthlyCoinsMonth = ?,
            bestMonthlyCoins = ?, bestMonthlyMonth = ?,
            adventClaimDate = ?, updatedAt = ?
        WHERE email = ?`,
        [
            newXp, newCoins, monthlyCoins, monthlyCoinsMonth,
            bestMonthlyCoins, bestMonthlyMonth,
            key, now, cleanEmail
        ]
    );
    try {
        await recordPeriodStatsDelta(cleanEmail, { xpEarned: xpGain, coinsEarned: coinGain, markActiveDay: true });
    } catch (_) {}
    return {
        ok: true,
        xpGain,
        coinGain,
        xp: newXp,
        coins: newCoins,
        monthlyCoins,
        monthlyCoinsMonth,
        adventClaimDate: key
    };
}

export async function claimHeiligabendReward(email, dayKey) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const key = String(dayKey || '').trim();
    if (!cleanEmail || !isHeiligabendSpecial(key)) return { ok: false, error: 'invalid' };
    const u = await dbGet(
        'SELECT xp, coins, monthlyCoins, monthlyCoinsMonth, bestMonthlyCoins, bestMonthlyMonth, jokerSkip, jokerForce, badges, banned, heiligabendClaimDate FROM users WHERE email = ?',
        [cleanEmail]
    );
    if (!u) return { ok: false, error: 'not_found' };
    if (u.banned) return { ok: false, error: 'banned' };
    const already = String(u.heiligabendClaimDate || '').trim();
    if (already === key) {
        return {
            ok: false,
            error: 'already_claimed',
            xp: Number(u.xp) || 0,
            coins: Number(u.coins) || 0,
            jokerSkip: Number(u.jokerSkip) || 0,
            jokerForce: Number(u.jokerForce) || 0,
            heiligabendClaimDate: already
        };
    }
    const xpGain = 150;
    const coinGain = 100;
    const jokerSkipGain = 1;
    const jokerForceGain = 1;
    const badgeId = getHeiligabendBadgeId(key);

    const newXp = (Number(u.xp) || 0) + xpGain;
    const newCoins = (Number(u.coins) || 0) + coinGain;
    const currentMonth = key.slice(0, 7);
    let monthlyCoins = Number(u.monthlyCoins) || 0;
    let monthlyCoinsMonth = String(u.monthlyCoinsMonth || '').trim();
    let bestMonthlyCoins = Number(u.bestMonthlyCoins) || 0;
    let bestMonthlyMonth = String(u.bestMonthlyMonth || '').trim();
    if (monthlyCoinsMonth !== currentMonth) {
        if (monthlyCoins > bestMonthlyCoins) {
            bestMonthlyCoins = monthlyCoins;
            bestMonthlyMonth = monthlyCoinsMonth;
        }
        monthlyCoins = 0;
        monthlyCoinsMonth = currentMonth;
    }
    monthlyCoins += coinGain;
    const newJokerSkip = (Number(u.jokerSkip) || 0) + jokerSkipGain;
    const newJokerForce = (Number(u.jokerForce) || 0) + jokerForceGain;
    const badges = parseJsonArray(u.badges);
    if (!badges.includes(badgeId)) badges.push(badgeId);

    const now = new Date().toISOString();
    await dbRun(
        `UPDATE users SET
            xp = ?, coins = ?, monthlyCoins = ?, monthlyCoinsMonth = ?,
            bestMonthlyCoins = ?, bestMonthlyMonth = ?,
            jokerSkip = ?, jokerForce = ?, badges = ?,
            heiligabendClaimDate = ?, updatedAt = ?
        WHERE email = ?`,
        [
            newXp, newCoins, monthlyCoins, monthlyCoinsMonth,
            bestMonthlyCoins, bestMonthlyMonth,
            newJokerSkip, newJokerForce, JSON.stringify(badges),
            key, now, cleanEmail
        ]
    );
    try {
        await recordPeriodStatsDelta(cleanEmail, { xpEarned: xpGain, coinsEarned: coinGain, markActiveDay: true });
    } catch (_) {}
    return {
        ok: true,
        xpGain,
        coinGain,
        jokerSkipGain,
        jokerForceGain,
        badge: badgeId,
        xp: newXp,
        coins: newCoins,
        monthlyCoins,
        monthlyCoinsMonth,
        jokerSkip: newJokerSkip,
        jokerForce: newJokerForce,
        badges,
        heiligabendClaimDate: key
    };
}

/** Speichert das Geburtsdatum einmalig – spätere Änderungen sind strikt gesperrt. */
export async function setUserBirthDateOnce(email, birthDate, dayKey) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanDate = String(birthDate || '').trim();
    if (!cleanEmail || !isValidBirthDateString(cleanDate, dayKey)) {
        return { ok: false, error: 'invalid_date' };
    }
    const u = await dbGet('SELECT birthDate, banned FROM users WHERE email = ?', [cleanEmail]);
    if (!u) return { ok: false, error: 'not_found' };
    if (u.banned) return { ok: false, error: 'banned' };
    const existing = String(u.birthDate || '').trim();
    if (existing) {
        return { ok: false, error: 'already_set', birthDate: existing };
    }
    const now = new Date().toISOString();
    const result = await dbRun(
        "UPDATE users SET birthDate = ?, updatedAt = ? WHERE email = ? AND (birthDate IS NULL OR TRIM(birthDate) = '')",
        [cleanDate, now, cleanEmail]
    );
    if (!result || result.changes === 0) {
        const latest = await dbGet('SELECT birthDate FROM users WHERE email = ?', [cleanEmail]);
        return { ok: false, error: 'already_set', birthDate: String(latest?.birthDate || '').trim() };
    }
    return { ok: true, birthDate: cleanDate };
}

/** Löst das jährliche Geburtstagsgeschenk am eigenen Geburtstag ein (1× pro Kalenderjahr). */
export async function claimBirthdayReward(email, dayKey) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const key = String(dayKey || '').trim();
    if (!cleanEmail || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return { ok: false, error: 'invalid' };
    const u = await dbGet(
        'SELECT xp, coins, monthlyCoins, monthlyCoinsMonth, bestMonthlyCoins, bestMonthlyMonth, jokerSkip, jokerForce, badges, banned, birthDate, birthdayClaimYear FROM users WHERE email = ?',
        [cleanEmail]
    );
    if (!u) return { ok: false, error: 'not_found' };
    if (u.banned) return { ok: false, error: 'banned' };
    const birthDate = String(u.birthDate || '').trim();
    if (!birthDate) return { ok: false, error: 'no_birthdate' };
    if (!isBirthdayToday(birthDate, key)) return { ok: false, error: 'not_birthday' };

    const year = key.slice(0, 4);
    const alreadyYear = String(u.birthdayClaimYear || '').trim();
    if (alreadyYear === year) {
        return {
            ok: false,
            error: 'already_claimed',
            xp: Number(u.xp) || 0,
            coins: Number(u.coins) || 0,
            jokerSkip: Number(u.jokerSkip) || 0,
            jokerForce: Number(u.jokerForce) || 0,
            birthdayClaimYear: alreadyYear
        };
    }

    const xpGain = 150;
    const coinGain = 100;
    const jokerSkipGain = 1;
    const jokerForceGain = 1;
    const badgeId = getBirthdayBadgeId(key);

    const newXp = (Number(u.xp) || 0) + xpGain;
    const newCoins = (Number(u.coins) || 0) + coinGain;
    const currentMonth = key.slice(0, 7);
    let monthlyCoins = Number(u.monthlyCoins) || 0;
    let monthlyCoinsMonth = String(u.monthlyCoinsMonth || '').trim();
    let bestMonthlyCoins = Number(u.bestMonthlyCoins) || 0;
    let bestMonthlyMonth = String(u.bestMonthlyMonth || '').trim();
    if (monthlyCoinsMonth !== currentMonth) {
        if (monthlyCoins > bestMonthlyCoins) {
            bestMonthlyCoins = monthlyCoins;
            bestMonthlyMonth = monthlyCoinsMonth;
        }
        monthlyCoins = 0;
        monthlyCoinsMonth = currentMonth;
    }
    monthlyCoins += coinGain;
    const newJokerSkip = (Number(u.jokerSkip) || 0) + jokerSkipGain;
    const newJokerForce = (Number(u.jokerForce) || 0) + jokerForceGain;
    const badges = parseJsonArray(u.badges);
    if (!badges.includes(badgeId)) badges.push(badgeId);

    const now = new Date().toISOString();
    const updateRes = await dbRun(
        `UPDATE users SET
            xp = ?, coins = ?, monthlyCoins = ?, monthlyCoinsMonth = ?,
            bestMonthlyCoins = ?, bestMonthlyMonth = ?,
            jokerSkip = ?, jokerForce = ?, badges = ?,
            birthdayClaimYear = ?, updatedAt = ?
        WHERE email = ? AND (birthdayClaimYear IS NULL OR TRIM(birthdayClaimYear) != ?)`,
        [
            newXp, newCoins, monthlyCoins, monthlyCoinsMonth,
            bestMonthlyCoins, bestMonthlyMonth,
            newJokerSkip, newJokerForce, JSON.stringify(badges),
            year, now, cleanEmail, year
        ]
    );
    if (!updateRes || updateRes.changes === 0) {
        const latest = await dbGet('SELECT xp, coins, jokerSkip, jokerForce, birthdayClaimYear FROM users WHERE email = ?', [cleanEmail]);
        return {
            ok: false,
            error: 'already_claimed',
            xp: Number(latest?.xp) || 0,
            coins: Number(latest?.coins) || 0,
            jokerSkip: Number(latest?.jokerSkip) || 0,
            jokerForce: Number(latest?.jokerForce) || 0,
            birthdayClaimYear: String(latest?.birthdayClaimYear || year).trim()
        };
    }
    try {
        await recordPeriodStatsDelta(cleanEmail, { xpEarned: xpGain, coinsEarned: coinGain, markActiveDay: true });
    } catch (_) {}
    return {
        ok: true,
        xpGain,
        coinGain,
        jokerSkipGain,
        jokerForceGain,
        badge: badgeId,
        xp: newXp,
        coins: newCoins,
        monthlyCoins,
        monthlyCoinsMonth,
        jokerSkip: newJokerSkip,
        jokerForce: newJokerForce,
        badges,
        birthdayClaimYear: year
    };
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
    const u = await dbGet('SELECT xp FROM users WHERE email = ?', [cleanEmail]);
    if (!u) return { ok: false, error: 'not_found' };
    const prevXp = Math.max(0, Number(u.xp) || 0);
    const newXp = Math.max(0, prevXp + delta);
    const now = new Date().toISOString();
    await dbRun('UPDATE users SET xp = ?, updatedAt = ? WHERE email = ?', [newXp, now, cleanEmail]);
    if (newXp > prevXp) {
        try {
            await recordPeriodStatsDelta(cleanEmail, { xpEarned: newXp - prevXp, markActiveDay: true });
        } catch (_) {}
    }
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

    const countRow = await dbGet(
        "SELECT COUNT(*) AS cnt FROM user_reports WHERE reporterEmail = ? AND status = 'open'",
        [reporter]
    );
    if (Number(countRow?.cnt || 0) >= 5) return { ok: false, error: 'limit' };

    const dup = await dbGet(
        "SELECT id FROM user_reports WHERE reporterEmail = ? AND targetEmail = ? AND status = 'open' LIMIT 1",
        [reporter, target]
    );
    if (dup) return { ok: false, error: 'duplicate' };

    const now = new Date().toISOString();
    const res = await dbRun(
        `INSERT INTO user_reports (reporterEmail, reporterName, targetEmail, targetName, reason, details, status, createdAt, resolvedAt, resolvedBy)
         VALUES (?, ?, ?, ?, ?, ?, 'open', ?, '', '')`,
        [
            reporter,
            String(reporterName || '').slice(0, 80),
            target,
            String(targetName || '').slice(0, 80),
            String(reason).slice(0, 120),
            String(details || '').slice(0, 1000),
            now
        ]
    );
    return { ok: true, id: res.lastID };
}

export async function listUserReports(status = 'open') {
    const st = String(status || 'open').toLowerCase();
    if (st === 'all') {
        return dbAll('SELECT * FROM user_reports ORDER BY createdAt DESC LIMIT 200');
    }
    return dbAll('SELECT * FROM user_reports WHERE status = ? ORDER BY createdAt DESC LIMIT 200', [st]);
}

export async function resolveUserReport(id, resolvedBy, status = 'resolved') {
    const now = new Date().toISOString();
    const report = await dbGet('SELECT * FROM user_reports WHERE id = ?', [Number(id)]);
    await dbRun(
        'UPDATE user_reports SET status = ?, resolvedAt = ?, resolvedBy = ? WHERE id = ?',
        [status, now, String(resolvedBy || '').toLowerCase(), Number(id)]
    );
    return report || null;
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
        "SELECT id FROM ban_appeals WHERE email = ? AND status = 'open' LIMIT 1",
        [clean]
    );
    if (existing) return { ok: false, error: 'already_open', id: existing.id };

    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + 24 * 60 * 60 * 1000).toISOString();
    const res = await dbRun(
        `INSERT INTO ban_appeals (email, name, banReason, message, status, createdAt, expiresAt, resolvedAt, resolvedBy, resolution)
         VALUES (?, ?, ?, ?, 'open', ?, ?, '', '', '')`,
        [
            clean,
            String(name || user.name || '').slice(0, 80),
            String(banReason || user.banReason || '').slice(0, 300),
            msg.slice(0, 1500),
            now,
            expiresAt
        ]
    );
    return { ok: true, id: res.lastID, expiresAt };
}

export async function expireOpenAppeals() {
    const now = Date.now();
    const open = await dbAll("SELECT * FROM ban_appeals WHERE status = 'open'");
    let n = 0;
    for (const a of open) {
        let expMs = a.expiresAt ? Date.parse(a.expiresAt) : NaN;
        if (!Number.isFinite(expMs) && a.createdAt) {
            expMs = Date.parse(a.createdAt) + 24 * 60 * 60 * 1000;
        }
        if (Number.isFinite(expMs) && now >= expMs) {
            const nowIso = new Date().toISOString();
            await dbRun(
                "UPDATE ban_appeals SET status = 'expired', resolvedAt = ?, resolvedBy = 'system', resolution = 'expired' WHERE id = ?",
                [nowIso, a.id]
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
    await expireOpenAppeals();
    const st = String(status || 'open').toLowerCase();
    const appeals = st === 'all'
        ? await dbAll('SELECT * FROM ban_appeals ORDER BY createdAt DESC LIMIT 100')
        : await dbAll('SELECT * FROM ban_appeals WHERE status = ? ORDER BY createdAt DESC LIMIT 100', [st]);
    const out = [];
    for (const a of appeals) {
        const votes = await dbAll('SELECT * FROM appeal_votes WHERE appealId = ?', [a.id]);
        const exp = getAppealExpiryInfo(a);
        out.push({ ...a, votes, expiresAt: exp.expiresAt || a.expiresAt || '', remainingMs: exp.remainingMs });
    }
    return out;
}

export async function getBanAppeal(id) {
    const a = await dbGet('SELECT * FROM ban_appeals WHERE id = ?', [Number(id)]);
    if (!a) return null;
    const votes = await dbAll('SELECT * FROM appeal_votes WHERE appealId = ?', [a.id]);
    return { ...a, votes };
}

export async function listPendingAppealsForVoter(voterEmail) {
    await expireOpenAppeals();
    const voter = String(voterEmail || '').trim().toLowerCase();
    if (!voter) return [];
    const open = await dbAll("SELECT * FROM ban_appeals WHERE status = 'open' ORDER BY createdAt ASC");
    const out = [];
    for (const a of open) {
        const exp = getAppealExpiryInfo(a);
        if (exp.expired) continue;
        const votes = await dbAll('SELECT * FROM appeal_votes WHERE appealId = ?', [a.id]);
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
    const raw = await dbGet('SELECT * FROM ban_appeals WHERE id = ?', [id]);
    if (!raw) return { ok: false, error: 'not_found' };
    if (raw.status !== 'open') return { ok: false, error: 'closed', appeal: await getBanAppeal(id) };
    const exp = getAppealExpiryInfo(raw);
    if (exp.expired) {
        const nowIso = new Date().toISOString();
        await dbRun(
            "UPDATE ban_appeals SET status = 'expired', resolvedAt = ?, resolvedBy = 'system', resolution = 'expired' WHERE id = ?",
            [nowIso, id]
        );
        return { ok: false, error: 'expired', appeal: await getBanAppeal(id) };
    }
    const now = new Date().toISOString();
    await dbRun(
        `INSERT INTO appeal_votes (appealId, voterEmail, vote, voterRole, createdAt)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(appealId, voterEmail) DO UPDATE SET
            vote = excluded.vote,
            voterRole = excluded.voterRole,
            createdAt = excluded.createdAt`,
        [id, voter, v, String(voterRole || ''), now]
    );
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
        await dbRun(
            "UPDATE ban_appeals SET status = 'resolved_unban', resolvedAt = ?, resolvedBy = ?, resolution = 'unban' WHERE id = ?",
            [now, voter, id]
        );
        await unbanUser(raw.email, true);
        return { ok: true, resolved: 'unban', appeal: await getBanAppeal(id) };
    }
    if (resolved === 'keep') {
        await dbRun(
            "UPDATE ban_appeals SET status = 'resolved_keep', resolvedAt = ?, resolvedBy = ?, resolution = 'keep' WHERE id = ?",
            [now, voter, id]
        );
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

    const existing = await dbGet(
        "SELECT id FROM admin_applications WHERE LOWER(email) = ? AND status = 'open' LIMIT 1",
        [clean]
    );
    if (existing) return { ok: false, error: 'already_open', id: existing.id };

    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + ADMIN_APP_DURATION_MS).toISOString();
    const answersJson = typeof answers === 'string' ? answers : JSON.stringify(answers || {});
    const res = await dbRun(
        `INSERT INTO admin_applications (email, name, answers, status, createdAt, expiresAt, resolvedAt, resolvedBy, resolution)
         VALUES (?, ?, ?, 'open', ?, ?, '', '', '')`,
        [clean, String(name || user.name || '').slice(0, 80), answersJson.slice(0, 8000), now, expiresAt]
    );
    return { ok: true, id: res.lastID, expiresAt };
}

export async function expireOpenApplications() {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const open = await dbAll("SELECT * FROM admin_applications WHERE status = 'open'");
    let n = 0;
    for (const a of open) {
        let expMs = a.expiresAt ? Date.parse(a.expiresAt) : NaN;
        if (!Number.isFinite(expMs) && a.createdAt) {
            expMs = Date.parse(a.createdAt) + ADMIN_APP_DURATION_MS;
        }
        if (!(Number.isFinite(expMs) && nowMs >= expMs)) continue;

        const votes = await dbAll('SELECT * FROM application_votes WHERE applicationId = ?', [a.id]);
        let approveW = 0, rejectW = 0;
        for (const vo of votes) {
            const w = String(vo.voterRole || '').toLowerCase() === 'master' ? 2 : 1;
            if (vo.vote === 'approve') approveW += w;
            else if (vo.vote === 'reject') rejectW += w;
        }
        if (approveW > rejectW) {
            await dbRun(
                "UPDATE admin_applications SET status = 'resolved_approve', resolvedAt = ?, resolvedBy = 'system', resolution = 'approve' WHERE id = ?",
                [nowIso, a.id]
            );
            try { await updateUserRole(a.email, 'admin'); } catch (_) {}
        } else {
            await dbRun(
                "UPDATE admin_applications SET status = 'expired', resolvedAt = ?, resolvedBy = 'system', resolution = 'reject' WHERE id = ?",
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
    const a = await dbGet('SELECT * FROM admin_applications WHERE id = ?', [Number(id)]);
    if (!a) return null;
    const votes = await dbAll('SELECT * FROM application_votes WHERE applicationId = ?', [a.id]);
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
    const apps = st === 'all'
        ? await dbAll('SELECT * FROM admin_applications ORDER BY createdAt DESC LIMIT 100')
        : await dbAll('SELECT * FROM admin_applications WHERE status = ? ORDER BY createdAt DESC LIMIT 100', [st]);
    const staffCount = await countStaffVoters();
    const out = [];
    for (const a of apps) {
        const votes = await dbAll('SELECT * FROM application_votes WHERE applicationId = ?', [a.id]);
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
    const open = await dbAll("SELECT * FROM admin_applications WHERE status = 'open' ORDER BY createdAt ASC");
    const staffCount = await countStaffVoters();
    const out = [];
    for (const a of open) {
        const exp = getApplicationExpiryInfo(a);
        if (exp.expired) continue;
        const votes = await dbAll('SELECT * FROM application_votes WHERE applicationId = ?', [a.id]);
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
    const row = await dbGet(
        "SELECT COUNT(*) AS cnt FROM users WHERE LOWER(role) IN ('admin', 'master') AND (banned IS NULL OR banned = 0)"
    );
    return Number(row?.cnt || 0);
}

export async function voteOnAdminApplication({ applicationId, voterEmail, vote, voterRole }) {
    const id = Number(applicationId);
    const voter = String(voterEmail || '').trim().toLowerCase();
    const v = String(vote || '').trim().toLowerCase();
    if (!id || !voter || !['approve', 'reject'].includes(v)) return { ok: false, error: 'invalid' };
    await expireOpenApplications();
    const raw = await dbGet('SELECT * FROM admin_applications WHERE id = ?', [id]);
    if (!raw) return { ok: false, error: 'not_found' };
    if (raw.status !== 'open') return { ok: false, error: 'closed', application: await getAdminApplication(id) };
    const exp = getApplicationExpiryInfo(raw);
    if (exp.expired) {
        const nowIso = new Date().toISOString();
        await dbRun(
            "UPDATE admin_applications SET status = 'expired', resolvedAt = ?, resolvedBy = 'system', resolution = 'reject' WHERE id = ?",
            [nowIso, id]
        );
        return { ok: false, error: 'expired', application: await getAdminApplication(id) };
    }
    const now = new Date().toISOString();
    await dbRun(
        `INSERT INTO application_votes (applicationId, voterEmail, vote, voterRole, createdAt)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(applicationId, voterEmail) DO UPDATE SET
            vote = excluded.vote,
            voterRole = excluded.voterRole,
            createdAt = excluded.createdAt`,
        [id, voter, v, String(voterRole || ''), now]
    );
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
        await dbRun(
            "UPDATE admin_applications SET status = 'resolved_approve', resolvedAt = ?, resolvedBy = ?, resolution = 'approve' WHERE id = ?",
            [now, voter, id]
        );
        await updateUserRole(raw.email, 'admin');
        return { ok: true, resolved: 'approve', application: sanitizeApplicationForClient(await getAdminApplication(id), voter), weights: { approve: approveW, reject: rejectW }, staffCount, allVoted: true };
    }
    if (resolved === 'reject') {
        await dbRun(
            "UPDATE admin_applications SET status = 'resolved_reject', resolvedAt = ?, resolvedBy = ?, resolution = 'reject' WHERE id = ?",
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

// ==============================================================================
// Period Stats (Monthly & Yearly Recaps) + Daily Global Averages
// ==============================================================================

export function getBerlinDateParts(d = new Date()) {
    let dayKey = '';
    try {
        dayKey = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Europe/Berlin',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(d);
    } catch (_) {
        const x = new Date(d.getTime() + 60 * 60 * 1000);
        dayKey = x.toISOString().slice(0, 10);
    }
    const [yStr, mStr, dStr] = dayKey.split('-');
    const year = Number(yStr) || new Date().getUTCFullYear();
    const month = Number(mStr) || 1;
    const day = Number(dStr) || 1;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const prevMonthYear = month === 1 ? year - 1 : year;
    const prevMonthNum = month === 1 ? 12 : month - 1;
    const monthKey = `${year}-${String(month).padStart(2, '0')}`;
    const prevMonthKey = `${prevMonthYear}-${String(prevMonthNum).padStart(2, '0')}`;
    const yearKey = String(year);
    const prevYearKey = String(year - 1);
    const dayOfYear = Math.floor(
        (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86400000
    ) + 1;
    const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
    return {
        dayKey,
        monthKey,
        yearKey,
        prevMonthKey,
        prevYearKey,
        year,
        month,
        day,
        daysInMonth,
        dayOfYear,
        daysInYear: isLeapYear ? 366 : 365
    };
}

async function upsertSinglePeriodDelta(email, periodType, periodKey, deltas, dayKey, now) {
    const existing = await dbGet(
        'SELECT * FROM user_period_stats WHERE email = ? AND periodType = ? AND periodKey = ?',
        [email, periodType, periodKey]
    );
    const days = parseJsonArray(existing?.activeDays);
    if (deltas.markActiveDay && dayKey && !days.includes(dayKey)) {
        days.push(dayKey);
        if (days.length > 400) days.splice(0, days.length - 400);
    }
    const xpEarned = Math.max(0, Number(existing?.xpEarned) || 0) + Math.max(0, Math.floor(Number(deltas.xpEarned) || 0));
    const coinsEarned = Math.max(0, Number(existing?.coinsEarned) || 0) + Math.max(0, Math.floor(Number(deltas.coinsEarned) || 0));
    const truthCount = Math.max(0, Number(existing?.truthCount) || 0) + Math.max(0, Math.floor(Number(deltas.truthCount) || 0));
    const dareCount = Math.max(0, Number(existing?.dareCount) || 0) + Math.max(0, Math.floor(Number(deltas.dareCount) || 0));
    const playSeconds = Math.max(0, Number(existing?.playSeconds) || 0) + Math.max(0, Math.floor(Number(deltas.playSeconds) || 0));
    const sessionCount = Math.max(0, Number(existing?.sessionCount) || 0) + Math.max(0, Math.floor(Number(deltas.sessionCount) || 0));
    const jokersUsed = Math.max(0, Number(existing?.jokersUsed) || 0) + Math.max(0, Math.floor(Number(deltas.jokersUsed) || 0));
    const bestStreak = Math.max(Number(existing?.bestStreak) || 0, Math.max(0, Math.floor(Number(deltas.bestStreak) || 0)));

    await dbRun(
        `INSERT INTO user_period_stats (
            email, periodType, periodKey, xpEarned, coinsEarned, truthCount, dareCount,
            playSeconds, sessionCount, activeDays, bestStreak, jokersUsed, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(email, periodType, periodKey) DO UPDATE SET
            xpEarned = excluded.xpEarned,
            coinsEarned = excluded.coinsEarned,
            truthCount = excluded.truthCount,
            dareCount = excluded.dareCount,
            playSeconds = excluded.playSeconds,
            sessionCount = excluded.sessionCount,
            activeDays = excluded.activeDays,
            bestStreak = excluded.bestStreak,
            jokersUsed = excluded.jokersUsed,
            updatedAt = excluded.updatedAt`,
        [
            email,
            periodType,
            periodKey,
            xpEarned,
            coinsEarned,
            truthCount,
            dareCount,
            playSeconds,
            sessionCount,
            JSON.stringify(days),
            bestStreak,
            jokersUsed,
            now
        ]
    );
}

export async function recordPeriodStatsDelta(email, deltas = {}) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return;
    const parts = getBerlinDateParts();
    const now = new Date().toISOString();
    await upsertSinglePeriodDelta(cleanEmail, 'month', parts.monthKey, deltas, parts.dayKey, now);
    await upsertSinglePeriodDelta(cleanEmail, 'year', parts.yearKey, deltas, parts.dayKey, now);
}

export async function markRecapSeen(email, type, periodKey) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanType = type === 'year' ? 'year' : 'month';
    const cleanPeriod = String(periodKey || '').trim().slice(0, 16);
    if (!cleanEmail || !cleanPeriod) return false;
    const now = new Date().toISOString();
    if (cleanType === 'year') {
        await dbRun(
            'UPDATE users SET lastYearlyRecapSeen = ?, updatedAt = ? WHERE email = ?',
            [cleanPeriod, now, cleanEmail]
        );
    } else {
        await dbRun(
            'UPDATE users SET lastMonthlyRecapSeen = ?, updatedAt = ? WHERE email = ?',
            [cleanPeriod, now, cleanEmail]
        );
    }
    return true;
}

export async function getUserPeriodRecap(email, periodType = 'month', requestedPeriodKey = '') {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return null;
    const user = await getUserByEmail(cleanEmail);
    if (!user) return null;

    const parts = getBerlinDateParts();
    const type = periodType === 'year' ? 'year' : 'month';
    const defaultKey = type === 'year' ? parts.yearKey : parts.monthKey;
    const periodKey = String(requestedPeriodKey || defaultKey).trim() || defaultKey;

    const allPeriodRows = await dbAll(
        'SELECT periodType, periodKey, xpEarned, coinsEarned, truthCount, dareCount, playSeconds, sessionCount, jokersUsed, bestStreak, activeDays FROM user_period_stats WHERE email = ? ORDER BY periodKey DESC',
        [cleanEmail]
    );
    const monthSet = new Set([parts.monthKey, parts.prevMonthKey]);
    const yearSet = new Set([parts.yearKey, parts.prevYearKey]);
    for (const r of allPeriodRows) {
        if (r.periodType === 'month' && r.periodKey) monthSet.add(r.periodKey);
        if (r.periodType === 'year' && r.periodKey) yearSet.add(r.periodKey);
    }
    if (user.monthlyCoinsMonth) monthSet.add(String(user.monthlyCoinsMonth).trim());
    if (user.bestMonthlyMonth) monthSet.add(String(user.bestMonthlyMonth).trim());
    const availableMonths = Array.from(monthSet).filter(Boolean).sort().reverse();
    const availableYears = Array.from(yearSet).filter(Boolean).sort().reverse();

    const row = allPeriodRows.find(r => r.periodType === type && r.periodKey === periodKey) || null;

    let xpEarned = Math.max(0, Number(row?.xpEarned) || 0);
    let coinsEarned = Math.max(0, Number(row?.coinsEarned) || 0);
    let truthCount = Math.max(0, Number(row?.truthCount) || 0);
    let dareCount = Math.max(0, Number(row?.dareCount) || 0);
    let playSeconds = Math.max(0, Number(row?.playSeconds) || 0);
    let sessionCount = Math.max(0, Number(row?.sessionCount) || 0);
    let jokersUsed = Math.max(0, Number(row?.jokersUsed) || 0);
    let bestStreak = Math.max(0, Number(row?.bestStreak) || 0);
    const activeDaySet = new Set(parseJsonArray(row?.activeDays));
    let usedFallback = false;

    if (type === 'month') {
        if (periodKey === parts.monthKey && String(user.monthlyCoinsMonth || '') === periodKey) {
            const mc = Math.max(0, Number(user.monthlyCoins) || 0);
            if (mc > coinsEarned) {
                coinsEarned = mc;
                if (!row) usedFallback = true;
            }
        } else if (!row && String(user.bestMonthlyMonth || '') === periodKey && Number(user.bestMonthlyCoins) > 0) {
            coinsEarned = Number(user.bestMonthlyCoins) || 0;
            usedFallback = true;
        }
    } else if (type === 'year') {
        // Authoritative sum of all recorded month rows in this year (unaffected by shop spending)
        const yearPrefix = `${periodKey}-`;
        const yearMonths = allPeriodRows.filter(r => r.periodType === 'month' && String(r.periodKey || '').startsWith(yearPrefix));
        let monthSumCoins = 0;
        let monthSumXp = 0;
        let monthSumTruth = 0;
        let monthSumDare = 0;
        let monthSumPlay = 0;
        let monthSumSessions = 0;
        let monthSumJokers = 0;
        let monthMaxStreak = 0;
        for (const mr of yearMonths) {
            monthSumCoins += Math.max(0, Number(mr.coinsEarned) || 0);
            monthSumXp += Math.max(0, Number(mr.xpEarned) || 0);
            monthSumTruth += Math.max(0, Number(mr.truthCount) || 0);
            monthSumDare += Math.max(0, Number(mr.dareCount) || 0);
            monthSumPlay += Math.max(0, Number(mr.playSeconds) || 0);
            monthSumSessions += Math.max(0, Number(mr.sessionCount) || 0);
            monthSumJokers += Math.max(0, Number(mr.jokersUsed) || 0);
            monthMaxStreak = Math.max(monthMaxStreak, Math.max(0, Number(mr.bestStreak) || 0));
            for (const d of parseJsonArray(mr.activeDays)) activeDaySet.add(d);
        }
        // Account for current/best monthlyCoins if belonging to this year and exceeding recorded month sum
        let trackedYearCoins = monthSumCoins;
        const mcMonth = String(user.monthlyCoinsMonth || '').trim();
        const bmMonth = String(user.bestMonthlyMonth || '').trim();
        if (mcMonth.startsWith(yearPrefix)) {
            trackedYearCoins = Math.max(trackedYearCoins, Math.max(0, Number(user.monthlyCoins) || 0));
        }
        if (bmMonth.startsWith(yearPrefix)) {
            trackedYearCoins = Math.max(trackedYearCoins, Math.max(0, Number(user.bestMonthlyCoins) || 0));
        }
        if (yearMonths.length > 0) {
            coinsEarned = Math.max(coinsEarned, trackedYearCoins);
            xpEarned = Math.max(xpEarned, monthSumXp);
            truthCount = Math.max(truthCount, monthSumTruth);
            dareCount = Math.max(dareCount, monthSumDare);
            playSeconds = Math.max(playSeconds, monthSumPlay);
            sessionCount = Math.max(sessionCount, monthSumSessions);
            jokersUsed = Math.max(jokersUsed, monthSumJokers);
            bestStreak = Math.max(bestStreak, monthMaxStreak);
        } else {
            coinsEarned = Math.max(coinsEarned, trackedYearCoins);
        }

        const hasAnyOtherYear = allPeriodRows.some(r => r.periodType === 'year' && r.periodKey !== periodKey);
        let createdDate = user.createdAt ? new Date(user.createdAt) : null;
        if (!createdDate || Number.isNaN(createdDate.getTime())) createdDate = null;
        const createdYear = createdDate ? getBerlinDateParts(createdDate).yearKey : parts.yearKey;
        const lifeTasks = (Number(user.truthCount) || 0) + (Number(user.dareCount) || 0);
        const rowTasks = truthCount + dareCount;
        if (periodKey === parts.yearKey && !hasAnyOtherYear && (!row || (rowTasks === 0 && lifeTasks > 0))) {
            xpEarned = Math.max(xpEarned, Number(user.xp) || 0);
            // Prefer tracked earned coins; only fall back to current wallet balance when no earned-coin records exist at all
            if (coinsEarned === 0) {
                coinsEarned = Math.max(0, Number(user.coins) || 0);
            }
            truthCount = Math.max(truthCount, Number(user.truthCount) || 0);
            dareCount = Math.max(dareCount, Number(user.dareCount) || 0);
            playSeconds = Math.max(playSeconds, Number(user.totalPlaySeconds) || 0);
            sessionCount = Math.max(sessionCount, Number(user.playSessionCount) || 0);
            jokersUsed = Math.max(jokersUsed, (Number(user.jokersUsedSkip) || 0) + (Number(user.jokersUsedForce) || 0));
            bestStreak = Math.max(bestStreak, Number(user.streak) || 0, Number(user.gameStreak) || 0);
            if (createdYear <= periodKey && yearMonths.length === 0) usedFallback = true;
        } else if (periodKey === parts.prevYearKey && createdYear <= periodKey && !row && yearMonths.length === 0) {
            const currentYearRow = allPeriodRows.find(r => r.periodType === 'year' && r.periodKey === parts.yearKey);
            const hasOlderYear = allPeriodRows.some(r => r.periodType === 'year' && r.periodKey < periodKey);
            if (!hasOlderYear && lifeTasks > 0) {
                xpEarned = Math.max(0, (Number(user.xp) || 0) - (Number(currentYearRow?.xpEarned) || 0));
                if (coinsEarned === 0) {
                    coinsEarned = Math.max(0, (Number(user.coins) || 0) - (Number(currentYearRow?.coinsEarned) || 0));
                }
                truthCount = Math.max(0, (Number(user.truthCount) || 0) - (Number(currentYearRow?.truthCount) || 0));
                dareCount = Math.max(0, (Number(user.dareCount) || 0) - (Number(currentYearRow?.dareCount) || 0));
                playSeconds = Math.max(0, (Number(user.totalPlaySeconds) || 0) - (Number(currentYearRow?.playSeconds) || 0));
                sessionCount = Math.max(0, (Number(user.playSessionCount) || 0) - (Number(currentYearRow?.sessionCount) || 0));
                jokersUsed = Math.max(0, ((Number(user.jokersUsedSkip) || 0) + (Number(user.jokersUsedForce) || 0)) - (Number(currentYearRow?.jokersUsed) || 0));
                bestStreak = Math.max(0, Number(user.streak) || 0, Number(user.gameStreak) || 0);
                usedFallback = true;
            }
        }
    }
    const activeDays = Array.from(activeDaySet);

    const totalTasks = truthCount + dareCount;
    const hasActivity = totalTasks > 0 || xpEarned > 0 || coinsEarned > 0 || playSeconds > 0 || sessionCount > 0;
    const activeDaysCount = Math.max(activeDays.length, hasActivity ? 1 : 0);

    let daysElapsedInPeriod = 1;
    let monthsElapsedInPeriod = 1;
    if (type === 'month') {
        const [yStr, mStr] = periodKey.split('-');
        const yNum = Number(yStr) || parts.year;
        const mNum = Number(mStr) || parts.month;
        const dim = new Date(Date.UTC(yNum, mNum, 0)).getUTCDate();
        daysElapsedInPeriod = periodKey === parts.monthKey ? parts.day : dim;
        monthsElapsedInPeriod = 1;
    } else {
        const yNum = Number(periodKey) || parts.year;
        const isLeap = (yNum % 4 === 0 && yNum % 100 !== 0) || (yNum % 400 === 0);
        daysElapsedInPeriod = periodKey === parts.yearKey ? parts.dayOfYear : (isLeap ? 366 : 365);
        monthsElapsedInPeriod = periodKey === parts.yearKey ? parts.month : 12;
    }

    const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
    const truthSharePct = totalTasks > 0 ? Math.round((truthCount / totalTasks) * 100) : 0;
    const dareSharePct = totalTasks > 0 ? 100 - truthSharePct : 0;

    return {
        email: cleanEmail,
        name: user.name || '',
        type,
        periodKey,
        isCurrentPeriod: periodKey === defaultKey,
        usedFallback,
        availableMonths,
        availableYears,
        totals: {
            xpEarned,
            coinsEarned,
            truthCount,
            dareCount,
            totalTasks,
            playSeconds,
            sessionCount,
            jokersUsed,
            bestStreak,
            activeDaysCount,
            daysElapsedInPeriod
        },
        averages: {
            xpPerActiveDay: activeDaysCount > 0 ? round1(xpEarned / activeDaysCount) : 0,
            coinsPerActiveDay: activeDaysCount > 0 ? round1(coinsEarned / activeDaysCount) : 0,
            tasksPerActiveDay: activeDaysCount > 0 ? round1(totalTasks / activeDaysCount) : 0,
            playSecondsPerActiveDay: activeDaysCount > 0 ? Math.round(playSeconds / activeDaysCount) : 0,
            xpPerSession: sessionCount > 0 ? round1(xpEarned / sessionCount) : 0,
            coinsPerSession: sessionCount > 0 ? round1(coinsEarned / sessionCount) : 0,
            tasksPerSession: sessionCount > 0 ? round1(totalTasks / sessionCount) : 0,
            playSecondsPerSession: sessionCount > 0 ? Math.round(playSeconds / sessionCount) : 0,
            coinsPerMonth: monthsElapsedInPeriod > 0 ? round1(coinsEarned / monthsElapsedInPeriod) : 0,
            truthSharePct,
            dareSharePct
        }
    };
}

function calcLevelFromXpServer(xpVal) {
    const xp = Math.max(0, Number(xpVal) || 0);
    return Math.floor(Math.sqrt(xp / 30)) + 1;
}

function parseTimestampMs(val) {
    if (!val) return NaN;
    if (typeof val === 'number') return val < 1e12 ? val * 1000 : val;
    let clean = String(val).trim();
    if (!clean) return NaN;
    // SQLite "YYYY-MM-DD HH:MM:SS" -> ISO UTC
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}/.test(clean)) {
        clean = clean.replace(' ', 'T');
        if (!/[zZ]|[+-]\d{2}:?\d{2}$/.test(clean)) clean += 'Z';
    }
    return Date.parse(clean);
}

function formatBerlinDateTimeShort(date) {
    try {
        return new Intl.DateTimeFormat('de-DE', {
            timeZone: 'Europe/Berlin',
            dateStyle: 'medium',
            timeStyle: 'medium'
        }).format(date);
    } catch (_) {
        return date.toISOString();
    }
}

export async function recordDailyModeUsage(mode) {
    const parts = getBerlinDateParts();
    const raw = String(mode || '').trim().toLowerCase();
    const cleanMode = raw === 'kids'
        ? 'kids'
        : (raw === 'silvester_kids' || raw === 'silvester-kids' || raw === 'newyear_kids' || raw === 'newyear-kids')
            ? 'silvester_kids'
            : (raw === 'silvester_adult' || raw === 'silvester-adult' || raw === 'newyear_adult' || raw === 'newyear-adult')
                ? 'silvester_adult'
                : raw === 'halloween'
                    ? 'halloween'
                    : (raw === 'valentine' || raw === 'valentinstag' || raw === 'valentines')
                        ? 'valentine'
                        : (raw === 'party_wild' || raw === 'party-wild' || raw === 'adult_wild' || raw === 'adult-wild' || raw === 'party_extreme' || raw === 'extreme_18')
                            ? 'party_wild'
                            : (raw === 'xmas_adult' || raw === 'xmas-adult' || raw === 'christmas_adult' || raw === 'christmas-adult')
                                ? 'xmas_adult'
                                : 'party';
    let current = { dayKey: parts.dayKey, party: 0, kids: 0, xmas_adult: 0, silvester_kids: 0, silvester_adult: 0, halloween: 0, valentine: 0, party_wild: 0 };
    try {
        const row = await dbGet("SELECT value FROM server_settings WHERE key = 'daily_mode_stats'");
        if (row && row.value) {
            const parsed = JSON.parse(row.value);
            if (parsed && typeof parsed === 'object' && parsed.dayKey === parts.dayKey) {
                current.party = Math.max(0, Number(parsed.party) || 0);
                current.kids = Math.max(0, Number(parsed.kids) || 0);
                current.xmas_adult = Math.max(0, Number(parsed.xmas_adult) || 0);
                current.silvester_kids = Math.max(0, Number(parsed.silvester_kids) || 0);
                current.silvester_adult = Math.max(0, Number(parsed.silvester_adult) || 0);
                current.halloween = Math.max(0, Number(parsed.halloween) || 0);
                current.valentine = Math.max(0, Number(parsed.valentine) || 0);
                current.party_wild = Math.max(0, Number(parsed.party_wild) || 0);
            }
        }
        current[cleanMode] += 1;
        await dbRun(
            "INSERT INTO server_settings (key, value) VALUES ('daily_mode_stats', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            [JSON.stringify(current)]
        );
    } catch (_) {}
    return current;
}

export async function getOrComputeDailyGlobalAverages() {
    const parts = getBerlinDateParts();

    const rows = await dbAll(
        `SELECT xp, coins, monthlyCoins, monthlyCoinsMonth, streak, gameStreak,
                truthCount, dareCount, jokersUsedSkip, jokersUsedForce,
                totalPlaySeconds, playSessionCount, emailVerified, banned, lastActive, createdAt
         FROM users`
    );

    const activePool = rows.filter(r => !r.banned);
    const playerCount = activePool.length;
    const bannedAccounts = rows.length - playerCount;
    const nowMs = Date.now();

    let sumXp = 0;
    let sumLevel = 0;
    let sumCoins = 0;
    let sumMonthlyCoins = 0;
    let sumStreak = 0;
    let sumTruth = 0;
    let sumDare = 0;
    let sumJokers = 0;
    let sumPlaySec = 0;
    let sumSessions = 0;
    let verifiedPlayers = 0;
    let activeLast7Days = 0;
    let activePrev7Days = 0;
    let activeLast30Days = 0;
    let newPlayersLast7Days = 0;
    let newPlayersPrev7Days = 0;
    let maxLastActiveMs = 0;

    for (const u of activePool) {
        const xp = Math.max(0, Number(u.xp) || 0);
        const coins = Math.max(0, Number(u.coins) || 0);
        const mCoins = String(u.monthlyCoinsMonth || '') === parts.monthKey
            ? Math.max(0, Number(u.monthlyCoins) || 0)
            : 0;
        const streak = Math.max(0, Number(u.streak) || 0);
        const truth = Math.max(0, Number(u.truthCount) || 0);
        const dare = Math.max(0, Number(u.dareCount) || 0);
        const jokers = Math.max(0, Number(u.jokersUsedSkip) || 0) + Math.max(0, Number(u.jokersUsedForce) || 0);
        const playSec = Math.max(0, Number(u.totalPlaySeconds) || 0);
        const sessions = Math.max(0, Number(u.playSessionCount) || 0);

        sumXp += xp;
        sumLevel += calcLevelFromXpServer(xp);
        sumCoins += coins;
        sumMonthlyCoins += mCoins;
        sumStreak += streak;
        sumTruth += truth;
        sumDare += dare;
        sumJokers += jokers;
        sumPlaySec += playSec;
        sumSessions += sessions;
        if (u.emailVerified) verifiedPlayers += 1;
        if (u.lastActive) {
            const ts = parseTimestampMs(u.lastActive);
            if (Number.isFinite(ts)) {
                const clampedTs = Math.min(ts, nowMs);
                if (clampedTs > maxLastActiveMs) maxLastActiveMs = clampedTs;
                const ageDays = (nowMs - ts) / 86400000;
                if (ageDays >= 0 && ageDays <= 7) activeLast7Days += 1;
                else if (ageDays > 7 && ageDays <= 14) activePrev7Days += 1;
                if (ageDays >= 0 && ageDays <= 30) activeLast30Days += 1;
            }
        }
        if (u.createdAt) {
            const cts = parseTimestampMs(u.createdAt);
            if (Number.isFinite(cts)) {
                const clampedCts = Math.min(cts, nowMs);
                if (!u.lastActive && clampedCts > maxLastActiveMs) maxLastActiveMs = clampedCts;
                const createdAgeDays = (nowMs - cts) / 86400000;
                if (createdAgeDays >= 0 && createdAgeDays <= 7) newPlayersLast7Days += 1;
                else if (createdAgeDays > 7 && createdAgeDays <= 14) newPlayersPrev7Days += 1;
            }
        }
    }

    const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
    const div = (sum) => (playerCount > 0 ? round1(sum / playerCount) : 0);
    const totalTasks = sumTruth + sumDare;
    const now = new Date();
    const computedAtBerlin = formatBerlinDateTimeShort(now);

    // Rollende Tages-Historie (für präzise Vorwochen-Vergleiche)
    let dailyHistory = {};
    try {
        const histRow = await dbGet("SELECT value FROM server_settings WHERE key = 'global_daily_history'");
        if (histRow && histRow.value) {
            const parsed = JSON.parse(histRow.value);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                dailyHistory = parsed;
            }
        }
    } catch (_) {}

    dailyHistory[parts.dayKey] = {
        totalPlayers: playerCount,
        playSessionCount: sumSessions,
        totalTasks,
        totalPlaySeconds: sumPlaySec,
        activeLast7Days
    };
    const sortedDayKeys = Object.keys(dailyHistory).sort();
    if (sortedDayKeys.length > 45) {
        for (const oldKey of sortedDayKeys.slice(0, sortedDayKeys.length - 45)) {
            delete dailyHistory[oldKey];
        }
    }

    const dayKeyToMs = (dk) => Date.parse(dk + 'T12:00:00Z');
    const todayNoonMs = dayKeyToMs(parts.dayKey);
    const findClosestHistory = (minDays, maxDays) => {
        let best = null;
        let bestDist = Infinity;
        const targetDays = (minDays + maxDays) / 2;
        for (const dk of Object.keys(dailyHistory)) {
            if (dk === parts.dayKey) continue;
            const diffDays = (todayNoonMs - dayKeyToMs(dk)) / 86400000;
            if (diffDays >= minDays && diffDays <= maxDays) {
                const dist = Math.abs(diffDays - targetDays);
                if (dist < bestDist) {
                    bestDist = dist;
                    best = dailyHistory[dk];
                }
            }
        }
        return best;
    };

    const hist7d = findClosestHistory(6, 9);
    const hist14d = findClosestHistory(13, 16);

    const makeTrend = (currentVal, prevVal, basis) => {
        const cur = Number(currentVal) || 0;
        const prev = Number(prevVal) || 0;
        const delta = cur - prev;
        const dir = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
        return { current: cur, previous: prev, delta, dir, basis };
    };

    const active7dTrend = makeTrend(activeLast7Days, activePrev7Days, 'weekly_active');
    const playersTrend = makeTrend(newPlayersLast7Days, newPlayersPrev7Days, 'weekly_signups');
    const roundsTrend = (hist7d && hist14d)
        ? makeTrend(
            Math.max(0, sumSessions - (Number(hist7d.playSessionCount) || 0)),
            Math.max(0, (Number(hist7d.playSessionCount) || 0) - (Number(hist14d.playSessionCount) || 0)),
            'weekly_rounds'
        )
        : hist7d
        ? makeTrend(Math.max(0, sumSessions - (Number(hist7d.playSessionCount) || 0)), 0, 'weekly_rounds')
        : { ...active7dTrend, basis: 'weekly_active' };
    const tasksTrend = (hist7d && hist14d)
        ? makeTrend(
            Math.max(0, totalTasks - (Number(hist7d.totalTasks) || 0)),
            Math.max(0, (Number(hist7d.totalTasks) || 0) - (Number(hist14d.totalTasks) || 0)),
            'weekly_tasks'
        )
        : hist7d
        ? makeTrend(Math.max(0, totalTasks - (Number(hist7d.totalTasks) || 0)), 0, 'weekly_tasks')
        : { ...active7dTrend, basis: 'weekly_active' };

    let todayPartyCount = 0;
    let todayKidsCount = 0;
    let todayXmasAdultCount = 0;
    let todaySilvesterKidsCount = 0;
    let todaySilvesterAdultCount = 0;
    let todayHalloweenCount = 0;
    let todayValentineCount = 0;
    let todayPartyWildCount = 0;
    try {
        const modeRow = await dbGet("SELECT value FROM server_settings WHERE key = 'daily_mode_stats'");
        if (modeRow && modeRow.value) {
            const parsedMode = JSON.parse(modeRow.value);
            if (parsedMode && typeof parsedMode === 'object' && parsedMode.dayKey === parts.dayKey) {
                todayPartyCount = Math.max(0, Number(parsedMode.party) || 0);
                todayKidsCount = Math.max(0, Number(parsedMode.kids) || 0);
                todayXmasAdultCount = Math.max(0, Number(parsedMode.xmas_adult) || 0);
                todaySilvesterKidsCount = Math.max(0, Number(parsedMode.silvester_kids) || 0);
                todaySilvesterAdultCount = Math.max(0, Number(parsedMode.silvester_adult) || 0);
                todayHalloweenCount = Math.max(0, Number(parsedMode.halloween) || 0);
                todayValentineCount = Math.max(0, Number(parsedMode.valentine) || 0);
                todayPartyWildCount = Math.max(0, Number(parsedMode.party_wild) || 0);
            }
        }
    } catch (_) {}

    const snapshot = {
        dayKey: parts.dayKey,
        monthKey: parts.monthKey,
        computedAt: now.toISOString(),
        computedAtBerlin,
        refreshSchedule: 'realtime',
        refreshIntervalSeconds: 0,
        totalAccounts: rows.length,
        totalPlayers: playerCount,
        bannedAccounts,
        verifiedPlayers,
        activeLast7Days,
        activePrev7Days,
        activeLast30Days,
        newPlayersLast7Days,
        newPlayersPrev7Days,
        lastUserActivityAtMs: maxLastActiveMs > 0 ? maxLastActiveMs : null,
        todayModeStats: {
            dayKey: parts.dayKey,
            party: todayPartyCount,
            kids: todayKidsCount,
            xmas_adult: todayXmasAdultCount,
            silvester_kids: todaySilvesterKidsCount,
            silvester_adult: todaySilvesterAdultCount,
            halloween: todayHalloweenCount,
            valentine: todayValentineCount,
            party_wild: todayPartyWildCount
        },
        trends: {
            active7d: active7dTrend,
            players: playersTrend,
            rounds: roundsTrend,
            tasks: tasksTrend
        },
        averages: {
            level: div(sumLevel),
            xp: div(sumXp),
            coins: div(sumCoins),
            monthlyCoins: div(sumMonthlyCoins),
            streak: div(sumStreak),
            truthCount: div(sumTruth),
            dareCount: div(sumDare),
            totalTasks: div(totalTasks),
            jokersUsed: div(sumJokers),
            totalPlaySeconds: playerCount > 0 ? Math.round(sumPlaySec / playerCount) : 0,
            playSessionCount: div(sumSessions),
            avgSessionSeconds: sumSessions > 0 ? Math.round(sumPlaySec / sumSessions) : 0,
            avgTasksPerSession: sumSessions > 0 ? round1(totalTasks / sumSessions) : 0,
            truthSharePct: totalTasks > 0 ? Math.round((sumTruth / totalTasks) * 100) : 0,
            dareSharePct: totalTasks > 0 ? 100 - Math.round((sumTruth / totalTasks) * 100) : 0
        },
        totals: {
            xp: sumXp,
            coins: sumCoins,
            monthlyCoins: sumMonthlyCoins,
            truthCount: sumTruth,
            dareCount: sumDare,
            totalTasks,
            truthSharePct: totalTasks > 0 ? Math.round((sumTruth / totalTasks) * 100) : 0,
            dareSharePct: totalTasks > 0 ? 100 - Math.round((sumTruth / totalTasks) * 100) : 0,
            jokersUsed: sumJokers,
            totalPlaySeconds: sumPlaySec,
            playSessionCount: sumSessions
        }
    };

    try {
        await dbRun(
            "INSERT INTO server_settings (key, value) VALUES ('global_daily_history', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            [JSON.stringify(dailyHistory)]
        );
        await dbRun(
            "INSERT INTO server_settings (key, value) VALUES ('daily_global_averages', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            [JSON.stringify(snapshot)]
        );
    } catch (_) {}

    return snapshot;
}

export const CUSTOM_STICKER_SLOTS_MAX = 20;

function formatCustomStickerRow(row, includeMeta = false) {
    if (!row) return null;
    const baseLabel = String(row.label || row.id || '').trim();
    const out = {
        id: String(row.id || '').trim().toLowerCase(),
        slot: Number(row.slot) || 0,
        label: baseLabel,
        labels: {
            de: String(row.labelDe || baseLabel).trim(),
            en: String(row.labelEn || baseLabel).trim(),
            nl: String(row.labelNl || baseLabel).trim()
        },
        src: String(row.src || ''),
        custom: true
    };
    if (includeMeta) {
        out.createdBy = String(row.createdBy || '');
        out.createdAt = row.createdAt || '';
        out.updatedAt = row.updatedAt || '';
    }
    return out;
}

export async function listCustomStickers(includeMeta = false) {
    const rows = await dbAll(
        'SELECT id, slot, label, labelDe, labelEn, labelNl, src, createdBy, createdAt, updatedAt FROM custom_stickers ORDER BY slot ASC'
    );
    return (rows || []).map(r => formatCustomStickerRow(r, includeMeta)).filter(Boolean);
}

export async function getCustomStickerById(id) {
    const cleanId = String(id || '').trim().toLowerCase();
    if (!cleanId) return null;
    const row = await dbGet(
        'SELECT id, slot, label, labelDe, labelEn, labelNl, src, createdBy, createdAt, updatedAt FROM custom_stickers WHERE id = ?',
        [cleanId]
    );
    return formatCustomStickerRow(row, true);
}

export async function getCustomStickerBySlot(slot) {
    const slotNum = Math.floor(Number(slot));
    if (!Number.isFinite(slotNum) || slotNum < 1 || slotNum > CUSTOM_STICKER_SLOTS_MAX) return null;
    const row = await dbGet(
        'SELECT id, slot, label, labelDe, labelEn, labelNl, src, createdBy, createdAt, updatedAt FROM custom_stickers WHERE slot = ?',
        [slotNum]
    );
    return formatCustomStickerRow(row, true);
}

export async function saveCustomSticker({ slot, id, label, labelDe, labelEn, labelNl, src, createdBy }) {
    const slotNum = Math.floor(Number(slot));
    if (!Number.isFinite(slotNum) || slotNum < 1 || slotNum > CUSTOM_STICKER_SLOTS_MAX) {
        return { ok: false, error: 'invalid_slot' };
    }
    const cleanId = String(id || '').trim().toLowerCase();
    if (!/^[a-z0-9_]{2,32}$/.test(cleanId)) {
        return { ok: false, error: 'invalid_id' };
    }
    const existingById = await dbGet('SELECT slot FROM custom_stickers WHERE id = ?', [cleanId]);
    if (existingById && Number(existingById.slot) !== slotNum) {
        return { ok: false, error: 'duplicate_id' };
    }
    const nowIso = new Date().toISOString();
    const existingAtSlot = await dbGet('SELECT id, createdAt FROM custom_stickers WHERE slot = ?', [slotNum]);
    const cleanLabel = String(label || labelDe || cleanId).trim().slice(0, 40);
    const cleanDe = String(labelDe || cleanLabel).trim().slice(0, 40);
    const cleanEn = String(labelEn || cleanLabel).trim().slice(0, 40);
    const cleanNl = String(labelNl || cleanLabel).trim().slice(0, 40);
    const cleanBy = String(createdBy || '').trim().toLowerCase().slice(0, 120);

    if (existingAtSlot) {
        await dbRun(
            `UPDATE custom_stickers
             SET id = ?, label = ?, labelDe = ?, labelEn = ?, labelNl = ?, src = ?, createdBy = ?, updatedAt = ?
             WHERE slot = ?`,
            [cleanId, cleanLabel, cleanDe, cleanEn, cleanNl, String(src || ''), cleanBy, nowIso, slotNum]
        );
    } else {
        await dbRun(
            `INSERT INTO custom_stickers (id, slot, label, labelDe, labelEn, labelNl, src, createdBy, createdAt, updatedAt)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [cleanId, slotNum, cleanLabel, cleanDe, cleanEn, cleanNl, String(src || ''), cleanBy, nowIso, nowIso]
        );
    }
    const saved = await getCustomStickerBySlot(slotNum);
    return { ok: true, sticker: saved };
}

export async function deleteCustomStickerBySlot(slot) {
    const slotNum = Math.floor(Number(slot));
    if (!Number.isFinite(slotNum) || slotNum < 1 || slotNum > CUSTOM_STICKER_SLOTS_MAX) {
        return { ok: false, error: 'invalid_slot' };
    }
    const existing = await getCustomStickerBySlot(slotNum);
    if (!existing) return { ok: false, error: 'not_found' };
    await dbRun('DELETE FROM custom_stickers WHERE slot = ?', [slotNum]);
    return { ok: true, deleted: existing };
}

// ==============================================================================
// PROGRESSION: SEASON PASS, CHALLENGES, TEMP BADGES, ELIMINATION & INVESTIGATOR
// ==============================================================================

function levelFromXpServer(xp) {
    const safe = Math.max(0, Number(xp) || 0);
    return Math.max(1, Math.floor(Math.sqrt(safe / 100)) + 1);
}

function normalizeChallengeStore(raw, dayKey, weekKey) {
    const obj = parseJsonObject(raw);
    const daily = (obj.daily && obj.daily.key === dayKey)
        ? { key: dayKey, progress: { ...(obj.daily.progress || {}) }, claimed: Array.isArray(obj.daily.claimed) ? [...obj.daily.claimed] : [] }
        : { key: dayKey, progress: {}, claimed: [] };
    const weekly = (obj.weekly && obj.weekly.key === weekKey)
        ? { key: weekKey, progress: { ...(obj.weekly.progress || {}) }, claimed: Array.isArray(obj.weekly.claimed) ? [...obj.weekly.claimed] : [] }
        : { key: weekKey, progress: {}, claimed: [] };
    return { daily, weekly };
}

async function ensureSeasonRollover(row) {
    const activeSeasonKey = getBerlinSeasonKey();
    if (!row) return { seasonKey: activeSeasonKey, seasonXp: 0, seasonClaimedTiers: [] };
    const userSeasonKey = String(row.seasonKey || '').trim();
    const userSeasonXp = Math.max(0, Number(row.seasonXp) || 0);
    const claimed = parseJsonArray(row.seasonClaimedTiers).map(Number).filter(n => Number.isFinite(n) && n >= 1);

    if (userSeasonKey && userSeasonKey !== activeSeasonKey) {
        if (userSeasonXp > 0) {
            const tierInfo = computeSeasonTier(userSeasonXp, userSeasonKey);
            await dbRun(
                `INSERT OR REPLACE INTO season_history
                 (email, seasonKey, seasonXp, maxTier, eliminationWins, investigatorPoints, finishedAt)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    row.email,
                    userSeasonKey,
                    userSeasonXp,
                    tierInfo.tier,
                    Math.max(0, Number(row.eliminationWins) || 0),
                    Math.max(0, Number(row.investigatorPoints) || 0),
                    new Date().toISOString()
                ]
            );
        }
        await dbRun(
            'UPDATE users SET seasonKey = ?, seasonXp = 0, seasonClaimedTiers = ?, updatedAt = ? WHERE email = ?',
            [activeSeasonKey, '[]', new Date().toISOString(), row.email]
        );
        return { seasonKey: activeSeasonKey, seasonXp: 0, seasonClaimedTiers: [] };
    }
    if (!userSeasonKey) {
        await dbRun(
            'UPDATE users SET seasonKey = ?, updatedAt = ? WHERE email = ?',
            [activeSeasonKey, new Date().toISOString(), row.email]
        );
    }
    return { seasonKey: activeSeasonKey, seasonXp: userSeasonXp, seasonClaimedTiers: claimed };
}

function addMonthsCoinsHelper(row, coinGain) {
    const gain = Math.max(0, Math.floor(Number(coinGain) || 0));
    const nowMonth = getBerlinSeasonKey();
    const curMonth = String(row.monthlyCoinsMonth || '');
    const baseMonthly = curMonth === nowMonth ? (Number(row.monthlyCoins) || 0) : 0;
    const nextMonthly = baseMonthly + gain;
    const prevBest = Number(row.bestMonthlyCoins) || 0;
    const bestMonthly = Math.max(prevBest, nextMonthly);
    const bestMonth = nextMonthly >= prevBest ? nowMonth : (row.bestMonthlyMonth || nowMonth);
    return { monthlyCoins: nextMonthly, monthlyCoinsMonth: nowMonth, bestMonthlyCoins: bestMonthly, bestMonthlyMonth: bestMonth };
}

export async function getUserProgressionState(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return { ok: false, error: 'invalid_email' };
    const row = await dbGet('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (!row) return { ok: false, error: 'not_found' };

    const seasonRoll = await ensureSeasonRollover(row);
    const seasonInfo = getSeasonInfo(seasonRoll.seasonKey);
    const tierInfo = computeSeasonTier(seasonRoll.seasonXp, seasonRoll.seasonKey);
    const dayKey = getBerlinDayKey();
    const weekKey = getBerlinWeekKey();
    const chStore = normalizeChallengeStore(row.challengeProgress, dayKey, weekKey);
    const activeTempBadges = filterActiveTempBadges(row.tempBadges);
    const claimedAchievements = parseJsonArray(row.claimedAchievements).map(String);

    const buildChallengeView = (defs, bucket, scope, expiresAt) => defs.map(def => {
        const prog = Math.min(def.target, Math.max(0, Number(bucket.progress[def.id]) || 0));
        const claimed = bucket.claimed.includes(def.id);
        return {
            ...def,
            scope,
            progress: prog,
            completed: prog >= def.target,
            claimed,
            expiresAt
        };
    });

    const daily = buildChallengeView(getDailyChallengesForKey(dayKey), chStore.daily, 'daily', getDayEndIso());
    const weekly = buildChallengeView(getWeeklyChallengesForKey(weekKey), chStore.weekly, 'weekly', getWeekEndIso());
    const history = await dbAll(
        'SELECT seasonKey, seasonXp, maxTier, eliminationWins, investigatorPoints, finishedAt FROM season_history WHERE email = ? ORDER BY seasonKey DESC LIMIT 12',
        [cleanEmail]
    );

    const rawTemp = parseJsonArray(row.tempBadges);
    if (rawTemp.length !== activeTempBadges.length) {
        await dbRun('UPDATE users SET tempBadges = ? WHERE email = ?', [JSON.stringify(activeTempBadges), cleanEmail]);
    }

    let bestMonthlyRanks = null;
    try {
        bestMonthlyRanks = await getUserBestMonthlyRanks(cleanEmail);
    } catch (_) {
        bestMonthlyRanks = null;
    }

    return {
        ok: true,
        stats: {
            eliminationWins: Math.max(0, Number(row.eliminationWins) || 0),
            eliminationPlayed: Math.max(0, Number(row.eliminationPlayed) || 0),
            leaksTriggered: Math.max(0, Number(row.leaksTriggered) || 0),
            investigatorPoints: Math.max(0, Number(row.investigatorPoints) || 0),
            roundsSurvived: Math.max(0, Number(row.roundsSurvived) || 0),
            challengesCompleted: Math.max(0, Number(row.challengesCompleted) || 0)
        },
        season: {
            ...seasonInfo,
            xp: tierInfo.xp,
            tier: tierInfo.tier,
            prevTierXp: tierInfo.prevTierXp,
            nextTierXp: tierInfo.nextTierXp,
            claimedTiers: seasonRoll.seasonClaimedTiers
        },
        challenges: {
            dayKey,
            weekKey,
            daily,
            weekly
        },
        tempBadges: activeTempBadges,
        claimedAchievements,
        seasonHistory: history || [],
        bestMonthlyRanks,
        achievementRewards: Object.fromEntries(
            Object.entries(ACHIEVEMENT_REWARDS).map(([k, v]) => [k, { coins: v.coins, xp: v.xp, seasonXp: v.seasonXp }])
        )
    };
}

function advanceChallengesForEvent(chStore, dayKey, weekKey, eventType, delta = 1) {
    const safeDelta = Math.max(0, Math.min(20, Math.floor(Number(delta) || 0)));
    const updateBucket = (defs, bucket) => {
        for (const def of defs) {
            const matches = def.event === eventType
                || (def.event === 'task_any' && (eventType === 'task_truth' || eventType === 'task_dare'));
            if (!matches) continue;
            const prev = Math.max(0, Number(bucket.progress[def.id]) || 0);
            const next = def.mode === 'max'
                ? Math.max(prev, safeDelta)
                : prev + safeDelta;
            bucket.progress[def.id] = Math.min(def.target, next);
        }
    };
    updateBucket(getDailyChallengesForKey(dayKey), chStore.daily);
    updateBucket(getWeeklyChallengesForKey(weekKey), chStore.weekly);
    return chStore;
}

const PROGRESSION_EVENT_SEASON_XP = {
    task_truth: 15,
    task_dare: 25,
    wheel_spin: 8,
    chat_sent: 3,
    joker_used: 10,
    elimination_survived: 40,
    elimination_win: 75,
    leak_self: 5,
    report_verified: 35,
    streak_hit: 0,
    daily_claimed: 0
};

const PROGRESSION_EVENT_INVESTIGATOR = {
    task_truth: 2,
    task_dare: 2,
    wheel_spin: 1,
    chat_sent: 0,
    joker_used: 1,
    elimination_survived: 12,
    elimination_win: 25,
    leak_self: 0,
    report_verified: 15,
    streak_hit: 0,
    daily_claimed: 0
};

export async function recordProgressionEvent(email, eventType, delta = 1) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const ev = String(eventType || '').trim();
    if (!cleanEmail || !Object.prototype.hasOwnProperty.call(PROGRESSION_EVENT_SEASON_XP, ev)) {
        return { ok: false, error: 'invalid_event' };
    }
    const row = await dbGet('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (!row) return { ok: false, error: 'not_found' };

    const seasonRoll = await ensureSeasonRollover(row);
    const dayKey = getBerlinDayKey();
    const weekKey = getBerlinWeekKey();
    const chStore = normalizeChallengeStore(row.challengeProgress, dayKey, weekKey);
    const safeDelta = ev === 'streak_hit'
        ? Math.max(0, Math.min(1000, Math.floor(Number(delta) || 0)))
        : Math.max(1, Math.min(5, Math.floor(Number(delta) || 1)));

    advanceChallengesForEvent(chStore, dayKey, weekKey, ev, safeDelta);

    const seasonXpGain = (PROGRESSION_EVENT_SEASON_XP[ev] || 0) * (ev === 'streak_hit' ? 0 : safeDelta);
    const invGain = (PROGRESSION_EVENT_INVESTIGATOR[ev] || 0) * (ev === 'streak_hit' ? 0 : safeDelta);
    const nextSeasonXp = seasonRoll.seasonXp + seasonXpGain;
    const nextInv = Math.max(0, Number(row.investigatorPoints) || 0) + invGain;

    await dbRun(
        `UPDATE users SET seasonKey = ?, seasonXp = ?, investigatorPoints = ?, challengeProgress = ?, updatedAt = ? WHERE email = ?`,
        [seasonRoll.seasonKey, nextSeasonXp, nextInv, JSON.stringify(chStore), new Date().toISOString(), cleanEmail]
    );
    return {
        ok: true,
        event: ev,
        seasonXpGain,
        investigatorGain: invGain,
        seasonXp: nextSeasonXp,
        investigatorPoints: nextInv,
        tier: computeSeasonTier(nextSeasonXp, seasonRoll.seasonKey).tier
    };
}

export async function recordEliminationRoundResult(email, { won = false, leaked = false, survived = false, playersCount = 2 } = {}) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return { ok: false, error: 'invalid_email' };
    const row = await dbGet('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (!row) return { ok: false, error: 'not_found' };

    const seasonRoll = await ensureSeasonRollover(row);
    const dayKey = getBerlinDayKey();
    const weekKey = getBerlinWeekKey();
    const chStore = normalizeChallengeStore(row.challengeProgress, dayKey, weekKey);
    const pCount = Math.max(1, Math.min(30, Math.floor(Number(playersCount) || 2)));
    const legitMulti = pCount >= 2;

    const elimWinsAdd = (won && legitMulti) ? 1 : 0;
    const leaksAdd = leaked ? 1 : 0;
    const survivedAdd = ((survived || won) && !leaked && legitMulti) ? 1 : 0;
    let coinBonus = 0;
    let xpBonus = 0;
    let seasonXpBonus = 15;
    let invBonus = 0;

    if (elimWinsAdd) {
        coinBonus = 30 + Math.min(50, (pCount - 2) * 8);
        xpBonus = 60 + Math.min(100, (pCount - 2) * 15);
        seasonXpBonus = 100 + Math.min(80, (pCount - 2) * 12);
        invBonus = 25 + Math.min(30, (pCount - 2) * 5);
        advanceChallengesForEvent(chStore, dayKey, weekKey, 'elimination_win', 1);
        advanceChallengesForEvent(chStore, dayKey, weekKey, 'elimination_survived', 1);
    } else if (survivedAdd) {
        coinBonus = 12;
        xpBonus = 25;
        seasonXpBonus = 50;
        invBonus = 12;
        advanceChallengesForEvent(chStore, dayKey, weekKey, 'elimination_survived', 1);
    }

    const badges = parseJsonArray(row.badges);
    const nextWins = Math.max(0, Number(row.eliminationWins) || 0) + elimWinsAdd;
    const nextSurvived = Math.max(0, Number(row.roundsSurvived) || 0) + survivedAdd;
    const nextInv = Math.max(0, Number(row.investigatorPoints) || 0) + invBonus;
    if (nextWins >= 1 && !badges.includes('🏅 Last One Standing')) badges.push('🏅 Last One Standing');
    if (nextWins >= 5 && !badges.includes('👑 Überlebens-Legende')) badges.push('👑 Überlebens-Legende');
    if (nextSurvived >= 5 && !badges.includes('🛡️ Eiserne Nerven')) badges.push('🛡️ Eiserne Nerven');
    if (nextInv >= 50 && !badges.includes('🕵️ Junior-Ermittler')) badges.push('🕵️ Junior-Ermittler');
    if (nextInv >= 250 && !badges.includes('🕵️ Meister-Ermittler')) badges.push('🕵️ Meister-Ermittler');

    const monthUpdate = addMonthsCoinsHelper(row, coinBonus);
    await dbRun(
        `UPDATE users SET
            eliminationWins = ?, eliminationPlayed = ?, leaksTriggered = ?, roundsSurvived = ?,
            investigatorPoints = ?, seasonKey = ?, seasonXp = ?, challengeProgress = ?,
            coins = ?, xp = ?, monthlyCoins = ?, monthlyCoinsMonth = ?, bestMonthlyCoins = ?, bestMonthlyMonth = ?,
            badges = ?, updatedAt = ?
         WHERE email = ?`,
        [
            nextWins,
            Math.max(0, Number(row.eliminationPlayed) || 0) + 1,
            Math.max(0, Number(row.leaksTriggered) || 0) + leaksAdd,
            nextSurvived,
            nextInv,
            seasonRoll.seasonKey,
            seasonRoll.seasonXp + seasonXpBonus,
            JSON.stringify(chStore),
            Math.max(0, Number(row.coins) || 0) + coinBonus,
            Math.max(0, Number(row.xp) || 0) + xpBonus,
            monthUpdate.monthlyCoins,
            monthUpdate.monthlyCoinsMonth,
            monthUpdate.bestMonthlyCoins,
            monthUpdate.bestMonthlyMonth,
            JSON.stringify(badges),
            new Date().toISOString(),
            cleanEmail
        ]
    );
    const updatedUser = await getUserByEmail(cleanEmail);
    return {
        ok: true,
        rewards: { coins: coinBonus, xp: xpBonus, seasonXp: seasonXpBonus, investigatorPoints: invBonus },
        user: updatedUser
    };
}

export async function claimSeasonTierReward(email, tierNum) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const tier = Math.floor(Number(tierNum));
    if (!cleanEmail || !Number.isFinite(tier) || tier < 1) return { ok: false, error: 'invalid_tier' };
    const row = await dbGet('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (!row) return { ok: false, error: 'not_found' };

    const seasonRoll = await ensureSeasonRollover(row);
    const tiers = getSeasonTiers(seasonRoll.seasonKey);
    const spec = tiers.find(t => t.tier === tier);
    if (!spec) return { ok: false, error: 'invalid_tier' };
    if (seasonRoll.seasonXp < spec.xp) return { ok: false, error: 'locked' };
    if (seasonRoll.seasonClaimedTiers.includes(tier)) return { ok: false, error: 'already_claimed' };

    const claimed = [...seasonRoll.seasonClaimedTiers, tier].sort((a, b) => a - b);
    const badges = parseJsonArray(row.badges);
    if (spec.badge && !badges.includes(spec.badge)) badges.push(spec.badge);
    const monthUpdate = addMonthsCoinsHelper(row, spec.coins);

    await dbRun(
        `UPDATE users SET
            seasonKey = ?, seasonClaimedTiers = ?,
            coins = ?, xp = ?, monthlyCoins = ?, monthlyCoinsMonth = ?, bestMonthlyCoins = ?, bestMonthlyMonth = ?,
            jokerSkip = ?, jokerForce = ?, badges = ?, updatedAt = ?
         WHERE email = ?`,
        [
            seasonRoll.seasonKey,
            JSON.stringify(claimed),
            Math.max(0, Number(row.coins) || 0) + (spec.coins || 0),
            Math.max(0, Number(row.xp) || 0) + (spec.bonusXp || 0),
            monthUpdate.monthlyCoins,
            monthUpdate.monthlyCoinsMonth,
            monthUpdate.bestMonthlyCoins,
            monthUpdate.bestMonthlyMonth,
            Math.max(0, Number(row.jokerSkip) || 0) + (spec.jokerSkip || 0),
            Math.max(0, Number(row.jokerForce) || 0) + (spec.jokerForce || 0),
            JSON.stringify(badges),
            new Date().toISOString(),
            cleanEmail
        ]
    );
    const updatedUser = await getUserByEmail(cleanEmail);
    return { ok: true, reward: spec, user: updatedUser };
}

export async function claimChallengeReward(email, scope, challengeId) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const sc = String(scope || '').toLowerCase() === 'weekly' ? 'weekly' : 'daily';
    const cid = String(challengeId || '').trim();
    if (!cleanEmail || !cid) return { ok: false, error: 'invalid' };
    const row = await dbGet('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (!row) return { ok: false, error: 'not_found' };

    const seasonRoll = await ensureSeasonRollover(row);
    const dayKey = getBerlinDayKey();
    const weekKey = getBerlinWeekKey();
    const chStore = normalizeChallengeStore(row.challengeProgress, dayKey, weekKey);
    const defs = sc === 'weekly' ? getWeeklyChallengesForKey(weekKey) : getDailyChallengesForKey(dayKey);
    const def = defs.find(d => d.id === cid);
    if (!def) return { ok: false, error: 'challenge_not_found' };

    const bucket = chStore[sc];
    const prog = Math.max(0, Number(bucket.progress[cid]) || 0);
    if (prog < def.target) return { ok: false, error: 'not_completed' };
    if (bucket.claimed.includes(cid)) return { ok: false, error: 'already_claimed' };

    bucket.claimed.push(cid);
    if (sc === 'daily') {
        advanceChallengesForEvent(chStore, dayKey, weekKey, 'daily_claimed', 1);
    }

    const activeTempBadges = filterActiveTempBadges(row.tempBadges);
    let grantedTempBadge = null;
    if (def.tempBadge) {
        const expIso = new Date(Date.now() + (def.tempBadge.ttlHours || 24) * 3600000).toISOString();
        grantedTempBadge = {
            id: def.tempBadge.id,
            icon: def.tempBadge.icon,
            labelDe: def.tempBadge.labelDe,
            labelEn: def.tempBadge.labelEn,
            labelNl: def.tempBadge.labelNl,
            expiresAt: expIso
        };
        const idx = activeTempBadges.findIndex(b => b.id === grantedTempBadge.id);
        if (idx >= 0) activeTempBadges[idx] = grantedTempBadge;
        else activeTempBadges.push(grantedTempBadge);
    }

    const nextChallengesCompleted = Math.max(0, Number(row.challengesCompleted) || 0) + 1;
    const nextInv = Math.max(0, Number(row.investigatorPoints) || 0) + (def.investigatorReward || 0);
    const badges = parseJsonArray(row.badges);
    if (nextChallengesCompleted >= 5 && !badges.includes('🎯 Challenge-Starter')) badges.push('🎯 Challenge-Starter');
    if (nextChallengesCompleted >= 20 && !badges.includes('🎯 Challenge-Veteran')) badges.push('🎯 Challenge-Veteran');
    if (nextInv >= 50 && !badges.includes('🕵️ Junior-Ermittler')) badges.push('🕵️ Junior-Ermittler');
    if (nextInv >= 250 && !badges.includes('🕵️ Meister-Ermittler')) badges.push('🕵️ Meister-Ermittler');

    const monthUpdate = addMonthsCoinsHelper(row, def.coinReward || 0);
    await dbRun(
        `UPDATE users SET
            challengeProgress = ?, tempBadges = ?, challengesCompleted = ?,
            investigatorPoints = ?, seasonKey = ?, seasonXp = ?,
            coins = ?, xp = ?, monthlyCoins = ?, monthlyCoinsMonth = ?, bestMonthlyCoins = ?, bestMonthlyMonth = ?,
            badges = ?, updatedAt = ?
         WHERE email = ?`,
        [
            JSON.stringify(chStore),
            JSON.stringify(activeTempBadges),
            nextChallengesCompleted,
            nextInv,
            seasonRoll.seasonKey,
            seasonRoll.seasonXp + (def.seasonXpReward || 0),
            Math.max(0, Number(row.coins) || 0) + (def.coinReward || 0),
            Math.max(0, Number(row.xp) || 0) + (def.xpReward || 0),
            monthUpdate.monthlyCoins,
            monthUpdate.monthlyCoinsMonth,
            monthUpdate.bestMonthlyCoins,
            monthUpdate.bestMonthlyMonth,
            JSON.stringify(badges),
            new Date().toISOString(),
            cleanEmail
        ]
    );
    const updatedUser = await getUserByEmail(cleanEmail);
    return {
        ok: true,
        reward: {
            coins: def.coinReward || 0,
            xp: def.xpReward || 0,
            seasonXp: def.seasonXpReward || 0,
            investigatorPoints: def.investigatorReward || 0,
            tempBadge: grantedTempBadge
        },
        user: updatedUser
    };
}

export async function claimAchievementReward(email, achievementId) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const aid = String(achievementId || '').trim();
    if (!cleanEmail || !aid) return { ok: false, error: 'invalid' };
    const reward = ACHIEVEMENT_REWARDS[aid];
    if (!reward) return { ok: false, error: 'unknown_achievement' };
    const row = await dbGet('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (!row) return { ok: false, error: 'not_found' };

    const seasonRoll = await ensureSeasonRollover(row);
    const claimed = parseJsonArray(row.claimedAchievements).map(String);
    if (claimed.includes(aid)) return { ok: false, error: 'already_claimed' };

    const badges = parseJsonArray(row.badges);
    const userView = {
        eliminationWins: Number(row.eliminationWins) || 0,
        roundsSurvived: Number(row.roundsSurvived) || 0,
        investigatorPoints: Number(row.investigatorPoints) || 0,
        challengesCompleted: Number(row.challengesCompleted) || 0,
        seasonXp: seasonRoll.seasonXp,
        seasonKey: seasonRoll.seasonKey,
        badges
    };
    const isUnlocked = badges.includes(aid) || (typeof reward.check === 'function' && reward.check(userView));
    if (!isUnlocked) {
        const truths = Number(row.truthCount) || 0;
        const dares = Number(row.dareCount) || 0;
        const total = truths + dares;
        const bestStreak = Math.max(Number(row.gameStreak) || 0, Number(row.streak) || 0);
        const lvl = levelFromXpServer(row.xp);
        const coins = Number(row.coins) || 0;
        const statChecks = {
            '🌟 Erste Schritte': total >= 1,
            '🔥 10 Pflichten': dares >= 10,
            '🔥 25 Pflichten': dares >= 25,
            '🔥 50 Pflichten': dares >= 50,
            '🔥 100 Pflichten': dares >= 100,
            '💡 10 Wahrheiten': truths >= 10,
            '💡 25 Wahrheiten': truths >= 25,
            '💡 50 Wahrheiten': truths >= 50,
            '💡 100 Wahrheiten': truths >= 100,
            '⚡ Streak-Monster': bestStreak >= 5,
            '⚡ Streak-Legende': bestStreak >= 15,
            '⚡ Unstoppable': bestStreak >= 30,
            '⚡ Streak-Gott': bestStreak >= 50,
            '🎯 25 Aufgaben': total >= 25,
            '🎯 50 Aufgaben': total >= 50,
            '🎯 100 Aufgaben': total >= 100,
            '🎯 250 Aufgaben': total >= 250,
            '🏆 Partystufe 10': lvl >= 10,
            '🏆 Partystufe 25': lvl >= 25,
            '🏆 Partystufe 50': lvl >= 50,
            '🏆 Partystufe 100': lvl >= 100,
            '💰 Coin-Sammler': coins >= 200,
            '💰 Coin-König': coins >= 500,
            '💰 Coin-Tycoon': coins >= 1000,
            '💰 Coin-Imperator': coins >= 2500,
            '🍻 Party-Animal': total >= 30 && bestStreak >= 10
        };
        if (!statChecks[aid]) return { ok: false, error: 'locked' };
    }

    if (!badges.includes(aid)) badges.push(aid);
    claimed.push(aid);
    const monthUpdate = addMonthsCoinsHelper(row, reward.coins || 0);
    await dbRun(
        `UPDATE users SET
            claimedAchievements = ?, badges = ?,
            coins = ?, xp = ?, monthlyCoins = ?, monthlyCoinsMonth = ?, bestMonthlyCoins = ?, bestMonthlyMonth = ?,
            seasonKey = ?, seasonXp = ?, updatedAt = ?
         WHERE email = ?`,
        [
            JSON.stringify(claimed),
            JSON.stringify(badges),
            Math.max(0, Number(row.coins) || 0) + (reward.coins || 0),
            Math.max(0, Number(row.xp) || 0) + (reward.xp || 0),
            monthUpdate.monthlyCoins,
            monthUpdate.monthlyCoinsMonth,
            monthUpdate.bestMonthlyCoins,
            monthUpdate.bestMonthlyMonth,
            seasonRoll.seasonKey,
            seasonRoll.seasonXp + (reward.seasonXp || 0),
            new Date().toISOString(),
            cleanEmail
        ]
    );
    const updatedUser = await getUserByEmail(cleanEmail);
    return {
        ok: true,
        reward: { coins: reward.coins || 0, xp: reward.xp || 0, seasonXp: reward.seasonXp || 0 },
        user: updatedUser
    };
}

export async function getUserBestMonthlyRanks(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return { ok: false, error: 'invalid_email' };

    const usersRows = await dbAll(
        `SELECT email, monthlyCoins, monthlyCoinsMonth, bestMonthlyCoins, bestMonthlyMonth,
                seasonKey, seasonXp, investigatorPoints, banned
         FROM users`
    );
    const periodRows = await dbAll(
        `SELECT email, periodKey, xpEarned, coinsEarned, truthCount, dareCount, playSeconds, bestStreak
         FROM user_period_stats
         WHERE periodType = 'month'`
    );
    const seasonRows = await dbAll(
        `SELECT email, seasonKey, seasonXp, investigatorPoints FROM season_history`
    );

    const eligibleSet = new Set();
    for (const u of usersRows) {
        const em = String(u.email || '').trim().toLowerCase();
        if (!em) continue;
        if (!u.banned || em === cleanEmail) eligibleSet.add(em);
    }

    const validMonthKey = (k) => /^\d{4}-\d{2}$/.test(String(k || '').trim());
    const categories = ['coins', 'xp', 'tasks', 'playSeconds', 'streak', 'seasonXp', 'investigator'];
    const byCatMonth = {};
    for (const c of categories) byCatMonth[c] = new Map();
    const allMonths = new Set();

    const setMax = (cat, monthKey, em, val) => {
        const mk = String(monthKey || '').trim();
        if (!validMonthKey(mk) || !eligibleSet.has(em)) return;
        const num = Math.max(0, Number(val) || 0);
        if (num <= 0) return;
        allMonths.add(mk);
        let mMap = byCatMonth[cat].get(mk);
        if (!mMap) {
            mMap = new Map();
            byCatMonth[cat].set(mk, mMap);
        }
        const prev = mMap.get(em) || 0;
        if (num > prev) mMap.set(em, num);
    };

    for (const r of periodRows) {
        const em = String(r.email || '').trim().toLowerCase();
        const mk = String(r.periodKey || '').trim();
        setMax('coins', mk, em, r.coinsEarned);
        setMax('xp', mk, em, r.xpEarned);
        setMax('tasks', mk, em, (Number(r.truthCount) || 0) + (Number(r.dareCount) || 0));
        setMax('playSeconds', mk, em, r.playSeconds);
        setMax('streak', mk, em, r.bestStreak);
    }

    for (const s of seasonRows) {
        const em = String(s.email || '').trim().toLowerCase();
        const mk = String(s.seasonKey || '').trim();
        setMax('seasonXp', mk, em, s.seasonXp);
        setMax('investigator', mk, em, s.investigatorPoints);
    }

    const activeMonthKey = getBerlinSeasonKey();
    for (const u of usersRows) {
        const em = String(u.email || '').trim().toLowerCase();
        const mcMonth = validMonthKey(u.monthlyCoinsMonth) ? String(u.monthlyCoinsMonth).trim() : '';
        if (mcMonth && (Number(u.monthlyCoins) || 0) > 0) {
            setMax('coins', mcMonth, em, u.monthlyCoins);
        }
        const bmMonth = validMonthKey(u.bestMonthlyMonth) ? String(u.bestMonthlyMonth).trim() : '';
        if (bmMonth && (Number(u.bestMonthlyCoins) || 0) > 0) {
            setMax('coins', bmMonth, em, u.bestMonthlyCoins);
        }
        const sKey = validMonthKey(u.seasonKey) ? String(u.seasonKey).trim() : activeMonthKey;
        if ((Number(u.seasonXp) || 0) > 0) setMax('seasonXp', sKey, em, u.seasonXp);
        if ((Number(u.investigatorPoints) || 0) > 0) setMax('investigator', sKey, em, u.investigatorPoints);
    }

    const bestByCategory = {};
    let overall = null;

    for (const cat of categories) {
        let best = null;
        for (const [mk, mMap] of byCatMonth[cat].entries()) {
            const myVal = mMap.get(cleanEmail) || 0;
            if (myVal <= 0) continue;
            let higher = 0;
            for (const val of mMap.values()) {
                if (val > myVal) higher++;
            }
            const rank = higher + 1;
            const total = mMap.size;
            const candidate = { rank, total, month: mk, value: myVal };
            if (
                !best
                || candidate.rank < best.rank
                || (candidate.rank === best.rank && candidate.value > best.value)
                || (candidate.rank === best.rank && candidate.value === best.value && candidate.month > best.month)
            ) {
                best = candidate;
            }
        }
        bestByCategory[cat] = best;
        if (best) {
            const ovCand = { category: cat, ...best };
            if (
                !overall
                || ovCand.rank < overall.rank
                || (ovCand.rank === overall.rank && ovCand.total > overall.total)
                || (ovCand.rank === overall.rank && ovCand.total === overall.total && ovCand.month > overall.month)
            ) {
                overall = ovCand;
            }
        }
    }

    return {
        ok: true,
        monthsTracked: allMonths.size,
        overall,
        categories: bestByCategory
    };
}
