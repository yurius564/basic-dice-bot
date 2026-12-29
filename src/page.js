/** The page: keeps the settings in localStorage, starts and stops the bot, and shows its state. */
const STORAGE_KEY = 'basic-dice-bot';
const LANGUAGE_KEY = 'basic-dice-bot-language';
const OPTIONS_KEY = 'basic-dice-bot-options';
const DEFAULTS = { token: '', command: '', webhook: '' };
const DEFAULT_OPTIONS = {
  colors: true,
  notes: false,
  sorted: false,
  order: 'ascending',
  rules: [],
  groups: [],
};
const FORMULA = '2d6+3';

const $language = document.getElementById('language');
const $languageFlag = document.getElementById('language-flag');
const $languageLabel = document.getElementById('language-label');
const $tabs = document.querySelectorAll('[data-tab]');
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
const $colors = document.getElementById('colors');
const $notes = document.getElementById('notes');
const $sorted = document.getElementById('sorted');
const $order = document.getElementById('order');
const $rules = document.getElementById('rules');
const $addRule = document.getElementById('add-rule');
const $addGroup = document.getElementById('add-group');
const $testForm = document.getElementById('test-form');
const $testCommand = document.getElementById('test-command');
const $testMessage = document.getElementById('test-message');
const $testUsers = document.getElementById('test-users');
const $testUser = document.getElementById('test-user');
const $testDice = document.getElementById('test-dice');
const $testTray = document.getElementById('test-tray');
const $testAnswer = document.getElementById('test-answer');
const $removal = document.getElementById('removal');
const $removalQuestion = document.getElementById('removal-question');
const $removalCancel = document.getElementById('removal-cancel');
const $removalConfirm = document.getElementById('removal-confirm');

const bot = new Bot(new Clock());
const rulesEditor = new RulesEditor($rules, {
  command: () => readSettings().command,
  onChange: changeOptions,
  askRemoval,
});
const preview = new Preview($testAnswer);
const diceTray = new DiceTray($testTray, answerTest);
let remove = null;   // what the dialog does when confirmed
let state = { status: 'off', message: new Phrase('status.off') };

//#region [ Language ]
function showLanguage() {
  const { code, label, flag } = Language.current;
  document.documentElement.lang = code;
  $languageFlag.src = flag;
  $languageLabel.textContent = label;
  $language.title = Language.text('page.language');
  for(const $element of document.querySelectorAll('[data-text]')) {
    $element.innerHTML = Language.text($element.dataset.text);
  }
  for(const $image of document.querySelectorAll('[data-alt]')) {
    $image.alt = Language.text($image.dataset.alt);
  }
  showHints();
  showState();
  rulesEditor.show();
  showTest();
}

function switchLanguage() {
  Language.next();
  localStorage.setItem(LANGUAGE_KEY, Language.current.code);
  showLanguage();
}
//#endregion

//#region [ Tabs ]
/** Shows the section with this id and hides the ones of the other tabs. */
function openTab(id) {
  for(const $tab of $tabs) {
    const isOpen = $tab.dataset.tab === id;
    $tab.setAttribute('aria-current', isOpen);
    document.getElementById($tab.dataset.tab).hidden = !isOpen;
  }
  if(id === 'test') showTest();
}
//#endregion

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

//#region [ Advanced config ]
function loadOptions() {
  const saved = localStorage.getItem(OPTIONS_KEY);
  const options = saved === null ? DEFAULT_OPTIONS : { ...DEFAULT_OPTIONS, ...JSON.parse(saved) };
  $colors.checked = options.colors;
  $notes.checked = options.notes;
  $sorted.checked = options.sorted;
  $order.value = options.order;
  $order.disabled = !options.sorted;
  rulesEditor.rules = [...options.rules];
  rulesEditor.groups = [...options.groups];
  bot.options = readOptions();
}

function readOptions() {
  return {
    colors: $colors.checked,
    notes: $notes.checked,
    sorted: $sorted.checked,
    order: $order.value,
    rules: rulesEditor.rules,
    groups: rulesEditor.groups,
  };
}

/** The options are saved and used at once, with no need to start the bot again. */
function changeOptions() {
  $order.disabled = !$sorted.checked;
  bot.options = readOptions();
  localStorage.setItem(OPTIONS_KEY, JSON.stringify(bot.options));
}

/** @param {string} question - the key of its text */
function askRemoval(question, onConfirm) {
  remove = onConfirm;
  $removalQuestion.textContent = Language.text(question);
  $removal.showModal();
}

