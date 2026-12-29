/** Texts in English. The ones of the page and of the guide can have HTML tags. */
Language.TEXTS.en = {
  //#region [ Page ]
  'page.about'   : 'Discord bot that rolls dice. It works while this page is open.',
  'page.language': 'Change the language to Portuguese',
  'tab.bot'      : 'Bot',
  'tab.advanced' : 'Advanced config',
  'tab.test'     : 'Test',

  'option.colors'     : 'Color the highest and lowest rolls',
  'option.colors.hint': 'Green when a die rolls its highest value and red when it rolls 1.'
    + ' Discord shows the colors only on computers.',
  'option.notes'      : 'Text after the result',
  'option.notes.hint' : 'What comes after the roll, in the same line, goes next to the result:'
    + ' "3d6 + 8 of fire" answers "= 20 of fire".',
  'option.sorted'     : 'Sort multiple rolls',
  'option.sorted.hint': '"5#3d6" rolls 3d6 five times, separately. The order is the one of the results.',
  'option.order.ascending' : 'Ascending',
  'option.order.descending': 'Descending',

  'test.message' : 'Message',
  'test.roll'    : 'Roll',
  'test.user'    : 'Who rolls',
  'test.user.any': 'anyone',
  'test.dice'    : 'Dice',
  'test.preview' : 'Preview',
  'test.none'    : 'The bot gives no answer to this message.',

  'rules.title': 'Rules',
  'rules.about': 'When the dice pass the test, the commands of the rule run.'
    + ' <b>Color</b> paints the dice, only on computers. <b>Mark</b> paints the side of the roll,'
    + ' on phones too. <b>Hide</b> covers the answer with a spoiler, without the colors of the dice.',
  'rules.add'  : 'New rule',

  'group.add'    : 'New group',
  'group.title'  : 'Group title',
  'group.unnamed': 'Untitled',
  'group.none'   : 'none',
  'group.close'  : 'Minimize the group',
  'group.remove' : 'Remove the group',

  'rule.when'    : 'When',
  'rule.rolls'   : 'rolls',
  'rule.have'    : 'have',
  'rule.is'      : 'is',
  'rule.result'  : 'the result',
  'removal.rule'    : 'Remove this rule?',
  'removal.group'   : 'Remove this group? Its rules stay, without a group.',
  'removal.cancel'  : 'Cancel',
  'removal.confirm' : 'Remove',
  'rule.remove'  : 'Remove the rule',
  'rule.add'     : 'Add:',
  'rule.command.remove': 'Remove the command',
  'rule.check.remove'  : 'Remove the check',
  'rule.join.and'  : 'and',
  'rule.join.or'   : 'or',
  'rule.color'   : 'Color',
  'rule.mark'    : 'Mark',
  'rule.hide'    : 'Hide',
  'rule.hide.what': 'the dice, the result and the texts',
  'rule.roll'    : 'Roll',
  'rule.roll.example': '1d6 of fire',
  'rule.say'     : 'Say',
  'rule.say.example': 'CRITICAL',

  'rule.which.any'     : 'any',
  'rule.which.all'     : 'all',
  'rule.which.first'   : 'the first',
  'rule.which.last'    : 'the last',
  'rule.which.count'   : 'the number of',
  'rule.which.typed'   : 'types exactly',
  'rule.typed.example' : 'fireball',
  'rule.trigger.always': 'anything is rolled',
  'rule.color.everything': 'everything',

  'rule.op.close'     : 'close to',
  'rule.by.close'     : 'by up to',
  'rule.op.far'       : 'far from',
  'rule.by.far'       : 'by more than',
  'rule.op.any'       : 'any value',
  'rule.op.same'      : 'the same value',
  'rule.value.number' : 'number',
  'rule.value.value'  : 'value',
  'rule.value.max'    : 'highest face',
  'rule.value.type'   : 'type',

  'rule.of'             : 'of the',
  'rule.source.own'     : 'die itself',
  'rule.source.first'   : 'first die',
  'rule.source.last'    : 'last die',
  'rule.source.highest' : 'highest die',
  'rule.source.lowest'  : 'lowest die',
  'rule.source.largest' : 'largest type',
  'rule.source.smallest': 'smallest type',

  'rule.prefix'     : 'Prefix',
  'rule.user'       : 'User',
  'rule.group'      : 'Group',

  'rule.enabled'    : 'Rule enabled',
  'rule.where.off'  : 'Disabled: it runs for no roll.',
  'rule.where.all'  : 'Runs for every roll, of any user.',
  'rule.where.user' : 'Runs only when {user} rolls.',
  'rule.where.both' : 'Runs only when {user} sends messages like: {message}',
  'rule.where.prefix': 'Runs only for messages like: {message}',

  'field.token'       : 'Token',
  'field.token.hint'  : 'Saved only in this browser. It is the password of the bot: keep it private.',
  'field.webhook'     : 'Webhook link',
  'field.webhook.hint': 'The bot reads and answers in the channel of this webhook.',
  'field.command'     : 'Command',
  'field.command.hint': 'Rolls the messages that start with this text.',
  'field.command.all' : 'Empty: rolls every message that is a formula with dice.',
  'field.command.slash': 'It can\'t start with /. Use another text, like !r.',
  'button.start': 'Save and start',
  'button.stop' : 'Stop',
  //#endregion

  //#region [ Status ]
  'status.off'       : 'Off',
  'status.connecting': 'Connecting...',
  'status.online'    : 'Online as {name}',
  'status.unanswered': 'Online, but I could not answer: {reason}',
  'status.retry'     : 'No connection ({reason}), trying again in {seconds} s',
  'status.noNetwork' : 'No connection to Discord',
  'status.otherTab'  : 'The bot is already open in another tab',

  'lost.error'   : 'connection error',
  'lost.silent'  : 'no answer',
  'lost.asked'   : 'Discord asked for it',
  'lost.session' : 'session refused',
  'lost.beat'    : 'connection lost',
  'lost.closed'  : 'connection closed, code {code}',

  'refused.token'  : 'Discord refused the token: copy it again on the Bot page',
  'refused.shard'  : 'Discord refused the connection: invalid shard',
  'refused.servers': 'Discord refused the connection: the bot is in too many servers',
  'refused.version': 'Discord refused the connection: this API version no longer works',
  'refused.intents': 'Discord refused the connection: invalid intents',
  'refused.content': 'Turn on "Message Content Intent" on the Bot page: '
    + 'without it the bot can\'t read the messages',

  'error.noToken'       : 'The token is missing',
  'error.slash'         : 'The command can\'t start with /',
  'error.webhookLink'   : 'This is not the link of a webhook',
  'error.webhookMissing': 'Discord did not find the webhook: copy the link again',
  'error.discord'       : 'Discord answered {status}',
  //#endregion

  //#region [ Answers ]
  'roll.failed': 'Could not roll: {reason}',
  'roll.count' : 'before the # goes a number from 1 to {max}',
  'roll.dice'  : 'the rolls together can have up to {max} dice',
  //#endregion

  //#region [ Guide ]
  'guide.title': 'Step by step',
  'guide.about': 'Steps 1 to 6 are only for the first time.',

  'guide.create.title': 'Create the bot',
  'guide.create.open' : 'Open <a href="https://discord.com/developers/applications?new_application=true"'
    + ' target="_blank" rel="noopener">new application</a> in the Discord portal, choose a name,'
    + ' accept the terms and click <b>Create</b>.',
  'guide.create.image': 'Create a new app window, with the name, the terms and the Create button',

  'guide.token.title' : 'Copy the token',
  'guide.token.open'  : 'Open the <a href="https://discord.com/developers/applications/select/bot"'
    + ' target="_blank" rel="noopener">Bot page</a>, choose your application and check that'
    + ' <b>Bot</b> is selected in the menu on the left.',
  'guide.token.copy'  : 'Under <b>Token</b>, click <b>Reset Token</b> and confirm. Copy the token,'
    + ' which is shown only once, and paste it in the <b>Token</b> field of this page.',
  'guide.token.note'  : 'Don\'t use the <b>Client Secret</b> of the <b>OAuth2</b> page: it is'
    + ' another key, and Discord refuses it.',
  'guide.token.intent': 'On the same page, turn on <b>Message Content Intent</b> and click'
    + ' <b>Save Changes</b>. Without it the bot can\'t read the messages.',

  'guide.webhook.title'     : 'Create the webhook',
  'guide.webhook.open'      : 'In Discord, click the gear of the channel (<b>Edit Channel</b>)'
    + ' and open <b>Integrations</b>.',
  'guide.webhook.gearImage' : 'List of channels with the Edit Channel gear marked',
  'guide.webhook.menuImage' : 'Channel menu with Integrations marked',
  'guide.webhook.create'    : 'Click <b>Create Webhook</b>.',
  'guide.webhook.newImage'  : 'Webhooks, with the Create Webhook button marked',
  'guide.webhook.copy'      : 'Open the new webhook, click <b>Copy Webhook URL</b>'
    + ' and paste it in the <b>Webhook link</b> field.',
  'guide.webhook.copyImage' : 'New webhook, with the Copy Webhook URL button marked',
  'guide.webhook.channel'   : 'The bot reads and answers in the channel of the webhook. To use'
    + ' another one, change the <b>Channel</b> of the webhook in Discord, save, and click'
    + ' <b>Save and start</b> on this page again.',
  'guide.webhook.private'   : 'Anyone with the webhook link can write in the channel:'
    + ' keep it private.',

  'guide.command.title': 'Choose how to roll',
  'guide.command.text' : 'In <b>Command</b>, use a text like <code>!r</code>, or leave it empty'
    + ' to roll every message that is a formula with dice.',

  'guide.start.title': 'Start',
  'guide.start.text' : 'Click <b>Save and start</b> and wait for <b>Online</b>.',

  'guide.invite.title': 'Add it to the server',
  'guide.invite.wait' : 'The invite link shows up here when the bot is online.',
  'guide.invite.link' : 'Open the invite link',
  'guide.invite.then' : ', choose the server and authorize.',
  'guide.invite.needs': 'You need the <b>Manage Server</b> permission. If the channel is'
    + ' private, add the bot in <b>Edit Channel &gt; Permissions</b>.',

  'guide.roll.title': 'Roll',
  'guide.roll.write': 'Write in the channel:',
  'guide.roll.next' : 'Next time, just open this page: the bot starts with what is saved.'
    + ' To stop it, close the page.',
  //#endregion
};
