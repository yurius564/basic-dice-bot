/** Words before a formula, like the command "!r" or the "atk" of a rule, and names of users. */

/** The text after the prefix, or null. A prefix that ends in a letter needs a space after it. */
function textAfter(text, prefix) {
  const start = text.slice(0, prefix.length);
  if(start.toLowerCase() !== prefix.toLowerCase()) return null;
  const rest = text.slice(prefix.length);
  const endsInLetter = /[\p{L}\p{N}]$/u.test(prefix);
  const isLongerWord = endsInLetter && /^\S/.test(rest);
  return isLongerWord ? null : rest;
}

/** If two texts are the same, whatever the capital letters and the number of spaces. */
function isSameText(one, other) {
  const [first, second] = [one, other].map(text => text.trim().replace(/\s+/g, ' ').toLowerCase());
  return first === second;
}

/** "Ana" for "@Ana", and the id for a mention like "<@123>". */
function bareName(text) {
  const noMention = text.trim().replace(/^<@!?(\d+)>$/, '$1');
  return noMention.replace(/^@/, '');
}

/** What someone can be called: the id, the username, the shown name and the one in the server. */
function namesOf({ author, member }) {
  const names = [author.id, author.username, author.global_name, member?.nick];
  return names.filter(Boolean);
}

