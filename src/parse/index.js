import { Parser, Stats } from 'apg-lite';

import Grammar from '../grammar.js';
import ASTTranslator from './translators/ASTTranslator/index.js';
import Trace from './trace/Trace.js';
import ArazzoRuntimeExpressionParseError from '../errors/ArazzoRuntimeExpressionParseError.js';

const grammar = new Grammar();

// Creating a parser is costly, so it's reused. It's taken for the duration of a parse,
// so that a nested `parse` call (e.g. from a custom translator) creates its own.
let idleParser;
const MAX_REUSE_LENGTH = 4096;

const parse = (
  runtimeExpression,
  { stats = false, trace = false, translator = new ASTTranslator() } = {},
) => {
  if (typeof runtimeExpression !== 'string') {
    throw new TypeError('Runtime expression must be a string');
  }

  const parser = idleParser ?? new Parser();
  idleParser = undefined;

  try {
    if (translator) parser.ast = translator;
    if (stats) parser.stats = new Stats();
    if (trace) parser.trace = new Trace();

    const result = parser.parse(grammar, 'expression', runtimeExpression);

    return {
      result,
      tree: result.success && translator ? parser.ast.getTree() : undefined,
      stats: parser.stats,
      trace: parser.trace,
    };
  } catch (error) {
    throw new ArazzoRuntimeExpressionParseError(
      'Unexpected error during Arazzo Runtime Expression parsing',
      {
        cause: error,
        runtimeExpression,
      },
    );
  } finally {
    parser.ast = undefined;
    parser.stats = undefined;
    parser.trace = undefined;
    // the parser keeps its last input until the next parse, so don't hold on to a large one
    if (runtimeExpression.length <= MAX_REUSE_LENGTH) idleParser = parser;
  }
};

export default parse;
