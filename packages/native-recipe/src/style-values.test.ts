import { describe, expect, expectTypeOf, it } from "vitest";

import { createSlotStyleRecipe } from "./slot-style-recipe.js";
import { createStyleRecipe } from "./style-recipe.js";
import { createThemedRecipes } from "./themed-recipes.js";

interface Theme {
  readonly colors: { readonly primary: string };
  readonly radius: number;
}

const light: Theme = { colors: { primary: "#2563eb" }, radius: 8 };

const themed = createThemedRecipes<Theme>();

describe("the styles of a style recipe's config written in the call", () => {
  it("rejects properties that no style has", () => {
    const recipe = createStyleRecipe({
      // @ts-expect-error colour is not a style property
      base: { colour: "#111827", flex: 1 },
      variants: {
        // @ts-expect-error fontSise is not a style property
        size: { sm: { fontSize: 12, fontSise: 12 } },
      },
      compoundVariants: [
        // @ts-expect-error opactiy is not a style property
        { variants: { size: "sm" }, style: { opacity: 1, opactiy: 0.5 } },
      ],
    });

    expect(recipe({ size: "sm" })).toStrictEqual({
      colour: "#111827",
      flex: 1,
      fontSize: 12,
      fontSise: 12,
      opacity: 1,
      opactiy: 0.5,
    });
  });

  it("rejects values that no style accepts", () => {
    const recipe = createStyleRecipe({
      // @ts-expect-error fontSize is a number
      variants: { size: { sm: { fontSize: "12px" } } },
    });
    const mixed = createStyleRecipe({
      // @ts-expect-error 650 is not a font weight
      base: { borderRadius: 3, fontWeight: 650 },
      variants: {},
    });

    expect(recipe({ size: "sm" })).toStrictEqual({ fontSize: "12px" });
    expect(mixed()).toStrictEqual({ borderRadius: 3, fontWeight: 650 });
  });

  it("accepts compound styles that fit different elements", () => {
    const recipe = createStyleRecipe({
      variants: { tone: { muted: {}, cover: {} } },
      compoundVariants: [
        { variants: { tone: "muted" }, style: { color: "#6b7280" } },
        { variants: { tone: "cover" }, style: { resizeMode: "cover" } },
      ],
    });

    expect(recipe({ tone: "cover" })).toStrictEqual({ resizeMode: "cover" });
  });
});

describe("the styles of a slot style recipe's config written in the call", () => {
  it("rejects properties that no style has", () => {
    const recipe = createSlotStyleRecipe({
      slots: ["root"],
      // @ts-expect-error colour is not a style property
      base: { root: { colour: "#111827", flex: 1 } },
      variants: {
        // @ts-expect-error fontSise is not a style property
        size: { sm: { root: { fontSize: 12, fontSise: 12 } } },
      },
      compoundVariants: [
        {
          variants: { size: "sm" },
          // @ts-expect-error opactiy is not a style property
          styles: { root: { opacity: 1, opactiy: 0.5 } },
        },
      ],
    });

    expect(recipe({ size: "sm" })).toStrictEqual({
      root: {
        colour: "#111827",
        flex: 1,
        fontSize: 12,
        fontSise: 12,
        opacity: 1,
        opactiy: 0.5,
      },
    });
  });
});

