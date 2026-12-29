/**
 * One quiz in several languages. Its `quiz.json` is the English quiz, whole; a
 * `locales/<language>.json` beside it holds the texts alone, by keys that say where they
 * go (`steps.moons.prompt`), so that a translator meets no answer, colour nor time. The
 * steps are named, in their order, in `steps.json`: one added leaves the others' keys.
 *
 * Read by `build.mjs` and its test.
 */

/** A language's texts, nested as their keys: `{ steps: { moons: { prompt: '…' } } }`. */

/** The places of a step's choices, as the keys name them. */
const PLACES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

/** Says a text: given its key and the English one, the one to write. */

/** A deep copy of an English manifest, every text of its own passed through `say`. */
function rewrite(manifest, names, say) {
  const copy = structuredClone(manifest);

  if (copy.steps.length !== names.length || new Set(names).size !== names.length)
    throw new Error(`steps.json names ${names.length} steps, the quiz has ${copy.steps.length}`);
  const put = (holder, field, key) => {
    const text = holder[field];
    // `{title}` is filled in when shown: nothing to translate.
    if (typeof text === 'string' && !/^\{\w+\}$/.test(text)) holder[field] = say(key, text);
  };
  const picture = (path) =>
    `pictures.${String(path)
      .replace(/^media\//, '')
      .replace(/\.\w+$/, '')}`;

  put(copy.quiz, 'title', 'title');
  put(copy.quiz, 'description', 'description');
  copy.steps.forEach((step, i) => {
    const at = `steps.${names[i]}`;
    put(step, 'prompt', `${at}.prompt`);
    for (const zone of Object.keys(step.zones ?? {})) put(step.zones, zone, `${at}.${zone}`);
    for (const element of step.elements ?? [])
      if (element.data) put(element.data, 'text', `${at}.${element.kind}`);
    (step.options ?? []).forEach((option, n) => {
      put(option, 'text', `${at}.options.${PLACES[n]}`);
      put(option, 'alt', picture(option.media));
      // What its interaction alone has of an option: the other side of a pair.
      for (const field of Object.keys(option.fields ?? {}))
        put(option.fields, field, `${at}.matches.${PLACES[n]}`);
    });
    // The first one is the answer; the English ones stay accepted: a name is often known by them.
    const accepted = step.acceptedAnswers;
    if (accepted?.length)
      step.acceptedAnswers = [...new Set([say(`${at}.answer`, accepted[0]), ...accepted])];
  });
  for (const [path, meta] of Object.entries(copy.media ?? {})) put(meta, 'alt', picture(path));
  return copy;
}

/** The texts of an English manifest: what `locales/en.json` holds, and the others translate. */
export function textsOf(manifest, names) {
  const texts = {};
  rewrite(manifest, names, (key, english) => {
    const path = key.split('.');
    const last = path.pop();
    let holder = texts;
    for (const part of path) holder = holder[part] ??= {};
    if (holder[last] !== undefined && holder[last] !== english)
      throw new Error(`Two texts for ${key}`);
    holder[last] = english;
    return english;
  });
  return texts;
}

/** The key of a sample in a language, which is its slug too: `solar-system-pt-br`. */
export const localizedKey = (key, language) => `${key}-${language.toLowerCase()}`;

/** The quiz in another language; a text not translated yet stays in English. */
export function localize(key, manifest, names, language, texts) {
  const quiz = rewrite(manifest, names, (path, english) => {
    let text = texts;
    for (const part of path.split('.')) text = typeof text === 'object' ? text[part] : undefined;
    return typeof text === 'string' && text.trim() ? text : english;
  });
  quiz.quiz.language = language;
  quiz.quiz.slug = localizedKey(key, language);
  return quiz;
}
