import { describe, expect, expectTypeOf, it } from "vitest";

import type {
  Composable,
  ComposedDefaultedName,
  ComposedSlot,
  ComposedVariants,
  InheritedDefaultedName,
  InheritedSlot,
  RecipeComposition,
} from "./composition.js";
import type {
  KindSlotCompoundVariant,
  SlotValues,
} from "./slot-recipe-config.js";
import type { KindCompoundVariant } from "./recipe-config.js";
import { createRecipeKind } from "./recipe-kind.js";
import { createSlotRecipeKind } from "./slot-recipe-kind.js";

type Style = Readonly<Record<string, string | number>>;

const styleKind = {
  initial: (base: Style | undefined): Style => ({ ...base }),
  reduce: (style: Style, value: Style): Style => ({ ...style, ...value }),
};

const styleRecipe = createRecipeKind(styleKind);
const slotStyleRecipe = createSlotRecipeKind(styleKind);

const sizes = {
  size: { md: { padding: 8 }, sm: { padding: 4 } },
} as const;

const tones = {
  tone: { danger: { color: "red" }, neutral: { color: "gray" } },
} as const;

const box = styleRecipe({ defaultVariants: { size: "md" }, variants: sizes });

const card = slotStyleRecipe({
  defaultVariants: { size: "md" },
  slots: ["root"],
  variants: { size: { md: { root: { padding: 8 } }, sm: { root: {} } } },
});

describe("what a recipe passes on to the recipes that compose it", () => {
  it("is its variants, defaulted names, value, and slots", () => {
    expectTypeOf<NonNullable<(typeof box)["~composition"]>>().toEqualTypeOf<
      RecipeComposition<typeof sizes, "size", Style, undefined>
    >();
    expectTypeOf<
      NonNullable<(typeof card)["~composition"]>["slots"]
    >().toEqualTypeOf<readonly "root"[]>();

    expect(box()).toStrictEqual({ padding: 8 });
    expect(card()).toStrictEqual({ root: { padding: 8 } });
  });

  it("exists in the type only", () => {
    expect(Reflect.ownKeys(box)).not.toContain("~composition");
    expect(Reflect.ownKeys(card)).not.toContain("~composition");
  });
});

describe("a composable type", () => {
  it("is a required ~composition property", () => {
    type Composition = RecipeComposition<
      typeof sizes,
      "size",
      Style,
      undefined
    >;

    expectTypeOf<Composable<Composition>>().toEqualTypeOf<{
      readonly "~composition": Composition | undefined;
    }>();
    expectTypeOf(box).toExtend<Composable<Composition>>();

    expect(box.variantKeys).toStrictEqual(["size"]);
  });

  it("adds nothing without a composition", () => {
    expectTypeOf<Composable<unknown>>().toEqualTypeOf<unknown>();

    expect(Object.keys(box)).toStrictEqual([
      "defaultVariants",
      "variantKeys",
      "variantOptions",
    ]);
  });
});

describe("the slots of a slot recipe that composes others", () => {
  it("are its own slots and those of the slot recipes it composes", () => {
    const panel = slotStyleRecipe({
      composes: [card],
      slots: ["footer"],
      variants: {},
    });

    expectTypeOf<
      ComposedSlot<readonly [typeof card], "footer">
    >().toEqualTypeOf<"footer" | "root">();
    expectTypeOf<
      ComposedSlot<readonly [], "footer">
    >().toEqualTypeOf<"footer">();

    expect(panel()).toStrictEqual({ footer: {}, root: { padding: 8 } });
  });

  it("inherits the slots of the slot recipes it composes", () => {
    const panel = slotStyleRecipe({
      base: { root: { margin: 0 } },
      composes: [card],
      slots: ["footer"],
      variants: {},
    });

    expectTypeOf<
      InheritedSlot<readonly [typeof card]>
    >().toEqualTypeOf<"root">();
    expectTypeOf<InheritedSlot<readonly []>>().toEqualTypeOf<never>();

    expect(panel()).toStrictEqual({
      footer: {},
      root: { padding: 8, margin: 0 },
    });
  });
});

describe("the variants of a recipe that composes others", () => {
  it("are its own and those of the recipes it composes", () => {
    type BadgeVariants = ComposedVariants<readonly [typeof box], typeof tones>;

    const compound: KindCompoundVariant<BadgeVariants, Style> = {
      value: { borderWidth: 1 },
      variants: { size: "sm", tone: "danger" },
    };
    const badge = styleRecipe({
      composes: [box],
      compoundVariants: [compound],
      variants: tones,
    });

    expectTypeOf<BadgeVariants>().toEqualTypeOf<{
      readonly size: {
        readonly md: { readonly padding: 8 };
        readonly sm: { readonly padding: 4 };
      };
      readonly tone: {
        readonly danger: { readonly color: "red" };
        readonly neutral: { readonly color: "gray" };
      };
    }>();
    expectTypeOf<ComposedVariants<readonly [], typeof tones>>().toEqualTypeOf<
      typeof tones
    >();

    expect(badge({ size: "sm", tone: "danger" })).toStrictEqual({
      borderWidth: 1,
      color: "red",
      padding: 4,
    });
  });

  it("reject an option that no recipe declares", () => {
    const compound: KindCompoundVariant<
      ComposedVariants<readonly [typeof box], typeof tones>,
      Style
    > = {
      value: { borderWidth: 1 },
      // @ts-expect-error: lg is not an option of size.
      variants: { size: "lg" },
    };
    const badge = styleRecipe({
      composes: [box],
      compoundVariants: [compound],
      variants: tones,
    });

    expect(badge({ size: "sm", tone: "danger" })).toStrictEqual({
      color: "red",
      padding: 4,
    });
  });
});

