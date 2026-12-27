/** Rolls a formula with the Ikaros dice code and writes the answer. */
const MAX_VALUES = 300;   // characters: a longer calculation shows only the total

/** "[4+5] + 3 = **12**", or just the total when the values would only repeat it. */
function resultText(result) {
  const total = `**${result.total}**`;
  const [values] = result.shown.split(' = ');
  const repeatsTotal = values === String(result.total);
  if(repeatsTotal || values.length > MAX_VALUES) return total;
  return `${values} = ${total}`;
}

/**
 * @param {string} formula
 * @param {() => number} [rnd] - random source in [0, 1), for tests
 * @returns {{text: string, isRoll: boolean}} isRoll = false for a mistake or plain math
 */
function rollFormula(formula, rnd) {
  try {
    const result = DAE.Dice.roll(formula, { rnd });
    return { text: resultText(result), isRoll: result.groups.length > 0 };
  }
  catch(error) {
    return { text: `Não deu para rolar: ${translateError(error.message)}`, isRoll: false };
  }
}
