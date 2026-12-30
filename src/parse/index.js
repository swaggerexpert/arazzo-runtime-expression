import { Parser, Stats } from 'apg-lite';

import Grammar from '../grammar.js';
import ASTTranslator from './translators/ASTTranslator/index.js';
import Trace from './trace/Trace.js';
import ArazzoRuntimeExpressionParseError from '../errors/ArazzoRuntimeExpressionParseError.js';

const grammar = new Grammar();
const sharedParser = new Parser();
const defaultTranslator = new ASTTranslator();
const MAX_SHARED_INPUT_LENGTH = 4096;
let parserInUse = false;
let defaultTranslatorInUse = false;

const parse = (runtimeExpression, { stats = false, trace = false, translator } = {}) => {
  if (typeof runtimeExpression !== 'string') {
    throw new TypeError('Runtime expression must be a string');
  }

  // Avoid pinning large input buffers inside long-lived apg-lite parser/AST closures.
  const canReuse = runtimeExpression.length <= MAX_SHARED_INPUT_LENGTH;
  const useDefaultTranslator = translator === undefined;
  const activeTranslator = useDefaultTranslator
    ? !canReuse || defaultTranslatorInUse
      ? new ASTTranslator()
      : defaultTranslator
    : translator;
  const parser = !canReuse || parserInUse ? new Parser() : sharedParser;

  if (parser === sharedParser) parserInUse = true;
  if (activeTranslator === defaultTranslator) defaultTranslatorInUse = true;

  try {
    if (activeTranslator) parser.ast = activeTranslator;
    if (stats) parser.stats = new Stats();
    if (trace) parser.trace = new Trace();

    const result = parser.parse(grammar, 'expression', runtimeExpression);
    const parserStats = parser.stats;
    const parserTrace = parser.trace;

    return {
      result,
      tree: result.success && activeTranslator ? activeTranslator.getTree() : undefined,
      stats: parserStats,
      trace: parserTrace,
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
    if (parser === sharedParser) parserInUse = false;
    if (activeTranslator === defaultTranslator) defaultTranslatorInUse = false;
  }
};

export default parse;
