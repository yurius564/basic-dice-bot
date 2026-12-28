/** The dice bot: reads the channel with the bot's token and answers through the webhook. */
class Bot {
  static #INVITE_URL = 'https://discord.com/oauth2/authorize?scope=bot&permissions=1024';   // see the channels
  static #MAX_EMBEDS = 10;   // in a message
  static #OFF = { status: 'off', message: new Phrase('status.off'), invite: null };

  /** Called with each new state. status: off, connecting, online or error. message: a Phrase. */
  onChange = () => {};

  /** Colors, notes, order and rules, see Command.answer. They can change while the bot runs. */
  options = {};

  #clock;
  #gateway = null;
  #webhook = null;
  #command = null;
  #author = null;
  #invite = null;

  constructor(clock) {
    this.#clock = clock;
  }

  /** @param {{token: string, command: string, webhook: string}} settings */
  async start(settings) {
    this.stop();
    try {
      if(settings.token === '') throw new UserError('error.noToken');
      this.#command = new Command(settings.command);
      const webhook = new Webhook(settings.webhook, this.#clock);
      this.#webhook = webhook;
      this.#show('connecting', new Phrase('status.connecting'));
      await webhook.load();
      const wasStopped = this.#webhook !== webhook;
      if(!wasStopped) this.#connect(settings.token);
    }
    catch(error) {
      const isOffline = error instanceof TypeError;
      this.#show('error', isOffline ? new Phrase('status.noNetwork') : Bot.#reason(error));
    }
  }

  stop() {
    this.#gateway?.close();
    this.#gateway = null;
    this.#webhook = null;
    this.onChange(Bot.#OFF);
  }

  #show(status, message) {
    this.onChange({ status, message, invite: this.#invite });
  }

  /** The text of a known mistake, or whatever the browser says about the others. */
  static #reason(error) {
    return error.phrase ?? error.message;
  }

  //#region [ Discord ]
  #connect(token) {
    this.#gateway = new Gateway(token, this.#clock);
    this.#gateway.onReady = ready => this.#ready(ready);
    this.#gateway.onMessage = message => this.#answer(message);
    this.#gateway.onFatal = reason => this.#show('error', reason);
    this.#gateway.onOffline = (reason, seconds) => {
      this.#show('connecting', new Phrase('status.retry', { reason, seconds }));
    };
    this.#gateway.connect();
  }

  #ready({ user, application }) {
    const hasAvatar = Boolean(user.avatar);
    this.#author = {
      name: user.username,
      avatar: hasAvatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png` : null,
    };
    this.#invite = `${Bot.#INVITE_URL}&client_id=${application.id}`;
    this.#show('online', new Phrase('status.online', { name: user.username }));
  }

  async #answer(message) {
    const isOwn = message.webhook_id === this.#webhook.id;
    if(isOwn || message.channel_id !== this.#webhook.channel) return;
    const answer = this.#command.answer(message.content, this.options, namesOf(message));
    if(answer === null) return;
    try {
      for(const reply of Bot.#replies(message, answer)) {
        await this.#webhook.post(reply, this.#author);
      }
    }
    catch(error) {
      const reason = Bot.#reason(error);
      this.#show('online', new Phrase('status.unanswered', { reason }));
    }
  }

  /**
   * Only an embed can have a colored side, so with a mark each block goes inside one. The ones
   * that don't fit in the first message go in the next.
   */
  static #replies(message, { blocks, hidden }) {
    const quote = Bot.#quote(message, hidden);
    const isMarked = blocks.some(({ mark }) => mark !== null);
    if(!isMarked) return [{ content: `${quote}\n${blocks[0].text}` }];
    const embeds = blocks.map(Bot.#embed);
    const replies = [{ content: quote, embeds: embeds.splice(0, Bot.#MAX_EMBEDS) }];
    while(embeds.length > 0) replies.push({ embeds: embeds.splice(0, Bot.#MAX_EMBEDS) });
    return replies;
  }

  static #embed({ text, mark }) {
    if(mark === null) return { description: text };
    return { description: text, color: parseInt(mark.slice(1), 16) };
  }

  /**
   * Webhooks can't reply: a small line with who rolled and a link to that message instead.
   * The message can have words of the answer, so a hidden one has it in a spoiler.
   */
  static #quote({ id, guild_id, channel_id, author, content }, hidden) {
    const link = `https://discord.com/channels/${guild_id}/${channel_id}/${id}`;
    const quoted = `[${Bot.#plain(content)}](<${link}>)`;
    return `-# ↪ <@${author.id}>: ${hidden ? `||${quoted}||` : quoted}`;
  }

  /** The text in one line and with no formatting. Brackets go, because they would end the link. */
  static #plain(content) {
    const line = content.trim().replace(/\s+/g, ' ');
    const noBrackets = line.replace(/[[\]]/g, '');
    return noBrackets.replace(/[\\*_~|`<]/g, '\\$&');
  }
  //#endregion
}
