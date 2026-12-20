import { describe, expect, expectTypeOf, it } from "vitest";

import type { SlotClassNames, SlotClasses, VariantsOf } from "./types.js";
import type { SlotCompoundVariant, SlotRecipeVariants } from "./slot-recipe.js";
import { createSlotRecipe, sva } from "./slot-recipe.js";

const card = createSlotRecipe({
  slots: ["root", "title"],
  base: { root: "rounded-md", title: "text-label" },
  variants: {
    tone: {
      neutral: { root: "bg-surface" },
      danger: { root: "bg-danger", title: "text-on-danger" },
    },
    size: {
      md: { root: "p-4" },
      sm: { root: "p-2", title: "text-sm" },
    },
  },
  defaultVariants: { size: "md" },
});

describe(createSlotRecipe, () => {
  it("joins base and selected variant classes per slot", () => {
    expect(card({ tone: "danger", size: "sm" })).toStrictEqual({
      root: "rounded-md bg-danger p-2",
      title: "text-label text-on-danger text-sm",
    });
  });

  it("applies default variants when a variant is omitted", () => {
    expect(card({ tone: "neutral" })).toStrictEqual({
      root: "rounded-md bg-surface p-4",
      title: "text-label",
    });
  });

  it("applies default variants when a variant is undefined", () => {
    expect(card({ tone: "neutral", size: undefined })).toStrictEqual(
      card({ tone: "neutral", size: "md" }),
    );
  });

  it("returns an empty string for a slot without classes", () => {
    const recipe = createSlotRecipe({
      slots: ["root", "icon"],
      variants: { size: { md: { root: "h-control" } } },
    });

    expect(recipe({ size: "md" })).toStrictEqual({
      root: "h-control",
      icon: "",
    });
  });

  it("accepts no argument when every variant has a default", () => {
    const recipe = createSlotRecipe({
      slots: ["root"],
      variants: { size: { md: { root: "p-4" }, sm: { root: "p-2" } } },
      defaultVariants: { size: "sm" },
    });

    expect(recipe()).toStrictEqual({ root: "p-2" });
  });

  it("adds classNames after every class of their slot", () => {
    const classNames = card({
      tone: "neutral",
      classNames: { title: "uppercase" },
    });

    expect(classNames).toStrictEqual({
      root: "rounded-md bg-surface p-4",
      title: "text-label uppercase",
    });
  });

  it("freezes the classes of a selection with classNames", () => {
    const classNames = card({
      tone: "neutral",
      classNames: { root: "w-full" },
    });

    expect(classNames).toStrictEqual({
      root: "rounded-md bg-surface p-4 w-full",
      title: "text-label",
    });
    expect(Object.isFrozen(classNames)).toBe(true);
  });

  it("adds compound classes to their slots when every condition matches", () => {
    const recipe = createSlotRecipe({
      slots: ["root", "icon"],
      variants: {
        tone: {
          neutral: { root: "bg-surface" },
          danger: { root: "bg-danger" },
        },
        size: { sm: { icon: "size-4" }, md: { icon: "size-5" } },
      },
      compoundVariants: [
        {
          variants: { tone: "danger", size: ["sm", "md"] },
          classNames: { icon: "text-danger" },
        },
        { variants: { size: "md" }, classNames: { root: "gap-2" } },
      ],
      defaultVariants: { size: "md" },
    });

    expect(recipe({ tone: "danger" })).toStrictEqual({
      root: "bg-danger gap-2",
      icon: "size-5 text-danger",
    });
    expect(recipe({ tone: "neutral", size: "sm" })).toStrictEqual({
      root: "bg-surface",
      icon: "size-4",
    });
  });

  it("accepts compound variants declared before the call", () => {
    const variants = {
      tone: { neutral: { root: "bg-surface" }, danger: { root: "bg-danger" } },
      size: { sm: { icon: "size-4" }, md: { icon: "size-5" } },
    } as const;
    const compoundVariants: readonly SlotCompoundVariant<
      "root" | "icon",
      typeof variants
    >[] = [
      {
        variants: { tone: "danger", size: ["sm", "md"] },
        classNames: { icon: "text-danger" },
      },
    ];
    const recipe = createSlotRecipe({
      slots: ["root", "icon"],
      variants,
      compoundVariants,
    });

    expect(recipe({ tone: "danger", size: "sm" })).toStrictEqual({
      root: "bg-danger",
      icon: "size-4 text-danger",
    });

    const wrong: readonly SlotCompoundVariant<
      "root" | "icon",
      typeof variants
    >[] = [
      // @ts-expect-error label is not a slot
      { variants: { tone: "danger" }, classNames: { label: "text-danger" } },
    ];
    const ignored = createSlotRecipe({
      slots: ["root", "icon"],
      variants,
      compoundVariants: wrong,
    });

    expect(ignored({ tone: "danger", size: "sm" })).toStrictEqual({
      root: "bg-danger",
      icon: "size-4",
    });
  });

  it("infers slot names and variant options", () => {
    expectTypeOf(card).returns.toEqualTypeOf<
      Readonly<Record<"root" | "title", string>>
    >();
    expectTypeOf<VariantsOf<typeof card>>().toEqualTypeOf<{
      readonly tone: "neutral" | "danger";
      readonly size?: "md" | "sm" | undefined;
    }>();
  });

  it("lists the names of its variants", () => {
    expect(card.variantKeys).toStrictEqual(["tone", "size"]);
    expect(Object.isFrozen(card.variantKeys)).toBe(true);

    expectTypeOf(card.variantKeys).toEqualTypeOf<
      readonly ("tone" | "size")[]
    >();
  });

  it("rejects a missing required variant", () => {
    // @ts-expect-error tone has no default, so it is required
    expect(card({ size: "sm" })).toStrictEqual({
      root: "rounded-md p-2",
      title: "text-label text-sm",
    });
  });

  it("rejects an undeclared option and ignores it at runtime", () => {
    // @ts-expect-error "warning" is not a tone option
    expect(card({ tone: "warning" })).toStrictEqual({
      root: "rounded-md p-4",
      title: "text-label",
    });
  });

  it("ignores an undeclared option in the last variant", () => {
    // @ts-expect-error "xl" is not a size option
    expect(card({ tone: "neutral", size: "xl" })).toStrictEqual({
      root: "rounded-md bg-surface",
      title: "text-label",
    });
  });

  it("ignores option names inherited from Object.prototype", () => {
    // @ts-expect-error "toString" is not a tone option
    expect(card({ tone: "toString" })).toStrictEqual({
      root: "rounded-md p-4",
      title: "text-label",
    });
  });

  it("rejects props declared without as const, which widen to string", () => {
    const props = { tone: "danger", size: "sm" };

    expectTypeOf(props).toEqualTypeOf<{ tone: string; size: string }>();

    // @ts-expect-error tone is a string, which may name no option
    expect(card(props)).toStrictEqual({
      root: "rounded-md bg-danger p-2",
      title: "text-label text-on-danger text-sm",
    });
  });

  it("accepts props declared with as const", () => {
    const props = { tone: "danger", size: "sm" } as const;

    expect(card(props)).toStrictEqual({
      root: "rounded-md bg-danger p-2",
      title: "text-label text-on-danger text-sm",
    });
  });

  it("accepts a boolean declared without as const", () => {
    const toggle = createSlotRecipe({
      slots: ["root"],
      variants: { pressed: { true: { root: "ring" } } },
    });
    const props = { pressed: true };

    expectTypeOf(props).toEqualTypeOf<{ pressed: boolean }>();

    expect(toggle(props)).toStrictEqual({ root: "ring" });
  });

  it("rejects undeclared slots and ignores them at runtime", () => {
    const recipe = createSlotRecipe({
      slots: ["root"],
      // @ts-expect-error "title" is not a slot
      base: { title: "text-label" },
      // @ts-expect-error "title" is not a slot
      variants: { size: { md: { root: "p-4", title: "text-label" } } },
      compoundVariants: [
        // @ts-expect-error "title" is not a slot
        { variants: { size: "md" }, classNames: { title: "font-bold" } },
      ],
    });

    expect(recipe({ size: "md" })).toStrictEqual({ root: "p-4" });

    const overridden = recipe({
      size: "md",
      // @ts-expect-error "title" is not a slot
      classNames: { title: "font-bold" },
    });

    expect(overridden).toStrictEqual({ root: "p-4" });
  });

  it("rejects only the undeclared slot of an option", () => {
    const recipe = createSlotRecipe({
      slots: ["root", "label"],
      variants: {
        size: {
          md: {
            root: "p-4",
            // @ts-expect-error lable is not a slot
            lable: "text-label",
          },
        },
      },
    });

    expect(recipe({ size: "md" })).toStrictEqual({ root: "p-4", label: "" });
  });

  it("rejects undeclared default variants", () => {
    const withUnknownOption = createSlotRecipe({
      slots: ["root"],
      variants: { size: { md: { root: "p-4" } } },
      // @ts-expect-error "lg" is not a size option
      defaultVariants: { size: "lg" },
    });
    const withUnknownVariant = createSlotRecipe({
      slots: ["root"],
      variants: { size: { md: { root: "p-4" } } },
      // @ts-expect-error "tone" is not a variant
      defaultVariants: { size: "md", tone: "danger" },
    });

    expect(withUnknownOption({ size: "md" })).toStrictEqual({ root: "p-4" });
    expect(withUnknownVariant({ size: "md" })).toStrictEqual({ root: "p-4" });
  });

  it("reserves classNames as a variant name", () => {
    const recipe = createSlotRecipe({
      slots: ["root"],
      // @ts-expect-error classNames is reserved for overrides
      variants: { classNames: { sm: { root: "p-2" } } },
    });

    expect(
      // @ts-expect-error the overrides cannot also name an option
      recipe({ classNames: { root: "w-full" } }),
    ).toStrictEqual({ root: "w-full" });
  });

  it("treats null classNames as absent", () => {
    const recipe = createSlotRecipe({
      slots: ["root"],
      variants: { size: { md: { root: "p-4" } } },
    });

    // @ts-expect-error classNames cannot be null
    expect(recipe({ classNames: null, size: "md" })).toStrictEqual({
      root: "p-4",
    });
  });

  it("keeps a slot and a variant named __proto__", () => {
    // A computed key defines a property instead of setting the prototype.
    const recipe = createSlotRecipe({
      slots: ["__proto__", "root"],
      base: { ["__proto__"]: "p-2" },
      variants: { ["__proto__"]: { sm: { root: "text-sm" } } },
      defaultVariants: { ["__proto__"]: "sm" },
    });

    const classNames = recipe({ classNames: { ["__proto__"]: "w-full" } });

    expect(Object.getPrototypeOf(classNames)).toBe(Object.prototype);
    expect(Object.entries(classNames)).toStrictEqual([
      ["__proto__", "p-2 w-full"],
      ["root", "text-sm"],
    ]);
  });

  it("ignores changes to the config after the slot recipe is created", () => {
    const slots = ["root"];
    const recipe = createSlotRecipe({
      slots,
      variants: { size: { md: { root: "p-4" } } },
    });

    slots.push("icon");

    expect(recipe({ size: "md" })).toStrictEqual({ root: "p-4" });
  });
});

