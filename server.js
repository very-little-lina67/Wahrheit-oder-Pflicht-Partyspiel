import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import tls from 'tls';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import webpush from 'web-push';

import dns from 'dns/promises';
import crypto from 'crypto';
import {
    initializeDatabase,
    dbRun,
    dbGet,
    dbAll,
    getUserByEmail,
    getUserByEmailOrName,
    getUsersByEmailOrName,
    createUser,
    updateUserProfile,
    setOnlineStatus,
    setPresenceStatus,
    setUserCurrentLobby,
    clearLobbyForUsers,
    normalizePresenceStatus,
    generateVerificationCode,
    setVerificationCode,
    markEmailVerified,
    updateUnverifiedRegistration,
    searchUsers,
    getAllUsers,
    getLeaderboardUsers,
    updateUserRole,
    updateUserPassword,
    setPasswordResetCode,
    incrementPasswordResetAttempts,
    clearPasswordResetCode,
    completePasswordReset,
    deleteUser,
    getFriends,
    addFriendPair,
    removeFriendPair,
    createFriendRequest,
    getFriendRequests,
    deleteFriendRequest,
    saveDirectMessage,
    getDirectMessages,
    markDirectMessagesRead,
    getUnreadDmCount,
    getDmConversations,
    createInvite,
    getInvites,
    deleteInvite,
    saveFeedback,
    getAllFeedback,
    getFeedbackById,
    updateFeedbackStatus,
    getUserFeedback,
    getPendingFeedbackNotifications,
    ackFeedbackNotifications,
    deleteFeedback,
    getRatingSummary,
    hasUserRated,
    saveLobbyState,
    getLobbyState,
    deleteLobbyState,
    getOrInitVapidKeys,
    savePushSubscription,
    deletePushSubscription,
    sendWebPushNotification,
    updateUserLastIp,
    getUserIpHistory,
    getEmailsForIp,
    purgeOldIpHistory,
    isIpBanned,
    banIp,
    unbanIp,
    banUser,
    unbanUser,
    warnUser,
    getUsersByIp,
    getIpBanList,
    claimAdventReward,
    claimHeiligabendReward,
    recordUserPlayTime,
    grantUserXp,
    createUserReport,
    listUserReports,
    resolveUserReport,
    createBanAppeal,
    listBanAppeals,
    getBanAppeal,
    voteOnBanAppeal,
    listPendingAppealsForVoter,
    expireOpenAppeals,
    createAdminApplication,
    listAdminApplications,
    getAdminApplication,
    voteOnAdminApplication,
    listPendingApplicationsForVoter,
    expireOpenApplications,
    getBerlinDateParts,
    getUserPeriodRecap,
    markRecapSeen,
    getOrComputeDailyGlobalAverages
} from './database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// .env zuverlässig laden (sowohl aus Verzeichnis der server.js als auch process.cwd())
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config();

const isNginxProxyPortCollision = Boolean(
    process.env.NGINX_PORT && process.env.PORT && process.env.PORT === process.env.NGINX_PORT
);
const PORT = parseInt(
    process.env.WOP_PORT
    || (isNginxProxyPortCollision ? process.env.DEFAULT_APP_PORT : process.env.PORT)
    || process.env.DEFAULT_APP_PORT
    || 3000,
    10
);
/** Zeitpunkt des letzten Server-/App-Starts (Prozessstart) */
const SERVER_STARTED_AT = new Date();
const SERVER_STARTED_AT_ISO = SERVER_STARTED_AT.toISOString();
const MASTER_EMAIL_LIST = (
    process.env.MASTER_EMAILS ||
    process.env.MASTER_EMAIL ||
    'master@vibe.party,christian.heinrich@omoflow.de'
).split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const MASTER_EMAIL = MASTER_EMAIL_LIST[0] || 'master@vibe.party';
function isMasterEmail(email) {
    return MASTER_EMAIL_LIST.includes(String(email || '').trim().toLowerCase());
}

/** Client-IP hinter Nginx/Proxy (X-Forwarded-For) oder Socket */
function getClientIp(req) {
    try {
        const xf = req.headers['x-forwarded-for'] || '';
        if (xf) {
            const first = String(xf).split(',')[0].trim();
            if (first && first !== 'unknown') return first.replace(/^::ffff:/, '').slice(0, 64);
        }
        const xr = req.headers['x-real-ip'] || '';
        if (xr) return String(xr).trim().replace(/^::ffff:/, '').slice(0, 64);
        if (req.ip) return String(req.ip).replace(/^::ffff:/, '').slice(0, 64);
        const ip = (req.socket && req.socket.remoteAddress) || '';
        return String(ip || '').replace(/^::ffff:/, '').slice(0, 64);
    } catch (_) {
        return '';
    }
}

function getSocketClientIp(socket) {
    try {
        const h = (socket && socket.handshake && socket.handshake.headers) || {};
        const xf = h['x-forwarded-for'] || '';
        if (xf) {
            const first = String(xf).split(',')[0].trim();
            if (first && first !== 'unknown') return first.replace(/^::ffff:/, '').slice(0, 64);
        }
        if (h['x-real-ip']) return String(h['x-real-ip']).trim().replace(/^::ffff:/, '').slice(0, 64);
        const addr = (socket.handshake && socket.handshake.address) || (socket.conn && socket.conn.remoteAddress) || '';
        return String(addr || '').replace(/^::ffff:/, '').slice(0, 64);
    } catch (_) {
        return '';
    }
}

/** Wegwerf- / Spaß-Domains blockieren */
const DISPOSABLE_EMAIL_DOMAINS = new Set([
    'mailinator.com', 'guerrillamail.com', 'guerrillamail.de', '10minutemail.com', 'tempmail.com',
    'temp-mail.org', 'throwaway.email', 'yopmail.com', 'sharklasers.com', 'trashmail.com',
    'getnada.com', 'maildrop.cc', 'discard.email', 'mailnesia.com', 'fakeinbox.com',
    'tempail.com', 'emailondeck.com', 'moakt.com', 'tmpmail.org', 'tmpmail.net',
    'spamgourmet.com', 'mailcatch.com', 'mytrashmail.com', 'mintemail.com',
    'example.com', 'example.org', 'example.net', 'test.com', 'localhost',
    'mail.com.com', 'asdasd.com', 'asdf.com', 'qwe.com', 'abc.com',
    'spaß.de', 'spass.de', 'fake.de', 'test.de', 'dummy.de', 'invalid.de'
]);

function isValidEmailFormat(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

function getEmailDomain(email) {
    const parts = String(email || '').trim().toLowerCase().split('@');
    return parts.length === 2 ? parts[1] : '';
}

function isDisposableEmail(email) {
    const domain = getEmailDomain(email);
    if (!domain) return true;
    if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) return true;
    // Häufige Spaß-Muster
    if (/^(test|fake|spam|temp|trash|noreply|no-reply)\./.test(domain)) return true;
    return false;
}

/** Prüft, ob die Domain MX-Records hat (kann E-Mails empfangen) */
async function domainCanReceiveEmail(email) {
    const domain = getEmailDomain(email);
    if (!domain || domain.length < 3) return false;
    const isDefinitiveMissing = (err) => err && (err.code === 'ENOTFOUND' || err.code === 'ENODATA' || err.code === 'NXDOMAIN');
    try {
        const mx = await dns.resolveMx(domain);
        return Array.isArray(mx) && mx.length > 0;
    } catch (mxErr) {
        if (!isDefinitiveMissing(mxErr)) return true;
        // Fallback: A/AAAA – manche Domains haben nur A, aber MX ist Standard
        try {
            const a = await dns.resolve4(domain);
            return Array.isArray(a) && a.length > 0;
        } catch (aErr) {
            if (!isDefinitiveMissing(aErr)) return true;
            try {
                const aaaa = await dns.resolve6(domain);
                return Array.isArray(aaaa) && aaaa.length > 0;
            } catch (aaaaErr) {
                return !isDefinitiveMissing(aaaaErr);
            }
        }
    }
}

async function validateRealEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    if (!isValidEmailFormat(clean)) {
        return { ok: false, error: 'Bitte eine gültige E-Mail-Adresse eingeben (z. B. name@domain.de).' };
    }
    if (isDisposableEmail(clean)) {
        return { ok: false, error: 'Wegwerf- oder Spaß-E-Mail-Adressen sind nicht erlaubt. Bitte eine echte E-Mail nutzen.' };
    }
    const canReceive = await domainCanReceiveEmail(clean);
    if (!canReceive) {
        return { ok: false, error: 'Diese E-Mail-Domain existiert nicht oder kann keine E-Mails empfangen. Bitte eine echte Adresse verwenden.' };
    }
    return { ok: true, email: clean };
}

function verificationExpiryIso() {
    return new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 Minuten
}

/** Direct-TLS Fallback: Versendet E-Mails über reines Node.js tls ohne npm-Abhängigkeiten */
function sendRawTlsEmail({ host, port, user, pass, from, to, subject, html, text }) {
    return new Promise((resolve, reject) => {
        let settled = false;
        let timer = null;
        let socket = null;

        const finish = (err, result) => {
            if (settled) return;
            settled = true;
            if (timer) {
                clearTimeout(timer);
                timer = null;
            }
            if (err) {
                try { if (socket) socket.destroy(); } catch (_) {}
                reject(err);
            } else {
                resolve(result);
            }
        };

        timer = setTimeout(() => {
            finish(new Error('SMTP Timeout (10s)'));
        }, 10000);

        socket = tls.connect({
            host,
            port,
            rejectUnauthorized: false
        }, () => {
            let step = 0;
            let buffer = '';

            socket.on('data', (chunk) => {
                buffer += chunk.toString();
                const lines = buffer.split('\r\n');
                const lastLine = lines[lines.length - 2] || lines[lines.length - 1];

                if (!/^\d{3}[ -]/.test(lastLine)) return;
                if (/^\d{3}-/.test(lastLine)) return; // Mehrzeilige SMTP-Antworten abwarten

                const code = parseInt(lastLine.slice(0, 3), 10);
                buffer = '';

                if (step === 0 && code === 220) {
                    step = 1;
                    socket.write('EHLO omoflow.de\r\n');
                } else if (step === 1 && code === 250) {
                    step = 2;
                    socket.write('AUTH LOGIN\r\n');
                } else if (step === 2 && code === 334) {
                    step = 3;
                    socket.write(Buffer.from(user).toString('base64') + '\r\n');
                } else if (step === 3 && code === 334) {
                    step = 4;
                    socket.write(Buffer.from(pass).toString('base64') + '\r\n');
                } else if (step === 4 && code === 235) {
                    step = 5;
                    socket.write(`MAIL FROM:<${user}>\r\n`);
                } else if (step === 5 && code === 250) {
                    step = 6;
                    socket.write(`RCPT TO:<${to}>\r\n`);
                } else if (step === 6 && code === 250) {
                    step = 7;
                    socket.write('DATA\r\n');
                } else if (step === 7 && code === 354) {
                    step = 8;
                    const boundary = `====wop_${Date.now()}====`;
                    const mailData =
                        `From: ${from}\r\n` +
                        `To: ${to}\r\n` +
                        `Subject: ${subject}\r\n` +
                        `MIME-Version: 1.0\r\n` +
                        `Content-Type: multipart/alternative; boundary="${boundary}"\r\n\r\n` +
                        `--${boundary}\r\n` +
                        `Content-Type: text/plain; charset=UTF-8\r\n\r\n` +
                        `${text}\r\n\r\n` +
                        `--${boundary}\r\n` +
                        `Content-Type: text/html; charset=UTF-8\r\n\r\n` +
                        `${html}\r\n\r\n` +
                        `--${boundary}--\r\n.\r\n`;
                    socket.write(mailData);
                } else if (step === 8 && code === 250) {
                    step = 9;
                    try { socket.write('QUIT\r\n'); } catch (_) {}
                    finish(null, { sent: true, response: lastLine });
                } else if (code >= 400) {
                    finish(new Error(`SMTP Fehler (${code}): ${lastLine}`));
                }
            });
        });

        socket.on('error', (err) => {
            finish(err);
        });
    });
}

/** Entfernt sensible Felder vor der Rückgabe an Clients */
function stripSensitiveUserFields(user) {
    if (!user || typeof user !== 'object') return user;
    const copy = { ...user };
    delete copy.passHash;
    delete copy.pass;
    delete copy.verificationCode;
    delete copy.verificationExpires;
    delete copy.resetCode;
    delete copy.resetExpires;
    delete copy.resetAttempts;
    return copy;
}

/** Generischer SMTP-Mailversand (nodemailer + Direct-TLS Port 465 Fallback) */
async function sendAppEmail({ toEmail, subject, text, html, logTag = '[MAIL]' }) {
    const host = process.env.SMTP_HOST || '';
    const user = process.env.SMTP_USER || '';
    const pass = process.env.SMTP_PASS || '';
    const from = process.env.SMTP_FROM || (user ? `"Wahrheit oder Pflicht" <${user}>` : '');
    const port = parseInt(process.env.SMTP_PORT || '465', 10);
    const secure = process.env.SMTP_SECURE === '1' || process.env.SMTP_SECURE === 'true' || port === 465;

    if (!host || !user || !pass) {
        return { sent: false, reason: 'smtp_not_configured' };
    }

    // 1. Zuerst nodemailer versuchen (falls installiert)
    try {
        const nodemailer = await import('nodemailer');
        const transporter = nodemailer.createTransport({
            host,
            port,
            secure,
            auth: { user, pass },
            tls: { rejectUnauthorized: false },
            connectionTimeout: 8000,
            greetingTimeout: 8000,
            socketTimeout: 10000
        });
        await transporter.sendMail({ from, to: toEmail, subject, text, html });
        console.log(`${logTag} E-Mail via nodemailer an ${toEmail} gesendet.`);
        return { sent: true };
    } catch (nmErr) {
        console.warn(`${logTag} nodemailer fehlgeschlagen oder nicht installiert (${nmErr.message}), starte Direct-TLS Fallback...`);
    }

    // 2. Direct-TLS SMTPS Fallback (funktioniert immer direkt über Node.js tls auf Port 465)
    try {
        await sendRawTlsEmail({ host, port: 465, user, pass, from, to: toEmail, subject, html, text });
        console.log(`${logTag} E-Mail via Direct-TLS an ${toEmail} gesendet.`);
        return { sent: true };
    } catch (rawErr) {
        console.error(`${logTag} Direct-TLS SMTP-Fehler:`, rawErr.message);
        return { sent: false, reason: rawErr.message || 'smtp_error' };
    }
}

