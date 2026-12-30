import Grammar from './grammar.js';

/**
 * Spelling of quoted literals as written in the grammar, keyed by their lowercase form.
 *
 * Quoted ABNF literals are case-insensitive (RFC 5234, section 2.3) and the generated
 * parser stores them lowercased; only the grammar source keeps their spelling
 * (e.g. "$statusCode").
 *
 * @private
 */
export const literalSpellings = new Map();

// spelling of the words the literals consist of, e.g. `outputs` for ".outputs."
const keywordSpellings = new Map();

// bounded cache of normalized literal segments to avoid repeated regex replacement
const normalizedLiteralCache = new Map();
const MAX_CACHE_SIZE = 256;

// at least two letters, as single ones are the hexadecimal digits of HEXDIG
const keywordPattern = /\$?[a-z]{2,}/gi;

for (const [, literal] of String(new Grammar()).matchAll(/"([^"\n]*)"/g)) {
  const key = literal.toLowerCase();
  if (!literalSpellings.has(key)) literalSpellings.set(key, literal);
  if (literal.length > 1) normalizedLiteralCache.set(literal, literal);

  for (const [keyword] of literal.matchAll(keywordPattern)) {
    const keywordKey = keyword.toLowerCase();
    if (!keywordSpellings.has(keywordKey)) keywordSpellings.set(keywordKey, keyword);
  }
}

/**
 * Normalize text matched by quoted literals of the grammar to its canonical spelling.
 *
 * @private
 */
export const normalizeLiterals = (text) => {
  if (text.length <= 1) return text;

  const cached = normalizedLiteralCache.get(text);
  if (cached !== undefined) return cached;

  const normalized = text.replace(
    keywordPattern,
    (keyword) => keywordSpellings.get(keyword.toLowerCase()) ?? keyword,
  );
  if (normalizedLiteralCache.size < MAX_CACHE_SIZE) {
    normalizedLiteralCache.set(text, normalized);
  }
  return normalized;
};
