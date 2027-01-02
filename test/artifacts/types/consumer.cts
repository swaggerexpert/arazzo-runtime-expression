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
import type {
  ASTNode,
  CSTNode,
  Expectations,
  Stats,
} from '@swaggerexpert/arazzo-runtime-expression';
import * as lib from '@swaggerexpert/arazzo-runtime-expression';

const valid: boolean = test('$url');
const cst: CSTNode | undefined = parse('$url', { translator: new CSTTranslator() }).tree;
const ast: ASTNode | undefined = parse('$url').tree;
const xml: string | undefined = parse('$url', { translator: new XMLTranslator() }).tree;
const expressions: string[] = extract('{$url}', { strict: false });
const interpolated: string = interpolate('{$inputs.id}', (expression: string) => expression.length);
const error: Error = new ArazzoRuntimeExpressionError('message');

// A failed parse has no tree, regardless of the translator.
// @ts-expect-error
void parse('$nonsense').tree.type;
// @ts-expect-error
void parse('$nonsense', { translator: new CSTTranslator() }).tree.text;
// @ts-expect-error
void parse('$nonsense', { translator: new XMLTranslator() }).tree.length;

// Grammar and Trace are constructed with new
const abnf: string = new Grammar().toString();
const expectations: Expectations = new Trace().inferExpectations();
const terminals: string[] = expectations;

const stats: Stats | undefined = parse('$url', { stats: true }).stats;
const displayed: string | undefined = stats?.displayStats();

// Expectations and Stats are types only, the package does not export them as values
// @ts-expect-error
void lib.Expectations;
// @ts-expect-error
void lib.Stats;

export { valid, cst, ast, xml, expressions, interpolated, error, abnf, terminals, displayed };
