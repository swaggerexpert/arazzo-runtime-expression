import { assert } from 'chai';

import { parse } from '../../src/index.js';

describe('parse', function () {
  context('result', function () {
    [
      ['$inputs.a#/b{', '{'],
      ['$inputs.a#/😀/b{', '{'],
      ['$inputs.a#/😀~2', '2'],
      ['$inputs.a#/\ud83d/😀{', '{'],
      ['$foo😀', '$'],
    ].forEach(([expression, stoppedAt]) => {
      specify(`should report index where parsing of ${JSON.stringify(expression)} stopped`, () => {
        const { result } = parse(expression);

        assert.isFalse(result.success);
        assert.strictEqual(result.length, expression.length);
        assert.strictEqual(expression[result.maxMatched], stoppedAt);
      });
    });

    specify('should report full length of a valid expression with surrogate pairs', function () {
      const expression = '$inputs.a#/😀/𝄞';
      const { result } = parse(expression);

      assert.isTrue(result.success);
      assert.strictEqual(result.length, expression.length);
      assert.strictEqual(result.matched, expression.length);
      assert.strictEqual(result.maxMatched, expression.length);
    });
  });
});
