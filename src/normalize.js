const keywords = new Map(
  [
    '$url',
    '$method',
    '$statusCode',
    '$self',
    '$request',
    '$response',
    '$message',
    '$inputs',
    '$outputs',
    '$steps',
    '$workflows',
    '$sourceDescriptions',
    '$components',
    'header',
    'query',
    'path',
    'body',
    'payload',
    'inputs',
    'outputs',
    'steps',
    'parameters',
    'successActions',
    'failureActions',
  ].map((keyword) => [keyword.toLowerCase(), keyword]),
);

const normalizeKeyword = (text) => keywords.get(text.toLowerCase()) ?? text;
const normalizeLastKeyword = (match, prefix, keyword) => prefix + normalizeKeyword(keyword);

/**
 * Normalize keywords of a valid runtime expression to their canonical spelling.
 *
 * The grammar matches keywords in any case. Names, ids and the opaque reference
 * of `$sourceDescriptions` are kept as written.
 *
 * @example
 *
 * normalize('$INPUTS.clientId'); // => '$inputs.clientId'
 *
 * @private
 */
const normalize = (expression) =>
  expression
    .replace(/^\$[a-z]+/i, normalizeKeyword)
    .replace(/^(\$(?:request|response|message|components)\.)([a-z]+)/i, normalizeLastKeyword)
    .replace(/^(\$(?:steps|workflows)\.[a-z0-9_-]+\.)([a-z]+)/i, normalizeLastKeyword);

export default normalize;
