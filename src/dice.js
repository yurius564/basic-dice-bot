/** Rolls a formula with the Ikaros dice code and writes the answer. */
const MAX_VALUES = 300;    // characters: a longer calculation shows only the total
const MAX_ANSWER = 1400;   // characters: color codes count too, and a message holds 2000
const MAX_ROLLS = 50;      // of one formula, like "50#3d6"
const MAX_DICE = 5000;     // of all of these rolls together: more would stop the page for a moment
const MAX_EXTRAS = 200;    // rolls that the rules add to an answer: more would not fit in it

/** Color codes of the "ansi" code blocks. Phones show the block without colors. */
const COLOR = {
  GREEN: '\u001b[1;32m',
  RED  : '\u001b[1;31m',
  RESET: '\u001b[0m',
};
const SIGNS = { '*': '×', '/': '÷' };

//#region [ Colors ]
/** The code of a color like "#FF8000". */
function colorCode(hex) {
  const red = parseInt(hex.slice(1, 3), 16);
  const green = parseInt(hex.slice(3, 5), 16);
  const blue = parseInt(hex.slice(5, 7), 16);
  return `\u001b[1;38;2;${red};${green};${blue}m`;
}

/** Green for the highest face of the die, red for a 1. */
function limitCode(die) {
  if(die.value === die.sides) return COLOR.GREEN;
  if(die.value === 1) return COLOR.RED;
  return null;
}

/** The color of a rule comes before the one of the highest face and of a 1. */
function codeOf(die, look) {
  const ruleColor = look.ruleColors.get(die);
  if(ruleColor) return colorCode(ruleColor);
  return look.limits ? limitCode(die) : null;
}

/** Joins texts with their color codes. The ones side by side in the same color share the code. */
function joinColored(pieces) {
  const runs = [];
  for(const { text, code } of pieces) {
    const run = runs.at(-1);
    if(run !== undefined && run.code === code) run.text += text;
    else runs.push({ text, code });
  }
  const texts = runs.map(({ text, code }) => {
    return code === null ? text : `${code}${text}${COLOR.RESET}`;
  });
  return texts.join('');
}
//#endregion

