import { utilities, identifiers } from 'apg-lite';

const cst = (nodeType) => {
  return (state, chars, phraseIndex, phraseLength, data) => {
    if (state === identifiers.SEM_PRE) {
      const node = {
        type: nodeType,
        text: utilities.charsToString(chars, phraseIndex, phraseLength),
        start: phraseIndex,
        length: phraseLength,
        children: [],
      };

      // apg-lite counts code points. Only inputs with surrogate pairs need conversion.
      if (!data.root && node.text.length !== phraseLength) {
        data.cursor = { codePoint: 0, offset: 0 };
      }

      // SEM_PRE visits nodes in source order, so the cursor never rescans a prefix.
      const { cursor } = data;
      if (cursor) {
        while (cursor.codePoint < phraseIndex) {
          cursor.offset += chars[cursor.codePoint] > 0xffff ? 2 : 1;
          cursor.codePoint += 1;
        }
        node.start = cursor.offset;
        node.length = node.text.length;
      }

      if (data.stack.length > 0) {
        data.stack[data.stack.length - 1].children.push(node);
      } else {
        data.root = node;
      }

      data.stack.push(node);
    }

    if (state === identifiers.SEM_POST) {
      data.stack.pop();
    }
  };
};

export default cst;
