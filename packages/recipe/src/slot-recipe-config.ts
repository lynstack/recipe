import type {
  ComposableKindSlotRecipe,
  ComposedVariants,
  InheritedSlot,
} from "./composition.js";
import type { KindCompoundVariant, KindVariants } from "./recipe-config.js";
import type { NoUnknownSlots } from "./unknown-slots.js";
import type { WrittenDefaults } from "./kind-selection.js";

/**
 * Values for some of a slot recipe's slots, keyed by slot name.
 *
 * @typeParam Slot - The names of the slots.
 * @typeParam Value - The value of a slot.
 */
type SlotValues<Slot extends string, Value> = {
  readonly [Name in Slot]?: Value | undefined;
};

/**
 * The variants of a {@link KindSlotRecipeConfig}: for each variant name,
 * the values of each slot for each of its options.
 *
 * @typeParam Value - The value of a slot.
 */
type KindSlotVariants<Value> = KindVariants<SlotValues<string, Value>>;

/**
 * Values added to some slots when several variants have particular options
 * at the same time.
 *
 * @typeParam Variants - The variant definitions of the slot recipe.
 * @typeParam Slot - The names of the slots.
 * @typeParam Value - The value of a slot.
 * @typeParam ValueName - The property that holds the values, the kind's
 *   `valueName`.
 */
type KindSlotCompoundVariant<
  Variants,
  Slot extends string,
  Value,
  ValueName extends string = "value",
> = KindCompoundVariant<Variants, SlotValues<Slot, Value>, ValueName>;

/**
 * The configuration of a slot recipe made from a `RecipeKind`.
 *
 * @typeParam Slot - The names of the slots.
 * @typeParam Value - The value of a slot.
 * @typeParam Variants - The variant definitions, keyed by variant name.
 * @typeParam DefaultedName - The names of the variants that have a default.
 * @typeParam Composed - The types of the slot recipes that it composes.
 * @typeParam ValueName - The property that holds the values of a compound
 *   variant, the kind's `valueName`.
 */
interface KindSlotRecipeConfig<
  Slot extends string,
  Value,
  Variants extends KindSlotVariants<Value>,
  DefaultedName extends keyof ComposedVariants<Composed, Variants>,
  Composed extends readonly ComposableKindSlotRecipe<Value>[] = readonly [],
  ValueName extends string = "value",
> {
  /**
   * Slot recipes whose config the recipe adds to its own, in order, as if
   * it were written in one config: their slots and bases first, the values
   * of each of their options before its own, and their compound variants
   * first. A slot recipe composed several times counts once.
   */
  readonly composes?: Composed | undefined;
  /**
   * The names of the slots, in the order of the recipe's result, after
   * those of the slot recipes it composes. A name of a property that every
   * object has, such as `toString`, is not supported.
   */
  readonly slots: readonly Slot[];
  /** The value of each slot that the values of every selection are added to. */
  readonly base?:
    SlotValues<NoInfer<Slot> | InheritedSlot<Composed>, Value> | undefined;
  /** For each variant name, the values of each slot for each of its options. */
  readonly variants: Variants &
    NoUnknownSlots<Variants, NoInfer<Slot>, InheritedSlot<Composed>, Value>;
  /**
   * Values added to some slots when several variants have particular
   * options at the same time, applied in order after the values of the
   * variants' options.
   */
  readonly compoundVariants?:
    | readonly KindSlotCompoundVariant<
        NoInfer<ComposedVariants<Composed, Variants>>,
        NoInfer<Slot> | InheritedSlot<Composed>,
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

export type {
  KindSlotCompoundVariant,
  KindSlotRecipeConfig,
  KindSlotVariants,
  SlotValues,
};
