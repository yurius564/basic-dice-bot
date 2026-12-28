/** The language of the page and of the answers. Each file in src/texts adds its table to TEXTS. */
class Language {
  static OPTIONS = [
    { code: 'pt-BR', label: 'PT-BR', flag: 'images/flag-br.svg' },
    { code: 'en',    label: 'EN',    flag: 'images/flag-us.svg' },
  ];
  static TEXTS = {};
  static current = Language.OPTIONS[0];

  /** Keeps the current one when the code is not in the options. */
  static choose(code) {
    const option = Language.OPTIONS.find(entry => entry.code === code);
    Language.current = option ?? Language.current;
  }

  static next() {
    const following = Language.OPTIONS.indexOf(Language.current) + 1;
    Language.current = Language.OPTIONS[following % Language.OPTIONS.length];
  }

  /** The text of the key, with each {name} replaced by its value. */
  static text(key, values = {}) {
    const text = Language.TEXTS[Language.current.code][key];
    return text.replace(/\{(\w+)\}/g, (match, name) => values[name]);
  }
}

/** A text that is only looked up when it is shown, so it follows a change of language. */
class Phrase {
  #key;
  #values;

  constructor(key, values) {
    this.#key = key;
    this.#values = values;
  }

  toString() {
    return Language.text(this.#key, this.#values);
  }
}

/** A mistake that the user can fix, with a text for the page. */
class UserError extends Error {
  constructor(key, values) {
    super(key);
    this.phrase = new Phrase(key, values);
  }
}
