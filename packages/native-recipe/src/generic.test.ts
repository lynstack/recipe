import { describe, expect, expectTypeOf, it } from "vitest";

import type {
  ComposableKindRecipe,
  ComposableKindSlotRecipe,
  ComposedVariants,
  NativeStyle,
  SlotStyles,
  VariantSelection,
  VariantsOf,
} from "./types.js";
import type {
  SlotStyleRecipe,
  SlotStyleRecipeConfig,
  SlotStyleRecipeVariants,
} from "./slot-style-recipe.js";
import type {
  StyleRecipe,
  StyleRecipeConfig,
  StyleRecipeVariants,
} from "./style-recipe.js";
import type { ThemedRecipe } from "./themed-recipes.js";
import { createSlotStyleRecipe } from "./slot-style-recipe.js";
import { createStyleRecipe } from "./style-recipe.js";
import { createThemedRecipes } from "./themed-recipes.js";

const badge = createStyleRecipe({
  base: { borderRadius: 6, padding: 4 },
  variants: {
    tone: {
      neutral: { backgroundColor: "#f3f4f6" },
      danger: { backgroundColor: "#dc2626", borderWidth: 1 },
    },
    size: {
      md: { padding: 8 },
      sm: { height: 24 },
    },
  },
  defaultVariants: { size: "md" },
});

/** Creates a recipe from any config, as a library's own helper does. */
function defineStyleRecipe<
  const Variants extends StyleRecipeVariants,
  const DefaultedName extends keyof Variants = never,
>(
  config: StyleRecipeConfig<Variants, NativeStyle, readonly [], DefaultedName>,
): StyleRecipe<VariantSelection<Variants, DefaultedName>, NativeStyle> {
  return createStyleRecipe(config);
}

/** Creates a slot recipe from any config, as a library's own helper does. */
function defineSlotStyleRecipe<
  const Slot extends string,
  const Variants extends SlotStyleRecipeVariants,
  const DefaultedName extends keyof Variants = never,
>(
  config: SlotStyleRecipeConfig<
    Slot,
    Variants,
    SlotStyles<Slot>,
    readonly [],
    DefaultedName
  >,
): SlotStyleRecipe<
  VariantSelection<Variants, DefaultedName>,
  SlotStyles<Slot>
> {
  return createSlotStyleRecipe(config);
}

describe("a function generic over a config", () => {
  it("returns the recipe of its config as a StyleRecipe", () => {
    const chip = defineStyleRecipe({
      variants: { tone: { neutral: { opacity: 0.5 }, danger: { opacity: 1 } } },
      defaultVariants: { tone: "neutral" },
    });

    expect(chip()).toStrictEqual({ opacity: 0.5 });

    expectTypeOf<Parameters<typeof chip>[0]>().toEqualTypeOf<
      { readonly tone?: "neutral" | "danger" | undefined } | undefined
    >();
  });

  it("returns the slot recipe of its config as a SlotStyleRecipe", () => {
    const field = defineSlotStyleRecipe({
      slots: ["label", "input"],
      variants: { size: { sm: { input: { height: 24 } } } },
    });

    expect(field({ size: "sm" })).toStrictEqual({
      label: {},
      input: { height: 24 },
    });

    expectTypeOf<Parameters<typeof field>[0]>().toEqualTypeOf<{
      readonly size: "sm";
    }>();
  });
});

/** Creates a recipe that may compose others, as a library's helper does. */
function defineComposedStyleRecipe<
  const Variants extends StyleRecipeVariants,
  const DefaultedName extends keyof ComposedVariants<Composed, Variants> =
    never,
  const Composed extends readonly ComposableKindRecipe<NativeStyle>[] =
    readonly [],
>(
  config: StyleRecipeConfig<
    Variants,
    never,
    readonly [],
    DefaultedName,
    Composed
  >,
): ReturnType<
  typeof createStyleRecipe<
    Variants,
    never,
    readonly [],
    DefaultedName,
    Composed
  >