function confirmRemoval() {
  $removal.close();
  remove();
}
//#endregion

//#region [ Test ]
/** The fields and the answer follow the other tabs. The dice stay the same. */
function showTest() {
  const { command } = readSettings();
  $testCommand.textContent = command;
  $testCommand.hidden = command === '';
  showTestUsers();
  answerTest();
}

function rollTest() {
  diceTray.clear();
  answerTest();
}

/** Only the rules for one person need to know who rolls. */
function showTestUsers() {
  const names = bot.options.rules.map(rule => bareName(rule.user ?? ''));
  const users = [...new Set(names)].filter(name => name !== '');
  const picked = $testUser.value;
  const $anyone = createElement('option', { value: '' }, [Language.text('test.user.any')]);
  const $users = users.map(name => createElement('option', { value: name }, [`@${name}`]));
  $testUser.replaceChildren($anyone, ...$users);
  $testUser.value = users.includes(picked) ? picked : '';
  $testUsers.hidden = users.length === 0;
}

/** Answers the message like the bot does, and shows it here and not in Discord. */
function answerTest() {
  const { command } = readSettings();
  const text = $testMessage.value.trim();
  const hasCommand = textAfter(text, command) !== null;
  const content = hasCommand ? text : `${command} ${text}`;
  const author = { id: '0', username: $testUser.value };
  const message = { id: '0', guild_id: '0', channel_id: '0', author, content };
  try {
    const answer = diceTray.use(rnd => {
      return new Command(command).answer(content, { ...bot.options, rnd }, namesOf(message));
    });
    $testDice.hidden = $testTray.childElementCount === 0;
    if(answer === null) preview.showText(Language.text('test.none'));
    else preview.show(Bot.replies(message, answer), author.username || 'User');
  }
  catch(error) {
    $testDice.hidden = true;
    preview.showText(String(error.phrase ?? error.message));
  }
}
//#endregion

//#region [ Hints ]
/** @returns {{key: string, wrong: boolean}} */
function webhookHint(webhook) {
  const isWrong = webhook !== '' && !Webhook.LINK.test(webhook);
  if(isWrong) return { key: 'error.webhookLink', wrong: true };
  return { key: 'field.webhook.hint', wrong: false };
}

/** @returns {{key: string, wrong: boolean}} */
function commandHint(command) {
  if(command === '') return { key: 'field.command.all', wrong: false };
  if(command.startsWith('/')) return { key: 'field.command.slash', wrong: true };
  return { key: 'field.command.hint', wrong: false };
}

function showHint($hint, hint) {
  $hint.textContent = Language.text(hint.key);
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
function showState() {
  const isOnline = state.status === 'online';
  const isRunning = isOnline || state.status === 'connecting';
  $status.textContent = state.message;
  $status.dataset.status = state.status;
  $stop.disabled = !isRunning;
  $inviteWait.hidden = isOnline;
  $inviteReady.hidden = !isOnline;
  if(isOnline) $invite.href = state.invite;
}

function changeState(newState) {
  state = newState;
  showState();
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
    changeState({ status: 'error', message: new Phrase('status.otherTab') });
    return;
  }
  const settings = readSettings();
  const isReady = settings.token !== '' && settings.webhook !== '';
  if(isReady) bot.start(settings);
}
//#endregion

bot.onChange = changeState;
$language.addEventListener('click', switchLanguage);
for(const $tab of $tabs) {
  $tab.addEventListener('click', () => openTab($tab.dataset.tab));
}
$settings.addEventListener('input', showHints);
$command.addEventListener('input', () => rulesEditor.show());
$settings.addEventListener('submit', event => {
  event.preventDefault();
  saveSettings();
  bot.start(readSettings());
});
$stop.addEventListener('click', () => bot.stop());
$colors.addEventListener('change', changeOptions);
$notes.addEventListener('change', changeOptions);
$sorted.addEventListener('change', changeOptions);
$order.addEventListener('change', changeOptions);
$addRule.addEventListener('click', () => rulesEditor.add());
$addGroup.addEventListener('click', () => rulesEditor.addGroup());
$testForm.addEventListener('submit', event => {
  event.preventDefault();
  rollTest();
});
$testUser.addEventListener('change', answerTest);
$removalCancel.addEventListener('click', () => $removal.close());
$removalConfirm.addEventListener('click', confirmRemoval);

Language.choose(localStorage.getItem(LANGUAGE_KEY));
loadSettings();
loadOptions();
$testMessage.value = FORMULA;
showLanguage();
openTab('bot');
open();
