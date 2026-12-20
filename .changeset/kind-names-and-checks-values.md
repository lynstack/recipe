---
"@lynstack/recipe": minor
---

A kind can name the value of a compound variant in its own words, with `valueName`, and check the values of configs from untyped code, with `valueCheck`, so that a library built on the engine no longer translates or checks its configs itself. `WrittenDefaults` and `DefaultedNameOf` are exported for the types of such a library, and `NoUnknownSlots` takes the slots that a config inherits and the type of their values, so that an editor completes them.
