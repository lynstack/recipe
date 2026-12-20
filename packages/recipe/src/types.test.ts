import { describe, expect, expectTypeOf, it } from "vitest";

import type {
  CompoundCondition,
  DefaultVariants,
  RecipeFunction,
  VariantKey,
  VariantOption,
  VariantSelection,
  VariantsOf,
} from "./types.js";
import type { RecipeKind } from "./kind.js";
import { createRecipeKind } from "./recipe-kind.js";

type Style = Readonly<Record<string, string | number>>;

const styleRecipe = createRecipeKind({
  initial: (base: Style | undefined): Style => ({ ...base }),
  reduce: (style: Style, value: Style): Style => ({ ...style, ...value }),
});

const variants = {
  muted: { false: { opacity: 1 }, true: { opacity: 0.5 } },
  size: { md: { padding: 8 }, sm: { padding: 4 } },
  tone: { danger: { color: "red" }, neutral: { color: "gray" } },
  weight: { 400: { fontWeight: 400 }, 700: { fontWeight: 700 } },
} as const;

type Variants = typeof variants;

const panel = styleRecipe({
  variants: {
    size: { sm: { padding: 4 }, md: { padding: 8 } },
    tone: { neutral: { color: "gray" }, danger: { color: "red" } },
    muted: { true: { opacity: 0.6 } },
  },
  defaultVariants: { size: "md" },
});

describe("the variants of a recipe", () => {
  it("returns the variants a recipe accepts", () => {
    expect(panel({ tone: "danger" })).toStrictEqual({
      padding: 8,
      color: "red",
    });

    expectTypeOf<VariantsOf<typeof panel>>().toEqualTypeOf<{
      readonly size?: "sm" | "md" | undefined;
      readonly tone: "neutral" | "danger";
      readonly muted?: boolean | "true" | "false" | undefined;
    }>();
  });

  it("returns the variants when the argument is optional", () => {
    const stack = styleRecipe({
      variants: { gap: { sm: { gap: 8 }, md: { gap: 16 } } },
      defaultVariants: { gap: "md" },
    });

    expect(stack()).toStrictEqual({ gap: 16 });

    expectTypeOf<VariantsOf<typeof stack>>().toEqualTypeOf<{
      readonly gap?: "sm" | "md" | undefined;
    }>();
  });
});

describe("the variant names of a recipe", () => {
  it("names the variants of a selection as strings", () => {
    const sized = styleRecipe({ variants: { 2: { sm: { padding: 4 } } } });

    expect(sized.variantKeys).toStrictEqual(["2"]);

    expectTypeOf<VariantKey<VariantsOf<typeof panel>>>().toEqualTypeOf<
      "size" | "tone" | "muted"
    >();
    expectTypeOf(sized.variantKeys).toEqualTypeOf<
      readonly VariantKey<VariantsOf<typeof sized>>[]
    >();
  });
});

describe("the option of a variant", () => {
  it("is the name of each of its options", () => {
    const box = styleRecipe({ variants });

    expectTypeOf<VariantOption<Variants["size"]>>().toEqualTypeOf<
      "md" | "sm"
    >();

    expect(
      box({ muted: false, size: "sm", tone: "danger", weight: 700 }),
    ).toStrictEqual({ color: "red", fontWeight: 700, opacity: 1, padding: 4 });
  });

  it("is a number or its name for a numeric option", () => {
    const box = styleRecipe({ variants });

    expectTypeOf<VariantOption<Variants["weight"]>>().toEqualTypeOf<
      400 | 700 | "400" | "700"
    >();

    expect(box({ size: "md", tone: "neutral", weight: "400" })).toStrictEqual({
      color: "gray",
      fontWeight: 400,
      opacity: 1,
      padding: 8,
    });
  });

  it("is a boolean or its name for a variant of true and false", () => {
    const box = styleRecipe({ variants });

    expectTypeOf<VariantOption<Variants["muted"]>>().toEqualTypeOf<
      boolean | "false" | "true"
    >();

    expect(
      box({ muted: "true", size: "md", tone: "neutral", weight: 400 }),
    ).toStrictEqual({
      color: "gray",
      fontWeight: 400,
      opacity: 0.5,
      padding: 8,
    });
  });
});

describe("the selection of a recipe's variants", () => {
  it("requires the variants without a default, except a boolean one", () => {
    const box = styleRecipe({ defaultVariants: { size: "md" }, variants });

    expectTypeOf<VariantSelection<Variants, "size">>().toEqualTypeOf<{
      readonly muted?: boolean | "false" | "true" | undefined;
      readonly size?: "md" | "sm" | undefined;
      readonly tone: "danger" | "neutral";
      readonly weight: 400 | 700 | "400" | "700";
    }>();
    expectTypeOf<Parameters<typeof box>[0]>().toEqualTypeOf<
      VariantSelection<Variants, "size">
    >();

    // @ts-expect-error: tone and weight have no default.
    expect(box({ size: "sm" })).toStrictEqual({ opacity: 1, padding: 4 });
  });

  it("accepts a selection declared before the call", () => {
    const box = styleRecipe({ defaultVariants: { size: "md" }, variants });
    const selection: VariantSelection<Variants, "size"> = {
      tone: "danger",
      weight: 400,
    };

    expect(box(selection)).toStrictEqual({
      color: "red",
      fontWeight: 400,
      opacity: 1,
      padding: 8,
    });
  });
});

