import normalize from './normalize.js';
import ArazzoRuntimeExpressionParseError from './errors/ArazzoRuntimeExpressionParseError.js';

const CHAR_DOLLAR = 36; // '$'
const CHAR_OPEN_BRACE = 123; // '{'
const CHAR_CLOSE_BRACE = 125; // '}'

/**
 * Strictly scan a string according to the `expression-string` grammar rule:
 *   expression-string   = *( literal-char / embedded-expression )
 *   embedded-expression = "{" expression "}"
 *   literal-char        = %x00-7A / %x7C / %x7E-10FFFF  (anything except `{` and `}`)
 *
 * Because every character other than `{` and `}` is a valid `literal-char` and no rule
 * of `expression` can match `{` or `}`, scanning brace spans and validating/normalizing
 * each embedded expression matches the ABNF grammar exactly without allocating per-character
 * `literal-char` CST nodes.
 *
 * Returns an array of `{ start, end, expression }` spans for valid strings, or `null`
 * when the string cannot match `expression-string`.
 *
 * @private
 */
export const scanStrict = (str) => {
  let open = str.indexOf('{');
  if (open === -1) {
    return str.indexOf('}') === -1 ? [] : null;
  }

  let close = str.indexOf('}');
  const spans = [];

  while (open !== -1) {
    // Unclosed `{` or stray `}` before `{`.
    if (close === -1 || close < open) {
      return null;
    }

    const nextOpen = str.indexOf('{', open + 1);
    // Nested `{` before closing `}` cannot belong to `expression`.
    if (nextOpen !== -1 && nextOpen < close) {
      return null;
    }

    // Every runtime expression starts with `$`; also rejects empty `{}`.
    if (str.charCodeAt(open + 1) !== CHAR_DOLLAR) {
      return null;
    }

    const normalized = normalize(str.slice(open + 1, close));
    if (normalized === undefined) {
      return null;
    }

    spans.push({ start: open, end: close + 1, expression: normalized });
    open = nextOpen;
    close = str.indexOf('}', close + 1);
  }

  // Trailing stray `}` after the last embedded expression.
  if (close !== -1) {
    return null;
  }

  return spans;
};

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
    while (end < str.length) {
      const code = str.charCodeAt(end);
      if (code === CHAR_OPEN_BRACE || code === CHAR_CLOSE_BRACE) break;
      end += 1;
    }

    if (end < str.length && str.charCodeAt(end) === CHAR_CLOSE_BRACE) {
      const text = str.slice(start, end + 1);
      const expression = str.slice(start + 1, end);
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
        expression: str.slice(start + 1, end),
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
