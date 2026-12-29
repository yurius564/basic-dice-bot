/** The custom rules: tests, commands, and the words before and after the formula. */
import assert from 'node:assert';
import test from 'node:test';
import { flat, loadScripts } from './load.js';

const run = loadScripts();
const rollFormula = (formula, options) => flat(run('rollFormula')(formula, options));
const readMessage = run('readMessage');
const passes = (dice, test, total = 0) => run('passes')({ dice, total }, test);
const PageCommand = run('Command');

class Command {
  #command;

  constructor(prefix) {
    this.#command = new PageCommand(prefix);
  }

  answer(...input) {
    return flat(this.#command.answer(...input));
  }
}

const ALWAYS = { which: 'always', die: '*', op: '==', value: 1 };
const dice = (sides, ...values) => values.map(value => ({ value, sides }));
const rule = (commands, { trigger = ALWAYS, prefix = '' } = {}) => {
  return { prefix, trigger, commands };
};

/** A random source that gives these die faces in order: [value, sides]. */
function faces(...rolls) {
  const left = [...rolls];
  return () => {
    const [value, sides] = left.shift();
    return (value - 0.5) / sides;
  };
}

test('tests look at the chosen dice', () => {
  const rolled = [...dice(6, 4, 6, 4), ...dice(20, 20)];
  const check = (which, die, op, value, of) => passes(rolled, { which, die, op, value, of });
  assert.strictEqual(check('any', 6, '==', 6), true);
  assert.strictEqual(check('all', 6, '==', 4), false);
  assert.strictEqual(check('all', 6, '>=', 4), true);
  assert.strictEqual(check('first', 6, '==', 4), true);
  assert.strictEqual(check('last', 6, '==', 6), false);
  assert.strictEqual(check('last', '*', '==', 'max', 'own'), true);
  assert.strictEqual(check('first', '*', '==', 'max', 'own'), false);
  assert.strictEqual(check('all', '*', '>=', 'value', 'first'), true);
  assert.strictEqual(check('any', '*', '<', 'value', 'first'), false);
  assert.strictEqual(check('all', 20, '==', 'value', 'highest'), true);
  assert.strictEqual(check('any', 6, '==', 'value', 'lowest'), true);
  assert.strictEqual(check('any', 6, '!=', 'value', 'last'), true);
  assert.strictEqual(check('any', 20, 'any', 1), true);
  assert.strictEqual(check('any', 8, 'any', 1), false);
  assert.strictEqual(check('all', 8, '==', 1), false);
  assert.strictEqual(check('always', 8, '==', 1), true);
});

test('a value can be close to another one, by up to a difference', () => {
  const near = (which, by, more) => {
    return { which, die: '*', op: 'close', value: 'value', of: 'last', by, ...more };
  };
  assert.strictEqual(passes(dice(20, 10, 12), near('first', 2)), true);
  assert.strictEqual(passes(dice(20, 12, 10), near('first', 2)), true);
  assert.strictEqual(passes(dice(20, 10, 13), near('first', 2)), false);
  assert.strictEqual(passes(dice(20, 7, 7), near('first', 0)), true);
  assert.strictEqual(passes(dice(20, 7, 8), near('first', 0)), false);
  assert.strictEqual(passes(dice(6, 2, 4, 3), near('all', 2, { of: 'lowest' })), true);
  assert.strictEqual(passes(dice(6, 2, 5, 3), near('all', 2, { of: 'lowest' })), false);
  assert.strictEqual(passes(dice(20, 5, 19), near('any', 1, { value: 'max', of: 'own' })), true);
  assert.strictEqual(passes(dice(20, 5, 18), near('any', 1, { value: 'max', of: 'own' })), false);
  assert.strictEqual(passes([], near('any', 5)), false);
  const byNumber = { value: 20, of: undefined };
  assert.strictEqual(passes(dice(20, 3), near('result', 2, byNumber), 18), true);
  assert.strictEqual(passes(dice(20, 3), near('result', 2, byNumber), 23), false);
  assert.strictEqual(passes(dice(20, 3, 4), near('count', 1, { ...byNumber, value: 3 })), true);
});

test('far is the opposite of close, with the same difference', () => {
  const check = (op, by) => ({ which: 'first', die: '*', op, value: 'value', of: 'last', by });
  assert.strictEqual(passes(dice(20, 10, 13), check('far', 2)), true);
  assert.strictEqual(passes(dice(20, 13, 10), check('far', 2)), true);
  assert.strictEqual(passes(dice(20, 10, 12), check('far', 2)), false);
  assert.strictEqual(passes(dice(20, 7), check('far', 0)), false);
  for(let value = 1; value <= 20; value += 1) {
    for(const by of [0, 1, 5]) {
      const rolled = dice(20, value, 10);
      const isClose = passes(rolled, check('close', by));
      assert.strictEqual(passes(rolled, check('far', by)), !isClose, `${value} by ${by}`);
    }
  }
});

test('color takes the dice that are close', () => {
  const test = { which: 'all', die: '*', op: 'close', value: 5, by: 1 };
  const rules = [rule([{ type: 'color', color: '#0000FF', test }])];
  const rnd = faces([3, 8], [4, 8], [6, 8], [7, 8]);
  const { text } = rollFormula('4d8', { colors: false, rules, rnd });
  const blue = value => `\u001b[1;38;2;0;0;255m${value}\u001b[0m`;
  assert.strictEqual(text, `\`\`\`ansi\n[3+${blue(4)}+${blue(6)}+7]\n\`\`\`= **20**`);
});

test('all the dice can have the same value', () => {
  const same = (rolled, die = '*') => passes(rolled, { which: 'all', die, op: 'same', value: 1 });
  assert.strictEqual(same(dice(6, 4, 4, 4)), true);
  assert.strictEqual(same(dice(6, 4, 4, 3)), false);
  assert.strictEqual(same([...dice(6, 4), ...dice(20, 4)]), true);
  assert.strictEqual(same([...dice(6, 4, 4), ...dice(20, 15)]), false);
  assert.strictEqual(same([...dice(6, 4, 4), ...dice(20, 15)], 6), true);
  assert.strictEqual(same([...dice(6, 4, 4), ...dice(20, 15)], 20), false);
  assert.strictEqual(same(dice(20, 7)), false);
  assert.strictEqual(same([]), false);
});

test('the same value is looked for in each roll on its own, and joins with other checks', () => {
  const same = { which: 'all', die: '*', op: 'same', value: 1 };
  const six = { which: 'any', die: '*', op: '==', value: 6, join: 'and' };
  const marks = trigger => {
    const rules = [rule([{ type: 'mark', color: '#FFFF00' }], { trigger })];
    const rnd = faces([2, 6], [2, 6], [2, 6], [5, 6], [6, 6], [6, 6]);
    const { blocks } = rollFormula('3#2d6', { rules, rnd });
    return blocks.map(block => block.mark).join();
  };
  assert.strictEqual(marks(same), '#FFFF00,,#FFFF00');
  assert.strictEqual(marks({ ...same, more: [six] }), ',#FFFF00');
});

test('tests can look at the type of the dice', () => {
  const rolled = [...dice(6, 4), ...dice(20, 6)];
  const check = (which, op, of) => passes(rolled, { which, die: '*', op, value: 'type', of });
  assert.strictEqual(check('first', '==', 6), true);
  assert.strictEqual(check('last', '==', 6), false);
  assert.strictEqual(check('last', '==', 20), true);
  assert.strictEqual(check('all', '==', 6), false);
  assert.strictEqual(check('all', '!=', 8), true);
  assert.strictEqual(check('any', '>', 12), true);
  assert.strictEqual(check('all', '==', 'first'), false);
  assert.strictEqual(check('last', '==', 'largest'), true);
});

test('the value, the highest face and the type can come from any die', () => {
  const rolled = [...dice(8, 5), ...dice(4, 4), ...dice(20, 1)];
  const last = (value, of, target) => {
    const probe = [...rolled, { value: target, sides: 100 }];
    return passes(probe, { which: 'last', die: '*', op: '==', value, of });
  };
  assert.strictEqual(last('value', 'smallest', 4), true);
  assert.strictEqual(last('value', 'first', 5), true);
  assert.strictEqual(last('max', 'first', 8), true);
  assert.strictEqual(last('max', 'smallest', 4), true);
  assert.strictEqual(last('max', 'lowest', 20), true);
  assert.strictEqual(last('max', 'lowest', 19), false);
});

test('checks join with "and" and "or", and the "and" comes first', () => {
  const rolled = [...dice(6, 4), ...dice(20, 15)];
  const is = (die, value, join) => ({ which: 'any', die, op: '==', value, join });
  const check = (first, ...more) => passes(rolled, { ...first, more });
  assert.strictEqual(check(is(6, 4), is(20, 15, 'and')), true);
  assert.strictEqual(check(is(6, 4), is(20, 1, 'and')), false);
  assert.strictEqual(check(is(6, 1), is(20, 15, 'or')), true);
  assert.strictEqual(check(is(6, 1), is(20, 1, 'or')), false);
  assert.strictEqual(check(is(6, 4), is(20, 1, 'or'), is(20, 2, 'and')), true);
  assert.strictEqual(check(is(6, 1), is(20, 15, 'or'), is(20, 2, 'and')), false);
  assert.strictEqual(check({ which: 'always' }, is(20, 1, 'and')), true);
});

test('exactly two dice, both with the highest face of the smaller one', () => {
  const trigger = {
    which: 'all', die: '*', op: '==', value: 'max', of: 'smallest',
    more: [{ which: 'count', die: '*', op: '==', value: 2, join: 'and' }],
  };
  const check = (...rolled) => passes(rolled.flat(), trigger);
  assert.strictEqual(check(dice(6, 6), dice(20, 6)), true);
  assert.strictEqual(check(dice(20, 6), dice(6, 6)), true);
  assert.strictEqual(check(dice(4, 4, 4)), true);
  assert.strictEqual(check(dice(6, 6), dice(20, 20)), false);
  assert.strictEqual(check(dice(6, 5), dice(20, 6)), false);
  assert.strictEqual(check(dice(6, 6)), false);
  assert.strictEqual(check(dice(6, 6, 6, 6)), false);
});

test('counts the dice of a type, also when there are none', () => {
  const rolled = [...dice(6, 1, 2, 3), ...dice(20, 9)];
  const count = (die, op, value) => passes(rolled, { which: 'count', die, op, value });
  assert.strictEqual(count('*', '==', 4), true);
  assert.strictEqual(count(6, '>=', 3), true);
  assert.strictEqual(count(20, '>', 1), false);
  assert.strictEqual(count(8, '==', 0), true);
});

test('the result can be compared, and the dice can be compared with it', () => {
  const rolled = [...dice(6, 6, 2), ...dice(20, 9)];
  const check = (which, op, value, of) => passes(rolled, { which, die: '*', op, value, of }, 9);
  assert.strictEqual(check('result', '==', 9), true);
  assert.strictEqual(check('result', '>=', 10), false);
  assert.strictEqual(check('result', '==', 'value', 'highest'), true);
  assert.strictEqual(check('result', '>', 'max', 'smallest'), true);
  assert.strictEqual(check('result', '>', 'max', 'largest'), false);
  assert.strictEqual(check('last', '==', 'result'), true);
  assert.strictEqual(check('any', '>', 'result'), false);
  assert.strictEqual(check('all', '<=', 'result'), true);
  const noDice = (value, of) => passes([], { which: 'result', die: '*', op: '==', value, of }, 0);
  assert.strictEqual(noDice(0), true);
  assert.strictEqual(noDice('value', 'first'), false);
});

test('the result has the math of the formula, and only the dice that count', () => {
  const says = (formula, value, ...rolls) => {
    const trigger = { which: 'result', die: '*', op: '==', value };
    const rules = [rule([{ type: 'say', text: 'hit' }], { trigger })];
    return rollFormula(formula, { rules, rnd: faces(...rolls) }).text.endsWith('\nhit');
  };
  assert.strictEqual(says('2d6+3', 12, [4, 6], [5, 6]), true);
  assert.strictEqual(says('2d6+3', 9, [4, 6], [5, 6]), false);
  assert.strictEqual(says('2d6kh1-10', -5, [4, 6], [5, 6]), true);
});

test('a rule with a user runs only for that person, by any of the names', () => {
  const names = run('namesOf')({
    author: { id: '123456', username: 'ana.silva', global_name: 'Ana Silva' },
    member: { nick: 'Maga' },
  });
  const command = new Command('!r');
  const runs = (user, who = names) => {
    const rules = [{ ...rule([{ type: 'say', text: 'hit' }], { prefix: 'atk' }), user }];
    return command.answer('!r atk 3d6', { rules }, who).text.endsWith('\nhit');
  };
  for(const user of ['@ana.silva', 'Ana Silva', ' @ana silva ', '@MAGA', '123456', '<@123456>']) {
    assert.strictEqual(runs(user), true, user);
  }
  for(const user of ['@ana', '@Bia', '<@1234>']) assert.strictEqual(runs(user), false, user);
  assert.strictEqual(runs('@Maga', ['9', 'bia']), false);
  assert.strictEqual(runs(''), true);
  assert.strictEqual(runs(undefined), true);
});

test('a disabled rule does not run, and its prefix is still no mistake', () => {
  const command = new Command('!r');
  const answer = enabled => {
    const rules = [{ ...rule([{ type: 'say', text: 'hit' }], { prefix: 'atk' }), enabled }];
    return command.answer('!r atk 3d6', { rules }).text;
  };
  assert.match(answer(true), /= \*\*\d+\*\*\nhit$/);
  assert.match(answer(undefined), /= \*\*\d+\*\*\nhit$/);
  assert.match(answer(false), /= \*\*\d+\*\*$/);
});

test('the prefix of a rule for someone else is no mistake in the formula', () => {
  const command = new Command('!r');
  const rules = [{ ...rule([{ type: 'say', text: 'hit' }], { prefix: 'atk' }), user: 'Bia' }];
  const { text } = command.answer('!r atk 3d6', { rules }, ['ana']);
  assert.match(text, /= \*\*\d+\*\*$/);
});

test('hide covers the rolls, the note and the texts with one spoiler', () => {
  const hide = { type: 'hide' };
  const color = { type: 'color', color: '#FF0000', test: { ...ALWAYS, which: 'all', op: 'any' } };
  const commands = [color, hide, { type: 'roll', formula: '2d4' }, { type: 'say', text: 'hit' }];
  const rnd = () => faces([6, 6], [1, 6], [2, 4], [3, 4]);
  const { text } = rollFormula('2d6*2', { note: 'of fire', rules: [rule(commands)], rnd: rnd() });
  assert.strictEqual(text, '||[6+1] × 2 = **14** of fire\n[2+3] = **5**\nhit||');
});

const FIVE = [[4, 6], [5, 6], [2, 6], [2, 6], [6, 6], [6, 6]];

test('"3#2d6" is three rolls, each with its own result, note and rules', () => {
  const trigger = { which: 'result', die: '*', op: '==', value: 12 };
  const rules = [rule([{ type: 'say', text: 'hit' }, { type: 'mark', color: '#FFFF00' }], { trigger })];
  const options = { colors: false, note: 'of fire', rules, rnd: faces(...FIVE) };
  const { text, mark } = rollFormula('3#2d6', options);
  assert.strictEqual(text, [
    '```\n[4+5]\n```= **9** of fire',
    '```\n[2+2]\n```= **4** of fire',
    '```\n[6+6]\n```= **12** of fire',
    'hit',
  ].join('\n'));
  assert.strictEqual(mark, '#FFFF00');
});

test('a mark is only for its roll, and the ones side by side with the same mark go together', () => {
  const marked = (value, color) => {
    const trigger = { which: 'result', die: '*', op: '==', value };
    return rule([{ type: 'mark', color }, { type: 'say', text: `is ${value}` }], { trigger });
  };
  const rules = [marked(4, '#FFFF00'), marked(1, '#FF0000')];
  const roll = (order, extraRules = []) => {
    const rnd = faces([4, 4], [2, 4], [1, 4], [4, 4], [4, 4], [3, 4]);
    const { blocks } = rollFormula('6#d4', { colors: false, order, rules: [...rules, ...extraRules], rnd });
    return [...blocks].map(({ text, mark }) => {
      const results = [...text.matchAll(/\*\*(\d)\*\*/g)].map(match => match[1]);
      return `${results.join('')} ${mark} ${text.split('is ').length - 1}`;
    });
  };
  assert.deepStrictEqual(roll(null), [
    '4 #FFFF00 1', '2 null 0', '1 #FF0000 1', '44 #FFFF00 2', '3 null 0',
  ]);
  assert.deepStrictEqual(roll('ascending'), ['1 #FF0000 1', '23 null 0', '444 #FFFF00 3']);
  const hidden = roll('ascending', [rule([{ type: 'hide' }])]);
  assert.deepStrictEqual(hidden, ['1 #FF0000 1', '23 null 0', '444 #FFFF00 3']);
});

test('several rolls can be sorted by result, and what a rule says stays below its roll', () => {
  const trigger = { which: 'result', die: '*', op: '==', value: 4 };
  const rules = [rule([{ type: 'say', text: 'low' }], { trigger })];
  const results = order => {
    const { text } = rollFormula('3#2d6', { order, rules, rnd: faces(...FIVE) });
    return [...text.matchAll(/\*\*(\d+)\*\*|low/g)].map(match => match[1] ?? match[0]).join(' ');
  };
  assert.strictEqual(results(null), '9 4 low 12');
  assert.strictEqual(results('ascending'), '4 low 9 12');
  assert.strictEqual(results('descending'), '12 9 4 low');
  const command = new Command('!r');
  const totals = sorted => {
    const { text } = command.answer('!r 40#d100', { sorted, order: 'descending' });
    return [...text.matchAll(/\*\*(\d+)\*\*/g)].map(match => Number(match[1]));
  };
  const sorted = totals(true);
  assert.deepStrictEqual(sorted, [...sorted].sort((a, b) => b - a));
  const asRolled = totals(false);
  assert.notDeepStrictEqual(asRolled, [...asRolled].sort((a, b) => b - a));
});

test('every result of many rolls is in the answer, however long', () => {
  const say = rule([{ type: 'say', text: 'x'.repeat(200) }]);
  const cases = [
    ['50#d20', { note: '' }],
    ['50#20d100', { note: 'of fire' }],
    ['50#99d100', { note: 'y'.repeat(180), rules: [say] }],
    ['50#99d100', { note: '', rules: [say, rule([{ type: 'mark', color: '#FFFF00' }])] }],
    ['50#99d100', { note: 'y'.repeat(180), rules: [say, rule([{ type: 'hide' }])] }],
  ];
  for(const [formula, options] of cases) {
    const { text } = rollFormula(formula, options);
    assert.strictEqual(text.match(/\*\*\d+\*\*/g).length, 50, formula);
    assert.ok(text.length <= 1404, formula);
    assert.strictEqual(text.startsWith('||'), text.endsWith('||'), formula);
  }
});

test('one hidden roll hides the whole answer', () => {
  const trigger = { which: 'result', die: '*', op: '==', value: 4 };
  const rules = [rule([{ type: 'hide' }], { trigger })];
  const { text } = rollFormula('3#2d6', { rules, rnd: faces(...FIVE) });
  assert.strictEqual(text, '||[4+5] = **9**\n[2+2] = **4**\n[6+6] = **12**||');
});

test('the number of rolls works with a prefix, a note and the roll of a rule', () => {
  const read = text => {
    const { formula, note } = readMessage(text, [rule([], { prefix: 'atk' })], true);
    return `${formula} | ${note}`;
  };
  assert.strictEqual(read('atk 5#3d6 + 1 of fire'), '5#3d6 + 1 | of fire');
  assert.strictEqual(read('5 # 3d6 of fire'), '5 # 3d6 | of fire');
  assert.strictEqual(read('3d6 #fire'), '3d6 | #fire');
  const twice = rule([{ type: 'roll', formula: '2#d4' }]);
  const { text } = rollFormula('d6', { colors: false, rules: [twice], rnd: faces([3, 6], [2, 4], [1, 4]) });
  assert.strictEqual(text, '```\n3\n```= **3**\n```\n2\n```= **2**\n```\n1\n```= **1**');
});

test('a wrong number of rolls is explained', () => {
  for(const formula of ['0#3d6', '51#3d6', '999999999999#d6']) {
    assert.match(rollFormula(formula).text, /: antes do # vai um número de 1 a 50$/);
  }
  assert.match(rollFormula('50#101d6').text, /: as rolagens juntas podem ter até 5000 dados$/);
  assert.match(rollFormula('50#101d6kl1').text, /: as rolagens juntas podem ter até 5000 dados$/);
  assert.match(rollFormula('50#100d6').text, /^= /);
  assert.match(rollFormula('1000d6').text, /^= /);
  assert.match(rollFormula('5#').text, /a fórmula está vazia$/);
  assert.match(rollFormula('5#2#d6').text, /^Não deu para rolar: /);
  assert.match(rollFormula('#3d6').text, /^Não deu para rolar: /);
});

test('no text can end the spoiler early or start a code in it', () => {
  const commands = [{ type: 'hide' }, { type: 'say', text: 'a || b ```c``` |' }];
  const { text } = rollFormula('2d6', { note: '|| x ||| `y`', rules: [rule(commands)] });
  assert.match(text, /^\|\|[^|`]+\|\|$/);
});

test('a hidden answer that is too long never has an open spoiler', () => {
  const say = { type: 'say', text: 'x'.repeat(190) };
  const roll = { type: 'roll', formula: '99d100' };
  for(const count of [1, 3, 30]) {
    const commands = [{ type: 'hide' }, ...Array(count).fill([roll, say]).flat()];
    const { text } = rollFormula('99d100', { rules: [rule(commands)] });
    assert.ok(text.length <= 1404);
    assert.match(text, /^\|\|[^|]+\|\|$/);
  }
});

test('color takes the dice in the range of an "and", and the ones of each side of an "or"', () => {
  const colored = (value, op, join, otherValue, otherOp) => {
    const first = { which: 'all', die: '*', op, value };
    const more = [{ ...first, op: otherOp, value: otherValue, join }];
    const color = { type: 'color', color: '#0000FF', test: { ...first, more } };
    const rnd = faces([1, 6], [3, 6], [4, 6], [6, 6]);
    const { text } = rollFormula('4d6', { rules: [rule([color])], colors: false, rnd });
    return [...text.matchAll(/255m(\d)/g)].map(match => match[1]).join();
  };
  assert.strictEqual(colored(2, '>=', 'and', 4, '<='), '3,4');
  assert.strictEqual(colored(1, '==', 'or', 6, '=='), '1,6');
});

test('color can take everything inside the brackets, and only there', () => {
  const blue = '\u001b[1;38;2;0;0;255m';
  const red = '\u001b[1;38;2;255;0;0m';
  const end = '\u001b[0m';
  const everything = { type: 'color', color: '#0000FF', test: { ...ALWAYS, which: 'everything' } };
  const ones = { type: 'color', color: '#FF0000', test: { ...ALWAYS, which: 'all' } };
  const values = (formula, commands, ...rolls) => {
    const { text } = rollFormula(formula, { rules: [rule(commands)], rnd: faces(...rolls) });
    return text.split('\n').filter(line => !line.startsWith('```')).join(' ');
  };
  const three = [[1, 6], [3, 6], [6, 6]];
  assert.strictEqual(values('3d6 + 2', [everything], ...three), `[${blue}1+3+6${end}] + 2`);
  assert.strictEqual(
    values('2d6 * 2 + d6', [everything], ...three),
    `[${blue}1+3${end}] × 2 + ${blue}6${end}`,
  );
  assert.strictEqual(
    values('3d6', [everything, ones], ...three),
    `[${red}1${end}${blue}+3+6${end}]`,
  );
  assert.strictEqual(values('3d6', [ones, everything], ...three), `[${blue}1+3+6${end}]`);
  const extra = { type: 'roll', formula: '2d6' };
  assert.strictEqual(
    values('d6', [everything, extra], [3, 6], [2, 6], [4, 6]),
    `${blue}3${end} [2+4]`,
  );
  const unused = { ...everything.test, more: [{ ...ones.test, join: 'and' }] };
  const kept = { ...everything, test: unused };
  assert.strictEqual(values('3d6', [kept], ...three), `[${blue}1+3+6${end}]`);
});

test('a long roll keeps its color when everything has the same one', () => {
  const test = { ...ALWAYS, which: 'everything' };
  const rules = [rule([{ type: 'color', color: '#0000FF', test }])];
  const { text } = rollFormula('80d100', { rules });
  assert.match(text, /^```ansi\n\[\u001b\[1;38;2;0;0;255m[\d+]+\u001b\[0m\]\n```/);
});

test('one trigger runs color, mark, roll and say', () => {
  const rules = [rule([
    { type: 'color', color: '#FF0000', test: { which: 'all', die: 6, op: '==', value: 4 } },
    { type: 'mark', color: '#FFFF00' },
    { type: 'roll', formula: '3D6' },
    { type: 'say', text: 'CRITICAL' },
  ])];
  const rnd = faces([4, 6], [5, 6], [4, 6], [2, 6], [3, 6], [5, 6]);
  const answer = rollFormula('3d6+2', { rules, rnd });
  const red = '\u001b[1;38;2;255;0;0m4\u001b[0m';
  assert.strictEqual(answer.mark, '#FFFF00');
  assert.strictEqual(answer.text, [
    '```ansi', `[${red}+5+${red}] + 2`, '```= **15**',
    '```', '[2+3+5]', '```= **10**',
    'CRITICAL',
  ].join('\n'));
});

const typed = (text, more) => ({ which: 'typed', die: '*', op: '==', value: 1, text, more });

test('a rule can wait for a text that is not a roll, and only its commands answer', () => {
  const commands = [{ type: 'roll', formula: '2d6' }, { type: 'say', text: 'BOOM' }];
  const rules = [rule(commands, { trigger: typed('Fire  ball') })];
  const command = new Command('!r');
  const answer = text => command.answer(text, { rules, rnd: faces([3, 6], [4, 6]) }).text;
  const boom = '```\n[3+4]\n```= **7**\nBOOM';
  assert.strictEqual(answer('!r fire ball'), boom);
  assert.strictEqual(answer('!r  FIRE BALL '), boom);
  assert.match(answer('!r fire balls'), /^Não deu para rolar/);
  assert.match(answer('!r fire'), /^Não deu para rolar/);
  assert.doesNotMatch(answer('!r 2d6'), /BOOM/);
  const hide = [rule([{ type: 'hide' }, ...commands], { trigger: typed('fire ball') })];
  const hidden = command.answer('!r fire ball', { rules: hide, rnd: faces([3, 6], [4, 6]) });
  assert.strictEqual(hidden.text, '||[3+4] = **7**\nBOOM||');
});

test('a rule can wait for a roll, for math and for a message of the chat', () => {
  const say = [{ type: 'say', text: 'HIT' }];
  const answer = (prefix, text, trigger) => {
    return new Command(prefix).answer(text, { rules: [rule(say, { trigger })] })?.text ?? null;
  };
  assert.match(answer('!r', '!r 2d6', typed('2D6')), /= \*\*\d+\*\*\nHIT$/);
  assert.doesNotMatch(answer('!r', '!r 2d6+1', typed('2d6')), /HIT/);
  assert.strictEqual(answer('!r', '!r 2+2', typed('2+2')), '= **4**\nHIT');
  assert.strictEqual(answer('', 'good roll', typed('good roll')), 'HIT');
  assert.strictEqual(answer('', '2+2', typed('2+2')), '= **4**\nHIT');
  assert.strictEqual(answer('', 'good rolls', typed('good roll')), null);
  assert.strictEqual(answer('', 'good roll', typed('')), null);
  assert.match(answer('!r', '!r ', typed('')), /^Não deu para rolar/);
});

test('the typed text joins with other checks, and needs no dice only by itself', () => {
  const say = [{ type: 'say', text: 'HIT' }];
  const command = new Command('');
  const says = (text, trigger, ...rolls) => {
    const answer = command.answer(text, { rules: [rule(say, { trigger })], rnd: faces(...rolls) });
    return answer?.text.includes('HIT') ?? null;
  };
  const twenty = join => ({ which: 'any', die: 20, op: '==', value: 20, join });
  assert.strictEqual(says('d20', typed('d20', [twenty('and')]), [20, 20]), true);
  assert.strictEqual(says('d20', typed('d20', [twenty('and')]), [7, 20]), false);
  assert.strictEqual(says('d20+1', typed('d20', [twenty('or')]), [20, 20]), true);
  assert.strictEqual(says('crit', typed('crit', [twenty('or')])), true);
  assert.strictEqual(says('crit', typed('crit', [twenty('and')])), null);
  assert.strictEqual(says('2+2', typed('2+2', [twenty('and')])), null);
  const notFive = { which: 'result', die: '*', op: '!=', value: 5, join: 'and' };
  assert.strictEqual(says('crit', typed('crit', [notFive])), null);
  assert.strictEqual(says('crit', { ...ALWAYS, more: [{ ...typed('crit'), join: 'and' }] }), null);
});

test('the typed text comes after the prefix of its rule', () => {
  const rules = [
    rule([{ type: 'say', text: 'one' }], { prefix: 'atk', trigger: typed('sword') }),
    rule([{ type: 'say', text: 'two' }], { trigger: typed('atk sword') }),
    rule([{ type: 'say', text: 'three' }], { trigger: typed('sword') }),
    rule([{ type: 'mark', color: '#FFFF00' }], { trigger: typed('nothing') }),
  ];
  const command = new Command('!r');
  assert.strictEqual(command.answer('!r atk sword', { rules }).text, 'one\ntwo');
  assert.strictEqual(command.answer('!r sword', { rules }).text, 'three');
  const nothing = command.answer('!r nothing', { rules });
  assert.match(nothing.text, /^Não deu para rolar/);
  assert.strictEqual(nothing.mark, null);
});

test('each die asks for its value with its sides, in the order they are thrown', () => {
  const asked = [];
  const throwing = (...values) => (sides, isFirst) => {
    asked.push(`${isFirst ? '|' : ''}${sides}`);
    return (values.shift() - 0.5) / sides;
  };
  const text = (formula, rnd, rules = []) => {
    return rollFormula(formula, { colors: false, rules, rnd }).text.replaceAll('```', '');
  };
  assert.strictEqual(text('2d6 + (d20 - 2d4) * 2', throwing(6, 1, 15, 4, 3)), '\n[6+1] + (15 - [4+3]) × 2\n= **23**');
  assert.strictEqual(asked.splice(0).join(), '|6,6,|20,|4,4');
  assert.strictEqual(text('2d6! + adv', throwing(6, 5, 2, 8, 19)), '\n[6+5+2] + 19\n= **32**');
  assert.strictEqual(asked.splice(0).join(), '|6,6,6,|20,20');
  assert.strictEqual(text('2d8r1', throwing(1, 7, 3)), '\n[7+3]\n= **10**');
  assert.strictEqual(asked.splice(0).join(), '|8,8,8');
  const again = rule([{ type: 'roll', formula: 'd4' }]);
  assert.strictEqual(text('2#d6', throwing(5, 2, 4, 1), [again]), '\n5\n= **5**\n\n4\n= **4**\n\n2\n= **2**\n\n1\n= **1**');
  assert.strictEqual(asked.splice(0).join(), '|6,|6,|4,|4');
});

test('nothing runs when the trigger does not pass', () => {
  const trigger = { which: 'any', die: 20, op: '==', value: 20 };
  const rules = [rule([{ type: 'say', text: 'CRITICAL' }], { trigger })];
  const hit = rollFormula('d20', { rules, rnd: faces([20, 20]) });
  const miss = rollFormula('d20', { rules, rnd: faces([7, 20]) });
  assert.match(hit.text, /CRITICAL$/);
  assert.strictEqual(miss.text, '```\n7\n```= **7**');
  assert.strictEqual(miss.mark, null);
});

test('dropped dice do not count, and the color of a rule wins over the usual one', () => {
  const trigger = { which: 'any', die: 20, op: '==', value: 20 };
  const say = rule([{ type: 'say', text: 'CRITICAL' }], { trigger });
  const lost = rollFormula('dis', { rules: [say], rnd: faces([20, 20], [3, 20]) });
  assert.doesNotMatch(lost.text, /CRITICAL/);
  const color = { type: 'color', color: '#0000FF', test: { ...trigger, which: 'all' } };
  const blue = rollFormula('d20', { rules: [rule([color])], colors: false, rnd: faces([20, 20]) });
  assert.match(blue.text, /38;2;0;0;255m20/);
});

test('an extra roll starts no rule, and an empty or wrong command is left out', () => {
  const rules = [rule([
    { type: 'roll', formula: 'd4' },
    { type: 'roll', formula: '3d7' },
    { type: 'roll', formula: '' },
    { type: 'say', text: '  ' },
  ])];
  const { text } = rollFormula('d6', { rules, rnd: faces([3, 6], [2, 4]) });
  assert.strictEqual(text, '```\n3\n```= **3**\n```\n2\n```= **2**');
});

test('a roll command has its own note, whatever the option for the messages', () => {
  const rules = [rule([{ type: 'roll', formula: '2#d4 + 1 of fire' }])];
  const rnd = () => faces([3, 6], [2, 4], [1, 4]);
  const { text } = rollFormula('d6', { colors: false, note: 'of ice', rules, rnd: rnd() });
  assert.strictEqual(text, [
    '```\n3\n```= **3** of ice',
    '```\n2 + 1\n```= **3** of fire',
    '```\n1 + 1\n```= **2** of fire',
  ].join('\n'));
  const hide = rule([{ type: 'hide' }]);
  const hidden = rollFormula('d6', { rules: [...rules, hide], rnd: rnd() });
  assert.strictEqual(hidden.text, '||3 = **3**\n2 + 1 = **3** of fire\n1 + 1 = **2** of fire||');
});

test('a prefix in a roll command runs the same rules as in a message', () => {
  const start = formula => rule([{ type: 'roll', formula }], { prefix: 'go' });
  const say = (text, more) => ({ ...rule([{ type: 'say', text }], more) });
  const others = [
    say('every'),
    say('attack', { prefix: 'atk' }),
    say('two', { prefix: 'atk', trigger: { which: 'count', die: '*', op: '==', value: 2 } }),
    say('defense', { prefix: 'def' }),
    { ...say('off', { prefix: 'atk' }), enabled: false },
    { ...say('Bia', { prefix: 'atk' }), user: 'Bia' },
  ];
  const command = new Command('!r');
  const answer = (formula, name = 'ana') => {
    const options = { colors: false, rules: [start(formula), ...others] };
    const { text } = command.answer('!r go d6', options, [name]);
    return text.replace(/```[^`]+```/g, '').replace(/\d+/g, 'n');
  };
  const roll = '= **n**';
  assert.strictEqual(answer('d6'), [roll, roll, 'every'].join('\n'));
  assert.strictEqual(answer('atk d6'), [roll, roll, 'every', 'attack', 'every'].join('\n'));
  assert.strictEqual(
    answer('ATK 2d6 of fire', 'bia'),
    [roll, `${roll} of fire`, 'every', 'attack', 'two', 'Bia', 'every'].join('\n'),
  );
  assert.strictEqual(answer('atk 2+2'), [roll, roll, 'every'].join('\n'));
  assert.strictEqual(answer('other d6'), [roll, 'every'].join('\n'));
});

test('the rules of a roll command color, mark and hide', () => {
  const start = rule([{ type: 'roll', formula: 'atk d6' }, { type: 'say', text: 'end' }]);
  const color = { type: 'color', color: '#0000FF', test: { ...ALWAYS, which: 'everything' } };
  const rnd = () => faces([3, 6], [4, 6]);
  const answer = (commands, more = []) => {
    const rules = [start, rule(commands, { prefix: 'atk' }), ...more];
    const options = { rules, rnd: rnd() };
    return new PageCommand('!r').answer('!r d6', options).blocks;
  };
  const texts = blocks => blocks.map(({ text, mark }) => `${mark}: ${text.replaceAll('\n', ' ')}`);
  const blue = '\u001b[1;38;2;0;0;255m4\u001b[0m';
  assert.deepStrictEqual([...texts(answer([color]))], [
    `null: \`\`\` 3 \`\`\`= **3** \`\`\`ansi ${blue} \`\`\`= **4** end`,
  ]);
  const mark = hex => ({ type: 'mark', color: hex });
  assert.deepStrictEqual([...texts(answer([mark('#FF0000')]))], [
    'null: ``` 3 ```= **3**',
    '#FF0000: ``` 4 ```= **4**',
    'null: end',
  ]);
  assert.deepStrictEqual([...texts(answer([], [rule([mark('#00FF00')])]))], [
    '#00FF00: ``` 3 ```= **3** ``` 4 ```= **4** end',
  ]);
  assert.deepStrictEqual([...texts(answer([{ type: 'hide' }]))], [
    'null: ||3 = **3** 4 = **4** end||',
  ]);
});

test('rules that start each other come to an end, however many', () => {
  const again = rule([{ type: 'roll', formula: 'atk d6' }], { prefix: 'atk' });
  const command = new Command('!r');
  const rollsOf = rules => command.answer('!r atk d6', { rules }).text.match(/= \*\*/g).length;
  assert.strictEqual(rollsOf([again]), 2);
  assert.strictEqual(rollsOf([again, { ...again }]), 5);
  const start = performance.now();
  const many = Array.from({ length: 30 }, () => ({ ...again }));
  assert.ok(command.answer('!r atk 50#d6', { rules: many }).text.length <= 1400);
  assert.ok(performance.now() - start < 1000);
});

test('no block is empty when the marks of the rules are more than a message holds', () => {
  const long = { type: 'say', text: 'x'.repeat(200) };
  const mark = rule([{ type: 'mark', color: '#FF0000' }, long], { prefix: 'atk' });
  const commands = Array(12).fill([{ type: 'roll', formula: 'atk 99d100' }, long]).flat();
  for(const hide of [[], [{ type: 'hide' }]]) {
    const rules = [rule([...hide, ...commands]), mark];
    const { blocks } = new PageCommand('!r').answer('!r 99d100', { rules });
    assert.ok(blocks.every(({ text }) => text.replaceAll('|', '') !== ''));
    assert.ok(blocks.map(({ text }) => text).join('\n').length <= 1400 + 4 * blocks.length);
  }
});

test('the text of a roll command is right with a formula, the prefix of a rule and a note', () => {
  const isRollText = run('isRollText');
  const rules = [rule([], { prefix: 'atk' })];
  for(const text of ['3d6', 'atk 3d6', 'ATK 2#3d6 + 1 of fire', '3d6 of fire']) {
    assert.ok(isRollText(text, rules), text);
  }
  for(const text of ['', 'atk', 'of fire', 'def 3d6', '3d6 +', '3d7']) {
    assert.ok(!isRollText(text, rules), text);
  }
});

test('the prefix chooses the rules of a message', () => {
  const attack = rule([], { prefix: 'Atk' });
  const magic = rule([], { prefix: 'atk magic' });
  const every = rule([]);
  const rules = [attack, magic, every];
  const read = text => {
    const reading = readMessage(text, rules, false);
    const names = reading.rules.map(one => ['attack', 'magic', 'every'][rules.indexOf(one)]);
    return `${reading.formula}: ${names.join()}`;
  };
  assert.strictEqual(read(' 3d6'), '3d6: every');
  assert.strictEqual(read(' ATK 3d6'), '3d6: attack,every');
  assert.strictEqual(read('atk magic 3d6'), '3d6: magic,every');
  assert.strictEqual(read('atk3d6'), 'atk3d6: every');
  assert.strictEqual(read('atk 2d7'), '2d7: attack,every');
});

test('the note is what comes after the longest formula, in the same line', () => {
  const read = text => {
    const { formula, note } = readMessage(text, [rule([], { prefix: 'atk' })], true);
    return `${formula} | ${note}`;
  };
  assert.strictEqual(read('3d6 + 8 of fire'), '3d6 + 8 | of fire');
  assert.strictEqual(read('3d6 of fire + ice'), '3d6 | of fire + ice');
  assert.strictEqual(read('3d6 2 times'), '3d6 | 2 times');
  assert.strictEqual(read('adv to hit'), 'adv | to hit');
  assert.strictEqual(read('atk  3d6   of   fire '), '3d6 | of   fire');
  assert.strictEqual(read('3d6 of fire\nand ice'), '3d6 | of fire');
  assert.strictEqual(read('3d6\n+ 1 of fire'), '3d6\n+ 1 | of fire');
  assert.strictEqual(read('3d6\nof fire'), '3d6 | ');
  assert.strictEqual(read('3d6 + 8'), '3d6 + 8 | ');
  assert.strictEqual(read('3d6fire'), '3d6fire | ');
  assert.strictEqual(read('3d6 + 2x'), '3d6 + 2x | ');
  assert.strictEqual(read('3d6 + 8 * of fire'), '3d6 + 8 * of fire | ');
  assert.strictEqual(read('of fire'), 'of fire | ');
});

test('the note goes next to the result, above what the rules add, only when it is on', () => {
  const command = new Command('!r');
  const rules = [rule([{ type: 'say', text: 'hit' }])];
  const answer = notes => command.answer('!r 3d6 + 8 of fire', { notes, rules }).text;
  assert.match(answer(true), /\n```= \*\*\d+\*\* of fire\nhit$/);
  assert.doesNotMatch(answer(false), /\*\*/);
  const everyMessage = new Command('');
  assert.strictEqual(everyMessage.answer('10 people of fire', { notes: true }), null);
});

test('a word of a rule works after the command, and chat stays quiet without one', () => {
  const rules = [rule([{ type: 'say', text: 'hit' }], { prefix: 'atk' })];
  const withCommand = new Command('!r');
  const everyMessage = new Command('');
  assert.match(withCommand.answer('!r atk 2d6', { rules }).text, /\nhit$/);
  assert.doesNotMatch(withCommand.answer('!r 2d6', { rules }).text, /hit/);
  assert.match(everyMessage.answer('atk 2d6', { rules }).text, /\nhit$/);
  assert.strictEqual(everyMessage.answer('atk', { rules }), null);
  assert.strictEqual(everyMessage.answer('atk now', { rules }), null);
});

test('many rules still fit in a message, and big rolls stay fast', () => {
  const color = { type: 'color', color: '#FFFFFF', test: { ...ALWAYS, which: 'all', op: 'any' } };
  const commands = [color];
  for(let i = 0; i < 10; i += 1) commands.push({ type: 'roll', formula: '100d4' });
  for(let i = 0; i < 10; i += 1) commands.push({ type: 'say', text: 'x'.repeat(200) });
  const { text } = rollFormula('100d4', { rules: [rule(commands)] });
  assert.ok(text.length <= 1400);
  const all = { ...ALWAYS, which: 'all', value: 'value', of: 'highest' };
  const highest = { type: 'color', color: '#FFFFFF', test: all };
  const start = performance.now();
  rollFormula('1000d100!+'.repeat(19) + '1000d4!', { rules: [rule([highest])] });
  assert.ok(performance.now() - start < 1000);
});
