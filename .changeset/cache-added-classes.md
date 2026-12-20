---
"@lynstack/class-recipe": minor
---

With a `join` such as `twMerge`, a call that passes `className` or `classNames` no longer runs the join every time: the recipes of one `createRecipes` share a cache of the last 2,000 results at most. Such calls are about four times as fast. As before, `join` must be pure, and `cache: false` turns every cache off.