/** Adds the same classes to every call of a slot recipe. */
function withClassNames<const Slot extends string>(
  recipe: (props: {
    readonly classNames?: SlotClasses<Slot> | undefined;
  }) => SlotClassNames<Slot>,
  classNames: SlotClasses<Slot>,
): SlotClassNames<Slot> {
  return recipe({ classNames });
}

describe("the classNames of a slot recipe", () => {
  it("accept overrides declared before the call", () => {
    const overrides = { title: "uppercase" };
    const typed: SlotClasses<"root" | "title"> = { root: "w-full" };
    const misspelled = { titel: "uppercase" };

    expect(card({ classNames: overrides, tone: "neutral" })).toStrictEqual({
      root: "rounded-md bg-surface p-4",
      title: "text-label uppercase",
    });
    expect(card({ classNames: typed, tone: "neutral" })).toStrictEqual({
      root: "rounded-md bg-surface p-4 w-full",
      title: "text-label",
    });
    expect(
      // @ts-expect-error: titel is not a slot of card.
      card({ classNames: misspelled, tone: "neutral" }),
    ).toStrictEqual({ root: "rounded-md bg-surface p-4", title: "text-label" });
  });

  it("pass through a function of the user's that is generic over the slots", () => {
    const field = sva({
      base: { input: "border", label: "text-sm" },
      slots: ["label", "input"],
      variants: { invalid: { true: { input: "border-red-600" } } },
    });
    const classNames = withClassNames(field, { label: "font-bold" });

    expectTypeOf(classNames).toEqualTypeOf<SlotClassNames<"input" | "label">>();

    expect(classNames).toStrictEqual({
      input: "border",
      label: "text-sm font-bold",
    });
    expect(
      // @ts-expect-error: lable is not a slot of field.
      withClassNames(field, { lable: "font-bold" }),
    ).toStrictEqual({ input: "border", label: "text-sm" });
  });

  it("name the slots of every level of a chain of compositions", () => {
    const level0 = sva({
      slots: ["root"],
      base: { root: "h-8" },
      variants: {},
    });
    const level1 = sva({ composes: [level0], slots: ["icon"], variants: {} });
    const level2 = sva({ composes: [level1], slots: ["label"], variants: {} });
    const level3 = sva({ composes: [level2], slots: ["badge"], variants: {} });
    const level4 = sva({ composes: [level3], slots: ["hint"], variants: {} });

    expectTypeOf<
      NonNullable<NonNullable<Parameters<typeof level4>[0]>["classNames"]>
    >().toEqualTypeOf<
      SlotClasses<"badge" | "hint" | "icon" | "label" | "root">
    >();

    expect(
      level4({ classNames: { hint: "italic", root: "w-full" } }),
    ).toStrictEqual({
      badge: "",
      hint: "italic",
      icon: "",
      label: "",
      root: "h-8 w-full",
    });
    expect(
      // @ts-expect-error: footer is not a slot of level4.
      level4({ classNames: { footer: "p-2" } }),
    ).toStrictEqual(level4());
  });
});

