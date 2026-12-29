/** Which messages get an answer, and the way of the answer back to the channel. */
import assert from 'node:assert';
import test from 'node:test';
import { loadScripts } from './load.js';

const LINK = 'https://discord.com/api/webhooks/77/secret-link';
const SETTINGS = { token: 'secret', command: '', webhook: LINK };
const READY = { user: { id: '1', username: 'Dados', avatar: null }, application: { id: '9' } };
const nextTurn = () => new Promise(resolve => setImmediate(resolve));

/** A bot with a fake Discord. `replies` are the answers to its requests after the first one. */
async function start(settings = SETTINGS, replies = []) {
  const posts = [];
  const states = [];
  const waits = [];
  const sockets = [];
  class FakeSocket {
    constructor() {
      sockets.push(this);
    }
    send() {}
    close() {}
    say(t, d) {
      this.onmessage({ data: JSON.stringify({ op: 0, t, s: 1, d }) });
    }
  }
  const fetch = async (url, request) => {
    if(!request) return Response.json({ channel_id: '10' });
    posts.push({ url, ...JSON.parse(request.body) });
    return replies.shift() ?? new Response(null, { status: 204 });
  };
  const run = loadScripts({ WebSocket: FakeSocket, fetch });
  const Bot = run('Bot');
  const clock = {
    after(wait, callback) {
      waits.push(wait);
      const isRetry = wait < 1000;
      if(isRetry) callback();
    },
    cancel() {},
  };
  const bot = new Bot(clock);
  bot.onChange = state => states.push(state);
  await bot.start(settings);
  const say = async (content, { channel = '10', webhook, member } = {}) => {
    const before = posts.length;
    const message = {
      id: '55',
      guild_id: '7',
      channel_id: channel,
      webhook_id: webhook,
      author: { id: '2', username: 'ana' },
      member,
      content,
    };
    sockets[0].say('MESSAGE_CREATE', message);
    await nextTurn();
    await nextTurn();
    return posts.slice(before).map(post => post.content);
  };
  sockets[0]?.say('READY', READY);
  return { bot, posts, states, waits, sockets, say };
}

test('answers a roll through the webhook, with the name of the bot', async () => {
  const { posts, states, say } = await start();
  const [answer] = await say('2d6 + 3');
  const [quote, , values, total] = answer.split('\n');
  assert.strictEqual(quote, '-# ↪ <@2>: [2d6 + 3](<https://discord.com/channels/7/10/55>)');
  assert.match(values, /^\[.+\+.+\] \+ 3$/);
  assert.match(total, /^```= \*\*\d+\*\*$/);
  assert.strictEqual(posts[0].url, 'https://discord.com/api/v10/webhooks/77/secret-link');
  assert.strictEqual(posts[0].username, 'Dados');
  assert.strictEqual(posts[0].allowed_mentions.parse.length, 0);
  assert.strictEqual(states.at(-1).status, 'online');
  assert.match(states.at(-1).invite, /client_id=9$/);
});

test('the options can change while the bot runs', async () => {
  const { bot, say } = await start();
  bot.options = { colors: false, rules: [] };
  assert.match((await say('60d4'))[0], /\n```\n\[/);
  bot.options = { colors: true, rules: [] };
  assert.match((await say('60d4'))[0], /\n```ansi\n\[/);
});

test('a marked answer goes in an embed with that color', async () => {
  const { bot, posts, say } = await start();
  const always = { which: 'always' };
  const commands = [{ type: 'mark', color: '#FFFF00' }];
  bot.options = { colors: true, rules: [{ prefix: '', trigger: always, commands }] };
  const [content] = await say('2d6');
  assert.match(content, /^-# ↪ <@2>: \[2d6\]\(<.+>\)$/);
  assert.strictEqual(posts[0].embeds[0].color, 0xFFFF00);
  assert.match(posts[0].embeds[0].description, /^```[^]+```= \*\*\d+\*\*$/);
});

test('each mark paints only its rolls, in as many messages as the boxes need', async () => {
  const { bot, posts, say } = await start();
  const marked = (value, color) => {
    const trigger = { which: 'result', die: '*', op: '==', value };
    return { prefix: '', trigger, commands: [{ type: 'mark', color }] };
  };
  const COLORS = { 1: 0xFF0000, 4: 0xFFFF00 };
  const rules = [marked(1, '#FF0000'), marked(4, '#FFFF00')];
  const roll = async sorted => {
    posts.length = 0;
    bot.options = { colors: true, sorted, order: 'ascending', rules };
    await say('50#d4');
    for(let turn = 0; turn < 10; turn += 1) await nextTurn();
    const embeds = posts.flatMap(post => post.embeds);
    const rolls = embeds.flatMap(({ description, color }) => {
      return [...description.matchAll(/\*\*(\d)\*\*/g)].map(([, result]) => ({ result, color }));
    });
    assert.strictEqual(rolls.length, 50);
    for(const { result, color } of rolls) assert.strictEqual(color, COLORS[result]);
    for(const post of posts) assert.ok(post.embeds.length <= 10);
    assert.match(posts[0].content, /^-# ↪ /);
    assert.ok(posts.slice(1).every(({ content }) => content === undefined));
    return embeds.length;
  };
  assert.strictEqual(await roll(true), 3);
  assert.ok(await roll(false) > 10);
  assert.ok(posts.length > 1);
});

test('a rule with a user looks at who sent the message', async () => {
  const { bot, posts, say } = await start();
  const commands = [{ type: 'hide' }];
  const rules = [{ prefix: '', user: '@Maga', trigger: { which: 'always' }, commands }];
  bot.options = { colors: true, rules };
  const hidden = /^-# ↪ <@2>: \[2d6\]\(<[^|]+>\)\n\|\|\[\d\+\d\] = \*\*\d+\*\*\|\|$/;
  assert.match((await say('2d6', { member: { nick: 'Maga' } }))[0], hidden);
  commands.push({ type: 'mark', color: '#FFFF00' });
  assert.match((await say('2d6', { member: { nick: 'Maga' } }))[0], /: \[2d6\]\(<[^|]+>\)$/);
  assert.match(posts.at(-1).embeds[0].description, /^\|\|[^|]+\|\|$/);
  assert.doesNotMatch((await say('2d6', { member: { nick: null } }))[0], /\|\|/);
  assert.doesNotMatch((await say('2d6'))[0], /\|\|/);
});

test('a hidden roll covers the dice, the result with its text and what is said, not the message', async () => {
  const { bot, say } = await start();
  const commands = [{ type: 'hide' }, { type: 'say', text: 'CRITICAL' }];
  const rules = [{ prefix: '', trigger: { which: 'always' }, commands }];
  bot.options = { colors: true, notes: true, rules };
  const [answer] = await say('2d6 of fire');
  const [quote, ...others] = answer.split('\n');
  assert.match(quote, /: \[2d6 of fire\]\(<[^|]+>\)$/);
  assert.match(others.join('\n'), /^\|\|\[\d\+\d\] = \*\*\d+\*\* of fire\nCRITICAL\|\|$/);
});

test('quotes the message in one line, with no formatting', async () => {
  const { say } = await start({ ...SETTINGS, command: '!r' });
  const quoted = {
    '!r 2d6*2*3': '!r 2d6\\*2\\*3',
    '!r  2d6\n+ 1': '!r 2d6 + 1',
    '!r [x](y) <@3>': '!r x(y) \\<@3>',
  };
  for(const [content, shown] of Object.entries(quoted)) {
    const [answer] = await say(content);
    const [quote, next] = answer.split('\n');
    assert.ok(quote.includes(`: [${shown}](<https:`), quote);
    assert.match(next, /^(```|Não deu para rolar)/);
  }
});

