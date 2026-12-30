import { Parser } from 'apg-lite';

import Grammar from './grammar.js';
import { normalizeLiterals } from './literals.js';

/**
 * Grammar rules matching names, ids and other values that are kept as written.
 *
 * @private
 */
export const valueRules = new Set([
  'token',
  'name',
  'json-pointer',
  'input-name',
  'output-name',
  'step-id',
  'workflow-id',
  'workflow-field-name',
  'source-name',
  'source-reference-id',
  'component-name',
]);

const grammar = new Grammar();
const valueRuleFlags = grammar.rules.map((rule) => valueRules.has(rule.lower));

// Lightweight apg-lite AST hook that records only matched `valueRules` spans
// without per-parse rule-name lookups or CST node/string allocations.
const spanStarts = [];
const spanLengths = [];
let spanCount = 0;
let parsedCharsLength = 0;

const valueSpanCollector = {
  init(_rules, _udts, chars) {
    spanCount = 0;
    parsedCharsLength = chars.length;
  },
  ruleDefined(index) {
    return valueRuleFlags[index];
  },
  udtDefined() {
    return false;
  },
  down() {},
  up(_index, _name, phraseIndex, phraseLength) {
    spanStarts[spanCount] = phraseIndex;
    spanLengths[spanCount] = phraseLength;
    spanCount += 1;
  },
  getLength() {
    return spanCount;
  },
  setLength(length) {
    spanCount = length;
  },
};

const parser = new Parser();
parser.ast = valueSpanCollector;
const MAX_SHARED_INPUT_LENGTH = 4096;

const advanceCodePoints = (str, utf16Offset, codePointCount) => {
  let offset = utf16Offset;
  for (let i = 0; i < codePointCount; i += 1) {
    offset += str.codePointAt(offset) > 0xffff ? 2 : 1;
  }
  return offset;
};

/**
 * Get text of an `expression` CST node with keywords in their canonical spelling.
 *
 * The grammar matches keywords in any case. All text of the node that doesn't belong
 * to a value rule is matched by quoted literals, i.e. it consists of keywords.
 *
 * @private
 */
export const normalizeNode = (node) => {
  if (valueRules.has(node.type)) return node.text;

  let output = '';
  let offset = 0; // in node.text
  let position = node.start; // in the units of CST positions

  for (const child of node.children) {
    // text between children is ASCII, so its length is the same in both units
    const childOffset = offset + child.start - position;

    if (childOffset > offset) {
      output += normalizeLiterals(node.text.slice(offset, childOffset));
    }
    output += normalizeNode(child);
    offset = childOffset + child.text.length;
    position = child.start + child.length;
  }

  return offset < node.text.length ? output + normalizeLiterals(node.text.slice(offset)) : output;
};

/**
 * Normalize keywords of a runtime expression to their canonical spelling.
 * Returns undefined when the expression is invalid.
 *
 * @example
 *
 * normalize('$INPUTS.clientId'); // => '$inputs.clientId'
 *
 * @private
 */
const normalize = (expression) => {
  // every valid runtime expression starts with `$` and has length >= 4 (`$url`)
  if (typeof expression !== 'string' || expression.length < 4 || expression.charCodeAt(0) !== 36) {
    return undefined;
  }

  let activeParser = parser;
  if (expression.length > MAX_SHARED_INPUT_LENGTH) {
    activeParser = new Parser();
    activeParser.ast = valueSpanCollector;
  }

  const result = activeParser.parse(grammar, 'expression', expression);
  if (!result.success) {
    return undefined;
  }

  let output = '';
  let changed = false;

  if (parsedCharsLength === expression.length) {
    // All characters are BMP, so apg-lite code-point offsets equal UTF-16 offsets.
    let pos = 0;
    for (let i = 0; i < spanCount; i += 1) {
      const start = spanStarts[i];
      if (start > pos) {
        const gap = expression.slice(pos, start);
        const normalizedGap = normalizeLiterals(gap);
        if (changed) {
          output += normalizedGap;
        } else if (normalizedGap !== gap) {
          changed = true;
          output = expression.slice(0, pos) + normalizedGap;
        }
      }
      const end = start + spanLengths[i];
      if (changed) {
        output += expression.slice(start, end);
      }
      pos = end;
    }

    if (pos < expression.length) {
      const tail = expression.slice(pos);
      const normalizedTail = normalizeLiterals(tail);
      if (changed) {
        output += normalizedTail;
      } else if (normalizedTail !== tail) {
        changed = true;
        output = expression.slice(0, pos) + normalizedTail;
      }
    }

    return changed ? output : expression;
  }

  // Input contains astral characters (surrogate pairs); translate code-point offsets to UTF-16.
  let utf16Pos = 0;
  let cpPos = 0;
  for (let i = 0; i < spanCount; i += 1) {
    const cpStart = spanStarts[i];
    const cpLen = spanLengths[i];
    const utf16Start = advanceCodePoints(expression, utf16Pos, cpStart - cpPos);

    if (utf16Start > utf16Pos) {
      const gap = expression.slice(utf16Pos, utf16Start);
      const normalizedGap = normalizeLiterals(gap);
      if (changed) {
        output += normalizedGap;
      } else if (normalizedGap !== gap) {
        changed = true;
        output = expression.slice(0, utf16Pos) + normalizedGap;
      }
    }

    const utf16End = advanceCodePoints(expression, utf16Start, cpLen);
    if (changed) {
      output += expression.slice(utf16Start, utf16End);
    }
    utf16Pos = utf16End;
    cpPos = cpStart + cpLen;
  }

  if (utf16Pos < expression.length) {
    const tail = expression.slice(utf16Pos);
    const normalizedTail = normalizeLiterals(tail);
    if (changed) {
      output += normalizedTail;
    } else if (normalizedTail !== tail) {
      changed = true;
      output = expression.slice(0, utf16Pos) + normalizedTail;
    }
  }

  return changed ? output : expression;
};

export default normalize;
