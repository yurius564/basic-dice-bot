/** Timers that stay on time in a background tab, where the browser slows down the normal ones. */
class Clock {
  static #WORKER_SOURCE = `
    const timers = {};
    onmessage = event => {
      const { id, wait } = event.data;
      clearTimeout(timers[id]);
      if(wait !== null) timers[id] = setTimeout(() => postMessage(id), wait);
    };
  `;

  #worker;
  #callbacks = new Map();
  #lastId = 0;

  constructor() {
    const source = new Blob([Clock.#WORKER_SOURCE], { type: 'text/javascript' });
    this.#worker = new Worker(URL.createObjectURL(source));
    this.#worker.onmessage = event => this.#ring(event.data);
  }

  /** Calls back after `wait` ms. Returns the id to cancel it. */
  after(wait, callback) {
    this.#lastId += 1;
    this.#callbacks.set(this.#lastId, callback);
    this.#worker.postMessage({ id: this.#lastId, wait });
    return this.#lastId;
  }

  cancel(id) {
    this.#callbacks.delete(id);
    this.#worker.postMessage({ id, wait: null });
  }

  #ring(id) {
    const callback = this.#callbacks.get(id);
    this.#callbacks.delete(id);
    callback?.();
  }
}
