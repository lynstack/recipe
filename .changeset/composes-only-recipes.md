---
"@lynstack/recipe": major
"@lynstack/class-recipe": major
"@lynstack/native-recipe": major
---

`composes` is a type error for anything that is not a recipe, such as `{}`, which compiled before and then threw when the recipe was created. If you wrote the type of a recipe by hand, such as the return type of an overload's implementation, use a type of the package, or `unknown`.
