/**
 * The dice of a test, each one in a field. They come again with the same values until they are
 * cleared, and any of them can be changed by hand.
 */
class DiceTray {
  static #MAX_SHOWN = 100;

  #$tray;
  #onChange;
  #random = DAE.Dice.random();
  #dice = [];   // of the last roll, in the order they were thrown: { sides, value, isFirst }

  /**
   * @param {HTMLElement} $tray - where the fields go
   * @param {() => void} onChange - after a die is changed by hand
   */
  constructor($tray, onChange) {
    this.#$tray = $tray;
    this.#onChange = onChange;
  }

  /** The next roll is random. */
  clear() {
    this.#dice = [];
  }

  /**
   * Rolls with the dice of the tray, and with random ones for the types that it doesn't have.
   * @param {(rnd: (sides: number, isFirst: boolean) => number) => T} roll - see rollFormula
   * @returns {T} what `roll` gives
   * @template T
   */
  use(roll) {
    const kept = this.#dice;
    const thrown = [];
    const result = roll((sides, isFirst) => {
      const last = kept[thrown.length];
      const isSame = last?.sides === sides;
      const value = isSame ? last.value : 1 + Math.floor(this.#random() * sides);
      thrown.push({ sides, value, isFirst });
      return (value - 0.5) / sides;
    });
    this.#dice = thrown;
    this.#show();
    return result;
  }

  /** The dice in groups, like the ones between brackets in the answer. */
  #show() {
    const $groups = [];
    for(const [place, die] of this.#dice.slice(0, DiceTray.#MAX_SHOWN).entries()) {
      if(die.isFirst) $groups.push(createElement('div', { className: 'dice' }));
      $groups.at(-1).append(this.#field(die, place));
    }
    const hidden = this.#dice.length - DiceTray.#MAX_SHOWN;
    if(hidden > 0) $groups.push(`+${hidden}`);
    this.#$tray.replaceChildren(...$groups);
  }

  #field(die, place) {
    const values = Array.from({ length: die.sides }, (_, index) => index + 1);
    const $options = values.map(value => createElement('option', { value, textContent: value }));
    const $select = createElement('select', {}, $options);
    $select.value = die.value;
    $select.addEventListener('change', () => {
      die.value = Number($select.value);
      this.#onChange();
      this.#focus(place);
    });
    return createElement('label', {}, [`D${die.sides}`, $select]);
  }

  /** The fields are new after a change, so the one in use gets the focus back. */
  #focus(place) {
    this.#$tray.querySelectorAll('select')[place]?.focus();
  }
}
