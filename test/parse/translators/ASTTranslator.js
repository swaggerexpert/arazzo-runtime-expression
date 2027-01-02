import { assert } from 'chai';
import { jestExpect as expect } from 'mocha-expect-snapshot';

import { parse, ASTTranslator } from '../../../src/index.js';

describe('parse', function () {
  context('translators', function () {
    context('ASTTranslator', function () {
      specify('should translate $url to an AST', function () {
        const parseResult = parse('$url', { translator: new ASTTranslator() });

        assert.isTrue(parseResult.result.success);
        expect(parseResult.tree).toMatchSnapshot();
      });

      specify('should translate $request.body#/user/id to an AST', function () {
        const parseResult = parse('$request.body#/user/id', { translator: new ASTTranslator() });

        assert.isTrue(parseResult.result.success);
        expect(parseResult.tree).toMatchSnapshot();
      });

      specify('should translate $steps.login.outputs.token to an AST', function () {
        const parseResult = parse('$steps.login.outputs.token', {
          translator: new ASTTranslator(),
        });

        assert.isTrue(parseResult.result.success);
        expect(parseResult.tree).toMatchSnapshot();
      });

      context('given keywords in non-canonical case', function () {
        [
          ['$URL', '$url'],
          ['$Method', '$method'],
          ['$STATUSCODE', '$statusCode'],
          ['$statuscode', '$statusCode'],
          ['$SELF', '$self'],
          ['$Request.Header.Accept', '$request.header.Accept'],
          ['$REQUEST.QUERY.pageSize', '$request.query.pageSize'],
          ['$Request.Path.userId', '$request.path.userId'],
          ['$RESPONSE.BODY#/userId', '$response.body#/userId'],
          ['$Message.Payload#/userId', '$message.payload#/userId'],
          ['$INPUTS.userName', '$inputs.userName'],
          ['$Outputs.userName', '$outputs.userName'],
          ['$Steps.getUser.OUTPUTS.userName', '$steps.getUser.outputs.userName'],
          ['$Workflows.getUser.INPUTS.userName', '$workflows.getUser.inputs.userName'],
          ['$workflows.getUser.Outputs.userName', '$workflows.getUser.outputs.userName'],
          ['$WORKFLOWS.getUser.Steps.stepOne', '$workflows.getUser.steps.stepOne'],
          ['$SourceDescriptions.petStore.getPet', '$sourceDescriptions.petStore.getPet'],
          ['$Components.Parameters.userName', '$components.parameters.userName'],
          ['$components.SUCCESSACTIONS.endFlow', '$components.successActions.endFlow'],
          ['$components.failureactions.retryFlow', '$components.failureActions.retryFlow'],
        ].forEach(([expression, canonical]) => {
          specify(`should translate ${expression} to the same AST as ${canonical}`, function () {
            const { result, tree } = parse(expression);

            assert.isTrue(result.success);
            assert.isDefined(tree);
            assert.deepEqual(tree, parse(canonical).tree);
          });
        });

        specify(
          'should keep source reference as written and normalize steps reference',
          function () {
            assert.deepEqual(parse('$sourceDescriptions.petStore.getPet.STEPS.stepOne').tree, {
              type: 'SourceDescriptionsExpression',
              sourceName: 'petStore',
              reference: 'getPet.STEPS.stepOne',
              stepsReference: {
                type: 'WorkflowsStepsExpression',
                workflowId: 'getPet',
                stepId: 'stepOne',
              },
            });
          },
        );

        specify('should keep the case of names and ids', function () {
          assert.deepEqual(parse('$STEPS.getUser.OUTPUTS.userName#/firstName').tree, {
            type: 'StepsExpression',
            stepId: 'getUser',
            field: 'outputs',
            outputName: 'userName',
            jsonPointer: {
              type: 'JsonPointer',
              value: '/firstName',
              referenceTokens: [{ type: 'ReferenceToken', value: 'firstName', key: 'firstName' }],
            },
          });
        });
      });

      context('given JSON Pointer with escaped reference tokens', function () {
        [
          ['a~1b', 'a/b'],
          ['a~0b', 'a~b'],
          ['~01', '~1'],
          ['~00', '~0'],
          ['~1~0~1', '/~/'],
          ['', ''],
        ].forEach(([value, key]) => {
          specify(`should keep value '${value}' and unescape it to key '${key}'`, function () {
            const { jsonPointer } = parse(`$request.body#/${value}`).tree.source.reference;

            assert.deepEqual(jsonPointer, {
              type: 'JsonPointer',
              value: `/${value}`,
              referenceTokens: [{ type: 'ReferenceToken', value, key }],
            });
          });
        });
      });
    });
  });
});
