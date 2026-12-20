import { describe, expect, expectTypeOf, it } from "vitest";

import type { SlotStyleCompoundVariant } from "./slot-style-recipe.js";
import type { SlotStyles } from "./types.js";
import type { StyleCompoundVariant } from "./style-recipe.js";
import { createSlotStyleRecipe } from "./slot-style-recipe.js";
import { createStyleRecipe } from "./style-recipe.js";

describe("a config declared before the call", () => {
  it("creates a style recipe", () => {
    const config = {
      variants: { size: { sm: { height: 24 } } },
      compoundVariants: [
        { variants: { size: "sm" }, style: { borderWidth: 1 } },
        { variants: { size: "sm" }, style: { opacity: 0.5 } },
      ],
    } as const;
    const recipe = createStyleRecipe(config);

    expect(recipe({ size: "sm" })).toStrictEqual({
      height: 24,
      borderWidth: 1,
      opacity: 0.5,
    });

    expectTypeOf(recipe).returns.toEqualTypeOf<{
      readonly height?: 24;
      readonly borderWidth?: 1;
      readonly opacity?: 0.5;
    }>();
  });

  it("creates a slot style recipe", () => {
    const config = {
      slots: ["root", "icon"],
      variants: { size: { sm: { root: { height: 32 } } } },
      compoundVariants: [
        { variants: { size: "sm" }, styles: { root: { opacity: 0.5 } } },
        { variants: { size: "sm" }, styles: { icon: { width: 16 } } },
      ],
    } as const;
    const recipe = createSlotStyleRecipe(config);

    expect(recipe({ size: "sm" })).toStrictEqual({
      root: { height: 32, opacity: 0.5 },
      icon: { width: 16 },
    });

    expectTypeOf(recipe).returns.toEqualTypeOf<{
      readonly root: { readonly height?: 32; readonly opacity?: 0.5 };
      readonly icon: { readonly width?: 16 };
    }>();
  });
});

describe("a compound variant declared before its config", () => {
  const variants = {
    size: { md: { height: 40 }, sm: { height: 32 } },
    tone: { danger: { backgroundColor: "#dc2626" }, neutral: {} },
  } as const;

  it("adds its style to a recipe", () => {
    const compound: StyleCompoundVariant<typeof variants> = {
      style: { borderWidth: 2 },
      variants: { size: ["md", "sm"], tone: "danger" },
    };
    const box = createStyleRecipe({ compoundVariants: [compound], variants });

    expect(box({ size: "sm", tone: "danger" })).toStrictEqual({
      backgroundColor: "#dc2626",
      borderWidth: 2,
      height: 32,
    });

    const unknownOption: StyleCompoundVariant<typeof variants> = {
      style: {},
      // @ts-expect-error: lg is not an option of size.
      variants: { size: "lg" },
    };

    expect(unknownOption.variants).toStrictEqual({ size: "lg" });
  });

  it("adds its styles to the slots of a slot recipe", () => {
    const compound: SlotStyleCompoundVariant<
      { readonly tone: typeof variants.tone },
      SlotStyles<"label" | "root">
    > = {
      styles: { label: { color: "#ffffff" } },
      variants: { tone: "danger" },
    };
    const field = createSlotStyleRecipe({
      compoundVariants: [compound],
      slots: ["root", "label"],
      variants: {
        tone: { danger: { root: { borderWidth: 1 } }, neutral: {} },
      },
    });

    expect(field({ tone: "danger" })).toStrictEqual({
      label: { color: "#ffffff" },
      root: { borderWidth: 1 },
    });

    const unknownSlot: SlotStyleCompoundVariant<
      { readonly tone: typeof variants.tone },
      SlotStyles<"root">
    > = {
      // @ts-expect-error: label is not a slot.
      styles: { label: { color: "#ffffff" } },
      variants: { tone: "danger" },
    };

    expect(unknownSlot.styles).toStrictEqual({ label: { color: "#ffffff" } });
  });
});