describe("a slot recipe whose slots are declared without as const", () => {
  it("takes any string as a slot name", () => {
    const slots = ["root", "title"];
    const wide = sva({
      base: { body: "p-4" },
      slots,
      variants: { size: { sm: { root: "p-2", titel: "text-sm" } } },
    });
    const classNames = wide({ classNames: { footer: "w-full" }, size: "sm" });

    expectTypeOf(slots).toEqualTypeOf<string[]>();
    expectTypeOf(classNames).toEqualTypeOf<SlotClassNames<string>>();
    expectTypeOf<Parameters<typeof wide>[0]>().toEqualTypeOf<{
      readonly size: "sm";
      readonly classNames?: SlotClasses<string> | undefined;
    }>();
    expectTypeOf(classNames["titel"]).toEqualTypeOf<string | undefined>();

    expect(classNames).toStrictEqual({ root: "p-2", title: "" });
  });
});

describe("a slot recipe with variant names not known at compile time", () => {
  const variants: SlotRecipeVariants = {
    size: { sm: { root: "p-2" }, md: { root: "p-4" } },
  };
  const recipe = createSlotRecipe({ slots: ["root", "title"], variants });

  it("accepts any variant name, an option name, and classNames", () => {
    expect(
      recipe({ size: "sm", classNames: { title: "font-bold" } }),
    ).toStrictEqual({ root: "p-2", title: "font-bold" });

    expectTypeOf<VariantsOf<typeof recipe>>().toEqualTypeOf<
      Readonly<Record<string, string | undefined>>
    >();
  });

  it("rejects an option that is not a string", () => {
    // @ts-expect-error an option is named by a string
    expect(recipe({ size: 1 })).toStrictEqual({ root: "", title: "" });
  });

  it("rejects classNames for undeclared slots", () => {
    // @ts-expect-error tilte is not a slot
    expect(recipe({ classNames: { tilte: "x" } })).toStrictEqual({
      root: "",
      title: "",
    });
  });

  it("accepts classes by slot as an option and ignores them", () => {
    expect(recipe({ size: { root: "x" } })).toStrictEqual({
      root: "",
      title: "",
    });
  });
});

