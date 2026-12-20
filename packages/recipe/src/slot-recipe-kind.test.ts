import { describe, expect, expectTypeOf, it } from "vitest";

import type { KindSlotVariants, SlotValues } from "./slot-recipe-config.js";
import type { NoUnknownSlots, UnknownSlot } from "./unknown-slots.js";
import type { CreateKindSlotRecipe } from "./slot-recipe-kind.js";
import { createSlotRecipeKind } from "./slot-recipe-kind.js";

type Style = Readonly<Record<string, string | number>>;

const styleKind = {
  initial: (base: Style | undefined): Style => ({ ...base }),
  reduce: (style: Style, value: Style): Style => ({ ...style, ...value }),
  finish: (style: Style): Style => Object.freeze(style),
};

const slotStyleRecipe = createSlotRecipeKind(styleKind);

const listRecipe = createSlotRecipeKind({
  initial: (base: string | undefined): readonly string[] =>
    base === undefined ? [] : [base],
  reduce: (list: readonly string[], value: string): readonly string[] => [
    ...list,
    value,
  ],
});

const joinedListKind = {
  initial: (base: string | undefined): readonly string[] =>
    base === undefined ? [] : [base],
  reduce: (list: readonly string[], value: string): readonly string[] => [
    ...list,
    value,
  ],
  finish: (list: readonly string[]): string => list.join(" "),
};

const button = slotStyleRecipe({
  slots: ["root", "icon", "label"],
  base: { root: { borderRadius: 8 }, label: { fontWeight: 600 } },
  variants: {
    tone: {
      primary: { root: { background: "blue" }, label: { color: "white" } },
      ghost: { label: { color: "blue" } },
    },
    size: {
      sm: { root: { height: 32 }, icon: { width: 16 } },
      md: { root: { height: 40 }, icon: { width: 20 } },
    },
    loading: { true: { icon: { opacity: 0.5 } } },
  },
  compoundVariants: [
    {
      variants: { tone: "ghost", loading: true },
      value: { root: { opacity: 0.8 } },
    },
    {
      variants: { tone: ["primary", "ghost"], size: "sm" },
      value: { label: { fontSize: 14 }, root: { height: 30 } },
    },
  ],
  defaultVariants: { tone: "primary", size: "md" },
});