/** Bestätigungscode nur per E-Mail senden – nie an den Client zurückgeben */
async function sendVerificationEmail(toEmail, code) {
    const subject = 'Dein Bestätigungscode – Wahrheit oder Pflicht';
    const text =
        `Hallo!\n\n` +
        `Dein Bestätigungscode für Wahrheit oder Pflicht lautet: ${code}\n\n` +
        `Der Code ist 30 Minuten gültig.\n` +
        `Falls du dich nicht registriert hast, kannst du diese E-Mail ignorieren.\n\n` +
        `— WOP / omoflow`;
    const html =
        `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0f172a;color:#e2e8f0;border-radius:12px">` +
        `<h2 style="margin:0 0 12px;color:#34d399">E-Mail bestätigen</h2>` +
        `<p style="margin:0 0 16px">Dein Bestätigungscode für <strong>Wahrheit oder Pflicht</strong>:</p>` +
        `<p style="font-size:28px;font-weight:700;letter-spacing:6px;text-align:center;padding:16px;background:#1e293b;border-radius:10px;margin:0 0 16px">${code}</p>` +
        `<p style="font-size:13px;color:#94a3b8;margin:0">Gültig für 30 Minuten. Wenn du dich nicht registriert hast, ignoriere diese Nachricht.</p>` +
        `</div>`;

    return sendAppEmail({ toEmail, subject, text, html, logTag: '[VERIFY]' });
}

/** Passwort-Reset-Code per E-Mail senden (DE / EN / NL) – Code niemals an Client zurückgeben */
async function sendPasswordResetEmail(toEmail, code, lang = 'de') {
    const l = (lang === 'en' || lang === 'nl') ? lang : 'de';
    const copy = {
        de: {
            subject: 'Passwort zurücksetzen – Wahrheit oder Pflicht',
            heading: 'Passwort zurücksetzen',
            intro: 'Du hast einen Code zum Zurücksetzen deines Passworts für <strong>Wahrheit oder Pflicht</strong> angefordert:',
            textIntro: 'Dein Code zum Zurücksetzen deines Passworts für Wahrheit oder Pflicht lautet:',
            valid: 'Der Code ist 15 Minuten gültig.',
            ignore: 'Falls du kein neues Passwort angefordert hast, kannst du diese E-Mail ignorieren.'
        },
        en: {
            subject: 'Reset your password – Truth or Dare',
            heading: 'Reset your password',
            intro: 'You requested a code to reset your password for <strong>Truth or Dare</strong>:',
            textIntro: 'Your password reset code for Truth or Dare is:',
            valid: 'This code is valid for 15 minutes.',
            ignore: 'If you did not request a password reset, you can safely ignore this email.'
        },
        nl: {
            subject: 'Wachtwoord opnieuw instellen – Waarheid of Opdracht',
            heading: 'Wachtwoord opnieuw instellen',
            intro: 'Je hebt een code aangevraagd om je wachtwoord voor <strong>Waarheid of Opdracht</strong> opnieuw in te stellen:',
            textIntro: 'Je resetcode voor Waarheid of Opdracht is:',
            valid: 'Deze code is 15 minuten geldig.',
            ignore: 'Als je geen nieuw wachtwoord hebt aangevraagd, kun je deze e-mail negeren.'
        }
    }[l];

    const text =
        `${copy.textIntro} ${code}\n\n` +
        `${copy.valid}\n` +
        `${copy.ignore}\n\n` +
        `— WOP / omoflow`;
    const html =
        `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0f172a;color:#e2e8f0;border-radius:12px">` +
        `<h2 style="margin:0 0 12px;color:#38bdf8">${copy.heading}</h2>` +
        `<p style="margin:0 0 16px">${copy.intro}</p>` +
        `<p style="font-size:28px;font-weight:700;letter-spacing:6px;text-align:center;padding:16px;background:#1e293b;border-radius:10px;margin:0 0 16px;color:#fde68a">${code}</p>` +
        `<p style="font-size:13px;color:#94a3b8;margin:0">${copy.valid} ${copy.ignore}</p>` +
        `</div>`;

    return sendAppEmail({ toEmail, subject: copy.subject, text, html, logTag: '[RESET]' });
}

const app = express();
app.set('trust proxy', true);

// CORS-Konfiguration
const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(s => s.trim())
    : ['https://www.wop.omoflow.de', 'https://wop.omoflow.de', 'http://localhost:3000', 'http://localhost:3002'];

app.use(cors({
    origin: (origin, callback) => {
        // Erlaube mobile Apps, lokale Aufrufe ohne Origin & konfigurierte Domains
        if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.omoflow.de')) {
            callback(null, true);
        } else {
            callback(null, true); // Tolerant für Browser/PWA
        }
    },
    credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.text({ type: 'text/plain', limit: '64kb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serverfehler-Ringpuffer für Diagnostik & Feedback (max. 50 Einträge)
const recentServerErrors = [];

/** Deutsche Zeit Europe/Berlin für Logs & Feedback */
function formatGermanDateTime(input = new Date()) {
    const d = input instanceof Date ? input : new Date(input);
    if (isNaN(d.getTime())) return '';
    try {
        const parts = new Intl.DateTimeFormat('de-DE', {
            timeZone: 'Europe/Berlin',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false
        }).formatToParts(d);
        const get = (t) => (parts.find(p => p.type === t) || {}).value || '';
        return get('day') + '.' + get('month') + '.' + get('year') + ' ' + get('hour') + ':' + get('minute') + ':' + get('second');
    } catch (_) {
        return d.toISOString();
    }
}

function recordServerError(entry) {
    try {
        const item = {
            timestamp: formatGermanDateTime(),
            at: Date.now(),
            path: entry.path || '',
            method: entry.method || '',
            status: entry.status || 500,
            error: String(entry.error || entry.message || 'Unbekannter Serverfehler').slice(0, 500),
            stack: entry.stack ? String(entry.stack).slice(0, 800) : '',
            email: entry.email ? String(entry.email).trim().toLowerCase() : null
        };
        recentServerErrors.unshift(item);
        if (recentServerErrors.length > 50) recentServerErrors.pop();
    } catch (_) {}
}

// Response-Hook: Erfasst automatisch HTTP 4xx/5xx API-Fehler für Feedback-Diagnose
app.use((req, res, next) => {
    const origJson = res.json;
    res.json = function(data) {
        if (res.statusCode >= 400 && data && data.error) {
            recordServerError({
                path: req.originalUrl || req.url,
                method: req.method,
                status: res.statusCode,
                error: data.error,
                email: req.body?.email || req.query?.email || req.query?.requester || null
            });
        }
        return origJson.apply(this, arguments);
    };
    next();
});

// Sicherheits- & Cache-Header für Frontend & PWA
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});

// Statische Dateien (Frontend)
app.use(express.static(__dirname, {
    maxAge: '1h',
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html') || filePath.endsWith('sw.js') || filePath.endsWith('.js') || filePath.endsWith('.css')) {
            // HTML, JS, CSS & Service Worker stets revalidieren (keine veralteten Clients)
            res.setHeader('Cache-Control', 'no-cache, must-revalidate');
        }
    }
}));

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: true,
        methods: ['GET', 'POST'],
        credentials: true
    },
    // Optimierte Intervalle: hält Cloud-Run/Nginx-Proxys & mobile NAT-Verbindungen zuverlässig wach
    pingInterval: 20000,
    pingTimeout: 45000,
    connectTimeout: 45000,
    allowUpgrades: true,
    httpCompression: false,
    perMessageDeflate: false
});

io.engine.on('connection_error', (err) => {
    try {
        console.warn('[WS connection_error]', err.code, err.message, err.req ? err.req.url : '');
    } catch (_) {}
});

// ==============================================================================
// IN-MEMORY REGISTRIES
// ==============================================================================

// email -> Set of socket.ids
const userSockets = new Map();
// socket.id -> { email, name }
const socketUsers = new Map();
// lobbyCode -> { code, hostEmail, settings, players: [], state: {}, spectators: [] }
const activeLobbies = new Map();

function findLiveLobbyForUser(userEmail) {
    const clean = String(userEmail || '').trim().toLowerCase();
    if (!clean) return '';
    for (const [code, lobby] of activeLobbies.entries()) {
        if (lobby.hostEmail && lobby.hostEmail.toLowerCase() === clean) return code;
        if (Array.isArray(lobby.players) && lobby.players.some(p => p.email && p.email.toLowerCase() === clean)) return code;
        if (Array.isArray(lobby.spectators) && lobby.spectators.some(s => s.email && s.email.toLowerCase() === clean)) return code;
    }
    return '';
}

function getSocketsForEmail(email) {
    if (!email) return [];
    const set = userSockets.get(String(email).trim().toLowerCase());
    return set ? Array.from(set) : [];
}

function emitToUser(email, event, data) {
    if (!email) return;
    const cleanEmail = String(email).trim().toLowerCase();
    io.to(`user:${cleanEmail}`).emit(event, data);
    const sockets = getSocketsForEmail(cleanEmail);
    sockets.forEach(sId => {
        io.to(sId).emit(event, data);
    });
}

/** Sendet Präsenz-Updates (Online/Offline/Status) an alle verbundenen Clients */
function broadcastPresence(email, isOnline, presenceStatus = 'offline') {
    if (!email) return;
    const cleanEmail = String(email).trim().toLowerCase();
    const normalized = normalizePresenceStatus(presenceStatus);
    const online = Boolean(isOnline) && normalized !== 'offline';
    io.emit('social:presence', {
        email: cleanEmail,
        isOnline: online,
        presenceStatus: online ? normalized : 'offline'
    });
}

function isUserActiveInApp(email) {
    if (!email) return false;
    const cleanEmail = String(email).trim().toLowerCase();
    const sockets = getSocketsForEmail(cleanEmail);
    if (!sockets || !sockets.length) return false;
    // Nur wenn mindestens ein verbundener Socket die App tatsächlich sichtbar im Vordergrund hat!
    return sockets.some(sId => {
        const s = io.sockets.sockets.get(sId);
        if (!s || !s.connected) return false;
        const userInfo = socketUsers.get(sId);
        return Boolean(userInfo && userInfo.isVisible === true);
    });
}

// Master / Admin Prüfung
function isAdminOrMaster(role, email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const r = String(role || '').trim().toLowerCase();
    return isMasterEmail(cleanEmail) || r === 'admin' || r === 'master';
}

// ==============================================================================
// REST API ROUTES
// ==============================================================================

// Healthcheck
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'wop-backend',
        version: '2.1.6',
        uptime: process.uptime(),
        activeConnections: socketUsers.size,
        activeLobbies: activeLobbies.size,
        timestamp: formatGermanDateTime()
    });
});

