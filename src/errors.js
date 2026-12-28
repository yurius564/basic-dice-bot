/** Formula mistakes in Portuguese: the Ikaros dice code explains them in English. */
const TRANSLATIONS = [
  { english: /^empty formula$/,            portuguese: 'a fórmula está vazia' },
  { english: /^formula ends too early$/,   portuguese: 'falta um pedaço no fim da fórmula' },
  { english: /^missing "\)"$/,             portuguese: 'falta fechar um parêntese' },
  { english: /^extra "\)"$/,               portuguese: 'tem um parêntese fechado a mais' },
  { english: /^division by zero$/,         portuguese: 'não dá para dividir por zero' },
  { english: /^unexpected "(.+)" at (.+)$/, portuguese: 'não entendi "$1" na posição $2' },
  { english: /^unexpected "(.+)"$/,        portuguese: 'não entendi "$1"' },
  { english: /^(.+) is not in the dice set$/, portuguese: 'o $1 não é um dos dados disponíveis' },
  { english: /^(.+): dice go from (.+) to (.+)$/, portuguese: '$1: só existem dados de $2 a $3' },
  { english: /^(.+): roll at least one die$/, portuguese: '$1: role pelo menos um dado' },
  { english: /^(.+): at most (.+) dice$/,  portuguese: '$1: role no máximo $2 dados' },
  { english: /^(.+): keep (.+) to (.+)$/,  portuguese: '$1: dá para manter de $2 a $3' },
  { english: /^(.+): drop (.+) to (.+)$/,  portuguese: '$1: dá para descartar de $2 a $3' },
  {
    english: /^(.+): reroll value must be below (.+)$/,
    portuguese: '$1: o valor para rolar de novo tem que ser menor que $2',
  },
];

/** The message in the current language, or as it came when it is not a known one. */
function translateError(message) {
  if(Language.current.code === 'en') return message;
  const known = TRANSLATIONS.find(entry => entry.english.test(message));
  if(!known) return message;
  return message.replace(known.english, known.portuguese);
}
