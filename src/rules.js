/**
 * Custom rules: when the dice pass the test of the trigger, the commands of the rule run.
 *
 * rule   : { enabled, prefix, user, trigger: test, commands }
 *   enabled: true when left out
 *   user : the only one the rule runs for, by any of the names of namesOf. Empty for everyone
 * command: { type: 'color', color, test }, { type: 'mark', color }, { type: 'hide' },
 *          { type: 'roll', formula } or { type: 'say', text }
 * test   : { which, die, op, value, of, more }
 *   which: any, all, first or last of the dice, always for no test at all,
 *          count to compare how many dice there are, and not their values,
 *          or result to compare the total of the roll
 *   die  : its sides, or '*' for every die
 *   op   : a key of COMPARE
 *   value: a number, 'result' for the total of the roll, or the part of another die:
 *          its 'value', 'max' (highest face) or 'type'.
 *          With 'type', the sides of the dice are compared, and not their values
 *   of   : the die that `value` comes from, a key of SOURCES. It can also be 'own' for 'max',
 *          the die under test, and a number of sides for 'type'
 *   more : other checks, made like a test and with a `join`: 'and' or 'or'
 *
 * rolled : { dice, total }, dice: { value, sides } of the ones that count, in the order of the roll
 */
const COMPARE = {
  '==': (value, target) => value === target,
  '!=': (value, target) => value !== target,
  '>=': (value, target) => value >= target,
  '<=': (value, target) => value <= target,
  '>' : (value, target) => value > target,
  '<' : (value, target) => value < target,
  any : () => true,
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
  const compare = COMPARE[test.op];
  if(test.of === 'own') return chosen.filter(die => compare(die.value, die.sides));
  const target = targetOf(rolled, test);
  const part = test.value === 'type' ? 'sides' : 'value';
  return chosen.filter(die => compare(die[part], target));
}

/** No dice of the type is never a pass, not even for "all". */
function passesCheck(rolled, check) {
  const { dice, total } = rolled;
  const compare = COMPARE[check.op];
  if(check.which === 'result') {
    const hasTarget = check.of === undefined || dice.length > 0;
    return hasTarget && compare(total, targetOf(rolled, check));
  }
  const chosen = chosenDice(dice, check).length;
  if(check.which === 'count') return compare(chosen, check.value);
  const passing = passingDice(rolled, check).length;
  if(check.which === 'any') return passing > 0;
  return passing > 0 && passing === chosen;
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
  if(test.which === 'always') return true;
  const groups = checkGroups(test);
  return groups.some(group => group.every(check => passesCheck(rolled, check)));
}

/** The dice that pass on their own, to be colored: with "and", the same die must pass both checks. */
function selectedDice(rolled, test) {
  const groups = checkGroups(test).map(group => {
    return group.map(check => new Set(passingDice(rolled, check)));
  });
  return rolled.dice.filter(die => groups.some(group => group.every(passing => passing.has(die))));
}
//#endregion

//#region [ Run ]
/**
 * What the rules do with a roll. For the same die, or for the mark, the last command wins.
 * @param {{dice: {value: number, sides: number}[], total: number}} rolled
 * @returns {{colors: Map<object, string>, mark: string|null, hidden: boolean, extras: object[]}}
 *   colors: the color of each die; extras: the roll and say commands, in order
 */
function runRules(rules, rolled) {
  const effects = { colors: new Map(), mark: null, hidden: false, extras: [] };
  const triggered = rules.filter(rule => passes(rolled, rule.trigger));
  const commands = triggered.flatMap(rule => rule.commands);
  for(const command of commands) runCommand(command, rolled, effects);
  return effects;
}

function runCommand(command, rolled, effects) {
  switch(command.type) {
    case 'color':
      for(const die of selectedDice(rolled, command.test)) effects.colors.set(die, command.color);
      break;
    case 'mark':
      effects.mark = command.color;
      break;
    case 'hide':
      effects.hidden = true;
      break;
    default:
      effects.extras.push(command);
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
 * @returns {{formula: string, note: string, rules: object[]}} rules: the ones for this message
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
    formula: reading.formula,
    note: reading.note,
    rules: rules.filter(rule => ['', reading.prefix].includes(prefixOf(rule))),
  };
}
//#endregion
