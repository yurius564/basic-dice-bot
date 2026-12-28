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
  const say = async (content, { channel = '10', webhook } = {}) => {
    const before = posts.length;
    const message = {
      id: '55',
      guild_id: '7',
      channel_id: channel,
      webhook_id: webhook,
      author: { id: '2' },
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
  const [quote, result] = answer.split('\n');
  assert.strictEqual(quote, '-# ↪ <@2>: [2d6 + 3](<https://discord.com/channels/7/10/55>)');
  assert.match(result, /^`\d+` = \[\d\+\d\] \+ 3$/);
  assert.strictEqual(posts[0].url, 'https://discord.com/api/v10/webhooks/77/secret-link');
  assert.strictEqual(posts[0].username, 'Dados');
  assert.strictEqual(posts[0].allowed_mentions.parse.length, 0);
  assert.strictEqual(states.at(-1).status, 'online');
  assert.match(states.at(-1).invite, /client_id=9$/);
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
    const lines = answer.split('\n');
    assert.strictEqual(lines.length, 2, content);
    assert.ok(lines[0].includes(`: [${shown}](<https:`), lines[0]);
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
  assert.match((await say('!r 2d6'))[0], /\n`\d+` = /);
  assert.match((await say('!R 2d6'))[0], /\n`\d+` = /);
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
  assert.match(states.at(-1).message, /não consegui responder.*404/);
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
    assert.match(states.at(-1).message, reason);
    assert.strictEqual(sockets.length, 0);
  }
});
