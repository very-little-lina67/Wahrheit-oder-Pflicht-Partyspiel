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
    isSilvesterFireworksDay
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
