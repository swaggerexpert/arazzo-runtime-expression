import scan, { invalidAttemptInfo, scanStrict } from './scanner.js';

/**
 * Extract runtime expressions from a string containing embedded {expression} patterns.
 *
 * In strict mode (default) the whole string must parse as an expression-string,
 * otherwise an empty array is returned. With `strict: false`, any `{` not followed
 * by `$` is treated as literal text and every valid `{$...}` span is extracted;
 * invalid expression attempts are skipped. Each of them is reported to `onError`,
 * when given, with the same information `interpolate` passes to its `onError`;
 * its return value is ignored, as there is nothing to replace. `onError` is
 * ignored in strict mode.
 *
 * Keywords of the extracted expressions are normalized to their canonical spelling,
 * the same way as `interpolate` passes them to its `resolver`.
 *
 * @example
 *
 * extract('{$url}'); // => ['$url']
 * extract('id={$inputs.id}&name={$inputs.name}'); // => ['$inputs.id', '$inputs.name']
 * extract('{"id": "{$inputs.id}"}', { strict: false }); // => ['$inputs.id']
 *
 * const errors = [];
 * extract('x={$inputs.}&y={$inputs.ok}', { strict: false, onError: (info) => errors.push(info) });
 * // => ['$inputs.ok'], errors[0].text === '{$inputs.}'
 */
const extract = (str, { strict = true, onError } = {}) => {
  if (typeof str !== 'string') {
    return [];
  }

  if (strict === false) {
    if (str.indexOf('{$') === -1) {
      return [];
    }

    const expressions = [];
    for (const token of scan(str)) {
      if (token.type === 'expression') {
        expressions.push(token.expression);
      } else if (token.type === 'invalid' && typeof onError === 'function') {
        onError(invalidAttemptInfo(token));
      }
    }
    return expressions;
  }

  // Without `{`, a string either contains only literal characters (0 expressions)
  // or a stray `}` (invalid) — both produce [].
  if (str.indexOf('{') === -1) {
    return [];
  }

  const spans = scanStrict(str);
  if (spans === null) {
    return [];
  }

  const expressions = [];
  for (let i = 0; i < spans.length; i += 1) {
    expressions.push(spans[i].expression);
  }
  return expressions;
};

export default extract;
