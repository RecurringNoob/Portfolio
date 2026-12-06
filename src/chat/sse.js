// Incremental parser for Server-Sent Events. The chat endpoint is a POST, so the browser's
// EventSource (GET only) cannot be used; the response body is read with fetch and fed here.
//
//   const parser = createSSEParser(({ event, data }) => ...);
//   parser.push(textChunk);   // any chunking: events may be split anywhere

function parseBlock(block) {
  let event = 'message';
  const data = [];

  for (const line of block.split('\n')) {
    if (!line || line.startsWith(':')) continue; // blank or comment (keep-alive)
    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    const value = colon === -1 ? '' : line.slice(colon + 1).replace(/^ /, '');
    if (field === 'event') event = value;
    else if (field === 'data') data.push(value);
  }

  if (data.length === 0) return null;

  let parsed = null;
  try { parsed = JSON.parse(data.join('\n')); } catch { /* leave null: not JSON */ }
  return { event, data: parsed };
}

export function createSSEParser(onEvent) {
  let buffer = '';

  return {
    push(chunk) {
      // Normalise on the whole buffer so a "\r\n" split across two chunks is still seen.
      buffer = (buffer + chunk).replace(/\r\n/g, '\n');

      let end;
      while ((end = buffer.indexOf('\n\n')) !== -1) {
        const block = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        const evt = parseBlock(block);
        if (evt) onEvent(evt);
      }
    },
  };
}
