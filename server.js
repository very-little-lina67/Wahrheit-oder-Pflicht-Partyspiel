import fs from 'fs';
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
    setPrivacyPolicyConsent,
    updateUserProfile,
    setOnlineStatus,
    setPresenceStatus,
    setUserCurrentLobby,
    clearLobbyForUsers,
    normalizePresenceStatus,
    generateVerificationCode,
    setVerificationCode,
    incrementVerificationAttempts,
    markEmailVerified,
    updateUnverifiedRegistration,
    hashPasswordServer,
    verifyPasswordServer,
    normalizeClientPassDigest,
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
    getOrInitSessionSecret,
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
    setUserBirthDateOnce,
    claimBirthdayReward,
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
    getOrComputeDailyGlobalAverages,
    recordDailyModeUsage,
    getContentFilterSettings,
    setContentFilterSettings,
    getAdminEventSettings,
    setAdminEventSettings,
    CUSTOM_STICKER_SLOTS_MAX,
    listCustomStickers,
    getCustomStickerBySlot,
    saveCustomSticker,
    deleteCustomStickerBySlot,
    getUserProgressionState,
    getUserBestMonthlyRanks,
    recordProgressionEvent,
    recordEliminationRoundResult,
    claimSeasonTierReward,
    claimChallengeReward,
    claimAchievementReward
} from './database.js';
import {
    normalizeLobbyMode,
    getLobbyMode,
    evaluateLobbyDataPolicy,
    sanitizeLobbyStateForPolicy,
    isAdventSunday,
    getAdventSundayIndex,
    isHeiligabendSpecial,
    getHeiligabendBadgeId,
    isValidBirthDateString,
    isBirthdayToday,
    getBirthdayBadgeId
} from './lib/lobby-policy.mjs';
import {
    textContainsProfanity
} from './lib/content-filter.mjs';
import {
    translateKidsText
} from './lib/kids-translate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PRIVACY_POLICY_VERSION = '1.1';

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
    delete copy.verificationAttempts;
    delete copy.resetCode;
    delete copy.resetExpires;
    delete copy.resetAttempts;
    delete copy.lastIp;
    delete copy.privacyPolicyVersion;
    delete copy.privacyPolicyAcceptedAt;
    return copy;
}

