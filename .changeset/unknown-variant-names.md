---
"@lynstack/recipe": major
"@lynstack/class-recipe": major
"@lynstack/native-recipe": major
---

A recipe whose variant names are not known at compile time, such as one whose variants are typed `RecipeVariants`, `StyleRecipeVariants`, or `SlotStyleRecipeVariants`, can be called without variants, and with a variant or `className` that may be `undefined`. Its `VariantsOf` is now `Readonly<Record<string, string | undefined>>`: where you read an option from it, handle `undefined`.
