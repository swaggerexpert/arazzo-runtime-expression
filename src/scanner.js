import normalize from './normalize.js';
import ArazzoRuntimeExpressionParseError from './errors/ArazzoRuntimeExpressionParseError.js';

/**
 * Tolerantly scan a string containing embedded {expression} patterns.
 *
 * An expression attempt is a span starting with `{$`. It ends at the first `}`
 * - no rule of the expression grammar can match `{` or `}`, so a valid
 * expression cannot extend past it. When `{` or the end of the string comes
 * before any `}`, the attempt is unterminated and scanning resumes at that `{`.
 * Everything outside of expression attempts is literal text.
 *
 * Returns a list of tokens covering the whole string:
 *  - { type: 'literal', text, start, length }
 *  - { type: 'expression', text, expression, start, length }
 *  - { type: 'invalid', text, expression, terminated, start, length }
 *
 * `text` is always the raw span; `expression` is the span without the braces.
 * Keywords of a valid `expression` are normalized to their canonical spelling.
 *
 * @private
 */
const scan = (str) => {
  const tokens = [];
  let position = 0;

  const pushLiteral = (end) => {
    if (end > position) {
      tokens.push({
        type: 'literal',
        text: str.slice(position, end),
        start: position,
        length: end - position,
      });
    }
  };

  while (position < str.length) {
    const start = str.indexOf('{$', position);

    if (start === -1) {
      pushLiteral(str.length);
      break;
    }

    pushLiteral(start);

    let end = start + 2;
    while (end < str.length && str[end] !== '{' && str[end] !== '}') {
      end += 1;
    }

    if (str[end] === '}') {
      const text = str.slice(start, end + 1);
      const expression = text.slice(1, -1);
      const length = end + 1 - start;

      // validates and normalizes in a single parse
      const normalized = normalize(expression);

      if (normalized !== undefined) {
        tokens.push({ type: 'expression', text, expression: normalized, start, length });
      } else {
        tokens.push({ type: 'invalid', text, expression, terminated: true, start, length });
      }
      position = end + 1;
    } else {
      // unterminated attempt - resume at the `{` (if any), it may start a new attempt
      const text = str.slice(start, end);
      tokens.push({
        type: 'invalid',
        text,
        expression: text.slice(1),
        terminated: false,
        start,
        length: end - start,
      });
      position = end;
    }
  }

  return tokens;
};

/**
 * Information about an invalid expression attempt, as passed to `onError`
 * of `interpolate` and `extract`: { text, start, length, error }.
 *
 * @private
 */
export const invalidAttemptInfo = ({ text, expression, start, length, terminated }) => {
  let error;

  return {
    text,
    start,
    length,
    // created lazily - capturing a stack trace for every invalid attempt is costly
    get error() {
      if (error === undefined) {
        const message = terminated
          ? `Invalid runtime expression "${text}" at position ${start}`
          : `Unterminated runtime expression "${text}" at position ${start}`;
        error = new ArazzoRuntimeExpressionParseError(message, {
          runtimeExpression: expression,
          start,
          length,
        });
      }
      return error;
    },
  };
};

export default scan;
