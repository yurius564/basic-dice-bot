/** The answers to the formulas. */
import assert from 'node:assert';
import test from 'node:test';
import { loadScripts } from './load.js';

const run = loadScripts();
const rollFormula = run('rollFormula');
const translateError = run('translateError');

/** A random source that gives these die faces in order. */
function faces(sides, values) {
  let index = 0;
  return () => {
    const value = values[index];
    index += 1;
    return (value - 0.5) / sides;
  };
}

test('a plain formula shows the values and the total', () => {
  const message = rollFormula('2d6 + 3', faces(6, [4, 5]));
  assert.strictEqual(message.text, '[4+5] + 3 = **12**');
  assert.strictEqual(message.isRoll, true);
});

test('a single die does not repeat its value', () => {
  const message = rollFormula('d20', faces(20, [17]));
  assert.strictEqual(message.text, '**17**');
});

test('only the dice that count are shown', () => {
  const kept = rollFormula('4d6kh3', faces(6, [5, 1, 4, 6]));
  assert.strictEqual(kept.text, '[5+4+6] = **15**');
  const rerolled = rollFormula('2d6r1', faces(6, [1, 5, 3]));
  assert.strictEqual(rerolled.text, '[5+3] = **8**');
  const exploded = rollFormula('d6!', faces(6, [6, 6, 2]));
  assert.strictEqual(exploded.text, '[6+6+2] = **14**');
});

test('a mistake is explained', () => {
  for(const formula of ['2d7', '(1d6', 'hello', '1/0', '   ']) {
    const message = rollFormula(formula);
    assert.strictEqual(message.isRoll, false, formula);
    assert.match(message.text, /^Não deu para rolar: /);
  }
});

test('every mistake is explained in Portuguese', () => {
  const mistakes = {
    '  '    : 'a fórmula está vazia',
    '1d6+'  : 'falta um pedaço no fim da fórmula',
    '(1d6'  : 'falta fechar um parêntese',
    '1d6)'  : 'tem um parêntese fechado a mais',
    '1/0'   : 'não dá para dividir por zero',
    '2#6'   : 'não entendi "#" na posição 2',
    '*2'    : 'não entendi "*" na posição 1',
    '2(3)'  : 'não entendi "("',
    '2d7'   : 'o D7 não é um dos dados disponíveis',
    '1d500' : 'D500: só existem dados de D4 a D100',
    '0d6'   : '0d6: role pelo menos um dado',
    '1001d6': '1001d6: role no máximo 1000 dados',
    '3d6kh4': '3d6kh4: dá para manter de 1 a 3',
    '3d6dl3': '3d6dl3: dá para descartar de 0 a 2',
    '2d6r6' : '2d6r6: o valor para rolar de novo tem que ser menor que 6',
  };
  for(const [formula, text] of Object.entries(mistakes)) {
    const message = rollFormula(formula);
    assert.strictEqual(message.text, `Não deu para rolar: ${text}`);
  }
  assert.strictEqual(translateError('something new'), 'something new');
});

test('a very long calculation shows only the total', () => {
  const group = '1000d100!+';
  const formula = group.repeat(19) + '1000d4!';
  const message = rollFormula(formula);
  assert.match(message.text, /^\*\*\d+\*\*$/);
});

