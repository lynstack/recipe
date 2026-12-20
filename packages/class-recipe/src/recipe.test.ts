import { describe, expect, expectTypeOf, it } from "vitest";

import type { CompoundVariant, RecipeVariants } from "./recipe.js";
import { createRecipe, cva } from "./recipe.js";
import type { VariantsOf } from "./types.js";

const badge = createRecipe({
  base: "rounded-md",
  variants: {
    tone: {
      neutral: "bg-surface",
      danger: "bg-danger text-on-danger",
    },
    size: {
      md: "p-4",
      sm: "p-2",
    },
  },
  defaultVariants: { size: "md" },
});

describe(createRecipe, () => {
  it("joins base and selected variant classes", () => {
    expect(badge({ tone: "danger", size: "sm" })).toBe(
      "rounded-md bg-danger text-on-danger p-2",
    );
  });

  it("applies default variants when a variant is omitted", () => {
    expect(badge({ tone: "neutral" })).toBe("rounded-md bg-surface p-4");
  });

  it("applies default variants when a variant is undefined", () => {
    expect(badge({ tone: "neutral", size: undefined })).toBe(
      badge({ tone: "neutral", size: "md" }),
    );
  });

  it("skips an option without classes", () => {
    const recipe = createRecipe({
      variants: { emphasis: { muted: "opacity-70", strong: "" } },
    });

    expect(recipe({ emphasis: "strong" })).toBe("");
  });

  it("accepts no argument when every variant has a default", () => {
    const recipe = createRecipe({
      variants: { size: { md: "p-4", sm: "p-2" } },
      defaultVariants: { size: "sm" },
    });

    expect(recipe()).toBe("p-2");

    expectTypeOf(recipe).parameter(0).toEqualTypeOf<
      | {
          readonly size?: "md" | "sm" | undefined;
          readonly className?: string | undefined;
        }
      | undefined
    >();
  });

  it("adds className after every class of the recipe", () => {
    expect(badge({ tone: "neutral", className: "w-full" })).toBe(
      "rounded-md bg-surface p-4 w-full",
    );
  });

  it("ignores an empty or undefined className", () => {
    expect(badge({ tone: "neutral", className: "" })).toBe(
      "rounded-md bg-surface p-4",
    );
    expect(badge({ tone: "neutral", className: undefined })).toBe(
      "rounded-md bg-surface p-4",
    );
  });

  it("infers variant options", () => {
    expectTypeOf(badge).returns.toEqualTypeOf<string>();
    expectTypeOf<VariantsOf<typeof badge>>().toEqualTypeOf<{
      readonly tone: "neutral" | "danger";
      readonly size?: "md" | "sm" | undefined;
    }>();
  });

  it("lists the names of its variants", () => {
    const recipe = createRecipe({ variants: { 2: { sm: "p-2" } } });

    expect(badge.variantKeys).toStrictEqual(["tone", "size"]);
    expect(recipe.variantKeys).toStrictEqual(["2"]);
    expect(Object.isFrozen(badge.variantKeys)).toBe(true);

    expectTypeOf(badge.variantKeys).toEqualTypeOf<
      readonly ("tone" | "size")[]
    >();
    expectTypeOf(recipe.variantKeys).toEqualTypeOf<readonly "2"[]>();
  });

  it("lists no variant names without variants", () => {
    const recipe = createRecipe({ base: "p-2", variants: {} });

    expect(recipe.variantKeys).toStrictEqual([]);

    expectTypeOf(recipe.variantKeys).toEqualTypeOf<readonly never[]>();
  });

  it("rejects a missing required variant", () => {
    // @ts-expect-error tone has no default, so it is required
    expect(badge({ size: "sm" })).toBe("rounded-md p-2");
    // @ts-expect-error tone has no default, so the argument is required
    expect(badge()).toBe("rounded-md p-4");
  });

  it("rejects an undeclared option and ignores it at runtime", () => {
    // @ts-expect-error "warning" is not a tone option
    expect(badge({ tone: "warning" })).toBe("rounded-md p-4");
  });

  it("ignores an undeclared option in the last variant", () => {
    // @ts-expect-error "xl" is not a size option
    expect(badge({ tone: "neutral", size: "xl" })).toBe(
      "rounded-md bg-surface",
    );
  });

  it("ignores option names inherited from Object.prototype", () => {
    // @ts-expect-error "toString" is not a tone option
    expect(badge({ tone: "toString" })).toBe("rounded-md p-4");
  });

  it("rejects props declared without as const, which widen to string", () => {
    const props = { tone: "danger", size: "sm" };

    expectTypeOf(props).toEqualTypeOf<{ tone: string; size: string }>();

    // @ts-expect-error tone is a string, which may name no option
    expect(badge(props)).toBe("rounded-md bg-danger text-on-danger p-2");
  });

  it("accepts props declared with as const", () => {
    const props = { tone: "danger", size: "sm" } as const;

    expect(badge(props)).toBe("rounded-md bg-danger text-on-danger p-2");
  });

  it("accepts a boolean declared without as const", () => {
    const toggle = createRecipe({ variants: { pressed: { true: "ring" } } });
    const props = { pressed: true };

    expectTypeOf(props).toEqualTypeOf<{ pressed: boolean }>();

    expect(toggle(props)).toBe("ring");
  });

  it("rejects undeclared default variants", () => {
    const withUnknownOption = createRecipe({
      variants: { size: { md: "p-4" } },
      // @ts-expect-error "lg" is not a size option
      defaultVariants: { size: "lg" },
    });
    const withUnknownVariant = createRecipe({
      variants: { size: { md: "p-4" } },
      // @ts-expect-error "tone" is not a variant
      defaultVariants: { size: "md", tone: "danger" },
    });

    expect(withUnknownOption({ size: "md" })).toBe("p-4");
    expect(withUnknownVariant({ size: "md" })).toBe("p-4");
  });

  it("reserves className as a variant name", () => {
    const recipe = createRecipe({
      // @ts-expect-error className is reserved for overrides
      variants: { className: { sm: "p-2" } },
    });

    expect(recipe({ className: "sm" })).toBe("p-2 sm");
  });

  it("never matches a compound condition on an undeclared variant", () => {
    const variants: RecipeVariants = { size: { sm: "p-2" } };
    const recipe = createRecipe({
      compoundVariants: [{ className: "ring-2", variants: { tone: "danger" } }],
      defaultVariants: { size: "sm" },
      variants,
    });

    expect(recipe({ tone: "danger" })).toBe("p-2");
    expect(recipe({ tone: "neutral" })).toBe("p-2");
  });

  it("treats null props as absent", () => {
    const recipe = createRecipe({
      defaultVariants: { size: "md" },
      variants: { size: { md: "p-4", sm: "p-2" } },
    });

    // @ts-expect-error props cannot be null
    expect(recipe(null)).toBe("p-4");
  });

  it("ignores changes to the config after the recipe is created", () => {
    const options: Record<string, string> = { md: "p-4", sm: "p-2" };
    const recipe = createRecipe({ variants: { size: options } });

    options["sm"] = "p-1";

    expect(recipe({ size: "sm" })).toBe("p-2");
  });
});

