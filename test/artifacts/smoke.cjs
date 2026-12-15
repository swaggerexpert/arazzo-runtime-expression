/**
 * Smoke test of the built artifacts, as consumers load them: CommonJS and ES module.
 * Resolves the package by its name, so it runs both inside this repository (self-reference)
 * and in a project the packed tarball is installed into.
 * Written in syntax supported by the oldest supported Node.js version (see engines in package.json).
 */
const assert = require('assert');

const name = '@swaggerexpert/arazzo-runtime-expression';

const errorNames = ['ArazzoRuntimeExpressionError', 'ArazzoRuntimeExpressionParseError'];

const check = (label, lib) => {
  assert.strictEqual(lib.test('$request.body#/user/id'), true);
  assert.strictEqual(lib.test('$nonsense'), false);

  const expression = '$steps.login.outputs.token#/a~1b';
  const { tree: cst } = lib.parse(expression, { translator: new lib.CSTTranslator() });
  assert.strictEqual(cst.type, 'expression');
  const { result, tree } = lib.parse(expression);
  assert.strictEqual(result.success, true);
  assert.strictEqual(tree.type, 'StepsExpression');
  assert.strictEqual(tree.stepId, 'login');
  assert.strictEqual(tree.outputName, 'token');

  // apg-lite >= 1.0.7 escapes XML special characters, also in the copy bundled in cjs/
  const xml = lib.parse('$request.body#/a<b&c', { translator: new lib.XMLTranslator() }).tree;
  assert.ok(xml.includes('a&lt;b&amp;c'), 'XML special characters are escaped');

  assert.deepStrictEqual(lib.extract('{$url}/{$inputs.id}'), ['$url', '$inputs.id']);
  assert.deepStrictEqual(lib.extract('{"id": "{$inputs.id}"}', { strict: false }), ['$inputs.id']);
  assert.strictEqual(
    lib.interpolate('id={$inputs.id}', () => 42),
    'id=42',
  );

  const { trace } = lib.parse('$inputs.', { trace: true });
  assert.ok(trace.inferExpectations().length > 0, 'expectations are inferred');

  errorNames.forEach((errorName) => {
    assert.strictEqual(lib[errorName].name, errorName);
    assert.strictEqual(new lib[errorName]('message').name, errorName);
  });

  assert.strictEqual(typeof new lib.Grammar().toString(), 'string');

  console.log(`ok ${label}`);
};

const main = async () => {
  check('CommonJS', require(name));
  check('ES module', await import(name));
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
