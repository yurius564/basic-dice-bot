/** The text that starts a roll, like "!r". Empty = every message is tried. */
class Command {
  static MAX_FORMULA = 200;   // characters

  #prefix;

  constructor(prefix) {
    if(prefix.startsWith('/')) throw new UserError('error.slash');
    this.#prefix = prefix;
  }

  /**
   * The answer to a message, or null when it is not for the bot.
   * @param {object} [options]
   * @param {boolean} [options.colors] - the highest face of a die in green and a 1 in red
   * @param {boolean} [options.notes] - if the text after the formula goes after the result
   * @param {boolean} [options.sorted] - if the rolls of "5#3d6" are sorted by result
   * @param {'ascending'|'descending'} [options.order] - when they are sorted
   * @param {object[]} [options.rules] - all of them, see rules.js
   * @param {Function} [options.rnd] - to choose the values of the dice, see rollFormula
   * @param {string[]} [names] - the ones of who sent the message, see namesOf
   * @returns {{blocks: {text: string, mark: string|null}[]}|null}
   */
  answer(content, options = {}, names = []) {
    const text = textAfter(content, this.#prefix);
    if(text === null || text.length > Command.MAX_FORMULA) return null;
    const canRun = rule => isEnabled(rule) && isForUser(rule, names);
    const read = (message, hasNotes) => {
      const reading = readMessage(message, options.rules ?? [], hasNotes);
      return { ...reading, rules: reading.rules.filter(canRun) };
    };
    const { formula, note, rules } = read(text, options.notes);
    const answer = rollFormula(formula, {
      colors: options.colors,
      note,
      order: options.sorted ? options.order : null,
      rules,
      readRoll: message => read(message, true),
      typed: text,
      rnd: options.rnd,
    });
    const isChat = this.#prefix === '' && !answer.isRoll;
    return isChat ? null : answer;
  }
}