describe(createSlotRecipeKind, () => {
  it("reduces the base and the selected options of each slot", () => {
    expect(button({ tone: "ghost", size: "md" })).toStrictEqual({
      root: { borderRadius: 8, height: 40 },
      icon: { width: 20 },
      label: { fontWeight: 600, color: "blue" },
    });
  });

  it("adds compound values after the options' values, in order", () => {
    expect(button({ tone: "ghost", size: "sm", loading: true })).toStrictEqual({
      root: { borderRadius: 8, height: 30, opacity: 0.8 },
      icon: { width: 16, opacity: 0.5 },
      label: { fontWeight: 600, color: "blue", fontSize: 14 },
    });
  });

  it("gives a slot without values the result of an undefined base", () => {
    const recipe = listRecipe({
      slots: ["root", "icon"],
      variants: { size: { md: { root: "h-10" } } },
    });

    expect(recipe({ size: "md" })).toStrictEqual({ root: ["h-10"], icon: [] });
  });

  it("keys the result by slot in the order of slots", () => {
    expect(Object.keys(button())).toStrictEqual(["root", "icon", "label"]);
  });

  it("applies default variants and boolean defaults", () => {
    expect(button()).toBe(button({ tone: "primary", size: "md" }));
    expect(button({ loading: false })).toBe(button());
    expect(button({ loading: "true" })).toBe(button({ loading: true }));
  });

  it("returns the same frozen result for the same selection", () => {
    const first = button({ size: "sm" });

    expect(button({ tone: "primary", size: "sm" })).toBe(first);
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.root)).toBe(true);
  });

  it("starts each result from new accumulators", () => {
    const small = button({ size: "sm" });
    const medium = button({ size: "md" });

    expect(small.root).toStrictEqual({
      borderRadius: 8,
      background: "blue",
      height: 30,
    });
    expect(medium.root).toStrictEqual({
      borderRadius: 8,
      background: "blue",
      height: 40,
    });
  });

  it("adds nothing for an undeclared option and does not cache it", () => {
    // @ts-expect-error "xl" is not a size option
    const result = button({ size: "xl" });

    expect(result).toStrictEqual({
      root: { borderRadius: 8, background: "blue" },
      icon: {},
      label: { fontWeight: 600, color: "white" },
    });
    // @ts-expect-error "xl" is not a size option
    expect(button({ size: "xl" })).not.toBe(result);
  });

  it("ignores values of undeclared slots and inherited properties", () => {
    const variants: KindSlotVariants<string> = {
      size: { sm: { root: "h-8", icon: "size-4" } },
    };
    const recipe = listRecipe({ slots: ["root", "toString"], variants });

    expect(recipe({ size: "sm" })).toStrictEqual({
      root: ["h-8"],
      toString: [],
    });
  });

  it("returns the accumulators without finish", () => {
    const recipe = listRecipe({
      slots: ["root"],
      base: { root: "rounded" },
      variants: { size: { sm: { root: "h-8" } } },
    });

    expect(recipe({ size: "sm" })).toStrictEqual({ root: ["rounded", "h-8"] });
  });

  it("ignores changes to the config after the recipe is created", () => {
    const slots = ["root"];
    const recipe = listRecipe({
      slots,
      variants: { size: { sm: { root: "h-8" } } },
    });
    slots.push("icon");

    expect(recipe({ size: "sm" })).toStrictEqual({ root: ["h-8"] });
  });

  it("lists its variant names in variantKeys", () => {
    expect(button.variantKeys).toStrictEqual(["tone", "size", "loading"]);

    expectTypeOf(button.variantKeys).toEqualTypeOf<
      readonly ("tone" | "size" | "loading")[]
    >();
  });

  it("lists the options and defaults of its variants", () => {
    expect(button.variantOptions).toStrictEqual({
      tone: ["primary", "ghost"],
      size: ["sm", "md"],
      loading: ["false", "true"],
    });
    expect(button.defaultVariants).toStrictEqual({
      tone: "primary",
      size: "md",
      loading: "false",
    });

    expectTypeOf(button.variantOptions).toEqualTypeOf<{
      readonly tone: readonly ("primary" | "ghost")[];
      readonly size: readonly ("sm" | "md")[];
      readonly loading: readonly ("true" | "false")[];
    }>();
    expectTypeOf(button.defaultVariants).toEqualTypeOf<{
      readonly tone: "primary" | "ghost";
      readonly size: "sm" | "md";
      readonly loading: "true" | "false";
    }>();
  });

  it("infers the selection and the result", () => {
    expect(button()).toStrictEqual({
      root: { borderRadius: 8, background: "blue", height: 40 },
      icon: { width: 20 },
      label: { fontWeight: 600, color: "white" },
    });

    expectTypeOf(button).parameter(0).toEqualTypeOf<
      | {
          readonly tone?: "primary" | "ghost" | undefined;
          readonly size?: "sm" | "md" | undefined;
          readonly loading?: boolean | "true" | "false" | undefined;
        }
      | undefined
    >();
    expectTypeOf(button).returns.toEqualTypeOf<
      Readonly<Record<"root" | "icon" | "label", Style>>
    >();
  });

  it("accepts a config declared beforehand", () => {
    const config = {
      slots: ["root", "icon"],
      variants: { size: { sm: { root: "h-8" }, md: { icon: "size-5" } } },
      compoundVariants: [
        { variants: { size: "sm" }, value: { root: "px-2" } },
        { variants: { size: ["sm", "md"] }, value: { icon: "shrink-0" } },
      ],
      defaultVariants: { size: "md" },
    } as const;
    const recipe = listRecipe(config);

    expect(recipe({ size: "sm" })).toStrictEqual({
      root: ["h-8", "px-2"],
      icon: ["shrink-0"],
    });

    expectTypeOf(recipe).returns.toEqualTypeOf<
      Readonly<Record<"root" | "icon", readonly string[]>>
    >();
  });

  it("requires a variant without a default", () => {
    const recipe = listRecipe({
      slots: ["root"],
      variants: { size: { sm: { root: "h-8" } } },
    });

    // @ts-expect-error size has no default, so it is required
    expect(recipe({})).toStrictEqual({ root: [] });
  });

  it("rejects props declared without as const, whose options are strings", () => {
    const props = { size: "sm" };

    // @ts-expect-error a string is not an option of size
    expect(button(props)).toBe(button({ size: "sm" }));
  });

  it("accepts a boolean prop declared without as const", () => {
    const props = { loading: true };

    expect(button(props)).toBe(button({ loading: true }));
  });

  it("accepts any selection when the variant names are not known", () => {
    const variants: KindSlotVariants<string> = {
      size: { sm: { root: "h-8" } },
    };
    const recipe = listRecipe({ slots: ["root"], variants });

    expect(recipe({ size: "sm", other: 1 })).toStrictEqual({ root: ["h-8"] });

    expectTypeOf(recipe)
      .parameter(0)
      .toEqualTypeOf<Readonly<Record<string, unknown>> | undefined>();
  });

  it("rejects values of undeclared slots", () => {
    const recipe = listRecipe({
      slots: ["root"],
      // @ts-expect-error icon is not a slot
      base: { root: "rounded", icon: "size-4" },
      variants: {
        // @ts-expect-error icon is not a slot
        size: { sm: { root: "h-8", icon: "size-4" } },
      },
      compoundVariants: [
        // @ts-expect-error icon is not a slot
        { variants: { size: "sm" }, value: { icon: "size-4" } },
      ],
    });

    expect(recipe({ size: "sm" })).toStrictEqual({ root: ["rounded", "h-8"] });
  });

  it("rejects values of another type than the kind's values", () => {
    const recipe = listRecipe({
      slots: ["root"],
      // @ts-expect-error a list recipe's values are strings
      variants: { size: { sm: { root: 8 } } },
    });

    expect(recipe({ size: "sm" })).toStrictEqual({ root: [8] });
  });

  it("rejects undeclared options in compound and default variants", () => {
    const recipe = listRecipe({
      slots: ["root"],
      variants: { size: { sm: { root: "h-8" } } },
      compoundVariants: [
        // @ts-expect-error "lg" is not a size option
        { variants: { size: "lg" }, value: { root: "font-bold" } },
      ],
      // @ts-expect-error "lg" is not a size option
      defaultVariants: { size: "lg" },
    });

    expect(recipe({ size: "sm" })).toStrictEqual({ root: ["h-8"] });
  });
});

