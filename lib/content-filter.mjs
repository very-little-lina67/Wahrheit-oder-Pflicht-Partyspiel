import '../js/content-filter.js';

const filter = globalThis.__WOP_CONTENT_FILTER__;

export const PROFANITY_WORD_SET = filter.PROFANITY_WORD_SET;
export const KIDS_BLOCKED_WHOLE_WORDS = filter.KIDS_BLOCKED_WHOLE_WORDS;
export const KIDS_BLOCKED_STEMS = filter.KIDS_BLOCKED_STEMS;
export const normalizeProfanityText = filter.normalizeProfanityText;
export const tokenizeNormalizedText = filter.tokenizeNormalizedText;
export const textContainsProfanity = filter.textContainsProfanity;
export const textContainsKidsBlockedTerms = filter.textContainsKidsBlockedTerms;
export const passChatFilter = filter.passChatFilter;
export default filter;
