---
"@lynstack/recipe": minor
"@lynstack/class-recipe": minor
"@lynstack/native-recipe": minor
---

Creating a recipe warns once, with `console.warn`, about a property of its config that it does not read, such as `defaultVariant`, which TypeScript misses in a config declared before the call.
