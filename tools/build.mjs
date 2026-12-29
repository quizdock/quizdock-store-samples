// Writes each quiz of sources/ into quizzes/, one folder per language, as the store takes them.
//   node tools/build.mjs            writes them
//   node tools/build.mjs --check    says whether quizzes/ is up to date
//   node tools/build.mjs --texts    writes each locales/en.json again, from the English quiz
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localize, localizedKey, textsOf } from './localize.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const text = (value) => `${JSON.stringify(value, null, 2)}\n`;

/** Every quiz to publish: its folder's name → its manifest and the source it comes from. */
export function quizzes(dir = join(root, 'sources')) {
  const all = new Map();
  for (const key of readdirSync(dir).sort()) {
    const source = join(dir, key);
    const english = json(join(source, 'quiz.json'));
    const names = json(join(source, 'steps.json'));
    all.set(key, { source, manifest: english });
    for (const file of readdirSync(join(source, 'locales')).sort()) {
      const language = file.replace(/\.json$/, '');
      if (language === 'en') continue;
      const texts = json(join(source, 'locales', file));
      all.set(localizedKey(key, language), {
        source,
        manifest: localize(key, english, names, language, texts),
      });
    }
  }
  return all;
}

/** The files of a folder, by their path in it. */
function filesOf(folder, at = '') {
  if (!existsSync(join(folder, at))) return [];
  return readdirSync(join(folder, at), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? filesOf(folder, join(at, e.name)) : [join(at, e.name)],
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  const stale = [];
  if (mode === '--texts') {
    for (const key of readdirSync(join(root, 'sources'))) {
      const source = join(root, 'sources', key);
      writeFileSync(
        join(source, 'locales/en.json'),
        text(textsOf(json(join(source, 'quiz.json')), json(join(source, 'steps.json')))),
      );
    }
  } else {
    for (const [name, { source, manifest }] of quizzes()) {
      const folder = join(root, 'quizzes', `${name}.quizdock`);
      if (mode === '--check') {
        const same = (from, to) => existsSync(to) && readFileSync(from).equals(readFileSync(to));
        const wanted = ['preview.webp', ...filesOf(source, 'media')];
        const upToDate =
          existsSync(join(folder, 'quiz.json')) &&
          readFileSync(join(folder, 'quiz.json'), 'utf8') === text(manifest) &&
          wanted.every((file) => same(join(source, file), join(folder, file))) &&
          filesOf(folder).length === wanted.length + 1;
        if (!upToDate) stale.push(name);
        continue;
      }
      rmSync(folder, { recursive: true, force: true });
      mkdirSync(folder, { recursive: true });
      writeFileSync(join(folder, 'quiz.json'), text(manifest));
      cpSync(join(source, 'preview.webp'), join(folder, 'preview.webp'));
      cpSync(join(source, 'media'), join(folder, 'media'), { recursive: true });
    }
    if (stale.length) {
      console.log(
        `::error::Out of date: ${stale.join(', ')}. Run node tools/build.mjs and commit quizzes/.`,
      );
      process.exit(1);
    }
    console.log(`${quizzes().size} quizzes ${mode === '--check' ? 'up to date' : 'written'}`);
  }
}
