/** Discord gateway connection: logs in, keeps the connection alive and reconnects when it drops. */
const GATEWAY_URL = 'wss://gateway.discord.gg/?v=10&encoding=json';

/** What Discord should send: the messages of the servers, with their text. */
const INTENT = {
  GUILD_MESSAGES : 512,
  MESSAGE_CONTENT: 32768,
};

const OP = {
  EVENT          : 0,
  HEARTBEAT      : 1,
  IDENTIFY       : 2,
  RECONNECT      : 7,
  INVALID_SESSION: 9,
  HELLO          : 10,
  HEARTBEAT_ACK  : 11,
};

/** Close codes that reconnecting can't fix. */
const FATAL = {
  4004: 'O Discord recusou o token: copie de novo na página Bot',
  4010: 'O Discord recusou a conexão: shard inválido',
  4011: 'O Discord recusou a conexão: o bot está em servidores demais',
  4012: 'O Discord recusou a conexão: esta versão da API não funciona mais',
  4013: 'O Discord recusou a conexão: intents inválidos',
  4014: 'Ligue o "Message Content Intent" na página Bot: sem ele o bot não consegue ler as mensagens',
};

class Gateway {
  static HELLO_TIMEOUT = 20000;   // ms, to give up on a connection that says nothing
  static MIN_RETRY     = 5000;    // ms, first wait before reconnecting
  static MAX_RETRY     = 60000;   // ms, the wait doubles up to this

  onReady = () => {};
  onMessage = () => {};
  onOffline = () => {};
  onFatal = () => {};

  #token;
  #clock;
  #socket = null;
  #sequence = null;
  #acknowledged = true;
  #retry = Gateway.MIN_RETRY;
  #retryTimer = null;
  #helloTimer = null;
  #beatTimer = null;
  #beatInterval = 0;

  /** @param {Clock} clock - its timers */
  constructor(token, clock) {
    this.#token = token;
    this.#clock = clock;
  }

  connect() {
    this.#sequence = null;
    this.#acknowledged = true;
    this.#socket = new WebSocket(GATEWAY_URL);
    this.#socket.onmessage = event => this.#receive(JSON.parse(event.data));
    this.#socket.onclose = event => this.#closed(event.code);
    this.#socket.onerror = () => this.#reconnect('erro de conexão');
    const giveUp = () => this.#reconnect('sem resposta');
    this.#helloTimer = this.#clock.after(Gateway.HELLO_TIMEOUT, giveUp);
  }

  /** Ends the connection for good. */
  close() {
    this.#clock.cancel(this.#retryTimer);
    this.#drop();
  }

  //#region [ Messages ]
  #receive(message) {
    if(message.s) this.#sequence = message.s;
    switch(message.op) {
      case OP.HELLO:
        this.#clock.cancel(this.#helloTimer);
        this.#startHeartbeat(message.d.heartbeat_interval);
        this.#identify();
        break;
      case OP.EVENT:
        this.#event(message.t, message.d);
        break;
      case OP.HEARTBEAT:
        this.#sendHeartbeat();
        break;
      case OP.HEARTBEAT_ACK:
        this.#acknowledged = true;
        break;
      case OP.RECONNECT:
        this.#reconnect('o Discord pediu');
        break;
      case OP.INVALID_SESSION:
        this.#reconnect('sessão recusada');
        break;
    }
  }

  #event(name, data) {
    if(name === 'READY') {
      this.#retry = Gateway.MIN_RETRY;
      this.onReady(data);
    }
    if(name === 'MESSAGE_CREATE') this.onMessage(data);
  }

  #send(op, d) {
    this.#socket.send(JSON.stringify({ op, d }));
  }

  #identify() {
    this.#send(OP.IDENTIFY, {
      token: this.#token,
      intents: INTENT.GUILD_MESSAGES + INTENT.MESSAGE_CONTENT,
      properties: { os: 'browser', browser: 'dice-bot', device: 'dice-bot' },
    });
  }
  //#endregion

  //#region [ Heartbeat ]
  /** Discord wants the first beat at a random moment of the interval, then one per interval. */
  #startHeartbeat(interval) {
    this.#beatInterval = interval;
    this.#scheduleBeat(interval * Math.random());
  }

  #scheduleBeat(wait) {
    this.#beatTimer = this.#clock.after(wait, () => this.#beat());
  }

  /** A beat that was never acknowledged means the connection is dead, even if it looks open. */
  #beat() {
    if(!this.#acknowledged) {
      this.#reconnect('conexão perdida');
      return;
    }
    this.#acknowledged = false;
    this.#sendHeartbeat();
    this.#scheduleBeat(this.#beatInterval);
  }

  #sendHeartbeat() {
    this.#send(OP.HEARTBEAT, this.#sequence);
  }
  //#endregion

  //#region [ Reconnect ]
  #closed(code) {
    const reason = FATAL[code];
    if(!reason) {
      this.#reconnect(`conexão fechada, código ${code}`);
      return;
    }
    this.#drop();
    this.onFatal(reason);
  }

  /** Starts a new session: a missed command expires in 3 seconds, so there is nothing to resume. */
  #reconnect(reason) {
    this.#drop();
    this.onOffline(reason, this.#retry / 1000);
    this.#retryTimer = this.#clock.after(this.#retry, () => this.connect());
    this.#retry = Math.min(this.#retry * 2, Gateway.MAX_RETRY);
  }

  /** Lets go of the socket without waiting for it to close. */
  #drop() {
    this.#clock.cancel(this.#helloTimer);
    this.#clock.cancel(this.#beatTimer);
    this.#socket.onmessage = null;
    this.#socket.onclose = null;
    this.#socket.onerror = null;
    this.#socket.close();
  }
  //#endregion
}
