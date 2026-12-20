---
"@lynstack/recipe": patch
"@lynstack/class-recipe": patch
"@lynstack/native-recipe": patch
---

In untyped code, a `composes` that is not an array throws a `TypeError` that says so, and a default that is a `BigInt` or a circular object no longer makes creating the recipe throw.
