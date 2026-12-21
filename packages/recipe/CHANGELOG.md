# Changelog

All notable changes to `@lynstack/recipe`. Each version is published on
npm and as a [GitHub release](https://github.com/lynstack/recipe/releases)
tagged `v<version>`, with the same version of
the other `@lynstack` recipe packages. Up to 1.9.1, each package had its own
versions, tagged `recipe@<version>`.

## 2.0.0

### Major Changes

- A recipe whose type annotation gives a variant a default that its config lacks is now a type error. It compiled before, and a call that left the variant out then added nothing for it. Add the default to the config, or leave it out of the annotation.
- `composes` is a type error for anything that is not a recipe, such as `{}`, which compiled before and then threw when the recipe was created. If you wrote the type of a recipe by hand, such as the return type of an overload's implementation, use a type of the package, or `unknown`.
- The types need TypeScript 5.9 or newer, which checks a chain of recipes that compose one another in linear time. On an older TypeScript, upgrade it first, or stay on version 1.
- A recipe whose variant names are not known at compile time, such as one whose variants are typed `RecipeVariants`, `StyleRecipeVariants`, or `SlotStyleRecipeVariants`, can be called without variants, and with a variant or `className` that may be `undefined`. Its `VariantsOf` is now `Readonly<Record<string, string | undefined>>`: where you read an option from it, handle `undefined`.

### Minor Changes

- A kind can name the value of a compound variant in its own words, with `valueName`, and check the values of configs from untyped code, with `valueCheck`, so that a library built on the engine no longer translates or checks its configs itself. `WrittenDefaults` and `DefaultedNameOf` are exported for the types of such a library, and `NoUnknownSlots` takes the slots that a config inherits, and lists every slot so that an editor completes them.
- A function generic over the recipe that its config composes can give the config's own variants a default. The exported `WrittenDefaults` takes the composed recipes as its last type parameter.
- Creating a recipe warns once, with `console.warn`, about a property of its config that it does not read, such as `defaultVariant`, which TypeScript misses in a config declared before the call.

### Patch Changes

- In untyped code, a `composes` that is not an array throws a `TypeError` that says so, and a default that is a `BigInt` or a circular object no longer makes creating the recipe throw.
- Changing a config after its recipe is created, such as the classes or the style of a slot, or the options that a compound variant lists, no longer changes the recipes that compose it.
- Editors complete the values of a large slot recipe faster: two to three times in `@lynstack/native-recipe`, and about ten times in a slot recipe of `@lynstack/recipe` whose values are a union of types.

## 2.0.0-next.1

### Patch Changes

- In untyped code, a `composes` that is not an array throws a `TypeError` that says so, and a default that is a `BigInt` or a circular object no longer makes creating the recipe throw.
- Changing a config after its recipe is created, such as the classes or the style of a slot, or the options that a compound variant lists, no longer changes the recipes that compose it.

## 2.0.0-next.0

### Major Changes

- A recipe whose type annotation gives a variant a default that its config lacks is now a type error. It compiled before, and a call that left the variant out then added nothing for it. Add the default to the config, or leave it out of the annotation.
- `composes` is a type error for anything that is not a recipe, such as `{}`, which compiled before and then threw when the recipe was created. If you wrote the type of a recipe by hand, such as the return type of an overload's implementation, use a type of the package, or `unknown`.
- The types need TypeScript 5.9 or newer, which checks a chain of recipes that compose one another in linear time. On an older TypeScript, upgrade it first, or stay on version 1.
- `VariantSelection` of variants whose names are not known at compile time is now `Readonly<Record<string, string | undefined>>`, so that a library's recipe typed with it can be called without variants: where you read an option from it, handle `undefined`.

### Minor Changes

- A kind can name the value of a compound variant in its own words, with `valueName`, and check the values of configs from untyped code, with `valueCheck`, so that a library built on the engine no longer translates or checks its configs itself. `WrittenDefaults` and `DefaultedNameOf` are exported for the types of such a library, and `NoUnknownSlots` takes the slots that a config inherits, and lists every slot so that an editor completes them.
- A function generic over the recipe that its config composes can give the config's own variants a default. `WrittenDefaults` takes the composed recipes for it.
- Creating a recipe warns once, with `console.warn`, about a property of its config that it does not read, such as `defaultVariant`, which TypeScript misses in a config declared before the call.

### Patch Changes

- Editors complete the values of a large slot recipe about ten times as fast when they are a union of types.

## 1.9.2

### Patch Changes

- `@lynstack/recipe`, `@lynstack/class-recipe`, and `@lynstack/native-recipe` now share one version and are released together, so their version numbers match from 1.9.2 on. The code of this version is that of the release before it.

## 1.9.1 — 2026-10-10

### Fixed

- A function that returns a recipe of a kind without a return type, and
  whose config composes recipes, such as a library's helper, emits
  declarations that compile without `skipLibCheck`; declarations name
  `KindRecipe`, and are smaller.

## 1.9.0 — 2026-10-09

### Added

- `InheritedSlot` and `InheritedDefaultedName`: the slots and the
  defaulted variants that a recipe inherits from the recipes it composes,
  for libraries that wrap composable recipes.
- `UnknownSlot`, the type that errors show for a slot a recipe does not
  declare.

## 1.8.1 — 2026-10-09

### Fixed

- Editors complete the variant names in `defaultVariants`, and the slot
  names in the options of a slot recipe.
- Editors, errors, and declarations show the values a variant accepts by
  name, such as `"sm" | "md"`, instead of `VariantOption<…>`.
- A slot that an option names without declaring it is reported as
  `UnknownSlot<"lable", "label" | "root">`, not as "not assignable to type
  'never'" on every slot of the option.

## 1.8.0 — 2026-10-08

### Added

- Creating a recipe warns once, with `console.warn`, about a default, a
  compound variant, or a slot that names something no config declares,
  which TypeScript misses in a config declared before the call.

### Fixed

- A function generic over the slot recipe it composes can name its own
  slots, and declarations print the slots of `base` and of compound
  variants by name.

## 1.7.0 — 2026-10-08

### Added

- `KindRecipeOf` and `KindSlotRecipeOf`, the types of the recipe of a
  config declared `as const`, to annotate exported recipes under
  `isolatedDeclarations`.
- `KindSelection`, so that a function generic over a config can return
  `KindRecipe<KindSelection<Variants, DefaultedName>, Result>`.

### Fixed

- A function generic over a config can return its recipe again, which
  failed since 1.3.0 while the names of its defaults were generic.
- The declaration of a composed slot recipe grows linearly with each level
  of composition, not about 2.4 times.

## 1.6.0 — 2026-10-07

### Added

- Creating a recipe checks the shape of its config and throws a
  `TypeError` that names the part to fix, such as a missing `variants` or
  a compound variant without `variants`.
- `NoUnknownSlots`, so that a library's slot recipe configs reject a slot
  that `slots` does not name.

### Fixed

- A compound variant without `variants` no longer matches every
  selection; it throws.

## 1.5.0 — 2026-10-07

### Added

- `variantOptions` and `defaultVariants` on every recipe: the options of
  each variant and the default each uses, as frozen, typed lists of names.

### Changed

- `KindRecipe` has these two properties, so a type that implements it by
  hand needs them too.

## 1.4.0 — 2026-10-07

### Added

- `combine(first, second)` on a recipe kind, optional: a recipe that
  composes others merges the values of its configs into one when it is
  created, so that it builds its results as fast as one config.
  `combine` must not change its arguments, and must give what reducing
  `first` then `second` gives.

### Changed

- A composed recipe without overlapping values compiles as one config,
  with or without `combine`.

## 1.3.0 — 2026-10-07

### Added

- `composes`: a recipe or slot recipe builds on other recipes of any kind
  whose values have its type, as if their configs and its own were one.
- Types for libraries built on the engine: `RecipeComposition`,
  `Composable`, `ComposableKindRecipe`, `ComposableKindSlotRecipe`,
  `ComposedVariants`, `ComposedDefaultedName`, and `ComposedSlot`.

### Changed

- `KindRecipe` takes an optional third type parameter, what the recipe
  passes on to the recipes that compose it.

## 1.2.0 — 2026-10-06

### Added

- `cache` in a recipe's config, which overrides the kind's, to turn off
  the cache of a recipe whose variants come from untrusted input.

### Fixed

- A slot recipe keeps a slot named `__proto__` in its result.

## 1.1.2 — 2026-10-05

### Fixed

- `package.json` declares `main`, for bundlers that ignore `exports`, such
  as the one of Expo Snack.

## 1.1.1 — 2026-10-05

### Fixed

- A recipe whose kind returns `undefined` caches that result.

## 1.1.0 — 2026-10-05

### Added

- `createSlotRecipeKind`, which creates slot recipes: a selection maps to
  the result of each of several slots.
- Types for slot recipes: `CreateKindSlotRecipe`, `KindSlotRecipeConfig`,
  `KindSlotVariants`, `KindSlotCompoundVariant`, and `SlotValues`.
- `VariantsOf`, the variants a recipe accepts, and `VariantKey`.

## 1.0.0 — 2026-10-04

First release.

### Added

- `createRecipeKind`, which defines a kind of recipe by how it reduces
  values, such as class names or style objects.
- Variants, compound variants, default variants, boolean variants,
  `variantKeys`, and a cache for each declared selection.