> {
  return createStyleRecipe(config);
}

describe("a function generic over a config that composes recipes", () => {
  it("returns a recipe with the variants of the recipes it composes", () => {
    const iconBadge = defineComposedStyleRecipe({
      composes: [badge],
      variants: { size: { icon: { width: 24 } } },
    });

    expect(iconBadge({ tone: "neutral", size: "icon" })).toStrictEqual({
      borderRadius: 6,
      padding: 4,
      backgroundColor: "#f3f4f6",
      width: 24,
    });

    expectTypeOf<Parameters<typeof iconBadge>[0]>().toEqualTypeOf<{
      readonly tone: "neutral" | "danger";
      readonly size?: "md" | "sm" | "icon" | undefined;
    }>();
  });

  it("names a slot recipe that a slot recipe can compose", () => {
    const card = createSlotStyleRecipe({
      slots: ["root"],
      variants: { size: { sm: { root: { padding: 4 } } } },
    });

    expect(card({ size: "sm" })).toStrictEqual({ root: { padding: 4 } });

    expectTypeOf(card).toExtend<ComposableKindSlotRecipe<NativeStyle>>();
    expectTypeOf(badge).not.toExtend<ComposableKindSlotRecipe<NativeStyle>>();
    expectTypeOf<
      keyof ComposedVariants<
        readonly [typeof card],
        { readonly tone: { readonly loud: { readonly root: NativeStyle } } }
      >
    >().toEqualTypeOf<"size" | "tone">();
  });
});

const field = createSlotStyleRecipe({
  slots: ["root", "label"],
  base: { root: { gap: 4 }, label: { fontSize: 14 } },
  variants: { invalid: { true: { label: { color: "#b91c1c" } } } },
});

/** Adds a footer to any slot recipe, as a library's own helper does. */
function withFooter<const Base extends ComposableKindSlotRecipe<NativeStyle>>(
  base: Base,
): ReturnType<
  typeof createSlotStyleRecipe<
    "footer",
    {
      readonly dense: {
        readonly true: { readonly footer: { readonly paddingTop: 8 } };
      };
    },
    { readonly footer: { readonly paddingTop: 16 } },
    readonly [],
    never,
    readonly [Base]
  >
> {
  return createSlotStyleRecipe({
    composes: [base],
    slots: ["footer"],
    base: { footer: { paddingTop: 16 } },
    variants: { dense: { true: { footer: { paddingTop: 8 } } } },
  });
}

/** Adds a footer, and a style for a slot that no recipe declares. */
function withIcon<const Base extends ComposableKindSlotRecipe<NativeStyle>>(
  base: Base,
): ReturnType<
  typeof createSlotStyleRecipe<
    "footer",
    {
      readonly dense: {
        readonly true: { readonly footer: { readonly paddingTop: 8 } };
      };
    },
    { readonly icon: { readonly width: 16 } },
    readonly [],
    never,
    readonly [Base]
  >
> {
  return createSlotStyleRecipe({
    composes: [base],
    slots: ["footer"],
    // @ts-expect-error: icon is not a slot of the recipe.
    base: { icon: { width: 16 } },
    variants: { dense: { true: { footer: { paddingTop: 8 } } } },
  });
}

describe("a slot style recipe in a function generic over the slot recipe it composes", () => {
  it("accepts its own slots", () => {
    const footed = withFooter(field);

    expect(footed({ dense: true })).toStrictEqual({
      root: { gap: 4 },
      label: { fontSize: 14 },
      footer: { paddingTop: 8 },
    });

    expectTypeOf(footed.variantKeys).toEqualTypeOf<
      readonly ("invalid" | "dense")[]
    >();
  });

  it("rejects a slot that it does not declare", () => {
    expect(withIcon(field)()).toStrictEqual({
      root: { gap: 4 },
      label: { fontSize: 14 },
      footer: {},
    });
  });
});