// Lobby Details / Verfügbarkeits-Check
app.get('/api/lobby/:code', async (req, res) => {
    try {
        const cleanCode = String(req.params.code || '').trim().toLowerCase();
        let lobby = activeLobbies.get(cleanCode);
        if (!lobby) {
            lobby = await getLobbyState(cleanCode);
        }
        if (!lobby) {
            return res.status(404).json({ exists: false, error: 'Lobby nicht gefunden.' });
        }
        // Einheitliche Form für Clients (Admin/Master-Zuschauer bei laufender Runde)
        const payload = {
            code: lobby.code || cleanCode,
            hostEmail: lobby.hostEmail || '',
            hostName: lobby.hostName || '',
            settings: lobby.settings || {},
            players: lobby.players || (lobby.state && lobby.state.players) || [],
            spectators: lobby.spectators || [],
            state: lobby.state || {},
            updatedAt: lobby.updatedAt || Date.now()
        };
        res.json({ exists: true, lobby: payload });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 1. Authentifizierung & Profil
app.post('/api/auth/register', async (req, res) => {
    try {
        const { email, username, password, passHash } = req.body;
        if (!email || !username || (!password && !passHash)) {
            return res.status(400).json({ error: 'Bitte E-Mail, Name und Passwort angeben.' });
        }

        const validation = await validateRealEmail(email);
        if (!validation.ok) {
            return res.status(400).json({ error: validation.error });
        }
        const cleanEmail = validation.email;
        const clientIp = getClientIp(req);
        const ipBan = await isIpBanned(clientIp);
        if (ipBan && !isMasterEmail(cleanEmail)) {
            return res.status(403).json({
                error: 'Registrierung von diesem Gerät/Netzwerk ist gesperrt.' + (ipBan.reason ? ' Grund: ' + ipBan.reason : '')
            });
        }

        const finalHash = passHash || password;
        const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
        const existing = await getUserByEmail(cleanEmail);
        if (existing) {
            if (existing.banned) {
                return res.status(403).json({
                    error: 'Dieses Konto wurde gesperrt.' + (existing.banReason ? ' Grund: ' + existing.banReason : '')
                });
            }
            if (existing.emailVerified) {
                return res.status(409).json({ error: 'Ein Account mit dieser E-Mail existiert bereits.' });
            }

            // Wenn kein SMTP konfiguriert ist (oder Master), unbestätigtes Konto direkt freischalten
            if (!smtpConfigured || isMasterEmail(cleanEmail)) {
                await updateUnverifiedRegistration(cleanEmail, {
                    name: username.trim(),
                    passHash: finalHash,
                    verificationCode: '',
                    verificationExpires: ''
                });
                const verifiedResumed = await markEmailVerified(cleanEmail);
                if (clientIp) {
                    try { await updateUserLastIp(cleanEmail, clientIp); } catch (_) {}
                }
                return res.status(200).json({
                    success: true,
                    resumed: true,
                    needsVerification: false,
                    mailSent: true,
                    message: 'Registrierung erfolgreich.',
                    user: stripSensitiveUserFields(verifiedResumed)
                });
            }

            // Unverifiziertes Konto: Registrierung fortsetzen & frischen Code senden
            const code = generateVerificationCode();
            const expires = verificationExpiryIso();
            const resumedUser = await updateUnverifiedRegistration(cleanEmail, {
                name: username.trim(),
                passHash: finalHash,
                verificationCode: code,
                verificationExpires: expires
            });
            if (clientIp) {
                try { await updateUserLastIp(cleanEmail, clientIp); } catch (_) {}
            }
            const mailResult = await sendVerificationEmail(cleanEmail, code);
            const mailSent = !!(mailResult && mailResult.sent);
            const mailError = !mailSent
                ? ((mailResult && (mailResult.reason || mailResult.error || mailResult.message)) || 'SMTP send failed')
                : undefined;
            if (!mailSent) {
                console.warn('[VERIFY] Mail-Versand bei Fortsetzung fehlgeschlagen:', mailError);
            }
            return res.status(200).json({
                success: true,
                resumed: true,
                needsVerification: true,
                mailSent,
                mailError,
                message: mailSent
                    ? 'Unbestätigte Registrierung fortgesetzt. Ein neuer Bestätigungscode wurde an deine E-Mail gesendet.'
                    : 'Unbestätigte Registrierung aktualisiert, aber E-Mail konnte nicht gesendet werden. Bitte Code erneut anfordern.',
                user: stripSensitiveUserFields(resumedUser)
            });
        }

        const role = isMasterEmail(cleanEmail) ? 'master' : 'user';
        const code = generateVerificationCode();
        const expires = verificationExpiryIso();
        // Master-Accounts sofort verifiziert; in Testumgebungen ohne SMTP ebenfalls direkt freischalten
        const emailVerified = (isMasterEmail(cleanEmail) || !smtpConfigured) ? 1 : 0;

        const user = await createUser({
            email: cleanEmail,
            name: username.trim(),
            passHash: finalHash,
            role,
            emailVerified,
            verificationCode: emailVerified ? '' : code,
            verificationExpires: emailVerified ? '' : expires
        });
        if (clientIp) {
            try { await updateUserLastIp(cleanEmail, clientIp); } catch (_) {}
        }

        let mailSent = true;
        let mailError = '';
        if (!emailVerified) {
            const mailResult = await sendVerificationEmail(cleanEmail, code);
            mailSent = !!(mailResult && mailResult.sent);
            if (!mailSent) {
                // Account behalten – Nutzer kann „Code erneut senden“.
                // Früher: Rollback → Registrierung wirkte dauerhaft kaputt bei SMTP-Problemen.
                mailError = (mailResult && (mailResult.reason || mailResult.error || mailResult.message)) || 'SMTP send failed';
                console.warn('[VERIFY] Mail-Versand fehlgeschlagen, Account bleibt bestehen:', mailError);
            }
        }

        res.status(201).json({
            success: true,
            needsVerification: !emailVerified,
            mailSent: emailVerified ? true : mailSent,
            mailError: mailSent || emailVerified ? undefined : mailError,
            message: emailVerified
                ? 'Registrierung erfolgreich.'
                : (mailSent
                    ? 'Registrierung erfolgreich. Bitte den Code aus deiner E-Mail eingeben.'
                    : 'Registrierung erfolgreich, aber E-Mail konnte nicht gesendet werden. Bitte Code erneut anfordern.'),
            user: stripSensitiveUserFields(user)
        });
    } catch (err) {
        console.error('Register-Fehler:', err);
        res.status(500).json({ error: 'Interner Serverfehler bei der Registrierung.' });
    }
});

app.post('/api/auth/verify-email', async (req, res) => {
    try {
        const { email, code } = req.body;
        if (!email || !code) {
            return res.status(400).json({ error: 'E-Mail und Bestätigungscode erforderlich.' });
        }
        const cleanEmail = String(email).trim().toLowerCase();
        const user = await getUserByEmail(cleanEmail);
        if (!user) {
            return res.status(404).json({ error: 'Benutzerkonto nicht gefunden.' });
        }
        if (user.emailVerified) {
            return res.json({ success: true, alreadyVerified: true, user: stripSensitiveUserFields(user) });
        }
        const expected = String(user.verificationCode || '').trim();
        const expires = user.verificationExpires ? new Date(user.verificationExpires).getTime() : 0;
        if (!expected || String(code).trim() !== expected) {
            return res.status(400).json({ error: 'Ungültiger Bestätigungscode.' });
        }
        if (expires && Date.now() > expires) {
            return res.status(400).json({ error: 'Bestätigungscode abgelaufen. Bitte neu anfordern.' });
        }
        const verifiedUser = await markEmailVerified(cleanEmail);
        res.json({
            success: true,
            user: verifiedUser ? stripSensitiveUserFields(verifiedUser) : null
        });
    } catch (err) {
        console.error('Verify-Fehler:', err);
        res.status(500).json({ error: 'Interner Serverfehler bei der Verifizierung.' });
    }
});

app.post('/api/auth/resend-code', async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const validation = await validateRealEmail(email);
        if (!validation.ok) return res.status(400).json({ error: validation.error });
        const cleanEmail = validation.email;
        const user = await getUserByEmail(cleanEmail);
        if (!user) return res.status(404).json({ error: 'Benutzerkonto nicht gefunden.' });
        if (user.emailVerified) {
            return res.json({ success: true, alreadyVerified: true });
        }
        const code = generateVerificationCode();
        const expires = verificationExpiryIso();
        await setVerificationCode(cleanEmail, code, expires);
        const mailResult = await sendVerificationEmail(cleanEmail, code);
        if (!mailResult.sent) {
            return res.status(503).json({
                error: 'Code konnte nicht per E-Mail gesendet werden. Bitte später erneut versuchen.'
            });
        }
        res.json({
            success: true,
            sent: true,
            message: 'Neuer Bestätigungscode wurde an deine E-Mail gesendet.'
        });
    } catch (err) {
        console.error('Resend-Fehler:', err);
        res.status(500).json({ error: 'Interner Serverfehler.' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, username, password, passHash } = req.body || {};
        const primaryIdentifier = String(email || username || '').trim();
        if (!primaryIdentifier || (!password && !passHash)) {
            return res.status(400).json({ error: 'E-Mail/Benutzername und Passwort erforderlich.' });
        }
        let candidates = await getUsersByEmailOrName(primaryIdentifier);
        if (!candidates.length && username && String(username).trim() && String(username).trim().toLowerCase() !== primaryIdentifier.toLowerCase()) {
            const byName = await getUsersByEmailOrName(username);
            if (byName.length) {
                candidates = byName;
            }
        }
        if (!candidates.length) {
            return res.status(404).json({ error: 'Benutzerkonto nicht gefunden.' });
        }
        const inputHash = passHash || password;
        const hashMatches = (u) => Boolean(
            (u.passHash && u.passHash === inputHash) ||
            (u.passHash && password && u.passHash === password)
        );
        let user = null;
        if (candidates.length === 1) {
            user = candidates[0];
            if (!hashMatches(user)) {
                return res.status(401).json({ error: 'Ungültiges Passwort.' });
            }
        } else {
            const matching = candidates.filter(hashMatches);
            if (matching.length === 0) {
                return res.status(401).json({ error: 'Ungültiges Passwort.' });
            }
            if (matching.length > 1) {
                return res.status(409).json({
                    error: 'Mehrere Konten mit diesem Benutzernamen gefunden. Bitte mit E-Mail-Adresse einloggen.'
                });
            }
            user = matching[0];
        }
        const cleanEmail = String(user.email).trim().toLowerCase();

        if (user.banned && !isMasterEmail(cleanEmail)) {
            return res.status(403).json({
                error: 'Dieses Konto ist gesperrt.' + (user.banReason ? ' Grund: ' + user.banReason : ''),
                banned: true,
                banReason: user.banReason || '',
                canAppeal: true,
                email: cleanEmail,
                name: user.name || ''
            });
        }

        const loginIp = getClientIp(req);
        if (loginIp && !isMasterEmail(cleanEmail)) {
            const ipBanLogin = await isIpBanned(loginIp);
            if (ipBanLogin) {
                return res.status(403).json({
                    error: 'Anmeldung von diesem Gerät/Netzwerk ist gesperrt.' + (ipBanLogin.reason ? ' Grund: ' + ipBanLogin.reason : ''),
                    banned: true,
                    banReason: ipBanLogin.reason || ''
                });
            }
        }
        if (loginIp) {
            try { await updateUserLastIp(cleanEmail, loginIp); } catch (_) {}
        }

        // Neue Accounts müssen E-Mail bestätigen (ohne SMTP automatisch freischalten)
        const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
        if (!user.emailVerified && !isMasterEmail(cleanEmail)) {
            if (!smtpConfigured) {
                await markEmailVerified(cleanEmail);
                user.emailVerified = true;
            } else {
                return res.status(403).json({
                    error: 'E-Mail noch nicht bestätigt. Bitte den Code aus deiner E-Mail eingeben.',
                    needsVerification: true,
                    email: cleanEmail,
                    user: { name: user.name || '' }
                });
            }
        }

        // Master-Account Absicherung
        if (isMasterEmail(cleanEmail) && user.role !== 'master') {
            await updateUserRole(cleanEmail, 'master');
            user.role = 'master';
        }

        // Online-Status und lastActive sofort aktualisieren (gespeicherten Presence-Status beibehalten)
        const loginStatus = normalizePresenceStatus(user.presenceStatus);
        const loginOnline = loginStatus !== 'offline';
        await setOnlineStatus(cleanEmail, loginOnline, '', loginStatus);
        user.isOnline = loginOnline;
        user.presenceStatus = loginStatus;
        user.lastActive = new Date().toISOString();
        io.emit('social:presence', {
            email: cleanEmail,
            isOnline: loginOnline,
            presenceStatus: loginStatus
        });

        res.json({ success: true, user: stripSensitiveUserFields(user) });
    } catch (err) {
        console.error('Login-Fehler:', err);
        res.status(500).json({ error: 'Interner Serverfehler beim Login.' });
    }
});

app.post('/api/auth/change-password', async (req, res) => {
    try {
        const { email, currentPasswordHash, newPasswordHash } = req.body || {};
        const cleanEmail = String(email || '').trim().toLowerCase();
        const currHash = String(currentPasswordHash || '').trim();
        const nextHash = String(newPasswordHash || '').trim();

        if (!cleanEmail || !currHash || !nextHash) {
            return res.status(400).json({ error: 'Bitte E-Mail sowie aktuelles und neues Passwort angeben.' });
        }
        if (!/^[a-f0-9]{64}$/i.test(nextHash)) {
            return res.status(400).json({ error: 'Ungültiges Passwort-Format.' });
        }

        const user = await getUserByEmail(cleanEmail);
        if (!user) {
            return res.status(404).json({ error: 'Benutzerkonto nicht gefunden.' });
        }

        if (!user.passHash || user.passHash !== currHash) {
            return res.status(401).json({ error: 'Das aktuelle Passwort ist falsch.' });
        }

        if (nextHash === user.passHash) {
            return res.status(400).json({ error: 'Das neue Passwort darf nicht dem aktuellen Passwort entsprechen.' });
        }

        await updateUserPassword(cleanEmail, nextHash);
        res.json({ success: true });
    } catch (err) {
        console.error('Passwort-Änderungs-Fehler:', err);
        res.status(500).json({ error: 'Interner Serverfehler beim Ändern des Passworts.' });
    }
});

// Rate-Limiting für Passwort-Reset (In-Memory)
const resetRateByEmail = new Map(); // email -> lastRequestMs
const resetRateByIp = new Map();    // ip -> [timestampsMs]

function sha256Hex(value) {
    return crypto.createHash('sha256').update(String(value || '')).digest('hex');
}

function timingSafeHexEqual(a, b) {
    const s1 = String(a || '').trim().toLowerCase();
    const s2 = String(b || '').trim().toLowerCase();
    if (!s1 || s1.length !== s2.length) return false;
    try {
        return crypto.timingSafeEqual(Buffer.from(s1, 'utf8'), Buffer.from(s2, 'utf8'));
    } catch (_) {
        return false;
    }
}

app.post('/api/auth/forgot-password', async (req, res) => {
    try {
        const { email, lang } = req.body || {};
        const cleanEmail = String(email || '').trim().toLowerCase();
        if (!isValidEmailFormat(cleanEmail)) {
            return res.status(400).json({ error: 'Bitte eine gültige E-Mail-Adresse eingeben.' });
        }

        const now = Date.now();
        const lastForEmail = resetRateByEmail.get(cleanEmail) || 0;
        if (now - lastForEmail < 60 * 1000) {
            return res.status(429).json({ error: 'Bitte warte kurz (60 Sekunden), bevor du einen neuen Code anforderst.' });
        }

        const clientIp = getClientIp(req) || 'unknown';
        const ipHistory = (resetRateByIp.get(clientIp) || []).filter(ts => now - ts < 15 * 60 * 1000);
        if (ipHistory.length >= 5) {
            resetRateByIp.set(clientIp, ipHistory);
            return res.status(429).json({ error: 'Zu viele Anfragen. Bitte versuche es in einigen Minuten erneut.' });
        }
        resetRateByEmail.set(cleanEmail, now);
        ipHistory.push(now);
        resetRateByIp.set(clientIp, ipHistory);

        const user = await getUserByEmail(cleanEmail);
        if (!user) {
            // Anti-Enumeration: gleiche positive Antwort auch bei unbekannter E-Mail
            return res.json({ success: true });
        }

        if (user.banned && !isMasterEmail(cleanEmail)) {
            return res.status(403).json({
                error: 'Dieses Konto ist gesperrt.' + (user.banReason ? ' Grund: ' + user.banReason : '')
            });
        }

        const code = String(crypto.randomInt(100000, 1000000));
        const codeHash = sha256Hex(code);
        const expiresIso = new Date(now + 15 * 60 * 1000).toISOString();

        await setPasswordResetCode(cleanEmail, codeHash, expiresIso);

        const mailResult = await sendPasswordResetEmail(cleanEmail, code, lang);
        if (!mailResult || !mailResult.sent) {
            await clearPasswordResetCode(cleanEmail).catch(() => {});
            return res.status(503).json({
                error: 'Zurücksetzungs-E-Mail konnte momentan nicht gesendet werden. Bitte später erneut versuchen.'
            });
        }

        res.json({ success: true });
    } catch (err) {
        console.error('Forgot-Password-Fehler:', err);
        res.status(500).json({ error: 'Interner Serverfehler beim Passwort-Reset.' });
    }
});

app.post('/api/auth/reset-password', async (req, res) => {
    try {
        const { email, code, newPasswordHash } = req.body || {};
        const cleanEmail = String(email || '').trim().toLowerCase();
        const cleanCode = String(code || '').trim();
        const nextHash = String(newPasswordHash || '').trim();

        if (!isValidEmailFormat(cleanEmail) || !/^\d{6}$/.test(cleanCode)) {
            return res.status(400).json({ error: 'Bitte gültige E-Mail-Adresse und 6-stelligen Code angeben.' });
        }
        if (!/^[a-f0-9]{64}$/i.test(nextHash)) {
            return res.status(400).json({ error: 'Ungültiges Passwort-Format.' });
        }

        const user = await getUserByEmail(cleanEmail);
        if (!user || !user.resetCode) {
            return res.status(400).json({ error: 'Ungültiger oder abgelaufener Code.' });
        }

        if (user.banned && !isMasterEmail(cleanEmail)) {
            return res.status(403).json({ error: 'Dieses Konto ist gesperrt.' });
        }

        const expiresMs = user.resetExpires ? new Date(user.resetExpires).getTime() : 0;
        if (!expiresMs || Date.now() > expiresMs) {
            await clearPasswordResetCode(cleanEmail);
            return res.status(400).json({ error: 'Der Code ist abgelaufen. Bitte fordere einen neuen Code an.' });
        }

        if ((Number(user.resetAttempts) || 0) >= 5) {
            await clearPasswordResetCode(cleanEmail);
            return res.status(429).json({ error: 'Zu viele Fehlversuche. Bitte fordere einen neuen Code an.' });
        }

        const inputCodeHash = sha256Hex(cleanCode);
        if (!timingSafeHexEqual(inputCodeHash, user.resetCode)) {
            const attempts = await incrementPasswordResetAttempts(cleanEmail);
            if (attempts >= 5) {
                return res.status(429).json({ error: 'Zu viele Fehlversuche. Bitte fordere einen neuen Code an.' });
            }
            return res.status(400).json({ error: 'Ungültiger oder abgelaufener Code.' });
        }

        if (user.passHash && nextHash === user.passHash) {
            return res.status(400).json({ error: 'Das neue Passwort darf nicht dem aktuellen Passwort entsprechen.' });
        }

        await completePasswordReset(cleanEmail, nextHash);
        res.json({ success: true });
    } catch (err) {
        console.error('Reset-Password-Fehler:', err);
        res.status(500).json({ error: 'Interner Serverfehler beim Zurücksetzen des Passworts.' });
    }
});



// --- Adventssonntage: einmal pro Adventssonntag +20 XP ---
function getAdventDayKey(d = new Date()) {
    // Europe/Berlin Kalenderdatum YYYY-MM-DD
    try {
        return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    } catch (_) {
        const x = new Date(d.getTime() + 60 * 60 * 1000);
        return x.toISOString().slice(0, 10);
    }
}

/** Adventssonntage 2026 (1.–4. Advent) – Europe/Berlin */
const ADVENT_SUNDAYS_2026 = ['2026-11-29', '2026-12-06', '2026-12-13', '2026-12-20'];

function isAdventSunday(dayKey) {
    if (!dayKey || dayKey.length < 10) return false;
    if (ADVENT_SUNDAYS_2026.includes(dayKey)) return true;
    // Fallback: Sonntag im Adventsfenster (29.11.–20.12.2026)
    if (dayKey < '2026-11-29' || dayKey > '2026-12-20') return false;
    try {
        const [y, m, d] = dayKey.split('-').map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
        // Wochentag in Berlin: Sonntag = 0
        const wd = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Berlin', weekday: 'short' }).format(dt);
        return wd === 'Sun';
    } catch (_) {
        return false;
    }
}

function getAdventSundayIndex(dayKey) {
    const i = ADVENT_SUNDAYS_2026.indexOf(dayKey);
    return i >= 0 ? i + 1 : 0;
}

function isAdventSeason(dayKey) {
    // Nur an Adventssonntagen aktiv (nicht an Werktagen)
    return isAdventSunday(dayKey);
}

app.get('/api/user/advent-status', async (req, res) => {
    try {
        const email = String(req.query.email || '').trim().toLowerCase();
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const user = await getUserByEmail(email);
        if (!user) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        const dayKey = getAdventDayKey();
        const active = isAdventSeason(dayKey);
        const claimed = String(user.adventClaimDate || '').trim() === dayKey;
        res.json({
            active,
            dayKey,
            claimed,
            xpReward: 20,
            sundayIndex: getAdventSundayIndex(dayKey),
            adventClaimDate: user.adventClaimDate || ''
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/user/advent-claim', async (req, res) => {
    try {
        const email = String((req.body && req.body.email) || '').trim().toLowerCase();
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const dayKey = getAdventDayKey();
        if (!isAdventSeason(dayKey)) {
            return res.status(400).json({ error: 'Außerhalb der Adventszeit.', active: false });
        }
        const result = await claimAdventReward(email, dayKey);
        if (!result.ok) {
            if (result.error === 'already_claimed') {
                return res.json({ success: false, alreadyClaimed: true, xp: result.xp, dayKey });
            }
            return res.status(400).json({ error: result.error || 'Claim fehlgeschlagen.' });
        }
        res.json({ success: true, xpGain: result.xpGain, xp: result.xp, dayKey, sundayIndex: getAdventSundayIndex(dayKey) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Heiligabend Special (strikt nur am 24.12.2026 Europe/Berlin) ---
function isHeiligabendSpecial(dayKey) {
    return String(dayKey || '').trim() === '2026-12-24';
}

app.get('/api/user/heiligabend-status', async (req, res) => {
    try {
        const email = String(req.query.email || '').trim().toLowerCase();
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const user = await getUserByEmail(email);
        if (!user) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        const dayKey = getAdventDayKey();
        const active = isHeiligabendSpecial(dayKey);
        const claimed = String(user.heiligabendClaimDate || '').trim() === '2026-12-24';
        res.json({
            active,
            dayKey,
            claimed,
            xpReward: 150,
            coinReward: 100,
            jokerSkipReward: 1,
            jokerForceReward: 1,
            badge: '🎄 Heiligabend 2026',
            heiligabendClaimDate: user.heiligabendClaimDate || ''
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/user/heiligabend-claim', async (req, res) => {
    try {
        const email = String((req.body && req.body.email) || '').trim().toLowerCase();
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const dayKey = getAdventDayKey();
        if (!isHeiligabendSpecial(dayKey)) {
            return res.status(400).json({ error: 'Nur am 24.12.2026 verfügbar.', active: false });
        }
        const result = await claimHeiligabendReward(email, dayKey);
        if (!result.ok) {
            if (result.error === 'already_claimed') {
                return res.json({
                    success: false,
                    alreadyClaimed: true,
                    xp: result.xp,
                    coins: result.coins,
                    jokerSkip: result.jokerSkip,
                    jokerForce: result.jokerForce,
                    dayKey
                });
            }
            return res.status(400).json({ error: result.error || 'Claim fehlgeschlagen.' });
        }
        res.json({
            success: true,
            xpGain: result.xpGain,
            coinGain: result.coinGain,
            jokerSkipGain: result.jokerSkipGain,
            jokerForceGain: result.jokerForceGain,
            badge: result.badge,
            xp: result.xp,
            coins: result.coins,
            monthlyCoins: result.monthlyCoins,
            monthlyCoinsMonth: result.monthlyCoinsMonth,
            jokerSkip: result.jokerSkip,
            jokerForce: result.jokerForce,
            badges: result.badges,
            dayKey
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Monats- & Jahresrückblick (Ende des Monats / ab 1.1. für letztes Jahr) ---
app.get('/api/user/recap-status', async (req, res) => {
    try {
        const email = String(req.query.email || '').trim().toLowerCase();
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const user = await getUserByEmail(email);
        if (!user) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });

        const parts = getBerlinDateParts();
        const isYearEnd = parts.month === 12 && parts.day >= 29;
        const isNewYear = parts.month === 1 && parts.day <= 7;
        const isMonthEnd = parts.day >= (parts.daysInMonth - 2);
        const isMonthStart = parts.day <= 3;

        let targetYearKey = '';
        let shouldShowYearly = false;
        if (isNewYear) {
            targetYearKey = parts.prevYearKey;
            shouldShowYearly = String(user.lastYearlyRecapSeen || '').trim() !== targetYearKey;
        } else if (isYearEnd) {
            targetYearKey = parts.yearKey;
            shouldShowYearly = String(user.lastYearlyRecapSeen || '').trim() !== targetYearKey;
        }

        let targetMonthKey = '';
        let shouldShowMonthly = false;
        if (isMonthStart) {
            targetMonthKey = parts.prevMonthKey;
            shouldShowMonthly = !shouldShowYearly && String(user.lastMonthlyRecapSeen || '').trim() !== targetMonthKey;
        } else if (isMonthEnd) {
            targetMonthKey = parts.monthKey;
            shouldShowMonthly = !shouldShowYearly && String(user.lastMonthlyRecapSeen || '').trim() !== targetMonthKey;
        }

        res.json({
            todayDayKey: parts.dayKey,
            currentMonthKey: parts.monthKey,
            currentYearKey: parts.yearKey,
            prevMonthKey: parts.prevMonthKey,
            prevYearKey: parts.prevYearKey,
            isMonthEndWindow: isMonthEnd || isMonthStart,
            isYearEndWindow: isYearEnd || isNewYear,
            targetMonthKey: targetMonthKey || parts.monthKey,
            targetYearKey: targetYearKey || (isNewYear ? parts.prevYearKey : parts.yearKey),
            shouldShowMonthly,
            shouldShowYearly,
            lastMonthlyRecapSeen: user.lastMonthlyRecapSeen || '',
            lastYearlyRecapSeen: user.lastYearlyRecapSeen || ''
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/user/recap', async (req, res) => {
    try {
        const email = String(req.query.email || '').trim().toLowerCase();
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const type = req.query.type === 'year' ? 'year' : 'month';
        const period = String(req.query.period || '').trim();
        if (period && type === 'month' && !/^\d{4}-\d{2}$/.test(period)) {
            return res.status(400).json({ error: 'Ungültiges Monatsformat.' });
        }
        if (period && type === 'year' && !/^\d{4}$/.test(period)) {
            return res.status(400).json({ error: 'Ungültiges Jahresformat.' });
        }
        const recap = await getUserPeriodRecap(email, type, period);
        if (!recap) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        res.json(recap);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/user/recap/seen', async (req, res) => {
    try {
        const email = String((req.body && req.body.email) || '').trim().toLowerCase();
        const type = (req.body && req.body.type) === 'year' ? 'year' : 'month';
        const periodKey = String((req.body && req.body.periodKey) || '').trim();
        if (!email || !periodKey) return res.status(400).json({ error: 'E-Mail und Zeitraum erforderlich.' });
        await markRecapSeen(email, type, periodKey);
        res.json({ success: true, type, periodKey });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/user/track-ip', async (req, res) => {
    try {
        const email = String((req.body && req.body.email) || '').trim().toLowerCase();
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const user = await getUserByEmail(email);
        if (!user) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        const ip = getClientIp(req);
        if (ip) {
            await updateUserLastIp(email, ip);
        }
        // IP-Ban prüfen (nicht für Master)
        if (ip && !isMasterEmail(email)) {
            const ban = await isIpBanned(ip);
            if (ban || user.banned) {
                return res.status(403).json({
                    error: 'Dieses Konto oder Netzwerk ist gesperrt.',
                    banned: true,
                    banReason: (user.banReason || (ban && ban.reason) || '')
                });
            }
        }
        res.json({ success: true, tracked: !!ip });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/user/profile', async (req, res) => {
    try {
        const email = req.query.email;
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const user = await getUserByEmail(email);
        if (!user) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        const clean = String(user.email || '').trim().toLowerCase();
        const liveOnline = userSockets.has(clean);
        const storedStatus = normalizePresenceStatus(user.presenceStatus);
        const effectiveStatus = !liveOnline ? 'offline' : storedStatus;
        user.isOnline = liveOnline && effectiveStatus !== 'offline';
        user.presenceStatus = effectiveStatus;
        res.json(stripSensitiveUserFields(user));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Atomares Tracking der Runden-/Lobby-Spielzeit (inkl. sendBeacon/keepalive)
app.post('/api/user/record-playtime', async (req, res) => {
    try {
        let body = req.body;
        if (typeof body === 'string') {
            try { body = JSON.parse(body); } catch (_) { body = {}; }
        }
        const email = String((body && body.email) || '').trim().toLowerCase();
        const elapsedSeconds = Number(body && body.elapsedSeconds);
        if (!email || !Number.isFinite(elapsedSeconds) || elapsedSeconds < 1) {
            return res.status(400).json({ error: 'Ungültige Spielzeitdaten.' });
        }
        const result = await recordUserPlayTime(email, elapsedSeconds);
        if (!result.ok) {
            const status = result.error === 'not_found' ? 404 : 400;
            return res.status(status).json({ error: result.error || 'Speichern fehlgeschlagen.' });
        }
        res.json({
            success: true,
            addedSeconds: result.addedSeconds,
            totalPlaySeconds: result.totalPlaySeconds,
            playSessionCount: result.playSessionCount
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Beacon / Unload Offline-Endpoint
app.post('/api/user/offline', async (req, res) => {
    try {
        let email = '';
        let socketId = '';
        if (typeof req.body === 'string') {
            try {
                const parsed = JSON.parse(req.body);
                email = parsed.email || '';
                socketId = parsed.socketId || '';
            } catch (_) {}
        } else if (req.body && typeof req.body === 'object') {
            email = req.body.email || '';
            socketId = req.body.socketId || '';
        }
        if (email) {
            const clean = String(email).trim().toLowerCase();
            const cleanSocketId = String(socketId || '').trim();
            const sockets = userSockets.get(clean);

            // Nur den explizit meldenden Socket (beim Schließen/Unload) entfernen, NIEMALS aktive Sockets anderer/neuer Tabs killen!
            if (sockets) {
                if (cleanSocketId && sockets.has(cleanSocketId)) {
                    sockets.delete(cleanSocketId);
                    socketUsers.delete(cleanSocketId);
                    const closingSocket = io.sockets.sockets.get(cleanSocketId);
                    if (closingSocket && closingSocket.connected) {
                        closingSocket.disconnect(false);
                    }
                }
                for (const sId of Array.from(sockets)) {
                    const s = io.sockets.sockets.get(sId);
                    if (!s || !s.connected) {
                        sockets.delete(sId);
                        socketUsers.delete(sId);
                    }
                }
                if (sockets.size === 0) {
                    userSockets.delete(clean);
                }
            }

            // Wenn noch mindestens ein aktiver Socket existiert (z. B. Reload oder zweiter Tab), bleibt der User online!
            if (userSockets.has(clean) && userSockets.get(clean).size > 0) {
                return res.json({ success: true, stillOnline: true });
            }

            // Prüfen, ob der Nutzer Mitglied einer aktiven Spielrunde/Lobby ist
            let inActiveLobby = false;
            let currentLobbyCode = '';
            for (const [code, l] of activeLobbies.entries()) {
                if (
                    (l.hostEmail && l.hostEmail.toLowerCase() === clean) ||
                    (l.players && l.players.some(p => p.email && p.email.toLowerCase() === clean)) ||
                    (l.spectators && l.spectators.some(s => s.email && s.email.toLowerCase() === clean))
                ) {
                    inActiveLobby = true;
                    currentLobbyCode = code;
                    break;
                }
            }

            if (!inActiveLobby) {
                const userRow = await dbGet('SELECT currentLobby FROM users WHERE email = ?', [clean]).catch(() => null);
                if (userRow && userRow.currentLobby) {
                    inActiveLobby = true;
                    currentLobbyCode = userRow.currentLobby;
                }
            }

            if (inActiveLobby) {
                await setOnlineStatus(clean, false, currentLobbyCode);
                io.emit('social:presence', {
                    email: clean,
                    isOnline: false,
                    presenceStatus: 'offline',
                    currentLobby: currentLobbyCode
                });
            } else {
                await setOnlineStatus(clean, false, '');
                io.emit('social:presence', {
                    email: clean,
                    isOnline: false,
                    presenceStatus: 'offline',
                    currentLobby: ''
                });
            }
        }
        res.json({ success: true });
    } catch (_) {
        res.status(200).json({ success: false });
    }
});

app.put('/api/user/profile', async (req, res) => {
    try {
        const { email, ...data } = req.body;
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const cleanEmail = String(email).trim().toLowerCase();
        const user = await getUserByEmail(cleanEmail);
        if (!user) {
            return res.status(404).json({ error: 'Benutzerkonto nicht gefunden.' });
        }
        const updated = await updateUserProfile(cleanEmail, data);
        res.json({ success: true, user: stripSensitiveUserFields(updated), needsVerification: updated && !updated.emailVerified });
    } catch (err) {
        console.error('Update-Fehler:', err);
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/users/online', async (req, res) => {
    try {
        const onlineEmails = Array.from(userSockets.keys());
        const users = [];
        for (const email of onlineEmails) {
            const u = await getUserByEmail(email);
            if (u) {
                const status = normalizePresenceStatus(u.presenceStatus);
                // Manuell offline: nicht in der Online-Liste
                if (status === 'offline') continue;
                users.push({
                    ...stripSensitiveUserFields(u),
                    isOnline: true,
                    presenceStatus: status
                });
            }
        }
        res.json({ online: users.map(u => u.email), users });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/users/search', async (req, res) => {
    try {
        const q = req.query.q || '';
        const users = await searchUsers(q);
        // Live Online-Status + Presence verknüpfen
        const enriched = users.map(u => {
            const live = userSockets.has(u.email);
            const stored = normalizePresenceStatus(u.presenceStatus);
            const effective = !live ? 'offline' : stored;
            return {
                ...u,
                isOnline: effective !== 'offline',
                presenceStatus: effective
            };
        });
        res.json(enriched);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Öffentliche Rangliste (Coins / Monats-Coins / XP) – für alle eingeloggten Nutzer
app.get('/api/leaderboard', async (req, res) => {
    try {
        const users = await getLeaderboardUsers();
        res.json(users);
    } catch (err) {
        console.error('Leaderboard-Fehler:', err);
        res.status(500).json({ error: err.message });
    }
});

// 2. Freunde & Social
app.get('/api/social/friends', async (req, res) => {
    try {
        const email = req.query.email;
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const friends = await getFriends(email);
        const enriched = friends.map(f => {
            const live = userSockets.has(f.email);
            const stored = normalizePresenceStatus(f.presenceStatus);
            const effective = !live ? 'offline' : stored;
            return {
                ...f,
                isOnline: effective !== 'offline',
                presenceStatus: effective
            };
        });
        res.json(enriched);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/social/requests', async (req, res) => {
    try {
        const email = req.query.email;
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const requests = await getFriendRequests(email);
        res.json(requests);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/social/friend-request', async (req, res) => {
    try {
        const { fromEmail, fromName, toEmail } = req.body;
        if (!fromEmail || !toEmail) return res.status(400).json({ error: 'Parameter unvollständig.' });
        const result = await createFriendRequest(fromEmail, fromName, toEmail);
        if (!result) return res.status(400).json({ error: 'Anfrage nicht möglich.' });
        if (result.alreadyFriends) return res.json({ alreadyFriends: true });

        // Sofortige Socket-Benachrichtigung an den Empfänger
        emitToUser(toEmail, 'social:friend_request_received', result);

        // Web Push an Empfänger senden, falls nicht aktiv im Vordergrund der App
        if (!isUserActiveInApp(toEmail)) {
            sendWebPushNotification(toEmail, {
                title: '👥 Neue Freundschaftsanfrage',
                body: `${fromName || 'Ein Spieler'} möchte dich als Freund hinzufügen.`,
                icon: './icon-192.png',
                badge: './favicon-48.png',
                tag: `friend-req-${result.id || String(fromEmail).trim().toLowerCase()}`,
                data: {
                    url: './',
                    type: 'friend_request',
                    fromEmail: String(fromEmail).trim().toLowerCase(),
                    fromName: fromName || ''
                }
            }).catch(() => {});
        }

        res.json({ success: true, request: result });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/social/accept-request', async (req, res) => {
    try {
        const { reqId, userEmail, friendEmail } = req.body;
        await addFriendPair(userEmail, friendEmail);
        if (reqId) await deleteFriendRequest(reqId);

        // Echtzeit-Update an beide Freunde
        emitToUser(userEmail, 'social:friends_updated');
        emitToUser(friendEmail, 'social:friends_updated');

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/social/decline-request', async (req, res) => {
    try {
        const { reqId } = req.body;
        if (reqId) await deleteFriendRequest(reqId);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/social/remove-friend', async (req, res) => {
    try {
        const { userEmail, friendEmail } = req.body;
        await removeFriendPair(userEmail, friendEmail);
        emitToUser(userEmail, 'social:friends_updated');
        emitToUser(friendEmail, 'social:friends_updated');
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Game Invites
app.get('/api/social/invites', async (req, res) => {
    try {
        const email = req.query.email;
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const invites = await getInvites(email);
        res.json(invites);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/social/invite', async (req, res) => {
    try {
        const { fromEmail, fromName, toEmail, lobbyCode } = req.body;
        if (!fromEmail || !toEmail || !lobbyCode) return res.status(400).json({ error: 'Parameter unvollständig.' });

        const cleanFrom = String(fromEmail).trim().toLowerCase();
        const cleanTo = String(toEmail).trim().toLowerCase();
        const target = await getUserByEmail(cleanTo);
        if (!target) return res.status(404).json({ error: 'Zielbenutzer nicht gefunden.' });

        const status = normalizePresenceStatus(target.presenceStatus);
        if (status === 'dnd') {
            return res.status(403).json({
                error: 'Dieser Spieler möchte nicht gestört werden (Bitte nicht stören).'
            });
        }

        const inv = await createInvite(cleanFrom, fromName, cleanTo, lobbyCode);

        // 1. Push via WebSocket (Echtzeit-Zustellung falls online)
        emitToUser(cleanTo, 'social:invite_received', inv);

        // 2. Web Push an Empfänger, falls nicht aktiv im Vordergrund der App
        if (!isUserActiveInApp(cleanTo)) {
            sendWebPushNotification(cleanTo, {
                title: 'Lobby-Einladung 🎮',
                body: `${fromName || 'Ein Spieler'} hat dich in die Lobby ${String(lobbyCode).toUpperCase()} eingeladen!`,
                icon: './icon-192.png',
                badge: './favicon-48.png',
                tag: `invite-${inv.id}`,
                data: {
                    url: './',
                    type: 'lobby_invite',
                    lobbyCode: String(lobbyCode).toUpperCase()
                }
            }).catch(() => {});
        }

        res.json({ success: true, invite: inv });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Presence-Status manuell setzen (Profil)
app.put('/api/user/presence', async (req, res) => {
    try {
        const { email, presenceStatus } = req.body || {};
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const status = normalizePresenceStatus(presenceStatus);
        const user = await setPresenceStatus(email, status);
        if (!user) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        const clean = String(email).trim().toLowerCase();
        const liveOnline = userSockets.has(clean);
        // Effektiver Status: ohne Socket immer offline; mit Socket der gewählte Status
        const effective = !liveOnline && status !== 'offline' ? 'offline' : status;
        const isOnline = effective !== 'offline';
        io.emit('social:presence', {
            email: clean,
            isOnline,
            presenceStatus: effective,
            currentLobby: user.currentLobby || ''
        });
        res.json({ success: true, presenceStatus: status, effectiveStatus: effective, isOnline, user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/social/invite/:id', async (req, res) => {
    try {
        await deleteInvite(req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. Direktnachrichten (1-on-1 Chat)
app.get('/api/dm/history', async (req, res) => {
    try {
        const { me, other, limit } = req.query;
        if (!me || !other) return res.status(400).json({ error: 'me und other erforderlich.' });
        const messages = await getDirectMessages(me, other, parseInt(limit, 10) || 50);
        res.json(messages);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/dm/send', async (req, res) => {
    try {
        const { fromEmail, fromName, toEmail, text } = req.body;
        if (!fromEmail || !toEmail || !text) return res.status(400).json({ error: 'Parameter unvollständig.' });
        const msg = await saveDirectMessage(fromEmail, fromName, toEmail, text);

        // 1. Sofortige Echtzeit-Auslieferung via WebSocket
        emitToUser(toEmail, 'dm:incoming', msg);
        emitToUser(fromEmail, 'dm:incoming', msg);

        // 2. Web Push an Empfänger senden (weckt Smartphone im Standby/Hintergrund auf)
        // WICHTIG: Wenn der Empfänger aktuell mit sichtbarer App im Vordergrund aktiv ist, KEIN System-Web-Push!
        // Verhindert auf iOS und Android doppelte Benachrichtigungen (OS-Banner über App-Ansicht).
        const recipientIsActive = isUserActiveInApp(toEmail);
        if (!recipientIsActive) {
            sendWebPushNotification(toEmail, {
                title: `💬 ${fromName || 'Neue Nachricht'}`,
                body: String(text).slice(0, 100),
                icon: './icon-192.png',
                badge: './favicon-48.png',
                tag: `dm-${String(fromEmail).toLowerCase()}`,
                data: {
                    url: './',
                    fromEmail: String(fromEmail).toLowerCase(),
                    fromName: fromName || 'Spieler'
                }
            }).catch(e => console.warn('Push-Benachrichtigung fehlgeschlagen:', e.message));
        }

        res.json({ success: true, message: msg });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/dm/mark-read', async (req, res) => {
    try {
        const { me, other } = req.body;
        if (me && other) await markDirectMessagesRead(me, other);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/dm/conversations', async (req, res) => {
    try {
        const email = req.query.email;
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const list = await getDmConversations(email);
        const enriched = list.map(c => ({
            ...c,
            partnerOnline: userSockets.has(c.otherEmail) || Boolean(c.partnerOnline)
        }));
        res.json(enriched);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/dm/unread-count', async (req, res) => {
    try {
        const email = req.query.email;
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const count = await getUnreadDmCount(email);
        res.json({ unread: count });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. Web Push Notifications
app.get('/api/push/public-key', async (req, res) => {
    try {
        const keys = await getOrInitVapidKeys();
        res.json({ publicKey: keys.publicKey });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/push/subscribe', async (req, res) => {
    try {
        const { email, subscription } = req.body;
        if (!email || !subscription || !subscription.endpoint) {
            return res.status(400).json({ error: 'Ungültige Subscription-Daten.' });
        }
        await savePushSubscription(email, subscription);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/push/unsubscribe', async (req, res) => {
    try {
        const { endpoint } = req.body;
        if (endpoint) await deletePushSubscription(endpoint);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. Feedback
app.post('/api/feedback', async (req, res) => {
    try {
        const { email, name, type, text, errorCode, analysis, meta, author } = req.body;
        if (!email || !text) return res.status(400).json({ error: 'E-Mail und Text erforderlich.' });

        let metaObj = {};
        if (typeof meta === 'string') {
            try { metaObj = JSON.parse(meta); } catch (_) {}
        } else if (meta && typeof meta === 'object') {
            metaObj = { ...meta };
        }

        // Kürzliche Serverfehler (letzte 15 Min bzw. passend zur E-Mail) korrelieren und anhängen
        const userClean = String(email).trim().toLowerCase();
        const now = Date.now();
        const correlatedServerErrors = recentServerErrors.filter(e => {
            const isRecent = (now - e.at) < 15 * 60 * 1000;
            const matchesUser = e.email && e.email === userClean;
            return isRecent && (matchesUser || !e.email || (now - e.at) < 3 * 60 * 1000);
        }).slice(0, 10);

        if (correlatedServerErrors.length > 0) {
            const existing = Array.isArray(metaObj.serverErrors) ? metaObj.serverErrors : [];
            const seen = new Set(existing.map(s => `${s.status}_${s.url || s.path}_${s.error}`));
            correlatedServerErrors.forEach(ce => {
                const key = `${ce.status}_${ce.path}_${ce.error}`;
                if (!seen.has(key)) {
                    seen.add(key);
                    existing.push({
                        url: ce.path,
                        method: ce.method,
                        status: ce.status,
                        error: ce.error,
                        stack: ce.stack || "",
                        at: ce.timestamp,
                        origin: "server"
                    });
                }
            });
            metaObj.serverErrors = existing;
        }

        const result = await saveFeedback(
            email,
            name || author || '',
            type,
            text,
            { errorCode, analysis, meta: metaObj }
        );
        res.json(result);
    } catch (err) {
        if (err && (err.code === 'ALREADY_RATED' || err.message === 'ALREADY_RATED')) {
            return res.status(409).json({ error: 'ALREADY_RATED', message: 'Pro Account ist nur eine Bewertung erlaubt.' });
        }
        recordServerError({
            path: '/api/feedback',
            method: 'POST',
            status: 500,
            error: err.message,
            stack: err.stack,
            email: req.body?.email
        });
        res.status(500).json({ error: err.message });
    }
});

// 6. Admin Panel
app.get('/api/admin/status', async (req, res) => {
    try {
        const requester = req.query.requester;
        const u = await getUserByEmail(requester);
        if (!u || !isAdminOrMaster(u.role, requester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        try { await purgeOldIpHistory(14); } catch (_) {}
        const started = typeof SERVER_STARTED_AT !== 'undefined' ? SERVER_STARTED_AT : new Date(Date.now() - process.uptime() * 1000);
        res.json({
            serverStartedAt: started.toISOString(),
            serverStartedAtBerlin: new Intl.DateTimeFormat('de-DE', {
                timeZone: 'Europe/Berlin',
                dateStyle: 'medium',
                timeStyle: 'medium'
            }).format(started),
            uptimeSeconds: Math.floor(process.uptime()),
            uptimeHuman: formatUptime(process.uptime()),
            activeConnections: typeof socketUsers !== 'undefined' ? socketUsers.size : 0,
            activeLobbies: typeof activeLobbies !== 'undefined' ? activeLobbies.size : 0
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

function formatUptime(sec) {
    sec = Math.floor(Number(sec) || 0);
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (d > 0) return d + 'd ' + h + 'h ' + m + 'm';
    if (h > 0) return h + 'h ' + m + 'm ' + s + 's';
    return m + 'm ' + s + 's';
}

app.get('/api/admin/global-averages', async (req, res) => {
    try {
        const requester = req.query.requester;
        const u = await getUserByEmail(requester);
        if (!u || !isAdminOrMaster(u.role, requester)) {
            return res.status(403).json({ error: 'Zugriff verweigert. Nur für Admins & Master.' });
        }
        const snapshot = await getOrComputeDailyGlobalAverages(false);
        res.json(snapshot);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/users', async (req, res) => {
    try {
        const requester = req.query.requester;
        const u = await getUserByEmail(requester);
        if (!u || !isAdminOrMaster(u.role, requester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        const users = await getAllUsers();
        const enriched = users.map(user => {
            const email = String(user.email || '').trim().toLowerCase();
            const liveOnline = userSockets.has(email);
            const stored = normalizePresenceStatus(user.presenceStatus);
            const effective = !liveOnline ? 'offline' : stored;
            const liveLobby = liveOnline ? findLiveLobbyForUser(email) : '';
            const rawIp = user.lastIp || '';
            return {
                ...user,
                email,
                emailVerified: Boolean(user.emailVerified),
                isOnline: effective !== 'offline',
                presenceStatus: effective,
                currentLobby: liveLobby || (liveOnline ? (user.currentLobby || '') : ''),
                lastActive: user.lastActive
                    ? (typeof user.lastActive === 'string'
                        ? user.lastActive
                        : new Date(user.lastActive).toISOString())
                    : null,
                _rawIp: rawIp,
                hasIp: !!rawIp,
                banned: Boolean(user.banned),
                banReason: user.banReason || '',
                bannedAt: user.bannedAt || '',
                bannedBy: user.bannedBy || '',
                warnCount: Number(user.warnCount) || 0,
                warnNotes: user.warnNotes || '[]'
            };
        });
        const ipMap = new Map();
        for (const u of enriched) {
            const ip = String(u._rawIp || '').trim();
            if (!ip) continue;
            if (!ipMap.has(ip)) ipMap.set(ip, []);
            ipMap.get(ip).push({ email: u.email, name: u.name, banned: u.banned });
        }
        for (const u of enriched) {
            const ip = String(u._rawIp || '').trim();
            const related = ip && ipMap.has(ip)
                ? ipMap.get(ip).filter(x => x.email !== u.email)
                : [];
            u.sameIpAccounts = related.map(a => ({
                name: a.name || a.email,
                banned: !!a.banned
            }));
            u.sameIpCount = related.length;
            u.sameIpLabel = related.length
                ? related.map(a => a.name || 'Spieler').slice(0, 5).join(', ')
                : '';
            delete u._rawIp;
            delete u.lastIp;
            delete u.ipHistory;
            delete u.passHash;
            delete u.pass;
            delete u.verificationCode;
            delete u.verificationExpires;
            delete u.resetCode;
            delete u.resetExpires;
            delete u.resetAttempts;
        }
        try { await purgeOldIpHistory(14); } catch (_) {}
        res.json(enriched);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/admin/user/role', async (req, res) => {
    try {
        const { requester, email, role } = req.body;
        const cleanRequester = String(requester || '').trim().toLowerCase();
        const cleanEmail = String(email || '').trim().toLowerCase();
        const newRole = String(role || '').trim().toLowerCase();
        const u = await getUserByEmail(cleanRequester);
        if (!u || !isAdminOrMaster(u.role, cleanRequester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        // Feste Master-E-Mails dürfen nie geändert werden
        if (isMasterEmail(cleanEmail)) {
            return res.status(403).json({ error: 'Feste Master-Accounts sind unveränderlich.' });
        }
        const requesterIsMaster = isMasterEmail(cleanRequester) || String(u.role || '').toLowerCase() === 'master';
        // Admin darf nur user/moderator/admin setzen; Master darf zusätzlich master vergeben
        const allowed = requesterIsMaster
            ? ['user', 'moderator', 'admin', 'master']
            : ['user', 'moderator', 'admin'];
        if (!allowed.includes(newRole)) {
            return res.status(403).json({ error: 'Diese Rolle darf nicht vergeben werden.' });
        }
        await updateUserRole(cleanEmail, newRole);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/admin/user', async (req, res) => {
    try {
        const cleanRequester = String(req.body?.requester || req.query?.requester || '').trim().toLowerCase();
        const cleanTarget = String(req.body?.email || req.query?.email || '').trim().toLowerCase();

        if (!cleanRequester || !cleanTarget) {
            return res.status(400).json({ error: 'Fehlende Parameter (requester / email).' });
        }

        // Feste Master-Accounts können niemals gelöscht werden (Schutz gegen versehentlichen Lockout)
        if (isMasterEmail(cleanTarget)) {
            return res.status(403).json({ error: 'Feste Master-Accounts können nicht gelöscht werden.' });
        }

        const reqUser = await getUserByEmail(cleanRequester);
        const reqIsMaster = isMasterEmail(cleanRequester) || String(reqUser?.role || '').toLowerCase() === 'master';

        if (!reqUser && !reqIsMaster) {
            return res.status(403).json({ error: 'Anfragender Benutzer nicht gefunden.' });
        }

        const isSelf = cleanRequester === cleanTarget;
        if (!isSelf) {
            const reqIsAdmin = String(reqUser?.role || '').toLowerCase() === 'admin';
            if (!reqIsMaster && !reqIsAdmin) {
                return res.status(403).json({ error: 'Nur Administratoren und der Master-Account dürfen fremde Konten löschen.' });
            }

            const targetUser = await getUserByEmail(cleanTarget);
            if (targetUser) {
                const targetIsMaster = isMasterEmail(cleanTarget) || String(targetUser.role || '').toLowerCase() === 'master';
                const targetIsAdmin = String(targetUser.role || '').toLowerCase() === 'admin';
                if (reqIsAdmin && !reqIsMaster && (targetIsMaster || targetIsAdmin)) {
                    return res.status(403).json({ error: 'Admins dürfen keine Administratoren oder den Master-Account löschen.' });
                }
            }
        }

        await deleteUser(cleanTarget);

        // Aktive Sockets des gelöschten Users sofort trennen
        const targetSockets = userSockets.get(cleanTarget);
        if (targetSockets) {
            for (const sid of targetSockets) {
                const s = io.sockets.sockets.get(sid);
                if (s) {
                    try {
                        s.emit('auth:deleted', { message: 'Dein Konto wurde gelöscht.' });
                        s.disconnect(true);
                    } catch (_) {}
                }
            }
            userSockets.delete(cleanTarget);
        }
        broadcastPresence(cleanTarget, false, 'offline');

        res.json({ success: true, message: 'Konto erfolgreich gelöscht.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// --- Admin: Warn / Ban / Unban ---
app.post('/api/admin/user/warn', async (req, res) => {
    try {
        const { requester, email, note } = req.body || {};
        const cleanRequester = String(requester || '').trim().toLowerCase();
        const cleanEmail = String(email || '').trim().toLowerCase();
        if (!cleanRequester || !cleanEmail) {
            return res.status(400).json({ error: 'Requester und E-Mail erforderlich.' });
        }
        const u = await getUserByEmail(cleanRequester);
        if (!u || !isAdminOrMaster(u.role, cleanRequester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        if (isMasterEmail(cleanEmail)) {
            return res.status(403).json({ error: 'Master-Account kann nicht verwarnt werden.' });
        }
        const target = await getUserByEmail(cleanEmail);
        if (!target) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        const reqIsMaster = isMasterEmail(cleanRequester) || String(u.role || '').toLowerCase() === 'master';
        const targetIsAdmin = String(target.role || '').toLowerCase() === 'admin' || String(target.role || '').toLowerCase() === 'master';
        if (!reqIsMaster && targetIsAdmin) {
            return res.status(403).json({ error: 'Admins dürfen keine anderen Admins/Master verwarnen.' });
        }
        const updated = await warnUser(cleanEmail, note || 'Verwarnung', cleanRequester);
        res.json({ success: true, user: { email: updated.email, warnCount: updated.warnCount, warnNotes: updated.warnNotes } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/admin/user/ban', async (req, res) => {
    try {
        const { requester, email, reason, banIp: doBanIp } = req.body || {};
        const cleanRequester = String(requester || '').trim().toLowerCase();
        const cleanEmail = String(email || '').trim().toLowerCase();
        if (!cleanRequester || !cleanEmail) {
            return res.status(400).json({ error: 'Requester und E-Mail erforderlich.' });
        }
        const u = await getUserByEmail(cleanRequester);
        if (!u || !isAdminOrMaster(u.role, cleanRequester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        if (isMasterEmail(cleanEmail)) {
            return res.status(403).json({ error: 'Master-Account kann nicht gebannt werden.' });
        }
        if (cleanEmail === cleanRequester) {
            return res.status(400).json({ error: 'Du kannst dich nicht selbst bannen.' });
        }
        const target = await getUserByEmail(cleanEmail);
        if (!target) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        const reqIsMaster = isMasterEmail(cleanRequester) || String(u.role || '').toLowerCase() === 'master';
        const targetRole = String(target.role || '').toLowerCase();
        if (!reqIsMaster && (targetRole === 'admin' || targetRole === 'master')) {
            return res.status(403).json({ error: 'Admins dürfen keine anderen Admins/Master bannen.' });
        }
        const cleanReason = String(reason || '').trim();
        if (cleanReason.length < 5) {
            return res.status(400).json({ error: 'Bitte einen aussagekräftigen Bann-Grund angeben (mind. 5 Zeichen).' });
        }
        const alsoIp = doBanIp !== false; // default true
        const updated = await banUser(cleanEmail, cleanReason, cleanRequester, alsoIp);

        // Aktive Sockets trennen
        const targetSockets = userSockets.get(cleanEmail);
        if (targetSockets) {
            for (const sid of targetSockets) {
                const s = io.sockets.sockets.get(sid);
                if (s) {
                    try {
                        s.emit('auth:banned', {
                            message: 'Dein Konto wurde gesperrt. Grund: ' + updated.banReason,
                            banReason: updated.banReason
                        });
                        s.disconnect(true);
                    } catch (_) {}
                }
            }
            userSockets.delete(cleanEmail);
        }
        broadcastPresence(cleanEmail, false, 'offline');

        res.json({
            success: true,
            user: {
                email: updated.email,
                banned: true,
                banReason: updated.banReason,
                ipBanned: alsoIp && !!(updated.lastIp)
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/admin/user/unban', async (req, res) => {
    try {
        const { requester, email, unbanIp: doUnbanIp } = req.body || {};
        const cleanRequester = String(requester || '').trim().toLowerCase();
        const cleanEmail = String(email || '').trim().toLowerCase();
        if (!cleanRequester || !cleanEmail) {
            return res.status(400).json({ error: 'Requester und E-Mail erforderlich.' });
        }
        const u = await getUserByEmail(cleanRequester);
        if (!u || !isAdminOrMaster(u.role, cleanRequester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        const alsoIp = doUnbanIp !== false;
        const updated = await unbanUser(cleanEmail, alsoIp);
        if (!updated) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        res.json({ success: true, user: { email: updated.email, banned: false } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Master-only: XP an einen Benutzer vergeben (positiv oder negativ)
app.post('/api/admin/user/grant-xp', async (req, res) => {
    try {
        const { requester, email, amount } = req.body || {};
        const cleanRequester = String(requester || '').trim().toLowerCase();
        const cleanEmail = String(email || '').trim().toLowerCase();
        const delta = Math.trunc(Number(amount));
        if (!cleanRequester || !cleanEmail) {
            return res.status(400).json({ error: 'Requester und E-Mail erforderlich.' });
        }
        if (!Number.isFinite(delta) || delta === 0) {
            return res.status(400).json({ error: 'Gültiger XP-Betrag (ungleich 0) erforderlich.' });
        }
        if (Math.abs(delta) > 100000) {
            return res.status(400).json({ error: 'XP-Betrag zu groß (max. ±100000 pro Aktion).' });
        }
        const u = await getUserByEmail(cleanRequester);
        const reqIsMaster = isMasterEmail(cleanRequester) || String(u?.role || '').toLowerCase() === 'master';
        if (!u || !reqIsMaster) {
            return res.status(403).json({ error: 'Nur Master-Accounts dürfen XP vergeben.' });
        }
        const result = await grantUserXp(cleanEmail, delta);
        if (!result.ok) {
            if (result.error === 'not_found') {
                return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
            }
            return res.status(400).json({ error: result.error || 'XP-Vergabe fehlgeschlagen.' });
        }
        res.json({
            success: true,
            email: result.email,
            xpGain: result.xpGain,
            xp: result.xp,
            previousXp: result.previousXp
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// --- User report ---
app.post('/api/report', async (req, res) => {
    try {
        const { reporter, targetEmail, targetName, reason, details } = req.body || {};
        const cleanReporter = String(reporter || '').trim().toLowerCase();
        const cleanTarget = String(targetEmail || '').trim().toLowerCase();
        if (!cleanReporter || !cleanTarget || !reason) {
            return res.status(400).json({ error: 'Reporter, Ziel und Grund erforderlich.' });
        }
        const reporterUser = await getUserByEmail(cleanReporter);
        if (!reporterUser) return res.status(403).json({ error: 'Nicht angemeldet.' });
        if (reporterUser.banned) return res.status(403).json({ error: 'Gesperrte Konten können nicht melden.' });
        const targetUser = await getUserByEmail(cleanTarget);
        if (!targetUser) return res.status(404).json({ error: 'Ziel-Benutzer nicht gefunden.' });
        if (isMasterEmail(cleanTarget) || String(targetUser.role || '').toLowerCase() === 'master') {
            return res.status(403).json({ error: 'Master-Accounts können nicht gemeldet werden.' });
        }
        const result = await createUserReport({
            reporterEmail: cleanReporter,
            reporterName: reporterUser.name || '',
            targetEmail: cleanTarget,
            targetName: targetName || targetUser.name || '',
            reason: String(reason).slice(0, 120),
            details: String(details || '').slice(0, 2000)
        });
        if (!result.ok) {
            const map = {
                self: 'Du kannst dich nicht selbst melden.',
                limit: 'Zu viele offene Meldungen (max. 5).',
                duplicate: 'Du hast diese Person bereits gemeldet.'
            };
            return res.status(400).json({ error: map[result.error] || 'Meldung fehlgeschlagen.' });
        }
        res.json({ success: true, id: result.id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Ban appeal (auch ohne Session, mit E-Mail+Passwort) ---
app.post('/api/ban-appeal', async (req, res) => {
    try {
        const { email, password, passHash, message } = req.body || {};
        const cleanEmail = String(email || '').trim().toLowerCase();
        if (!cleanEmail || !message) {
            return res.status(400).json({ error: 'E-Mail und Begründung erforderlich.' });
        }
        const user = await getUserByEmail(cleanEmail);
        if (!user) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        if (!user.banned) return res.status(400).json({ error: 'Konto ist nicht gesperrt.' });
        const inputHash = passHash || password;
        const matches = (user.passHash && user.passHash === inputHash) ||
                        (user.passHash && user.passHash === password);
        if (!matches) return res.status(401).json({ error: 'Ungültiges Passwort.' });
        const result = await createBanAppeal({
            email: cleanEmail,
            name: user.name || '',
            banReason: user.banReason || '',
            message: String(message).trim()
        });
        if (!result.ok) {
            const map = {
                already_open: 'Es liegt bereits ein offener Einspruch vor.',
                not_banned: 'Konto ist nicht gesperrt.',
                invalid: 'Begründung zu kurz (mind. 10 Zeichen).'
            };
            return res.status(400).json({ error: map[result.error] || 'Einspruch fehlgeschlagen.', id: result.id });
        }
        res.json({ success: true, id: result.id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/reports', async (req, res) => {
    try {
        const requester = String(req.query.requester || '').trim().toLowerCase();
        const u = await getUserByEmail(requester);
        if (!u || !isAdminOrMaster(u.role, requester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        const status = req.query.status || 'open';
        const list = await listUserReports(status);
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/admin/reports/resolve', async (req, res) => {
    try {
        const { requester, id, status } = req.body || {};
        const cleanRequester = String(requester || '').trim().toLowerCase();
        const u = await getUserByEmail(cleanRequester);
        if (!u || !isAdminOrMaster(u.role, cleanRequester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        await resolveUserReport(id, cleanRequester, status || 'resolved');
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/appeals', async (req, res) => {
    try {
        const requester = String(req.query.requester || '').trim().toLowerCase();
        const u = await getUserByEmail(requester);
        if (!u || !isAdminOrMaster(u.role, requester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        const status = req.query.status || 'open';
        const list = await listBanAppeals(status);
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


app.get('/api/admin/appeals/pending', async (req, res) => {
    try {
        const requester = String(req.query.requester || '').trim().toLowerCase();
        const u = await getUserByEmail(requester);
        if (!u || !isAdminOrMaster(u.role, requester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        try { await expireOpenAppeals(); } catch (_) {}
        const list = await listPendingAppealsForVoter(requester);
        res.json({
            count: list.length,
            appeals: list,
            voteWindowHours: 24
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/admin/appeals/vote', async (req, res) => {
    try {
        const { requester, appealId, vote } = req.body || {};
        const cleanRequester = String(requester || '').trim().toLowerCase();
        const u = await getUserByEmail(cleanRequester);
        if (!u || !isAdminOrMaster(u.role, cleanRequester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        const role = isMasterEmail(cleanRequester) || String(u.role || '').toLowerCase() === 'master'
            ? 'master' : 'admin';
        const result = await voteOnBanAppeal({
            appealId,
            voterEmail: cleanRequester,
            vote,
            voterRole: role
        });
        if (!result.ok) {
            const map = {
                closed: 'Einspruch ist bereits entschieden.',
                not_found: 'Einspruch nicht gefunden.',
                invalid: 'Ungültige Stimme.',
                expired: 'Die Abstimmungsfrist (1 Tag) ist abgelaufen – der Bann bleibt bestehen.'
            };
            return res.status(400).json({ error: map[result.error] || 'Abstimmung fehlgeschlagen.', appeal: result.appeal });
        }
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// --- Admin-Bewerbungen ---
app.post('/api/admin/applications', async (req, res) => {
    try {
        const { email, name, answers } = req.body || {};
        const clean = String(email || '').trim().toLowerCase();
        if (!clean || !answers) {
            return res.status(400).json({ error: 'E-Mail und Antworten erforderlich.' });
        }
        const result = await createAdminApplication({
            email: clean,
            name: name || '',
            answers
        });
        if (!result.ok) {
            const map = {
                already_open: 'Du hast bereits eine offene Bewerbung.',
                already_staff: 'Du bist bereits Admin oder Master.',
                banned: 'Gesperrte Konten können sich nicht bewerben.',
                not_found: 'Benutzer nicht gefunden.',
                invalid: 'Ungültige Anfrage.'
            };
            return res.status(400).json({ error: map[result.error] || 'Bewerbung fehlgeschlagen.', id: result.id });
        }
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/applications', async (req, res) => {
    try {
        const requester = String(req.query.requester || '').trim().toLowerCase();
        const status = req.query.status || 'open';
        const u = await getUserByEmail(requester);
        if (!u || !isAdminOrMaster(u.role, requester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        try { await expireOpenApplications(); } catch (_) {}
        const list = await listAdminApplications(status, requester);
        res.json({ applications: list, voteWindowDays: 3 });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/applications/pending', async (req, res) => {
    try {
        const requester = String(req.query.requester || '').trim().toLowerCase();
        const u = await getUserByEmail(requester);
        if (!u || !isAdminOrMaster(u.role, requester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        try { await expireOpenApplications(); } catch (_) {}
        const list = await listPendingApplicationsForVoter(requester);
        res.json({
            count: list.length,
            applications: list,
            voteWindowDays: 3
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/admin/applications/vote', async (req, res) => {
    try {
        const { requester, applicationId, vote } = req.body || {};
        const cleanRequester = String(requester || '').trim().toLowerCase();
        const u = await getUserByEmail(cleanRequester);
        if (!u || !isAdminOrMaster(u.role, cleanRequester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        const role = isMasterEmail(cleanRequester) || String(u.role || '').toLowerCase() === 'master'
            ? 'master' : 'admin';
        const result = await voteOnAdminApplication({
            applicationId,
            voterEmail: cleanRequester,
            vote,
            voterRole: role
        });
        if (!result.ok) {
            const map = {
                closed: 'Bewerbung ist bereits entschieden.',
                not_found: 'Bewerbung nicht gefunden.',
                invalid: 'Ungültige Stimme.',
                expired: 'Die Abstimmungsfrist (3 Tage) ist abgelaufen – Bewerbung abgelehnt.'
            };
            return res.status(400).json({ error: map[result.error] || 'Abstimmung fehlgeschlagen.', application: result.application });
        }
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/ip/:ip', async (req, res) => {
    try {
        const requester = req.query.requester;
        const u = await getUserByEmail(requester);
        if (!u || !isAdminOrMaster(u.role, requester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        const ip = String(req.params.ip || '').trim();
        const accounts = await getUsersByIp(ip);
        const ban = await isIpBanned(ip);
        res.json({
            banned: !!ban,
            accounts: (accounts || []).map(({ lastIp, ...rest }) => rest)
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// Sterne-Bewertungen: Durchschnitt (öffentlich) + „bereits bewertet?“ pro Account
app.get('/api/ratings/summary', async (req, res) => {
    try {
        const summary = await getRatingSummary();
        res.json(summary);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/ratings/me', async (req, res) => {
    try {
        const email = String(req.query.email || '').trim().toLowerCase();
        if (!email) return res.status(400).json({ error: 'email required' });
        const rated = await hasUserRated(email);
        res.json({ rated, email });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/feedback/my', async (req, res) => {
    try {
        const email = String(req.query.email || '').trim().toLowerCase();
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const list = await getUserFeedback(email);
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/feedback/notifications', async (req, res) => {
    try {
        const email = String(req.query.email || '').trim().toLowerCase();
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const items = await getPendingFeedbackNotifications(email);
        res.json({ items });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/feedback/notifications/ack', async (req, res) => {
    try {
        const email = String((req.body && req.body.email) || '').trim().toLowerCase();
        const ids = Array.isArray(req.body && req.body.ids) ? req.body.ids : null;
        if (!email) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        await ackFeedbackNotifications(email, ids);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/feedback', async (req, res) => {
    try {
        const requester = req.query.requester;
        const u = await getUserByEmail(requester);
        if (!u || !isAdminOrMaster(u.role, requester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        const list = await getAllFeedback();
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

async function handleAdminFeedbackStatusUpdate(req, res) {
    try {
        const requester = (req.body && req.body.requester) || req.query.requester;
        const u = await getUserByEmail(requester);
        if (!u || !isAdminOrMaster(u.role, requester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        const nextStatus = String((req.body && req.body.status) || '').trim().toLowerCase();
        if (!['open', 'in_progress', 'resolved'].includes(nextStatus)) {
            return res.status(400).json({ error: 'Ungültiger Status.' });
        }
        const prev = await getFeedbackById(req.params.id);
        if (!prev) {
            return res.status(404).json({ error: 'Feedback nicht gefunden.' });
        }
        const updated = await updateFeedbackStatus(req.params.id, nextStatus, requester);
        if (!updated) {
            return res.status(400).json({ error: 'Status konnte nicht aktualisiert werden.' });
        }

        const becameInProgress = nextStatus === 'in_progress' && String(prev.status || 'open').toLowerCase() !== 'in_progress';
        if (updated.email) {
            const targetEmail = String(updated.email).trim().toLowerCase();
            emitToUser(targetEmail, 'feedback:status_updated', {
                id: updated.id,
                type: updated.type,
                text: updated.text,
                errorCode: updated.errorCode || '',
                status: updated.status,
                statusUpdatedAt: updated.statusUpdatedAt,
                notify: becameInProgress
            });
            if (becameInProgress && !isUserActiveInApp(targetEmail)) {
                const snippet = String(updated.text || '').trim().slice(0, 70);
                sendWebPushNotification(targetEmail, {
                    title: '🛠️ Feedback in Bearbeitung',
                    body: snippet
                        ? `Wir kümmern uns um dein Feedback: „${snippet}“`
                        : 'Wir kümmern uns jetzt um dein Feedback!',
                    tag: `wop-fb-${updated.id}`,
                    data: { url: './', type: 'feedback_status', feedbackId: updated.id }
                }).catch(() => {});
            }
        }

        res.json({ success: true, item: updated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

app.patch('/api/admin/feedback/:id/status', handleAdminFeedbackStatusUpdate);
app.post('/api/admin/feedback/:id/status', handleAdminFeedbackStatusUpdate);

app.delete('/api/admin/feedback/:id', async (req, res) => {
    try {
        const requester = req.query.requester;
        const u = await getUserByEmail(requester);
        if (!u || !isAdminOrMaster(u.role, requester)) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        await deleteFeedback(req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==============================================================================
// SOCKET.IO REALTIME EVENT HANDLERS
// ==============================================================================

io.on('connection', (socket) => {
    // 1. Identifikation & Online-Status
    socket.on('auth:identify', async (data) => {
        if (!data || !data.email) return;
        const email = String(data.email).trim().toLowerCase();
        const name = data.name || 'Spieler';
        const currentLobby = data.currentLobby || '';
        const isVisible = data.isVisible !== false;

        socketUsers.set(socket.id, { email, name, isVisible });
        if (!userSockets.has(email)) {
            userSockets.set(email, new Set());
        }
        userSockets.get(email).add(socket.id);
        socket.join(`user:${email}`);

        // IP bei jedem Identify / App-Start aktualisieren (Session-Restore ohne erneuten Login)
        try {
            const sip = getSocketClientIp(socket);
            if (sip) await updateUserLastIp(email, sip);
        } catch (_) {}

        // Gespeicherten Presence-Status laden (manuelles Offline bleibt offline)
        let status = 'online';
        if (data.presenceStatus && data.presenceStatus !== 'offline') {
            status = normalizePresenceStatus(data.presenceStatus);
        }

        const isOnlineFlag = status !== 'offline';
        await setOnlineStatus(email, isOnlineFlag, currentLobby, status);
        io.emit('social:presence', {
            email,
            isOnline: isOnlineFlag,
            presenceStatus: status,
            currentLobby
        });

        try {
            const pendingFb = await getPendingFeedbackNotifications(email);
            if (Array.isArray(pendingFb) && pendingFb.length > 0) {
                socket.emit('feedback:pending_notifications', { items: pendingFb });
            }
        } catch (_) {}
    });

    // Sauberer Logout auf bestehendem Socket (ohne Socket-Disconnect zu erzwingen)
    socket.on('auth:logout', async (data) => {
        const userInfo = socketUsers.get(socket.id);
        const email = String((data && data.email) || (userInfo && userInfo.email) || '').trim().toLowerCase();
        socketUsers.delete(socket.id);
        if (!email) return;
        socket.leave(`user:${email}`);
        const sockets = userSockets.get(email);
        if (sockets) {
            sockets.delete(socket.id);
            if (sockets.size === 0) {
                userSockets.delete(email);
                const liveLobby = findLiveLobbyForUser(email);
                await setOnlineStatus(email, false, liveLobby || '').catch(() => {});
                io.emit('social:presence', {
                    email,
                    isOnline: false,
                    presenceStatus: 'offline',
                    currentLobby: liveLobby || ''
                });
            }
        }
    });

    // Client meldet Änderung der Sichtbarkeit (App im Vordergrund vs. Hintergrund/Minimiert)
    socket.on('user:visibility', (data) => {
        const user = socketUsers.get(socket.id);
        if (user && data) {
            user.isVisible = Boolean(data.isVisible);
        }
    });

    // Manueller Presence-Status (online / away / dnd / offline)
    socket.on('user:setPresence', async (data, callback) => {
        try {
            const userInfo = socketUsers.get(socket.id);
            const email = String((data && data.email) || (userInfo && userInfo.email) || '').trim().toLowerCase();
            if (!email) {
                if (typeof callback === 'function') callback({ success: false, error: 'E-Mail fehlt' });
                return;
            }
            const status = normalizePresenceStatus(data && data.presenceStatus);
            const user = await setPresenceStatus(email, status);
            const liveOnline = userSockets.has(email);
            const effective = !liveOnline && status !== 'offline' ? 'offline' : status;
            const isOnline = effective !== 'offline';
            io.emit('social:presence', {
                email,
                isOnline,
                presenceStatus: effective,
                currentLobby: (user && user.currentLobby) || ''
            });
            if (typeof callback === 'function') {
                callback({ success: true, presenceStatus: status, effectiveStatus: effective, isOnline });
            }
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('user:heartbeat', async (data) => {
        if (!data || !data.email) return;
        const email = String(data.email).trim().toLowerCase();
        const currentLobby = data.currentLobby || '';
        const isVisible = data.isVisible !== false;

        const existing = socketUsers.get(socket.id) || { email, name: 'Spieler' };
        existing.isVisible = isVisible;
        socketUsers.set(socket.id, existing);

        if (!userSockets.has(email)) {
            userSockets.set(email, new Set());
        }
        userSockets.get(email).add(socket.id);
        socket.join(`user:${email}`);

        const dbUser = await getUserByEmail(email);
        const status = normalizePresenceStatus(dbUser?.presenceStatus);
        const isOnlineFlag = status !== 'offline';
        await setOnlineStatus(email, isOnlineFlag, currentLobby, status);
    });

    // 2. Lobbies
    socket.on('lobby:create', async ({ code, settings, hostPlayer, restoring }, callback) => {
        const cleanCode = String(code).trim().toLowerCase();
        const roomName = `lobby:${cleanCode}`;

        socket.join(roomName);

        const existingLobby = activeLobbies.get(cleanCode);
        const incomingHostEmail = String(hostPlayer?.email || '').trim().toLowerCase();
        const existingHostEmail = String(existingLobby?.hostEmail || '').trim().toLowerCase();
        const shouldPreserveExisting = !!(
            existingLobby &&
            restoring &&
            (!incomingHostEmail || !existingHostEmail || incomingHostEmail === existingHostEmail)
        );

        let lobbyObj;
        if (shouldPreserveExisting) {
            lobbyObj = existingLobby;
            if (hostPlayer && hostPlayer.name) {
                lobbyObj.hostName = hostPlayer.name;
                const alreadyInList = (lobbyObj.players || []).some(p =>
                    (hostPlayer.email && p.email && String(p.email).trim().toLowerCase() === incomingHostEmail) ||
                    (p.name && String(p.name).trim().toLowerCase() === String(hostPlayer.name).trim().toLowerCase())
                );
                if (!alreadyInList) {
                    lobbyObj.players = [hostPlayer, ...(lobbyObj.players || [])];
                }
            }
            lobbyObj.updatedAt = Date.now();
        } else {
            lobbyObj = {
                code: cleanCode,
                hostEmail: hostPlayer?.email || '',
                hostName: hostPlayer?.name || 'Host',
                settings: settings || {},
                players: hostPlayer ? [hostPlayer] : [],
                spectators: [],
                chatMessages: [],
                state: {
                    started: false,
                    currentPlayerIndex: 0,
                    currentTask: null,
                    gameState: {}
                },
                updatedAt: Date.now()
            };
            activeLobbies.set(cleanCode, lobbyObj);
            await saveLobbyState(cleanCode, lobbyObj.hostEmail, lobbyObj.settings, lobbyObj.state);
        }

        if (hostPlayer && hostPlayer.email) {
            const hEmail = String(hostPlayer.email).trim().toLowerCase();
            await setUserCurrentLobby(hEmail, cleanCode).catch(() => {});
            io.emit('social:presence', { email: hEmail, isOnline: true, currentLobby: cleanCode });
        }

        if (typeof callback === 'function') {
            callback({ success: true, code: cleanCode, lobby: lobbyObj });
        }
    });

    socket.on('lobby:join', async ({ code, player, isSpectator }, callback) => {
        const cleanCode = String(code).trim().toLowerCase();
        const roomName = `lobby:${cleanCode}`;

        let lobby = activeLobbies.get(cleanCode);
        if (!lobby) {
            // Aus SQLite wiederherstellen, falls Server neu gestartet wurde
            const persisted = await getLobbyState(cleanCode);
            if (persisted) {
                lobby = {
                    code: cleanCode,
                    hostEmail: persisted.hostEmail,
                    settings: persisted.settings || {},
                    players: persisted.state?.players || [],
                    spectators: [],
                    chatMessages: persisted.state?.chatMessages || [],
                    state: persisted.state || {},
                    updatedAt: Date.now()
                };
                activeLobbies.set(cleanCode, lobby);
            }
        }

        if (!lobby) {
            if (typeof callback === 'function') {
                return callback({ success: false, error: 'Lobby nicht gefunden.' });
            }
            return;
        }

        socket.join(roomName);

        if (isSpectator) {
            const specEmail = String((player && player.email) || '').trim().toLowerCase();
            const specName = String((player && player.name) || '').trim().toLowerCase();
            const alreadySpec = lobby.spectators.some(s =>
                (specEmail && String(s.email || '').trim().toLowerCase() === specEmail) ||
                (specName && String(s.name || '').trim().toLowerCase() === specName)
            );
            if (!alreadySpec && player) {
                lobby.spectators.push(player);
            }
            lobby.updatedAt = Date.now();

            // Zuschauer bleiben komplett unsichtbar: kein currentLobby-Presence, kein Lobby-Join-Broadcast
            if (lobby.chatMessages && lobby.chatMessages.length > 0) {
                socket.emit('lobby:chat_history', {
                    code: cleanCode,
                    messages: lobby.chatMessages
                });
            }
            if (typeof callback === 'function') {
                callback({ success: true, lobby });
            }
            return;
        }

        if (player && player.name) {
            const existingIdx = lobby.players.findIndex(p =>
                (p.email && p.email === player.email) ||
                (p.name && p.name.toLowerCase() === player.name.toLowerCase())
            );
            if (existingIdx >= 0) {
                lobby.players[existingIdx] = { ...lobby.players[existingIdx], ...player };
            } else {
                lobby.players.push(player);
            }
        }

        lobby.updatedAt = Date.now();

        if (player && player.email) {
            const pEmail = String(player.email).trim().toLowerCase();
            await setUserCurrentLobby(pEmail, cleanCode).catch(() => {});
            io.emit('social:presence', { email: pEmail, isOnline: true, currentLobby: cleanCode });
        }
        await saveLobbyState(cleanCode, lobby.hostEmail, lobby.settings, { ...lobby.state, players: lobby.players }).catch(() => {});

        // Chat-Verlauf an neu beigetretenen / reconnectenden Client senden
        if (lobby.chatMessages && lobby.chatMessages.length > 0) {
            socket.emit('lobby:chat_history', {
                code: cleanCode,
                messages: lobby.chatMessages
            });
        }

        // Broadcast an alle in der Lobby (nur reguläre Spieler)
        io.to(roomName).emit('lobby:player_joined', { player, isSpectator: false, players: lobby.players });
        io.to(roomName).emit('lobby:players_updated', { players: lobby.players });

        if (typeof callback === 'function') {
            callback({ success: true, lobby });
        }
    });

    socket.on('lobby:leave', async ({ code, playerName, isHost, isSpectator } = {}) => {
        const cleanCode = String(code || '').trim().toLowerCase();
        if (!cleanCode) return;
        const roomName = `lobby:${cleanCode}`;
        socket.leave(roomName);

        const lobby = activeLobbies.get(cleanCode);
        const userInfo = socketUsers.get(socket.id);
        const userEmail = String(userInfo?.email || '').trim().toLowerCase();
        const cleanName = String(playerName || '').trim().toLowerCase();

        if (lobby) {
            const isHostLeaving = !!isHost ||
                (userEmail && lobby.hostEmail && userEmail === lobby.hostEmail.toLowerCase()) ||
                (cleanName && lobby.hostName && cleanName === lobby.hostName.toLowerCase());

            const matchesEntry = (entry) => {
                if (!entry) return false;
                const eMail = String(entry.email || '').trim().toLowerCase();
                const eName = String(entry.name || '').trim().toLowerCase();
                return (userEmail && eMail && eMail === userEmail) || (cleanName && eName && eName === cleanName);
            };

            const wasPlayer = (lobby.players || []).some(matchesEntry);
            const inSpectators = (lobby.spectators || []).some(matchesEntry);
            const leavingAsSpectatorOnly = (Boolean(isSpectator) || inSpectators) && !wasPlayer && !isHostLeaving;

            if (leavingAsSpectatorOnly) {
                // Zuschauer lautlos entfernen – keine Systemmeldung, kein player_left, kein Presence-Change
                lobby.spectators = (lobby.spectators || []).filter(s => !matchesEntry(s));
                return;
            }

            if (userEmail) {
                await setUserCurrentLobby(userEmail, '').catch(() => {});
                io.emit('social:presence', { email: userEmail, isOnline: true, currentLobby: '' });
            }

            if (isHostLeaving) {
                // Host verlässt die Lobby -> Ganze Lobby wird für alle geschlossen!
                io.to(roomName).emit('lobby:closed', {
                    code: cleanCode,
                    reason: 'host_left',
                    message: 'Der Host hat die Lobby verlassen. Die Lobby wurde beendet.'
                });
                io.in(roomName).socketsLeave(roomName);
                activeLobbies.delete(cleanCode);
                deleteLobbyState(cleanCode).catch(() => {});
                await clearLobbyForUsers(cleanCode).catch(() => {});
                return;
            }

            if (wasPlayer || cleanName) {
                lobby.players = (lobby.players || []).filter(p => !matchesEntry(p));
                lobby.spectators = (lobby.spectators || []).filter(s => !matchesEntry(s));
                if (wasPlayer) {
                    io.to(roomName).emit('lobby:player_left', { playerName, players: lobby.players });
                    io.to(roomName).emit('lobby:players_updated', { players: lobby.players });
                }
            }

            if (lobby.players.length === 0) {
                activeLobbies.delete(cleanCode);
                deleteLobbyState(cleanCode).catch(() => {});
                await clearLobbyForUsers(cleanCode).catch(() => {});
            } else {
                saveLobbyState(cleanCode, lobby.hostEmail, lobby.settings, { ...lobby.state, players: lobby.players }).catch(() => {});
            }
        } else if (userEmail && !isSpectator) {
            await setUserCurrentLobby(userEmail, '').catch(() => {});
            io.emit('social:presence', { email: userEmail, isOnline: true, currentLobby: '' });
        }
    });

    // Universeller Spiel-Event-Kanal (Latenz < 15ms) mit optionalem Ack-Callback
    socket.on('lobby:data', ({ code, data, targetEmail } = {}, ack) => {
        const cleanCode = String(code || '').trim().toLowerCase();
        if (!cleanCode || !data) {
            if (typeof ack === 'function') ack({ ok: false, error: 'Ungültige Anfrage.' });
            return;
        }
        const roomName = `lobby:${cleanCode}`;
        const lobby = activeLobbies.get(cleanCode);

        // Chat-Filter: Nur Spieler/Zuschauer, die wirklich in dieser Lobby sind, dürfen darin chatten
        if (data && data.type === 'CHAT_MSG' && data.sender) {
            if (!lobby) {
                if (typeof ack === 'function') ack({ ok: false, error: 'Lobby nicht gefunden.' });
                return;
            }
            const userInfo = socketUsers.get(socket.id);
            const userEmail = String(userInfo?.email || '').trim().toLowerCase();
            const senderLower = String(data.sender).trim().toLowerCase();
            const senderInLobby =
                (userEmail && lobby.hostEmail && userEmail === String(lobby.hostEmail).trim().toLowerCase()) ||
                (userEmail && (lobby.players || []).some(p => p.email && String(p.email).trim().toLowerCase() === userEmail)) ||
                (userEmail && (lobby.spectators || []).some(s => s.email && String(s.email).trim().toLowerCase() === userEmail)) ||
                (lobby.players || []).some(p => p.name && String(p.name).trim().toLowerCase() === senderLower) ||
                (lobby.spectators || []).some(s => s.name && String(s.name).trim().toLowerCase() === senderLower) ||
                socket.rooms.has(roomName);
            if (!senderInLobby) {
                if (typeof ack === 'function') ack({ ok: false, error: 'Nicht in dieser Lobby.' });
                return;
            }
            if (!lobby.chatMessages) lobby.chatMessages = [];
            const msgObj = {
                id: data.id || `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                type: 'CHAT_MSG',
                sender: data.sender,
                text: data.text,
                timestamp: data.timestamp || Date.now()
            };
            data.id = msgObj.id;
            lobby.chatMessages.push(msgObj);
            if (lobby.chatMessages.length > 100) lobby.chatMessages.shift();
            lobby.state = { ...(lobby.state || {}), chatMessages: lobby.chatMessages };
            saveLobbyState(cleanCode, lobby.hostEmail, lobby.settings, lobby.state).catch(() => {});
        }

        if (targetEmail) {
            // Gezielt an einen Spieler
            emitToUser(targetEmail, 'lobby:data', data);
        } else {
            // An alle im Raum (exklusive Sender)
            socket.to(roomName).emit('lobby:data', data);
        }
        if (typeof ack === 'function') {
            ack({ ok: true, id: (data && data.id) || null });
        }
    });

    // State-Sync (Host sichert Spielzustand)
    socket.on('lobby:state_sync', ({ code, state }) => {
        const cleanCode = String(code).trim().toLowerCase();
        const roomName = `lobby:${cleanCode}`;
        const lobby = activeLobbies.get(cleanCode);

        if (lobby) {
            lobby.state = { ...lobby.state, ...state };
            lobby.updatedAt = Date.now();
            socket.to(roomName).emit('lobby:state', lobby.state);

            // Asynchron in SQLite persistieren
            saveLobbyState(cleanCode, lobby.hostEmail, lobby.settings, lobby.state).catch(() => {});
        }
    });

    // 3. Disconnect Handling
    socket.on('disconnect', async () => {
        const userInfo = socketUsers.get(socket.id);
        socketUsers.delete(socket.id);

        if (userInfo && userInfo.email) {
            const email = userInfo.email;
            const sockets = userSockets.get(email);
            if (sockets) {
                sockets.delete(socket.id);
                if (sockets.size === 0) {
                    userSockets.delete(email);

                    // Aktuelle Lobby des Nutzers ermitteln, damit diese bei temporärem Disconnect nicht verloren geht
                    let currentLobbyCode = '';
                    for (const [code, l] of activeLobbies.entries()) {
                        if (
                            (l.hostEmail && l.hostEmail.toLowerCase() === email) ||
                            (l.players && l.players.some(p => p.email && p.email.toLowerCase() === email)) ||
                            (l.spectators && l.spectators.some(s => s.email && s.email.toLowerCase() === email))
                        ) {
                            currentLobbyCode = code;
                            break;
                        }
                    }

                    // Sofort offline anzeigen – presenceStatus in SQLite nicht überschreiben; currentLobby beibehalten
                    try {
                        await setOnlineStatus(email, false, currentLobbyCode || null);
                    } catch (_) { /* ignore */ }
                    io.emit('social:presence', {
                        email,
                        isOnline: false,
                        presenceStatus: 'offline',
                        currentLobby: currentLobbyCode || ''
                    });
                }
            }
        }
    });
});

// Initialisierung von Datenbank und Serverstart
initializeDatabase().then(async () => {
    try {
        const vapidKeys = await getOrInitVapidKeys();
        webpush.setVapidDetails(
            process.env.VAPID_SUBJECT || 'mailto:admin@omoflow.de',
            vapidKeys.publicKey,
            vapidKeys.privateKey
        );
        console.log('🔔 Web-Push VAPID Initialisierung erfolgreich.');
    } catch (pushErr) {
        console.warn('⚠️ Web-Push VAPID Initialisierung fehlgeschlagen:', pushErr.message);
    }

    try {
        await getOrComputeDailyGlobalAverages(false);
    } catch (_) {}

    // Periodischer Bereinigungs-Sweep für getrennte / zombifizierte Sockets (alle 15 Sek.)
    setInterval(() => {
        for (const [email, socketIds] of userSockets.entries()) {
            for (const sId of Array.from(socketIds)) {
                const s = io.sockets.sockets.get(sId);
                if (!s || !s.connected) {
                    socketIds.delete(sId);
                    socketUsers.delete(sId);
                }
            }
            if (socketIds.size === 0) {
                userSockets.delete(email);
                const liveLobby = findLiveLobbyForUser(email);
                setOnlineStatus(email, false, liveLobby || null).catch(() => {});
                io.emit('social:presence', {
                    email,
                    isOnline: false,
                    presenceStatus: 'offline',
                    currentLobby: liveLobby || ''
                });
            }
        }
    }, 15000);

    server.listen(PORT, '0.0.0.0', () => {
        console.log('====================================================');
        console.log(`🚀 Wahrheit-oder-Pflicht Backend läuft auf Port: ${PORT}`);
        console.log(`🌐 Subdomain: https://www.wop.omoflow.de`);
        console.log(`📡 WebSocket Engine: Socket.io v4.8+`);
        console.log(`💾 SQLite WAL Mode: Aktiv`);
        console.log('====================================================');
    });
}).catch((err) => {
    console.error('Fataler Fehler bei der Datenbank-Initialisierung:', err);
    process.exit(1);
});
