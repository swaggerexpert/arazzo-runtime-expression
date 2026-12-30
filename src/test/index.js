import parse from '../parse/index.js';

const test = (runtimeExpression) => {
  if (typeof runtimeExpression !== 'string') return false;
  // every runtime expression starts with `$` (shortest valid is `$url`); skip parsing anything else
  if (runtimeExpression.length < 4 || runtimeExpression.charCodeAt(0) !== 36) return false;

  try {
    // validation only, no tree is needed
    const { result } = parse(runtimeExpression, { translator: null });
    return result.success;
  } catch {
    return false;
  }
};

export default test;