describe("the defaulted names of a recipe that composes others", () => {
  it("are its own and those of the recipes it composes", () => {
    const badge = styleRecipe({
      composes: [box],
      defaultVariants: { tone: "neutral" },
      variants: tones,
    });

    expectTypeOf<
      ComposedDefaultedName<readonly [typeof box], "tone">
    >().toEqualTypeOf<"size" | "tone">();
    expectTypeOf(badge.defaultVariants).toEqualTypeOf<{
      readonly size: "md" | "sm";
      readonly tone: "danger" | "neutral";
    }>();

    expect(badge.defaultVariants).toStrictEqual({
      size: "md",
      tone: "neutral",
    });
  });

  it("inherits the defaulted names of the recipes it composes", () => {
    const badge = styleRecipe({ composes: [box], variants: tones });

    expectTypeOf<
      InheritedDefaultedName<readonly [typeof box], typeof tones>
    >().toEqualTypeOf<"size">();
    expectTypeOf<
      InheritedDefaultedName<readonly [], typeof tones>
    >().toEqualTypeOf<never>();

    expect(badge.defaultVariants).toStrictEqual({ size: "md" });
  });
});

describe("a compound variant of a recipe", () => {
  it("is declared before the config that lists it", () => {
    const compound: KindCompoundVariant<typeof sizes & typeof tones, Style> = {
      value: { borderWidth: 1 },
      variants: { size: "sm", tone: ["danger", "neutral"] },
    };
    const badge = styleRecipe({
      compoundVariants: [compound],
      variants: { ...sizes, ...tones },
    });

    expect(badge({ size: "sm", tone: "danger" })).toStrictEqual({
      borderWidth: 1,
      color: "red",
      padding: 4,
    });
  });

  it("rejects an option that a variant does not declare", () => {
    const compound: KindCompoundVariant<typeof sizes, Style> = {
      value: { borderWidth: 1 },
      // @ts-expect-error: lg is not an option of size.
      variants: { size: "lg" },
    };
    const sized = styleRecipe({
      compoundVariants: [compound],
      variants: sizes,
    });

    expect(sized({ size: "sm" })).toStrictEqual({ padding: 4 });
  });
});

describe("a compound variant of a slot recipe", () => {
  it("adds values to the slots it names", () => {
    const compound: KindSlotCompoundVariant<
      typeof tones,
      "label" | "root",
      Style
    > = { value: { label: { fontWeight: 700 } }, variants: { tone: "danger" } };
    const field = slotStyleRecipe({
      compoundVariants: [compound],
      slots: ["root", "label"],
      variants: { tone: { danger: { root: { color: "red" } }, neutral: {} } },
    });

    expect(field({ tone: "danger" })).toStrictEqual({
      label: { fontWeight: 700 },
      root: { color: "red" },
    });
  });

  it("rejects a slot that the slot recipe does not name", () => {
    const compound: KindSlotCompoundVariant<typeof tones, "root", Style> = {
      // @ts-expect-error: label is not a slot.
      value: { label: { fontWeight: 700 } },
      variants: { tone: "danger" },
    };
    const field = slotStyleRecipe({
      compoundVariants: [compound],
      slots: ["root"],
      variants: { tone: { danger: { root: { color: "red" } }, neutral: {} } },
    });

    expect(field({ tone: "danger" })).toStrictEqual({ root: { color: "red" } });
  });
});

describe("the values of some slots", () => {
  it("are optional values keyed by slot name", () => {
    const base: SlotValues<"label" | "root", Style> = { root: { padding: 4 } };
    const field = slotStyleRecipe({
      base,
      slots: ["root", "label"],
      variants: {},
    });

    expectTypeOf<SlotValues<"label" | "root", Style>>().toEqualTypeOf<{
      readonly label?: Style | undefined;
      readonly root?: Style | undefined;
    }>();

    expect(field()).toStrictEqual({ label: {}, root: { padding: 4 } });
  });

  it("reject a slot they do not name", () => {
    // @ts-expect-error: label is not a slot.
    const base: SlotValues<"root", Style> = { label: { padding: 4 } };
    const field = slotStyleRecipe({ base, slots: ["root"], variants: {} });

    expect(field()).toStrictEqual({ root: {} });
  });
});
