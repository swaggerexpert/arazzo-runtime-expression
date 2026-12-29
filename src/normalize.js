import parse from './parse/index.js';
import CSTTranslator from './parse/translators/CSTTranslator.js';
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

    output += normalizeLiterals(node.text.slice(offset, childOffset)) + normalizeNode(child);
    offset = childOffset + child.text.length;
    position = child.start + child.length;
  }

  return output + normalizeLiterals(node.text.slice(offset));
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
  const { tree } = parse(expression, { translator: new CSTTranslator() });

  return tree && normalizeNode(tree);
};

export default normalize;
