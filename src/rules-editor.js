/** The editor of the custom rules: each rule is a card with sentences to complete. See rules.js. */
const WHICH_TEXTS = {
  trigger: {
    any   : 'rule.which.any',
    all   : 'rule.which.all',
    first : 'rule.which.first',
    last  : 'rule.which.last',
    count : 'rule.which.count',
    result: 'rule.result',
    typed : 'rule.which.typed',
    always: 'rule.trigger.always',
  },
  color: {
    all       : 'rule.which.all',
    first     : 'rule.which.first',
    last      : 'rule.which.last',
    everything: 'rule.color.everything',
  },
};

/** The comparisons that are words, with no value after them. */
const OP_TEXTS = {
  any : 'rule.op.any',
  same: 'rule.op.same',
};

const VALUE_TEXTS = {
  dice: {
    number: 'rule.value.number',
    result: 'rule.result',
    value : 'rule.value.value',
    max   : 'rule.value.max',
    type  : 'rule.value.type',
  },
  count: {
    number: 'rule.value.number',
  },
  result: {
    number: 'rule.value.number',
    value : 'rule.value.value',
    max   : 'rule.value.max',
  },
};

const SOURCE_TEXTS = {
  first   : 'rule.source.first',
  last    : 'rule.source.last',
  highest : 'rule.source.highest',
  lowest  : 'rule.source.lowest',
  largest : 'rule.source.largest',
  smallest: 'rule.source.smallest',
};

const JOIN_TEXTS = {
  and: 'rule.join.and',
  or : 'rule.join.or',
};

const COMMAND_TEXTS = {
  color: 'rule.color',
  mark : 'rule.mark',
  hide : 'rule.hide',
  roll : 'rule.roll',
  say  : 'rule.say',
};

/** What a new rule and each new command start with. */
const NEW = {
  rule : () => ({
    enabled: true,
    prefix: '',
    user: '',
    trigger: { which: 'any', die: 20, op: '==', value: 20 },
    commands: [],
  }),
  color: () => ({
    type: 'color',
    color: '#FF0000',
    test: { which: 'all', die: '*', op: '==', value: 1 },
  }),
  mark : () => ({ type: 'mark', color: '#FFFF00' }),
  hide : () => ({ type: 'hide' }),
  roll : () => ({ type: 'roll', formula: '1d6' }),
  say  : () => ({ type: 'say', text: '' }),
};

/** Font Awesome Free 7.3.1, https://fontawesome.com/license/free (CC BY 4.0) */
const REMOVE_ICON = '<svg viewBox="0 0 384 512" aria-hidden="true"><path fill="currentColor" d="'
  + 'M55.1 73.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L147.2 256 9.9 393.4c-12.5 12.5-12.5'
  + ' 32.8 0 45.3s32.8 12.5 45.3 0L192.5 301.3 329.9 438.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8'
  + ' 0-45.3L237.8 256 375.1 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192.5 210.7 55.1'
  + ' 73.4z"/></svg>';

function createElement(tag, properties, children = []) {
  const $element = document.createElement(tag);
  Object.assign($element, properties);
  $element.append(...children);
  return $element;
}

class RulesEditor {
  static #MAX_PREFIX = 20;    // characters
  static #MAX_USER = 40;
  static #MAX_FORMULA = 100;
  static #MAX_TYPED = 100;
  static #MAX_SAY = 200;
  static #MAX_MORE = { trigger: 2, color: 1 };    // checks joined to the first one of a test

  rules = [];

  #$list;
  #command;
  #onChange;
  #askRemoval;

  /**
   * @param {HTMLElement} $list - where the cards go
   * @param {object} page
   * @param {() => string} page.command - the one of the bot now
   * @param {() => void} page.onChange
   * @param {(onConfirm: () => void) => void} page.askRemoval - asks before a rule is removed
   */
  constructor($list, { command, onChange, askRemoval }) {
    this.#$list = $list;
    this.#command = command;
    this.#onChange = onChange;
    this.#askRemoval = askRemoval;
  }

  /** Draws every card again, in the current language. */
  show() {
    this.#$list.replaceChildren(...this.rules.map(rule => this.#card(rule)));
  }

  add() {
    this.rules.push(NEW.rule());
    this.#changeCards();
  }