describe("the styles of a themed recipe's config", () => {
  it("rejects properties that no style has", () => {
    const variantStyle = themed.createStyleRecipe((theme) => ({
      // @ts-expect-error colour is not a style property
      variants: { tone: { primary: { colour: theme.colors.primary } } },
    }));
    const baseStyle = themed.createStyleRecipe((theme) => ({
      // @ts-expect-error colour is not a style property
      base: { colour: theme.colors.primary },
      variants: {},
    }));
    const compoundStyle = themed.createStyleRecipe(() => ({
      variants: { tone: { primary: {} } },
      compoundVariants: [
        // @ts-expect-error colour is not a style property
        { variants: { tone: "primary" }, style: { colour: "#000000" } },
      ],
    }));
    const slotStyle = themed.createSlotStyleRecipe((theme) => ({
      slots: ["root"],
      // @ts-expect-error colour is not a style property
      base: { root: { colour: theme.colors.primary } },
      variants: {},
    }));

    expect(variantStyle(light, { tone: "primary" })).toStrictEqual({
      colour: "#2563eb",
    });
    expect(baseStyle(light)).toStrictEqual({ colour: "#2563eb" });
    expect(compoundStyle(light, { tone: "primary" })).toStrictEqual({
      colour: "#000000",
    });
    expect(slotStyle(light)).toStrictEqual({ root: { colour: "#2563eb" } });
  });

  it("rejects values that a style property does not take in the base style", () => {
    const literal = themed.createStyleRecipe((theme) => ({
      base: {
        borderRadius: theme.radius,
        // @ts-expect-error "sideways" is not a flex direction
        flexDirection: "sideways",
      },
      variants: {},
    }));
    const textOnly = themed.createStyleRecipe(() => ({
      // @ts-expect-error 650 is not a font weight
      base: { fontWeight: 650 },
      variants: {},
    }));
    const token = themed.createStyleRecipe((theme) => ({
      // @ts-expect-error a color is not a font weight
      base: { fontWeight: theme.colors.primary },
      variants: {},
    }));

    expect(literal(light)).toStrictEqual({
      borderRadius: 8,
      flexDirection: "sideways",
    });
    expect(textOnly(light)).toStrictEqual({ fontWeight: 650 });
    expect(token(light)).toStrictEqual({ fontWeight: "#2563eb" });
  });

  it("rejects values that a style property does not take in the options", () => {
    const optionStyle = themed.createStyleRecipe((theme) => ({
      variants: {
        tone: {
          // @ts-expect-error 650 is not a font weight
          bold: { fontWeight: 650 },
          // @ts-expect-error a theme object is not a color
          primary: { color: theme.colors },
        },
      },
    }));
    const tokenStyle = themed.createStyleRecipe(() => ({
      variants: {
        // @ts-expect-error "middle" is not a text alignment
        align: { center: { textAlign: "middle" } },
        // @ts-expect-error "zoom" is not a resize mode
        fit: { cover: { resizeMode: "zoom" } },
      },
      base: { borderRadius: themed.themeToken.radius },
    }));
    // @ts-expect-error a theme object is not a color, reported at a typed config function
    const optionSlotStyles = themed.createSlotStyleRecipe((theme: Theme) => ({
      slots: ["root", "label"],
      variants: {
        tone: {
          primary: { root: { padding: 4 }, label: { color: theme.colors } },
        },
      },
    }));

    expect(optionStyle(light, { tone: "bold" })).toStrictEqual({
      fontWeight: 650,
    });
    expect(tokenStyle(light, { align: "center", fit: "cover" })).toStrictEqual({
      borderRadius: 8,
      textAlign: "middle",
      resizeMode: "zoom",
    });
    expect(optionSlotStyles(light, { tone: "primary" })).toStrictEqual({
      root: { padding: 4 },
      label: { color: light.colors },
    });
  });

  it("rejects values that a style property does not take in compound variants", () => {
    const compoundStyle = themed.createStyleRecipe((theme) => ({
      variants: { tone: { primary: {} } },
      compoundVariants: [
        {
          variants: { tone: "primary" },
          style: {
            borderRadius: theme.radius,
            // @ts-expect-error "sideways" is not a flex direction
            flexDirection: "sideways",
          },
        },
      ],
    }));
    const compoundSlotStyles = themed.createSlotStyleRecipe((theme) => ({
      slots: ["root"],
      variants: { tone: { primary: {} } },
      compoundVariants: [
        {
          variants: { tone: "primary" },
          styles: {
            root: {
              borderRadius: theme.radius,
              // @ts-expect-error "sideways" is not a flex direction
              flexDirection: "sideways",
            },
          },
        },
      ],
    }));

    expect(compoundStyle(light, { tone: "primary" })).toStrictEqual({
      borderRadius: 8,
      flexDirection: "sideways",
    });
    expect(compoundSlotStyles(light, { tone: "primary" })).toStrictEqual({
      root: { borderRadius: 8, flexDirection: "sideways" },
    });
  });

  it("accepts compound styles that fit different elements", () => {
    const slotStyles = themed.createSlotStyleRecipe((theme) => ({
      slots: ["root"],
      variants: { tone: { muted: {}, cover: {} } },
      compoundVariants: [
        {
          variants: { tone: "muted" },
          styles: { root: { color: theme.colors.primary } },
        },
        {
          variants: { tone: "cover" },
          styles: { root: { resizeMode: "cover" } },
        },
      ],
    }));

    expect(slotStyles(light, { tone: "cover" })).toStrictEqual({
      root: { resizeMode: "cover" },
    });
  });
});

