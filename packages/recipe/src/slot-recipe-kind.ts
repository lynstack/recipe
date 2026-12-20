import type {
  ComposableKindSlotRecipe,
  ComposedVariants,
  InheritedDefaultedName,
  InheritedSlot,
  RecipeComposition,
} from "./composition.js";
import type {
  KindSlotRecipeConfig,
  KindSlotVariants,
} from "./slot-recipe-config.js";
import type { LooseRecipeKind, RecipeKind } from "./kind.js";
import type { KindRecipe } from "./types.js";
import type { KindSelection } from "./kind-selection.js";
import { slotRecipeCreatorOf } from "./create-slot-recipe.js";

/**
 * Creates slot recipes of one kind, the function that
 * {@link createSlotRecipeKind} returns.
 *
 * @typeParam Value - The value of a slot.
 * @typeParam Result - What a recipe of this kind returns for each slot.
 * @typeParam ValueName - The property that holds the values of a compound
 *   variant, the kind's `valueName`.
 * @param config - The slot recipes it composes, and the slots, base values,
 *   variants, compound variants, and default variants of the slot recipe,
 *   and whether it caches its results.
 * @returns The slot recipe.
 */
type CreateKindSlotRecipe<Value, Result, ValueName extends string = "value"> = <
  const Slot extends string,
  const Variants extends KindSlotVariants<Value>,
  const DefaultedName extends keyof ComposedVariants<Composed, Variants> =
    never,
  const Composed extends readonly ComposableKindSlotRecipe<Value>[] =
    readonly [],
>(
  config: KindSlotRecipeConfig<
    Slot,
    Value,
    Variants,
    DefaultedName,
    Composed,
    ValueName
  >,
) => KindRecipe<
  KindSelection<
    ComposedVariants<Composed, Variants>,
    NoInfer<DefaultedName> | InheritedDefaultedName<Composed, Variants>
  >,
  Readonly<Record<Slot | InheritedSlot<Composed>, Result>>,
  RecipeComposition<
    ComposedVariants<Composed, Variants>,
    NoInfer<DefaultedName> | InheritedDefaultedName<Composed, Variants>,
    Value,
    readonly (Slot | InheritedSlot<Composed>)[]
  >
>;

/**
 * Creates a kind of slot recipe from how it turns the values of each slot
 * into that slot's result, and returns the function that creates slot
 * recipes of that kind. A slot recipe maps a selection of variants to the
 * result of each of several slots, such as the class names or the styles of
 * the elements of a component, as `sva` of `@lynstack/class-recipe` does.
 *
 * @remarks
 * A slot recipe reduces the values of each slot as a recipe of the same
 * kind from {@link createRecipeKind} would: `kind.initial` returns the
 * accumulator for the slot's base value, `kind.reduce` adds the slot's
 * value of each variant's selected option, in the order of `variants`, and
 * of each matching compound variant, in the order of `compoundVariants`,
 * and `kind.finish` turns the accumulator into the slot's result. A slot
 * without values gets the result of its accumulator for an `undefined`
 * base, so every slot is in the result.
 *
 * The result is a frozen object of each slot's result, keyed by slot name
 * in the order of `slots`. With the cache, a slot recipe builds it once for
 * each declared selection and returns the same object for the same
 * variants. The `cache` of a slot recipe's config overrides the kind's.
 * Variants, boolean variants, undeclared options, the `TypeError` for a
 * config with the wrong shape, the warnings about undeclared names and unread
 * properties, and the `variantKeys`, `variantOptions`, and
 * `defaultVariants` properties are as in {@link createRecipeKind}. It also
 * warns about a value for a slot that no config lists in `slots`, which is
 * ignored.
 *
 * A slot recipe composes the slot recipes listed in `composes` as a recipe
 * composes recipes, and has the slots of each, theirs first. With
 * `kind.combine`, the values of each slot are combined as a recipe's are.
 *
 * @typeParam Value - The value of a slot, inferred from the `value`
 *   parameter of `kind.reduce` or the `base` parameter of `kind.initial`.
 * @typeParam Accumulator - What the values of a slot are reduced to,
 *   inferred from `kind.initial`.
 * @typeParam Result - What a slot recipe returns for each slot, inferred
 *   from `kind.finish`, or the accumulator without it.
 * @typeParam ValueName - The property that holds the values of a compound
 *   variant, inferred from `kind.valueName`.
 * @param kind - How a slot recipe turns the values of each slot into its
 *   result, whether it caches its results, and how its configs name and
 *   check their values. The same kind can create recipes with
 *   {@link createRecipeKind}.
 * @returns The function that creates slot recipes of this kind.
 *
 * @example
 * ```ts
 * type Style = Readonly<Record<string, string | number>>;
 *
 * const styleKind = {
 *   initial: (base?: Style): Record<string, string | number> => ({ ...base }),
 *   reduce: (style: Record<string, string | number>, value: Style) =>
 *     Object.assign(style, value),
 *   finish: (style: Record<string, string | number>): Style =>
 *     Object.freeze(style),
 * };
 *
 * const slotStyleRecipe = createSlotRecipeKind(styleKind);
 *
 * const card = slotStyleRecipe({
 *   slots: ["root", "title"],
 *   base: { root: { padding: 16 }, title: { fontSize: 18 } },
 *   variants: {
 *     tone: {
 *       light: { root: { backgroundColor: "white" } },
 *       dark: { root: { backgroundColor: "black" }, title: { color: "white" } },
 *     },
 *   },
 *   compoundVariants: [
 *     { variants: { tone: "dark" }, value: { title: { fontWeight: 600 } } },
 *   ],
 *   defaultVariants: { tone: "light" },
 * });
 *
 * card();
 * // => { root: { padding: 16, backgroundColor: "white" }, title: { fontSize: 18 } }
 *
 * card({ tone: "dark" });
 * // => {
 * //   root: { padding: 16, backgroundColor: "black" },
 * //   title: { fontSize: 18, color: "white", fontWeight: 600 },
 * // }
 *
 * card.variantOptions; // => { tone: ["light", "dark"] }
 * card.defaultVariants; // => { tone: "light" }
 *
 * const dialog = slotStyleRecipe({
 *   composes: [card],
 *   slots: ["footer"],
 *   variants: { tone: { dark: { footer: { borderColor: "white" } } } },
 * });
 *
 * dialog({ tone: "dark" }).footer; // => { borderColor: "white" }
 * ```
 */
function createSlotRecipeKind<
  Value,
  Accumulator,
  Result = Accumulator,
  const ValueName extends string = "value",
>(
  kind: RecipeKind<Value, Accumulator, Result, ValueName>,
): CreateKindSlotRecipe<Value, Result, ValueName>;

function createSlotRecipeKind(kind: LooseRecipeKind): unknown {
  return slotRecipeCreatorOf(kind);
}

export { createSlotRecipeKind };
export type { CreateKindSlotRecipe };
