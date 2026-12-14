import test from 'node:test';
import assert from 'node:assert/strict';
import {
    PROFANITY_WORD_SET,
    KIDS_BLOCKED_WHOLE_WORDS,
    KIDS_BLOCKED_STEMS,
    normalizeProfanityText,
    textContainsProfanity,
    textContainsKidsBlockedTerms,
    passChatFilter
} from '../lib/content-filter.mjs';
import {
    evaluateLobbyDataPolicy,
    sanitizeLobbyStateForPolicy
} from '../lib/lobby-policy.mjs';

test('blocklists are normalized once and contain no redundant stem overlaps', () => {
    assert.ok(PROFANITY_WORD_SET.has('scheisse'));
    assert.ok(!PROFANITY_WORD_SET.has('scheiße'));
    assert.ok(KIDS_BLOCKED_STEMS.includes('alkohol'));
    assert.ok(KIDS_BLOCKED_STEMS.includes('alcohol'));
    assert.ok(KIDS_BLOCKED_STEMS.includes('gluehwein'));
    assert.ok(!KIDS_BLOCKED_WHOLE_WORDS.has('alkohol'));
    assert.ok(!KIDS_BLOCKED_WHOLE_WORDS.has('alcohol'));
    assert.ok(!KIDS_BLOCKED_WHOLE_WORDS.has('horny'));
    assert.ok(!KIDS_BLOCKED_WHOLE_WORDS.has('porno'));
    assert.ok(!KIDS_BLOCKED_WHOLE_WORDS.has('gluehwein'));
});

test('benign words containing blocked substrings or stems are allowed', () => {
    const benignInputs = [
        'Wir machen einen Marsch durch den Wald',
        'Der Barsch schwimmt im See',
        'Das Wetter ist heute etwas harsch',
        'Achtung, thorny bush ahead!',
        'Greetings from Scunthorpe',
        'Der Kapitaen nutzt einen Sextant',
        'Ein tolles Sextett auf der Buehne',
        'Ich muss vor Lachen weinen',
        'Weintrauben und Wasser zum Snack',
        'Ein kleines rosa Schwein',
        'Der Cockatoo im Zoo',
        'Ein Blick ins Cockpit',
        'Dicke Winterjacke anziehen',
        'Die ganze Klasse lacht zusammen',
        'Brustschwimmen im Freibad',
        'Living in a condominium',
        'Hallo zusammen!! Alles super 18+ frei, z. B. ein Hund'
    ];

    for (const input of benignInputs) {
        assert.equal(textContainsProfanity(input), false, `Profanity false positive: ${input}`);
        assert.equal(textContainsKidsBlockedTerms(input), false, `Kids filter false positive: ${input}`);
        assert.equal(passChatFilter(input, { isKidsMode: true }), true, `Chat filter false positive: ${input}`);
    }
});

test('profanity uses whole-word boundaries while still catching direct profanity', () => {
    assert.equal(textContainsProfanity('marsch'), false);
    assert.equal(textContainsProfanity('marschieren'), false);
    assert.equal(textContainsProfanity('scunthorpe'), false);

    assert.equal(textContainsProfanity('Du Arsch'), true);
    assert.equal(textContainsProfanity('Arsch!'), true);
    assert.equal(textContainsProfanity('Scheiße'), true);
    assert.equal(textContainsProfanity('ficken'), true);
    assert.equal(textContainsProfanity('fuck'), true);
    assert.equal(textContainsProfanity('cunt'), true);
});

test('obfuscation with separators, homoglyphs, zero-width chars, and leetspeak is blocked', () => {
    const kidsObfuscations = [
        's.e.x',
        'S-E-X',
        's_e_x',
        's*e*x',
        's e x',
        's. e. x.',
        's . e . x',
        'se.x-party',
        'a.l.k.o.h.o.l',
        'a l k o h o l',
        'f.u.c.k',
        'f u c k',
        '\u0455\u0435\u0445', // Cyrillic ѕех
        '\u0430lk\u043eh\u043el', // Cyrillic а + о in alkohol
        '\uff53\uff45\uff58', // Fullwidth ｓｅｘ
        '\u24e2\u24d4\u24e7', // Circled ⓢⓔⓧ
        's\u200Be\u200Bx', // Zero-width spaces
        'séx',
        '$ex',
        '5ex',
        's3x',
        's€x',
        'a1kohol',
        '@lk0h0l',
        'b1er',
        '8ier',
        '7itten',
        'seeeex',
        'biiiier'
    ];

    for (const input of kidsObfuscations) {
        assert.equal(
            passChatFilter(input, { isKidsMode: true }),
            false,
            `Expected kids filter to block obfuscation: ${input}`
        );
    }

    const profanityObfuscations = [
        'f.u.c.k',
        'f u c k',
        'fu\u0441k', // Cyrillic с
        '\u03b1rsch', // Greek α
        '@rsch',
        '4r$ch',
        'b!tch',
        '!diot',
        's1ut',
        '$ch3i$$e',
        'fuuuuck',
        'scheeeisse'
    ];

    for (const input of profanityObfuscations) {
        assert.equal(
            textContainsProfanity(input),
            true,
            `Expected profanity filter to block obfuscation: ${input}`
        );
    }
});