function toPublicProfileFields(user) {
    const clean = stripSensitiveUserFields(user);
    if (!clean) return clean;
    delete clean.banned;
    delete clean.banReason;
    delete clean.bannedAt;
    delete clean.bannedBy;
    delete clean.warnCount;
    delete clean.warnNotes;
    delete clean.lastLoginDate;
    delete clean.emailVerified;
    delete clean.adventClaimDate;
    delete clean.heiligabendClaimDate;
    delete clean.birthDate;
    delete clean.birthdayClaimYear;
    return clean;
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

/** Passwort-Reset-Code per E-Mail senden (DE / EN / NL / JA) – Code niemals an Client zurückgeben */
async function sendPasswordResetEmail(toEmail, code, lang = 'de') {
    const l = (lang === 'en' || lang === 'nl' || lang === 'ja') ? lang : 'de';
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
        },
        ja: {
            subject: 'パスワードリセット – 真実か挑戦か',
            heading: 'パスワードをリセット',
            intro: '<strong>真実か挑戦か</strong>のパスワードリセットコードのリクエストを受け付けました:',
            textIntro: '真実か挑戦かのパスワードリセットコード:',
            valid: 'このコードの有効期限は15分です。',
            ignore: '心当たりがない場合は、このメールを無視してください。'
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

// CORS-Konfiguration (Allowlist)
const envCorsOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(s => s.trim()).filter(Boolean)
    : ['https://www.wop.omoflow.de', 'https://wop.omoflow.de', 'http://localhost:3000', 'http://localhost:3002'];
const allowedOrigins = Array.from(new Set([
    ...envCorsOrigins,
    ...(process.env.APP_URL ? [String(process.env.APP_URL).trim().replace(/\/+$/, '')] : [])
].filter(Boolean)));

function getRequestHost(req) {
    if (!req || !req.headers) return '';
    return String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().toLowerCase();
}

function isOriginAllowed(origin, req) {
    if (!origin) return true;
    if (allowedOrigins.includes(origin)) return true;
    try {
        const u = new URL(origin);
        const host = u.hostname.toLowerCase();
        if (host === 'localhost' || host === '127.0.0.1') return true;
        if (host === 'omoflow.de' || host.endsWith('.omoflow.de')) return true;
        const reqHost = getRequestHost(req);
        if (reqHost && u.host.toLowerCase() === reqHost) return true;
    } catch (_) {}
    return false;
}

app.use(cors((req, callback) => {
    const origin = req.headers && req.headers.origin;
    callback(null, {
        origin: isOriginAllowed(origin, req),
        credentials: true
    });
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.text({ type: 'text/plain', limit: '64kb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ==============================================================================
// SESSION TOKENS (HMAC-SHA256) & HTTPONLY COOKIE + CSRF PROTECTION
// ==============================================================================
const SESSION_COOKIE_NAME = 'wop_session';
const SESSION_TTL_MS = 400 * 24 * 60 * 60 * 1000; // 400 Tage (Browser-Maximum) + Sliding Renewal = 24/7 eingeloggt
const SESSION_RENEW_AFTER_MS = 12 * 60 * 60 * 1000; // Spätestens alle 12h bei Aktivität automatisch verlängern
let SESSION_SECRET_KEY = String(process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

function signSessionToken({ email, role = 'user' }) {
    const now = Date.now();
    const payload = {
        email: String(email || '').trim().toLowerCase(),
        role: String(role || 'user').trim().toLowerCase(),
        iat: now,
        exp: now + SESSION_TTL_MS
    };
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', SESSION_SECRET_KEY).update(encoded).digest('hex');
    return `${encoded}.${sig}`;
}

function verifySessionToken(token) {
    if (!token || typeof token !== 'string') return null;
    const dotIdx = token.indexOf('.');
    if (dotIdx <= 0) return null;
    const encoded = token.slice(0, dotIdx);
    const sig = token.slice(dotIdx + 1);
    if (!encoded || !/^[a-f0-9]{64}$/i.test(sig)) return null;
    try {
        const expected = crypto.createHmac('sha256', SESSION_SECRET_KEY).update(encoded).digest('hex');
        const a = Buffer.from(sig.toLowerCase(), 'utf8');
        const b = Buffer.from(expected, 'utf8');
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
        const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
        if (!payload || !payload.email || !payload.exp || Date.now() > Number(payload.exp)) return null;
        return {
            email: String(payload.email).trim().toLowerCase(),
            role: String(payload.role || 'user').trim().toLowerCase(),
            iat: Number(payload.iat) || 0,
            exp: Number(payload.exp) || 0
        };
    } catch (_) {
        return null;
    }
}

function parseCookies(cookieHeader) {
    const out = {};
    if (!cookieHeader || typeof cookieHeader !== 'string') return out;
    const parts = cookieHeader.split(';');
    for (const part of parts) {
        const eq = part.indexOf('=');
        if (eq <= 0) continue;
        const k = part.slice(0, eq).trim();
        const v = part.slice(eq + 1).trim();
        if (!k) continue;
        try {
            out[k] = decodeURIComponent(v);
        } catch (_) {
            out[k] = v;
        }
    }
    return out;
}

function extractSessionToken(req) {
    const authHeader = String(req.headers['authorization'] || '').trim();
    if (/^Bearer\s+/i.test(authHeader)) {
        return { token: authHeader.replace(/^Bearer\s+/i, '').trim(), source: 'bearer' };
    }
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[SESSION_COOKIE_NAME]) {
        return { token: cookies[SESSION_COOKIE_NAME], source: 'cookie' };
    }
    return { token: '', source: 'none' };
}

function isRequestHttps(req) {
    if (req.secure) return true;
    const xfProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
    if (xfProto === 'https') return true;
    const origin = String(req.headers.origin || '').trim().toLowerCase();
    if (origin.startsWith('https://')) return true;
    const referer = String(req.headers.referer || '').trim().toLowerCase();
    return referer.startsWith('https://');
}

function setSessionCookie(req, res, token) {
    const maxAge = Math.floor(SESSION_TTL_MS / 1000);
    const expires = new Date(Date.now() + SESSION_TTL_MS).toUTCString();
    const attrs = isRequestHttps(req)
        ? `Path=/; Max-Age=${maxAge}; Expires=${expires}; HttpOnly; Secure; SameSite=None; Partitioned`
        : `Path=/; Max-Age=${maxAge}; Expires=${expires}; HttpOnly; SameSite=Lax`;
    res.setHeader('Set-Cookie', `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; ${attrs}`);
}

function clearSessionCookie(req, res) {
    const attrs = isRequestHttps(req)
        ? 'Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=None; Partitioned'
        : 'Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax';
    res.setHeader('Set-Cookie', `${SESSION_COOKIE_NAME}=; ${attrs}`);
}

function verifyCookieCsrf(req) {
    const method = String(req.method || 'GET').toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
    if (req.headers['x-requested-with'] === 'WOP-Client') return true;
    const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
    if (secFetchSite === 'same-origin') return true;
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().toLowerCase();
    const origin = String(req.headers.origin || '').trim();
    if (origin) {
        if (isOriginAllowed(origin, req)) return true;
        try {
            if (reqHost && new URL(origin).host.toLowerCase() === reqHost) return true;
        } catch (_) {}
    }
    const referer = String(req.headers.referer || '').trim();
    if (referer) {
        try {
            const refUrl = new URL(referer);
            if (isOriginAllowed(refUrl.origin, req)) return true;
            if (reqHost && refUrl.host.toLowerCase() === reqHost) return true;
        } catch (_) {}
    }
    return false;
}

async function requireAuth(req, res, next) {
    try {
        const { token, source } = extractSessionToken(req);
        const payload = verifySessionToken(token);
        if (!payload) {
            return res.status(401).json({ error: 'Nicht angemeldet oder Sitzung abgelaufen.' });
        }
        if (source === 'cookie' && !verifyCookieCsrf(req)) {
            return res.status(403).json({ error: 'Ungültige Anfragequelle.' });
        }
        const dbUser = await getUserByEmail(payload.email);
        if (!dbUser) {
            return res.status(401).json({ error: 'Benutzerkonto nicht gefunden.' });
        }
        if (dbUser.banned && !isMasterEmail(dbUser.email)) {
            return res.status(403).json({
                error: 'Dieses Konto ist gesperrt.' + (dbUser.banReason ? ' Grund: ' + dbUser.banReason : ''),
                banned: true,
                banReason: dbUser.banReason || ''
            });
        }
        const cleanEmail = String(dbUser.email).trim().toLowerCase();
        const currentRole = String(dbUser.role || 'user').trim().toLowerCase();
        req.authDbUser = dbUser;
        req.authUser = {
            email: cleanEmail,
            role: currentRole,
            isMaster: isMasterEmail(cleanEmail) || currentRole === 'master'
        };
        // Sliding Session Renewal: aktive Nutzer bleiben 24/7 eingeloggt ohne Ablauf
        const tokenAgeMs = payload.iat ? (Date.now() - payload.iat) : Infinity;
        const remainingMs = payload.exp ? (payload.exp - Date.now()) : 0;
        if (tokenAgeMs >= SESSION_RENEW_AFTER_MS || remainingMs < (SESSION_TTL_MS - SESSION_RENEW_AFTER_MS)) {
            const freshToken = signSessionToken({ email: cleanEmail, role: currentRole });
            req.refreshedSessionToken = freshToken;
            if (source === 'cookie') {
                setSessionCookie(req, res, freshToken);
            }
        }
        next();
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

function requireAdmin(req, res, next) {
    if (!req.authUser || !req.authDbUser || !isAdminOrMaster(req.authDbUser.role, req.authUser.email)) {
        return res.status(403).json({ error: 'Zugriff verweigert.' });
    }
    next();
}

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
                email: req.authUser?.email || req.body?.email || req.query?.email || req.query?.requester || null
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

// Statische Dateien (Frontend) – strikte Allowlist verhindert Download von DB, Server-Code & Skripten
const PUBLIC_STATIC_FILES = new Set([
    '/',
    '/index.html',
    '/changelog.html',
    '/durchschnitt.html',
    '/regelwerk.html',
    '/impressum.html',
    '/datenschutz.html',
    '/sw.js',
    '/manifest.webmanifest',
    '/icon-192.png',
    '/icon-512.png',
    '/apple-touch-icon.png',
    '/apple-touch-icon-180.png',
    '/favicon-32.png',
    '/favicon-48.png',
    '/docs/CHANGELOG.md',
    '/docs/CHANGELOG.en.md',
    '/docs/CHANGELOG.nl.md',
    '/docs/CHANGELOG.ja.md'
]);
const PUBLIC_STATIC_PREFIXES = ['/css/', '/js/'];

app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const reqPath = String(req.path || '');
    if (reqPath.startsWith('/api/') || reqPath.startsWith('/socket.io/')) return next();
    let decodedPath = reqPath;
    try { decodedPath = decodeURIComponent(reqPath); } catch (_) { return res.status(400).end(); }
    if (decodedPath.includes('..') || decodedPath.includes('\\') || /\/\.[^/]/.test(decodedPath)) {
        return res.status(404).end();
    }
    const isAllowedFile = PUBLIC_STATIC_FILES.has(decodedPath);
    const isAllowedPrefix = PUBLIC_STATIC_PREFIXES.some(p => decodedPath.startsWith(p));
    if (!isAllowedFile && !isAllowedPrefix) {
        return res.status(404).end();
    }
    next();
});

app.use(express.static(__dirname, {
    dotfiles: 'deny',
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
    allowRequest: (req, callback) => {
        const origin = req && req.headers && req.headers.origin;
        if (isOriginAllowed(origin, req)) {
            callback(null, true);
        } else {
            callback('Origin not allowed', false);
        }
    },
    cors: {
        origin: (origin, callback) => {
            callback(null, isOriginAllowed(origin));
        },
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

function hasLiveSocket(email) {
    if (!email) return false;
    const clean = String(email).trim().toLowerCase();
    const set = userSockets.get(clean);
    if (!set || set.size === 0) return false;
    for (const sId of Array.from(set)) {
        const s = io.sockets.sockets.get(sId);
        if (!s || !s.connected) {
            set.delete(sId);
            socketUsers.delete(sId);
        }
    }
    if (set.size === 0) {
        userSockets.delete(clean);
        return false;
    }
    return true;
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

function computeLiveLobbySnapshot() {
    let activeLobbiesCount = 0;
    let activeGameLobbiesCount = 0;
    let activePartyCount = 0;
    let activeKidsCount = 0;
    let activeXmasAdultCount = 0;
    let activeSilvesterKidsCount = 0;
    let activeSilvesterAdultCount = 0;
    let activeHalloweenCount = 0;
    let activeValentineCount = 0;
    let activePartyWildCount = 0;
    let latestLobbyActivityMs = 0;
    const lobbyPlayerKeys = new Set();
    const activeGamePlayerKeys = new Set();

    for (const [code, lobby] of activeLobbies.entries()) {
        if (!lobby) continue;
        activeLobbiesCount += 1;
        const started = Boolean(lobby.state && (lobby.state.started || lobby.state.gameStarted));
        if (started) activeGameLobbiesCount += 1;
        const mode = getLobbyMode(lobby);
        if (mode === 'kids') activeKidsCount += 1;
        else if (mode === 'silvester_kids') activeSilvesterKidsCount += 1;
        else if (mode === 'silvester_adult') activeSilvesterAdultCount += 1;
        else if (mode === 'halloween') activeHalloweenCount += 1;
        else if (mode === 'valentine') activeValentineCount += 1;
        else if (mode === 'party_wild') activePartyWildCount += 1;
        else if (mode === 'xmas_adult') activeXmasAdultCount += 1;
        else activePartyCount += 1;
        const upd = Number(lobby.updatedAt) || 0;
        if (upd > latestLobbyActivityMs) latestLobbyActivityMs = upd;

        const addPlayerKey = (raw) => {
            if (!raw || raw.isSpectator) return;
            const mail = String(raw.email || '').trim().toLowerCase();
            const name = String(raw.name || '').trim().toLowerCase();
            const key = mail ? `e:${mail}` : (name ? `l:${code}:n:${name}` : '');
            if (!key) return;
            lobbyPlayerKeys.add(key);
            if (started) activeGamePlayerKeys.add(key);
        };

        if (Array.isArray(lobby.players)) {
            lobby.players.forEach(addPlayerKey);
        }
    }

    let onlineAccountsCount = 0;
    for (const [, sockets] of userSockets.entries()) {
        if (!sockets || sockets.size === 0) continue;
        let anyConnected = false;
        for (const sId of sockets) {
            const s = io.sockets.sockets.get(sId);
            if (s && s.connected) {
                anyConnected = true;
                break;
            }
        }
        if (anyConnected) onlineAccountsCount += 1;
    }

    const connectedSocketsCount = (io && io.engine && Number.isFinite(io.engine.clientsCount))
        ? io.engine.clientsCount
        : socketUsers.size;

    return {
        playersInLobbies: lobbyPlayerKeys.size,
        playersCurrentlyPlaying: activeGamePlayerKeys.size,
        onlineAccounts: onlineAccountsCount,
        onlineSockets: connectedSocketsCount,
        activeLobbies: activeLobbiesCount,
        activeGames: activeGameLobbiesCount,
        activeModeCounts: {
            party: activePartyCount,
            kids: activeKidsCount,
            xmas_adult: activeXmasAdultCount,
            silvester_kids: activeSilvesterKidsCount,
            silvester_adult: activeSilvesterAdultCount,
            halloween: activeHalloweenCount,
            valentine: activeValentineCount,
            party_wild: activePartyWildCount
        },
        latestActivityAtMs: latestLobbyActivityMs > 0 ? latestLobbyActivityMs : null,
        updatedAt: Date.now()
    };
}

let _liveStatsTimer = null;
function broadcastLiveStatsUpdate(delayMs = 180) {
    if (_liveStatsTimer) return;
    _liveStatsTimer = setTimeout(() => {
        _liveStatsTimer = null;
        try {
            io.emit('live-stats:updated', { live: computeLiveLobbySnapshot() });
        } catch (_) {}
    }, delayMs);
}

function formatGlobalAveragesPayload(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') return null;
    const live = computeLiveLobbySnapshot();
    const dbLastMs = Number(snapshot.lastUserActivityAtMs) || 0;
    const liveLastMs = Number(live.latestActivityAtMs) || 0;
    const lastActivityAtMs = Math.max(dbLastMs, liveLastMs) || null;
    const dbTodayMode = snapshot.todayModeStats || { dayKey: snapshot.dayKey, party: 0, kids: 0, xmas_adult: 0, silvester_kids: 0, silvester_adult: 0, halloween: 0, valentine: 0, party_wild: 0 };
    const partyToday = Math.max(Number(dbTodayMode.party) || 0, Number(live.activeModeCounts?.party) || 0);
    const kidsToday = Math.max(Number(dbTodayMode.kids) || 0, Number(live.activeModeCounts?.kids) || 0);
    const xmasAdultToday = Math.max(Number(dbTodayMode.xmas_adult) || 0, Number(live.activeModeCounts?.xmas_adult) || 0);
    const silvesterKidsToday = Math.max(Number(dbTodayMode.silvester_kids) || 0, Number(live.activeModeCounts?.silvester_kids) || 0);
    const silvesterAdultToday = Math.max(Number(dbTodayMode.silvester_adult) || 0, Number(live.activeModeCounts?.silvester_adult) || 0);
    const halloweenToday = Math.max(Number(dbTodayMode.halloween) || 0, Number(live.activeModeCounts?.halloween) || 0);
    const valentineToday = Math.max(Number(dbTodayMode.valentine) || 0, Number(live.activeModeCounts?.valentine) || 0);
    const partyWildToday = Math.max(Number(dbTodayMode.party_wild) || 0, Number(live.activeModeCounts?.party_wild) || 0);
    let popularModeToday = null;
    const modeEntries = [
        ['party', partyToday],
        ['kids', kidsToday],
        ['xmas_adult', xmasAdultToday],
        ['silvester_kids', silvesterKidsToday],
        ['silvester_adult', silvesterAdultToday],
        ['halloween', halloweenToday],
        ['valentine', valentineToday],
        ['party_wild', partyWildToday]
    ];
    const maxCount = Math.max(partyToday, kidsToday, xmasAdultToday, silvesterKidsToday, silvesterAdultToday, halloweenToday, valentineToday, partyWildToday);
    if (maxCount > 0) {
        const winners = modeEntries.filter(([, count]) => count === maxCount);
        popularModeToday = winners.length === 1 ? winners[0][0] : 'tie';
    }
    return {
        dayKey: snapshot.dayKey,
        monthKey: snapshot.monthKey,
        computedAt: snapshot.computedAt,
        computedAtBerlin: snapshot.computedAtBerlin,
        refreshSchedule: snapshot.refreshSchedule || 'realtime',
        refreshIntervalSeconds: Number(snapshot.refreshIntervalSeconds) || 0,
        totalPlayers: Number(snapshot.totalPlayers) || 0,
        verifiedPlayers: Number(snapshot.verifiedPlayers) || 0,
        activeLast7Days: Number(snapshot.activeLast7Days) || 0,
        activePrev7Days: Number(snapshot.activePrev7Days) || 0,
        activeLast30Days: Number(snapshot.activeLast30Days) || 0,
        lastActivityAtMs,
        todayModeStats: {
            dayKey: snapshot.dayKey,
            party: partyToday,
            kids: kidsToday,
            xmas_adult: xmasAdultToday,
            silvester_kids: silvesterKidsToday,
            silvester_adult: silvesterAdultToday,
            halloween: halloweenToday,
            valentine: valentineToday,
            party_wild: partyWildToday,
            popularMode: popularModeToday
        },
        trends: snapshot.trends || null,
        averages: snapshot.averages || {},
        totals: snapshot.totals || {},
        live
    };
}

let _avgBroadcastRunning = false;
let _avgBroadcastQueued = false;
async function broadcastGlobalAveragesUpdate() {
    if (_avgBroadcastRunning) {
        _avgBroadcastQueued = true;
        return;
    }
    _avgBroadcastRunning = true;
    try {
        do {
            _avgBroadcastQueued = false;
            const snapshot = await getOrComputeDailyGlobalAverages();
            const payload = formatGlobalAveragesPayload(snapshot);
            if (payload) {
                io.emit('global-averages:updated', payload);
            }
        } while (_avgBroadcastQueued);
    } catch (_) {
    } finally {
        _avgBroadcastRunning = false;
        if (_avgBroadcastQueued) {
            setImmediate(() => { broadcastGlobalAveragesUpdate(); });
        }
    }
}

// ==============================================================================
// REST API ROUTES
// ==============================================================================

// Healthcheck
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'wop-backend',
        version: '2.1.59',
        uptime: process.uptime(),
        activeConnections: socketUsers.size,
        activeLobbies: activeLobbies.size,
        timestamp: formatGermanDateTime()
    });
});

// Lobby Details / Verfügbarkeits-Check
app.get('/api/lobby/:code', requireAuth, async (req, res) => {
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

app.get('/api/content-filters', requireAuth, async (req, res) => {
    try {
        const filters = await getContentFilterSettings();
        res.json({
            success: true,
            chatFilterEnabled: filters.chatFilterEnabled,
            kidsFilterEnabled: filters.kidsFilterEnabled
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Dynamische Custom-Sticker (Live-Sync für alle, Verwaltung nur Admin/Master) ---
const BUILTIN_STICKER_IDS = (() => {
    const ids = new Set();
    try {
        const stickerPath = path.join(__dirname, 'js', 'stickers.js');
        const content = fs.readFileSync(stickerPath, 'utf8');
        const m = content.match(/const STICKERS = (\[[\s\S]*?\]);/);
        if (m) {
            const parsed = JSON.parse(m[1]);
            parsed.forEach(s => {
                if (s && s.id) ids.add(String(s.id).trim().toLowerCase());
            });
        }
    } catch (_) {}
    return ids;
})();

const STICKER_ID_RE = /^[a-z0-9_]{2,32}$/;
const STICKER_DATA_URI_RE = /^data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/=]+)$/;
const CUSTOM_STICKER_MAX_BYTES = 200 * 1024;
const customStickerLabelCache = new Map();

function updateCustomStickerLabelCache(list) {
    customStickerLabelCache.clear();
    if (!Array.isArray(list)) return;
    list.forEach(s => {
        if (s && s.id) {
            customStickerLabelCache.set(String(s.id).toLowerCase(), String(s.labels?.de || s.label || s.id));
        }
    });
}

function validateStickerDataUri(src) {
    const raw = String(src || '').trim();
    const m = raw.match(STICKER_DATA_URI_RE);
    if (!m) {
        return { ok: false, error: 'Nur PNG-, JPEG- oder WebP-Bilder sind erlaubt (kein SVG oder Link).' };
    }
    const kind = m[1];
    const b64 = m[2];
    if (b64.length > Math.ceil(CUSTOM_STICKER_MAX_BYTES * 4 / 3) + 16) {
        return { ok: false, error: 'Das Sticker-Bild ist zu groß (max. 200 KB nach Komprimierung).' };
    }
    let buf;
    try {
        buf = Buffer.from(b64, 'base64');
    } catch (_) {
        return { ok: false, error: 'Ungültige Bilddaten.' };
    }
    if (!buf || buf.length < 16 || buf.length > CUSTOM_STICKER_MAX_BYTES) {
        return { ok: false, error: 'Ungültige Dateigröße (max. 200 KB).' };
    }
    let validMagic = false;
    if (kind === 'png') {
        validMagic = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47
            && buf[4] === 0x0D && buf[5] === 0x0A && buf[6] === 0x1A && buf[7] === 0x0A;
    } else if (kind === 'jpeg') {
        validMagic = buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF;
    } else if (kind === 'webp') {
        validMagic = buf.subarray(0, 4).toString('ascii') === 'RIFF'
            && buf.subarray(8, 12).toString('ascii') === 'WEBP';
    }
    if (!validMagic) {
        return { ok: false, error: 'Bildinhalt passt nicht zum angegebenen Format.' };
    }
    return { ok: true, src: `data:image/${kind};base64,${buf.toString('base64')}`, bytes: buf.length };
}

function sanitizeStickerId(rawId, fallbackLabel, slot) {
    let base = String(rawId || '').trim().toLowerCase();
    if (!base && fallbackLabel) {
        base = String(fallbackLabel).trim().toLowerCase()
            .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '');
    }
    if (!base) base = `custom_${slot}`;
    base = base.replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32);
    if (base.length < 2) base = `sticker_${slot}`;
    return base;
}

async function broadcastCustomStickersUpdate() {
    const publicList = await listCustomStickers(false);
    updateCustomStickerLabelCache(publicList);
    const payload = {
        slotCount: CUSTOM_STICKER_SLOTS_MAX,
        stickers: publicList
    };
    io.emit('stickers:updated', payload);
    return payload;
}

app.get('/api/stickers', async (req, res) => {
    try {
        const publicList = await listCustomStickers(false);
        updateCustomStickerLabelCache(publicList);
        res.setHeader('Cache-Control', 'no-store');
        res.json({
            success: true,
            slotCount: CUSTOM_STICKER_SLOTS_MAX,
            stickers: publicList
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/event-settings', async (req, res) => {
    try {
        const ev = await getAdminEventSettings();
        res.setHeader('Cache-Control', 'no-store');
        res.json({
            success: true,
            doubleXpEnabled: ev.doubleXpEnabled,
            doubleCoinsEnabled: ev.doubleCoinsEnabled,
            applicationsOpen: ev.applicationsOpen
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
    try {
        const freshToken = req.refreshedSessionToken || signSessionToken({
            email: req.authUser.email,
            role: req.authUser.role
        });
        setSessionCookie(req, res, freshToken);
        const filters = await getContentFilterSettings();
        const ev = await getAdminEventSettings();
        res.json({
            success: true,
            sessionToken: freshToken,
            user: stripSensitiveUserFields(req.authDbUser),
            contentFilters: {
                chatFilterEnabled: filters.chatFilterEnabled,
                kidsFilterEnabled: filters.kidsFilterEnabled
            },
            eventSettings: {
                doubleXpEnabled: ev.doubleXpEnabled,
                doubleCoinsEnabled: ev.doubleCoinsEnabled,
                applicationsOpen: ev.applicationsOpen
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/privacy-consent', requireAuth, (req, res) => {
    const user = req.authDbUser;
    res.json({
        requiredVersion: PRIVACY_POLICY_VERSION,
        acceptedVersion: user?.privacyPolicyVersion || '',
        acceptedAt: user?.privacyPolicyAcceptedAt || ''
    });
});

app.post('/api/privacy-consent', requireAuth, async (req, res) => {
    const version = String(req.body?.version || '').trim();
    if (version !== PRIVACY_POLICY_VERSION) {
        return res.status(400).json({ error: 'Die angegebene Datenschutzerklärung ist nicht aktuell.' });
    }
    try {
        const acceptedAt = await setPrivacyPolicyConsent(req.authUser.email, PRIVACY_POLICY_VERSION);
        res.json({ success: true, acceptedVersion: PRIVACY_POLICY_VERSION, acceptedAt });
    } catch (err) {
        console.error('Datenschutzzustimmung konnte nicht gespeichert werden:', err);
        res.status(500).json({ error: 'Die Zustimmung konnte nicht gespeichert werden. Bitte versuche es erneut.' });
    }
});

app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ success: true });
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

        const clientDigest = normalizeClientPassDigest({ password, passHash });
        if (!clientDigest) {
            return res.status(400).json({ error: 'Ungültiges Passwort-Format.' });
        }
        const finalHash = hashPasswordServer(clientDigest);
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

            // Ohne SMTP dürfen bestehende (auch unbestätigte) Konten nicht überschrieben oder direkt freigeschaltet werden
            if (!smtpConfigured) {
                const verifiedMatch = verifyPasswordServer({ password, passHash }, existing.passHash);
                if (!verifiedMatch.valid) {
                    return res.status(409).json({
                        error: 'Ein Account mit dieser E-Mail existiert bereits.'
                    });
                }
                return res.status(409).json({
                    error: 'Dieses Konto wurde noch nicht bestätigt. Bitte E-Mail-Bestätigung (SMTP) aktivieren oder den Support kontaktieren.'
                });
            }

            if (isMasterEmail(cleanEmail)) {
                const verifiedMaster = verifyPasswordServer({ password, passHash }, existing.passHash);
                if (!verifiedMaster.valid) {
                    return res.status(409).json({ error: 'Ein Account mit dieser E-Mail existiert bereits.' });
                }
                const verifiedResumed = await markEmailVerified(cleanEmail);
                if (clientIp) {
                    try { await updateUserLastIp(cleanEmail, clientIp); } catch (_) {}
                }
                const sessionToken = signSessionToken({ email: cleanEmail, role: verifiedResumed?.role || 'user' });
                setSessionCookie(req, res, sessionToken);
                broadcastGlobalAveragesUpdate();
                return res.status(200).json({
                    success: true,
                    resumed: true,
                    needsVerification: false,
                    mailSent: true,
                    sessionToken,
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
                mailError = (mailResult && (mailResult.reason || mailResult.error || mailResult.message)) || 'SMTP send failed';
                console.warn('[VERIFY] Mail-Versand fehlgeschlagen, Account bleibt bestehen:', mailError);
            }
        }

        let sessionToken;
        if (emailVerified) {
            sessionToken = signSessionToken({ email: cleanEmail, role });
            setSessionCookie(req, res, sessionToken);
        }

        broadcastGlobalAveragesUpdate();
        res.status(201).json({
            success: true,
            needsVerification: !emailVerified,
            mailSent: emailVerified ? true : mailSent,
            mailError: mailSent || emailVerified ? undefined : mailError,
            sessionToken,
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
        const { email, code } = req.body || {};
        if (!email || !code) {
            return res.status(400).json({ error: 'E-Mail und Bestätigungscode erforderlich.' });
        }
        const cleanEmail = String(email).trim().toLowerCase();
        const cleanCode = String(code).trim();
        const user = await getUserByEmail(cleanEmail);
        if (!user) {
            return res.status(404).json({ error: 'Benutzerkonto nicht gefunden.' });
        }
        if (user.emailVerified) {
            return res.json({ success: true, alreadyVerified: true, user: stripSensitiveUserFields(user) });
        }
        const expected = String(user.verificationCode || '').trim();
        const expires = user.verificationExpires ? new Date(user.verificationExpires).getTime() : 0;
        if ((Number(user.verificationAttempts) || 0) >= 5) {
            return res.status(429).json({ error: 'Zu viele Fehlversuche. Bitte Code erneut anfordern.' });
        }
        if (expires && Date.now() > expires) {
            return res.status(400).json({ error: 'Bestätigungscode abgelaufen. Bitte neu anfordern.' });
        }
        if (!expected || !timingSafeHexEqual(cleanCode, expected)) {
            const attempts = await incrementVerificationAttempts(cleanEmail);
            if (attempts >= 5) {
                return res.status(429).json({ error: 'Zu viele Fehlversuche. Bitte Code erneut anfordern.' });
            }
            return res.status(400).json({ error: 'Ungültiger Bestätigungscode.' });
        }
        const verifiedUser = await markEmailVerified(cleanEmail);
        const sessionToken = signSessionToken({ email: cleanEmail, role: verifiedUser?.role || 'user' });
        setSessionCookie(req, res, sessionToken);
        broadcastGlobalAveragesUpdate();
        res.json({
            success: true,
            sessionToken,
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
        let matchedUpgrade = false;
        const hashMatches = (u) => {
            const check = verifyPasswordServer({ password, passHash }, u.passHash);
            if (check.valid && check.needsUpgrade) matchedUpgrade = true;
            return check.valid;
        };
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

        // Legacy SHA-256 Passwort-Hashes bei erfolgreichem Login automatisch auf scrypt upgraden
        if (matchedUpgrade || (user.passHash && !String(user.passHash).startsWith('scrypt$'))) {
            try {
                const digest = normalizeClientPassDigest({ password, passHash });
                if (digest) {
                    const upgraded = hashPasswordServer(digest);
                    await updateUserPassword(cleanEmail, upgraded);
                    user.passHash = upgraded;
                }
            } catch (_) {}
        }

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

        const sessionToken = signSessionToken({ email: cleanEmail, role: user.role || 'user' });
        setSessionCookie(req, res, sessionToken);
        broadcastGlobalAveragesUpdate();
        res.json({ success: true, sessionToken, user: stripSensitiveUserFields(user) });
    } catch (err) {
        console.error('Login-Fehler:', err);
        res.status(500).json({ error: 'Interner Serverfehler beim Login.' });
    }
});

app.post('/api/auth/change-password', requireAuth, async (req, res) => {
    try {
        const { email, currentPasswordHash, newPasswordHash } = req.body || {};
        const cleanEmail = String(email || req.authUser.email).trim().toLowerCase();
        if (cleanEmail !== req.authUser.email) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        const currHash = String(currentPasswordHash || '').trim();
        const nextHash = String(newPasswordHash || '').trim();

        if (!cleanEmail || !currHash || !nextHash) {
            return res.status(400).json({ error: 'Bitte E-Mail sowie aktuelles und neues Passwort angeben.' });
        }
        if (!/^[a-f0-9]{64}$/i.test(nextHash)) {
            return res.status(400).json({ error: 'Ungültiges Passwort-Format.' });
        }

        const user = req.authDbUser;
        if (!verifyPasswordServer({ passHash: currHash }, user.passHash).valid) {
            return res.status(401).json({ error: 'Das aktuelle Passwort ist falsch.' });
        }

        if (verifyPasswordServer({ passHash: nextHash }, user.passHash).valid) {
            return res.status(400).json({ error: 'Das neue Passwort darf nicht dem aktuellen Passwort entsprechen.' });
        }

        await updateUserPassword(cleanEmail, hashPasswordServer(nextHash));
        res.json({ success: true });
    } catch (err) {
        console.error('Passwort-Änderungs-Fehler:', err);
        res.status(500).json({ error: 'Interner Serverfehler beim Ändern des Passworts.' });
    }
});

// Rate-Limiting für Passwort-Reset (In-Memory mit automatischer Bereinigung)
const resetRateByEmail = new Map(); // email -> lastRequestMs
const resetRateByIp = new Map();    // ip -> [timestampsMs]

function pruneResetRateMaps(now = Date.now()) {
    for (const [k, ts] of resetRateByEmail.entries()) {
        if (now - ts >= 60 * 1000) resetRateByEmail.delete(k);
    }
    for (const [k, list] of resetRateByIp.entries()) {
        const recent = (Array.isArray(list) ? list : []).filter(ts => now - ts < 15 * 60 * 1000);
        if (recent.length === 0) resetRateByIp.delete(k);
        else resetRateByIp.set(k, recent);
    }
}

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
        if (resetRateByEmail.size > 500 || resetRateByIp.size > 500) {
            pruneResetRateMaps(now);
        }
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

        if (user.passHash && verifyPasswordServer({ passHash: nextHash }, user.passHash).valid) {
            return res.status(400).json({ error: 'Das neue Passwort darf nicht dem aktuellen Passwort entsprechen.' });
        }

        await completePasswordReset(cleanEmail, hashPasswordServer(nextHash));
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

function isAdventSeason(dayKey) {
    // Jedes Jahr an allen 4 Adventssonntagen aktiv (nicht an Werktagen)
    return isAdventSunday(dayKey);
}

app.get('/api/user/advent-status', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const user = req.authDbUser;
        const dayKey = getAdventDayKey();
        const active = isAdventSeason(dayKey);
        const claimed = String(user.adventClaimDate || '').trim() === dayKey;
        res.json({
            active,
            dayKey,
            claimed,
            xpReward: 20,
            coinReward: 15,
            sundayIndex: getAdventSundayIndex(dayKey),
            adventClaimDate: user.adventClaimDate || ''
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/user/advent-claim', requireAuth, async (req, res) => {
    try {
        const email = String((req.body && req.body.email) || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const dayKey = getAdventDayKey();
        if (!isAdventSeason(dayKey)) {
            return res.status(400).json({ error: 'Nur an Adventssonntagen verfügbar.', active: false });
        }
        const result = await claimAdventReward(email, dayKey);
        if (!result.ok) {
            if (result.error === 'already_claimed') {
                return res.json({
                    success: false,
                    alreadyClaimed: true,
                    xp: result.xp,
                    coins: result.coins,
                    dayKey
                });
            }
            return res.status(400).json({ error: result.error || 'Claim fehlgeschlagen.' });
        }
        broadcastGlobalAveragesUpdate();
        emitToUser(email, 'user:profile_updated', {
            email,
            xp: result.xp,
            coins: result.coins,
            monthlyCoins: result.monthlyCoins,
            monthlyCoinsMonth: result.monthlyCoinsMonth
        });
        res.json({
            success: true,
            xpGain: result.xpGain,
            coinGain: result.coinGain,
            xp: result.xp,
            coins: result.coins,
            monthlyCoins: result.monthlyCoins,
            monthlyCoinsMonth: result.monthlyCoinsMonth,
            dayKey,
            sundayIndex: getAdventSundayIndex(dayKey)
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Heiligabend Special (jedes Jahr am 24.12. Europe/Berlin) ---
app.get('/api/user/heiligabend-status', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const user = req.authDbUser;
        const dayKey = getAdventDayKey();
        const active = isHeiligabendSpecial(dayKey);
        const claimed = active && String(user.heiligabendClaimDate || '').trim() === dayKey;
        res.json({
            active,
            dayKey,
            claimed,
            xpReward: 150,
            coinReward: 100,
            jokerSkipReward: 1,
            jokerForceReward: 1,
            badge: getHeiligabendBadgeId(dayKey),
            heiligabendClaimDate: user.heiligabendClaimDate || ''
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/user/heiligabend-claim', requireAuth, async (req, res) => {
    try {
        const email = String((req.body && req.body.email) || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const dayKey = getAdventDayKey();
        if (!isHeiligabendSpecial(dayKey)) {
            return res.status(400).json({ error: 'Nur am 24.12. verfügbar.', active: false });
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
        broadcastGlobalAveragesUpdate();
        emitToUser(email, 'user:profile_updated', {
            email,
            xp: result.xp,
            coins: result.coins,
            monthlyCoins: result.monthlyCoins,
            monthlyCoinsMonth: result.monthlyCoinsMonth,
            jokerSkip: result.jokerSkip,
            jokerForce: result.jokerForce,
            badges: result.badges
        });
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

// --- Einmaliges Geburtsdatum & jährliches Geburtstagsgeschenk ---
app.post('/api/user/set-birthday', requireAuth, async (req, res) => {
    try {
        const email = String((req.body && req.body.email) || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const birthDate = String((req.body && req.body.birthDate) || '').trim();
        const dayKey = getAdventDayKey();
        if (!isValidBirthDateString(birthDate, dayKey)) {
            return res.status(400).json({ error: 'Bitte gib ein gültiges Geburtsdatum ein.' });
        }
        const result = await setUserBirthDateOnce(email, birthDate, dayKey);
        if (!result.ok) {
            if (result.error === 'already_set') {
                return res.status(409).json({
                    error: 'Dein Geburtsdatum wurde bereits gespeichert und kann nicht mehr geändert werden.',
                    alreadySet: true,
                    birthDate: result.birthDate
                });
            }
            return res.status(400).json({ error: 'Geburtsdatum konnte nicht gespeichert werden.' });
        }
        emitToUser(email, 'user:profile_updated', {
            email,
            birthDate: result.birthDate
        });
        const year = dayKey.slice(0, 4);
        const isBirthday = isBirthdayToday(result.birthDate, dayKey);
        const claimed = Boolean(isBirthday && String((req.authDbUser && req.authDbUser.birthdayClaimYear) || '').trim() === year);
        res.json({
            success: true,
            birthDate: result.birthDate,
            isBirthday,
            claimed,
            year
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/user/birthday-status', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const user = req.authDbUser || {};
        const dayKey = getAdventDayKey();
        const year = dayKey.slice(0, 4);
        const birthDate = String(user.birthDate || '').trim();
        const isBirthday = Boolean(birthDate && isBirthdayToday(birthDate, dayKey));
        const claimed = isBirthday && String(user.birthdayClaimYear || '').trim() === year;
        res.json({
            birthDate,
            locked: Boolean(birthDate),
            isBirthday,
            claimed,
            year,
            dayKey,
            xpReward: 150,
            coinReward: 100,
            jokerSkipReward: 1,
            jokerForceReward: 1,
            badge: getBirthdayBadgeId(dayKey),
            birthdayClaimYear: user.birthdayClaimYear || ''
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/user/birthday-claim', requireAuth, async (req, res) => {
    try {
        const email = String((req.body && req.body.email) || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const dayKey = getAdventDayKey();
        const result = await claimBirthdayReward(email, dayKey);
        if (!result.ok) {
            if (result.error === 'already_claimed') {
                return res.json({
                    success: false,
                    alreadyClaimed: true,
                    xp: result.xp,
                    coins: result.coins,
                    jokerSkip: result.jokerSkip,
                    jokerForce: result.jokerForce,
                    year: dayKey.slice(0, 4)
                });
            }
            if (result.error === 'not_birthday') {
                return res.status(400).json({ error: 'Dein Geburtstagsgeschenk ist nur an deinem Geburtstag verfügbar.' });
            }
            if (result.error === 'no_birthdate') {
                return res.status(400).json({ error: 'Bitte trage zuerst dein Geburtsdatum im Profil ein.' });
            }
            return res.status(400).json({ error: result.error || 'Claim fehlgeschlagen.' });
        }
        broadcastGlobalAveragesUpdate();
        emitToUser(email, 'user:profile_updated', {
            email,
            xp: result.xp,
            coins: result.coins,
            monthlyCoins: result.monthlyCoins,
            monthlyCoinsMonth: result.monthlyCoinsMonth,
            jokerSkip: result.jokerSkip,
            jokerForce: result.jokerForce,
            badges: result.badges
        });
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
            year: result.birthdayClaimYear
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Monats- & Jahresrückblick (jeweils einmalig beim ersten Login ab dem 1. des Monats bzw. ab 1.1.) ---
app.get('/api/user/recap-status', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const user = req.authDbUser;

        const parts = getBerlinDateParts();
        let createdDate = user.createdAt ? new Date(user.createdAt) : null;
        if (!createdDate || Number.isNaN(createdDate.getTime())) {
            createdDate = new Date();
        }
        const createdParts = getBerlinDateParts(createdDate);

        const targetYearKey = parts.prevYearKey;
        const canShowPrevYear = createdParts.yearKey <= targetYearKey;
        const shouldShowYearly = canShowPrevYear && String(user.lastYearlyRecapSeen || '').trim() !== targetYearKey;

        const targetMonthKey = parts.prevMonthKey;
        const canShowPrevMonth = createdParts.monthKey <= targetMonthKey;
        const shouldShowMonthly = canShowPrevMonth && String(user.lastMonthlyRecapSeen || '').trim() !== targetMonthKey;

        res.json({
            todayDayKey: parts.dayKey,
            currentMonthKey: parts.monthKey,
            currentYearKey: parts.yearKey,
            prevMonthKey: parts.prevMonthKey,
            prevYearKey: parts.prevYearKey,
            targetMonthKey,
            targetYearKey,
            shouldShowMonthly,
            shouldShowYearly,
            lastMonthlyRecapSeen: user.lastMonthlyRecapSeen || '',
            lastYearlyRecapSeen: user.lastYearlyRecapSeen || ''
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/user/recap', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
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

app.post('/api/user/recap/seen', requireAuth, async (req, res) => {
    try {
        const email = String((req.body && req.body.email) || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const type = (req.body && req.body.type) === 'year' ? 'year' : 'month';
        const periodKey = String((req.body && req.body.periodKey) || '').trim();
        if (!periodKey) return res.status(400).json({ error: 'Zeitraum erforderlich.' });
        await markRecapSeen(email, type, periodKey);
        res.json({ success: true, type, periodKey });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/user/track-ip', requireAuth, async (req, res) => {
    try {
        const email = String((req.body && req.body.email) || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const user = req.authDbUser;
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

app.get('/api/user/profile', requireAuth, async (req, res) => {
    try {
        const targetEmail = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (!targetEmail) return res.status(400).json({ error: 'E-Mail erforderlich.' });
        const rawUser = targetEmail === req.authUser.email ? req.authDbUser : await getUserByEmail(targetEmail);
        if (!rawUser) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        const user = { ...rawUser };
        const clean = String(user.email || '').trim().toLowerCase();
        const isSelf = clean === req.authUser.email;
        const liveOnline = hasLiveSocket(clean);
        const storedStatus = normalizePresenceStatus(user.presenceStatus);
        const effectiveStatus = !liveOnline ? 'offline' : storedStatus;
        user.isOnline = liveOnline && effectiveStatus !== 'offline';
        // Eigenes Profil liefert den gespeicherten Presence-Wunsch, damit ein Reload vor Socket-Connect ihn nicht mit "offline" überschreibt
        user.presenceStatus = isSelf ? storedStatus : effectiveStatus;
        user.effectivePresenceStatus = effectiveStatus;

        const isPrivileged = isAdminOrMaster(req.authDbUser.role, req.authUser.email);
        res.json((isSelf || isPrivileged) ? stripSensitiveUserFields(user) : toPublicProfileFields(user));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Atomares Tracking der Runden-/Lobby-Spielzeit (inkl. sendBeacon/keepalive)
app.post('/api/user/record-playtime', requireAuth, async (req, res) => {
    try {
        let body = req.body;
        if (typeof body === 'string') {
            try { body = JSON.parse(body); } catch (_) { body = {}; }
        }
        const email = String((body && body.email) || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const elapsedSeconds = Number(body && body.elapsedSeconds);
        if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 1) {
            return res.status(400).json({ error: 'Ungültige Spielzeitdaten.' });
        }
        const result = await recordUserPlayTime(email, elapsedSeconds);
        if (!result.ok) {
            const status = result.error === 'not_found' ? 404 : 400;
            return res.status(status).json({ error: result.error || 'Speichern fehlgeschlagen.' });
        }
        if (body && (body.mode === 'kids' || body.mode === 'party' || body.mode === 'party_wild' || body.mode === 'xmas_adult' || body.mode === 'silvester_kids' || body.mode === 'silvester_adult' || body.mode === 'halloween' || body.mode === 'valentine')) {
            const norm = normalizeLobbyMode(body.mode);
            const normalizedUsageMode = (norm === 'kids' || norm === 'party_wild' || norm === 'xmas_adult' || norm === 'silvester_kids' || norm === 'silvester_adult' || norm === 'halloween' || norm === 'valentine')
                ? norm
                : 'party';
            await recordDailyModeUsage(normalizedUsageMode).catch(() => {});
        }
        broadcastGlobalAveragesUpdate();
        emitToUser(email, 'user:profile_updated', {
            email,
            totalPlaySeconds: result.totalPlaySeconds,
            playSessionCount: result.playSessionCount
        });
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
app.post('/api/user/offline', requireAuth, async (req, res) => {
    try {
        let email = req.authUser.email;
        let socketId = '';
        if (typeof req.body === 'string') {
            try {
                const parsed = JSON.parse(req.body);
                if (parsed.email) email = String(parsed.email).trim().toLowerCase();
                socketId = parsed.socketId || '';
            } catch (_) {}
        } else if (req.body && typeof req.body === 'object') {
            if (req.body.email) email = String(req.body.email).trim().toLowerCase();
            socketId = req.body.socketId || '';
        }
        if (email !== req.authUser.email) {
            return res.status(403).json({ error: 'Zugriff verweigert.' });
        }
        const clean = req.authUser.email;
        const cleanSocketId = String(socketId || '').trim();
        const sockets = userSockets.get(clean);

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

        if (userSockets.has(clean) && userSockets.get(clean).size > 0) {
            return res.json({ success: true, stillOnline: true });
        }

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
        broadcastLiveStatsUpdate();
        res.json({ success: true });
    } catch (_) {
        res.status(200).json({ success: false });
    }
});

app.put('/api/user/profile', requireAuth, async (req, res) => {
    try {
        const { email, ...rawBody } = req.body || {};
        const cleanEmail = String(email || req.authUser.email).trim().toLowerCase();
        if (cleanEmail !== req.authUser.email) {
            return res.status(403).json({ error: 'Du kannst nur dein eigenes Profil bearbeiten.' });
        }
        // Privilegierte und serververwaltete Felder strikt verwerfen
        const disallowedKeys = new Set([
            'role', 'passHash', 'pass', 'banned', 'banReason', 'bannedAt', 'bannedBy',
            'warnCount', 'warnNotes', 'emailVerified', 'verificationCode', 'verificationExpires',
            'verificationAttempts', 'resetCode', 'resetExpires', 'resetAttempts',
            'friendsToAdd', 'friendsToRemove', 'friends', 'lastIp', 'adventClaimDate', 'heiligabendClaimDate',
            'birthDate', 'birthdayClaimYear',
            'createdAt', 'updatedAt', 'lastActive', 'lastMonthlyRecapSeen', 'lastYearlyRecapSeen',
            'isOnline', 'presenceStatus',
            'eliminationWins', 'eliminationPlayed', 'leaksTriggered', 'investigatorPoints',
            'roundsSurvived', 'challengesCompleted', 'seasonKey', 'seasonXp',
            'seasonClaimedTiers', 'challengeProgress', 'tempBadges', 'claimedAchievements'
        ]);
        const evSettings = await getAdminEventSettings();
        const xpMaxInc = evSettings.doubleXpEnabled ? 300 : 150;
        const coinMaxInc = evSettings.doubleCoinsEnabled ? 100 : 50;
        // Realistische Obergrenzen & maximale Zuwächse pro Request gegen Manipulation
        const numericRules = {
            xp: { max: 500000, maxInc: xpMaxInc },
            coins: { max: 100000, maxInc: coinMaxInc },
            monthlyCoins: { max: 100000, maxInc: coinMaxInc },
            bestMonthlyCoins: { max: 100000, maxInc: coinMaxInc },
            streak: { max: 3650, maxInc: 5 },
            gameStreak: { max: 10000, maxInc: 10 },
            truthCount: { max: 100000, maxInc: 20 },
            dareCount: { max: 100000, maxInc: 20 },
            jokerSkip: { max: 500, maxInc: 10 },
            jokerForce: { max: 500, maxInc: 10 },
            jokersUsedSkip: { max: 100000, maxInc: 10 },
            jokersUsedForce: { max: 100000, maxInc: 10 },
            totalPlaySeconds: { max: 100000000, maxInc: 3600 },
            playSessionCount: { max: 1000000, maxInc: 10 }
        };
        const currentDbUser = req.authDbUser || {};
        const isPrivileged = isAdminOrMaster(currentDbUser.role, cleanEmail);
        const safePatch = {};
        for (const [k, v] of Object.entries(rawBody)) {
            if (disallowedKeys.has(k) || v === undefined) continue;
            if (Object.prototype.hasOwnProperty.call(numericRules, k)) {
                const n = Number(v);
                if (!Number.isFinite(n)) continue;
                const rule = numericRules[k];
                const floored = Math.max(0, Math.floor(n));
                if (isPrivileged) {
                    safePatch[k] = Math.min(rule.max, floored);
                } else {
                    const currentVal = Math.max(0, Math.floor(Number(currentDbUser[k]) || 0));
                    const maxAllowed = Math.min(rule.max, currentVal + rule.maxInc);
                    safePatch[k] = Math.min(maxAllowed, floored);
                }
            } else {
                safePatch[k] = v;
            }
        }
        // bestMonthlyCoins darf den legitimen aktuellen Monatsstand nicht unterschreiten
        if (Object.prototype.hasOwnProperty.call(safePatch, 'monthlyCoins') && Object.prototype.hasOwnProperty.call(safePatch, 'bestMonthlyCoins')) {
            safePatch.bestMonthlyCoins = Math.max(safePatch.bestMonthlyCoins, safePatch.monthlyCoins);
        }
        const updated = await updateUserProfile(cleanEmail, safePatch);
        const cleanUser = stripSensitiveUserFields(updated);
        broadcastGlobalAveragesUpdate();
        emitToUser(cleanEmail, 'user:profile_updated', cleanUser);
        res.json({ success: true, user: cleanUser, needsVerification: updated && !updated.emailVerified });
    } catch (err) {
        console.error('Update-Fehler:', err);
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/users/online', requireAuth, async (req, res) => {
    try {
        const onlineEmails = Array.from(userSockets.keys());
        const users = [];
        for (const email of onlineEmails) {
            if (!hasLiveSocket(email)) continue;
            const u = await getUserByEmail(email);
            if (u && (!u.banned || isMasterEmail(u.email))) {
                const status = normalizePresenceStatus(u.presenceStatus);
                // Manuell offline: nicht in der Online-Liste
                if (status === 'offline') continue;
                const liveLobby = findLiveLobbyForUser(email) || u.currentLobby || '';
                users.push({
                    ...toPublicProfileFields(u),
                    isOnline: true,
                    presenceStatus: status,
                    currentLobby: liveLobby
                });
            }
        }
        res.json({ online: users.map(u => u.email), users });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/users/search', requireAuth, async (req, res) => {
    try {
        const q = req.query.q || '';
        const users = await searchUsers(q);
        // Live Online-Status + Presence verknüpfen
        const enriched = users.map(u => {
            const live = hasLiveSocket(u.email);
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

// Rangliste (Coins / Monats-Coins / XP / Ermittler) – für alle eingeloggten Nutzer
app.get('/api/leaderboard', requireAuth, async (req, res) => {
    try {
        const users = await getLeaderboardUsers();
        res.json(users);
    } catch (err) {
        console.error('Leaderboard-Fehler:', err);
        res.status(500).json({ error: err.message });
    }
});

// 1b. Progression: Season Pass, Challenges, Temp-Badges, Ausscheidungs-Modus & Ermittler-Ranking
app.get('/api/progression/state', requireAuth, async (req, res) => {
    try {
        const state = await getUserProgressionState(req.authUser.email);
        if (!state.ok) return res.status(404).json({ error: state.error || 'not_found' });
        res.json(state);
    } catch (err) {
        console.error('Progression-State-Fehler:', err);
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/user/best-monthly-ranks', requireAuth, async (req, res) => {
    try {
        const result = await getUserBestMonthlyRanks(req.authUser.email);
        if (!result.ok) return res.status(400).json({ error: result.error || 'failed' });
        res.json(result);
    } catch (err) {
        console.error('Best-Monthly-Ranks-Fehler:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/progression/event', requireAuth, async (req, res) => {
    try {
        const { event, delta } = req.body || {};
        const result = await recordProgressionEvent(req.authUser.email, event, delta);
        if (!result.ok) return res.status(400).json({ error: result.error || 'invalid_event' });
        res.json(result);
    } catch (err) {
        console.error('Progression-Event-Fehler:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/progression/season/claim', requireAuth, async (req, res) => {
    try {
        const { tier } = req.body || {};
        const result = await claimSeasonTierReward(req.authUser.email, tier);
        if (!result.ok) return res.status(400).json({ error: result.error || 'claim_failed' });
        const cleanUser = stripSensitiveUserFields(result.user);
        emitToUser(req.authUser.email, 'user:profile_updated', cleanUser);
        res.json({ success: true, reward: result.reward, user: cleanUser });
    } catch (err) {
        console.error('Season-Claim-Fehler:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/progression/challenge/claim', requireAuth, async (req, res) => {
    try {
        const { scope, challengeId } = req.body || {};
        const result = await claimChallengeReward(req.authUser.email, scope, challengeId);
        if (!result.ok) return res.status(400).json({ error: result.error || 'claim_failed' });
        const cleanUser = stripSensitiveUserFields(result.user);
        emitToUser(req.authUser.email, 'user:profile_updated', cleanUser);
        res.json({ success: true, reward: result.reward, user: cleanUser });
    } catch (err) {
        console.error('Challenge-Claim-Fehler:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/progression/achievement/claim', requireAuth, async (req, res) => {
    try {
        const { achievementId } = req.body || {};
        const result = await claimAchievementReward(req.authUser.email, achievementId);
        if (!result.ok) return res.status(400).json({ error: result.error || 'claim_failed' });
        const cleanUser = stripSensitiveUserFields(result.user);
        emitToUser(req.authUser.email, 'user:profile_updated', cleanUser);
        res.json({ success: true, reward: result.reward, user: cleanUser });
    } catch (err) {
        console.error('Achievement-Claim-Fehler:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/progression/elimination-result', requireAuth, async (req, res) => {
    try {
        const { won, leaked, survived, playersCount } = req.body || {};
        const result = await recordEliminationRoundResult(req.authUser.email, {
            won: Boolean(won),
            leaked: Boolean(leaked),
            survived: Boolean(survived),
            playersCount: Number(playersCount) || 2
        });
        if (!result.ok) return res.status(400).json({ error: result.error || 'failed' });
        const cleanUser = stripSensitiveUserFields(result.user);
        emitToUser(req.authUser.email, 'user:profile_updated', cleanUser);
        res.json({ success: true, rewards: result.rewards, user: cleanUser });
    } catch (err) {
        console.error('Elimination-Result-Fehler:', err);
        res.status(500).json({ error: err.message });
    }
});

// 2. Freunde & Social
app.get('/api/social/friends', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const friends = await getFriends(email);
        const enriched = friends.map(f => {
            const live = hasLiveSocket(f.email);
            const stored = normalizePresenceStatus(f.presenceStatus);
            const effective = !live ? 'offline' : stored;
            const liveLobby = effective !== 'offline' ? (findLiveLobbyForUser(f.email) || f.currentLobby || '') : '';
            return {
                ...f,
                isOnline: effective !== 'offline',
                presenceStatus: effective,
                currentLobby: liveLobby
            };
        });
        res.json(enriched);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/social/requests', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const requests = await getFriendRequests(email);
        res.json(requests);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/social/friend-request', requireAuth, async (req, res) => {
    try {
        const { fromEmail, fromName, toEmail } = req.body || {};
        const cleanFrom = String(fromEmail || req.authUser.email).trim().toLowerCase();
        if (cleanFrom !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        if (!toEmail) return res.status(400).json({ error: 'Parameter unvollständig.' });
        const result = await createFriendRequest(cleanFrom, fromName || req.authDbUser.name || '', toEmail);
        if (!result) return res.status(400).json({ error: 'Anfrage nicht möglich.' });
        if (result.alreadyFriends) return res.json({ alreadyFriends: true });

        // Sofortige Socket-Benachrichtigung an den Empfänger
        emitToUser(toEmail, 'social:friend_request_received', result);

        // Web Push an Empfänger senden, falls nicht aktiv im Vordergrund der App
        if (!isUserActiveInApp(toEmail)) {
            sendWebPushNotification(toEmail, {
                title: '👥 Neue Freundschaftsanfrage',
                body: `${fromName || req.authDbUser.name || 'Ein Spieler'} möchte dich als Freund hinzufügen.`,
                icon: './icon-192.png',
                badge: './favicon-48.png',
                tag: `friend-req-${result.id || cleanFrom}`,
                data: {
                    url: './',
                    type: 'friend_request',
                    fromEmail: cleanFrom,
                    fromName: fromName || req.authDbUser.name || ''
                }
            }).catch(() => {});
        }

        res.json({ success: true, request: result });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/social/accept-request', requireAuth, async (req, res) => {
    try {
        const { reqId, userEmail, friendEmail } = req.body || {};
        const cleanUser = String(userEmail || req.authUser.email).trim().toLowerCase();
        if (cleanUser !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        if (!friendEmail) return res.status(400).json({ error: 'friendEmail erforderlich.' });
        if (reqId) {
            const reqRow = await dbGet('SELECT fromEmail, toEmail FROM friend_requests WHERE id = ?', [reqId]);
            if (reqRow && String(reqRow.toEmail || '').trim().toLowerCase() !== cleanUser) {
                return res.status(403).json({ error: 'Zugriff verweigert.' });
            }
        }
        await addFriendPair(cleanUser, friendEmail);
        if (reqId) await deleteFriendRequest(reqId);

        // Echtzeit-Update an beide Freunde
        emitToUser(cleanUser, 'social:friends_updated');
        emitToUser(friendEmail, 'social:friends_updated');

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/social/decline-request', requireAuth, async (req, res) => {
    try {
        const { reqId } = req.body || {};
        if (reqId) {
            const reqRow = await dbGet('SELECT fromEmail, toEmail FROM friend_requests WHERE id = ?', [reqId]);
            if (reqRow) {
                const from = String(reqRow.fromEmail || '').trim().toLowerCase();
                const to = String(reqRow.toEmail || '').trim().toLowerCase();
                if (req.authUser.email !== to && req.authUser.email !== from) {
                    return res.status(403).json({ error: 'Zugriff verweigert.' });
                }
                await deleteFriendRequest(reqId);
            }
        }
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/social/remove-friend', requireAuth, async (req, res) => {
    try {
        const { userEmail, friendEmail } = req.body || {};
        const cleanUser = String(userEmail || req.authUser.email).trim().toLowerCase();
        if (cleanUser !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        await removeFriendPair(cleanUser, friendEmail);
        emitToUser(cleanUser, 'social:friends_updated');
        emitToUser(friendEmail, 'social:friends_updated');
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Game Invites
app.get('/api/social/invites', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const invites = await getInvites(email);
        res.json(invites);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/social/invite', requireAuth, async (req, res) => {
    try {
        const { fromEmail, fromName, toEmail, lobbyCode } = req.body || {};
        const cleanFrom = String(fromEmail || req.authUser.email).trim().toLowerCase();
        if (cleanFrom !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        if (!toEmail || !lobbyCode) return res.status(400).json({ error: 'Parameter unvollständig.' });

        const cleanTo = String(toEmail).trim().toLowerCase();
        const target = await getUserByEmail(cleanTo);
        if (!target) return res.status(404).json({ error: 'Zielbenutzer nicht gefunden.' });

        const status = normalizePresenceStatus(target.presenceStatus);
        if (status === 'dnd') {
            return res.status(403).json({
                error: 'Dieser Spieler möchte nicht gestört werden (Bitte nicht stören).'
            });
        }

        const senderName = fromName || req.authDbUser.name || '';
        const inv = await createInvite(cleanFrom, senderName, cleanTo, lobbyCode);

        // 1. Push via WebSocket (Echtzeit-Zustellung falls online)
        emitToUser(cleanTo, 'social:invite_received', inv);

        // 2. Web Push an Empfänger, falls nicht aktiv im Vordergrund der App
        if (!isUserActiveInApp(cleanTo)) {
            sendWebPushNotification(cleanTo, {
                title: 'Lobby-Einladung 🎮',
                body: `${senderName || 'Ein Spieler'} hat dich in die Lobby ${String(lobbyCode).toUpperCase()} eingeladen!`,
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
app.put('/api/user/presence', requireAuth, async (req, res) => {
    try {
        const { email, presenceStatus } = req.body || {};
        const clean = String(email || req.authUser.email).trim().toLowerCase();
        if (clean !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const status = normalizePresenceStatus(presenceStatus);
        const user = await setPresenceStatus(clean, status);
        if (!user) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        const liveOnline = hasLiveSocket(clean);
        // Effektiver Status: ohne Socket immer offline; mit Socket der gewählte Status
        const effective = !liveOnline ? 'offline' : status;
        const isOnline = effective !== 'offline';
        io.emit('social:presence', {
            email: clean,
            isOnline,
            presenceStatus: effective,
            currentLobby: findLiveLobbyForUser(clean) || user.currentLobby || '',
            manual: true
        });
        res.json({ success: true, presenceStatus: status, effectiveStatus: effective, isOnline, user: stripSensitiveUserFields(user) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/social/invite/:id', requireAuth, async (req, res) => {
    try {
        const invRow = await dbGet('SELECT fromEmail, toEmail FROM invites WHERE id = ?', [Number(req.params.id)]);
        if (invRow) {
            const from = String(invRow.fromEmail || '').trim().toLowerCase();
            const to = String(invRow.toEmail || '').trim().toLowerCase();
            if (req.authUser.email !== to && req.authUser.email !== from && !req.authUser.isMaster) {
                return res.status(403).json({ error: 'Zugriff verweigert.' });
            }
            await deleteInvite(req.params.id);
        }
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. Direktnachrichten (1-on-1 Chat)
app.get('/api/dm/history', requireAuth, async (req, res) => {
    try {
        const { me, other, limit } = req.query;
        const cleanMe = String(me || req.authUser.email).trim().toLowerCase();
        if (cleanMe !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        if (!other) return res.status(400).json({ error: 'me und other erforderlich.' });
        const messages = await getDirectMessages(cleanMe, other, parseInt(limit, 10) || 50);
        res.json(messages);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/dm/send', requireAuth, async (req, res) => {
    try {
        const { fromEmail, fromName, toEmail, text } = req.body || {};
        const cleanFrom = String(fromEmail || req.authUser.email).trim().toLowerCase();
        if (cleanFrom !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        if (!toEmail || !text) return res.status(400).json({ error: 'Parameter unvollständig.' });
        const filters = await getContentFilterSettings();
        if (filters.chatFilterEnabled && textContainsProfanity(String(text))) {
            return res.status(400).json({
                blocked: true,
                reason: 'profanity',
                error: 'Nachricht blockiert: Beleidigungen sind nicht erlaubt.'
            });
        }
        const senderName = String(req.authDbUser?.name || req.authUser.email.split('@')[0] || 'Spieler').trim().slice(0, 60);
        const msg = await saveDirectMessage(cleanFrom, senderName, toEmail, text);

        // 1. Sofortige Echtzeit-Auslieferung via WebSocket
        emitToUser(toEmail, 'dm:incoming', msg);
        emitToUser(cleanFrom, 'dm:incoming', msg);

        // 2. Web Push an Empfänger senden (weckt Smartphone im Standby/Hintergrund auf)
        // WICHTIG: Wenn der Empfänger aktuell mit sichtbarer App im Vordergrund aktiv ist, KEIN System-Web-Push!
        // Verhindert auf iOS und Android doppelte Benachrichtigungen (OS-Banner über App-Ansicht).
        const recipientIsActive = isUserActiveInApp(toEmail);
        if (!recipientIsActive) {
            const stickerMatch = String(text || '').trim().match(/^\[\[sticker:([a-z0-9_]+)\]\]$/i);
            const stickerKey = stickerMatch ? stickerMatch[1].toLowerCase() : '';
            const stickerLbl = stickerKey ? (customStickerLabelCache.get(stickerKey) || stickerKey.replace(/_/g, ' ').toUpperCase()) : '';
            const pushBody = stickerMatch
                ? ('🎨 Sticker: ' + stickerLbl)
                : String(text).slice(0, 100);
            sendWebPushNotification(toEmail, {
                title: `💬 ${senderName || 'Neue Nachricht'}`,
                body: pushBody,
                icon: './icon-192.png',
                badge: './favicon-48.png',
                tag: `dm-${cleanFrom}`,
                data: {
                    url: './',
                    fromEmail: cleanFrom,
                    fromName: senderName || 'Spieler'
                }
            }).catch(e => console.warn('Push-Benachrichtigung fehlgeschlagen:', e.message));
        }

        res.json({ success: true, message: msg });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/dm/mark-read', requireAuth, async (req, res) => {
    try {
        const { me, other } = req.body || {};
        const cleanMe = String(me || req.authUser.email).trim().toLowerCase();
        if (cleanMe !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        if (other) await markDirectMessagesRead(cleanMe, other);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/dm/conversations', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const list = await getDmConversations(email);
        const enriched = list.map(c => {
            const live = hasLiveSocket(c.otherEmail);
            const stored = normalizePresenceStatus(c.partnerPresenceStatus);
            const effective = !live ? 'offline' : stored;
            return {
                ...c,
                partnerOnline: effective !== 'offline',
                partnerPresenceStatus: effective
            };
        });
        res.json(enriched);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/dm/unread-count', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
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

app.post('/api/push/subscribe', requireAuth, async (req, res) => {
    try {
        const { email, subscription } = req.body || {};
        const cleanEmail = String(email || req.authUser.email).trim().toLowerCase();
        if (cleanEmail !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        if (!subscription || !subscription.endpoint) {
            return res.status(400).json({ error: 'Ungültige Subscription-Daten.' });
        }
        await savePushSubscription(cleanEmail, subscription);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/push/unsubscribe', requireAuth, async (req, res) => {
    try {
        const { endpoint } = req.body || {};
        if (endpoint) {
            const subRow = await dbGet('SELECT email FROM push_subscriptions WHERE endpoint = ?', [endpoint]);
            if (subRow && String(subRow.email || '').trim().toLowerCase() !== req.authUser.email && !req.authUser.isMaster) {
                return res.status(403).json({ error: 'Zugriff verweigert.' });
            }
            await deletePushSubscription(endpoint);
        }
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. Feedback
app.post('/api/feedback', requireAuth, async (req, res) => {
    try {
        const { email, name, type, text, errorCode, analysis, meta, author } = req.body || {};
        const userClean = String(email || req.authUser.email).trim().toLowerCase();
        if (userClean !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        if (!text) return res.status(400).json({ error: 'E-Mail und Text erforderlich.' });

        let metaObj = {};
        if (typeof meta === 'string') {
            try { metaObj = JSON.parse(meta); } catch (_) {}
        } else if (meta && typeof meta === 'object') {
            metaObj = { ...meta };
        }

        // Kürzliche Serverfehler (letzte 15 Min bzw. passend zur E-Mail) korrelieren und anhängen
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
            userClean,
            name || author || req.authDbUser.name || '',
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
            email: req.authUser?.email || req.body?.email
        });
        res.status(500).json({ error: err.message });
    }
});

// 6. Admin Panel
app.get('/api/admin/status', requireAuth, requireAdmin, async (req, res) => {
    try {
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

app.get('/api/admin/content-filters', requireAuth, requireAdmin, async (req, res) => {
    try {
        const filters = await getContentFilterSettings();
        res.json({ success: true, ...filters });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/admin/content-filters', requireAuth, requireAdmin, async (req, res) => {
    try {
        const body = req.body || {};
        const patch = { updatedBy: req.authUser.email };
        if (typeof body.chatFilterEnabled === 'boolean') {
            patch.chatFilterEnabled = body.chatFilterEnabled;
        }
        if (typeof body.kidsFilterEnabled === 'boolean') {
            patch.kidsFilterEnabled = body.kidsFilterEnabled;
        }
        const updated = await setContentFilterSettings(patch);

        // Alle aktiven Lobbys sofort aktualisieren und synchronisieren
        const filterPayload = {
            chatFilterEnabled: updated.chatFilterEnabled,
            kidsFilterEnabled: updated.kidsFilterEnabled
        };
        for (const [code, lobby] of activeLobbies.entries()) {
            if (!lobby) continue;
            lobby.state = {
                ...(lobby.state || {}),
                ...filterPayload
            };
            lobby.updatedAt = Date.now();
            saveLobbyState(code, lobby.hostEmail, lobby.settings, lobby.state).catch(() => {});
        }
        io.emit('filters:updated', filterPayload);

        res.json({ success: true, ...updated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin/Master-only: Events (2x XP / 2x Coins) & Bewerbungen öffnen/schließen (live ohne Server-Neustart)
app.get('/api/admin/event-settings', requireAuth, requireAdmin, async (req, res) => {
    try {
        const ev = await getAdminEventSettings();
        res.setHeader('Cache-Control', 'no-store');
        res.json({ success: true, ...ev });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/admin/event-settings', requireAuth, requireAdmin, async (req, res) => {
    try {
        const body = req.body || {};
        const patch = { updatedBy: req.authUser.email };
        if (typeof body.doubleXpEnabled === 'boolean') patch.doubleXpEnabled = body.doubleXpEnabled;
        if (typeof body.doubleCoinsEnabled === 'boolean') patch.doubleCoinsEnabled = body.doubleCoinsEnabled;
        if (typeof body.applicationsOpen === 'boolean') patch.applicationsOpen = body.applicationsOpen;
        const updated = await setAdminEventSettings(patch);
        const publicPayload = {
            doubleXpEnabled: updated.doubleXpEnabled,
            doubleCoinsEnabled: updated.doubleCoinsEnabled,
            applicationsOpen: updated.applicationsOpen
        };
        io.emit('events:updated', publicPayload);
        res.json({ success: true, ...updated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin/Master-only: Eigene Chat-Sticker in freien Plätzen verwalten (ohne Server-Neustart)
app.get('/api/admin/stickers', requireAuth, requireAdmin, async (req, res) => {
    try {
        const list = await listCustomStickers(true);
        res.setHeader('Cache-Control', 'no-store');
        res.json({
            success: true,
            slotCount: CUSTOM_STICKER_SLOTS_MAX,
            builtInIds: Array.from(BUILTIN_STICKER_IDS),
            stickers: list
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/admin/stickers', requireAuth, requireAdmin, async (req, res) => {
    try {
        const body = req.body || {};
        const slot = Math.floor(Number(body.slot));
        if (!Number.isFinite(slot) || slot < 1 || slot > CUSTOM_STICKER_SLOTS_MAX) {
            return res.status(400).json({ error: `Ungültiger Platz (1–${CUSTOM_STICKER_SLOTS_MAX}).` });
        }

        const labelDe = String(body.labelDe || body.label || '').trim().slice(0, 40);
        const labelEn = String(body.labelEn || '').trim().slice(0, 40);
        const labelNl = String(body.labelNl || '').trim().slice(0, 40);
        const existingAtSlot = await getCustomStickerBySlot(slot);

        const rawIdInput = String(body.id || '').trim();
        const stickerId = rawIdInput
            ? sanitizeStickerId(rawIdInput, '', slot)
            : (existingAtSlot && !String(body.src || '').trim() ? existingAtSlot.id : sanitizeStickerId('', labelDe, slot));

        if (!STICKER_ID_RE.test(stickerId)) {
            return res.status(400).json({ error: 'Sticker-ID darf nur Kleinbuchstaben, Zahlen und Unterstriche enthalten (2–32 Zeichen).' });
        }
        if (BUILTIN_STICKER_IDS.has(stickerId)) {
            return res.status(409).json({ error: 'Diese Sticker-ID ist bereits durch einen Standard-Sticker belegt.' });
        }

        let cleanSrc = '';
        if (typeof body.src === 'string' && body.src.trim()) {
            const imgCheck = validateStickerDataUri(body.src);
            if (!imgCheck.ok) {
                return res.status(400).json({ error: imgCheck.error });
            }
            cleanSrc = imgCheck.src;
        } else if (existingAtSlot && existingAtSlot.src) {
            cleanSrc = existingAtSlot.src;
        } else {
            return res.status(400).json({ error: 'Bitte wähle ein Sticker-Bild aus.' });
        }

        const finalLabel = labelDe || labelEn || labelNl || stickerId.replace(/_/g, ' ');
        const result = await saveCustomSticker({
            slot,
            id: stickerId,
            label: finalLabel,
            labelDe: finalLabel,
            labelEn: labelEn || finalLabel,
            labelNl: labelNl || finalLabel,
            src: cleanSrc,
            createdBy: req.authUser.email
        });

        if (!result.ok) {
            const msgMap = {
                duplicate_id: 'Diese Sticker-ID wird schon auf einem anderen Platz verwendet.',
                invalid_id: 'Ungültige Sticker-ID.',
                invalid_slot: 'Ungültiger Sticker-Platz.'
            };
            return res.status(result.error === 'duplicate_id' ? 409 : 400).json({
                error: msgMap[result.error] || 'Sticker konnte nicht gespeichert werden.'
            });
        }

        const payload = await broadcastCustomStickersUpdate();
        res.json({
            success: true,
            sticker: result.sticker,
            slotCount: payload.slotCount,
            stickers: await listCustomStickers(true)
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/admin/stickers/:slot', requireAuth, requireAdmin, async (req, res) => {
    try {
        const slot = Math.floor(Number(req.params.slot));
        if (!Number.isFinite(slot) || slot < 1 || slot > CUSTOM_STICKER_SLOTS_MAX) {
            return res.status(400).json({ error: `Ungültiger Platz (1–${CUSTOM_STICKER_SLOTS_MAX}).` });
        }
        const result = await deleteCustomStickerBySlot(slot);
        if (!result.ok) {
            return res.status(result.error === 'not_found' ? 404 : 400).json({
                error: result.error === 'not_found' ? 'Dieser Platz ist bereits leer.' : 'Ungültiger Sticker-Platz.'
            });
        }
        const payload = await broadcastCustomStickersUpdate();
        res.json({
            success: true,
            deleted: result.deleted,
            slotCount: payload.slotCount,
            stickers: await listCustomStickers(true)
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

app.get('/api/global-averages', async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.set('Pragma', 'no-cache');
        res.set('Expires', '0');
        const snapshot = await getOrComputeDailyGlobalAverages();
        res.json(formatGlobalAveragesPayload(snapshot));
    } catch (err) {
        res.status(500).json({ error: 'Statistiken konnten nicht geladen werden.' });
    }
});

// ==============================================================================
// KINDER- & FAMILIENMODUS: LIVE-ÜBERSETZUNG (DE / EN / NL / JA)
// ==============================================================================
const kidsTranslateRateWindows = new Map();
const KIDS_TRANSLATE_RATE_MAX = 100;
const KIDS_TRANSLATE_RATE_WINDOW_MS = 60 * 1000;

function checkKidsTranslateRateLimit(req) {
    const ip = getClientIp(req) || 'unknown';
    const now = Date.now();
    let entry = kidsTranslateRateWindows.get(ip);
    if (!entry || now - entry.windowStart > KIDS_TRANSLATE_RATE_WINDOW_MS) {
        entry = { windowStart: now, count: 0 };
    }
    entry.count += 1;
    kidsTranslateRateWindows.set(ip, entry);
    if (kidsTranslateRateWindows.size > 2000) {
        for (const [k, v] of kidsTranslateRateWindows.entries()) {
            if (now - v.windowStart > KIDS_TRANSLATE_RATE_WINDOW_MS) kidsTranslateRateWindows.delete(k);
        }
    }
    return entry.count <= KIDS_TRANSLATE_RATE_MAX;
}

async function authorizeKidsTranslateRequest(req, res, next) {
    try {
        if (!checkKidsTranslateRateLimit(req)) {
            return res.status(429).json({ ok: false, error: 'Zu viele Übersetzungsanfragen in kurzer Zeit. Bitte warte einen Moment.' });
        }
        const { token } = extractSessionToken(req);
        const payload = token ? verifySessionToken(token) : null;
        if (payload && payload.email) {
            const dbUser = await getUserByEmail(payload.email).catch(() => null);
            if (dbUser && dbUser.banned && !isMasterEmail(dbUser.email)) {
                return res.status(403).json({ ok: false, error: 'Dieses Konto ist gesperrt.' });
            }
            if (dbUser && dbUser.privacyPolicyVersion !== PRIVACY_POLICY_VERSION) {
                return res.status(403).json({
                    ok: false,
                    privacyConsentRequired: true,
                    error: 'Bitte bestätige zuerst die aktuelle Datenschutzerklärung.'
                });
            }
            if (dbUser) {
                req.kidsTranslateUser = dbUser;
            }
        } else if (!verifyCookieCsrf(req)) {
            return res.status(403).json({ ok: false, error: 'Ungültige Anfragequelle.' });
        }

        const body = (req.body && typeof req.body === 'object') ? req.body : {};
        const cleanCode = String(body.lobbyCode || '').trim().toLowerCase();
        if (cleanCode) {
            const lobby = activeLobbies.get(cleanCode);
            if (lobby && getLobbyMode(lobby) !== 'kids') {
                return res.status(400).json({ ok: false, error: 'Die Live-Übersetzung steht nur im Kinder- & Familienmodus zur Verfügung.' });
            }
        }
        if (body.lobbyMode && normalizeLobbyMode(body.lobbyMode) !== 'kids') {
            return res.status(400).json({ ok: false, error: 'Die Live-Übersetzung steht nur im Kinder- & Familienmodus zur Verfügung.' });
        }
        next();
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message || 'Interner Fehler bei der Übersetzungsprüfung.' });
    }
}

app.post('/api/kids-translate', authorizeKidsTranslateRequest, async (req, res) => {
    try {
        const { text, sourceHint } = req.body || {};
        const result = await translateKidsText({ text, sourceHint });
        res.json({ ok: true, ...result });
    } catch (err) {
        const status = Number(err && err.statusCode) || 502;
        res.status(status).json({
            ok: false,
            blocked: Boolean(err && err.blocked),
            reason: (err && err.reason) || '',
            error: (err && err.message) || 'Übersetzung fehlgeschlagen.'
        });
    }
});

app.get('/api/admin/users', requireAuth, requireAdmin, async (req, res) => {
    try {
        const users = await getAllUsers();
        const enriched = users.map(user => {
            const email = String(user.email || '').trim().toLowerCase();
            const liveOnline = hasLiveSocket(email);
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
            delete u.verificationAttempts;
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

app.put('/api/admin/user/role', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { email, role } = req.body || {};
        const cleanRequester = req.authUser.email;
        const cleanEmail = String(email || '').trim().toLowerCase();
        const newRole = String(role || '').trim().toLowerCase();
        // Feste Master-E-Mails dürfen nie geändert werden
        if (isMasterEmail(cleanEmail)) {
            return res.status(403).json({ error: 'Feste Master-Accounts sind unveränderlich.' });
        }
        const requesterIsMaster = req.authUser.isMaster;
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

app.delete('/api/admin/user', requireAuth, async (req, res) => {
    try {
        const cleanRequester = req.authUser.email;
        const cleanTarget = String(req.body?.email || req.query?.email || '').trim().toLowerCase();

        if (!cleanTarget) {
            return res.status(400).json({ error: 'Fehlende Parameter (email).' });
        }

        // Feste Master-Accounts können niemals gelöscht werden (Schutz gegen versehentlichen Lockout)
        if (isMasterEmail(cleanTarget)) {
            return res.status(403).json({ error: 'Feste Master-Accounts können nicht gelöscht werden.' });
        }

        const reqUser = req.authDbUser;
        const reqIsMaster = req.authUser.isMaster;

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
        if (isSelf) {
            clearSessionCookie(req, res);
        }

        broadcastGlobalAveragesUpdate();
        res.json({ success: true, message: 'Konto erfolgreich gelöscht.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// --- Admin: Warn / Ban / Unban ---
app.post('/api/admin/user/warn', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { email, note } = req.body || {};
        const cleanRequester = req.authUser.email;
        const cleanEmail = String(email || '').trim().toLowerCase();
        if (!cleanEmail) {
            return res.status(400).json({ error: 'E-Mail erforderlich.' });
        }
        if (isMasterEmail(cleanEmail)) {
            return res.status(403).json({ error: 'Master-Account kann nicht verwarnt werden.' });
        }
        const target = await getUserByEmail(cleanEmail);
        if (!target) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        const reqIsMaster = req.authUser.isMaster;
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

app.post('/api/admin/user/ban', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { email, reason, banIp: doBanIp } = req.body || {};
        const cleanRequester = req.authUser.email;
        const cleanEmail = String(email || '').trim().toLowerCase();
        if (!cleanEmail) {
            return res.status(400).json({ error: 'E-Mail erforderlich.' });
        }
        if (isMasterEmail(cleanEmail)) {
            return res.status(403).json({ error: 'Master-Account kann nicht gebannt werden.' });
        }
        if (cleanEmail === cleanRequester) {
            return res.status(400).json({ error: 'Du kannst dich nicht selbst bannen.' });
        }
        const target = await getUserByEmail(cleanEmail);
        if (!target) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        const reqIsMaster = req.authUser.isMaster;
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
        broadcastGlobalAveragesUpdate();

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

app.post('/api/admin/user/unban', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { email, unbanIp: doUnbanIp } = req.body || {};
        const cleanEmail = String(email || '').trim().toLowerCase();
        if (!cleanEmail) {
            return res.status(400).json({ error: 'E-Mail erforderlich.' });
        }
        const alsoIp = doUnbanIp !== false;
        const updated = await unbanUser(cleanEmail, alsoIp);
        if (!updated) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
        broadcastGlobalAveragesUpdate();
        res.json({ success: true, user: { email: updated.email, banned: false } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Master-only: XP an einen Benutzer vergeben (positiv oder negativ)
app.post('/api/admin/user/grant-xp', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { email, amount } = req.body || {};
        const cleanEmail = String(email || '').trim().toLowerCase();
        const delta = Math.trunc(Number(amount));
        if (!cleanEmail) {
            return res.status(400).json({ error: 'E-Mail erforderlich.' });
        }
        if (!Number.isFinite(delta) || delta === 0) {
            return res.status(400).json({ error: 'Gültiger XP-Betrag (ungleich 0) erforderlich.' });
        }
        if (Math.abs(delta) > 100000) {
            return res.status(400).json({ error: 'XP-Betrag zu groß (max. ±100000 pro Aktion).' });
        }
        if (!req.authUser.isMaster) {
            return res.status(403).json({ error: 'Nur Master-Accounts dürfen XP vergeben.' });
        }
        const result = await grantUserXp(cleanEmail, delta);
        if (!result.ok) {
            if (result.error === 'not_found') {
                return res.status(404).json({ error: 'Benutzer nicht gefunden.' });
            }
            return res.status(400).json({ error: result.error || 'XP-Vergabe fehlgeschlagen.' });
        }
        broadcastGlobalAveragesUpdate();
        emitToUser(cleanEmail, 'user:profile_updated', { email: cleanEmail, xp: result.xp });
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
app.post('/api/report', requireAuth, async (req, res) => {
    try {
        const { reporter, targetEmail, targetName, reason, details } = req.body || {};
        const cleanReporter = String(reporter || req.authUser.email).trim().toLowerCase();
        if (cleanReporter !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const cleanTarget = String(targetEmail || '').trim().toLowerCase();
        if (!cleanTarget || !reason) {
            return res.status(400).json({ error: 'Reporter, Ziel und Grund erforderlich.' });
        }
        const reporterUser = req.authDbUser;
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
        const verified = verifyPasswordServer({ password, passHash }, user.passHash);
        if (!verified.valid) return res.status(401).json({ error: 'Ungültiges Passwort.' });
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

app.get('/api/admin/reports', requireAuth, requireAdmin, async (req, res) => {
    try {
        const status = req.query.status || 'open';
        const list = await listUserReports(status);
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/admin/reports/resolve', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { id, status } = req.body || {};
        const nextStatus = status || 'resolved';
        const report = await resolveUserReport(id, req.authUser.email, nextStatus);
        if (report && report.reporterEmail && (nextStatus === 'resolved' || nextStatus === 'actioned')) {
            try {
                await recordProgressionEvent(report.reporterEmail, 'report_verified', 1);
            } catch (_) {}
        }
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/appeals', requireAuth, requireAdmin, async (req, res) => {
    try {
        const status = req.query.status || 'open';
        const list = await listBanAppeals(status);
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


app.get('/api/admin/appeals/pending', requireAuth, requireAdmin, async (req, res) => {
    try {
        try { await expireOpenAppeals(); } catch (_) {}
        const list = await listPendingAppealsForVoter(req.authUser.email);
        res.json({
            count: list.length,
            appeals: list,
            voteWindowHours: 24
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/admin/appeals/vote', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { appealId, vote } = req.body || {};
        const cleanRequester = req.authUser.email;
        const role = req.authUser.isMaster ? 'master' : 'admin';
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
app.post('/api/admin/applications', requireAuth, async (req, res) => {
    try {
        const evSettings = await getAdminEventSettings();
        if (!evSettings.applicationsOpen) {
            return res.status(403).json({
                error: 'Bewerbungen sind aktuell geschlossen. Schau später gerne wieder vorbei!',
                code: 'applications_closed'
            });
        }
        const { email, name, answers } = req.body || {};
        const clean = String(email || req.authUser.email).trim().toLowerCase();
        if (clean !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        if (!answers) {
            return res.status(400).json({ error: 'E-Mail und Antworten erforderlich.' });
        }
        const result = await createAdminApplication({
            email: clean,
            name: name || req.authDbUser.name || '',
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
        try {
            const staffRows = await dbAll(
                "SELECT email FROM users WHERE LOWER(role) IN ('admin', 'master') AND (banned IS NULL OR banned = 0)"
            );
            const targetEmails = new Set();
            (staffRows || []).forEach(r => {
                if (r && r.email) targetEmails.add(String(r.email).trim().toLowerCase());
            });
            MASTER_EMAIL_LIST.forEach(em => {
                if (em) targetEmails.add(String(em).trim().toLowerCase());
            });
            const applicantName = String(name || req.authDbUser.name || 'Ein Spieler').trim().slice(0, 60);
            const appId = result.id || (result.application && result.application.id) || '';
            targetEmails.forEach(staffEmail => {
                emitToUser(staffEmail, 'admin:application_new', {
                    id: appId,
                    name: applicantName
                });
                if (!isUserActiveInApp(staffEmail)) {
                    sendWebPushNotification(staffEmail, {
                        title: '📋 Neue Admin-/Moderator-Bewerbung',
                        body: `${applicantName} hat sich beworben. Bitte stimme ab (Frist: 3 Tage).`,
                        icon: './icon-192.png',
                        badge: './favicon-48.png',
                        tag: `wop-admin-app-${appId || 'new'}`,
                        data: {
                            type: 'admin_application',
                            applicationId: appId,
                            url: './'
                        }
                    }).catch(() => {});
                }
            });
        } catch (_) {}
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/applications', requireAuth, requireAdmin, async (req, res) => {
    try {
        const requester = req.authUser.email;
        const status = req.query.status || 'open';
        try { await expireOpenApplications(); } catch (_) {}
        const list = await listAdminApplications(status, requester);
        res.json({ applications: list, voteWindowDays: 3 });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/applications/pending', requireAuth, requireAdmin, async (req, res) => {
    try {
        try { await expireOpenApplications(); } catch (_) {}
        const list = await listPendingApplicationsForVoter(req.authUser.email);
        res.json({
            count: list.length,
            applications: list,
            voteWindowDays: 3
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/admin/applications/vote', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { applicationId, vote } = req.body || {};
        const cleanRequester = req.authUser.email;
        const role = req.authUser.isMaster ? 'master' : 'admin';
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

app.get('/api/admin/ip/:ip', requireAuth, requireAdmin, async (req, res) => {
    try {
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

app.get('/api/ratings/me', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const rated = await hasUserRated(email);
        res.json({ rated, email });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/feedback/my', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const list = await getUserFeedback(email);
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/feedback/notifications', requireAuth, async (req, res) => {
    try {
        const email = String(req.query.email || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const items = await getPendingFeedbackNotifications(email);
        res.json({ items });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/feedback/notifications/ack', requireAuth, async (req, res) => {
    try {
        const email = String((req.body && req.body.email) || req.authUser.email).trim().toLowerCase();
        if (email !== req.authUser.email) return res.status(403).json({ error: 'Zugriff verweigert.' });
        const ids = Array.isArray(req.body && req.body.ids) ? req.body.ids : null;
        await ackFeedbackNotifications(email, ids);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/feedback', requireAuth, requireAdmin, async (req, res) => {
    try {
        const list = await getAllFeedback();
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

async function handleAdminFeedbackStatusUpdate(req, res) {
    try {
        const requester = req.authUser.email;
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

app.patch('/api/admin/feedback/:id/status', requireAuth, requireAdmin, handleAdminFeedbackStatusUpdate);
app.post('/api/admin/feedback/:id/status', requireAuth, requireAdmin, handleAdminFeedbackStatusUpdate);

app.delete('/api/admin/feedback/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
        await deleteFeedback(req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==============================================================================
// SOCKET.IO REALTIME EVENT HANDLERS
// ==============================================================================

function getSocketAuthEmail(socket, explicitToken) {
    if (explicitToken && typeof explicitToken === 'string') {
        const p = verifySessionToken(explicitToken);
        if (p && p.email) {
            socket.data.authEmail = p.email;
            return p.email;
        }
    }
    if (socket.data && socket.data.authEmail) {
        return socket.data.authEmail;
    }
    const authToken = socket.handshake && socket.handshake.auth && socket.handshake.auth.token;
    if (authToken) {
        const p = verifySessionToken(authToken);
        if (p && p.email) {
            socket.data.authEmail = p.email;
            return p.email;
        }
    }
    const cookies = parseCookies(socket.handshake && socket.handshake.headers && socket.handshake.headers.cookie);
    if (cookies[SESSION_COOKIE_NAME]) {
        const p = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
        if (p && p.email) {
            socket.data.authEmail = p.email;
            return p.email;
        }
    }
    return '';
}

io.use((socket, next) => {
    try {
        getSocketAuthEmail(socket);
    } catch (_) {}
    next();
});

io.on('connection', (socket) => {
    try {
        socket.emit('live-stats:updated', { live: computeLiveLobbySnapshot() });
    } catch (_) {}
    broadcastLiveStatsUpdate();

    // 1. Identifikation & Online-Status
    socket.on('auth:identify', async (data) => {
        if (!data) return;
        const verifiedEmail = getSocketAuthEmail(socket, data.token);
        if (!verifiedEmail) return;
        const email = verifiedEmail;
        const dbUser = await getUserByEmail(email).catch(() => null);
        if (dbUser && dbUser.banned && !isMasterEmail(email)) return;

        const name = (dbUser && dbUser.name) || data.name || 'Spieler';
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

        // Gespeicherten Presence-Status autoritativ aus der Datenbank laden (verhindert Überschreiben durch veralteten localStorage)
        const status = dbUser
            ? normalizePresenceStatus(dbUser.presenceStatus)
            : normalizePresenceStatus(data.presenceStatus);

        const isOnlineFlag = status !== 'offline';
        await setOnlineStatus(email, isOnlineFlag, currentLobby, status);
        socket.emit('auth:identified', {
            email,
            isOnline: isOnlineFlag,
            presenceStatus: status,
            currentLobby
        });
        io.emit('social:presence', {
            email,
            isOnline: isOnlineFlag,
            presenceStatus: status,
            currentLobby
        });

        try {
            const filters = await getContentFilterSettings();
            socket.emit('filters:updated', {
                chatFilterEnabled: filters.chatFilterEnabled,
                kidsFilterEnabled: filters.kidsFilterEnabled
            });
        } catch (_) {}

        try {
            const pendingFb = await getPendingFeedbackNotifications(email);
            if (Array.isArray(pendingFb) && pendingFb.length > 0) {
                socket.emit('feedback:pending_notifications', { items: pendingFb });
            }
        } catch (_) {}
        broadcastLiveStatsUpdate();
    });

    // Sauberer Logout auf bestehendem Socket (ohne Socket-Disconnect zu erzwingen)
    socket.on('auth:logout', async () => {
        const userInfo = socketUsers.get(socket.id);
        const email = String((userInfo && userInfo.email) || getSocketAuthEmail(socket) || '').trim().toLowerCase();
        socketUsers.delete(socket.id);
        if (socket.data) socket.data.authEmail = '';
        if (!email) {
            broadcastLiveStatsUpdate();
            return;
        }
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
        broadcastLiveStatsUpdate();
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
            const email = getSocketAuthEmail(socket, data && data.token);
            if (!email) {
                if (typeof callback === 'function') callback({ success: false, error: 'Nicht angemeldet.' });
                return;
            }
            const dbUser = await getUserByEmail(email).catch(() => null);
            if (dbUser && dbUser.banned && !isMasterEmail(email)) {
                if (typeof callback === 'function') callback({ success: false, error: 'Konto gesperrt.' });
                return;
            }
            if (socket.connected) {
                const existingInfo = socketUsers.get(socket.id);
                socketUsers.set(socket.id, {
                    email,
                    name: (existingInfo && existingInfo.name) || (dbUser && dbUser.name) || 'Spieler',
                    isVisible: existingInfo ? existingInfo.isVisible : true
                });
                if (!userSockets.has(email)) {
                    userSockets.set(email, new Set());
                }
                userSockets.get(email).add(socket.id);
                socket.join(`user:${email}`);
            }
            const status = normalizePresenceStatus(data && data.presenceStatus);
            const user = await setPresenceStatus(email, status);
            const liveOnline = hasLiveSocket(email);
            const effective = !liveOnline ? 'offline' : status;
            const isOnline = effective !== 'offline';
            io.emit('social:presence', {
                email,
                isOnline,
                presenceStatus: effective,
                currentLobby: findLiveLobbyForUser(email) || (user && user.currentLobby) || '',
                manual: true
            });
            if (typeof callback === 'function') {
                callback({ success: true, presenceStatus: status, effectiveStatus: effective, isOnline });
            }
        } catch (err) {
            if (typeof callback === 'function') callback({ success: false, error: err.message });
        }
    });

    socket.on('user:heartbeat', async (data) => {
        if (!data) return;
        const email = getSocketAuthEmail(socket, data.token);
        if (!email) return;
        const dbUser = await getUserByEmail(email).catch(() => null);
        if (dbUser && dbUser.banned && !isMasterEmail(email)) return;

        const currentLobby = data.currentLobby || '';
        const isVisible = data.isVisible !== false;
        const hadLiveSocket = hasLiveSocket(email);

        const existing = socketUsers.get(socket.id) || { email, name: (dbUser && dbUser.name) || 'Spieler' };
        existing.name = (dbUser && dbUser.name) || existing.name || 'Spieler';
        existing.isVisible = isVisible;
        socketUsers.set(socket.id, existing);

        if (!userSockets.has(email)) {
            userSockets.set(email, new Set());
        }
        userSockets.get(email).add(socket.id);
        socket.join(`user:${email}`);

        const status = normalizePresenceStatus(dbUser?.presenceStatus);
        const isOnlineFlag = status !== 'offline';
        await setOnlineStatus(email, isOnlineFlag, currentLobby, status);
        if (!hadLiveSocket) {
            socket.emit('auth:identified', {
                email,
                isOnline: isOnlineFlag,
                presenceStatus: status,
                currentLobby
            });
            io.emit('social:presence', {
                email,
                isOnline: isOnlineFlag,
                presenceStatus: status,
                currentLobby
            });
        }
    });

    // 2. Lobbies
    socket.on('lobby:create', async ({ code, settings, hostPlayer, restoring } = {}, callback) => {
        const authEmail = getSocketAuthEmail(socket);
        if (!authEmail) {
            if (typeof callback === 'function') callback({ success: false, error: 'Nicht angemeldet.' });
            return;
        }
        const cleanCode = String(code || '').trim().toLowerCase();
        if (!cleanCode) {
            if (typeof callback === 'function') callback({ success: false, error: 'Lobby-Code erforderlich.' });
            return;
        }
        const roomName = `lobby:${cleanCode}`;

        socket.join(roomName);

        const safeHostPlayer = hostPlayer ? { ...hostPlayer, email: authEmail } : { name: 'Host', email: authEmail };
        const existingLobby = activeLobbies.get(cleanCode);
        const existingHostEmail = String(existingLobby?.hostEmail || '').trim().toLowerCase();
        const shouldPreserveExisting = !!(
            existingLobby &&
            restoring &&
            (!existingHostEmail || authEmail === existingHostEmail)
        );

        let lobbyObj;
        if (shouldPreserveExisting) {
            lobbyObj = existingLobby;
            lobbyObj.hostSocketId = socket.id;
            lobbyObj.hostEmail = authEmail;
            if (settings && typeof settings === 'object' && (!lobbyObj.settings || !lobbyObj.settings.lobbyMode)) {
                const mode = normalizeLobbyMode(settings.lobbyMode);
                lobbyObj.settings = { ...(lobbyObj.settings || {}), ...settings, lobbyMode: mode };
                lobbyObj.state = { ...(lobbyObj.state || {}), lobbyMode: mode };
            }
            if (safeHostPlayer.name) {
                lobbyObj.hostName = safeHostPlayer.name;
                const alreadyInList = (lobbyObj.players || []).some(p =>
                    (p.email && String(p.email).trim().toLowerCase() === authEmail) ||
                    (!p.email && p.name && String(p.name).trim().toLowerCase() === String(safeHostPlayer.name).trim().toLowerCase())
                );
                if (!alreadyInList) {
                    lobbyObj.players = [safeHostPlayer, ...(lobbyObj.players || [])];
                }
            }
            lobbyObj.updatedAt = Date.now();
        } else {
            const normalizedSettings = (settings && typeof settings === 'object') ? { ...settings } : {};
            const initialMode = normalizeLobbyMode(normalizedSettings.lobbyMode);
            normalizedSettings.lobbyMode = initialMode;
            const globalFilters = await getContentFilterSettings().catch(() => ({ chatFilterEnabled: true, kidsFilterEnabled: true }));
            lobbyObj = {
                code: cleanCode,
                hostEmail: authEmail,
                hostName: safeHostPlayer.name || 'Host',
                hostSocketId: socket.id,
                settings: normalizedSettings,
                players: safeHostPlayer ? [safeHostPlayer] : [],
                spectators: [],
                chatMessages: [],
                state: {
                    started: false,
                    gameStarted: false,
                    lobbyMode: initialMode,
                    chatFilterEnabled: globalFilters.chatFilterEnabled,
                    kidsFilterEnabled: globalFilters.kidsFilterEnabled,
                    currentPlayerIndex: 0,
                    currentTask: null,
                    gameState: {}
                },
                updatedAt: Date.now()
            };
            activeLobbies.set(cleanCode, lobbyObj);
            await saveLobbyState(cleanCode, lobbyObj.hostEmail, lobbyObj.settings, lobbyObj.state);
            await recordDailyModeUsage(initialMode).catch(() => {});
            broadcastGlobalAveragesUpdate();
        }

        await setUserCurrentLobby(authEmail, cleanCode).catch(() => {});
        const dbHost = await getUserByEmail(authEmail).catch(() => null);
        const hostStatus = normalizePresenceStatus(dbHost?.presenceStatus);
        io.emit('social:presence', {
            email: authEmail,
            isOnline: hostStatus !== 'offline',
            presenceStatus: hostStatus,
            currentLobby: cleanCode
        });

        broadcastLiveStatsUpdate();
        if (typeof callback === 'function') {
            callback({ success: true, code: cleanCode, lobby: lobbyObj });
        }
    });

    socket.on('lobby:join', async ({ code, player, isSpectator } = {}, callback) => {
        const authEmail = getSocketAuthEmail(socket);
        if (!authEmail) {
            if (typeof callback === 'function') {
                return callback({ success: false, error: 'Nicht angemeldet.' });
            }
            return;
        }

        const cleanCode = String(code || '').trim().toLowerCase();
        const roomName = `lobby:${cleanCode}`;

        let lobby = activeLobbies.get(cleanCode);
        if (!lobby) {
            // Aus SQLite wiederherstellen, falls Server neu gestartet wurde
            const persisted = await getLobbyState(cleanCode);
            if (persisted) {
                const hostUser = persisted.hostEmail ? await getUserByEmail(persisted.hostEmail).catch(() => null) : null;
                const restoredMode = normalizeLobbyMode(
                    (persisted.settings && persisted.settings.lobbyMode) || persisted.state?.lobbyMode || 'adult'
                );
                const restoredSettings = (persisted.settings && Object.keys(persisted.settings).length)
                    ? { ...persisted.settings, lobbyMode: restoredMode }
                    : { lobbyMode: restoredMode };
                const globalFilters = await getContentFilterSettings().catch(() => ({ chatFilterEnabled: true, kidsFilterEnabled: true }));
                const baseLobby = {
                    code: cleanCode,
                    hostEmail: persisted.hostEmail,
                    hostName: persisted.state?.hostName || persisted.hostName || hostUser?.name || 'Host',
                    hostSocketId: (persisted.hostEmail && authEmail === String(persisted.hostEmail).trim().toLowerCase()) ? socket.id : null,
                    settings: restoredSettings,
                    players: persisted.state?.players || [],
                    spectators: [],
                    chatMessages: persisted.state?.chatMessages || [],
                    state: {
                        chatFilterEnabled: globalFilters.chatFilterEnabled,
                        kidsFilterEnabled: globalFilters.kidsFilterEnabled,
                        ...(persisted.state || {})
                    },
                    updatedAt: Date.now()
                };
                baseLobby.state = sanitizeLobbyStateForPolicy(baseLobby, baseLobby.state);
                if (Array.isArray(baseLobby.state.chatMessages)) {
                    baseLobby.chatMessages = baseLobby.state.chatMessages;
                }
                lobby = baseLobby;
                activeLobbies.set(cleanCode, lobby);
            }
        }
        if (lobby && lobby.hostEmail && authEmail === String(lobby.hostEmail).trim().toLowerCase()) {
            lobby.hostSocketId = socket.id;
        }

        if (!lobby) {
            if (typeof callback === 'function') {
                return callback({ success: false, error: 'Lobby nicht gefunden.' });
            }
            return;
        }

        if (isSpectator) {
            const dbUser = await getUserByEmail(authEmail).catch(() => null);
            if (!dbUser || !isAdminOrMaster(dbUser.role, authEmail)) {
                if (typeof callback === 'function') {
                    return callback({ success: false, error: 'Keine Berechtigung für Zuschauermodus.' });
                }
                return;
            }
            socket.join(roomName);
            const specObj = { ...(player || {}), email: authEmail, name: (player && player.name) || dbUser.name || 'Admin' };
            const specName = String(specObj.name || '').trim().toLowerCase();
            const alreadySpec = lobby.spectators.some(s =>
                (s.email && String(s.email).trim().toLowerCase() === authEmail) ||
                (!s.email && specName && String(s.name || '').trim().toLowerCase() === specName)
            );
            if (!alreadySpec) {
                lobby.spectators.push(specObj);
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

        socket.join(roomName);

        const normalizedPlayer = player && player.name
            ? { ...player, email: authEmail }
            : null;

        if (normalizedPlayer) {
            let existingIdx = lobby.players.findIndex(p =>
                p.email && String(p.email).trim().toLowerCase() === authEmail
            );
            if (existingIdx < 0) {
                existingIdx = lobby.players.findIndex(p =>
                    !p.email && p.name && p.name.toLowerCase() === normalizedPlayer.name.toLowerCase()
                );
            }
            if (existingIdx >= 0) {
                lobby.players[existingIdx] = { ...lobby.players[existingIdx], ...normalizedPlayer };
            } else {
                lobby.players.push(normalizedPlayer);
            }
        }

        lobby.updatedAt = Date.now();

        await setUserCurrentLobby(authEmail, cleanCode).catch(() => {});
        const dbPlayer = await getUserByEmail(authEmail).catch(() => null);
        const pStatus = normalizePresenceStatus(dbPlayer?.presenceStatus);
        io.emit('social:presence', {
            email: authEmail,
            isOnline: pStatus !== 'offline',
            presenceStatus: pStatus,
            currentLobby: cleanCode
        });
        await saveLobbyState(cleanCode, lobby.hostEmail, lobby.settings, { ...lobby.state, players: lobby.players }).catch(() => {});

        // Chat-Verlauf an neu beigetretenen / reconnectenden Client senden
        if (lobby.chatMessages && lobby.chatMessages.length > 0) {
            socket.emit('lobby:chat_history', {
                code: cleanCode,
                messages: lobby.chatMessages
            });
        }

        // Broadcast an alle in der Lobby (nur reguläre Spieler)
        io.to(roomName).emit('lobby:player_joined', { player: normalizedPlayer || player, isSpectator: false, players: lobby.players });
        io.to(roomName).emit('lobby:players_updated', { players: lobby.players });
        broadcastLiveStatsUpdate();

        if (typeof callback === 'function') {
            callback({ success: true, lobby });
        }
    });

    socket.on('lobby:leave', async ({ code, playerName, isSpectator } = {}) => {
        const cleanCode = String(code || '').trim().toLowerCase();
        if (!cleanCode) return;
        const roomName = `lobby:${cleanCode}`;
        socket.leave(roomName);

        const lobby = activeLobbies.get(cleanCode);
        const userInfo = socketUsers.get(socket.id);
        const userEmail = String(getSocketAuthEmail(socket) || userInfo?.email || '').trim().toLowerCase();
        const cleanName = String(playerName || '').trim().toLowerCase();

        if (lobby) {
            const isHostLeaving = Boolean(
                (userEmail && lobby.hostEmail && userEmail === lobby.hostEmail.toLowerCase()) ||
                (!lobby.hostEmail && lobby.hostSocketId && lobby.hostSocketId === socket.id)
            );

            const matchesEntry = (entry) => {
                if (!entry) return false;
                const eMail = String(entry.email || '').trim().toLowerCase();
                const eName = String(entry.name || '').trim().toLowerCase();
                if (userEmail && eMail) return eMail === userEmail;
                return !eMail && cleanName && eName && eName === cleanName;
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
                const dbU = await getUserByEmail(userEmail).catch(() => null);
                const st = normalizePresenceStatus(dbU?.presenceStatus);
                io.emit('social:presence', {
                    email: userEmail,
                    isOnline: st !== 'offline',
                    presenceStatus: st,
                    currentLobby: ''
                });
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
                broadcastLiveStatsUpdate();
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
            broadcastLiveStatsUpdate();
        } else if (userEmail && !isSpectator) {
            await setUserCurrentLobby(userEmail, '').catch(() => {});
            const dbU = await getUserByEmail(userEmail).catch(() => null);
            const st = normalizePresenceStatus(dbU?.presenceStatus);
            io.emit('social:presence', {
                email: userEmail,
                isOnline: st !== 'offline',
                presenceStatus: st,
                currentLobby: ''
            });
            broadcastLiveStatsUpdate();
        }
    });

    // Universeller Spiel-Event-Kanal (Latenz < 15ms) mit optionalem Ack-Callback
    socket.on('lobby:data', async ({ code, data, targetEmail } = {}, ack) => {
        const cleanCode = String(code || '').trim().toLowerCase();
        if (!cleanCode || !data) {
            if (typeof ack === 'function') ack({ ok: false, error: 'Ungültige Anfrage.' });
            return;
        }
        const roomName = `lobby:${cleanCode}`;
        const lobby = activeLobbies.get(cleanCode);
        const authEmail = getSocketAuthEmail(socket);
        if (!authEmail) {
            if (typeof ack === 'function') ack({ ok: false, error: 'Nicht angemeldet.' });
            return;
        }

        const isHostSender = Boolean(
            lobby && (
                lobby.hostEmail
                    ? (authEmail === String(lobby.hostEmail).trim().toLowerCase())
                    : (lobby.hostSocketId && lobby.hostSocketId === socket.id)
            )
        );

        // Chat-Filter: Nur Spieler/Zuschauer, die wirklich in dieser Lobby sind, dürfen darin chatten
        if (data && data.type === 'CHAT_MSG' && data.sender) {
            if (!lobby) {
                if (typeof ack === 'function') ack({ ok: false, error: 'Lobby nicht gefunden.' });
                return;
            }
            const senderInLobby =
                (lobby.hostEmail && authEmail === String(lobby.hostEmail).trim().toLowerCase()) ||
                (lobby.players || []).some(p => p.email && String(p.email).trim().toLowerCase() === authEmail) ||
                (lobby.spectators || []).some(s => s.email && String(s.email).trim().toLowerCase() === authEmail) ||
                socket.rooms.has(roomName);
            if (!senderInLobby) {
                if (typeof ack === 'function') ack({ ok: false, error: 'Nicht in dieser Lobby.' });
                return;
            }
        } else if (lobby && !socket.rooms.has(roomName)) {
            const memberInLobby =
                (lobby.hostEmail && authEmail === String(lobby.hostEmail).trim().toLowerCase()) ||
                (lobby.players || []).some(p => p.email && String(p.email).trim().toLowerCase() === authEmail);
            if (!memberInLobby) {
                if (typeof ack === 'function') ack({ ok: false, error: 'Nicht in dieser Lobby.' });
                return;
            }
        }

        let isAdminSender = false;
        if (data && (data.type === 'CHAT_FILTER_SET' || data.type === 'KIDS_FILTER_SET' || data.type === 'CONTENT_FILTERS_SET')) {
            const dbUser = await getUserByEmail(authEmail).catch(() => null);
            isAdminSender = Boolean(dbUser && isAdminOrMaster(dbUser.role, authEmail));
        }

        const policyResult = evaluateLobbyDataPolicy(lobby, data, { isHostSender, isAdminSender });
        if (!policyResult.allowed) {
            if (typeof ack === 'function') {
                ack({
                    ok: false,
                    blocked: Boolean(policyResult.blocked),
                    reason: policyResult.reason,
                    error: policyResult.error
                });
            }
            return;
        }
        const safeData = policyResult.data;

        if (lobby && safeData.type === 'CHAT_MSG' && safeData.sender) {
            const senderLower = String(safeData.sender).trim().toLowerCase();
            if (!lobby.chatMessages) lobby.chatMessages = [];
            const msgObj = {
                id: safeData.id || `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                type: 'CHAT_MSG',
                sender: safeData.sender || senderLower,
                text: safeData.text,
                timestamp: safeData.timestamp || Date.now(),
                ...(safeData.originalText ? { originalText: String(safeData.originalText) } : {}),
                ...(safeData.detectedLang ? { detectedLang: String(safeData.detectedLang) } : {}),
                ...(safeData.translations && typeof safeData.translations === 'object' ? { translations: safeData.translations } : {}),
                ...(safeData.isVoice ? { isVoice: true } : {})
            };
            safeData.id = msgObj.id;
            lobby.chatMessages.push(msgObj);
            if (lobby.chatMessages.length > 100) lobby.chatMessages.shift();
            lobby.state = { ...(lobby.state || {}), chatMessages: lobby.chatMessages };
            saveLobbyState(cleanCode, lobby.hostEmail, lobby.settings, lobby.state).catch(() => {});
        }

        if (lobby && (safeData.type === 'SET_LOBBY_MODE' || safeData.type === 'START_GAME') && safeData.lobbyMode && isHostSender) {
            const normalizedMode = normalizeLobbyMode(safeData.lobbyMode);
            lobby.settings = { ...(lobby.settings || {}), lobbyMode: normalizedMode };
            lobby.state = {
                ...(lobby.state || {}),
                lobbyMode: normalizedMode,
                ...(safeData.type === 'START_GAME' ? { started: true, gameStarted: true } : {})
            };
            lobby.updatedAt = Date.now();
            saveLobbyState(cleanCode, lobby.hostEmail, lobby.settings, lobby.state).catch(() => {});
            if (safeData.type === 'START_GAME') {
                recordDailyModeUsage(normalizedMode).then(() => broadcastGlobalAveragesUpdate()).catch(() => {});
                broadcastLiveStatsUpdate();
            }
        }

        if (lobby && isAdminSender && (safeData.type === 'CHAT_FILTER_SET' || safeData.type === 'KIDS_FILTER_SET' || safeData.type === 'CONTENT_FILTERS_SET')) {
            const filterPatch = { updatedBy: authEmail };
            if (safeData.type === 'CHAT_FILTER_SET' && typeof safeData.enabled === 'boolean') {
                filterPatch.chatFilterEnabled = safeData.enabled;
            } else if (safeData.type === 'KIDS_FILTER_SET' && typeof safeData.enabled === 'boolean') {
                filterPatch.kidsFilterEnabled = safeData.enabled;
            } else if (safeData.type === 'CONTENT_FILTERS_SET') {
                if (typeof safeData.chatFilterEnabled === 'boolean') filterPatch.chatFilterEnabled = safeData.chatFilterEnabled;
                if (typeof safeData.kidsFilterEnabled === 'boolean') filterPatch.kidsFilterEnabled = safeData.kidsFilterEnabled;
            }
            const updatedFilters = await setContentFilterSettings(filterPatch).catch(() => null);
            const filterState = {
                chatFilterEnabled: updatedFilters ? updatedFilters.chatFilterEnabled : (typeof filterPatch.chatFilterEnabled === 'boolean' ? filterPatch.chatFilterEnabled : (lobby.state?.chatFilterEnabled ?? true)),
                kidsFilterEnabled: updatedFilters ? updatedFilters.kidsFilterEnabled : (typeof filterPatch.kidsFilterEnabled === 'boolean' ? filterPatch.kidsFilterEnabled : (lobby.state?.kidsFilterEnabled ?? true))
            };
            lobby.state = { ...(lobby.state || {}), ...filterState };
            lobby.updatedAt = Date.now();
            saveLobbyState(cleanCode, lobby.hostEmail, lobby.settings, lobby.state).catch(() => {});
            io.emit('filters:updated', filterState);
        }

        if (targetEmail) {
            // Gezielt an einen Spieler
            emitToUser(targetEmail, 'lobby:data', safeData);
        } else {
            // An alle im Raum (exklusive Sender)
            socket.to(roomName).emit('lobby:data', safeData);
        }
        if (typeof ack === 'function') {
            ack({ ok: true, id: (safeData && safeData.id) || null });
        }
    });

    // State-Sync (Host sichert Spielzustand)
    socket.on('lobby:state_sync', ({ code, state } = {}) => {
        const cleanCode = String(code || '').trim().toLowerCase();
        const roomName = `lobby:${cleanCode}`;
        const lobby = activeLobbies.get(cleanCode);
        const authEmail = getSocketAuthEmail(socket);

        if (lobby && state) {
            const isAuthorizedHost = lobby.hostEmail
                ? (authEmail && authEmail === String(lobby.hostEmail).trim().toLowerCase())
                : (lobby.hostSocketId && lobby.hostSocketId === socket.id);
            if (!isAuthorizedHost) return;

            const mergedState = { ...lobby.state, ...state };
            lobby.state = sanitizeLobbyStateForPolicy(lobby, mergedState);
            lobby.settings = { ...(lobby.settings || {}), lobbyMode: getLobbyMode(lobby) };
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
        broadcastLiveStatsUpdate();
    });
});

// Initialisierung von Datenbank und Serverstart
initializeDatabase().then(async () => {
    try {
        if (!String(process.env.SESSION_SECRET || '').trim()) {
            SESSION_SECRET_KEY = await getOrInitSessionSecret();
        }
    } catch (secErr) {
        console.warn('⚠️ Persistentes Session-Secret konnte nicht geladen werden:', secErr.message);
    }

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
        await getOrComputeDailyGlobalAverages();
    } catch (_) {}

    try {
        const customStickers = await listCustomStickers(false);
        updateCustomStickerLabelCache(customStickers);
    } catch (_) {}

    // Periodischer Bereinigungs-Sweep für getrennte / zombifizierte Sockets (alle 15 Sek.)
    setInterval(() => {
        let cleanedAny = false;
        for (const [email, socketIds] of userSockets.entries()) {
            for (const sId of Array.from(socketIds)) {
                const s = io.sockets.sockets.get(sId);
                if (!s || !s.connected) {
                    socketIds.delete(sId);
                    socketUsers.delete(sId);
                    cleanedAny = true;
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
                cleanedAny = true;
            }
        }
        if (cleanedAny) broadcastLiveStatsUpdate();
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
