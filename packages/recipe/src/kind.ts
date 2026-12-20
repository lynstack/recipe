/**
 * Which values a kind of recipe accepts, checked when a recipe is created,
 * for configs from untyped code.
 */
interface ValueCheck {
  /** Whether `value` is a value of the kind. */
  readonly accepts: (value: unknown) => boolean;
  /**
   * What the kind accepts, as the error for another value says after
   * "needs", such as `"a string of classes"`.
   */
  readonly expected: string;
}

/**
 * How a kind of recipe turns the values of a selection into its result,
 * such as by joining class names or merging style objects.
 *
 * @typeParam Value - The value of an option.
 * @typeParam Accumulator - What the values of a selection are reduced to.
 * @typeParam Result - What a recipe of this kind returns.
 * @typeParam ValueName - The name of the value of a compound variant.
 */
interface RecipeKind<
  Value,
  Accumulator,
  Result,
  ValueName extends string = "value",
> {
  /**
   * Returns the accumulator that the values of a selection are reduced
   * into, starting from the recipe's `base`, which is `undefined` when the
   * recipe has none. It is called for each result a recipe builds, so it
   * can return a new object each time.
   */
  readonly initial: (base: Value | undefined) => Accumulator;
  /**
   * Adds a value to the accumulator and returns the accumulator. It is
   * called with the values that apply to a selection, in order of
   * precedence: the value of each variant's selected option, in the order
   * of `variants`, then the value of each matching compound variant, in the
   * order of `compoundVariants`. An option or compound variant whose value
   * is `undefined` adds nothing.
   */
  readonly reduce: (accumulator: Accumulator, value: Value) => Accumulator;
  /**
   * Returns one value that adds to an accumulator what `first` then
   * `second` add. A recipe that composes other recipes calls it when it is
   * created, to combine the bases of its recipes, and the values that its
   * recipes give one option, so that it reduces one value for each, as the
   * one config it stands for would. Without it, such a recipe reduces each
   * value. It must not change `first` or `second`, which other recipes
   * share, and the kind must then follow two rules. In each, the two
   * accumulators must be interchangeable: `finish` returns the same result
   * for both, and again after the same values are reduced into each.
   *
   * - Reducing `first` then `second` into an accumulator gives what
   *   reducing `combine(first, second)` gives.
   * - `initial(base)` gives what reducing `base` into `initial(undefined)`
   *   gives.
   */
  readonly combine?: ((first: Value, second: Value) => Value) | undefined;
  /**
   * Turns the accumulator into the result, for example by freezing it.
   * Without it, the result is the accumulator.
   */
  readonly finish?: ((accumulator: Accumulator) => Result) | undefined;
  /**
   * Whether a recipe builds the result of each declared selection once and
   * returns it again for the same selection, unless its config sets
   * `cache`. Defaults to `true`.
   */
  readonly cache?: boolean | undefined;
  /**
   * The property of a compound variant that holds the value it adds, such
   * as `"className"`, so that a library's configs name it in their own
   * words. Defaults to `"value"`. It cannot be `"variants"`, the property
   * of the condition.
   */
  readonly valueName?: ValueName | undefined;
  /**
   * Which values the kind accepts. Creating a recipe with another value as
   * its base, or in an option or a compound variant, throws a `TypeError`
   * that names where it is, and so does a compound variant without a value
   * that the check does not accept. In a slot recipe, it checks the value
   * of each slot, and a slot may be left out. Without it, the types alone
   * check the values.
   */
  readonly valueCheck?: ValueCheck | undefined;
}

/** A recipe kind in the loose shape the runtime works with. */
interface LooseRecipeKind {
  readonly initial: (base: unknown) => unknown;
  readonly reduce: (accumulator: unknown, value: unknown) => unknown;
  readonly combine?: ((first: unknown, second: unknown) => unknown) | undefined;
  readonly finish?: ((accumulator: unknown) => unknown) | undefined;
  readonly cache?: boolean | undefined;
  readonly valueName?: string | undefined;
  readonly valueCheck?: ValueCheck | undefined;
}

export type { LooseRecipeKind, RecipeKind, ValueCheck };
