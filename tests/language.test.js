/** Both languages have every text, and what is on the screen follows the change of language. */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { flat, loadScripts } from './load.js';

const run = loadScripts();
const Language = run('Language');
const Phrase = run('Phrase');
const Command = run('Command');
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('starts in Portuguese and goes around the options', () => {
  assert.strictEqual(Language.current.label, 'PT-BR');
  Language.next();
  assert.strictEqual(Language.current.label, 'EN');
  Language.next();
  assert.strictEqual(Language.current.label, 'PT-BR');
  Language.choose('xx');
  assert.strictEqual(Language.current.label, 'PT-BR');
});

test('both languages have the same texts, with the same values', () => {
  const valuesOf = text => (text.match(/\{\w+\}/g) ?? []).sort().join();
  const portuguese = Language.TEXTS['pt-BR'];
  const english = Language.TEXTS.en;
  assert.strictEqual(Object.keys(english).join('\n'), Object.keys(portuguese).join('\n'));
  for(const key of Object.keys(portuguese)) {
    assert.strictEqual(valuesOf(english[key]), valuesOf(portuguese[key]), key);
  }
});

test('every text of the page and of the scripts exists', () => {
  const inPage = [...page.matchAll(/data-(?:text|alt)="(.+?)"/g)].map(match => match[1]);
  const files = ['page', 'rules-editor', 'bot', 'gateway', 'webhook', 'command', 'dice', 'preview'];
  const code = files.map(file => readFileSync(new URL(`../src/${file}.js`, import.meta.url), 'utf8'));
  const groups = /'((?:page|field|option|rules?|group|removal|test|status|lost|refused|error|roll)\.[\w.]+)'/g;
  const inCode = [...code.join('\n').matchAll(groups)].map(match => match[1]);
  assert.ok(inPage.length > 30);
  assert.ok(inCode.length > 20);
  for(const key of [...inPage, ...inCode]) {
    assert.ok(Language.TEXTS.en[key], key);
  }
});

test('a phrase and the answers follow the change of language', () => {
  const reason = new Phrase('lost.closed', { code: 1006 });
  const phrase = new Phrase('status.retry', { reason, seconds: 5 });
  const command = new Command('!r');
  assert.match(String(phrase), /^Sem conexão \(conexão fechada, código 1006\)/);
  assert.match(flat(command.answer('!r 2d7')).text, /^Não deu para rolar: o D7 não é/);
  Language.choose('en');
  assert.match(String(phrase), /^No connection \(connection closed, code 1006\)/);
  assert.strictEqual(flat(command.answer('!r 2d7')).text, 'Could not roll: D7 is not in the dice set');
  Language.choose('pt-BR');
});