describe("the default variants of a config", () => {
  it("name an option of each variant that has a default", () => {
    const defaults: DefaultVariants<Variants, "size" | "tone"> = {
      size: "sm",
      tone: "neutral",
    };
    const box = styleRecipe({ defaultVariants: defaults, variants });

    expectTypeOf<DefaultVariants<Variants, "size" | "tone">>().toEqualTypeOf<{
      readonly size: "md" | "sm";
      readonly tone: "danger" | "neutral";
    }>();
    expectTypeOf<VariantsOf<typeof box>>().toEqualTypeOf<
      VariantSelection<Variants, "size" | "tone">
    >();

    expect(box({ weight: 400 })).toStrictEqual({
      color: "gray",
      fontWeight: 400,
      opacity: 1,
      padding: 4,
    });
  });

  it("reject an option the variant does not declare", () => {
    const defaults: DefaultVariants<Variants, "size"> = {
      // @ts-expect-error: lg is not an option of size.
      size: "lg",
    };
    const box = styleRecipe({ defaultVariants: defaults, variants });

    expect(box({ tone: "danger", weight: 400 })).toStrictEqual({
      color: "red",
      fontWeight: 400,
      opacity: 1,
    });
  });
});

describe("the condition of a compound variant", () => {
  it("names one option, or several, of some variants", () => {
    const condition: CompoundCondition<Variants> = {
      size: ["md", "sm"],
      tone: "danger",
    };
    const box = styleRecipe({
      compoundVariants: [{ value: { borderWidth: 1 }, variants: condition }],
      variants,
    });

    expectTypeOf<CompoundCondition<Variants>["size"]>().toEqualTypeOf<
      "md" | "sm" | readonly ("md" | "sm")[] | undefined
    >();

    expect(box({ size: "md", tone: "danger", weight: 400 })).toStrictEqual({
      borderWidth: 1,
      color: "red",
      fontWeight: 400,
      opacity: 1,
      padding: 8,
    });
  });

  it("rejects an option the variant does not declare", () => {
    const condition: CompoundCondition<Variants> = {
      // @ts-expect-error: lg is not an option of size.
      size: ["lg"],
    };
    const box = styleRecipe({
      compoundVariants: [{ value: { borderWidth: 1 }, variants: condition }],
      variants,
    });

    expect(box({ size: "sm", tone: "danger", weight: 400 })).toStrictEqual({
      color: "red",
      fontWeight: 400,
      opacity: 1,
      padding: 4,
    });
  });
});

describe("the function of a recipe", () => {
  it("takes optional props when every prop is optional", () => {
    const box = styleRecipe({
      defaultVariants: { size: "md" },
      variants: { size: variants.size },
    });
    const call: RecipeFunction<{ readonly size?: "md" | "sm" }, Style> = box;

    expectTypeOf<
      RecipeFunction<{ readonly size?: "md" | "sm" }, Style>
    >().toEqualTypeOf<(props?: { readonly size?: "md" | "sm" }) => Style>();

    expect(call()).toStrictEqual({ padding: 8 });
  });

  it("requires props when a prop is required", () => {
    const box = styleRecipe({ variants: { size: variants.size } });
    const call: RecipeFunction<{ readonly size: "md" | "sm" }, Style> = box;

    expectTypeOf<
      RecipeFunction<{ readonly size: "md" | "sm" }, Style>
    >().toEqualTypeOf<(props: { readonly size: "md" | "sm" }) => Style>();

    // @ts-expect-error: size is required.
    expect(call()).toStrictEqual({});
  });
});

describe("the kind of a recipe", () => {
  it("rejects a reduce whose values have another type than the kind's", () => {
    const kind: RecipeKind<string, readonly string[], readonly string[]> = {
      initial: () => [],
      // @ts-expect-error: the kind's values are strings, not numbers.
      reduce: (list, value: number) => [...list, value.toFixed(1)],
    };
    const sizes = createRecipeKind(kind)({ variants: { size: { sm: "sm" } } });

    expect(() => sizes({ size: "sm" })).toThrow(
      new TypeError("value.toFixed is not a function"),
    );
  });

  it("rejects a finish whose accumulator has another type than the kind's", () => {
    const kind: RecipeKind<string, readonly string[], string> = {
      initial: () => [],
      reduce: (list, value) => [...list, value],
      // @ts-expect-error: the kind's accumulator is a list, not a string.
      finish: (text: string) => text.trim(),
    };
    const sizes = createRecipeKind(kind)({ variants: { size: { sm: "sm" } } });

    expect(() => sizes({ size: "sm" })).toThrow(
      new TypeError("text.trim is not a function"),
    );
  });
});

/** Lists the variants that a selection of unknown variants names. */
function render(
  selection: VariantSelection<
    Readonly<Record<string, Readonly<Record<string, string>>>>,
    never
  > = {},
): readonly string[] {
  return Object.keys(selection);
}

describe("the selection of variants whose names are not known", () => {
  it("names any variant by a string, or none", () => {
    expect(render()).toStrictEqual([]);
    expect(render({ size: "sm", tone: undefined })).toStrictEqual([
      "size",
      "tone",
    ]);

    expectTypeOf(render)
      .parameter(0)
      .toEqualTypeOf<
        Readonly<Record<string, string | undefined>> | undefined
      >();
  });
});
