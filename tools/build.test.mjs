import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { quizzes } from './build.mjs';
import { textsOf } from './localize.mjs';

const sources = new URL('../sources/', import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, sources), 'utf8'));
const keys = (texts, at = '') =>
  Object.entries(texts).flatMap(([k, v]) =>
    typeof v === 'object' ? keys(v, `${at}${k}.`) : [`${at}${k}`],
  );

for (const key of readdirSync(sources)) {
  const languages = readdirSync(new URL(`${key}/locales/`, sources)).map((f) =>
    f.replace('.json', ''),
  );

  test(`${key}: locales/en.json holds the texts of the English quiz`, () => {
    assert.deepEqual(
      json(`${key}/locales/en.json`),
      textsOf(json(`${key}/quiz.json`), json(`${key}/steps.json`)),
    );
  });

  for (const language of languages) {
    test(`${key} in ${language}: every text, and no other`, () => {
      const texts = json(`${key}/locales/${language}.json`);
      assert.deepEqual(keys(texts).sort(), keys(json(`${key}/locales/en.json`)).sort());
      assert.deepEqual(
        keys(texts).filter(
          (k) =>
            !k
              .split('.')
              .reduce((o, p) => o[p], texts)
              .trim(),
        ),
        [],
      );
    });
  }

  test(`${key}: the same steps, pictures and right answers in every language`, () => {
    const shape = ({ steps }) =>
      steps.map((s) => ({
        type: s.type,
        layout: s.layout,
        config: s.config,
        background: s.background,
        elements: (s.elements ?? []).map((e) => [e.kind, e.visual, e.offsetS, e.data?.penaltyPct]),
        options: (s.options ?? []).map((o) => [
          o.isCorrect,
          o.struck,
          o.correctOrderIndex,
          o.media,
          o.color,
        ]),
      }));
    const all = quizzes();
    for (const [name, { manifest }] of all)
      if (name === key || name.startsWith(`${key}-`)) {
        assert.deepEqual(shape(manifest), shape(all.get(key).manifest), name);
        assert.equal(manifest.quiz.slug, name);
        // No choice said twice, in any language.
        for (const step of manifest.steps) {
          const said = (step.options ?? []).map((o) => o.text).filter(Boolean);
          assert.equal(new Set(said).size, said.length, `${name}: ${step.prompt}`);
        }
      }
  });
}