describe("the styles of a config declared before the call", () => {
  it("rejects values that only a text or image style rejects in the options", () => {
    const style = {
      variants: { align: { center: { textAlign: "middle" } } },
    } as const;
    const slotStyles = {
      slots: ["root", "label"],
      variants: { tone: { muted: { label: { color: { light: "#6b7280" } } } } },
    } as const;

    // @ts-expect-error "middle" is not a text alignment
    const recipe = createStyleRecipe(style);
    // @ts-expect-error an object is not a color
    const slotRecipe = createSlotStyleRecipe(slotStyles);

    expect(recipe({ align: "center" })).toStrictEqual({ textAlign: "middle" });
    expect(slotRecipe({ tone: "muted" })).toStrictEqual({
      root: {},
      label: { color: { light: "#6b7280" } },
    });
  });

  it("rejects values that only a text or image style rejects in the base style", () => {
    const text = { base: { textAlign: "middle" }, variants: {} } as const;
    const image = { base: { resizeMode: "zoom" }, variants: {} } as const;
    const slotText = {
      slots: ["root"],
      base: { root: { textAlign: "middle" } },
      variants: {},
    } as const;
    const slotImage = {
      slots: ["root"],
      base: { root: { resizeMode: "zoom" } },
      variants: {},
    } as const;

    // @ts-expect-error "middle" is not a text alignment
    const textRecipe = createStyleRecipe(text);
    // @ts-expect-error "zoom" is not a resize mode
    const imageRecipe = createStyleRecipe(image);
    // @ts-expect-error "middle" is not a text alignment
    const slotTextRecipe = createSlotStyleRecipe(slotText);
    // @ts-expect-error "zoom" is not a resize mode
    const slotImageRecipe = createSlotStyleRecipe(slotImage);

    expect(textRecipe()).toStrictEqual({ textAlign: "middle" });
    expect(imageRecipe()).toStrictEqual({ resizeMode: "zoom" });
    expect(slotTextRecipe()).toStrictEqual({ root: { textAlign: "middle" } });
    expect(slotImageRecipe()).toStrictEqual({ root: { resizeMode: "zoom" } });
  });

  it("rejects values that only a text or image style rejects in compound variants", () => {
    const text = {
      variants: { size: { sm: {} } },
      compoundVariants: [
        { variants: { size: "sm" }, style: { textAlign: "middle" } },
      ],
    } as const;
    const image = {
      variants: { size: { sm: {} } },
      compoundVariants: [
        { variants: { size: "sm" }, style: { resizeMode: "zoom" } },
      ],
    } as const;
    const slotText = {
      slots: ["root"],
      variants: { size: { sm: {} } },
      compoundVariants: [
        { variants: { size: "sm" }, styles: { root: { textAlign: "middle" } } },
      ],
    } as const;
    const slotImage = {
      slots: ["root"],
      variants: { size: { sm: {} } },
      compoundVariants: [
        { variants: { size: "sm" }, styles: { root: { resizeMode: "zoom" } } },
      ],
    } as const;

    // @ts-expect-error "middle" is not a text alignment
    const textRecipe = createStyleRecipe(text);
    // @ts-expect-error "zoom" is not a resize mode
    const imageRecipe = createStyleRecipe(image);
    // @ts-expect-error "middle" is not a text alignment
    const slotTextRecipe = createSlotStyleRecipe(slotText);
    // @ts-expect-error "zoom" is not a resize mode
    const slotImageRecipe = createSlotStyleRecipe(slotImage);

    expect(textRecipe({ size: "sm" })).toStrictEqual({ textAlign: "middle" });
    expect(imageRecipe({ size: "sm" })).toStrictEqual({ resizeMode: "zoom" });
    expect(slotTextRecipe({ size: "sm" })).toStrictEqual({
      root: { textAlign: "middle" },
    });
    expect(slotImageRecipe({ size: "sm" })).toStrictEqual({
      root: { resizeMode: "zoom" },
    });
  });

  it("keeps the variants of a config whose options fit a text style", () => {
    const style = {
      variants: { align: { center: { textAlign: "center" } } },
    } as const;
    const recipe = createStyleRecipe(style);

    expect(recipe({ align: "center" })).toStrictEqual({ textAlign: "center" });

    expectTypeOf(recipe).toBeCallableWith({ align: "center" });

    // @ts-expect-error the variant declares no option "end"
    expect(recipe({ align: "end" })).toStrictEqual({});
  });
});
