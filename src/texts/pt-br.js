/** Texts in Portuguese. The ones of the page and of the guide can have HTML tags. */
Language.TEXTS['pt-BR'] = {
  //#region [ Page ]
  'page.about'   : 'Bot do Discord que rola dados. Funciona enquanto esta página estiver aberta.',
  'page.language': 'Mudar o idioma para inglês',
  'tab.bot'      : 'Bot',
  'tab.advanced' : 'Configurações avançadas',
  'tab.test'     : 'Testar',

  'option.colors'     : 'Colorir o maior e o menor valor',
  'option.colors.hint': 'Verde quando o dado tira o valor máximo e vermelho quando tira 1.'
    + ' O Discord só mostra as cores no computador.',
  'option.notes'      : 'Texto depois do resultado',
  'option.notes.hint' : 'O que vier depois da rolagem, na mesma linha, aparece ao lado do resultado:'
    + ' "3d6 + 8 de fogo" responde "= 20 de fogo".',
  'option.sorted'     : 'Ordenar rolagens múltiplas',
  'option.sorted.hint': '"5#3d6" rola 3d6 cinco vezes, separadas. A ordem é a dos resultados.',
  'option.order.ascending' : 'Crescente',
  'option.order.descending': 'Decrescente',

  'test.message' : 'Mensagem',
  'test.roll'    : 'Rolar',
  'test.user'    : 'Quem rola',
  'test.user.any': 'qualquer pessoa',
  'test.dice'    : 'Dados',
  'test.preview' : 'Prévia',
  'test.none'    : 'O bot não responde a esta mensagem.',

  'rules.title': 'Regras',
  'rules.about': 'Quando os dados passam no teste, os comandos da regra rodam.'
    + ' <b>Colorir</b> pinta os dados, só no computador. <b>Marcar</b> pinta a lateral da rolagem,'
    + ' também no celular. <b>Esconder</b> cobre a resposta com um spoiler, sem as cores dos dados.',
  'rules.add'  : 'Nova regra',

  'group.add'    : 'Novo grupo',
  'group.title'  : 'Título do grupo',
  'group.unnamed': 'Sem título',
  'group.none'   : 'nenhum',
  'group.close'  : 'Minimizar o grupo',
  'group.remove' : 'Remover o grupo',

  'rule.when'    : 'Quando',
  'rule.rolls'   : 'rolar',
  'rule.have'    : 'tiverem',
  'rule.is'      : 'for',
  'rule.result'  : 'o resultado',
  'removal.rule'    : 'Remover esta regra?',
  'removal.group'   : 'Remover este grupo? As regras dele continuam, sem grupo.',
  'removal.cancel'  : 'Cancelar',
  'removal.confirm' : 'Remover',
  'rule.remove'  : 'Remover a regra',
  'rule.add'     : 'Adicionar:',
  'rule.command.remove': 'Remover o comando',
  'rule.check.remove'  : 'Remover a condição',
  'rule.join.and'  : 'e',
  'rule.join.or'   : 'ou',
  'rule.color'   : 'Colorir',
  'rule.mark'    : 'Marcar',
  'rule.hide'    : 'Esconder',
  'rule.hide.what': 'os dados, o resultado e os textos',
  'rule.roll'    : 'Rolar',
  'rule.roll.example': '1d6 de fogo',
  'rule.say'     : 'Dizer',
  'rule.say.example': 'CRÍTICO',

  'rule.which.any'     : 'algum',
  'rule.which.all'     : 'todos os',
  'rule.which.first'   : 'o primeiro',
  'rule.which.last'    : 'o último',
  'rule.which.count'   : 'a quantidade de',
  'rule.which.typed'   : 'digitar exatamente',
  'rule.typed.example' : 'bola de fogo',
  'rule.trigger.always': 'houver qualquer rolagem',
  'rule.color.everything': 'tudo',

  'rule.op.close'     : 'perto de',
  'rule.by.close'     : 'com diferença de até',
  'rule.op.far'       : 'longe de',
  'rule.by.far'       : 'com diferença de mais de',
  'rule.op.any'       : 'qualquer valor',
  'rule.op.same'      : 'o mesmo valor',
  'rule.value.number' : 'número',
  'rule.value.value'  : 'valor',
  'rule.value.max'    : 'máximo',
  'rule.value.type'   : 'tipo',

  'rule.of'             : 'do',
  'rule.source.own'     : 'próprio dado',
  'rule.source.first'   : 'primeiro dado',
  'rule.source.last'    : 'último dado',
  'rule.source.highest' : 'dado mais alto',
  'rule.source.lowest'  : 'dado mais baixo',
  'rule.source.largest' : 'maior tipo',
  'rule.source.smallest': 'menor tipo',

  'rule.prefix'     : 'Prefixo',
  'rule.user'       : 'Usuário',
  'rule.group'      : 'Grupo',

  'rule.enabled'    : 'Regra ativada',
  'rule.where.off'  : 'Desativada: não roda em nenhuma rolagem.',
  'rule.where.all'  : 'Vale para toda rolagem, de qualquer usuário.',
  'rule.where.user' : 'Vale só quando {user} rolar.',
  'rule.where.both' : 'Vale só quando {user} enviar mensagens como: {message}',
  'rule.where.prefix': 'Vale só para mensagens como: {message}',

  'field.token'       : 'Token',
  'field.token.hint'  : 'Fica salvo só neste navegador. É a senha do bot: não mande para ninguém.',
  'field.webhook'     : 'Link do webhook',
  'field.webhook.hint': 'O bot lê e responde no canal deste webhook.',
  'field.command'     : 'Comando',
  'field.command.hint': 'Rola as mensagens que começam com este texto.',
  'field.command.all' : 'Vazio: rola toda mensagem que for uma fórmula com dados.',
  'field.command.slash': 'Não pode começar com /. Use outro texto, como !r.',
  'button.start': 'Salvar e ligar',
  'button.stop' : 'Desligar',
  //#endregion

  //#region [ Status ]
  'status.off'       : 'Desligado',
  'status.connecting': 'Conectando...',
  'status.online'    : 'Online como {name}',
  'status.unanswered': 'Online, mas não consegui responder: {reason}',
  'status.retry'     : 'Sem conexão ({reason}), tentando de novo em {seconds} s',
  'status.noNetwork' : 'Sem conexão com o Discord',
  'status.otherTab'  : 'O bot já está aberto em outra aba',

  'lost.error'   : 'erro de conexão',
  'lost.silent'  : 'sem resposta',
  'lost.asked'   : 'o Discord pediu',
  'lost.session' : 'sessão recusada',
  'lost.beat'    : 'conexão perdida',
  'lost.closed'  : 'conexão fechada, código {code}',

  'refused.token'  : 'O Discord recusou o token: copie de novo na página Bot',
  'refused.shard'  : 'O Discord recusou a conexão: shard inválido',
  'refused.servers': 'O Discord recusou a conexão: o bot está em servidores demais',
  'refused.version': 'O Discord recusou a conexão: esta versão da API não funciona mais',
  'refused.intents': 'O Discord recusou a conexão: intents inválidos',
  'refused.content': 'Ligue o "Message Content Intent" na página Bot: '
    + 'sem ele o bot não consegue ler as mensagens',

  'error.noToken'       : 'Falta o token',
  'error.slash'         : 'O comando não pode começar com /',
  'error.webhookLink'   : 'Isto não é o link de um webhook',
  'error.webhookMissing': 'O Discord não achou o webhook: copie o link de novo',
  'error.discord'       : 'o Discord respondeu {status}',
  //#endregion

  //#region [ Answers ]
  'roll.failed': 'Não deu para rolar: {reason}',
  'roll.count' : 'antes do # vai um número de 1 a {max}',
  'roll.dice'  : 'as rolagens juntas podem ter até {max} dados',
  //#endregion

  //#region [ Guide ]
  'guide.title': 'Passo a passo',
  'guide.about': 'Os passos 1 a 6 são só na primeira vez.',

  'guide.create.title': 'Criar o bot',
  'guide.create.open' : 'Abra <a href="https://discord.com/developers/applications?new_application=true"'
    + ' target="_blank" rel="noopener">criar aplicação</a> no portal do Discord, escolha um nome,'
    + ' aceite os termos e clique em <b>Create</b>.',
  'guide.create.image': 'Janela Create a new app, com o nome, os termos e o botão Create',

  'guide.token.title' : 'Copiar o token',
  'guide.token.open'  : 'Abra a <a href="https://discord.com/developers/applications/select/bot"'
    + ' target="_blank" rel="noopener">página Bot</a>, escolha a sua aplicação e confira se está'
    + ' em <b>Bot</b> no menu da esquerda.',
  'guide.token.copy'  : 'Em <b>Token</b>, clique em <b>Reset Token</b> e confirme. Copie o token,'
    + ' que só aparece uma vez, e cole no campo <b>Token</b> desta página.',
  'guide.token.note'  : 'Não use o <b>Client Secret</b> da página <b>OAuth2</b>: é outra chave,'
    + ' e o Discord recusa.',
  'guide.token.intent': 'Na mesma página, ligue o <b>Message Content Intent</b> e clique em'
    + ' <b>Save Changes</b>. Sem isso o bot não consegue ler as mensagens.',

  'guide.webhook.title'     : 'Criar o webhook',
  'guide.webhook.open'      : 'No Discord, clique na engrenagem do canal (<b>Editar canal</b>)'
    + ' e abra <b>Integrações</b>.',
  'guide.webhook.gearImage' : 'Lista de canais com a engrenagem Editar canal marcada',
  'guide.webhook.menuImage' : 'Menu do canal com Integrações marcado',
  'guide.webhook.create'    : 'Clique em <b>Criar webhook</b>.',
  'guide.webhook.newImage'  : 'Webhooks, com o botão Criar webhook marcado',
  'guide.webhook.copy'      : 'Abra o webhook criado, clique em <b>Copiar URL do webhook</b>'
    + ' e cole no campo <b>Link do webhook</b>.',
  'guide.webhook.copyImage' : 'Webhook criado, com o botão Copiar URL do webhook marcado',
  'guide.webhook.channel'   : 'O bot lê e responde no canal do webhook. Para usar outro canal,'
    + ' mude o <b>Canal</b> do webhook no Discord, salve, e clique em <b>Salvar e ligar</b>'
    + ' de novo nesta página.',
  'guide.webhook.private'   : 'Quem tem o link do webhook pode escrever no canal:'
    + ' não mande para ninguém.',

  'guide.command.title': 'Escolher como rolar',
  'guide.command.text' : 'Em <b>Comando</b>, use um texto como <code>!r</code>, ou deixe vazio'
    + ' para rolar toda mensagem que for uma fórmula com dados.',

  'guide.start.title': 'Ligar',
  'guide.start.text' : 'Clique em <b>Salvar e ligar</b> e espere aparecer <b>Online</b>.',

  'guide.invite.title': 'Adicionar ao servidor',
  'guide.invite.wait' : 'O link de convite aparece aqui quando o bot estiver online.',
  'guide.invite.link' : 'Abra o link de convite',
  'guide.invite.then' : ', escolha o servidor e autorize.',
  'guide.invite.needs': 'Você precisa da permissão <b>Gerenciar servidor</b>. Se o canal for'
    + ' privado, adicione o bot em <b>Editar canal &gt; Permissões</b>.',

  'guide.roll.title': 'Rolar',
  'guide.roll.write': 'Escreva no canal:',
  'guide.roll.next' : 'Da próxima vez, é só abrir esta página: o bot liga com o que está salvo.'
    + ' Para desligar, feche a página.',
  //#endregion
};
