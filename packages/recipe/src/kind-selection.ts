import type {
  CompoundCondition,
  DefaultVariants,
  VariantOption,
  VariantSelection,
} from "./types.js";
import type { ComposedVariants } from "./composition.js";

/**
 * Any selection, for variants whose names are not known at compile time,
 * such as `Record<string, Record<string, string>>`.
 */
type AnySelection = Readonly<Record<string, unknown>>;

/**
 * The selection that a recipe made from a `RecipeKind` accepts: the
 * {@link VariantSelection} of its variants, or any selection when the
 * variant names are not known at compile time. A function generic over a
 * config annotates the recipe it returns with it, as
 * `KindRecipe<KindSelection<Variants, DefaultedName>, Result>`.
 *
 * @typeParam Variants - The variant definitions, keyed by variant name.
 * @typeParam DefaultedName - The names of the variants that have a default.
 */
type KindSelection<
  Variants,
  DefaultedName extends keyof Variants,
> = string extends keyof Variants
  ? AnySelection
  : VariantSelection<Variants, DefaultedName>;

/** The condition of a compound variant, or any for unknown variant names. */
type KindCompoundCondition<Variants> = string extends keyof Variants
  ? AnySelection
  : CompoundCondition<Variants>;

/** The default variants of a recipe, or any for unknown variant names. */
type KindDefaultVariants<
  Variants,
  DefaultedName extends keyof Variants,
> = string extends keyof Variants
  ? AnySelection
  : DefaultVariants<Variants, DefaultedName>;

/**
 * The type of `defaultVariants` in a config: the defaults as written,
 * checked. While an editor completes them, TypeScript has not yet inferred
 * their names and takes `never`, which would allow no name, so the type
 * then takes an optional default for each variant. The config of a library
 * built on the engine uses it, so that an editor completes its defaults.
 *
 * Defaults that name only the config's own variants are also checked
 * against these alone, so that a function generic over the recipe that its
 * config composes can give them.
 *
 * @typeParam Variants - The variant definitions of the config, keyed by
 *   variant name.
 * @typeParam DefaultedName - The names of the variants that have a default.
 * @typeParam Composed - The types of the recipes the config composes, as a
 *   list. Defaults to none.
 */
type WrittenDefaults<
  Variants,
  DefaultedName extends keyof ComposedVariants<Composed, Variants>,
  Composed extends readonly unknown[] = readonly [],
> = [DefaultedName] extends [never]
  ? {
      readonly [
        Name in keyof ComposedVariants<Composed, Variants>
      ]?: VariantOption<NoInfer<ComposedVariants<Composed, Variants>>[Name]>;
    }
  : | KindDefaultVariants<ComposedVariants<Composed, Variants>, DefaultedName>
    | OwnDefaults<Variants, DefaultedName>;

/** Defaults that name only variants of `Variants`, or else `never`. */
type OwnDefaults<Variants, DefaultedName> = [DefaultedName] extends [
  keyof Variants,
]
  ? KindDefaultVariants<Variants, DefaultedName>
  : never;

export type {
  KindCompoundCondition,
  KindDefaultVariants,
  KindSelection,
  WrittenDefaults,
};
