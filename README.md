# Basic Dice Bot
[Português (Brasil)](README.pt-BR.md)

Discord bot that rolls dice formulas. It runs in a web page and works while the page is open. Nothing to install. The page and the answers come in Portuguese and English.

## Setup
Open `index.html` in the browser and follow the **Step by step** on the page. It starts in Portuguese, and the button at the top right switches to English, on the page and in the answers. The next time, it starts with the saved settings.

The bot reads the channel with its token and answers through a webhook of the channel.

## Settings
On the page, saved in the browser's localStorage.

| Setting | Value | Meaning |
|---|---|---|
| Token | | the bot's password, from its [Bot page](https://discord.com/developers/applications/select/bot). Keep it private |
| Webhook link | | the webhook of the channel (Edit Channel > Integrations > Webhooks). Keep it private |
| Command | `!r` | messages that start with this text: `!r 2d6` |
| | empty | every message: `2d6`. Only formulas with dice get an answer |

Turn on **Message Content Intent** on the Bot page, so the bot can read the messages.

## Rules
In the **Advanced config** tab. When the dice pass the test of a rule, its commands run, for example:

```
When any D20 rolls == 20
  Color #FF0000 all D20 == 20
  Mark  #FFFF00
  Roll  3d6
  Say   CRITICAL
```

The trigger can have up to three checks and Color up to two, joined by `and` or `or`. The `and` comes first: `A or B and C` means `A or (B and C)`.

Besides signs like `==` and `>=`, a check can be `close to`, with the largest difference: `When the first D* rolls close to value of the last die by up to 2`. The same value is close too. `far from` is the opposite: `far from value of the last die by more than 2`.

The trigger can also be:
- `When all D* have the same value`, which needs two dice or more.
- `When types exactly fireball`, the message after the command and the prefix of the rule. Capital letters and extra spaces make no difference. When the text is not a roll, the answer is only what the rule adds, like Roll and Say.

| Command | What it does |
|---|---|
| Color | paints the dice that pass its own test, or `everything` inside the `[]`. Only on computers |
| Mark | paints the side of the roll |
| Hide | covers the dice, the result and the texts with a spoiler, but not the quoted message. The dice have no colors in it |
| Roll | one more roll in the same message, written like a message: `atk 3d6 + 8 of fire`. The text after the formula goes next to its result. With the prefix of a rule, it runs the same rules as a message with that prefix, but never again the rule that started it. Without a prefix it starts no rule |
| Say | a text below the result |

A rule with a prefix runs only for the messages that have it: with the prefix `atk`, `!r atk 3d6`. One with a user, like `@User`, runs only when that person rolls. The user can be the username, the shown name, the name in the server or the ID. The switch of a rule turns it off without removing it.

**New group** makes a group with a title, to keep rules together. The arrow minimizes it, and the **Group** field of a rule moves it to another one. The rules run in the order they are shown, and removing a group keeps its rules.

## Test
The **Test** tab rolls a message and shows the answer as Discord does on a computer, with the options and the rules of the advanced config. Nothing is sent, and the bot can be off. The value of each die can be changed there, to see what the rules do with it.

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
| `5#3d6` | roll `3d6` 5 times, each with its own result and rules. Up to 50 |

The answer links to the message with the roll and shows the dice that count, then the total in bold. The highest face of a die is green and a 1 is red; Discord shows these colors only on computers, and **Color the highest and lowest rolls**, in the **Advanced config** tab, turns them off. With an empty command, a mistake gets no answer.

With **Text after the result** on, in the same tab, a text after the formula goes next to the result: `!r 3d6 + 8 of fire` answers `= 20 of fire`. **Sort multiple rolls** sorts the rolls of `5#3d6` by result.

## License
[MIT](LICENSE)
