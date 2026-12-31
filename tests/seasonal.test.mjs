import test from 'node:test';
import assert from 'node:assert/strict';
import {
    getAdventSundaysForYear,
    getAdventSundayIndex,
    isAdventSunday,
    getChristmasSeasonStartKey,
    isXmasAdultSeason,
    isHeiligabendSpecial,
    getHeiligabendBadgeId,
    isSilvesterSeason,
    isSilvesterFireworksDay,
    normalizeLobbyMode,
    isLobbyKidsMode,
    isLobbySilvesterKidsMode,
    isLobbySilvesterAdultMode,
    isHalloweenDay,
    isValentineDay,
    isLobbyHalloweenMode,
    isLobbyValentineMode,
    isLobbyPartyWildMode,
    isValidBirthDateString,
    isBirthdayToday,
    getBirthdayBadgeId,
    evaluateLobbyDataPolicy,
    sanitizeLobbyStateForPolicy
} from '../lib/lobby-policy.mjs';

test('getAdventSundaysForYear computes exact 4 Advent Sundays for multiple years', () => {
    assert.deepEqual(getAdventSundaysForYear(2026), ['2026-11-29', '2026-12-06', '2026-12-13', '2026-12-20']);
    assert.deepEqual(getAdventSundaysForYear(2027), ['2027-11-28', '2027-12-05', '2027-12-12', '2027-12-19']);
    assert.deepEqual(getAdventSundaysForYear(2028), ['2028-12-03', '2028-12-10', '2028-12-17', '2028-12-24']);
    assert.deepEqual(getAdventSundaysForYear(2029), ['2029-12-02', '2029-12-09', '2029-12-16', '2029-12-23']);
    assert.deepEqual(getAdventSundaysForYear(2030), ['2030-12-01', '2030-12-08', '2030-12-15', '2030-12-22']);
    assert.deepEqual(getAdventSundaysForYear(2033), ['2033-11-27', '2033-12-04', '2033-12-11', '2033-12-18']);
});

test('isAdventSunday and getAdventSundayIndex match every Advent Sunday and reject other days', () => {
    assert.equal(getAdventSundayIndex('2026-11-29'), 1);
    assert.equal(getAdventSundayIndex('2026-12-20'), 4);
    assert.equal(isAdventSunday('2027-11-28'), true);
    assert.equal(getAdventSundayIndex('2027-12-12'), 3);
    assert.equal(isAdventSunday('2028-12-24'), true);
    assert.equal(getAdventSundayIndex('2028-12-24'), 4);
    assert.equal(isAdventSunday('2026-12-07'), false);
    assert.equal(getAdventSundayIndex('2026-12-24'), 0);
});

test('Christmas Special and Christmas Eve gift recur every year at the same time', () => {
    assert.equal(getChristmasSeasonStartKey(2026), '2026-11-29');
    assert.equal(getChristmasSeasonStartKey(2027), '2027-11-28');
    assert.equal(getChristmasSeasonStartKey(2028), '2028-11-29');
    assert.equal(getChristmasSeasonStartKey(2033), '2033-11-27');

    for (const yr of [2026, 2027, 2028, 2030]) {
        assert.equal(isXmasAdultSeason(`${yr}-11-29`), true);
        assert.equal(isXmasAdultSeason(`${yr}-12-24`), true);
        assert.equal(isXmasAdultSeason(`${yr}-12-28`), true);
        assert.equal(isXmasAdultSeason(`${yr}-12-29`), false);
        assert.equal(isHeiligabendSpecial(`${yr}-12-23`), false);
        assert.equal(isHeiligabendSpecial(`${yr}-12-24`), true);
        assert.equal(isHeiligabendSpecial(`${yr}-12-25`), false);
        assert.equal(getHeiligabendBadgeId(`${yr}-12-24`), `🎄 Heiligabend ${yr}`);
    }
    assert.equal(isXmasAdultSeason('2027-11-28'), true);
    assert.equal(isXmasAdultSeason('2033-11-27'), true);
});

test('Silvester season and Fireworks background activate from Dec 29 through Jan 1 and turn off on Jan 2 every year', () => {
    for (const yr of [2026, 2027, 2028, 2030]) {
        assert.equal(isSilvesterSeason(`${yr}-12-28`), false);
        assert.equal(isSilvesterSeason(`${yr}-12-29`), true);
        assert.equal(isSilvesterSeason(`${yr}-12-30`), true);
        assert.equal(isSilvesterSeason(`${yr}-12-31`), true);
        assert.equal(isSilvesterSeason(`${yr + 1}-01-01`), true);
        assert.equal(isSilvesterSeason(`${yr + 1}-01-02`), false);

        assert.equal(isSilvesterFireworksDay(`${yr}-12-28`), false);
        assert.equal(isSilvesterFireworksDay(`${yr}-12-29`), true);
        assert.equal(isSilvesterFireworksDay(`${yr}-12-30`), true);
        assert.equal(isSilvesterFireworksDay(`${yr}-12-31`), true);
        assert.equal(isSilvesterFireworksDay(`${yr + 1}-01-01`), true);
        assert.equal(isSilvesterFireworksDay(`${yr + 1}-01-02`), false);
    }
});