test('an empty command stays quiet on normal chat', async () => {
  const { say } = await start();
  const chat = ['hello', 'good roll!', '2024', '10-5', '', 'i got 2d6', '2d7', '👍'];
  for(const content of chat) {
    const answers = await say(content);
    assert.strictEqual(answers.length, 0, content);
  }
});

test('stays quiet on its own messages and in other channels', async () => {
  const { say } = await start();
  const own = await say('2d6', { webhook: '77' });
  const elsewhere = await say('2d6', { channel: '11' });
  const otherWebhook = await say('2d6', { webhook: '78' });
  assert.strictEqual(own.length, 0);
  assert.strictEqual(elsewhere.length, 0);
  assert.strictEqual(otherWebhook.length, 1);
});

test('a text command answers only the messages that start with it', async () => {
  const { say } = await start({ ...SETTINGS, command: '!r' });
  assert.match((await say('!r 2d6'))[0], /\n```= \*\*\d+\*\*$/);
  assert.match((await say('!R 2d6'))[0], /\n```= \*\*\d+\*\*$/);
  assert.match((await say('!r 2d7'))[0], /\nNão deu para rolar: /);
  assert.strictEqual((await say('2d6')).length, 0);
  assert.strictEqual((await say('!remind me')).length, 0);
});

test('waits and tries again when Discord says it is too fast', async () => {
  const tooFast = Response.json({ retry_after: 0.3 }, { status: 429 });
  const { posts, waits, say } = await start(SETTINGS, [tooFast]);
  await say('2d6');
  assert.strictEqual(posts.length, 2);
  assert.strictEqual(posts[0].content, posts[1].content);
  assert.ok(waits.includes(300));
});

test('shows on the page when it could not answer', async () => {
  const gone = new Response('{}', { status: 404 });
  const { states, say } = await start(SETTINGS, [gone]);
  await say('2d6');
  assert.match(String(states.at(-1).message), /não consegui responder.*404/);
});

test('wrong settings are refused with a reason', async () => {
  const reasons = [
    [{ ...SETTINGS, token: '' }, /Falta o token/],
    [{ ...SETTINGS, webhook: 'https://discord.com/channels/7/10' }, /link de um webhook/],
    [{ ...SETTINGS, webhook: 'https://example.com/api/webhooks/1/a' }, /link de um webhook/],
    [{ ...SETTINGS, command: '/roll' }, /não pode começar com \//],
  ];
  for(const [settings, reason] of reasons) {
    const { states, sockets } = await start(settings);
    assert.strictEqual(states.at(-1).status, 'error');
    assert.match(String(states.at(-1).message), reason);
    assert.strictEqual(sockets.length, 0);
  }
});
