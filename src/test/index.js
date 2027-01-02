import parse from '../parse/index.js';

const test = (runtimeExpression) => {
  if (typeof runtimeExpression !== 'string') return false;
  // every runtime expression starts with `$`; skip parsing anything else
  if (!runtimeExpression.startsWith('$')) return false;

  try {
    // validation only, no tree is needed
    const { result } = parse(runtimeExpression, { translator: null });
    return result.success;
  } catch {
    return false;
  }
};

export default test;
