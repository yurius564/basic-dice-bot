/** The page: keeps the settings in localStorage, starts and stops the bot, and shows its state. */
const STORAGE_KEY = 'basic-dice-bot';
const DEFAULTS = { token: '', command: '', webhook: '' };
const FORMULA = '2d6+3';

const $settings = document.getElementById('settings');
const $status = document.getElementById('status');
const $token = document.getElementById('token');
const $webhook = document.getElementById('webhook');
const $webhookHint = document.getElementById('webhook-hint');
const $command = document.getElementById('command');
const $commandHint = document.getElementById('command-hint');
const $start = document.getElementById('start');
const $stop = document.getElementById('stop');
const $inviteWait = document.getElementById('invite-wait');
const $inviteReady = document.getElementById('invite-ready');
const $invite = document.getElementById('invite');
const $example = document.getElementById('example');

const bot = new Bot(new Clock());

//#region [ Settings ]
function loadSettings() {
  const saved = localStorage.getItem(STORAGE_KEY);
  const settings = saved === null ? DEFAULTS : { ...DEFAULTS, ...JSON.parse(saved) };
  $token.value = settings.token;
  $webhook.value = settings.webhook;
  $command.value = settings.command;
}

function readSettings() {
  return {
    token: $token.value.trim(),
    webhook: $webhook.value.trim(),
    command: $command.value.trim(),
  };
}

function saveSettings() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(readSettings()));
}
//#endregion

//#region [ Hints ]
/** @returns {{text: string, wrong: boolean}} */
function webhookHint(webhook) {
  const isWrong = webhook !== '' && !Webhook.LINK.test(webhook);
  if(isWrong) return { text: 'Isto não é o link de um webhook.', wrong: true };
  return { text: 'O bot lê e responde no canal deste webhook.', wrong: false };
}

/** @returns {{text: string, wrong: boolean}} */
function commandHint(command) {
  if(command === '') {
    return { text: 'Vazio: rola toda mensagem que for uma fórmula com dados.', wrong: false };
  }
  if(command.startsWith('/')) {
    return { text: 'Não pode começar com /. Use outro texto, como !r.', wrong: true };
  }
  return { text: 'Rola as mensagens que começam com este texto.', wrong: false };
}

function showHint($hint, hint) {
  $hint.textContent = hint.text;
  $hint.classList.toggle('wrong', hint.wrong);
}

function showHints() {
  const { webhook, command } = readSettings();
  showHint($webhookHint, webhookHint(webhook));
  showHint($commandHint, commandHint(command));
  $example.textContent = `${command} ${FORMULA}`.trim();
}
//#endregion

//#region [ Bot ]
function showState(state) {
  const isOnline = state.status === 'online';
  const isRunning = isOnline || state.status === 'connecting';
  $status.textContent = state.message;
  $status.dataset.status = state.status;
  $stop.disabled = !isRunning;
  $inviteWait.hidden = isOnline;
  $inviteReady.hidden = !isOnline;
  if(isOnline) $invite.href = state.invite;
}

/** Two tabs would answer everything twice: true only for the first one, until it closes. */
function claimBot() {
  const untilTheTabCloses = new Promise(() => {});
  return new Promise(resolve => {
    navigator.locks.request(STORAGE_KEY, { ifAvailable: true }, lock => {
      const isFirst = lock !== null;
      resolve(isFirst);
      if(isFirst) return untilTheTabCloses;
    });
  });
}

/** Starts by itself when everything is saved. */
async function open() {
  const isFirst = await claimBot();
  if(!isFirst) {
    $start.disabled = true;
    showState({ status: 'error', message: 'O bot já está aberto em outra aba' });
    return;
  }
  const settings = readSettings();
  const isReady = settings.token !== '' && settings.webhook !== '';
  if(isReady) bot.start(settings);
}
//#endregion

bot.onChange = showState;
$settings.addEventListener('input', showHints);
$settings.addEventListener('submit', event => {
  event.preventDefault();
  saveSettings();
  bot.start(readSettings());
});
$stop.addEventListener('click', () => bot.stop());

loadSettings();
showHints();
open();
