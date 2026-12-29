/** The preview reads the formatting of the answers like Discord does. */
import assert from 'node:assert';
import test from 'node:test';
import { loadScripts } from './load.js';

const run = loadScripts();
const readMarkdown = run('readMarkdown');
const Bot = run('Bot');
const Command = run('Command');

/** "bold(5)" for a "**5**". */
function outline(nodes) {
  const parts = nodes.map(({ type, text, parts: runs, children }) => {
    if(type === 'text') return text;
    if(type === 'block') return `block(${runs.map(run => `${run.color ?? 'none'}:${run.text}`).join('|')})`;
    return `${type}(${text ?? outline(children)})`;
  });
  return parts.join('');
}
const read = text => outline(readMarkdown(text));

/** What the preview gets for a message, with these rules. */
function answer(content, rules = [], options = {}) {
  const message = { id: '5', guild_id: '7', channel_id: '1', author: { id: '2' }, content };
  return Bot.replies(message, new Command('!r').answer(content, { ...options, rules }));
}
const rule = (...commands) => ({ prefix: '', trigger: { which: 'always' }, commands });

test('reads the formats of a text', () => {
  assert.strictEqual(read('= **12** of *fire*'), '= bold(12) of italic(fire)');
  assert.strictEqual(read('__a__ ~~b~~ _c_ `d*e*`'), 'underline(a) strike(b) italic(c) code(d*e*)');
  assert.strictEqual(read('||**a** b||'), 'spoiler(bold(a) b)');
  assert.strictEqual(read('2 * 3 * 4, a_b_c, 5 | 6'), '2 * 3 * 4, a_b_c, 5 | 6');
  assert.strictEqual(read('\\*a\\* \\<b'), '*a* <b');
  assert.strictEqual(read(''), '');
});

test('reads what takes a whole line only at its start', () => {
  assert.strictEqual(read('# HIT\nwell done'), 'title1(HIT)well done');
  assert.strictEqual(read('a\n### b # c'), 'a\ntitle3(b # c)');
  assert.strictEqual(read('#nope and # this'), '#nope and # this');
});

test('reads the colors of a code block', () => {
  const text = '```ansi\n[\u001b[1;32m6\u001b[0m+2+\u001b[1;38;2;255;0;8m1\u001b[0m]\n```= **9**';
  const block = 'block(none:[|#1B8D4D:6|none:+2+|rgb(255, 0, 8):1|none:])';
  assert.strictEqual(read(text), `${block}= bold(9)`);
  assert.strictEqual(read('```\n4\n```= **4**'), 'block(none:4)= bold(4)');
});

test('reads the whole answer of the bot', () => {
  const [plain] = answer('!r 2*3 + d6', [], { colors: false });
  const quote = 'small(↪ mention(2): link(!r 2*3 + d6))';
  assert.match(read(plain.content), /^small\(.+\)block\(none:2 × 3 \+ \d\)= bold\(\d+\)$/);
  assert.ok(read(plain.content).startsWith(quote));

  const [hidden] = answer('!r 2d6', [rule({ type: 'hide' }, { type: 'say', text: 'CRITICAL' })]);
  assert.match(read(hidden.content), /\)spoiler\(\[\d\+\d\] = bold\(\d+\)\nCRITICAL\)$/);

  const [marked] = answer('!r 2d6', [rule({ type: 'mark', color: '#FFFF00' })]);
  assert.strictEqual(marked.embeds[0].color, 0xFFFF00);
  assert.match(read(marked.embeds[0].description), /^block\(.+\)= bold\(\d+\)$/);
});
