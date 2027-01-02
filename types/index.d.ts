/**
 * CST Node - Concrete Syntax Tree node
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface CSTNode {
  readonly type: string;
  readonly text: string;
  /** Zero-based offset in UTF-16 code units. */
  readonly start: number;
  /** Length in UTF-16 code units, equal to `text.length`. */
  readonly length: number;
  readonly children: CSTNode[];
}

/**
 * Translator base interface
 */
export interface Translator {
  getTree(): CSTNode | ASTNode | string | undefined;
}

/**
 * CSTTranslator - Produces Concrete Syntax Tree
 * Suitable for tools like IDEs or editors that need detailed syntax information.
 */
export class CSTTranslator implements Translator {
  constructor();
  getTree(): CSTNode;
}

/**
 * XMLTranslator - Produces XML string representation
 */
export class XMLTranslator implements Translator {
  constructor();
  getTree(): string;
}

/**
 * AST Node Types
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */

/**
 * $url - The entire request URL
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface UrlExpression {
  readonly type: 'UrlExpression';
}

/**
 * $method - The HTTP method
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface MethodExpression {
  readonly type: 'MethodExpression';
}

/**
 * $statusCode - The HTTP status code
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface StatusCodeExpression {
  readonly type: 'StatusCodeExpression';
}

/**
 * $self - The canonical URI of the current Arazzo Description
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface SelfExpression {
  readonly type: 'SelfExpression';
}

/**
 * JSON Pointer reference token
 * https://datatracker.ietf.org/doc/html/rfc6901#section-3
 */
export interface ReferenceToken {
  readonly type: 'ReferenceToken';
  /** Token as written, with `~0` and `~1` escapes, e.g. `a~1b`. */
  readonly value: string;
  /** Unescaped token: the object key or array index it refers to, e.g. `a/b`. */
  readonly key: string;
}

/**
 * JSON Pointer
 * https://datatracker.ietf.org/doc/html/rfc6901
 */
export interface JsonPointer {
  readonly type: 'JsonPointer';
  readonly value: string;
  readonly referenceTokens: ReferenceToken[];
}

/**
 * Header reference - $request.header.{token} or $response.header.{token}
 * https://datatracker.ietf.org/doc/html/rfc7230#section-3.2.6
 */
export interface HeaderReference {
  readonly type: 'HeaderReference';
  readonly token: string;
}

/**
 * Query reference - $request.query.{name}
 */
export interface QueryReference {
  readonly type: 'QueryReference';
  readonly name: string;
}

/**
 * Path reference - $request.path.{name}
 */
export interface PathReference {
  readonly type: 'PathReference';
  readonly name: string;
}

/**
 * Body reference - $request.body or $response.body with optional JSON pointer
 */
export interface BodyReference {
  readonly type: 'BodyReference';
  readonly jsonPointer?: JsonPointer;
}

/**
 * Payload reference - $message.payload with optional JSON pointer
 */
export interface PayloadReference {
  readonly type: 'PayloadReference';
  readonly jsonPointer?: JsonPointer;
}

/**
 * Union of all reference types
 */
export type Reference =
  HeaderReference | QueryReference | PathReference | BodyReference | PayloadReference;

/**
 * Source - wrapper for reference in request/response/message expressions
 */
export interface Source {
  readonly type: 'Source';
  readonly reference: Reference;
}

/**
 * $request.{source} - Request expression
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface RequestExpression {
  readonly type: 'RequestExpression';
  readonly source: Source;
}

/**
 * $response.{source} - Response expression
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface ResponseExpression {
  readonly type: 'ResponseExpression';
  readonly source: Source;
}

/**
 * $message.{source} - Message expression
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface MessageExpression {
  readonly type: 'MessageExpression';
  readonly source: Source;
}

/**
 * $inputs.{name} - Workflow inputs expression
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface InputsExpression {
  readonly type: 'InputsExpression';
  readonly name: string;
  readonly jsonPointer?: JsonPointer;
}

/**
 * $outputs.{name} - Workflow outputs expression
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface OutputsExpression {
  readonly type: 'OutputsExpression';
  readonly name: string;
  readonly jsonPointer?: JsonPointer;
}

/**
 * $steps.{stepId}.outputs.{outputName} - Step outputs expression
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface StepsExpression {
  readonly type: 'StepsExpression';
  readonly stepId: string;
  readonly field: 'outputs';
  readonly outputName: string;
  readonly jsonPointer?: JsonPointer;
}

/**
 * $workflows.{workflowId}.{field}.{fieldName} - Workflows expression
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface WorkflowsExpression {
  readonly type: 'WorkflowsExpression';
  readonly workflowId: string;
  readonly field: 'inputs' | 'outputs';
  readonly fieldName: string;
  readonly jsonPointer?: JsonPointer;
}

/**
 * $workflows.{workflowId}.steps.{stepId} - Workflows step reference expression
 * (dependsOn cross-workflow step reference syntax)
 * https://spec.openapis.org/arazzo/latest.html#fixed-fields-for-step
 */
