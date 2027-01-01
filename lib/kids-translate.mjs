import {
    passChatFilter,
    textContainsKidsBlockedTerms,
    textContainsProfanity
} from './content-filter.mjs';

const SUPPORTED_LANGS = ['de', 'en', 'nl', 'ja'];

const KIDS_FILTER_OPTS = {
    isKidsMode: true,
    chatFilterEnabled: true,
    kidsFilterEnabled: true
};

export function normalizeAppLang(lang) {
    const clean = String(lang || '').trim().toLowerCase().slice(0, 2);
    return SUPPORTED_LANGS.includes(clean) ? clean : 'de';
}

function normalizeAnyLangCode(lang, fallback = 'de') {
    const clean = String(lang || '').trim().toLowerCase().replace(/[^a-z]/g, '').slice(0, 2);
    return clean || fallback;
}

function assertKidsTextSafe(text) {
    const str = String(text || '').trim();
    if (!str) return true;
    if (!passChatFilter(str, KIDS_FILTER_OPTS)) {
        const isKidsBlocked = textContainsKidsBlockedTerms(str);
        const isProfane = textContainsProfanity(str);
        const err = new Error(
            isKidsBlocked || !isProfane
                ? 'Im Kinder- & Familienmodus sind nur freundliche, alkoholfreie und jugendfreie Inhalte erlaubt.'
                : 'Nachricht blockiert: Beleidigungen sind nicht erlaubt.'
        );
        err.statusCode = 400;
        err.blocked = true;
        err.reason = isKidsBlocked ? 'kids_mode' : 'profanity';
        throw err;
    }
    return true;
}

async function fetchWithTimeout(url, timeoutMs = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                'User-Agent': 'WOP-Party-Translator/1.0'
            },
            signal: controller.signal
        });
    } finally {
        clearTimeout(timer);
    }
}

async function translateViaGoogleGtx(text, sourceLang, targetLang) {
    const sl = sourceLang && sourceLang !== 'auto' ? sourceLang : 'auto';
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetchWithTimeout(url, 8000);
    if (!res.ok) {
        throw new Error(`Übersetzungsdienst HTTP ${res.status}`);
    }
    const data = await res.json();
    const chunks = Array.isArray(data && data[0]) ? data[0] : [];
    const translated = chunks
        .map((part) => (Array.isArray(part) && part[0] != null ? String(part[0]) : ''))
        .join('')
        .trim();
    const detected = normalizeAnyLangCode((data && data[2]) || (sl !== 'auto' ? sl : ''), '');
    if (!translated) {
        throw new Error('Leere Übersetzung erhalten.');
    }
    return { translated, detectedLang: detected };
}

async function translateViaMyMemory(text, sourceLang, targetLang) {
    const sl = SUPPORTED_LANGS.includes(sourceLang) ? sourceLang : 'de';
    if (sl === targetLang) {
        return { translated: text, detectedLang: sl };
    }
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${sl}|${targetLang}`)}`;
    const res = await fetchWithTimeout(url, 8000);
    if (!res.ok) {
        throw new Error(`Fallback-Übersetzung HTTP ${res.status}`);
    }
    const data = await res.json();
    const translated = String(data?.responseData?.translatedText || '').trim();
    if (!translated || /MYMEMORY WARNING/i.test(translated)) {
        throw new Error('Fallback-Übersetzung fehlgeschlagen.');
    }
    return { translated, detectedLang: sl };
}

async function translateSingleTarget(text, sourceLang, targetLang) {
    try {
        return await translateViaGoogleGtx(text, sourceLang, targetLang);
    } catch (gtxErr) {
        try {
            return await translateViaMyMemory(text, sourceLang, targetLang);
        } catch (_) {
            throw gtxErr;
        }
    }
}

/**
 * Übersetzt eine geschriebene oder gesprochene Eingabe im Kinder- & Familienmodus
 * automatisch in Deutsch (de), Englisch (en), Niederländisch (nl) und Japanisch (ja).
 */
export async function translateKidsText({ text, sourceHint = '' }) {
    const cleanText = String(text || '').trim();
    if (!cleanText) {
        const err = new Error('Bitte einen Text eingeben.');
        err.statusCode = 400;
        throw err;
    }
    if (cleanText.length > 600) {
        const err = new Error('Text ist zu lang (max. 600 Zeichen).');
        err.statusCode = 400;
        throw err;
    }
    assertKidsTextSafe(cleanText);

    const rawHint = String(sourceHint || '').trim().toLowerCase();
    const explicitSource = SUPPORTED_LANGS.includes(rawHint) ? rawHint : 'auto';
    const fallbackDetected = explicitSource !== 'auto' ? explicitSource : 'de';

    // Erster Schritt: Ausgangssprache automatisch erkennen und erste Zielsprache übersetzen
    const probeTarget = explicitSource === 'de' ? 'en' : 'de';
    const probe = await translateSingleTarget(cleanText, explicitSource, probeTarget);
    const detectedLang = normalizeAnyLangCode(
        probe.detectedLang || (explicitSource !== 'auto' ? explicitSource : ''),
        fallbackDetected
    );

    const translations = {};
    if (SUPPORTED_LANGS.includes(detectedLang)) {
        translations[detectedLang] = cleanText;
    }
    translations[probeTarget] = probe.translated;

    const remainingTargets = SUPPORTED_LANGS.filter(
        (lang) => lang !== probeTarget && lang !== detectedLang
    );

    await Promise.all(
        remainingTargets.map(async (targetLang) => {
            const out = await translateSingleTarget(cleanText, detectedLang || explicitSource, targetLang);
            translations[targetLang] = out.translated;
        })
    );

    const sanitized = {};
    for (const lang of SUPPORTED_LANGS) {
        const val = String(translations[lang] || cleanText).trim().slice(0, 800);
        if (val) assertKidsTextSafe(val);
        sanitized[lang] = val;
    }

    return {
        originalText: cleanText,
        detectedLang,
        translations: sanitized
    };
}