test('inflections are matched cleanly via stems and normalized word forms', () => {
    const blockedKidsInflections = [
        'alkoholisch',
        'Alkoholiker',
        'alcoholic',
        'alcohols',
        'Glühweine',
        'gluhwein',
        'masturbieren',
        'Masturbation',
        'onanieren',
        'Pornos',
        'Pornografie',
        'Cocktails',
        'Zigaretten',
        'cigarettes',
        'Betrunkene',
        'besoffener'
    ];

    for (const word of blockedKidsInflections) {
        assert.equal(textContainsKidsBlockedTerms(word), true, `Expected inflection blocked in kids mode: ${word}`);
    }

    const blockedProfanityInflections = [
        'Arschlöcher',
        'Idioten',
        'Bastarde',
        'fucking',
        'fucked',
        'bitches',
        'retarded',
        'nazis'
    ];

    for (const word of blockedProfanityInflections) {
        assert.equal(textContainsProfanity(word), true, `Expected profanity inflection blocked: ${word}`);
    }
});

test('punctuation around blocked and benign words behaves correctly', () => {
    assert.equal(normalizeProfanityText('Sch3ißé!'), 'scheisse');
    assert.equal(textContainsProfanity('Arsch!'), true);
    assert.equal(textContainsProfanity('"Fuck"?'), true);
    assert.equal(textContainsProfanity('(idiot)'), true);
    assert.equal(textContainsKidsBlockedTerms('Bier!'), true);
    assert.equal(textContainsKidsBlockedTerms('!sex!'), true);
    assert.equal(textContainsKidsBlockedTerms('(Vodka),'), true);
    assert.equal(textContainsKidsBlockedTerms('S.e.x.!'), true);
    assert.equal(textContainsProfanity('Hallo!!'), false);
    assert.equal(textContainsKidsBlockedTerms('Wasser!'), false);
});

test('server-side lobby policy prevents localStorage and socket bypasses in kids mode', () => {
    const kidsLobby = {
        code: 'kids123',
        hostEmail: 'host@example.com',
        settings: { lobbyMode: 'kids' },
        state: { started: true, gameStarted: true, lobbyMode: 'kids', chatFilterEnabled: true }
    };

    // Client tampered localStorage to 'adult' and sends blocked chat, private message, task, and answer
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'CHAT_MSG', sender: 'Kid', text: 'Trinke ein Bier!' }).allowed,
        false
    );
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'PRIVATE_MSG', sender: 'Kid', to: 'P2', text: 's.e.x' }).allowed,
        false
    );
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'SHOW_TASK', taskText: 'Hol dir einen Cocktail' }).allowed,
        false
    );
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'SHOW_RESULT', taskText: 'Frage', resultText: 'Antwort: "@lk0h0l"' }).allowed,
        false
    );

    // Safe kids task/chat is allowed
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'SHOW_TASK', taskText: 'Mach 5 Hampelmaenner!' }).allowed,
        true
    );

    // Player status cannot inject horny/alcohol in kids mode
    const statusRes = evaluateLobbyDataPolicy(kidsLobby, {
        type: 'PLAYER_STATUS',
        playerName: 'Kid',
        toilet: 40,
        horny: 90,
        alcohol: 80,
        thirst: 25,
        energy: 75
    });
    assert.equal(statusRes.allowed, true);
    assert.equal(statusRes.data.horny, 0);
    assert.equal(statusRes.data.alcohol, 0);
    assert.equal(statusRes.data.toilet, 40);

    // Non-host or post-start cannot flip lobbyMode to adult
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'SET_LOBBY_MODE', lobbyMode: 'adult' }, { isHostSender: false }).allowed,
        false
    );
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'SET_LOBBY_MODE', lobbyMode: 'adult' }, { isHostSender: true }).allowed,
        false
    );

    // Non-admin cannot disable profanity filter
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'CHAT_FILTER_SET', enabled: false }, { isAdminSender: false }).allowed,
        false
    );

    // Pre-game host CAN change mode before game starts
    const preGameLobby = {
        ...kidsLobby,
        state: { started: false, gameStarted: false, lobbyMode: 'kids' }
    };
    assert.equal(
        evaluateLobbyDataPolicy(preGameLobby, { type: 'SET_LOBBY_MODE', lobbyMode: 'adult' }, { isHostSender: true }).allowed,
        true
    );

    // Tampered state_sync cannot downgrade kids mode or persist blocked content
    const sanitized = sanitizeLobbyStateForPolicy(kidsLobby, {
        lobbyMode: 'adult',
        currentTaskText: 'Trink einen Schnaps',
        currentSharedResult: {
            targetPlayer: 'Kid',
            choice: 'truth',
            taskText: 'Sage etwas',
            resultText: 'Antwort: "s.e.x"'
        },
        playerStatuses: {
            Kid: { toilet: 30, horny: 99, alcohol: 88, thirst: 50, energy: 70 }
        },
        chatMessages: [
            { sender: 'System', text: 'Spiel gestartet' },
            { sender: 'Evil', text: 'a.l.k.o.h.o.l' },
            { sender: 'Good', text: 'Viel Spass!' }
        ]
    });

    assert.equal(sanitized.lobbyMode, 'kids');
    assert.equal(sanitized.currentTaskText, '');
    assert.equal(sanitized.currentSharedResult.resultText, '');
    assert.equal(sanitized.playerStatuses.Kid.horny, 0);
    assert.equal(sanitized.playerStatuses.Kid.alcohol, 0);
    assert.equal(sanitized.chatMessages.length, 2);
});