test('Silvester Special Kids & Family and Adults 18+ modes follow seasonal window and enforce kids safety policy', () => {
    assert.equal(normalizeLobbyMode('silvester_kids', '2026-12-28'), 'kids');
    assert.equal(normalizeLobbyMode('silvester_kids', '2026-12-31'), 'silvester_kids');
    assert.equal(normalizeLobbyMode('silvester_kids', '2027-01-01'), 'silvester_kids');
    assert.equal(normalizeLobbyMode('silvester_kids', '2027-01-02'), 'kids');

    assert.equal(normalizeLobbyMode('silvester_adult', '2026-12-28'), 'adult');
    assert.equal(normalizeLobbyMode('silvester_adult', '2026-12-31'), 'silvester_adult');
    assert.equal(normalizeLobbyMode('silvester_adult', '2027-01-01'), 'silvester_adult');
    assert.equal(normalizeLobbyMode('silvester_adult', '2027-01-02'), 'adult');

    const kidsLobby = { settings: { lobbyMode: 'silvester_kids' }, state: { started: false } };
    assert.equal(isLobbyKidsMode(kidsLobby), true);
    assert.equal(isLobbySilvesterKidsMode(kidsLobby), true);
    assert.equal(isLobbySilvesterAdultMode(kidsLobby), false);

    // Alcohol & 18+ terms must be blocked in silvester_kids
    const blockedRes = evaluateLobbyDataPolicy(kidsLobby, { type: 'SHOW_TASK', taskText: 'Trinke einen Vodka Shot!' });
    assert.equal(blockedRes.allowed, false);
    assert.equal(blockedRes.reason, 'kids_mode');

    // Status sliders must be zeroed for horny & alcohol
    const sanitized = sanitizeLobbyStateForPolicy(kidsLobby, {
        playerStatuses: { Alex: { bladder: 40, thirst: 20, horny: 80, alcohol: 60 } }
    });
    assert.equal(sanitized.playerStatuses.Alex.horny, 0);
    assert.equal(sanitized.playerStatuses.Alex.alcohol, 0);

    const adultLobby = { settings: { lobbyMode: 'silvester_adult' }, state: { started: false } };
    assert.equal(isLobbyKidsMode(adultLobby), false);
    assert.equal(isLobbySilvesterAdultMode(adultLobby), true);
    assert.equal(isLobbySilvesterKidsMode(adultLobby), false);
});

test('Halloween mode is only active on Oct 31 and Valentine mode is only active on Feb 14 every year', () => {
    for (const yr of [2026, 2027, 2028, 2030]) {
        assert.equal(isHalloweenDay(`${yr}-10-30`), false);
        assert.equal(isHalloweenDay(`${yr}-10-31`), true);
        assert.equal(isHalloweenDay(`${yr}-11-01`), false);
        assert.equal(normalizeLobbyMode('halloween', `${yr}-10-30`), 'adult');
        assert.equal(normalizeLobbyMode('halloween', `${yr}-10-31`), 'halloween');
        assert.equal(normalizeLobbyMode('halloween', `${yr}-11-01`), 'adult');

        assert.equal(isValentineDay(`${yr}-02-13`), false);
        assert.equal(isValentineDay(`${yr}-02-14`), true);
        assert.equal(isValentineDay(`${yr}-02-15`), false);
        assert.equal(normalizeLobbyMode('valentine', `${yr}-02-13`), 'adult');
        assert.equal(normalizeLobbyMode('valentine', `${yr}-02-14`), 'valentine');
        assert.equal(normalizeLobbyMode('valentine', `${yr}-02-15`), 'adult');
    }
    assert.equal(typeof isLobbyHalloweenMode, 'function');
    assert.equal(typeof isLobbyValentineMode, 'function');
});

test('Birthday validation and matching handle valid dates, reject future/invalid dates, and handle Feb 29', () => {
    assert.equal(isValidBirthDateString('1998-05-12', '2026-12-31'), true);
    assert.equal(isValidBirthDateString('2000-02-29', '2026-12-31'), true);
    assert.equal(isValidBirthDateString('2025-02-29', '2026-12-31'), false);
    assert.equal(isValidBirthDateString('2027-01-01', '2026-12-31'), false);
    assert.equal(isValidBirthDateString('1899-12-31', '2026-12-31'), false);
    assert.equal(isValidBirthDateString('not-a-date', '2026-12-31'), false);

    assert.equal(isBirthdayToday('1998-12-31', '2026-12-31'), true);
    assert.equal(isBirthdayToday('1998-12-31', '2026-12-30'), false);
    assert.equal(isBirthdayToday('2000-02-29', '2026-02-28'), true);
    assert.equal(isBirthdayToday('2000-02-29', '2028-02-29'), true);
    assert.equal(isBirthdayToday('2000-02-29', '2028-02-28'), false);
    assert.equal(getBirthdayBadgeId('2026-12-31'), '🎂 Geburtstag 2026');
});

test('Party Extreme (party_wild) mode is available year-round, accepts aliases, and stays strictly separate from kids modes', () => {
    for (const dateKey of ['2026-02-14', '2026-07-01', '2026-10-31', '2026-12-31', '2027-01-02']) {
        assert.equal(normalizeLobbyMode('party_wild', dateKey), 'party_wild');
        assert.equal(normalizeLobbyMode('party-wild', dateKey), 'party_wild');
        assert.equal(normalizeLobbyMode('adult_wild', dateKey), 'party_wild');
        assert.equal(normalizeLobbyMode('party_extreme', dateKey), 'party_wild');
        assert.equal(normalizeLobbyMode('extreme_18', dateKey), 'party_wild');
    }
    const partyWildLobby = { settings: { lobbyMode: 'party_wild' }, state: { started: false } };
    assert.equal(isLobbyPartyWildMode(partyWildLobby), true);
    assert.equal(isLobbyKidsMode(partyWildLobby), false);
    assert.equal(isLobbySilvesterKidsMode(partyWildLobby), false);

    const kidsLobby = { settings: { lobbyMode: 'kids' }, state: { started: false } };
    assert.equal(isLobbyPartyWildMode(kidsLobby), false);
    assert.equal(isLobbyKidsMode(kidsLobby), true);
});

