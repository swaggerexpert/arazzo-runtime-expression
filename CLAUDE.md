# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build Commands

```bash
npm install              # Install dependencies
npm run build            # Full build: compile grammar + ES modules + CommonJS + bundled apg-lite + types/index.d.cts
npm run grammar:compile  # Compile ABNF grammar to JavaScript parser
npm run build:es         # Build ES modules only (to es/ directory)
npm run build:cjs        # Build CommonJS modules only (to cjs/ directory)
npm run build:types      # Copy types/index.d.ts to types/index.d.cts (also runs on npm pack)
npm test                 # Run all tests with Mocha
npm run test:artifacts   # Smoke test the built CommonJS and ES modules (run npm run build first)
npm run test:types       # Type check the typings as CommonJS and ES module consumers (run npm run build first)
npm run test:watch       # Run tests in watch mode
npm run lint             # Lint (ESLint + Prettier)
npm run lint:fix         # Lint and fix (ESLint + Prettier)
```

## Architecture

This library parses, validates, and extracts [Arazzo Runtime Expressions](https://spec.openapis.org/arazzo/latest.html#runtime-expressions) using an ABNF grammar and the apg-lite parser generator.

### Core Components

- **`src/grammar.bnf`** - ABNF grammar definition for Arazzo runtime expressions. When modified, run `npm run grammar:compile` to regenerate `src/grammar.js`.

- **`src/grammar.js`** - Auto-generated parser from the ABNF grammar. Do not edit directly.

- **`src/parse/index.js`** - Main parser function. Accepts `translator` option to customize output format. Returns `{ result, tree, stats, trace }`.

- **`src/parse/translators/`** - Translator classes that extend apg-lite's `Ast`:
  - `CSTTranslator` - Produces Concrete Syntax Tree with `{ type, text, start, length, children }` nodes
  - `ASTTranslator` - Produces Abstract Syntax Tree with semantic node types (extends CSTTranslator)
  - `XMLTranslator` - Produces XML string representation (extends CSTTranslator)

- **`src/parse/translators/ASTTranslator/transformers.js`** - Transforms CST nodes to AST nodes. For `$sourceDescriptions.{name}.{reference}`, it parses the opaque reference a second time with the `workflows-reference` rule, to recognize the `{workflowId}.steps.{stepId}` form.

- **`src/parse/callbacks/cst.js`** - Generic CST callback factory used by translators to build tree nodes.

- **`src/extract.js`** - Extracts runtime expressions from template strings using the `expression-string` grammar rule.

- **`src/interpolate.js`** - Replaces runtime expressions in template strings with values returned by a resolver.

- **`src/normalize.js`** - Normalizes keywords of a valid expression to their canonical spelling, for `extract` and
  `interpolate`. Everything in the CST outside of `valueRules` is a keyword; when a rule is added to the grammar,
  `test/normalize.js` fails until it's classified.

- **`src/literals.js`** - Spelling of the quoted literals, read from the grammar source.

- **`src/scanner.js`** - Tolerant scanner used by `extract` and `interpolate` with `strict: false`.

- **`src/parse/trace/`** - `Trace`, which can infer the terminals expected where parsing stopped, and `Expectations`.

### Grammar Structure

The grammar has two main parts:

1. **Primary grammar** - Parses standalone runtime expressions (e.g., `$url`, `$request.body#/id`)

2. **Expression-string grammar** - Parses template strings with embedded `{expression}` patterns:
   - `expression-string = *( literal-char / embedded-expression )`
   - `embedded-expression = "{" expression "}"`
   - `literal-char` excludes `{` and `}` characters

The primary grammar has a dedicated rule for each reference:
- `steps-reference` - For `$steps.{stepId}.outputs.{outputName}`
- `workflows-reference` - For `$workflows.{workflowId}.{inputs|outputs}.{name}` and `$workflows.{workflowId}.steps.{stepId}`
- `source-reference` - For `$sourceDescriptions.{sourceName}.{reference}`
- `components-reference` - For `$components.{parameters|successActions|failureActions}.{name}`

**Important:** The `{` and `}` characters are excluded from:
- `unescape` rule (CHAR definition)
- `unescaped` rule (json-pointer definition)

This allows proper parsing of embedded expressions in template strings.

### Public API (exported from `src/index.js`)

- `parse(expression, options?)` - Parse a runtime expression, returns `{ result, tree, stats, trace }`
  - `options.translator` - ASTTranslator (default), CSTTranslator, XMLTranslator, or null for validation-only
  - `options.trace` - Enable tracing for debugging
  - `options.stats` - Enable statistics collection
- `test(expression)` - Validate a runtime expression, returns boolean
- `extract(string, options?)` - Extract expressions from template string with `{expression}` patterns, returns `string[]`
- `interpolate(string, resolver, options?)` - Replace `{expression}` patterns with resolved values, returns string
- `strict` option of `extract` and `interpolate` - `true` (default) treats a template with any invalid expression as invalid as a whole; `false` skips only the invalid ones and reports them to `onError`
- `Grammar` - Grammar class for accessing the ABNF definition
- `CSTTranslator` - CST translator class
- `ASTTranslator` - AST translator class
- `XMLTranslator` - XML translator class
- `Trace` - Trace class
- `ArazzoRuntimeExpressionError`, `ArazzoRuntimeExpressionParseError` - Error classes

### Build Output

The library produces dual module formats:
- `es/` - ES modules (`.mjs` files)
- `cjs/` - CommonJS modules (`.cjs` files)
- `types/` - TypeScript declarations: `types/index.d.ts` (ESM); `npm run build:types` copies it to `types/index.d.cts`
  (generated, gitignored), which the `require` export condition points to, so that CommonJS consumers with
  `node16`/`nodenext` resolution get types

Babel handles the transformation with custom plugins for import extension rewriting.

### Testing

- `test/fixtures/expressions-valid.js` - Valid expression examples, used by the corpus tests
- `test/parse/ast-corpus.js`, `test/parse/cst-corpus.js` - Compare the AST and CST of each valid expression with the
  snapshots in `test/parse/__snapshots__/`. `npm test` writes new snapshots, but doesn't update changed ones; for that,
  run `UPDATE_SNAPSHOT=all npx mocha` and review the diff
- `test/artifacts/` - Tests of the built package (`npm run test:artifacts`, `npm run test:types`)
