import { Parser } from 'apg-lite';

import Grammar from '../../../grammar.js';
import { normalizeLiterals } from '../../../literals.js';
import CSTTranslator from '../CSTTranslator.js';

const grammar = new Grammar();
const stepsParser = new Parser();
const stepsTranslator = new CSTTranslator();
stepsParser.ast = stepsTranslator;
const MAX_SHARED_INPUT_LENGTH = 4096;

// Necessary condition for `workflow-id "." "steps" "." step-id` (ASCII case-insensitive
// per RFC 5234): avoids a secondary apg-lite parse for opaque $sourceDescriptions references.
const stepsSegmentPattern = /\.[sS][tT][eE][pP][sS]\./;

export const transformCSTtoAST = (node, transformerMap) => {
  const transformer = transformerMap[node.type];
  if (!transformer) {
    throw new Error(`No transformer for CST node type: ${node.type}`);
  }
  return transformer(node);
};

// Best-effort, non-committal detection of a `$workflows.<workflowId>.steps.<stepId>`-shaped
// value nested inside an opaque `$sourceDescriptions.<name>.<reference>` reference (the
// dependsOn cross-document step-reference syntax). This reuses the primary grammar's
// `workflows-reference` rule as a secondary parse over just the `reference` substring — it
// never affects whether the outer `$sourceDescriptions.` expression itself is valid, and only
// enriches the AST when the opaque string happens to fully, unambiguously match the shape.
const tryParseWorkflowsStepsReference = (referenceText) => {
  if (!stepsSegmentPattern.test(referenceText)) return undefined;

  let activeParser = stepsParser;
  let activeTranslator = stepsTranslator;
  if (referenceText.length > MAX_SHARED_INPUT_LENGTH) {
    activeParser = new Parser();
    activeTranslator = new CSTTranslator();
    activeParser.ast = activeTranslator;
  }

  let result;
  try {
    result = activeParser.parse(grammar, 'workflows-reference', referenceText);
  } catch {
    return undefined;
  }
  if (!result.success) return undefined;

  const tree = activeTranslator.getTree();
  const stepsRefNode = tree.children.find((c) => c.type === 'workflows-steps-reference');
  if (!stepsRefNode) return undefined; // matched, but as inputs/outputs, not steps

  const workflowIdNode = tree.children.find((c) => c.type === 'workflow-id');
  const stepIdNode = stepsRefNode.children.find((c) => c.type === 'step-id');

  return {
    type: 'WorkflowsStepsExpression',
    workflowId: workflowIdNode.text,
    stepId: stepIdNode.text,
  };
};

// `http-source` and `message-source` differ only in which references the grammar allows,
// so both produce the same `Source` AST node.
const transformSource = (node) => ({
  type: 'Source',
  reference: transformCSTtoAST(node.children[0], transformers),
});

