/** The answers to the formulas. */
import assert from 'node:assert';
import test from 'node:test';
import { flat, loadScripts } from './load.js';

const run = loadScripts();
const rollFormula = (formula, rnd, colors) => flat(run('rollFormula')(formula, { rnd, colors }));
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

/** A random source that gives these numbers in order. */
function replay(values) {
  let index = 0;
  return () => {
    const value = values[index];
    index += 1;
    return value;
  };
}

const green = value => `\u001b[1;32m${value}\u001b[0m`;
const red = value => `\u001b[1;31m${value}\u001b[0m`;
const answer = (values, total) => {
  const language = values.includes('\u001b') ? 'ansi' : '';
  return `\`\`\`${language}\n${values}\n\`\`\`= **${total}**`;
};
const withoutColors = text => text.replace(/\u001b\[[\d;]*m/g, '');

test('a plain formula shows the values in a block and the total in bold below', () => {
  const message = rollFormula('2d6 + 3', faces(6, [4, 5]));
  assert.strictEqual(message.text, answer('[4+5] + 3', 12));
  assert.strictEqual(message.isRoll, true);
});

test('the highest face is green and a 1 is red, but not the other numbers', () => {
  const mixed = rollFormula('3d6 + 1', faces(6, [6, 1, 4]));
  assert.strictEqual(mixed.text, answer(`[${green(6)}+${red(1)}+4] + 1`, 12));
  assert.strictEqual(rollFormula('d20', faces(20, [20])).text, answer(green(20), 20));
  assert.strictEqual(rollFormula('d20', faces(20, [1])).text, answer(red(1), 1));
  assert.strictEqual(rollFormula('d20', faces(20, [6])).text, answer('6', 6));
});

test('without colors the block is plain', () => {
  const message = rollFormula('3d6 + 1', faces(6, [6, 1, 4]), false);
  assert.strictEqual(message.text, '```\n[6+1+4] + 1\n```= **12**');
});

test('only the dice that count are shown', () => {
  const kept = rollFormula('4d6kh3', faces(6, [5, 1, 4, 6]));
  assert.strictEqual(kept.text, answer(`[5+4+${green(6)}]`, 15));
  const rerolled = rollFormula('2d6r1', faces(6, [1, 5, 3]));
  assert.strictEqual(rerolled.text, answer('[5+3]', 8));
  const exploded = rollFormula('d6!', faces(6, [6, 6, 2]));
  assert.strictEqual(exploded.text, answer(`[${green(6)}+${green(6)}+2]`, 14));
});

test('the calculation is the one of Ikaros, with colors', () => {
  const formulas = [
    '(3d6+1d12)*2+1d100', '-d20+5', 'adv+4', 'dis', '4d6kh3-1d4', '6d6!',
    '4d6r1/2', '4d6dl2dh2+1', '2d20x3', '10d10-(2d4*2)', 'd%',
  ];
  const Dice = run('DAE.Dice');
  for(const formula of formulas) {
    const values = Array.from({ length: 700 }, () => Math.random());
    const expected = Dice.roll(formula, { rnd: replay(values) });
    const [calculation] = expected.shown.split(' = ');
    const message = rollFormula(formula, replay(values));
    const plain = withoutColors(message.text).replace('```ansi', '```');
    assert.strictEqual(plain, answer(calculation, expected.total), formula);
  }
});

test('math without dice shows only the total', () => {
  const message = rollFormula('2 + 3');
  assert.strictEqual(message.text, '= **5**');
  assert.strictEqual(message.isRoll, false);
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
    '2$6'   : 'não entendi "$" na posição 2',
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

test('too many colored dice go without colors, to fit in a message', () => {
  const message = rollFormula('149d4', () => 0);
  assert.strictEqual(message.text, `\`\`\`\n[${'1+'.repeat(148)}1]\n\`\`\`= **149**`);
  const longestQuote = 560;
  assert.ok(message.text.length + longestQuote < 2000);
});

test('a very long calculation shows only the total', () => {
  const group = '1000d100!+';
  const formula = group.repeat(19) + '1000d4!';
  const message = rollFormula(formula);
  assert.match(message.text, /^= \*\*\d+\*\*$/);
});

