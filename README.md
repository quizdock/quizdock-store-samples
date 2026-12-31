# QuizDock sample quizzes

The sample quizzes that ship with [QuizDock](https://github.com/quizdock/quizdock), and quizzes on general subjects in every language of its interface, published as a collection of the QuizDock community store.

## Publish your own quizzes and themes

This repository shows what a collection looks like. To create yours:

1. Open the [collection template](https://github.com/quizdock/quizdock-store-collection) and choose **Use this template**.
2. Put your quizzes in `quizzes/` and your themes in `themes/`, as exported from QuizDock.
3. Follow [the guide](https://github.com/quizdock/quizdock-store/blob/main/CONTRIBUTING.md) to register your collection.

## The quizzes that ship with QuizDock

The `discover-*` folders are generated copies. They live in QuizDock's repository, under [`apps/backend/samples`](https://github.com/quizdock/quizdock/tree/main/apps/backend/samples): propose changes there.

## The selections

`selections/` holds lists of the country quizzes, in order: *A tour of Europe*, with a picture of its own, *Around the world* and *Around the Mediterranean*, shown by the pictures of their quizzes. A selection names its quizzes, by their short name (`./discover-france`) or their address in the store (`github.com/quizdock/quizdock-store-samples/discover-france`, as QuizDock writes those installed from it), and holds no copy of them.

## The quizzes in several languages

They live here, one folder each in `sources/`, and `quizzes/` holds one quiz per language built from them:

- `quiz.json` is the quiz in English, `media/` its pictures and sounds, `preview.webp` its picture in the store, `sources.json` where each file comes from.
- `steps.json` names the steps, in their order.
- `locales/<language>.json` holds the texts. To correct a translation, or add a language, this is the only file to touch.

After a change, raise `revision` in `quiz.json`, then build and check with Node.js 24:

```sh
node tools/build.mjs --texts
node tools/build.mjs
node --test tools/*.test.mjs
```

The first command writes `locales/en.json` again, for a change to the English quiz. Tags stay in English, and the English answers stay accepted in every language.
