import { assert } from 'chai';

import normalize, { valueRules } from '../src/normalize.js';
import { normalizeLiterals } from '../src/literals.js';
import { CSTTranslator, Grammar, parse } from '../src/index.js';
import validExpressions from './fixtures/expressions-valid.js';

describe('normalize', function () {
  [
    ['$URL', '$url'],
    ['$STATUSCODE', '$statusCode'],
    ['$Request.HEADER.X-Custom', '$request.header.X-Custom'],
    ['$REQUEST.Query.Body', '$request.query.Body'],
    ['$Response.BODY#/Header', '$response.body#/Header'],
    ['$MESSAGE.Payload#/Id', '$message.payload#/Id'],
    ['$INPUTS.Outputs.Id', '$inputs.Outputs.Id'],
    ['$Outputs.Inputs', '$outputs.Inputs'],
    ['$STEPS.Steps.OUTPUTS.Outputs', '$steps.Steps.outputs.Outputs'],
    ['$Workflows.Inputs.INPUTS.Inputs', '$workflows.Inputs.inputs.Inputs'],
    ['$Workflows.Foo.STEPS.Bar', '$workflows.Foo.steps.Bar'],
    ['$SOURCEDESCRIPTIONS.Foo.Bar.STEPS.Baz', '$sourceDescriptions.Foo.Bar.STEPS.Baz'],
    ['$INPUTS.Foo#/😀/Bar', '$inputs.Foo#/😀/Bar'],
    ['$REQUEST.Query.😀Header', '$request.query.😀Header'],
    ['$Components.SUCCESSACTIONS.Parameters', '$components.successActions.Parameters'],
  ].forEach(([expression, expected]) => {
    it(`should normalize ${expression} to ${expected}`, function () {
      assert.strictEqual(normalize(expression), expected);
      assert.deepEqual(parse(expected).tree, parse(expression).tree);
    });
  });

  // Text matched by a rule missing here would be silently taken for a keyword. When a rule is
  // added to the grammar, add it to `valueRules` if it matches a name or a value, or below.
  it('should have all grammar rules classified', function () {
    const keywordRules = [
      'expression',
      'http-source',
      'message-source',
      'header-reference',
      'query-reference',
      'path-reference',
      'body-reference',
      'payload-reference',
      'inputs-reference',
      'outputs-reference',
      'steps-reference',
      'workflows-reference',
      'workflows-value-reference',
      'workflows-steps-reference',
      'workflow-field',
      'source-reference',
      'components-reference',
      'component-type',
    ];
    // only used within value rules, or outside of expressions
    const otherRules = [
      'identifier-strict',
      'identifier',
      'reference-token',
      'unescaped',
      'escaped',
      'tchar',
      'char',
      'escape',
      'unescape',
      'expression-string',
      'embedded-expression',
      'literal-char',
      'alpha',
      'digit',
      'hexdig',
    ];

    assert.sameMembers(
      new Grammar().rules.map((rule) => rule.lower),
      [...valueRules, ...keywordRules, ...otherRules],
    );
    // rules without a CST node are not recognized
    assert.containsAllKeys(new CSTTranslator().callbacks, [...valueRules, ...keywordRules]);
  });

  it('should return undefined for an invalid expression', function () {
    assert.isUndefined(normalize('$inputs.'));
    assert.isUndefined(normalize(''));
  });

  it('should not take hexadecimal digits of the grammar for keywords', function () {
    assert.strictEqual(normalizeLiterals('a.b.HEADER.f'), 'a.b.header.f');
  });

  it('should not change expressions in canonical spelling', function () {
    validExpressions.forEach((expression) => {
      assert.strictEqual(normalize(expression), expression);
    });
  });
});
