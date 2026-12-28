/** Loads the scripts of the page in Node, in page order, without the page itself. */
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const ROOT = new URL('../', import.meta.url);
const PAGE_ONLY = ['src/page.js'];

/** An answer with the texts of its blocks together, and the last mark. */
export function flat(answer) {
  if(answer === null) return null;
  const text = answer.blocks.map(block => block.text).join('\n');
  return { ...answer, text, mark: answer.blocks.at(-1).mark };
}

/** @returns {(expression: string) => any} evaluates an expression among the loaded scripts */
export function loadScripts(globals = {}) {
  const page = readFileSync(new URL('index.html', ROOT), 'utf8');
  const sources = [...page.matchAll(/<script src="(.+?)">/g)].map(match => match[1]);
  const context = createContext({ crypto, TypeError, ...globals });
  for(const source of sources) {
    if(PAGE_ONLY.includes(source)) continue;
    const code = readFileSync(new URL(source, ROOT), 'utf8');
    runInContext(code, context, { filename: source });
  }
  return expression => runInContext(expression, context);
}
