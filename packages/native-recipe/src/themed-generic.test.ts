import { describe, expect, expectTypeOf, it } from "vitest";

import type { SlotStyles, VariantsOf } from "./types.js";
import { createSlotStyleRecipe } from "./slot-style-recipe.js";
import { createStyleRecipe } from "./style-recipe.js";
import { createThemedRecipes } from "./themed-recipes.js";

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

describe("a recipe that composes the recipe of a theme", () => {
  const button = themed.createStyleRecipe((theme) => ({
    base: { borderRadius: theme.radius },
    defaultVariants: { size: "md" },
    variants: {
      size: { md: { height: 40 }, sm: { height: 32 } },
      tone: { primary: { backgroundColor: theme.colors.primary } },
    },
  }));

  it("takes its variants and styles", () => {
    const iconButton = createStyleRecipe({
      composes: [button.withTheme(dark)],
      variants: { square: { true: { aspectRatio: 1 } } },
    });

    expectTypeOf<VariantsOf<typeof iconButton>>().toEqualTypeOf<{
      readonly size?: "md" | "sm" | undefined;
      readonly square?: boolean | "false" | "true" | undefined;
      readonly tone: "primary";
    }>();
    expect(iconButton({ square: true, tone: "primary" })).toStrictEqual({
      aspectRatio: 1,
      backgroundColor: "#60a5fa",
      borderRadius: 12,
      height: 40,
    });
    // @ts-expect-error: tone has no default.
    expect(iconButton({ square: true })).toStrictEqual({
      aspectRatio: 1,
      borderRadius: 12,
      height: 40,
    });
  });

  it("takes the slots of a themed slot recipe", () => {
    const card = themed.createSlotStyleRecipe((theme) => ({
      base: { root: { borderRadius: theme.radius } },
      slots: ["root"],
      variants: {},
    }));
    const panel = createSlotStyleRecipe({
      base: { footer: { paddingTop: 8 } },
      composes: [card.withTheme(light)],
      slots: ["footer"],
      variants: {},
    });

    expectTypeOf(panel()).toExtend<SlotStyles<"footer" | "root">>();
    expect(panel()).toStrictEqual({
      footer: { paddingTop: 8 },
      root: { borderRadius: 8 },
    });
  });
});
