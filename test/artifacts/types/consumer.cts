// CommonJS consumer: resolved through the "require" export conditions
import {
  ArazzoRuntimeExpressionError,
  CSTTranslator,
  Grammar,
  Trace,
  XMLTranslator,
  extract,
  interpolate,
  parse,
  test,
} from '@swaggerexpert/arazzo-runtime-expression';
import type { ASTNode, CSTNode } from '@swaggerexpert/arazzo-runtime-expression';

const valid: boolean = test('$url');
const cst: CSTNode | undefined = parse('$url', { translator: new CSTTranslator() }).tree;
const ast: ASTNode | undefined = parse('$url').tree;
const xml: string | undefined = parse('$url', { translator: new XMLTranslator() }).tree;
const expressions: string[] = extract('{$url}', { strict: false });
const interpolated: string = interpolate('{$inputs.id}', (expression: string) => expression.length);
const error: Error = new ArazzoRuntimeExpressionError('message');

// Grammar and Trace are constructed with new
const abnf: string = new Grammar().toString();
const expectations: string[] = new Trace().inferExpectations();

export { valid, cst, ast, xml, expressions, interpolated, error, abnf, expectations };
