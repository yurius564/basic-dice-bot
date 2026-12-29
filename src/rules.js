/**
 * Custom rules: when the dice pass the test of the trigger, the commands of the rule run.
 *
 * rule   : { enabled, prefix, user, group, trigger: test, commands }
 *   enabled: true when left out
 *   user : the only one the rule runs for, by any of the names of namesOf. Empty for everyone
 *   group: the id of its group in the editor, which changes nothing in how the rule runs
 * command: { type: 'color', color, test }, { type: 'mark', color }, { type: 'hide' },
 *          { type: 'roll', formula } or { type: 'say', text }
 *   formula: written like a message, "atk 3d6 of fire". Its rules run only when it has a prefix
 * test   : { which, die, op, value, of, by, text, more }
 *   which: any, all, first or last of the dice,
 *          count to compare how many dice there are, and not their values,
 *          result to compare the total of the roll,
 *          or typed to compare the message, after the command and the prefix, with `text`.
 *          Two have nothing to compare: always (any roll starts the trigger) and
 *          everything (a color paints all that is inside the "[]", the "+" signs too)
 *   die  : its sides, or '*' for every die
 *   op   : a key of COMPARE, or 'same' for all the dice with the same value: no `value` then
 *   value: a number, 'result' for the total of the roll, or the part of another die:
 *          its 'value', 'max' (highest face) or 'type'.
 *          With 'type', the sides of the dice are compared, and not their values
 *   of   : the die that `value` comes from, a key of SOURCES. It can also be 'own' for 'max',
 *          the die under test, and a number of sides for 'type'
 *   by   : the largest difference that is still 'close', and not yet 'far'
 *   more : other checks, made like a test and with a `join`: 'and' or 'or'
 *
 * rolled : { dice, total, typed }
 *   dice : { value, sides } of the ones that count, in the order of the roll
 *   total: null for a message that is not a roll
 *   typed: the message, after the command
 */
const COMPARE = {
  '==' : (value, target) => value === target,
  '!=' : (value, target) => value !== target,
  '>=' : (value, target) => value >= target,
  '<=' : (value, target) => value <= target,
  '>'  : (value, target) => value > target,
  '<'  : (value, target) => value < target,
  close: (value, target, by) => Math.abs(value - target) <= by,
  far  : (value, target, by) => Math.abs(value - target) > by,
  any  : () => true,
};

/** The dice of a roll that a value can come from. */
const SOURCES = {
  first   : dice => dice[0],
  last    : dice => dice.at(-1),
  highest : dice => dice.reduce((best, die) => (die.value > best.value ? die : best)),
  lowest  : dice => dice.reduce((best, die) => (die.value < best.value ? die : best)),
  largest : dice => dice.reduce((best, die) => (die.sides > best.sides ? die : best)),
  smallest: dice => dice.reduce((best, die) => (die.sides < best.sides ? die : best)),
};

//#region [ Tests ]
/** If a test has something to compare. */
function hasCheck({ which }) {
  return which !== 'always' && which !== 'everything';
}

/** The comparison of a test, for a value and what it is compared with. */
function comparisonOf({ op, by }) {
  return (value, target) => COMPARE[op](value, target, by);
}

/** The dice a test looks at. */
function chosenDice(dice, test) {
  const ofType = dice.filter(die => test.die === '*' || die.sides === test.die);
  if(test.which === 'first') return ofType.slice(0, 1);
  if(test.which === 'last') return ofType.slice(-1);
  return ofType;
}

/** The number that the dice, or the result, are compared with. */
function targetOf({ dice, total }, { value, of }) {
  if(typeof value === 'number') return value;
  if(value === 'result') return total;
  if(typeof of === 'number') return of;
  const source = SOURCES[of](dice);
  return value === 'value' ? source.value : source.sides;
}

/** The chosen dice that pass the comparison. */
function passingDice(rolled, test) {
  const chosen = chosenDice(rolled.dice, test);
  if(chosen.length === 0) return [];
  const compare = comparisonOf(test);
  if(test.of === 'own') return chosen.filter(die => compare(die.value, die.sides));
  const target = targetOf(rolled, test);
  const part = test.value === 'type' ? 'sides' : 'value';
  return chosen.filter(die => compare(die[part], target));
}

function isTyped(typed, { text = '' }) {
  return text.trim() !== '' && isSameText(typed, text);
}

/** One die alone has nothing to be the same as. */
function haveSameValue(dice) {
  return dice.length > 1 && dice.every(die => die.value === dice[0].value);
}

/** No dice of the type is never a pass, not even for "all". */
function passesCheck(rolled, check) {
  const { dice, total, typed } = rolled;
  if(check.which === 'typed') return isTyped(typed, check);
  const compare = comparisonOf(check);
  if(check.which === 'result') {
    const hasTarget = check.of === undefined || dice.length > 0;
    return total !== null && hasTarget && compare(total, targetOf(rolled, check));
  }
  const chosen = chosenDice(dice, check);
  if(check.which === 'count') return compare(chosen.length, check.value);
  if(check.op === 'same') return haveSameValue(chosen);
  const passing = passingDice(rolled, check).length;
  if(check.which === 'any') return passing > 0;
  return passing > 0 && passing === chosen.length;
}