describe("the variants of a recipe", () => {
  it("accepts compound variants declared before the call", () => {
    const variants = {
      tone: { neutral: "bg-surface", danger: "bg-danger" },
      size: { sm: "p-2", md: "p-4" },
    } as const;
    const compoundVariants: readonly CompoundVariant<typeof variants>[] = [
      { variants: { tone: "danger", size: ["sm", "md"] }, className: "ring" },
    ];
    const recipe = createRecipe({ variants, compoundVariants });

    expect(recipe({ tone: "danger", size: "sm" })).toBe("bg-danger p-2 ring");
    expect(recipe({ tone: "neutral", size: "sm" })).toBe("bg-surface p-2");

    const wrong: readonly CompoundVariant<typeof variants>[] = [
      // @ts-expect-error "warning" is not a tone option
      { variants: { tone: "warning" }, className: "ring" },
    ];
    const ignored = createRecipe({ variants, compoundVariants: wrong });

    expect(ignored({ tone: "danger", size: "md" })).toBe("bg-danger p-4");
  });

  it("adds compound classes when every condition matches", () => {
    const recipe = createRecipe({
      variants: {
        tone: { neutral: "bg-surface", danger: "bg-danger" },
        size: { sm: "p-2", md: "p-4", lg: "p-6" },
      },
      compoundVariants: [
        { variants: { tone: "danger", size: "lg" }, className: "font-bold" },
        { variants: { size: ["sm", "md"] }, className: "text-sm" },
        { variants: { tone: "danger" }, className: "ring-2" },
      ],
    });

    expect(recipe({ tone: "danger", size: "lg" })).toBe(
      "bg-danger p-6 font-bold ring-2",
    );
    expect(recipe({ tone: "danger", size: "sm" })).toBe(
      "bg-danger p-2 text-sm ring-2",
    );
    expect(recipe({ tone: "neutral", size: "md" })).toBe(
      "bg-surface p-4 text-sm",
    );
    expect(recipe({ tone: "neutral", size: "lg" })).toBe("bg-surface p-6");
  });

  it("matches compound conditions against default variants", () => {
    const recipe = createRecipe({
      variants: {
        tone: { neutral: "bg-surface", danger: "bg-danger" },
        size: { sm: "p-2", md: "p-4" },
      },
      compoundVariants: [
        { variants: { tone: "danger", size: "md" }, className: "font-bold" },
      ],
      defaultVariants: { size: "md" },
    });

    expect(recipe({ tone: "danger" })).toBe("bg-danger p-4 font-bold");
  });

  it("does not match a compound condition on an omitted variant", () => {
    const recipe = createRecipe({
      variants: { tone: { neutral: "bg-surface", danger: "bg-danger" } },
      compoundVariants: [{ variants: { tone: "danger" }, className: "ring-2" }],
    });

    // @ts-expect-error tone has no default, so it is required
    expect(recipe({})).toBe("");
  });

  it("accepts booleans for options named true and false", () => {
    const recipe = createRecipe({
      variants: {
        disabled: { true: "opacity-50", false: "cursor-pointer" },
        size: { sm: "p-2", md: "p-4" },
      },
      compoundVariants: [
        { variants: { disabled: true, size: "md" }, className: "grayscale" },
      ],
      defaultVariants: { disabled: false, size: "sm" },
    });

    expect(recipe()).toBe("cursor-pointer p-2");
    expect(recipe({ disabled: true, size: "md" })).toBe(
      "opacity-50 p-4 grayscale",
    );
    expect(recipe({ disabled: "true", size: "md" })).toBe(
      "opacity-50 p-4 grayscale",
    );
  });

  it("makes a boolean variant optional and defaults it to false", () => {
    const recipe = createRecipe({
      variants: {
        disabled: { true: "opacity-50", false: "cursor-pointer" },
        loading: { true: "cursor-wait" },
      },
    });

    expectTypeOf(recipe).parameter(0).toEqualTypeOf<
      | {
          readonly disabled?: "true" | "false" | boolean | undefined;
          readonly loading?: "true" | "false" | boolean | undefined;
          readonly className?: string | undefined;
        }
      | undefined
    >();

    expect(recipe()).toBe("cursor-pointer");
    expect(recipe({ loading: "false" })).toBe("cursor-pointer");
    expect(recipe({ disabled: true, loading: true })).toBe(
      "opacity-50 cursor-wait",
    );
    expect(recipe({ loading: false })).toBe("cursor-pointer");
  });

  it("matches a compound condition on a boolean variant's default", () => {
    const recipe = createRecipe({
      variants: {
        loading: { true: "cursor-wait" },
        tone: { neutral: "bg-surface", danger: "bg-danger" },
      },
      compoundVariants: [
        { variants: { loading: false, tone: "danger" }, className: "ring-2" },
      ],
    });

    expect(recipe({ tone: "danger" })).toBe("bg-danger ring-2");
    expect(recipe({ tone: "danger", loading: true })).toBe(
      "cursor-wait bg-danger",
    );
  });

  it("accepts option names that are numbers", () => {
    const recipe = createRecipe({
      variants: { level: { 1: "text-3xl", 2: "text-2xl" } },
    });

    expectTypeOf(recipe).parameter(0).toEqualTypeOf<{
      readonly level: "1" | "2" | 1 | 2;
      readonly className?: string | undefined;
    }>();

    expect(recipe({ level: "2" })).toBe("text-2xl");
    expect(recipe({ level: 1 })).toBe("text-3xl");
  });

  it("rejects undeclared compound conditions", () => {
    const recipe = createRecipe({
      variants: { size: { sm: "p-2", md: "p-4" } },
      compoundVariants: [
        // @ts-expect-error "lg" is not a size option
        { variants: { size: "lg" }, className: "text-lg" },
        // @ts-expect-error "tone" is not a variant
        { variants: { tone: "danger" }, className: "ring-2" },
      ],
    });

    expect(recipe({ size: "md" })).toBe("p-4");
  });

  it("lists the options and defaults of a recipe's variants", () => {
    const button = createRecipe({
      variants: {
        tone: { neutral: "bg-surface", danger: "bg-danger" },
        size: { sm: "h-8", md: "h-10" },
        disabled: { true: "opacity-50" },
      },
      defaultVariants: { size: "md" },
    });

    expect(button.variantOptions).toStrictEqual({
      tone: ["neutral", "danger"],
      size: ["sm", "md"],
      disabled: ["false", "true"],
    });
    expect(button.defaultVariants).toStrictEqual({
      size: "md",
      disabled: "false",
    });
    expect(Object.isFrozen(button.variantOptions)).toBe(true);
    expect(Object.isFrozen(button.defaultVariants)).toBe(true);

    expectTypeOf(button.variantOptions).toEqualTypeOf<{
      readonly tone: readonly ("neutral" | "danger")[];
      readonly size: readonly ("sm" | "md")[];
      readonly disabled: readonly ("true" | "false")[];
    }>();
    expectTypeOf(button.defaultVariants).toEqualTypeOf<{
      readonly size: "sm" | "md";
      readonly disabled: "true" | "false";
    }>();
  });
});