export interface WorkflowsStepsExpression {
  readonly type: 'WorkflowsStepsExpression';
  readonly workflowId: string;
  readonly stepId: string;
}

/**
 * $sourceDescriptions.{sourceName}.{reference} - Source descriptions expression
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface SourceDescriptionsExpression {
  readonly type: 'SourceDescriptionsExpression';
  readonly sourceName: string;
  readonly reference: string;
  /**
   * Present only when `reference` fully matches the `{workflowId}.steps.{stepId}` shape
   * (the dependsOn cross-document step reference syntax). `reference` is unaffected either
   * way — it always holds the raw, opaque reference string.
   */
  readonly stepsReference?: WorkflowsStepsExpression;
}

/**
 * $components.{componentType}.{componentName} - Components expression
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export interface ComponentsExpression {
  readonly type: 'ComponentsExpression';
  readonly componentType: 'parameters' | 'successActions' | 'failureActions';
  readonly componentName: string;
}

/**
 * Union of all AST node types
 */
export type ASTNode =
  | UrlExpression
  | MethodExpression
  | StatusCodeExpression
  | SelfExpression
  | RequestExpression
  | ResponseExpression
  | MessageExpression
  | InputsExpression
  | OutputsExpression
  | StepsExpression
  | WorkflowsExpression
  | WorkflowsStepsExpression
  | SourceDescriptionsExpression
  | ComponentsExpression;

/**
 * ASTTranslator - Produces Abstract Syntax Tree
 * Suitable for implementations that need to analyze or evaluate expressions.
 */
export class ASTTranslator implements Translator {
  constructor();
  getTree(): ASTNode;
}

/**
 * Trace - For debugging parse operations
 */
export class Trace {
  constructor();
  displayTrace(): string;
  /**
   * Terminals the grammar could accept at the offset where parsing stopped (`result.maxMatched`),
   * unabbreviated, in the order they were tried. Character ranges use ABNF notation (e.g. `%x30-39`).
   */
  inferExpectations(): Expectations;
}

/**
 * Expectations - Array of expected tokens at parse failure point
 */
export interface Expectations extends Array<string> {
  toString(): string;
}

/**
 * Stats - For collecting parse statistics
 */
export interface Stats {
  displayStats(): string;
}

/**
 * Parse options
 */
export interface ParseOptions<T extends Translator | null = Translator | null> {
  readonly stats?: boolean;
  readonly trace?: boolean;
  readonly translator?: T;
}

/**
 * Parse result metadata
 *
 * `length`, `matched` and `maxMatched` are in UTF-16 code units, the same as indexes of
 * JavaScript strings.
 */
export interface ParseResultMeta {
  readonly success: boolean;
  readonly state: number;
  readonly stateName: string;
  /** Length of the parsed string. */
  readonly length: number;
  /** Length of the matched part of the string. */
  readonly matched: number;
  /** Index of the furthest point parsing reached. */
  readonly maxMatched: number;
  readonly maxTreeDepth: number;
  readonly nodeHits: number;
}

/**
 * Parse result
 */
export interface ParseResult<T = CSTNode | ASTNode | string | undefined> {
  readonly result: ParseResultMeta;
  /**
   * Tree produced by the translator. Undefined when parsing fails or when `translator`
   * is null. Check `tree` itself before using it; checking `result.success` doesn't
   * narrow its type.
   */
  readonly tree: T | undefined;
  readonly stats: Stats | undefined;
  readonly trace: Trace | undefined;
}

/**
 * Parse a runtime expression with ASTTranslator
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export function parse(
  runtimeExpression: string,
  options: ParseOptions<ASTTranslator>,
): ParseResult<ASTNode>;

/**
 * Parse a runtime expression with XMLTranslator
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export function parse(
  runtimeExpression: string,
  options: ParseOptions<XMLTranslator>,
): ParseResult<string>;

/**
 * Parse a runtime expression with CSTTranslator
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export function parse(
  runtimeExpression: string,
  options: ParseOptions<CSTTranslator>,
): ParseResult<CSTNode>;

/**
 * Parse a runtime expression with null translator (validation only)
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export function parse(
  runtimeExpression: string,
  options: ParseOptions<null>,
): ParseResult<undefined>;

/**
 * Parse a runtime expression with default ASTTranslator
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export function parse(runtimeExpression: string, options?: ParseOptions): ParseResult<ASTNode>;

/**
 * Test if a string is a valid runtime expression
 * https://spec.openapis.org/arazzo/latest.html#runtime-expressions
 */
export function test(runtimeExpression: string): boolean;

/**
 * Extraction options
 */