/** The checks of a test, split at each "or": passing every check of one group is enough. */
function checkGroups(test) {
  const groups = [[test]];
  for(const check of test.more ?? []) {
    if(check.join === 'or') groups.push([check]);
    else groups.at(-1).push(check);
  }
  return groups;
}

function passes(rolled, test) {
  if(!hasCheck(test)) return true;
  const groups = checkGroups(test);
  return groups.some(group => group.every(check => passesCheck(rolled, check)));
}

/** The dice that pass on their own, to be colored: with "and", the same die must pass both checks. */
function selectedDice(rolled, test) {
  if(!hasCheck(test)) return rolled.dice;
  const groups = checkGroups(test).map(group => {
    return group.map(check => new Set(passingDice(rolled, check)));
  });
  return rolled.dice.filter(die => groups.some(group => group.every(passing => passing.has(die))));
}
//#endregion

//#region [ Run ]
/** The message without the prefix of the rule. */
function typedFor(rule, typed) {
  return textAfter(typed.trim(), rule.prefix.trim()) ?? '';
}

/** If the rule has a check for this same message. It can run with no dice, or with no roll. */
function isWaitingFor(rule, typed) {
  if(!hasCheck(rule.trigger)) return false;
  const checks = checkGroups(rule.trigger).flat();
  const own = typedFor(rule, typed);
  return checks.some(check => check.which === 'typed' && isTyped(own, check));
}

/**
 * What the rules do with a roll. For the same die, or for the mark, the last command wins.
 * @param {{dice: {value: number, sides: number}[], total: number|null, typed: string}} rolled
 * @returns {{colors: Map<object, string>, signs: string|null, mark: string|null,
 *   hidden: boolean, extras: object[], hasRun: boolean}}
 *   colors: the color of each die; signs: the one of the "+" between the dice;
 *   extras: the roll and say commands, in order: { command, rule }; hasRun: if any rule did
 */
function runRules(rules, rolled) {
  const triggered = rules.filter(rule => {
    return passes({ ...rolled, typed: typedFor(rule, rolled.typed) }, rule.trigger);
  });
  const hasRun = triggered.length > 0;
  const effects = {
    colors: new Map(),
    signs: null,
    mark: null,
    hidden: false,
    extras: [],
    hasRun,
  };
  for(const rule of triggered) {
    for(const command of rule.commands) runCommand(command, rule, rolled, effects);
  }
  return effects;
}

function runCommand(command, rule, rolled, effects) {
  switch(command.type) {
    case 'color':
      for(const die of selectedDice(rolled, command.test)) effects.colors.set(die, command.color);
      if(command.test.which === 'everything') effects.signs = command.color;
      break;
    case 'mark':
      effects.mark = command.color;
      break;
    case 'hide':
      effects.hidden = true;
      break;
    default:
      effects.extras.push({ command, rule });
  }
}
//#endregion

//#region [ Message ]
function isFormula(text) {
  try {
    readFormula(text);
    return true;
  }
  catch {
    return false;
  }
}

/**
 * Splits "3d6 + 8 of fire" into the longest formula and the note in the same line after it.
 * What starts with a math sign is a mistake in the formula, and not a note.
 */
function splitNote(text) {
  const whole = { formula: text, note: '' };
  if(isFormula(text)) return whole;
  const spaces = [...text.matchAll(/\s+/g)];
  for(const { index } of spaces.reverse()) {
    const formula = text.slice(0, index);
    const rest = text.slice(index);
    const isMistake = /^\s*[+\-*/×÷]/.test(rest);
    if(isMistake || !isFormula(formula)) continue;
    const [sameLine] = rest.split('\n');
    return { formula, note: sameLine.trim() };
  }
  return whole;
}

/** If the text of a roll command can be rolled, with the prefixes of these rules. */
function isRollText(text, rules) {
  return isFormula(readMessage(text, rules, true).formula);
}

function isEnabled(rule) {
  return rule.enabled ?? true;
}

function isForUser(rule, names) {
  const user = bareName(rule.user ?? '').toLowerCase();
  return user === '' || names.some(name => name.toLowerCase() === user);
}

/**
 * Reads a message like "atk 3d6 of fire", without the command.
 * @param {boolean} hasNotes - if a text can come after the formula
 * @returns {{prefix: string, formula: string, note: string, rules: object[]}}
 *   prefix: the one of a rule, or empty; rules: the ones for this message
 */
function readMessage(text, rules, hasNotes) {
  const prefixOf = rule => rule.prefix.trim().toLowerCase();
  const prefixes = new Set(['', ...rules.map(prefixOf)]);
  const readings = [];
  for(const prefix of prefixes) {
    const rest = textAfter(text.trim(), prefix)?.trim();
    if(rest === undefined) continue;
    const parts = hasNotes ? splitNote(rest) : { formula: rest, note: '' };
    readings.push({ prefix, ...parts });
  }
  readings.sort((a, b) => b.prefix.length - a.prefix.length);
  const reading = readings.find(({ formula }) => isFormula(formula)) ?? readings[0];
  return {
    prefix: reading.prefix,
    formula: reading.formula,
    note: reading.note,
    rules: rules.filter(rule => ['', reading.prefix].includes(prefixOf(rule))),
  };
}
//#endregion
