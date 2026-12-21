/**
 * Shared progression engine (Europe/Berlin timezone) for:
 * - Season Pass (monthly rotating seasons, 15 tiers, free rewards & history)
 * - Daily & Weekly Challenges (deterministic rotation, temporary badges)
 * - Investigator / Detective Ranking scoring
 * - Expanded Achievements with claimable bonus rewards
 */

export const SEASON_MAX_TIER = 15;

/** Format Date parts in Europe/Berlin timezone */
function getBerlinParts(date = new Date()) {
    const fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Berlin',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    });
    const map = {};
    for (const part of fmt.formatToParts(date)) {
        if (part.type !== 'literal') map[part.type] = part.value;
    }
    return {
        year: Number(map.year),
        month: Number(map.month),
        day: Number(map.day),
        hour: Number(map.hour === '24' ? '0' : map.hour),
        minute: Number(map.minute),
        second: Number(map.second)
    };
}

export function getBerlinDayKey(date = new Date()) {
    const p = getBerlinParts(date);
    return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

export function getBerlinWeekKey(date = new Date()) {
    const p = getBerlinParts(date);
    const utc = new Date(Date.UTC(p.year, p.month - 1, p.day));
    const dayNum = utc.getUTCDay() || 7;
    utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
    return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getBerlinSeasonKey(date = new Date()) {
    const p = getBerlinParts(date);
    return `${p.year}-${String(p.month).padStart(2, '0')}`;
}

export function getSeasonEndIso(seasonKey) {
    const [yStr, mStr] = String(seasonKey || getBerlinSeasonKey()).split('-');
    const y = Number(yStr) || new Date().getUTCFullYear();
    const m = Number(mStr) || (new Date().getUTCMonth() + 1);
    const nextY = m === 12 ? y + 1 : y;
    const nextM = m === 12 ? 1 : m + 1;
    // Approximate end in Europe/Berlin (UTC+1/+2) as last moment of the month in UTC
    return new Date(Date.UTC(nextY, nextM - 1, 1, 0, 0, 0) - 1000).toISOString();
}

export function getDayEndIso(date = new Date()) {
    const p = getBerlinParts(date);
    const approxUtcOffsetMs = (p.month >= 4 && p.month <= 10) ? 2 * 3600000 : 1 * 3600000;
    const nextDayUtc = Date.UTC(p.year, p.month - 1, p.day + 1, 0, 0, 0) - approxUtcOffsetMs;
    return new Date(nextDayUtc).toISOString();
}

export function getWeekEndIso(date = new Date()) {
    const p = getBerlinParts(date);
    const d = new Date(Date.UTC(p.year, p.month - 1, p.day));
    const dayNum = d.getUTCDay() || 7;
    const daysUntilNextMonday = 8 - dayNum;
    const approxUtcOffsetMs = (p.month >= 4 && p.month <= 10) ? 2 * 3600000 : 1 * 3600000;
    return new Date(Date.UTC(p.year, p.month - 1, p.day + daysUntilNextMonday, 0, 0, 0) - approxUtcOffsetMs).toISOString();
}

const SEASON_NAMES = {
    '01': { de: 'Eis & Neubeginn', en: 'Ice & Fresh Start', nl: 'IJs & Nieuw Begin', icon: '❄️' },
    '02': { de: 'Herzklopfen', en: 'Heartbeat', nl: 'Hartslag', icon: '💖' },
    '03': { de: 'Frühlings-Chaos', en: 'Spring Chaos', nl: 'Lentechaos', icon: '🌸' },
    '04': { de: 'April-Wahnsinn', en: 'April Madness', nl: 'Aprilgekte', icon: '🃏' },
    '05': { de: 'Maifeuer-Nächte', en: 'Bonfire Nights', nl: 'Vuur-Nachten', icon: '🔥' },
    '06': { de: 'Sommernachts-Vibe', en: 'Summer Vibe', nl: 'Zomervibe', icon: '☀️' },
    '07': { de: 'Festival-Fieber', en: 'Festival Fever', nl: 'Festivalkoorts', icon: '🎪' },
    '08': { de: 'Sternschnuppen', en: 'Shooting Stars', nl: 'Vallende Sterren', icon: '🌠' },
    '09': { de: 'Herbst-Geheimnisse', en: 'Autumn Secrets', nl: 'Herfstgeheimen', icon: '🍂' },
    '10': { de: 'Grusel-Runde', en: 'Spooky Round', nl: 'Griezelronde', icon: '🎃' },
    '11': { de: 'Lichterzeit', en: 'Season of Lights', nl: 'Lichttijd', icon: '🕯️' },
    '12': { de: 'Winterzauber & Party', en: 'Winter Magic & Party', nl: 'Wintermagie & Party', icon: '🎄' }
};

export function getSeasonInfo(seasonKey = getBerlinSeasonKey()) {
    const [, mm = '12'] = String(seasonKey).split('-');
    const meta = SEASON_NAMES[mm] || SEASON_NAMES['12'];
    return {
        seasonKey,
        icon: meta.icon,
        titleDe: `Saison ${seasonKey}: ${meta.de}`,
        titleEn: `Season ${seasonKey}: ${meta.en}`,
        titleNl: `Seizoen ${seasonKey}: ${meta.nl}`,
        endsAt: getSeasonEndIso(seasonKey),
        maxTier: SEASON_MAX_TIER,
        tiers: getSeasonTiers(seasonKey)
    };
}

/** 15 progressive free Season Pass tiers */
export function getSeasonTiers(seasonKey = getBerlinSeasonKey()) {
    const specs = [
        { tier: 1, xp: 80, coins: 20, bonusXp: 30, jokerSkip: 0, jokerForce: 0, badge: '' },
        { tier: 2, xp: 180, coins: 25, bonusXp: 40, jokerSkip: 1, jokerForce: 0, badge: '' },
        { tier: 3, xp: 300, coins: 35, bonusXp: 50, jokerSkip: 0, jokerForce: 0, badge: '' },
        { tier: 4, xp: 450, coins: 40, bonusXp: 60, jokerSkip: 0, jokerForce: 1, badge: '' },
        { tier: 5, xp: 620, coins: 60, bonusXp: 80, jokerSkip: 1, jokerForce: 0, badge: `🎫 Season-Pass Lv.5` },
        { tier: 6, xp: 820, coins: 50, bonusXp: 90, jokerSkip: 0, jokerForce: 0, badge: '' },
        { tier: 7, xp: 1050, coins: 65, bonusXp: 100, jokerSkip: 0, jokerForce: 1, badge: '' },
        { tier: 8, xp: 1300, coins: 75, bonusXp: 110, jokerSkip: 1, jokerForce: 0, badge: '' },
        { tier: 9, xp: 1580, coins: 85, bonusXp: 120, jokerSkip: 0, jokerForce: 1, badge: '' },
        { tier: 10, xp: 1900, coins: 120, bonusXp: 160, jokerSkip: 1, jokerForce: 1, badge: `⭐ Season-Pass Lv.10` },
        { tier: 11, xp: 2250, coins: 100, bonusXp: 150, jokerSkip: 0, jokerForce: 0, badge: '' },
        { tier: 12, xp: 2650, coins: 120, bonusXp: 175, jokerSkip: 1, jokerForce: 0, badge: '' },
        { tier: 13, xp: 3100, coins: 140, bonusXp: 200, jokerSkip: 0, jokerForce: 1, badge: '' },
        { tier: 14, xp: 3600, coins: 160, bonusXp: 225, jokerSkip: 1, jokerForce: 1, badge: '' },
        { tier: 15, xp: 4200, coins: 250, bonusXp: 350, jokerSkip: 2, jokerForce: 2, badge: `👑 Season-Champion ${seasonKey}` }
    ];
    return specs.map(s => ({ ...s }));
}

export function computeSeasonTier(seasonXp, seasonKey = getBerlinSeasonKey()) {
    const xp = Math.max(0, Number(seasonXp) || 0);
    const tiers = getSeasonTiers(seasonKey);
    let currentTier = 0;
    let nextTierXp = tiers[0].xp;
    let prevTierXp = 0;
    for (const t of tiers) {
        if (xp >= t.xp) {
            currentTier = t.tier;
            prevTierXp = t.xp;
        } else {
            nextTierXp = t.xp;
            break;
        }
    }
    if (currentTier >= SEASON_MAX_TIER) {
        nextTierXp = tiers[tiers.length - 1].xp;
    }
    return {
        tier: currentTier,
        xp,
        prevTierXp,
        nextTierXp,
        maxTier: SEASON_MAX_TIER
    };
}

/** Deterministic string hash for challenge rotation */
function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
}

const DAILY_POOL = [
    {
        id: 'd_truth_3',
        event: 'task_truth',
        target: 3,
        xpReward: 45,
        coinReward: 18,
        seasonXpReward: 60,
        investigatorReward: 8,
        titleDe: 'Ehrliche Haut: 3 Wahrheiten',
        titleEn: 'Honest Soul: 3 Truths',
        titleNl: 'Eerlijke Ziel: 3 Waarheden',
        tempBadge: { id: 'tmp_honest', icon: '💡', labelDe: 'Wahrheits-Ass (24h)', labelEn: 'Truth Ace (24h)', labelNl: 'Waarheids-Aas (24u)', ttlHours: 24 }
    },
    {
        id: 'd_dare_3',
        event: 'task_dare',
        target: 3,
        xpReward: 55,
        coinReward: 22,
        seasonXpReward: 70,
        investigatorReward: 8,
        titleDe: 'Mutprobe: 3 Pflichten meistern',
        titleEn: 'Daredevil: Complete 3 Dares',
        titleNl: 'Waaghals: 3 Opdrachten voltooien',
        tempBadge: { id: 'tmp_daredevil', icon: '🔥', labelDe: 'Mut-Funke (24h)', labelEn: 'Dare Spark (24h)', labelNl: 'Durfvonk (24u)', ttlHours: 24 }
    },
    {
        id: 'd_wheel_3',
        event: 'wheel_spin',
        target: 3,
        xpReward: 35,
        coinReward: 15,
        seasonXpReward: 50,
        investigatorReward: 5,
        titleDe: 'Rad-Glück: 3x Glücksrad drehen',
        titleEn: 'Wheel Luck: Spin 3 times',
        titleNl: 'Rad-Geluk: 3x aan het rad draaien',
        tempBadge: { id: 'tmp_spinner', icon: '🎡', labelDe: 'Dreh-Meister (24h)', labelEn: 'Spin Master (24h)', labelNl: 'Draaimeester (24u)', ttlHours: 24 }
    },
    {
        id: 'd_streak_5',
        event: 'streak_hit',
        target: 5,
        mode: 'max',
        xpReward: 60,
        coinReward: 25,
        seasonXpReward: 75,
        investigatorReward: 10,
        titleDe: 'Heißlauf: 5er Spiel-Streak',
        titleEn: 'On Fire: Reach 5 Streak',
        titleNl: 'Op Dreef: Bereik 5 Streak',
        tempBadge: { id: 'tmp_streak', icon: '⚡', labelDe: 'Blitz-Streak (24h)', labelEn: 'Bolt Streak (24h)', labelNl: 'Bliksem-Streak (24u)', ttlHours: 24 }
    },
    {
        id: 'd_chat_3',
        event: 'chat_sent',
        target: 3,
        xpReward: 30,
        coinReward: 12,
        seasonXpReward: 40,
        investigatorReward: 4,
        titleDe: 'Party-Vibe: 3 Chat-Nachrichten',
        titleEn: 'Party Vibe: 3 Chat Messages',
        titleNl: 'Party-Vibe: 3 Chatberichten',
        tempBadge: { id: 'tmp_chatter', icon: '💬', labelDe: 'Vibe-Starter (24h)', labelEn: 'Vibe Starter (24h)', labelNl: 'Vibe-Starter (24u)', ttlHours: 24 }
    },
    {
        id: 'd_elim_survive_1',
        event: 'elimination_survived',
        target: 1,
        xpReward: 65,
        coinReward: 28,
        seasonXpReward: 85,
        investigatorReward: 15,
        titleDe: 'Nervenstahl: 1 Ausscheidungsrunde überleben',
        titleEn: 'Nerves of Steel: Survive 1 Elimination',
        titleNl: 'Stalen Zenuwen: Overleef 1 Eliminatie',
        tempBadge: { id: 'tmp_survivor', icon: '🛡️', labelDe: 'Überlebender (24h)', labelEn: 'Survivor (24h)', labelNl: 'Overlever (24u)', ttlHours: 24 }
    }
];

const WEEKLY_POOL = [
    {
        id: 'w_tasks_20',
        event: 'task_any',
        target: 20,
        xpReward: 180,
        coinReward: 75,
        seasonXpReward: 260,
        investigatorReward: 25,
        titleDe: 'Dauerbrenner: 20 Aufgaben in dieser Woche',
        titleEn: 'Marathon: 20 Tasks this Week',
        titleNl: 'Marathon: 20 Opdrachten deze week',
        tempBadge: { id: 'tmp_w_marathon', icon: '🏃', labelDe: 'Wochen-Profi (7T)', labelEn: 'Weekly Pro (7d)', labelNl: 'Week-Pro (7d)', ttlHours: 168 }
    },
    {
        id: 'w_elim_win_2',
        event: 'elimination_win',
        target: 2,
        xpReward: 220,
        coinReward: 95,
        seasonXpReward: 320,
        investigatorReward: 45,
        titleDe: 'Letzte Person: 2 Ausscheidungs-Siege',
        titleEn: 'Last Standing: 2 Elimination Wins',
        titleNl: 'Laatste Over: 2 Eliminatie-zeges',
        tempBadge: { id: 'tmp_w_champ', icon: '👑', labelDe: 'Überlebens-Champion (7T)', labelEn: 'Survival Champ (7d)', labelNl: 'Overlevingskampioen (7d)', ttlHours: 168 }
    },
    {
        id: 'w_streak_10',
        event: 'streak_hit',
        target: 10,
        mode: 'max',
        xpReward: 200,
        coinReward: 85,
        seasonXpReward: 280,
        investigatorReward: 30,
        titleDe: 'Unaufhaltsam: 10er Streak erreichen',
        titleEn: 'Unstoppable: Hit a 10 Streak',
        titleNl: 'Niet te stoppen: 10 Streak halen',
        tempBadge: { id: 'tmp_w_bolt', icon: '⚡', labelDe: 'Streak-Elite (7T)', labelEn: 'Streak Elite (7d)', labelNl: 'Streak-Elite (7d)', ttlHours: 168 }
    },
    {
        id: 'w_daily_3',
        event: 'daily_claimed',
        target: 3,
        xpReward: 170,
        coinReward: 70,
        seasonXpReward: 240,
        investigatorReward: 28,
        titleDe: 'Stammgast: 3 Tages-Challenges abschließen',
        titleEn: 'Regular: Claim 3 Daily Challenges',
        titleNl: 'Vaste Gast: 3 Dag-challenges claimen',
        tempBadge: { id: 'tmp_w_grinder', icon: '🎯', labelDe: 'Challenge-Jäger (7T)', labelEn: 'Challenge Hunter (7d)', labelNl: 'Challenge-Jager (7d)', ttlHours: 168 }
    },
    {
        id: 'w_joker_3',
        event: 'joker_used',
        target: 3,
        xpReward: 140,
        coinReward: 60,
        seasonXpReward: 200,
        investigatorReward: 18,
        titleDe: 'Taktiker: 3 Joker strategisch einsetzen',
        titleEn: 'Tactician: Use 3 Jokers',
        titleNl: 'Tacticus: Gebruik 3 Jokers',
        tempBadge: { id: 'tmp_w_joker', icon: '🃏', labelDe: 'Taktik-Ass (7T)', labelEn: 'Tactic Ace (7d)', labelNl: 'Tactiek-Aas (7d)', ttlHours: 168 }
    },
    {
        id: 'w_survive_3',
        event: 'elimination_survived',
        target: 3,
        xpReward: 190,
        coinReward: 80,
        seasonXpReward: 270,
        investigatorReward: 38,
        titleDe: 'Ermittler-Instinkt: 3 Runden ohne Leak überleben',
        titleEn: 'Detective Instinct: Survive 3 Rounds',
        titleNl: 'Speurders-instinct: Overleef 3 Rondes',
        tempBadge: { id: 'tmp_w_detective', icon: '🕵️', labelDe: 'Top-Ermittler (7T)', labelEn: 'Top Detective (7d)', labelNl: 'Top-Speurder (7d)', ttlHours: 168 }
    }
];

function pickDeterministic(pool, seedStr, count) {
    const start = hashString(seedStr) % pool.length;
    const picked = [];
    for (let i = 0; i < count && i < pool.length; i++) {
        picked.push(pool[(start + i * 2) % pool.length]);
    }
    // Deduplicate safety
    const seen = new Set();
    const out = [];
    for (const item of picked) {
        if (!seen.has(item.id)) {
            seen.add(item.id);
            out.push(item);
        }
    }
    for (const item of pool) {
        if (out.length >= count) break;
        if (!seen.has(item.id)) {
            seen.add(item.id);
            out.push(item);
        }
    }
    return out;
}

export function getDailyChallengesForKey(dayKey = getBerlinDayKey()) {
    return pickDeterministic(DAILY_POOL, `daily:${dayKey}`, 3);
}

export function getWeeklyChallengesForKey(weekKey = getBerlinWeekKey()) {
    return pickDeterministic(WEEKLY_POOL, `weekly:${weekKey}`, 3);
}

/** Bonus coin/XP rewards for claiming unlocked achievements */
export const ACHIEVEMENT_REWARDS = {
    '🌟 Erste Schritte': { coins: 15, xp: 25, seasonXp: 40 },
    '🔥 10 Pflichten': { coins: 25, xp: 40, seasonXp: 50 },
    '🔥 25 Pflichten': { coins: 45, xp: 75, seasonXp: 80 },
    '🔥 50 Pflichten': { coins: 80, xp: 130, seasonXp: 120 },
    '🔥 100 Pflichten': { coins: 150, xp: 250, seasonXp: 200 },
    '💡 10 Wahrheiten': { coins: 25, xp: 40, seasonXp: 50 },
    '💡 25 Wahrheiten': { coins: 45, xp: 75, seasonXp: 80 },
    '💡 50 Wahrheiten': { coins: 80, xp: 130, seasonXp: 120 },
    '💡 100 Wahrheiten': { coins: 150, xp: 250, seasonXp: 200 },
    '⚡ Streak-Monster': { coins: 30, xp: 50, seasonXp: 60 },
    '⚡ Streak-Legende': { coins: 60, xp: 100, seasonXp: 100 },
    '⚡ Unstoppable': { coins: 100, xp: 180, seasonXp: 160 },
    '⚡ Streak-Gott': { coins: 180, xp: 300, seasonXp: 240 },
    '🎯 25 Aufgaben': { coins: 35, xp: 60, seasonXp: 70 },
    '🎯 50 Aufgaben': { coins: 65, xp: 110, seasonXp: 110 },
    '🎯 100 Aufgaben': { coins: 120, xp: 200, seasonXp: 180 },
    '🎯 250 Aufgaben': { coins: 250, xp: 400, seasonXp: 300 },
    '🏆 Partystufe 10': { coins: 40, xp: 60, seasonXp: 75 },
    '🏆 Partystufe 25': { coins: 85, xp: 140, seasonXp: 140 },
    '🏆 Partystufe 50': { coins: 160, xp: 260, seasonXp: 220 },
    '🏆 Partystufe 100': { coins: 300, xp: 500, seasonXp: 350 },
    '💰 Coin-Sammler': { coins: 20, xp: 35, seasonXp: 45 },
    '💰 Coin-König': { coins: 45, xp: 75, seasonXp: 80 },
    '💰 Coin-Tycoon': { coins: 90, xp: 140, seasonXp: 130 },
    '💰 Coin-Imperator': { coins: 180, xp: 280, seasonXp: 220 },
    '🍻 Party-Animal': { coins: 100, xp: 160, seasonXp: 150 },
    '🏅 Last One Standing': { coins: 45, xp: 75, seasonXp: 90, check: u => u.eliminationWins >= 1 },
    '👑 Überlebens-Legende': { coins: 110, xp: 180, seasonXp: 160, check: u => u.eliminationWins >= 5 },
    '🛡️ Eiserne Nerven': { coins: 60, xp: 100, seasonXp: 100, check: u => u.roundsSurvived >= 5 },
    '🕵️ Junior-Ermittler': { coins: 40, xp: 65, seasonXp: 75, check: u => u.investigatorPoints >= 50 },
    '🕵️ Meister-Ermittler': { coins: 120, xp: 200, seasonXp: 180, check: u => u.investigatorPoints >= 250 },
    '🎯 Challenge-Starter': { coins: 45, xp: 75, seasonXp: 85, check: u => u.challengesCompleted >= 5 },
    '🎯 Challenge-Veteran': { coins: 130, xp: 220, seasonXp: 200, check: u => u.challengesCompleted >= 20 },
    '🎫 Season-Pass Lv.5': { coins: 50, xp: 80, seasonXp: 60, check: u => computeSeasonTier(u.seasonXp, u.seasonKey).tier >= 5 || (u.badges || []).includes('🎫 Season-Pass Lv.5') },
    '⭐ Season-Pass Lv.10': { coins: 100, xp: 160, seasonXp: 100, check: u => computeSeasonTier(u.seasonXp, u.seasonKey).tier >= 10 || (u.badges || []).includes('⭐ Season-Pass Lv.10') }
};

/** Safe JSON helpers */
export function parseJsonArray(val) {
    if (Array.isArray(val)) return val;
    if (typeof val !== 'string' || !val.trim()) return [];
    try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
        return [];
    }
}

export function parseJsonObject(val) {
    if (val && typeof val === 'object' && !Array.isArray(val)) return val;
    if (typeof val !== 'string' || !val.trim()) return {};
    try {
        const parsed = JSON.parse(val);
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    } catch (_) {
        return {};
    }
}

export function filterActiveTempBadges(raw, nowMs = Date.now()) {
    const arr = parseJsonArray(raw);
    return arr.filter(b => {
        if (!b || typeof b !== 'object' || !b.id || !b.expiresAt) return false;
        const exp = Date.parse(b.expiresAt);
        return Number.isFinite(exp) && exp > nowMs;
    });
}
