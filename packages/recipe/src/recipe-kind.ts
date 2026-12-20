import type {
  ComposableKindRecipe,
  ComposedVariants,
  InheritedDefaultedName,
  RecipeComposition,
} from "./composition.js";
import type { KindRecipeConfig, KindVariants } from "./recipe-config.js";
import type { LooseRecipeKind, RecipeKind } from "./kind.js";
import type { KindRecipe } from "./types.js";
import type { KindSelection } from "./kind-selection.js";
import { recipeCreatorOf } from "./create-recipe.js";

/**
 * Creates recipes of one kind, the function that {@link createRecipeKind}
 * returns.
 *
 * @typeParam Value - The value of an option.
 * @typeParam Result - What a recipe of this kind returns.
 * @typeParam ValueName - The property that holds the value of a compound
 *   variant, the kind's `valueName`.
 * @param config - The base value, variants, compound variants, and default
 *   variants of the recipe, and whether it caches its results.
 * @returns The recipe.
 */
type CreateKindRecipe<Value, Result, ValueName extends string = "value"> = <
  const Variants extends KindVariants<Value>,
  const DefaultedName extends keyof ComposedVariants<Composed, Variants> =
    never,
  const Composed extends readonly ComposableKindRecipe<Value>[] = readonly [],
>(
  config: KindRecipeConfig<Value, Variants, DefaultedName, Composed, ValueName>,
) => KindRecipe<
  KindSelection<
    ComposedVariants<Composed, Variants>,
    NoInfer<DefaultedName> | InheritedDefaultedName<Composed, Variants>
  >,
  Result,
  RecipeComposition<
    ComposedVariants<Composed, Variants>,
    NoInfer<DefaultedName> | InheritedDefaultedName<Composed, Variants>,
    Value,
    undefined
  >
>;

/**
 * Creates a kind of recipe from how it turns the values of a selection into
 * its result, and returns the function that creates recipes of that kind.
 * A recipe maps a selection of variants to a result, as `cva` of
 * `@lynstack/class-recipe` does for class names, for values of any type,
 * such as style objects.
 *
 * @remarks
 * For each selection, a recipe reduces the value of each variant's selected
 * option and the value of each matching compound variant, with
 * `kind.reduce`, into the accumulator that `kind.initial` returns for the
 * recipe's base, then passes it to `kind.finish`. A variant whose only
 * options are `"true"` and `"false"` defaults to `false`, an option that the
 * config does not declare adds no value, and properties of the selection
 * that are not variants are ignored. A recipe's `variantKeys` property lists
 * the names of its variants, `variantOptions` the names of the options of
 * each, and `defaultVariants` the option each uses when a selection leaves
 * it out, so that a library can list every selection of a recipe.
 *
 * Creating a recipe from a config with the wrong shape, such as one without
 * `variants`, throws a `TypeError` that names what is wrong. Creating a
 * recipe also warns once, with `console.warn`, about a default or a
 * compound variant's condition that names a variant or an option that no
 * config of the recipe declares, and about a property of the config that a
 * recipe does not read. A default of such a variant is ignored. A default
 * that is such an option still replaces the default of a composed recipe
 * and the `false` of a boolean variant: a selection that leaves the variant
 * out then gets no value for it, and its result is not cached. A condition
 * on such a variant never matches, and such an option in a condition's list
 * of options is ignored.
 *
 * With the cache, a recipe builds the result of each declared selection
 * once, and calling it again with the same variants returns the same
 * result. Freeze an object result in `kind.finish` so that callers cannot
 * change a result that later calls share. A selection with an undeclared
 * option is built on every call. A recipe keeps up to one result for each
 * combination of declared options; set `cache: false` in the config of a
 * recipe whose variants come from untrusted input, which overrides the kind.
 *
 * When the variant names are not known at compile time, as in a library
 * that passes on a config it received, a recipe accepts any selection.
 *
 * A recipe composes the recipes listed in its config's `composes`, of any
 * kind whose values have its type, as if their configs and its own were one:
 * the accumulator starts from the first base, and the other bases are
 * reduced first; every option of each is declared, with its values reduced
 * in the order of the recipes; their compound variants come before its own;
 * and a variant's default is the last one given. A recipe composed several
 * times counts once. With `kind.combine`, the bases, and the values that
 * the recipes give one option, are combined into one when the recipe is
 * created, so that it reduces one value for each.
 *
 * @typeParam Value - The value of an option, inferred from the `value`
 *   parameter of `kind.reduce` or the `base` parameter of `kind.initial`.
 * @typeParam Accumulator - What the values are reduced to, inferred from
 *   `kind.initial`.
 * @typeParam Result - What a recipe returns, inferred from `kind.finish`,
 *   or the accumulator without it.
 * @typeParam ValueName - The property that holds the value of a compound
 *   variant, inferred from `kind.valueName`.
 * @param kind - How a recipe turns the values of a selection into its
 *   result, whether it caches the result, and how its configs name and
 *   check their values.
 * @returns The function that creates recipes of this kind.
 *
 * @example
 * ```ts
 * type Style = Readonly<Record<string, string | number>>;
 *
 * const styleRecipe = createRecipeKind({
 *   initial: (base?: Style): Record<string, string | number> => ({ ...base }),
 *   reduce: (style, value: Style) => Object.assign(style, value),
 *   combine: (first, second) => ({ ...first, ...second }),
 *   finish: (style): Style => Object.freeze(style),
 * });
 *
 * const text = styleRecipe({
 *   base: { color: "black" },
 *   variants: {
 *     size: { sm: { fontSize: 12 }, lg: { fontSize: 24 } },
 *     muted: { true: { opacity: 0.6 } },
 *   },
 *   compoundVariants: [
 *     { variants: { size: "lg", muted: true }, value: { fontWeight: 300 } },
 *   ],
 *   defaultVariants: { size: "sm" },
 * });
 *
 * text(); // => { color: "black", fontSize: 12 }
 *
 * text({ size: "lg", muted: true });
 * // => { color: "black", fontSize: 24, opacity: 0.6, fontWeight: 300 }
 *
 * text.variantKeys; // => ["size", "muted"]
 * text.variantOptions; // => { size: ["sm", "lg"], muted: ["false", "true"] }
 * text.defaultVariants; // => { size: "sm", muted: "false" }
 *
 * const heading = styleRecipe({
 *   composes: [text],
 *   base: { fontWeight: 700 },
 *   variants: { size: { xl: { fontSize: 32 } } },
 * });
 *
 * heading({ size: "xl" });
 * // => { color: "black", fontWeight: 700, fontSize: 32 }
 * ```
 */
function createRecipeKind<
  Value,
  Accumulator,
  Result = Accumulator,
  const ValueName extends string = "value",
>(
  kind: RecipeKind<Value, Accumulator, Result, ValueName>,
): CreateKindRecipe<Value, Result, ValueName>;

function createRecipeKind(kind: LooseRecipeKind): unknown {
  return recipeCreatorOf(kind);
}

export { createRecipeKind };
export type { CreateKindRecipe };