export interface ExtractOptions {
  /**
   * When true (default), the whole string must parse as an expression-string,
   * otherwise an empty array is returned. When false, any `{` not followed by `$`
   * is literal text, every valid `{$...}` span is extracted and invalid
   * expression attempts are skipped.
   */
  readonly strict?: boolean;
  /**
   * Called for every invalid expression attempt in non-strict mode, with the same
   * information `interpolate` passes to its `onError`. The return value is ignored,
   * as extraction has nothing to replace. Throw to fail instead. Ignored in strict mode,
   * and when it is not a function.
   */
  readonly onError?: ExtractOnError;
}

/**
 * Reports an invalid expression attempt found by `extract` in non-strict mode.
 */
export type ExtractOnError = (info: InterpolateErrorInfo) => unknown;

/**
 * Extract runtime expressions from a string containing embedded {expression} patterns.
 * Keywords are returned in canonical spelling, e.g. `$inputs.id` for `{$INPUTS.id}`.
 * Names and ids are kept as written, and so is everything after the source name
 * in `$sourceDescriptions` expressions.
 */
export function extract(str: string, options?: ExtractOptions): string[];

/**
 * Resolves a single runtime expression to its value during interpolation.
 * Receives the expression with keywords in canonical spelling, e.g. `$inputs.id` for `{$INPUTS.id}`.
 * Names and ids are kept as written, and so is everything after the source name
 * in `$sourceDescriptions` expressions.
 */
export type InterpolateResolver = (expression: string) => unknown;

/**
 * Information about an invalid expression attempt passed to `onError`.
 */
export interface InterpolateErrorInfo {
  /**
   * Raw span of the attempt, including braces (e.g. '{$inputs.}'),
   * or without the closing brace when unterminated (e.g. '{$url').
   */
  readonly text: string;
  /** Start offset of the span in the template */
  readonly start: number;
  /** Length of the span */
  readonly length: number;
  /**
   * Error describing the invalid attempt; its `runtimeExpression` is the span
   * without braces (e.g. '$inputs.'). Created lazily on first access.
   */
  readonly error: ArazzoRuntimeExpressionParseError;
}

/**
 * Handles an invalid expression attempt in non-strict mode.
 * The returned string replaces the span in the output.
 */
export type InterpolateOnError = (info: InterpolateErrorInfo) => string;

/**
 * Interpolation options
 */
export interface InterpolateOptions {
  /**
   * Converts a resolved value into the string spliced into the template.
   * Defaults to: '' for undefined/null, strings as-is, JSON.stringify for
   * objects and String() for everything else.
   */
  readonly stringify?: (value: unknown) => string;
  /**
   * When true (default), the whole template must parse as an expression-string,
   * otherwise it is returned unchanged. When false, any `{` not followed by `$`
   * is literal text and every valid `{$...}` span is substituted.
   */
  readonly strict?: boolean;
  /**
   * Called for every invalid expression attempt in non-strict mode; the returned
   * string replaces the span. Defaults to returning the span verbatim.
   * Throw to fail instead. Ignored in strict mode.
   */
  readonly onError?: InterpolateOnError;
}

/**
 * Interpolate (transclude) runtime expressions embedded in a template string,
 * replacing each {expression} with the value produced by the resolver.
 */
export function interpolate(
  template: string,
  resolver: InterpolateResolver,
  options?: InterpolateOptions,
): string;

/**
 * Grammar - ABNF grammar for runtime expressions
 */
export class Grammar {
  constructor();
  grammarObject: string;
  rules: Rule[];
  udts: UDT[];
  toString(): string;
}

export interface Rule {
  name: string;
  lower: string;
  index: number;
  isBkr: boolean;
  opcodes?: Opcode[];
}

export type Opcode =
  | { type: 1; children: number[] }
  | { type: 2; children: number[] }
  | { type: 3; min: number; max: number }
  | { type: 4; index: number }
  | { type: 5; min: number; max: number }
  | { type: 6 | 7; string: number[] };

export type UDT = Record<string, never>;

/**
 * Error options
 */
export interface ArazzoRuntimeExpressionErrorOptions {
  cause?: unknown;
  [key: string]: unknown;
}

/**
 * Base error class for all Arazzo Runtime Expression errors
 */
export class ArazzoRuntimeExpressionError extends Error {
  constructor(message?: string, options?: ArazzoRuntimeExpressionErrorOptions);
  name: string;
  cause?: unknown;
}

/**
 * Error thrown when parsing fails
 */
export class ArazzoRuntimeExpressionParseError extends ArazzoRuntimeExpressionError {
  runtimeExpression?: string;
  /** Start offset of an invalid expression attempt (tolerant interpolation only) */
  start?: number;
  /** Length of an invalid expression attempt (tolerant interpolation only) */
  length?: number;
}
