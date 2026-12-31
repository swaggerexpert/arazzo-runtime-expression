import { assert } from 'chai';
import { jestExpect as expect } from 'mocha-expect-snapshot';

import { parse, CSTTranslator } from '../../../src/index.js';

describe('parse', function () {
  context('translators', function () {
    context('CSTTranslator', function () {
      specify('should translate $url to a CST', function () {
        const parseResult = parse('$url', { translator: new CSTTranslator() });

        assert.isTrue(parseResult.result.success);
        expect(parseResult.tree).toMatchSnapshot();
      });

      specify('should translate $request.body#/user/id to a CST', function () {
        const parseResult = parse('$request.body#/user/id', { translator: new CSTTranslator() });

        assert.isTrue(parseResult.result.success);
        expect(parseResult.tree).toMatchSnapshot();
      });

      ['$inputs.a#/😀/b', '$inputs.a#/漢/é/b', '$inputs.a#/😀/𝄞x//b'].forEach((expression) => {
        specify(`should report UTF-16 offsets for ${expression}`, function () {
          const { result, tree } = parse(expression, { translator: new CSTTranslator() });

          assert.isTrue(result.success);
          const checkSpan = ({ text, start, length, children }) => {
            assert.strictEqual(length, text.length);
            assert.strictEqual(expression.slice(start, start + length), text);
            children.forEach(checkSpan);
          };
          checkSpan(tree);
        });
      });

      specify('should translate $steps.login.outputs.token to a CST', function () {
        const parseResult = parse('$steps.login.outputs.token', {
          translator: new CSTTranslator(),
        });

        assert.isTrue(parseResult.result.success);
        expect(parseResult.tree).toMatchSnapshot();
      });
    });
  });
});