const transformers = {
  ['expression'](node) {
    if (node.children.length === 0) {
      // quoted ABNF literals are case-insensitive (RFC 5234, section 2.3)
      const text = node.text.toLowerCase();

      if (text === '$url') return { type: 'UrlExpression' };
      if (text === '$method') return { type: 'MethodExpression' };
      if (text === '$statuscode') return { type: 'StatusCodeExpression' };
      if (text === '$self') return { type: 'SelfExpression' };

      throw new Error(`No transformer for expression: ${node.text}`);
    }

    const child = node.children[0];

    switch (child.type) {
      case 'http-source': {
        const prefix = node.text.slice(0, 10).toLowerCase();
        if (prefix.startsWith('$request.')) {
          return {
            type: 'RequestExpression',
            source: transformSource(child),
          };
        }
        if (prefix === '$response.') {
          return {
            type: 'ResponseExpression',
            source: transformSource(child),
          };
        }
        throw new Error(`No transformer for expression: ${node.text}`);
      }
      case 'message-source':
        return {
          type: 'MessageExpression',
          source: transformSource(child),
        };
      case 'inputs-reference':
      case 'outputs-reference':
      case 'steps-reference':
      case 'workflows-reference':
      case 'source-reference':
      case 'components-reference':
        return transformCSTtoAST(child, transformers);
      default:
        throw new Error(`No transformer for expression: ${node.text}`);
    }
  },

  ['http-source']: transformSource,

  ['message-source']: transformSource,

  ['header-reference'](node) {
    const tokenNode = node.children.find((c) => c.type === 'token');
    return { type: 'HeaderReference', token: tokenNode.text.toLowerCase() };
  },

  ['query-reference'](node) {
    const nameNode = node.children.find((c) => c.type === 'name');
    return { type: 'QueryReference', name: nameNode.text };
  },

  ['path-reference'](node) {
    const nameNode = node.children.find((c) => c.type === 'name');
    return { type: 'PathReference', name: nameNode.text };
  },

  ['body-reference'](node) {
    const jsonPointerNode = node.children.find((c) => c.type === 'json-pointer');
    if (!jsonPointerNode) {
      return { type: 'BodyReference' };
    }
    return {
      type: 'BodyReference',
      jsonPointer: transformCSTtoAST(jsonPointerNode, transformers),
    };
  },

  ['payload-reference'](node) {
    const jsonPointerNode = node.children.find((c) => c.type === 'json-pointer');
    if (!jsonPointerNode) {
      return { type: 'PayloadReference' };
    }
    return {
      type: 'PayloadReference',
      jsonPointer: transformCSTtoAST(jsonPointerNode, transformers),
    };
  },

  ['json-pointer'](node) {
    const referenceTokens = [];
    for (let i = 0; i < node.children.length; i += 1) {
      const child = node.children[i];
      if (child.type === 'reference-token') {
        referenceTokens.push({ type: 'ReferenceToken', value: child.text });
      }
    }
    return {
      type: 'JsonPointer',
      value: node.text,
      referenceTokens,
    };
  },

  ['reference-token'](node) {
    return { type: 'ReferenceToken', value: node.text };
  },

  ['inputs-reference'](node) {
    const inputNameNode = node.children.find((c) => c.type === 'input-name');
    const jsonPointerNode = node.children.find((c) => c.type === 'json-pointer');

    const result = {
      type: 'InputsExpression',
      name: inputNameNode.text,
    };

    if (jsonPointerNode) {
      result.jsonPointer = transformCSTtoAST(jsonPointerNode, transformers);
    }

    return result;
  },

  ['outputs-reference'](node) {
    const outputNameNode = node.children.find((c) => c.type === 'output-name');
    const jsonPointerNode = node.children.find((c) => c.type === 'json-pointer');

    const result = {
      type: 'OutputsExpression',
      name: outputNameNode.text,
    };

    if (jsonPointerNode) {
      result.jsonPointer = transformCSTtoAST(jsonPointerNode, transformers);
    }

    return result;
  },

  ['steps-reference'](node) {
    const stepIdNode = node.children.find((c) => c.type === 'step-id');
    const outputNameNode = node.children.find((c) => c.type === 'output-name');
    const jsonPointerNode = node.children.find((c) => c.type === 'json-pointer');

    const result = {
      type: 'StepsExpression',
      stepId: stepIdNode.text,
      field: 'outputs',
      outputName: outputNameNode.text,
    };

    if (jsonPointerNode) {
      result.jsonPointer = transformCSTtoAST(jsonPointerNode, transformers);
    }

    return result;
  },

  ['workflows-reference'](node) {
    const workflowIdNode = node.children.find((c) => c.type === 'workflow-id');
    const stepsRefNode = node.children.find((c) => c.type === 'workflows-steps-reference');

    if (stepsRefNode) {
      const stepIdNode = stepsRefNode.children.find((c) => c.type === 'step-id');
      return {
        type: 'WorkflowsStepsExpression',
        workflowId: workflowIdNode.text,
        stepId: stepIdNode.text,
      };
    }

    const valueRefNode = node.children.find((c) => c.type === 'workflows-value-reference');
    const fieldNode = valueRefNode.children.find((c) => c.type === 'workflow-field');
    const fieldNameNode = valueRefNode.children.find((c) => c.type === 'workflow-field-name');
    const jsonPointerNode = valueRefNode.children.find((c) => c.type === 'json-pointer');

    const result = {
      type: 'WorkflowsExpression',
      workflowId: workflowIdNode.text,
      field: normalizeLiterals(fieldNode.text),
      fieldName: fieldNameNode.text,
    };

    if (jsonPointerNode) {
      result.jsonPointer = transformCSTtoAST(jsonPointerNode, transformers);
    }

    return result;
  },

  ['source-reference'](node) {
    const sourceNameNode = node.children.find((c) => c.type === 'source-name');
    const referenceNode = node.children.find((c) => c.type === 'source-reference-id');

    const result = {
      type: 'SourceDescriptionsExpression',
      sourceName: sourceNameNode.text,
      reference: referenceNode.text,
    };

    const stepsReference = tryParseWorkflowsStepsReference(referenceNode.text);
    if (stepsReference) {
      result.stepsReference = stepsReference;
    }

    return result;
  },

  ['components-reference'](node) {
    const typeNode = node.children.find((c) => c.type === 'component-type');
    const nameNode = node.children.find((c) => c.type === 'component-name');

    return {
      type: 'ComponentsExpression',
      componentType: normalizeLiterals(typeNode.text),
      componentName: nameNode.text,
    };
  },
};

export default transformers;
