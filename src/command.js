/** The text that starts a roll, like "!r". Empty = every message is tried. */
class Command {
  static MAX_FORMULA = 200;   // characters

  #prefix;

  constructor(prefix) {
    if(prefix.startsWith('/')) throw new Error('O comando não pode começar com /');
    this.#prefix = prefix;
  }

  /** The answer to a message, or null when it is not for the bot. */
  answer(content) {
    const formula = this.#formulaIn(content);
    if(formula === null || formula.length > Command.MAX_FORMULA) return null;
    const { text, isRoll } = rollFormula(formula);
    const isChat = this.#prefix === '' && !isRoll;
    return isChat ? null : text;
  }

  /** The text after the prefix, or null. A prefix that ends in a letter needs a space after it. */
  #formulaIn(content) {
    const prefix = this.#prefix;
    const start = content.slice(0, prefix.length);
    if(start.toLowerCase() !== prefix.toLowerCase()) return null;
    const rest = content.slice(prefix.length);
    const endsInLetter = /[\p{L}\p{N}]$/u.test(prefix);
    const isLongerWord = endsInLetter && /^\S/.test(rest);
    return isLongerWord ? null : rest;
  }
}