describe("a slot that a slot recipe's config does not declare", () => {
  it("is rejected in an option, and the option's other slots are not", () => {
    const recipe = listRecipe({
      slots: ["root", "label"],
      variants: {
        size: {
          sm: {
            root: "h-8",
            // @ts-expect-error lable is not a slot
            lable: "text-sm",
          },
        },
      },
    });

    expect(recipe({ size: "sm" })).toStrictEqual({
      root: ["h-8"],
      label: [],
    });
  });
});

describe("the type of a slot that a slot recipe does not declare", () => {
  it("names the slot and the slots the recipe declares", () => {
    const variants = { size: { sm: { lable: "text-sm" } } } as const;

    expectTypeOf<
      NoUnknownSlots<typeof variants, "label" | "root">
    >().toEqualTypeOf<{
      readonly size: {
        readonly sm: {
          readonly lable?: UnknownSlot<"lable", "label" | "root">;
        } & SlotValues<"label" | "root", unknown>;
      };
    }>();

    // @ts-expect-error lable is not a slot
    const recipe = listRecipe({ slots: ["root", "label"], variants });

    expect(recipe({ size: "sm" })).toStrictEqual({ root: [], label: [] });
  });
});

describe("the slots a slot recipe's variants name", () => {
  type SlotVariants = Readonly<
    Record<string, Readonly<Record<string, Readonly<Record<string, Style>>>>>
  >;

  /** The config of a library's slot recipe, which rejects unknown slots. */
  interface SlotConfig<Slot extends string, Variants extends SlotVariants> {
    readonly slots: readonly Slot[];
    readonly variants: Variants & NoUnknownSlots<Variants, NoInfer<Slot>>;
  }

  /** Returns a library's slot recipe config, typed. */
  function slotConfig<
    const Slot extends string,
    const Variants extends SlotVariants,
  >(config: SlotConfig<Slot, Variants>): SlotConfig<Slot, Variants> {
    return config;
  }

  it("rejects a value for a slot that the config does not name", () => {
    const config = slotConfig({
      slots: ["root"],
      variants: { size: { sm: { root: { padding: 4 } } } },
    });
    const unknownSlot = slotConfig({
      slots: ["root"],
      // @ts-expect-error: title is not a slot.
      variants: { size: { sm: { title: { padding: 4 } } } },
    });

    expect(config.variants.size.sm.root).toStrictEqual({ padding: 4 });
    expect(unknownSlot.slots).toStrictEqual(["root"]);

    expectTypeOf<
      NoUnknownSlots<{ size: { sm: { title: Style } } }, "root">
    >().toEqualTypeOf<{
      readonly size: {
        readonly sm: {
          readonly title?: UnknownSlot<"title", "root">;
        } & SlotValues<"root", unknown>;
      };
    }>();
  });
});

describe("a slot recipe whose slots are declared without as const", () => {
  it("takes any string as a slot name", () => {
    const slots = ["root", "title"];
    const wide = listRecipe({
      slots,
      base: { body: "p-4" },
      variants: { size: { sm: { root: "p-2", titel: "text-sm" } } },
    });
    const result = wide({ size: "sm" });

    expectTypeOf(slots).toEqualTypeOf<string[]>();
    expectTypeOf(result).toEqualTypeOf<
      Readonly<Record<string, readonly string[]>>
    >();

    expect(result).toStrictEqual({ root: ["p-2"], title: [] });
  });
});

describe("the function that creates the slot recipes of a kind", () => {
  it("is a CreateKindSlotRecipe of the kind's value and result", () => {
    const joined: CreateKindSlotRecipe<string, string> =
      createSlotRecipeKind(joinedListKind);
    const card = joined({
      slots: ["root", "title"],
      base: { root: "card" },
      variants: { size: { sm: { title: "text-sm" } } },
      defaultVariants: { size: "sm" },
    });

    expect(card()).toStrictEqual({ root: "card", title: "text-sm" });

    expectTypeOf(listRecipe).toEqualTypeOf<
      CreateKindSlotRecipe<string, readonly string[]>
    >();
    expectTypeOf(card)
      .parameter(0)
      .toEqualTypeOf<{ readonly size?: "sm" | undefined } | undefined>();
    expectTypeOf(card).returns.toEqualTypeOf<
      Readonly<Record<"root" | "title", string>>
    >();
  });
});
