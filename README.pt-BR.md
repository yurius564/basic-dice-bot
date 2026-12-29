# Basic Dice Bot
[English](README.md)

Bot do Discord que rola fórmulas de dados. Ele roda em uma página da web e funciona enquanto a página estiver aberta. Não precisa instalar nada. A página e as respostas estão em português e inglês.

## Como configurar
Abra o `index.html` no navegador e siga o **Passo a passo** da página. Ela começa em português, e o botão no canto superior direito muda para inglês, na página e nas respostas. Na próxima vez, o bot já começa com as configurações salvas.

O bot lê o canal com o token e responde por um webhook do canal.

## Configurações
Ficam na página, salvas no localStorage do navegador.

| Configuração | Valor | Significado |
|---|---|---|
| Token | | a senha do bot, da [página Bot](https://discord.com/developers/applications/select/bot). Não mande para ninguém |
| Link do webhook | | o webhook do canal (Editar canal > Integrações > Webhooks). Não mande para ninguém |
| Comando | `!r` | mensagens que começam com este texto: `!r 2d6` |
| | vazio | todas as mensagens: `2d6`. Só fórmulas com dados têm resposta |

Ligue o **Message Content Intent** na página Bot, para o bot conseguir ler as mensagens.

## Regras
Ficam na aba **Configurações avançadas**. Quando os dados passam no teste de uma regra, os comandos dela rodam, por exemplo:

```
Quando algum D20 rolar == 20
  Colorir #FF0000 todos os D20 == 20
  Marcar  #FFFF00
  Rolar   3d6
  Dizer   CRÍTICO
```

A regra pode ter até três condições, e o Colorir até duas, ligadas por `e` ou `ou`. O `e` vem primeiro: `A ou B e C` é o mesmo que `A ou (B e C)`.

Além de sinais como `==` e `>=`, a condição pode ser `perto de`, com a maior diferença: `Quando o primeiro D* rolar perto de valor do último dado com diferença de até 2`. O mesmo valor também é perto. `longe de` é o contrário: `longe de valor do último dado com diferença de mais de 2`.

A regra também pode começar com:
- `Quando todos os D* tiverem o mesmo valor`, que precisa de dois dados ou mais.
- `Quando digitar exatamente bola de fogo`, a mensagem depois do comando e do prefixo da regra. Maiúsculas e espaços a mais não fazem diferença. Quando o texto não é uma rolagem, a resposta é só o que a regra acrescenta, como Rolar e Dizer.

| Comando | O que faz |
|---|---|
| Colorir | pinta os dados que passam no teste dele, ou `tudo` dentro dos `[]`. Só no computador |
| Marcar | pinta a lateral da rolagem |
| Esconder | cobre os dados, o resultado e os textos com um spoiler, mas não a mensagem citada. Os dados ficam sem cores |
| Rolar | mais uma rolagem na mesma mensagem, escrita como uma mensagem: `atk 3d6 + 8 de fogo`. O texto depois da fórmula aparece ao lado do resultado dela. Com o prefixo de uma regra, ela roda as mesmas regras de uma mensagem com esse prefixo, mas nunca de novo a regra que a começou. Sem prefixo, não ativa nenhuma regra |
| Dizer | um texto abaixo do resultado |

Uma regra com prefixo só roda nas mensagens que têm o prefixo: com `atk`, `!r atk 3d6`. Uma com usuário, como `@Usuário`, só roda quando essa pessoa rola. O usuário pode ser o nome de usuário, o nome exibido, o apelido no servidor ou o ID. O botão de cada regra desliga a regra sem remover.

**Novo grupo** cria um grupo com título, para juntar regras. A seta minimiza o grupo, e o campo **Grupo** de uma regra leva ela para outro. As regras rodam na ordem em que aparecem, e remover um grupo não remove as regras dele.

## Testar
A aba **Testar** rola uma mensagem e mostra a resposta como o Discord mostra no computador, com as opções e as regras das configurações avançadas. Nada é enviado, e o bot pode estar desligado. Dá para mudar o valor de cada dado, para ver o que as regras fazem com ele.

## Fórmulas
Por exemplo, `(3d6+1d12)*2+1d100`

| Escreva | Significado |
|---|---|
| `3d6`, `d20`, `d%` | rola dados (D4, D6, D8, D10, D12, D20, D100) |
| `+ - * /`, `( )` | contas; a divisão arredonda para baixo |
| `4d6kh3`, `4d6kl1` | fica com os maiores ou os menores |
| `4d6dh1`, `4d6dl1` | tira os maiores ou os menores |
| `d6!` | rola de novo e soma quando sai o valor máximo |
| `2d6r2` | rola de novo, uma vez, cada resultado até 2 |
| `adv`, `dis` | vantagem e desvantagem |
| `5#3d6` | rola `3d6` 5 vezes, cada uma com o próprio resultado e as próprias regras. Até 50 |

A resposta tem um link para a mensagem da rolagem e mostra os dados que contam, com o total em negrito embaixo. O valor máximo de um dado fica verde, e o 1, vermelho; o Discord só mostra essas cores no computador, e a opção **Colorir o maior e o menor valor**, na aba **Configurações avançadas**, desliga as cores. Com o comando vazio, um erro não tem resposta.

Com **Texto depois do resultado** ligado, na mesma aba, um texto depois da fórmula aparece ao lado do resultado: `!r 3d6 + 8 de fogo` responde `= 20 de fogo`. **Ordenar rolagens múltiplas** ordena as rolagens de `5#3d6` pelo resultado.

## Licença
[MIT](LICENSE)