  #changeCards() {
    this.show();
    this.#onChange();
  }

  #remove(list, item) {
    list.splice(list.indexOf(item), 1);
    this.#changeCards();
  }

  //#region [ Cards ]
  #card(rule) {
    const $when = this.#word('rule.when', 'verb');
    const $remove = this.#removeButton('rule.remove', () => {
      this.#askRemoval(() => this.#remove(this.rules, rule));
    });
    const $trigger = this.#testRows([$when], rule.trigger, 'trigger');
    $trigger.firstElementChild.append($remove);
    const $commands = createElement('div', { className: 'commands' }, [
      ...rule.commands.map(command => this.#commandRow(rule, command)),
      this.#addButtons(rule),
    ]);
    const $card = createElement('div', { className: 'card rule' }, [$trigger, $commands]);
    $card.append(this.#where(rule, $card));
    return $card;
  }

  #commandRow(rule, command) {
    const { type } = command;
    const $verb = this.#word(COMMAND_TEXTS[type], 'verb');
    const remove = () => this.#remove(rule.commands, command);
    const $remove = this.#removeButton('rule.command.remove', remove);
    switch(type) {
      case 'mark': return this.#sentence([$verb, ...this.#colorFields(command)], $remove);
      case 'hide': return this.#sentence([$verb, this.#word('rule.hide.what')], $remove);
      case 'roll': return this.#sentence([$verb, this.#formulaField(command)], $remove);
      case 'say' : return this.#sentence([$verb, this.#sayField(command)], $remove);
      default: {
        const start = [$verb, ...this.#colorFields(command)];
        return this.#testRows(start, command.test, type, $remove);
      }
    }
  }

  /**
   * The first check of a test, after the `start` of its sentence, and the ones joined to it below.
   * $remove: the button of the first line, if it has one.
   */
  #testRows(start, test, kind, $remove) {
    const more = hasCheck(test) ? test.more ?? [] : [];
    const rows = [[...start, ...this.#checkFields(test, kind)]];
    for(const check of more) rows.push([this.#joinField(check), ...this.#checkFields(check, kind)]);
    const canJoin = hasCheck(test) && more.length < RulesEditor.#MAX_MORE[kind];
    if(canJoin) rows.at(-1).push(...this.#joinButtons(test));
    const removeButtons = more.map(check => {
      return this.#removeButton('rule.check.remove', () => this.#remove(test.more, check));
    });
    const buttons = [$remove, ...removeButtons];
    const $rows = rows.map((fields, index) => this.#sentence(fields, buttons[index]));
    return createElement('div', { className: 'checks' }, $rows);
  }

  /** The new check starts as a copy of the first one, ready to be changed. */
  #joinButtons(test) {
    return Object.entries(JOIN_TEXTS).map(([join, key]) => {
      const textContent = `+ ${Language.text(key)}`;
      const $button = createElement('button', { type: 'button', className: 'join', textContent });
      $button.addEventListener('click', () => {
        const { more = [], ...first } = test;
        test.more = [...more, { ...first, join }];
        this.#changeCards();
      });
      return $button;
    });
  }

  /** The fields wrap when there is no room, and the button stays before the first line. */
  #sentence(fields, $remove) {
    const $fields = createElement('div', { className: 'fields' }, fields);
    const $parts = $remove ? [$remove, $fields] : [$fields];
    return createElement('div', { className: 'sentence' }, $parts);
  }


  #addButtons(rule) {
    const buttons = Object.entries(COMMAND_TEXTS).map(([type, key]) => {
      const $button = createElement('button', { type: 'button', textContent: Language.text(key) });
      $button.addEventListener('click', () => {
        rule.commands.push(NEW[type]());
        this.#changeCards();
      });
      return $button;
    });
    return createElement('div', { className: 'add' }, [this.#word('rule.add'), ...buttons]);
  }

  /** The prefix, the user and the switch, and which messages start the rule with them. */
  #where(rule, $card) {
    const $example = createElement('p', { className: 'hint' });
    const showExample = () => {
      $card.classList.toggle('off', !isEnabled(rule));
      if(!isEnabled(rule)) {
        $example.textContent = Language.text('rule.where.off');
        return;
      }
      const prefix = rule.prefix.trim();
      const name = bareName(rule.user ?? '');
      const words = [this.#command(), prefix, '3d6'];
      const message = words.filter(word => word !== '').join(' ');
      const key = RulesEditor.#whereKey(prefix !== '', name !== '');
      $example.textContent = Language.text(key, { message, user: `@${name}` });
    };
    const $prefix = this.#textField(rule.prefix, RulesEditor.#MAX_PREFIX, value => {
      rule.prefix = value;
      showExample();
    });
    const $user = this.#textField(rule.user ?? '', RulesEditor.#MAX_USER, value => {
      rule.user = value;
      showExample();
    });
    $user.placeholder = '@User';
    showExample();
    const $words = createElement('div', { className: 'words' }, [
      createElement('label', {}, [Language.text('rule.prefix'), $prefix]),
      createElement('label', {}, [Language.text('rule.user'), $user]),
    ]);
    const $enabled = this.#enabledSwitch(rule, showExample);
    const $text = createElement('div', {}, [$words, $example]);
    return createElement('div', { className: 'option' }, [$text, $enabled]);
  }

  #enabledSwitch(rule, onSwitch) {
    const title = Language.text('rule.enabled');
    const $enabled = createElement('input', { type: 'checkbox', checked: isEnabled(rule), title });
    $enabled.setAttribute('role', 'switch');
    $enabled.setAttribute('aria-label', title);
    $enabled.addEventListener('change', () => {
      rule.enabled = $enabled.checked;
      onSwitch();
      this.#onChange();
    });
    return $enabled;
  }

  static #whereKey(hasPrefix, hasUser) {
    if(hasPrefix && hasUser) return 'rule.where.both';
    if(hasPrefix) return 'rule.where.prefix';
    return hasUser ? 'rule.where.user' : 'rule.where.all';
  }
  //#endregion

  //#region [ Fields ]
  #word(key, className = '') {
    return createElement('span', { className, textContent: Language.text(key) });
  }

  #removeButton(key, onClick) {
    const label = Language.text(key);
    const $button = createElement('button', { type: 'button', className: 'remove', title: label });
    $button.setAttribute('aria-label', label);
    $button.innerHTML = REMOVE_ICON;
    $button.addEventListener('click', onClick);
    return $button;
  }

  /** @param {{value: string, label: string}[]} options */
  #select(options, value, onPick) {
    const $options = options.map(option => {
      return createElement('option', { value: option.value, textContent: option.label });
    });
    const $select = createElement('select', {}, $options);
    $select.value = value;
    $select.addEventListener('change', () => {
      onPick($select.value);
      this.#onChange();
    });
    return $select;
  }

  #optionsOf(texts) {
    return Object.entries(texts).map(([value, key]) => ({ value, label: Language.text(key) }));
  }

  #textField(value, maxLength, onInput) {
    const $input = createElement('input', { type: 'text', value, maxLength, spellcheck: false });
    $input.autocomplete = 'off';
    $input.addEventListener('input', () => {
      onInput($input.value);
      this.#onChange();
    });
    return $input;
  }

  #joinField(check) {
    return this.#select(this.#optionsOf(JOIN_TEXTS), check.join, join => {
      check.join = join;
    });
  }

  /** The comparisons of a check. Only all the dice of a trigger can have the same value. */
  #signOptions(which, kind) {
    const hasSame = kind === 'trigger' && which === 'all';
    const signs = Object.keys(COMPARE);
    const ops = hasSame ? [...signs, 'same'] : signs;
    return ops.map(op => {
      return { value: op, label: op in OP_TEXTS ? Language.text(OP_TEXTS[op]) : op };
    });
  }

  /** The fields of a check. `kind`: trigger or color, which start in their own way. */
  #checkFields(test, kind) {
    const isNumber = typeof test.value === 'number';
    const isFirst = test.join === undefined;
    const whichOptions = this.#optionsOf(WHICH_TEXTS[kind]).filter(({ value }) => {
      return isFirst || hasCheck({ which: value });
    });
    const types = DAE.Dice.DEFAULT_SET.map(sides => ({ value: sides, label: `D${sides}` }));
    const dice = [{ value: '*', label: 'D*' }, ...types];
    const valueTexts = VALUE_TEXTS[test.which] ?? VALUE_TEXTS.dice;
    const $which = this.#select(whichOptions, test.which, which => {
      const newTexts = VALUE_TEXTS[which] ?? VALUE_TEXTS.dice;
      const hasNumber = typeof test.value === 'number';
      const isKept = hasNumber || (test.value in newTexts && test.of !== 'own');
      const hasNewSigns = kind === 'trigger' && [which, test.which].includes('all');
      const hasNewChecks = hasCheck({ which }) !== hasCheck(test);
      const hasNewFields = newTexts !== valueTexts || hasNewChecks;
      test.which = which;
      if(test.op === 'same') test.op = '==';
      if(newTexts !== valueTexts && !isKept) {
        test.value = Number($number.value);
        delete test.of;
      }
      if(hasNewFields || hasNewSigns) this.show();
      else showNeeded();
    });
    const $die = this.#select(dice, test.die, die => {
      test.die = die === '*' ? die : Number(die);
    });
    const isDice = valueTexts === VALUE_TEXTS.dice;
    const $verb = createElement('span', {});
    const $sign = this.#select(this.#signOptions(test.which, kind), test.op, op => {
      test.op = op;
      showNeeded();
    });
    const $number = this.#numberField(test);
    const $typed = this.#typedField(test);
    const $of = this.#word('rule.of');
    const diceSources = this.#optionsOf(SOURCE_TEXTS);
    const isResult = test.which === 'result';
    const ownSource = isResult ? [] : this.#optionsOf({ own: 'rule.source.own' });
    const pickSource = source => {
      const isType = !Number.isNaN(Number(source));
      test.of = isType ? Number(source) : source;
      showNeeded();
    };
    const sourceField = (value, options) => {
      const source = test.value === value ? test.of : options[0].value;
      return this.#select(options, source, pickSource);
    };
    const sourceFields = {
      value: sourceField('value', diceSources),
      max  : sourceField('max', [...ownSource, ...diceSources]),
      type : sourceField('type', [...types, ...diceSources]),
    };
    const valueOptions = this.#optionsOf(valueTexts);
    const $value = this.#select(valueOptions, isNumber ? 'number' : test.value, value => {
      test.value = value === 'number' ? Number($number.value) : value;
      if(value in sourceFields) {
        pickSource(sourceFields[value].value);
        return;
      }
      delete test.of;
      showNeeded();
    });
    const showNeeded = () => {
      const isCount = test.which === 'count';
      const isTypedText = test.which === 'typed';
      const hasSign = hasCheck(test) && !isTypedText;
      const hasValue = hasSign && !(test.op in OP_TEXTS);
      const diceVerb = test.op === 'same' ? 'rule.have' : 'rule.rolls';
      $verb.textContent = Language.text(isDice ? diceVerb : 'rule.is');
      $typed.hidden = !isTypedText;
      $die.hidden = !hasSign || isResult;
      $verb.hidden = !hasSign || kind !== 'trigger';
      $sign.hidden = !hasSign;
      $value.hidden = !hasValue || isCount;
      $number.hidden = !hasValue || typeof test.value !== 'number';
      for(const [value, $source] of Object.entries(sourceFields)) {
        $source.hidden = !hasValue || test.value !== value;
      }
      $of.hidden = !hasValue || typeof (test.of ?? 0) === 'number';
    };
    showNeeded();
    const sources = Object.values(sourceFields);
    return [$which, $typed, $die, $verb, $sign, $value, $number, $of, ...sources];
  }

  #typedField(test) {
    const $typed = this.#textField(test.text ?? '', RulesEditor.#MAX_TYPED, text => {
      test.text = text;
    });
    $typed.className = 'typed';
    $typed.placeholder = Language.text('rule.typed.example');
    return $typed;
  }

  #numberField(test) {
    const value = typeof test.value === 'number' ? test.value : 1;
    const limits = test.which === 'result' ? { min: -9999, max: 9999 } : { min: 0, max: 100 };
    const $number = createElement('input', { type: 'number', ...limits, value });
    $number.addEventListener('input', () => {
      test.value = Number($number.value);
      this.#onChange();
    });
    return $number;
  }

  /** A color picker and its code, which can be typed too. */
  #colorFields(command) {
    const $picker = createElement('input', { type: 'color', value: command.color });
    const $code = this.#textField(command.color, 7, code => {
      const isColor = /^#[0-9a-f]{6}$/i.test(code);
      $code.classList.toggle('wrong', !isColor);
      if(!isColor) return;
      command.color = code;
      $picker.value = code;
    });
    $code.className = 'code';
    $picker.addEventListener('input', () => {
      command.color = $picker.value.toUpperCase();
      $code.value = command.color;
      $code.classList.remove('wrong');
      this.#onChange();
    });
    return [$picker, $code];
  }

  #formulaField(command) {
    const $formula = this.#textField(command.formula, RulesEditor.#MAX_FORMULA, formula => {
      command.formula = formula;
      $formula.classList.toggle('wrong', !isFormula(formula));
    });
    $formula.className = isFormula(command.formula) ? 'formula' : 'formula wrong';
    return $formula;
  }

  #sayField(command) {
    const $say = this.#textField(command.text, RulesEditor.#MAX_SAY, text => {
      command.text = text;
    });
    $say.className = 'say';
    $say.placeholder = Language.text('rule.say.example');
    return $say;
  }
  //#endregion
}
