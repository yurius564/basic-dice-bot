/** Reads the formatting of a Discord message, to show an answer in the page like Discord does. */

/** The colors that the codes 31 and 32 of an "ansi" block have in Discord. */
const ANSI_COLORS = { 31: '#DE464A', 32: '#1B8D4D' };

/** What can be at any place of a text. The first group is the text inside. */
const INLINE = [
  { type: 'escaped',   pattern: /\\([^\w\s])/y },
  { type: 'block',     pattern: /```(?:\w+\n)?\n*([^]*?)\n*```/y },
  { type: 'code',      pattern: /`([^`]+)`/y },
  { type: 'bold',      pattern: /\*\*([^]+?)\*\*(?!\*)/y },
  { type: 'underline', pattern: /__([^]+?)__(?!_)/y },
  { type: 'italic',    pattern: /\*([^\s*][^*]*)\*/y },
  { type: 'italic',    pattern: /_([^_]+)_(?!\w)/y },
  { type: 'strike',    pattern: /~~([^]+?)~~/y },
  { type: 'spoiler',   pattern: /\|\|([^]+?)\|\|/y },
  { type: 'link',      pattern: /\[([^\]]+)\]\(<[^>]+>\)/y },
  { type: 'mention',   pattern: /<@(\d+)>/y },
];

/** What takes a whole line. */
const LINES = [
  { type: 'small',  pattern: /-# (.+)\n?/y },
  { type: 'title1', pattern: /# (.+)\n?/y },
  { type: 'title2', pattern: /## (.+)\n?/y },
  { type: 'title3', pattern: /### (.+)\n?/y },
];
const NO_FORMATTING = ['escaped', 'code', 'mention'];

/** The color of codes like "1;32" or "1;38;2;255;0;0", or null for the one of the text. */
function ansiColor(codes) {
  const exact = codes.match(/38;2;(\d+);(\d+);(\d+)/);
  if(exact) return `rgb(${exact.slice(1).join(', ')})`;
  const known = codes.split(';').find(code => code in ANSI_COLORS);
  return ANSI_COLORS[known] ?? null;
}

/** @returns {{text: string, color: string|null}[]} the parts of a code block */
function readAnsi(text) {
  const parts = [];
  let color = null;
  for(const part of text.split(/(\u001b\[[\d;]*m)/)) {
    const codes = part.match(/^\u001b\[([\d;]*)m$/);
    if(codes) color = ansiColor(codes[1]);
    else if(part !== '') parts.push({ text: part, color });
  }
  return parts;
}

function findFormat(formats, text, index) {
  for(const { type, pattern } of formats) {
    pattern.lastIndex = index;
    const match = pattern.exec(text);
    if(match) return { type, inside: match[1], length: match[0].length };
  }
  return null;
}

/**
 * @returns {object[]} in order: { type: 'text', text }, { type: 'code' or 'mention', text },
 *   { type: 'block', parts } or, for the other formats, { type, children }
 */
function readMarkdown(text, isInside = false) {
  const nodes = [];
  let plain = '';
  let index = 0;
  const endPlain = () => {
    if(plain !== '') nodes.push({ type: 'text', text: plain });
    plain = '';
  };
  while(index < text.length) {
    const isLineStart = !isInside && (index === 0 || text[index - 1] === '\n');
    const line = isLineStart ? findFormat(LINES, text, index) : null;
    const found = line ?? findFormat(INLINE, text, index);
    if(found === null || found.type === 'escaped') {
      plain += found?.inside ?? text[index];
      index += found?.length ?? 1;
      continue;
    }
    endPlain();
    nodes.push(formatNode(found));
    index += found.length;
  }
  endPlain();
  return nodes;
}

function formatNode({ type, inside }) {
  if(type === 'block') return { type, parts: readAnsi(inside) };
  if(NO_FORMATTING.includes(type)) return { type, text: inside };
  return { type, children: readMarkdown(inside, true) };
}
