import { assert } from 'chai';

import normalize from '../src/normalize.js';
import { parse } from '../src/index.js';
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
    ['$Components.SUCCESSACTIONS.Parameters', '$components.successActions.Parameters'],
  ].forEach(([expression, expected]) => {
    it(`should normalize ${expression} to ${expected}`, function () {
      assert.strictEqual(normalize(expression), expected);
      assert.deepEqual(parse(expected).tree, parse(expression).tree);
    });
  });

  it('should not change expressions in canonical spelling', function () {
    validExpressions.forEach((expression) => {
      assert.strictEqual(normalize(expression), expression);
    });
  });
});
