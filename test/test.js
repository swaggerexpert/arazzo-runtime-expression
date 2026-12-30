import { assert } from 'chai';

import { extract, interpolate, parse, test } from '../src/index.js';

describe('test', function () {
  it('should detect expression', function () {
    assert.isTrue(test('$url'));
    assert.isTrue(test('$method'));
    assert.isTrue(test('$request.path.eventType'));
    assert.isTrue(test('$request.path.id'));
    assert.isTrue(test('$request.query.queryUrl'));
    assert.isTrue(test('$request.header.content-Type'));
    assert.isTrue(test('$request.header.accept'));
    assert.isTrue(test('$response.header.Location'));
    assert.isTrue(test('$response.header.Server'));
    assert.isTrue(test('$request.body#/url'));
    assert.isTrue(test('$request.body#/failedUrl'));
    assert.isTrue(test('$request.body#/successUrls/2'));
    assert.isTrue(test('$request.body#/id'));
    assert.isTrue(test('$request.body#/email'));
    assert.isTrue(test('$request.body#/user/uuid'));
    assert.isTrue(test('$response.body#/uuid'));
    assert.isTrue(test('$response.body#/username'));
    assert.isTrue(test('$response.body#/status'));
    assert.isTrue(test('$inputs.username'));
    assert.isTrue(test('$workflows.foo.inputs.username'));
    assert.isTrue(test('$steps.someStepId.outputs.pets'));
    assert.isTrue(test('$outputs.bar'));
    assert.isTrue(test('$workflows.foo.outputs.bar'));
    assert.isTrue(test('$components.parameters.foo'));
    assert.isTrue(test('$self'));
    assert.isTrue(test('$message.header.content-type'));
    assert.isTrue(test('$message.payload'));
    assert.isTrue(test('$message.payload#/user/id'));
  });

  it('should not detect expression not starting with $', function () {
    assert.isFalse(test(' $url'));
    assert.isFalse(test('{$url}'));
    assert.isFalse(test('url'));
  });

  it('should not detect expression', function () {
    assert.isFalse(test(''));
    assert.isFalse(test('$'));
    assert.isFalse(test('$u'));
    assert.isFalse(test('$ur'));
    assert.isFalse(test('1'));
    assert.isFalse(test('nonsensical string'));
    assert.isFalse(test('inside$urlstring'));
    assert.isFalse(test('inside $url string'));
    assert.isFalse(test(1));
    assert.isFalse(test(null));
    assert.isFalse(test(undefined));
  });

  context('given reference not applicable to the source', function () {
    const invalidExpressions = [
      '$request.payload',
      '$request.payload#/id',
      '$response.payload',
      '$response.payload#/id',
      '$message.body',
      '$message.body#/status',
      '$message.query.page',
      '$message.path.id',
    ];

    invalidExpressions.forEach((expression) => {
      it(`should reject ${expression}`, function () {
        assert.isFalse(test(expression));
        // test() also returns false when translation fails, so check the grammar on its own
        assert.isFalse(parse(expression, { translator: null }).result.success);
      });

      it(`should treat template containing ${expression} as invalid`, function () {
        const template = `{$url} {${expression}}`;
        const resolver = () => 'value';

        assert.deepEqual(extract(template), []);
        assert.deepEqual(extract(template, { strict: false }), ['$url']);
        assert.strictEqual(interpolate(template, resolver), template);
        assert.strictEqual(
          interpolate(template, resolver, { strict: false }),
          `value {${expression}}`,
        );
      });
    });
  });

  it('should reject expressions containing { or } in name part', function () {
    // { and } are excluded from CHAR (unescape rule) for Arazzo expression names
    assert.isFalse(test('$inputs.foo}'));
    assert.isFalse(test('$inputs.foo{'));
    assert.isFalse(test('$inputs.{foo}'));
  });

  it('should accept empty name in query and path references', function () {
    // name = *( CHAR ) allows zero characters, matching the OpenAPI spec
    assert.isTrue(test('$request.query.'));
    assert.isTrue(test('$request.path.'));
  });

  it('should reject { and } in JSON pointer paths', function () {
    // { and } are excluded from json-pointer grammar to allow unambiguous
    // parsing of embedded expressions like {$request.body#/status}
    assert.isFalse(test('$request.body#/foo}'));
    assert.isFalse(test('$request.body#/foo{'));
    assert.isFalse(test('$request.body#/{foo}'));
  });
});
