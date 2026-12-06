// A deliberately tiny subset of Markdown for chat replies: paragraphs, bullet / numbered
// lists and **bold**. The model is told to answer in short prose and to use a bulleted list
// only when asked to list things, so this is all it needs. Output is plain data that React
// renders as elements; no HTML string is ever built, so nothing in a reply can inject markup.

/** "a **b** c" -> [{ text: 'a ' }, { text: 'b', bold: true }, { text: ' c' }] */
export function parseInline(text) {
  const out = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  let m;

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out.length > 0 ? out : [{ text: '' }];
}

const LIST_ITEM = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/;

/**
 * @returns {Array<
 *   { type: 'p',    lines: Array<Array<{text:string,bold?:boolean}>> } |
 *   { type: 'list', ordered: boolean, items: Array<Array<{text:string,bold?:boolean}>> }
 * >}
 */
export function parseBlocks(text) {
  const blocks = [];
  let para = [];
  let list = null;

  const flushPara = () => {
    if (para.length > 0) blocks.push({ type: 'p', lines: para.map(parseInline) });
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };

  for (const raw of String(text ?? '').replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trimEnd();

    if (!line.trim()) { flushPara(); flushList(); continue; }

    const item = LIST_ITEM.exec(line);
    if (item) {
      flushPara();
      const ordered = /^\s*\d/.test(line);
      if (!list || list.ordered !== ordered) {
        flushList();
        list = { type: 'list', ordered, items: [] };
      }
      list.items.push(parseInline(item[1]));
      continue;
    }

    flushList();
    para.push(line.trim());
  }

  flushPara();
  flushList();
  return blocks;
}
