/**
 * Shared content & Kids/Family Mode safety filter (browser + Node.js).
 * Note: Client-side usage is a UX safeguard; server.js enforces the same policy authoritatively.
 */
(function (root) {
    "use strict";

    // Zero-width, soft-hyphen, and directional formatting characters used to evade filters
    const INVISIBLE_CHARS_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g;

    const HOMOGLYPH_MAP = {
        // Cyrillic lookalikes (lowercase)
        "\u0430": "a", // а
        "\u0432": "b", // в
        "\u0441": "c", // с
        "\u0501": "d", // ԁ
        "\u0435": "e", // е
        "\u0451": "e", // ё
        "\u0454": "e", // є
        "\u0493": "f", // ғ
        "\u0261": "g", // ɡ
        "\u04bb": "h", // һ
        "\u0456": "i", // і
        "\u0457": "i", // ї
        "\u0458": "j", // ј
        "\u043a": "k", // к
        "\u04cf": "l", // ӏ
        "\u043c": "m", // м
        "\u043d": "h", // н
        "\u043e": "o", // о
        "\u043f": "n", // п
        "\u0440": "p", // р
        "\u051b": "q", // ԛ
        "\u0433": "r", // г
        "\u0455": "s", // ѕ
        "\u0442": "t", // т
        "\u0443": "y", // у
        "\u04af": "y", // ү
        "\u0475": "v", // ѵ
        "\u051d": "w", // ԝ
        "\u0445": "x", // х
        "\u0437": "3", // з -> leetspeak 3 -> e
        // Greek lookalikes (lowercase)
        "\u03b1": "a", // α
        "\u03b2": "b", // β
        "\u03b3": "y", // γ
        "\u03b4": "d", // δ
        "\u03b5": "e", // ε
        "\u03b6": "z", // ζ
        "\u03b7": "n", // η
        "\u03b9": "i", // ι
        "\u03ba": "k", // κ
        "\u03bc": "m", // μ
        "\u03bd": "v", // ν
        "\u03bf": "o", // ο
        "\u03c1": "p", // ρ
        "\u03c2": "s", // ς
        "\u03c3": "s", // σ
        "\u03c4": "t", // τ
        "\u03c5": "u", // υ
        "\u03c7": "x", // χ
        // Special Latin & symbol lookalikes
        "\u0131": "i", // ı
        "\u017f": "s", // ſ
        "\u2113": "l", // ℓ
        "\u00f8": "o", // ø
        "\u0142": "l", // ł
        "\u0111": "d", // đ
        "\u00e6": "ae", // æ
        "\u0153": "oe", // œ
        "\u00e4": "ae", // ä
        "\u00f6": "oe", // ö
        "\u00fc": "ue", // ü
        "\u00df": "ss"  // ß
    };

    const LEET_MAP_PRIMARY = {
        "0": "o",
        "1": "i",
        "2": "z",
        "3": "e",
        "4": "a",
        "5": "s",
        "6": "g",
        "7": "t",
        "8": "b",
        "9": "g",
        "@": "a",
        "$": "s",
        "€": "e",
        "£": "l",
        "!": "i",
        "|": "i",
        "+": "t"
    };

    const LEET_MAP_ALT_L = Object.assign({}, LEET_MAP_PRIMARY, {
        "1": "l",
        "|": "l"
    });

    const INLINE_SEPARATOR_RE = /[.\-_*\/~'·•:]/g;

    function preprocessRawText(text) {
        let s = String(text || "").normalize("NFKC");
        s = s.replace(INVISIBLE_CHARS_RE, "");
        s = s.toLowerCase();

        let mapped = "";
        for (let i = 0; i < s.length; i++) {
            const ch = s[i];
            if (Object.prototype.hasOwnProperty.call(HOMOGLYPH_MAP, ch)) {
                mapped += HOMOGLYPH_MAP[ch];
                continue;
            }
            const code = ch.charCodeAt(0);
            // Circled lowercase letters ⓐ..ⓩ (U+24D0..U+24E9)
            if (code >= 0x24d0 && code <= 0x24e9) {
                mapped += String.fromCharCode(97 + (code - 0x24d0));
                continue;
            }
            mapped += ch;
        }

        return mapped.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }

    function applyLeetMap(str, leetMap) {
        let out = "";
        for (let i = 0; i < str.length; i++) {
            const ch = str[i];
            out += Object.prototype.hasOwnProperty.call(leetMap, ch) ? leetMap[ch] : ch;
        }
        return out;
    }

    function addRepeatVariants(tok, set) {
        if (!tok) return;
        set.add(tok);
        if (/(.)\1{2,}/.test(tok)) {
            set.add(tok.replace(/(.)\1{2,}/g, "$1"));
            set.add(tok.replace(/(.)\1{2,}/g, "$1$1"));
        }
    }

    function splitWordBoundaryTokens(form, leetMap) {
        const spaced = form.replace(/[^a-z0-9@$€£!|+]/g, " ");
        const mapped = applyLeetMap(spaced, leetMap);
        return mapped.replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);
    }

    function collapseSeparatorToken(form, leetMap) {
        const collapsed = form.replace(INLINE_SEPARATOR_RE, "");
        const mapped = applyLeetMap(collapsed, leetMap);
        return mapped.replace(/[^a-z]/g, "");
    }

    function tokenizeNormalizedText(text) {
        const preprocessed = preprocessRawText(text);
        if (!preprocessed) return [];

        const rawChunks = preprocessed.split(/\s+/).filter(Boolean);
        const primaryStream = [];
        const tokenSet = new Set();

        for (let i = 0; i < rawChunks.length; i++) {
            const chunk = rawChunks[i];

            // Form A: strip edge punctuation including trailing/leading ! | +
            const formA = chunk
                .replace(/^[^a-z0-9@$€£]+/, "")
                .replace(/[^a-z0-9@$€£]+$/, "");

            // Form B: preserve leading ! or | when immediately followed by word chars (e.g. "!diot")
            const formB = chunk
                .replace(/^[^a-z0-9@$€£!|]+/, "")
                .replace(/[^a-z0-9@$€£]+$/, "");

            const forms = formA && formB && formA !== formB
                ? [formA, formB]
                : (formA ? [formA] : (formB ? [formB] : []));

            for (let fIdx = 0; fIdx < forms.length; fIdx++) {
                const form = forms[fIdx];
                const splitTokens = splitWordBoundaryTokens(form, LEET_MAP_PRIMARY);
                if (fIdx === 0) {
                    for (let k = 0; k < splitTokens.length; k++) {
                        primaryStream.push(splitTokens[k]);
                    }
                }
                for (let k = 0; k < splitTokens.length; k++) {
                    addRepeatVariants(splitTokens[k], tokenSet);
                }

                // Inline separator collapsing (e.g. s.e.x, s-e-x, a.l.k.o.h.o.l, se.x-party)
                if (INLINE_SEPARATOR_RE.test(form)) {
                    INLINE_SEPARATOR_RE.lastIndex = 0;
                    const collapsed = collapseSeparatorToken(form, LEET_MAP_PRIMARY);
                    if (collapsed) addRepeatVariants(collapsed, tokenSet);

                    if (/[-/]/.test(form)) {
                        const subParts = form.split(/[-/]+/).filter(Boolean);
                        for (let sIdx = 0; sIdx < subParts.length; sIdx++) {
                            const subCollapsed = collapseSeparatorToken(subParts[sIdx], LEET_MAP_PRIMARY);
                            if (subCollapsed) addRepeatVariants(subCollapsed, tokenSet);
                        }
                    }
                }

                // Secondary 1/| -> l variant when 1 or | appears (e.g. a1kohol, s1ut)
                if (/[1|]/.test(form)) {
                    const altSplit = splitWordBoundaryTokens(form, LEET_MAP_ALT_L);
                    for (let k = 0; k < altSplit.length; k++) {
                        addRepeatVariants(altSplit[k], tokenSet);
                    }
                    if (INLINE_SEPARATOR_RE.test(form)) {
                        INLINE_SEPARATOR_RE.lastIndex = 0;
                        const altCollapsed = collapseSeparatorToken(form, LEET_MAP_ALT_L);
                        if (altCollapsed) addRepeatVariants(altCollapsed, tokenSet);
                    }
                }
            }
        }

        // Collapse runs of 3+ consecutive single-letter tokens (e.g. "s e x", "s. e. x.")
        let runStart = -1;
        for (let i = 0; i <= primaryStream.length; i++) {
            const isSingle = i < primaryStream.length && primaryStream[i].length === 1;
            if (isSingle && runStart === -1) {
                runStart = i;
            } else if (!isSingle && runStart !== -1) {
                if (i - runStart >= 3) {
                    const joined = primaryStream.slice(runStart, i).join("");
                    addRepeatVariants(joined, tokenSet);
                }
                runStart = -1;
            }
        }

        return Array.from(tokenSet);
    }

    function normalizeProfanityText(text) {
        const preprocessed = preprocessRawText(text);
        if (!preprocessed) return "";
        const rawChunks = preprocessed.split(/\s+/).filter(Boolean);
        const out = [];
        for (let i = 0; i < rawChunks.length; i++) {
            const form = rawChunks[i]
                .replace(/^[^a-z0-9@$€£]+/, "")
                .replace(/[^a-z0-9@$€£]+$/, "");
            if (!form) continue;
            const tokens = splitWordBoundaryTokens(form, LEET_MAP_PRIMARY);
            for (let j = 0; j < tokens.length; j++) {
                out.push(tokens[j]);
            }
        }
        return out.join(" ").trim();
    }

    // Raw blocklists (normalized once at module initialization)
    const RAW_PROFANITY_WORDS = [
        "arschloch", "arschlöcher", "arsch", "ärsche", "wichser", "wichsers",
        "hurensohn", "hurensöhne", "hure", "schlampe", "schlampen", "fotze", "fotzen",
        "fick", "ficken", "fickt", "fickte", "fickst", "gefickt",
        "scheiße", "scheiß", "scheißen",
        "idiot", "idioten", "idiots", "vollidiot", "vollidioten",
        "drecksau", "bastard", "bastarde", "bastards",
        "spast", "spasti", "spastis",
        "nigger", "niggers", "neger", "schwuchtel", "schwuchteln",
        "fuck", "fucker", "fuckers", "fucking", "fucked", "fucks",
        "motherfucker", "motherfuckers", "motherfucking",
        "shit", "shits", "shitty", "bullshit",
        "bitch", "bitches", "bitching",
        "asshole", "assholes",
        "cunt", "cunts",
        "dickhead", "dickheads",
        "whore", "whores",
        "slut", "sluts",
        "faggot", "faggots",
        "retard", "retards", "retarded",
        "nazi", "nazis"
    ];

    const RAW_KIDS_BLOCKED_STEMS = [
        "alkohol", "alcohol", "glühwein", "gluhwein", "horny", "porno", "masturb",
        "onani", "blowjob", "handjob", "saufspiel", "komasaufen", "lapdance", "vibrator",
        "cocktail", "zigarett", "cigarett", "zigarr", "sexual", "sexuel",
        "betrunken", "besoffen"
    ];

    const RAW_KIDS_BLOCKED_WHOLE_WORDS = [
        "bier", "beer", "wein", "wine", "wijn", "vodka", "wodka", "tequila",
        "whiskey", "whisky", "rum", "gin", "schnaps", "likör", "likor", "sekt", "champagner",
        "champagne", "prosecco", "saufen", "drunk", "dronken", "shot", "shots", "promille", "kater",
        "sex", "sexy", "sexier", "sexiest", "geil", "geile", "geiler", "geiles", "porn",
        "nackt", "nackte", "nackten", "naked", "naakt", "nude", "nudes",
        "brust", "brüste", "boobs", "titten", "penis", "penisse", "vagina", "vaginas",
        "dick", "cock", "pussy", "dildo", "dildos",
        "orgasmus", "orgasmen", "orgasm", "orgasms", "blasen",
        "fick", "ficken", "fuck", "strip", "strippen", "stripper", "stripping",
        "dessous", "unterwäsche", "lingerie", "knutschen", "fummeln", "petting",
        "fetisch", "fetish", "bdsm", "swinger", "kondom", "kondome", "condom", "condoms",
        "twerk", "twerken", "twerking", "shisha", "joint", "joints", "weed", "weeds",
        "kiffen", "kiffer", "cannabis", "kokain", "cocaine", "drogen", "drugs"
    ];

    function normalizeSingleBlockEntry(entry) {
        const norm = normalizeProfanityText(entry);
        return norm.replace(/\s+/g, "");
    }

    const PROFANITY_WORD_SET = new Set(
        RAW_PROFANITY_WORDS.map(normalizeSingleBlockEntry).filter(Boolean)
    );

    const KIDS_BLOCKED_STEMS = Array.from(new Set(
        RAW_KIDS_BLOCKED_STEMS.map(normalizeSingleBlockEntry).filter(Boolean)
    ));

    const KIDS_BLOCKED_WHOLE_WORDS = new Set(
        RAW_KIDS_BLOCKED_WHOLE_WORDS
            .map(normalizeSingleBlockEntry)
            .filter((word) => word && !KIDS_BLOCKED_STEMS.some((stem) => word.startsWith(stem)))
    );

    function textContainsProfanity(text) {
        const tokens = tokenizeNormalizedText(text);
        for (let i = 0; i < tokens.length; i++) {
            if (PROFANITY_WORD_SET.has(tokens[i])) return true;
        }
        return false;
    }

    function textContainsKidsBlockedTerms(text) {
        const tokens = tokenizeNormalizedText(text);
        for (let i = 0; i < tokens.length; i++) {
            const word = tokens[i];
            if (KIDS_BLOCKED_WHOLE_WORDS.has(word)) return true;
            for (let j = 0; j < KIDS_BLOCKED_STEMS.length; j++) {
                if (word.startsWith(KIDS_BLOCKED_STEMS[j])) return true;
            }
        }
        return false;
    }

    function passChatFilter(text, opts) {
        opts = opts || {};
        if (opts.system) return true;
        const profanityEnabled = typeof opts.chatFilterEnabled === "boolean"
            ? opts.chatFilterEnabled
            : (typeof root !== "undefined" && typeof root.chatFilterEnabled === "boolean" ? root.chatFilterEnabled : true);
        if (profanityEnabled && textContainsProfanity(text)) {
            return false;
        }
        const kidsMode = typeof opts.isKidsMode === "boolean"
            ? opts.isKidsMode
            : (typeof root !== "undefined" && typeof root.isKidsMode === "function" ? Boolean(root.isKidsMode()) : false);
        const kidsContentFilterEnabled = typeof opts.kidsFilterEnabled === "boolean"
            ? opts.kidsFilterEnabled
            : (typeof root !== "undefined" && typeof root.kidsFilterEnabled === "boolean" ? root.kidsFilterEnabled : true);
        if (kidsMode && kidsContentFilterEnabled && textContainsKidsBlockedTerms(text)) {
            return false;
        }
        return true;
    }

    const api = {
        PROFANITY_WORD_SET,
        KIDS_BLOCKED_WHOLE_WORDS,
        KIDS_BLOCKED_STEMS,
        normalizeProfanityText,
        tokenizeNormalizedText,
        textContainsProfanity,
        textContainsKidsBlockedTerms,
        passChatFilter
    };

    if (typeof root !== "undefined" && root) {
        root.WopContentFilter = api;
    }
    if (typeof globalThis !== "undefined") {
        globalThis.__WOP_CONTENT_FILTER__ = api;
    }
})(typeof window !== "undefined" ? window : globalThis);