//#region [ Roll ]
/** Reads "5#3d6" as 5 times "3d6". Throws the mistakes. */
function readFormula(text) {
  const parts = text.match(/^\s*(\d+)\s*#(.*)$/s);
  const [, times, formula] = parts ?? [text, '1', text];
  const count = Number(times);
  if(count < 1 || count > MAX_ROLLS) throw new UserError('roll.count', { max: MAX_ROLLS });
  return { count, tree: DAE.Dice.parse(formula) };
}

/** Every roll of a formula: "5#3d6" has 5. `order`: ascending, descending, or null as they came. */
function rollAll(text, order, rnd) {
  const { count, tree } = readFormula(text);
  const first = roll(tree, rnd);
  const isTooMuch = count > 1 && first.diceCount * count > MAX_DICE;
  if(isTooMuch) throw new UserError('roll.dice', { max: MAX_DICE });
  const others = Array.from({ length: count - 1 }, () => roll(tree, rnd));
  const rolls = [first, ...others];
  if(order === 'ascending') rolls.sort((a, b) => a.total - b.total);
  if(order === 'descending') rolls.sort((a, b) => b.total - a.total);
  return rolls;
}

/** The dice parts of a formula, in the order they are rolled. */
function dicePartsOf(node) {
  if(node.t === 'num') return [];
  if(node.t === 'dice') return [node];
  const left = dicePartsOf(node.a);
  return node.b ? [...left, ...dicePartsOf(node.b)] : left;
}

/** The random numbers for a formula. Each part is rolled alone to know the sides of its dice. */
function numbersFor(tree, rnd) {
  const numbers = [];
  for(const part of dicePartsOf(tree)) {
    const start = numbers.length;
    const next = () => {
      const isFirst = numbers.length === start;
      const number = rnd(part.s, isFirst);
      numbers.push(number);
      return number;
    };
    DAE.Dice.roll(part, { rnd: next });
  }
  return numbers;
}

function rollTree(tree, rnd) {
  if(!rnd) return DAE.Dice.roll(tree);
  const numbers = numbersFor(tree, rnd).values();
  return DAE.Dice.roll(tree, { rnd: () => numbers.next().value });
}

/**
 * @returns {{tree, total, plain, groups, diceCount}}
 *   groups: the dice that count, for each part of the formula; diceCount: all of them, dropped too
 */
function roll(tree, rnd) {
  const result = rollTree(tree, rnd);
  const [plain] = result.shown.split(' = ');
  const groups = result.groups.map(group => {
    const counted = group.rolls.filter(one => !one.drop);
    return counted.map(one => ({ value: one.v, sides: group.sides }));
  });
  const diceCount = result.groups.reduce((sum, group) => sum + group.rolls.length, 0);
  return { tree, total: result.total, plain, groups, diceCount };
}

/** The dice of a group, like "[6+1+4]". */
function groupText(dice, look) {
  if(dice.length === 0) return '0';
  const signCode = look.signColor === null ? null : colorCode(look.signColor);
  const pieces = dice.flatMap((die, index) => {
    const value = { text: String(die.value), code: codeOf(die, look) };
    return index === 0 ? [value] : [{ text: '+', code: signCode }, value];
  });
  const values = joinColored(pieces);
  return dice.length > 1 ? `[${values}]` : values;
}

/** The formula with the rolled values in. `groups` gives the dice in the order of the formula. */
function valuesText(node, groups, look) {
  switch(node.t) {
    case 'num' : return String(node.v);
    case 'dice': return groupText(groups.next().value, look);
    case 'neg' : return `-${valuesText(node.a, groups, look)}`;
    case 'par' : return `(${valuesText(node.a, groups, look)})`;
    default: {
      const left = valuesText(node.a, groups, look);
      const right = valuesText(node.b, groups, look);
      const sign = SIGNS[node.op] ?? node.op;
      return `${left} ${sign} ${right}`;
    }
  }
}
//#endregion

//#region [ Write ]
function shortText(rolled) {
  return `= **${rolled.total}**`;
}

/**
 * "[4+5] + 3" in a code block and "= 12" below, or just the total without dice.
 * No line break after the block: Discord would show it as an empty line.
 */
function plainText(rolled) {
  const hasBlock = rolled.groups.length > 0 && rolled.plain.length <= MAX_VALUES;
  return hasBlock ? `\`\`\`\n${rolled.plain}\n\`\`\`${shortText(rolled)}` : shortText(rolled);
}

/** The same with the dice in color, when any of them has one. */
function coloredText(rolled, look) {
  const values = valuesText(rolled.tree, rolled.groups.values(), look);
  const isPlain = values === rolled.plain || rolled.plain.length > MAX_VALUES;
  return isPlain ? plainText(rolled) : `\`\`\`ansi\n${values}\n\`\`\`${shortText(rolled)}`;
}

/** "[4+5] + 3 = 12", with no code block. */
function lineText(rolled) {
  const isLong = rolled.plain.length > MAX_VALUES;
  return isLong ? shortText(rolled) : `${rolled.plain} ${shortText(rolled)}`;
}

/** All in one spoiler. The signs of a note that could end it early, or start a code, are changed. */
function hiddenText(text) {
  const safe = text.replaceAll('|', '¦').replaceAll('`', '\'');
  return `||${safe}||`;
}

function withNote(text, note) {
  return note === '' ? text : `${text} ${note}`;
}

/** A roll with its note, or what a rule says. */
function entryText({ say, rolled, note, colors, signs }, write, limits) {
  if(say !== undefined) return say;
  const look = { limits, ruleColors: colors, signColor: signs };
  return withNote(write(rolled, look), note);
}

/** The results of each group in one line, and what the rules add below it while there is room. */
function totalsTexts(groups) {
  const results = groups.map(entries => {
    const rolls = entries.filter(({ isExtra }) => !isExtra);
    if(rolls.length === 0) return '';
    const totals = rolls.map(({ rolled }) => `**${rolled.total}**`);
    return withNote(`= ${totals.join(', ')}`, rolls[0].note).slice(0, MAX_ANSWER);
  });
  let room = MAX_ANSWER - results.join('\n').length;
  return groups.map((entries, index) => {
    const lines = results[index] === '' ? [] : [results[index]];
    for(const entry of entries.filter(({ isExtra }) => isExtra)) {
      const line = entryText(entry, shortText);
      room -= line.length + 1;
      if(room < 0) break;
      lines.push(line);
    }
    return lines.join('\n');
  });
}

/**
 * The text of each group: every entry in the richest way that fits in a message. A hidden one
 * has no code blocks: Discord doesn't always cover them, and would show the roll.
 * @param {object[][]} groups - the entries of an Answer
 */
function answerTexts(groups, { limits, hidden }) {
  const writers = hidden ? [lineText, shortText] : [coloredText, plainText, shortText];
  for(const write of writers) {
    const texts = groups.map(entries => {
      return entries.map(entry => entryText(entry, write, limits)).join('\n');
    });
    if(texts.join('\n').length <= MAX_ANSWER) return texts;
  }
  return totalsTexts(groups);
}
//#endregion

/** The entries in groups: the ones side by side with the same mark go together. */
function groupByMark(entries) {
  const groups = [];
  for(const entry of entries) {
    const group = groups.at(-1);
    const isSameMark = group !== undefined && group[0].mark === entry.mark;
    if(isSameMark) group.push(entry);
    else groups.push([entry]);
  }
  return groups;
}

/** The rolls of an answer, each one followed by what its rules add. */
class Answer {
  /**
   * In the order of the answer: { rolled, note, colors, signs, mark, isExtra } for a roll and
   * { say, mark, isExtra } for a text. isExtra: added by a rule.
   */
  entries = [];
  hidden = false;

  #readRoll;
  #order;
  #rnd;
  #extrasLeft = MAX_EXTRAS;

  /** The options of rollFormula with the same names. */
  constructor({ readRoll, order, rnd }) {
    this.#readRoll = readRoll;
    this.#order = order;
    this.#rnd = rnd;
  }

  /**
   * Adds a roll and runs its rules.
   * @param {object|null} rolled - null for a text that is not a roll: only its rules run
   * @param {object} message
   * @param {string} message.note
   * @param {object[]} message.rules
   * @param {string} [message.typed]
   * @param {string|null} [message.mark] - the one it has when its rules give no other
   * @param {object[]} [message.startedBy] - the rules that led to this roll, for an extra one
   * @returns {boolean} if any rule ran
   */
  add(rolled, { note, rules, typed = '', mark = null, startedBy = [] }) {
    const { total, groups } = rolled ?? { total: null, groups: [] };
    const effects = runRules(rules, { dice: groups.flat(), total, typed });
    const { colors, signs } = effects;
    const ownMark = effects.mark ?? mark;
    const isExtra = startedBy.length > 0;
    if(rolled !== null) this.entries.push({ rolled, note, colors, signs, mark: ownMark, isExtra });
    if(effects.hidden) this.hidden = true;
    for(const { command, rule } of effects.extras) {
      if(command.type === 'say') this.#say(command.text, ownMark);
      else this.#rollExtra(command.formula, ownMark, [...startedBy, rule]);
    }
    return effects.hasRun;
  }

  #say(text, mark) {
    if(text.trim() !== '') this.entries.push({ say: text, mark, isExtra: true });
  }

  /**
   * The roll of a rule. One that is empty or wrong is left out. Only a prefix starts rules, and
   * never one of `startedBy`, or it could go on forever.
   */
  #rollExtra(text, mark, startedBy) {
    const { prefix, formula, note, rules } = this.#readRoll(text);
    if(this.#extrasLeft <= 0 || !isFormula(formula)) return;
    const rolls = rollAll(formula, this.#order, this.#rnd);
    this.#extrasLeft -= rolls.length;
    const hasRules = prefix !== '' && rolls[0].groups.length > 0;
    const ownRules = hasRules ? rules.filter(rule => !startedBy.includes(rule)) : [];
    for(const rolled of rolls) this.add(rolled, { note, rules: ownRules, mark, startedBy });
  }
}

/**
 * The rules look at each roll of the formula on its own, and each mark is only for its roll. One
 * hidden roll hides the whole answer. A text that is not a formula has an answer too when a rule
 * waits for it: only what the rule adds.
 * @param {string} formula
 * @param {object} [options]
 * @param {boolean} [options.colors] - green for the highest face of a die and red for a 1
 * @param {string} [options.note] - a text to go after the result
 * @param {string|null} [options.order] - of the rolls of "5#3d6", see rollAll
 * @param {object[]} [options.rules] - the rules for this roll, see rules.js
 * @param {(text: string) => object} [options.readRoll] - reads the roll of a rule, see readMessage
 * @param {string} [options.typed] - the whole message after the command, for the rules
 * @param {(sides: number, isFirst: boolean) => number} [options.rnd] - gives the number in [0, 1)
 *   for each die, to choose the values. isFirst: the first die of a part, like the 3d6 of "3d6+d4"
 * @returns {{blocks: {text: string, mark: string|null}[], isRoll: boolean}}
 *   blocks: the rolls, apart when their marks (a color for the side) are not the same;
 *   isRoll: false for a mistake, or plain math that no rule waits for
 */
function rollFormula(formula, options = {}) {
  const { colors = true, note = '', order = null, rules = [], typed = '', rnd } = options;
  const { readRoll = text => readMessage(text, rules, true) } = options;
  const waiting = rules.filter(rule => isWaitingFor(rule, typed));
  try {
    const isOnlyText = waiting.length > 0 && !isFormula(formula);
    const rolls = isOnlyText ? [null] : rollAll(formula, order, rnd);
    const hasDice = !isOnlyText && rolls[0].groups.length > 0;
    const answer = new Answer({ readRoll, order, rnd });
    const message = { note, rules: hasDice ? rules : waiting, typed };
    const [hasRun] = rolls.map(rolled => answer.add(rolled, message));
    const { entries, hidden } = answer;
    if(entries.length === 0) readFormula(formula);   // throws its mistake
    const groups = groupByMark(entries);
    const texts = answerTexts(groups, { limits: colors, hidden });
    const blocks = texts.map((text, index) => {
      return { text: hidden && text !== '' ? hiddenText(text) : text, mark: groups[index][0].mark };
    });
    return { blocks: blocks.filter(({ text }) => text !== ''), isRoll: hasDice || hasRun };
  }
  catch(error) {
    const reason = error.phrase ?? translateError(error.message);
    const text = Language.text('roll.failed', { reason });
    return { blocks: [{ text, mark: null }], isRoll: false };
  }
}
