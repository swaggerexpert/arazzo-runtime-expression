import { identifiers } from 'apg-lite';

const CHUNK_SIZE = 0x8000;

// Convert a slice of Unicode code points to a string without apg-lite's double array slice.
const charsToString = (chars, start, length) => {
  if (length <= 0) return '';
  if (length === 1) return String.fromCodePoint(chars[start]);

  const end = start + length;
  if (length <= 64) {
    let out = '';
    for (let i = start; i < end; i += 1) {
      const cp = chars[i];
      out += cp <= 0xffff ? String.fromCharCode(cp) : String.fromCodePoint(cp);
    }
    return out;
  }

  let out = '';
  for (let i = start; i < end; i += CHUNK_SIZE) {
    out += String.fromCodePoint.apply(null, chars.slice(i, Math.min(i + CHUNK_SIZE, end)));
  }
  return out;
};

const cst = (nodeType) => {
  return (state, chars, phraseIndex, phraseLength, data) => {
    if (state === identifiers.SEM_PRE) {
      const node = {
        type: nodeType,
        text: charsToString(chars, phraseIndex, phraseLength),
        start: phraseIndex,
        length: phraseLength,
        children: [],
      };

      if (data.stack.length > 0) {
        data.stack[data.stack.length - 1].children.push(node);
      } else {
        data.root = node;
      }

      data.stack.push(node);
    } else if (state === identifiers.SEM_POST) {
      data.stack.pop();
    }
  };
};

export default cst;
