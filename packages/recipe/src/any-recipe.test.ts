import { describe, expect, expectTypeOf, it } from "vitest";

import type { KindRecipe, VariantSelection, VariantsOf } from "./types.js";
import type { KindRecipeConfig, KindVariants } from "./recipe-config.js";
import type {
  KindSlotRecipeConfig,
  KindSlotVariants,
} from "./slot-recipe-config.js";
import type { KindSelection } from "./kind-selection.js";
import { createRecipeKind } from "./recipe-kind.js";
import { createSlotRecipeKind } from "./slot-recipe-kind.js";

type Style = Readonly<Record<string, string | number>>;

/** Any recipe, as the docs type it for a function that reads it. */
type AnyStyleRecipe = ((props: never) => Style) &
  Pick<
    KindRecipe<KindSelection<KindVariants<Style>, never>, Style>,
    "variantKeys" | "variantOptions" | "defaultVariants"
  >;

/** Any slot recipe, as the docs type it for a function that reads it. */
type AnySlotStyleRecipe = ((props: never) => Readonly<Record<string, Style>>) &
  Pick<
    KindRecipe<
      KindSelection<KindSlotVariants<Style>, never>,
      Readonly<Record<string, Style>>
    >,
    "variantKeys" | "variantOptions" | "defaultVariants"
  >;

/** Lists the options of each variant of any recipe. */
function listOptions(
  recipe: AnyStyleRecipe | AnySlotStyleRecipe,
): readonly string[] {
  return recipe.variantKeys.flatMap((key) => recipe.variantOptions[key] ?? []);
}

/** The selection of a recipe of any variants, as a library helper types it. */
type AnySelection = KindSelection<
  Readonly<Record<string, Readonly<Record<string, Style>>>>,
  never
>;

/** Lists the variants of a recipe whose every variant is optional. */
function optionalVariantNamesOf(
  recipe: KindRecipe<AnySelection, Style>,
): readonly string[] {
  return recipe.variantKeys;
}

const kind = {
  initial: (base: Style | undefined): Style => ({ ...base }),
  reduce: (style: Style, value: Style): Style => ({ ...style, ...value }),
};
const styleRecipe = createRecipeKind(kind);
const slotStyleRecipe = createSlotRecipeKind(kind);

const box = styleRecipe({
  variants: { size: { sm: { padding: 4 }, md: { padding: 8 } } },
});
const card = slotStyleRecipe({
  slots: ["root", "title"],
  variants: { tone: { dark: { root: { color: "white" } } } },
});

describe("a function that takes any recipe", () => {
  it("takes a recipe with required variants as a function of never", () => {
    expect(box({ size: "sm" })).toStrictEqual({ padding: 4 });
    expect(listOptions(box)).toStrictEqual(["sm", "md"]);
  });

  it("takes a slot recipe with required variants", () => {
    expect(card({ tone: "dark" })).toStrictEqual({
      root: { color: "white" },
      title: {},
    });
    expect(listOptions(card)).toStrictEqual(["dark"]);
  });

  it("takes as a KindRecipe of any selection only optional variants", () => {
    const stack = styleRecipe({
      defaultVariants: { size: "md" },
      variants: { size: { sm: { padding: 4 }, md: { padding: 8 } } },
    });

    expect(optionalVariantNamesOf(stack)).toStrictEqual(["size"]);
    // @ts-expect-error: the function may call box without size.
    expect(optionalVariantNamesOf(box)).toStrictEqual(["size"]);
  });
});

/** Creates a recipe from any config, as a library's own helper does. */
function defineStyle<
  const Variants extends KindVariants<Style>,
  const DefaultedName extends keyof Variants = never,
>(
  config: KindRecipeConfig<Style, Variants, DefaultedName>,
): KindRecipe<KindSelection<Variants, DefaultedName>, Style> {
  return styleRecipe(config);
}

/** Creates a slot recipe from any config, as a library's own helper does. */
function defineSlotStyles<
  const Slot extends string,
  const Variants extends KindSlotVariants<Style>,
  const DefaultedName extends keyof Variants = never,
>(
  config: KindSlotRecipeConfig<Slot, Style, Variants, DefaultedName>,
): KindRecipe<
  KindSelection<Variants, DefaultedName>,
  Readonly<Record<Slot, Style>>
> {
  return slotStyleRecipe(config);
}

describe("the selection of a recipe", () => {
  it("is the selection of its variants when their names are known", () => {
    expect(box({ size: "md" })).toStrictEqual({ padding: 8 });

    expectTypeOf<
      KindSelection<{ size: { sm: Style }; muted: { true: Style } }, never>
    >().toEqualTypeOf<
      VariantSelection<{ size: { sm: Style }; muted: { true: Style } }, never>
    >();
  });

  it("is any selection when the variant names are not known", () => {
    const looseVariants: Readonly<
      Record<string, Readonly<Record<string, Style>>>
    > = { size: { sm: { padding: 4 } } };
    const loose = styleRecipe({
      variants: looseVariants,
    });

    expect(loose({ size: "sm" })).toStrictEqual({ padding: 4 });

    expectTypeOf<
      KindSelection<Readonly<Record<string, Record<string, Style>>>, never>
    >().toEqualTypeOf<Readonly<Record<string, unknown>>>();
  });
});

describe("a function generic over a config", () => {
  it("returns the recipe of its config as a KindRecipe", () => {
    const badge = defineStyle({
      variants: {
        tone: { neutral: { color: "gray" }, danger: { color: "red" } },
      },
      defaultVariants: { tone: "neutral" },
    });

    expect(badge({})).toStrictEqual({ color: "gray" });

    expectTypeOf<VariantsOf<typeof badge>>().toEqualTypeOf<{
      readonly tone?: "neutral" | "danger" | undefined;
    }>();
  });

  it("returns the slot recipe of its config as a KindRecipe", () => {
    const field = defineSlotStyles({
      slots: ["label", "input"],
      variants: { invalid: { true: { input: { borderColor: "red" } } } },
    });

    expect(field({ invalid: true })).toStrictEqual({
      label: {},
      input: { borderColor: "red" },
    });

    expectTypeOf<VariantsOf<typeof field>>().toEqualTypeOf<{
      readonly invalid?: boolean | "true" | "false" | undefined;
    }>();
  });
});
