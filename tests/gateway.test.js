/** The connection, against a fake socket and a fake clock. */
import assert from 'node:assert';
import test from 'node:test';
import { loadScripts } from './load.js';

const HELLO = { op: 10, d: { heartbeat_interval: 1000 } };
const READY = { op: 0, t: 'READY', s: 1, d: { user: { username: 'dice' } } };
let sockets = [];

class FakeSocket {
  sent = [];
  closed = false;

  constructor() {
    sockets.push(this);
  }

  send(text) {
    this.sent.push(JSON.parse(text));
  }

  close() {
    this.closed = true;
  }

  say(message) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }
}

const run = loadScripts({ WebSocket: FakeSocket });
const Gateway = run('Gateway');

/** A gateway that already opened its first socket, with timers the test moves. */
function start(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  sockets = [];
  const clock = {
    after: (wait, callback) => setTimeout(callback, wait),
    cancel: id => clearTimeout(id),
  };
  const gateway = new Gateway('secret', clock);
  gateway.connect();
  return gateway;
}

test('logs in after hello and passes events on', t => {
  const gateway = start(t);
  const seen = [];
  gateway.onReady = data => seen.push(data.user.username);
  gateway.onMessage = data => seen.push(data.content);
  sockets[0].say(HELLO);
  assert.strictEqual(sockets[0].sent[0].op, 2);
  assert.strictEqual(sockets[0].sent[0].d.token, 'secret');
  assert.strictEqual(sockets[0].sent[0].d.intents, 33280);
  sockets[0].say(READY);
  sockets[0].say({ op: 0, t: 'MESSAGE_CREATE', s: 2, d: { content: '2d6' } });
  assert.deepStrictEqual(seen, ['dice', '2d6']);
});

test('keeps beating while Discord acknowledges', t => {
  start(t);
  sockets[0].say(HELLO);
  sockets[0].say(READY);
  for(let i = 0; i < 5; i++) {
    t.mock.timers.tick(1000);
    sockets[0].say({ op: 11 });
  }
  const beats = sockets[0].sent.filter(message => message.op === 1);
  assert.ok(beats.length >= 5);
  assert.strictEqual(beats.at(-1).d, 1);
  assert.strictEqual(sockets.length, 1);
});

test('reconnects when the beats go unanswered', t => {
  start(t);
  sockets[0].say(HELLO);
  t.mock.timers.tick(1000);
  t.mock.timers.tick(1000);
  assert.strictEqual(sockets[0].closed, true);
  t.mock.timers.tick(Gateway.MIN_RETRY);
  assert.strictEqual(sockets.length, 2);
  sockets[1].say(HELLO);
  assert.strictEqual(sockets[1].sent[0].op, 2);
});

test('waits longer after each failure, up to the limit', t => {
  start(t);
  const waits = [5000, 10000, 20000, 40000, 60000, 60000];
  for(const wait of waits) {
    const before = sockets.length;
    sockets.at(-1).onerror();
    t.mock.timers.tick(wait - 1);
    assert.strictEqual(sockets.length, before);
    t.mock.timers.tick(1);
    assert.strictEqual(sockets.length, before + 1);
  }
});

test('stays closed when it is closed while waiting to reconnect', t => {
  const gateway = start(t);
  const reasons = [];
  gateway.onOffline = reason => reasons.push(reason);
  sockets[0].onerror();
  gateway.close();
  t.mock.timers.tick(Gateway.MAX_RETRY);
  assert.strictEqual(reasons.length, 1);
  assert.strictEqual(sockets.length, 1);
});

test('gives up on a silent connection', t => {
  start(t);
  t.mock.timers.tick(Gateway.HELLO_TIMEOUT);
  assert.strictEqual(sockets[0].closed, true);
});

test('stops on a refused token', t => {
  const gateway = start(t);
  let reason = '';
  gateway.onFatal = text => { reason = text; };
  sockets[0].onclose({ code: 4004 });
  t.mock.timers.tick(Gateway.MAX_RETRY);
  assert.match(String(reason), /token/);
  assert.strictEqual(sockets.length, 1);
});

test('a late first beat still leaves a whole interval for the answer', t => {
  t.mock.method(run('Math'), 'random', () => 0.99);
  start(t);
  sockets[0].say(HELLO);
  t.mock.timers.tick(1000);
  const beats = sockets[0].sent.filter(message => message.op === 1);
  assert.strictEqual(beats.length, 1);
  assert.strictEqual(sockets[0].closed, false);
});
