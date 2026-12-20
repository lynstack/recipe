# @lynstack/recipe

The engine. It exports `createRecipeKind`, which defines a kind of recipe
by how it reduces values, such as class names or style objects, and
returns the function that creates recipes of that kind, and
`createSlotRecipeKind`, which returns the function that creates slot
recipes of a kind, which reduce the values of each of several slots. It
has no dependencies.

`@lynstack/class-recipe` and `@lynstack/native-recipe` are built on it and
use only its public API, so a change here that they need is a change to
that API.

## Modules

- `recipe-kind.ts` and `slot-recipe-kind.ts`, the two functions and their
  types, `kind.ts`, the type of a kind, `recipe-config.ts` and
  `slot-recipe-config.ts`, the types of a config, `types.ts`,
  `composition.ts`, the types of composing recipes, and
  `kind-selection.ts`, the types that accept any selection when the
  variant names are not known and that let an editor complete a config's
  defaults and slots, `unknown-slots.ts`, the checks that reject a slot
  that a slot recipe does not declare, and `recipe-of.ts`, the types of
  the recipe of a config, for `isolatedDeclarations`, hold the public API
  and its types.
- The other modules are internal:
  - `create-recipe.ts` and `create-slot-recipe.ts` create the recipes of a
    kind, from the config to the cached function, with the modules below.
  - `check-config.ts` checks the shape of a config, and its values with the
    kind's `valueCheck`, when a recipe is created, so that a config from
    untyped code fails with a message that names what is wrong. It is the
    one check of the three packages.
  - `check-names.ts` warns, once, about the variants, options, and slots
    that a config names without declaring, and the properties of a config
    that a recipe does not read, which the types do not catch
    in a config declared before the call. It is the only place that
    writes to the console.
  - `variants.ts` compiles variants into numbered options, so a selection
    becomes an integer key, and lists the variants, options, and defaults
    of a recipe.
  - `selector.ts` caches results by that key.
  - `compose.ts` keeps the configs of each recipe, its layers, and merges
    the layers of a recipe that composes others into one config.
  - `build-recipe.ts` compiles a recipe from one config or merged layers,
    combining the values of each option with the kind's `combine`.
  - `reduce-values.ts` reduces the values of a selection.
  - `slots.ts` turns the values of a slot recipe into entries by slot and
    builds the result of each slot.

## Tests

The property tests compare a recipe kind with a model of its documented
behavior, a slot recipe with a recipe for each slot, and a recipe or slot
recipe that composes others with one config, with and without the
`combine` of its kind.