describe(cva, () => {
  it("is createRecipe", () => {
    expect(cva).toBe(createRecipe);
  });

  it("builds a recipe from the same config", () => {
    const pill = cva({
      base: "rounded-full px-2 text-xs",
      variants: { tone: { neutral: "bg-gray-100", danger: "bg-red-100" } },
    });

    expectTypeOf<VariantsOf<typeof pill>>().toEqualTypeOf<{
      readonly tone: "neutral" | "danger";
    }>();

    expect(pill({ tone: "danger" })).toBe(
      "rounded-full px-2 text-xs bg-red-100",
    );
  });
});

describe("a recipe with variant names not known at compile time", () => {
  const variants: RecipeVariants = { size: { sm: "p-2" } };
  const recipe = createRecipe({ base: "flex", variants });
  const absent: string | undefined = [""].at(1);

  it("takes no variant, or one that may be undefined", () => {
    expect(recipe()).toBe("flex");
    expect(recipe({ size: absent })).toBe("flex");
  });

  it("takes any variant name, an option name, and a className", () => {
    expect(recipe({ size: "sm", tone: "x", className: "m-1" })).toBe(
      "flex p-2 m-1",
    );
    expect(recipe({ className: absent })).toBe("flex");

    expectTypeOf<VariantsOf<typeof recipe>>().toEqualTypeOf<
      Readonly<Record<string, string | undefined>>
    >();
  });

  it("rejects an option that is not a string", () => {
    // @ts-expect-error an option is named by a string
    expect(recipe({ size: 1 })).toBe("flex");
  });
});
