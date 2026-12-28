/** The dice bot: reads the channel with the bot's token and answers through the webhook. */
class Bot {
  static #INVITE_URL = 'https://discord.com/oauth2/authorize?scope=bot&permissions=1024';   // see the channels
  static #OFF = { status: 'off', message: 'Desligado', invite: null };

  /** Called with each new state. status: off, connecting, online or error. */
  onChange = () => {};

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
      if(settings.token === '') throw new Error('Falta o token');
      this.#command = new Command(settings.command);
      const webhook = new Webhook(settings.webhook, this.#clock);
      this.#webhook = webhook;
      this.#show('connecting', 'Conectando...');
      await webhook.load();
      const wasStopped = this.#webhook !== webhook;
      if(!wasStopped) this.#connect(settings.token);
    }
    catch(error) {
      const isOffline = error instanceof TypeError;
      this.#show('error', isOffline ? 'Sem conexão com o Discord' : error.message);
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

  //#region [ Discord ]
  #connect(token) {
    this.#gateway = new Gateway(token, this.#clock);
    this.#gateway.onReady = ready => this.#ready(ready);
    this.#gateway.onMessage = message => this.#answer(message);
    this.#gateway.onFatal = reason => this.#show('error', reason);
    this.#gateway.onOffline = (reason, seconds) => {
      this.#show('connecting', `Sem conexão (${reason}), tentando de novo em ${seconds} s`);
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
    this.#show('online', `Online como ${user.username}`);
  }

  async #answer(message) {
    const isOwn = message.webhook_id === this.#webhook.id;
    if(isOwn || message.channel_id !== this.#webhook.channel) return;
    const text = this.#command.answer(message.content);
    if(text === null) return;
    try {
      await this.#webhook.post(`${Bot.#quote(message)}\n${text}`, this.#author);
    }
    catch(error) {
      this.#show('online', `Online, mas não consegui responder: ${error.message}`);
    }
  }

  /** Webhooks can't reply: a small line with who rolled and a link to that message instead. */
  static #quote({ id, guild_id, channel_id, author, content }) {
    const link = `https://discord.com/channels/${guild_id}/${channel_id}/${id}`;
    return `-# ↪ <@${author.id}>: [${Bot.#plain(content)}](<${link}>)`;
  }

  /** The text in one line and with no formatting. Brackets go, because they would end the link. */
  static #plain(content) {
    const line = content.trim().replace(/\s+/g, ' ');
    const noBrackets = line.replace(/[[\]]/g, '');
    return noBrackets.replace(/[\\*_~|`<]/g, '\\$&');
  }
  //#endregion
}
