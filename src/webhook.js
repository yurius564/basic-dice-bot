/** Posts in one channel. The link of a webhook is all it needs: there is no login. */
class Webhook {
  static LINK = /^https:\/\/[\w.]*discord(?:app)?\.com\/api\/.*webhooks\/(\d+)\/([\w-]+)$/;
  static #TOO_MANY_REQUESTS = 429;

  id;
  channel = null;

  #url;
  #clock;

  constructor(link, clock) {
    const parts = link.match(Webhook.LINK);
    if(parts === null) throw new UserError('error.webhookLink');
    const [, id, token] = parts;
    this.id = id;
    this.#url = `https://discord.com/api/v10/webhooks/${id}/${token}`;
    this.#clock = clock;
  }

  /** Finds out which channel the webhook belongs to. */
  async load() {
    const response = await fetch(this.#url);
    if(!response.ok) throw new UserError('error.webhookMissing');
    const webhook = await response.json();
    this.channel = webhook.channel_id;
  }

  /**
   * @param {{content: string, embeds?: object[]}} answer
   * @param {{name: string, avatar: string|null}} author - who the message appears to be from
   */
  async post(answer, author) {
    const message = {
      ...answer,
      username: author.name,
      avatar_url: author.avatar,
      allowed_mentions: { parse: [] },
    };
    let response = await this.#send(message);
    if(response.status === Webhook.#TOO_MANY_REQUESTS) {
      const { retry_after } = await response.json();
      await new Promise(resolve => this.#clock.after(retry_after * 1000, resolve));
      response = await this.#send(message);
    }
    if(!response.ok) throw new UserError('error.discord', { status: response.status });
  }

  #send(message) {
    return fetch(this.#url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
    });
  }
}
