import type { ComposableKindRecipe, ComposedVariants } from "./composition.js";
import type {
  KindCompoundCondition,
  WrittenDefaults,
} from "./kind-selection.js";
import type { LooseVariants } from "./variants.js";

/**
 * The variants of a {@link KindRecipeConfig}: for each variant name, the
 * value of each of its options.
 *
 * @typeParam Value - The value of an option.
 */
type KindVariants<Value> = LooseVariants<Value>;

/**
 * A value added when several variants have particular options at the same
 * time, under the name that the kind gives it.
 *
 * @typeParam Variants - The variant definitions of the recipe.
 * @typeParam Value - The value of an option.
 * @typeParam ValueName - The property that holds the value, the kind's
 *   `valueName`.
 */
type KindCompoundVariant<
  Variants,
  Value,
  ValueName extends string = "value",
> = {
  /** The options that must all be selected for the value to apply. */
  readonly variants: KindCompoundCondition<Variants>;
} & Readonly<Record<ValueName, Value>>;

/**
 * The configuration of a recipe made from a `RecipeKind`.
 *
 * @typeParam Value - The value of an option.
 * @typeParam Variants - The variant definitions, keyed by variant name.
 * @typeParam DefaultedName - The names of the variants that have a default.
 * @typeParam Composed - The types of the recipes that the recipe composes.
 * @typeParam ValueName - The property that holds the value of a compound
 *   variant, the kind's `valueName`.
 */
interface KindRecipeConfig<
  Value,
  Variants extends KindVariants<Value>,
  DefaultedName extends keyof ComposedVariants<Composed, Variants>,
  Composed extends readonly ComposableKindRecipe<Value>[] = readonly [],
  ValueName extends string = "value",
> {
  /**
   * Recipes whose config the recipe adds to its own, in order, as if it
   * were written in one config: their bases first, the values of each of
   * their options before its own, and their compound variants first. A
   * recipe composed several times counts once.
   */
  readonly composes?: Composed | undefined;
  /** The value that the values of every selection are added to. */
  readonly base?: Value | undefined;
  /** For each variant name, the value of each of its options. */
  readonly variants: Variants;
  /**
   * Values added when several variants have particular options at the same
   * time, applied in order after the values of the variants' options.
   */
  readonly compoundVariants?:
    | readonly KindCompoundVariant<
        NoInfer<ComposedVariants<Composed, Variants>>,
        Value,
        ValueName
      >[]
    | undefined;
  /** The option each variant uses when the recipe is called without it. */
  readonly defaultVariants?:
    | WrittenDefaults<ComposedVariants<Composed, Variants>, DefaultedName>
    | undefined;
  /** Whether the recipe caches its results. Defaults to the kind's `cache`. */
  readonly cache?: boolean | undefined;
}

export type { KindCompoundVariant, KindRecipeConfig, KindVariants };
