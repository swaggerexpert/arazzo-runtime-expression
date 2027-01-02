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
              referenceTokens: [{ type: 'ReferenceToken', value: 'firstName' }],
            },
          });
        });
      });

      context('given $sourceDescriptions edge cases', function () {
        specify('should not attach stepsReference for non-step opaque references', function () {
          [
            '$sourceDescriptions.petStore.getPets',
            '$sourceDescriptions.api.wf.inputs.x',
            '$sourceDescriptions.api.wf.outputs.y',
            '$sourceDescriptions.api.wf.steps.step.extra',
            '$sourceDescriptions.api..steps.step',
            '$sourceDescriptions.api.wf.steps.',
            '$sourceDescriptions.api.wf.steps.a/b',
            '$sourceDescriptions.api.wf.\u017Fteps.step',
          ].forEach((expression) => {
            const { result, tree } = parse(expression);

            assert.isTrue(result.success, expression);
            assert.strictEqual(tree.type, 'SourceDescriptionsExpression', expression);
            assert.isUndefined(tree.stepsReference, expression);
          });
        });

        specify('should attach stepsReference for mixed-case .steps. segments', function () {
          assert.deepEqual(parse('$sourceDescriptions.api.my-wf.sTePs.my_step').tree, {
            type: 'SourceDescriptionsExpression',
            sourceName: 'api',
            reference: 'my-wf.sTePs.my_step',
            stepsReference: {
              type: 'WorkflowsStepsExpression',
              workflowId: 'my-wf',
              stepId: 'my_step',
            },
          });
        });
      });

      context('given re-entrant custom translator and long expressions', function () {
        specify('should support re-entrant parse() calls inside a custom translator', function () {
          class ReentrantTranslator extends ASTTranslator {
            getTree() {
              const inner = parse('$method');
              assert.isTrue(inner.result.success);
              assert.deepEqual(inner.tree, { type: 'MethodExpression' });
              return super.getTree();
            }
          }

          const { result, tree } = parse('$url', { translator: new ReentrantTranslator() });
          assert.isTrue(result.success);
          assert.deepEqual(tree, { type: 'UrlExpression' });
        });

        specify('should support nested parse() calls while parsing is in progress', function () {
          const translator = new ASTTranslator();
          const { init } = translator;
          let inner;
          translator.init = (...args) => {
            inner = parse('$method');
            init(...args);
          };

          const { result, tree } = parse('$inputs.id', { translator });

          assert.deepEqual(inner.tree, { type: 'MethodExpression' });
          assert.isTrue(result.success);
          assert.deepEqual(tree, parse('$inputs.id').tree);
        });

        specify('should parse very long expressions (> 4096 chars)', function () {
          const longPointer = '/segment'.repeat(600);
          const { result, tree } = parse(`$request.body#${longPointer}`);

          assert.isTrue(result.success);
          assert.strictEqual(tree.type, 'RequestExpression');
          assert.strictEqual(tree.source.reference.jsonPointer.value, longPointer);
          assert.lengthOf(tree.source.reference.jsonPointer.referenceTokens, 600);
        });
      });
    });
  });
});