interface Theme {
  readonly colors: { readonly primary: string; readonly surface: string };
  readonly radius: number;
}

const light: Theme = {
  colors: { primary: "#2563eb", surface: "#ffffff" },
  radius: 8,
};

const dark: Theme = {
  colors: { primary: "#60a5fa", surface: "#111827" },
  radius: 12,
};

const themed = createThemedRecipes<Theme>();

/** Creates a themed recipe from any config, as a library's helper does. */
function defineThemed<
  const Variants extends StyleRecipeVariants,
  const DefaultedName extends keyof Variants = never,
>(
  config: (
    theme: Theme,
  ) => StyleRecipeConfig<Variants, NativeStyle, readonly [], DefaultedName>,
): ThemedRecipe<Theme, VariantSelection<Variants, DefaultedName>, NativeStyle> {
  return themed.createStyleRecipe(config);
}

/** Creates a themed recipe, typed as the themed creator types it. */
function defineThemedAsCreated<
  const Variants extends StyleRecipeVariants,
  const DefaultedName extends keyof Variants = never,
>(
  config: (
    theme: Theme,
  ) => StyleRecipeConfig<Variants, never, readonly [], DefaultedName>,
): ReturnType<
  typeof themed.createStyleRecipe<Variants, never, readonly [], DefaultedName>
> {
  return themed.createStyleRecipe(config);
}

describe("a function generic over the variants of a themed recipe", () => {
  it("returns a ThemedRecipe of the selection of its variants", () => {
    const pill = defineThemed((theme) => ({
      defaultVariants: { tone: "primary" },
      variants: {
        tone: {
          primary: { backgroundColor: theme.colors.primary },
          surface: { backgroundColor: theme.colors.surface },
        },
      },
    }));

    expectTypeOf<
      VariantsOf<ReturnType<typeof pill.withTheme>>
    >().toEqualTypeOf<{ readonly tone?: "primary" | "surface" | undefined }>();

    expect(pill(light)).toStrictEqual({ backgroundColor: "#2563eb" });
    expect(pill(dark, { tone: "surface" })).toStrictEqual({
      backgroundColor: "#111827",
    });
    // @ts-expect-error: outline is not an option of tone.
    expect(pill(light, { tone: "outline" })).toStrictEqual({});
  });

  it("returns the type that the themed creator returns", () => {
    const chip = defineThemedAsCreated((theme) => ({
      variants: {
        size: { md: { borderRadius: theme.radius, height: 40 } },
      },
    }));

    expectTypeOf(chip(light, { size: "md" })).toEqualTypeOf<{
      readonly borderRadius?: number;
      readonly height?: 40;
    }>();

    expect(chip(dark, { size: "md" })).toStrictEqual({
      borderRadius: 12,
      height: 40,
    });
    // @ts-expect-error: size has no default.
    expect(chip(light)).toStrictEqual({});
  });
});

/** Adds a size with a default to any slot recipe, as a library's helper does. */
function withSize<const Base extends ComposableKindSlotRecipe<NativeStyle>>(
  base: Base,
): ReturnType<
  typeof createSlotStyleRecipe<
    "footer",
    {
      readonly size: {
        readonly sm: { readonly footer: { readonly height: 32 } };
        readonly md: { readonly footer: { readonly height: 40 } };
      };
    },
    never,
    readonly [],
    "size",
    readonly [Base]
  >
> {
  return createSlotStyleRecipe({
    composes: [base],
    slots: ["footer"],
    variants: {
      size: { sm: { footer: { height: 32 } }, md: { footer: { height: 40 } } },
    },
    defaultVariants: { size: "md" },
  });
}

describe("a default in a function generic over the slot recipe it composes", () => {
  it("applies to the recipe's own variant", () => {
    expect(withSize(field)()).toStrictEqual({
      root: { gap: 4 },
      label: { fontSize: 14 },
      footer: { height: 40 },
    });
  });
});
