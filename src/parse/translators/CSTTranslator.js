import { Ast as AST } from 'apg-lite';

import cstCallback from '../callbacks/cst.js';

// Callbacks are stateless; create them once and share across translator instances.
const callbacks = {
  // expression-string grammar rules
  'expression-string': cstCallback('expression-string'),
  'embedded-expression': cstCallback('embedded-expression'),
  'literal-char': cstCallback('literal-char'),
  // main expression grammar rules
  expression: cstCallback('expression'),
  'http-source': cstCallback('http-source'),
  'message-source': cstCallback('message-source'),
  'header-reference': cstCallback('header-reference'),
  'query-reference': cstCallback('query-reference'),
  'path-reference': cstCallback('path-reference'),
  'body-reference': cstCallback('body-reference'),
  'payload-reference': cstCallback('payload-reference'),
  'json-pointer': cstCallback('json-pointer'),
  'reference-token': cstCallback('reference-token'),
  'inputs-reference': cstCallback('inputs-reference'),
  'input-name': cstCallback('input-name'),
  'outputs-reference': cstCallback('outputs-reference'),
  'output-name': cstCallback('output-name'),
  'steps-reference': cstCallback('steps-reference'),
  'workflows-reference': cstCallback('workflows-reference'),
  'workflows-value-reference': cstCallback('workflows-value-reference'),
  'workflows-steps-reference': cstCallback('workflows-steps-reference'),
  'workflow-id': cstCallback('workflow-id'),
  'workflow-field': cstCallback('workflow-field'),
  'workflow-field-name': cstCallback('workflow-field-name'),
  'source-reference': cstCallback('source-reference'),
  'source-name': cstCallback('source-name'),
  'source-reference-id': cstCallback('source-reference-id'),
  'components-reference': cstCallback('components-reference'),
  'component-type': cstCallback('component-type'),
  'component-name': cstCallback('component-name'),
  name: cstCallback('name'),
  token: cstCallback('token'),
  'step-id': cstCallback('step-id'),
};

class CSTTranslator extends AST {
  constructor() {
    super();

    this.callbacks = { ...callbacks };
  }

  getTree() {
    const data = { stack: [], root: null };
    this.translate(data);
    return data.root;
  }
}

export default CSTTranslator;