test('admin/master filter toggles independently control profanity and kids filters while blocking non-admins', () => {
    // Independent passChatFilter flags
    assert.equal(passChatFilter('idiot', { isKidsMode: true, chatFilterEnabled: false, kidsFilterEnabled: true }), true);
    assert.equal(passChatFilter('Bier', { isKidsMode: true, chatFilterEnabled: false, kidsFilterEnabled: true }), false);
    assert.equal(passChatFilter('Bier', { isKidsMode: true, chatFilterEnabled: true, kidsFilterEnabled: false }), true);
    assert.equal(passChatFilter('idiot', { isKidsMode: true, chatFilterEnabled: true, kidsFilterEnabled: false }), false);
    assert.equal(passChatFilter('fuck', { isKidsMode: true, chatFilterEnabled: false, kidsFilterEnabled: false }), true);
    assert.equal(passChatFilter('fuck', { isKidsMode: false, chatFilterEnabled: false, kidsFilterEnabled: true }), true);

    const kidsLobby = {
        code: 'kidsadmin',
        hostEmail: 'host@example.com',
        settings: { lobbyMode: 'kids' },
        state: { started: true, gameStarted: true, lobbyMode: 'kids', chatFilterEnabled: true, kidsFilterEnabled: true }
    };

    // Non-admins cannot toggle either filter
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'CHAT_FILTER_SET', enabled: false }, { isAdminSender: false, isHostSender: true }).allowed,
        false
    );
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'KIDS_FILTER_SET', enabled: false }, { isAdminSender: false, isHostSender: true }).allowed,
        false
    );
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'CONTENT_FILTERS_SET', chatFilterEnabled: false, kidsFilterEnabled: false }, { isAdminSender: false }).allowed,
        false
    );

    // Admins/Masters CAN toggle both filters
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'CHAT_FILTER_SET', enabled: false }, { isAdminSender: true }).allowed,
        true
    );
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'KIDS_FILTER_SET', enabled: false }, { isAdminSender: true }).allowed,
        true
    );
    assert.equal(
        evaluateLobbyDataPolicy(kidsLobby, { type: 'CONTENT_FILTERS_SET', chatFilterEnabled: false, kidsFilterEnabled: true }, { isAdminSender: true }).allowed,
        true
    );

    // When admin disables kidsFilterEnabled but keeps chatFilterEnabled on:
    const lobbyKidsFilterOff = {
        ...kidsLobby,
        state: { ...kidsLobby.state, chatFilterEnabled: true, kidsFilterEnabled: false }
    };
    assert.equal(
        evaluateLobbyDataPolicy(lobbyKidsFilterOff, { type: 'SHOW_TASK', taskText: 'Trinke ein Bier' }).allowed,
        true
    );
    assert.equal(
        evaluateLobbyDataPolicy(lobbyKidsFilterOff, { type: 'SHOW_TASK', taskText: 'Du Idiot' }).allowed,
        false
    );

    // Host state_sync cannot tamper server-authoritative filter flags
    const tamperedSync = sanitizeLobbyStateForPolicy(kidsLobby, {
        lobbyMode: 'kids',
        chatFilterEnabled: false,
        kidsFilterEnabled: false,
        currentTaskText: 'Trink einen Schnaps'
    });
    assert.equal(tamperedSync.chatFilterEnabled, true);
    assert.equal(tamperedSync.kidsFilterEnabled, true);
    assert.equal(tamperedSync.currentTaskText, '');
});

