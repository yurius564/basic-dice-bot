/** Shows the messages of an answer like Discord does on a computer. */
class Preview {
  static #TAGS = {
    bold     : 'strong',
    italic   : 'em',
    underline: 'u',
    strike   : 's',
    code     : 'code',
  };

  #$messages;

  /** @param {HTMLElement} $messages - where they go */
  constructor($messages) {
    this.#$messages = $messages;
  }

  /**
   * @param {{content: string, embeds: object[]}[]} replies - as they go to Discord, see Bot.replies
   * @param {string} user - the name for the mention of who rolled
   */
  show(replies, user) {
    const $replies = replies.map(({ content = '', embeds = [] }) => {
      const $content = this.#nodes(content, user);
      const $embeds = embeds.map(embed => this.#embed(embed, user));
      return createElement('div', { className: 'reply' }, [...$content, ...$embeds]);
    });
    this.#$messages.replaceChildren(...$replies);
  }

  showText(text) {
    this.#$messages.replaceChildren(createElement('p', { className: 'none', textContent: text }));
  }

  #embed({ description, color }, user) {
    const $embed = createElement('div', { className: 'embed' }, this.#nodes(description, user));
    if(color !== undefined) {
      $embed.style.borderLeftColor = `#${color.toString(16).padStart(6, '0')}`;
    }
    return $embed;
  }

  #nodes(text, user) {
    return readMarkdown(text).map(node => this.#node(node, user));
  }

  #node({ type, text, parts, children = [] }, user) {
    if(type === 'text') return text;
    if(type === 'block') return createElement('pre', {}, parts.map(Preview.#part));
    const tag = Preview.#TAGS[type] ?? 'span';
    const $node = createElement(tag, { className: type });
    if(type === 'mention') $node.append(`@${user}`);
    else if(type === 'code') $node.append(text);
    else $node.append(...children.map(node => this.#node(node, user)));
    if(type === 'spoiler') Preview.#cover($node);
    return $node;
  }

  static #part({ text, color }) {
    if(color === null) return text;
    const $part = createElement('strong', { textContent: text });
    $part.style.color = color;
    return $part;
  }

  /** A spoiler opens with a click, and closes with another one. */
  static #cover($spoiler) {
    const open = () => $spoiler.classList.toggle('open');
    $spoiler.tabIndex = 0;
    $spoiler.setAttribute('role', 'button');
    $spoiler.addEventListener('click', open);
    $spoiler.addEventListener('keydown', event => {
      if(event.key === 'Enter') open();
    });
  }
}
