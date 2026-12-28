# Basic Dice Bot
Discord bot that rolls dice formulas. It runs in a web page and works while the page is open. Nothing to install.

## Setup
Open `index.html` in the browser and follow the steps on the page, in Portuguese. The next time, it starts with the saved settings.

The bot reads the channel with its token and answers through a webhook of the channel.

## Settings
On the page, saved in the browser's localStorage.

| Setting | Value | Meaning |
|---|---|---|
| Token | | the bot's password, from its [Bot page](https://discord.com/developers/applications/select/bot). Keep it private |
| Link do webhook | | the webhook of the channel (Edit Channel > Integrations > Webhooks). Keep it private |
| Comando | `!r` | messages that start with this text: `!r 2d6` |
| | empty | every message: `2d6`. Only formulas with dice get an answer |

Turn on **Message Content Intent** on the Bot page, so the bot can read the messages.

## Formulas
For example `(3d6+1d12)*2+1d100`

| Write | Meaning |
|---|---|
| `3d6`, `d20`, `d%` | roll dice (D4, D6, D8, D10, D12, D20, D100) |
| `+ - * /`, `( )` | math; division rounds down |
| `4d6kh3`, `4d6kl1` | keep the highest or lowest |
| `4d6dh1`, `4d6dl1` | drop the highest or lowest |
| `d6!` | roll again and add on the highest face |
| `2d6r2` | reroll once each result up to 2 |
| `adv`, `dis` | advantage and disadvantage |

The answer links to the message with the roll and shows the total and the dice that count. With an empty command, a mistake gets no answer.