describe("the options and defaults of a slot recipe's variants", () => {
  it("lists the options and defaults of a slot recipe's variants", () => {
    const recipe = createSlotRecipe({
      slots: ["root", "title"],
      variants: {
        size: { 2: { root: "p-2" }, 1: { root: "p-1" } },
        tone: { neutral: { root: "bg-surface" } },
      },
      defaultVariants: { size: 2 },
    });

    expect(recipe.variantOptions).toStrictEqual({
      size: ["1", "2"],
      tone: ["neutral"],
    });
    expect(recipe.defaultVariants).toStrictEqual({ size: "2" });

    expectTypeOf(recipe.variantOptions).toEqualTypeOf<{
      readonly size: readonly ("1" | "2")[];
      readonly tone: readonly "neutral"[];
    }>();
    expectTypeOf(recipe.defaultVariants).toEqualTypeOf<{
      readonly size: "1" | "2";
    }>();
  });

  it("lists every variant when the names are not known", () => {
    const variants: Record<string, Record<string, Record<string, string>>> = {
      size: { sm: { root: "p-2" } },
    };
    const recipe = createSlotRecipe({ slots: ["root"], variants });

    expect(recipe.variantOptions).toStrictEqual({ size: ["sm"] });
    expect(recipe.defaultVariants).toStrictEqual({});

    expectTypeOf(recipe.variantOptions).toEqualTypeOf<
      Readonly<Record<string, readonly string[]>>
    >();
    expectTypeOf(recipe.defaultVariants).toEqualTypeOf<
      Readonly<Record<string, string>>
    >();
  });
});

describe(sva, () => {
  it("is createSlotRecipe", () => {
    expect(sva).toBe(createSlotRecipe);
  });

  it("builds a slot recipe from the same config", () => {
    const field = sva({
      slots: ["label", "input"],
      base: { label: "text-sm", input: "rounded-md border" },
      variants: {
        invalid: {
          true: { label: "text-red-700", input: "border-red-600" },
          false: { input: "border-gray-300" },
        },
      },
    });

    expectTypeOf(field({ invalid: true })).toEqualTypeOf<
      Readonly<Record<"label" | "input", string>>
    >();

    expect(field({ invalid: true })).toStrictEqual({
      label: "text-sm text-red-700",
      input: "rounded-md border border-red-600",
    });
  });
});
