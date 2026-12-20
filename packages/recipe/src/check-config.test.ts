import { describe, expect, it } from "vitest";

import { createRecipeKind } from "./recipe-kind.js";
import { createSlotRecipeKind } from "./slot-recipe-kind.js";

const listKind = {
  initial: (base: string | undefined): readonly string[] =>
    base === undefined ? [] : [base],
  reduce: (list: readonly string[], value: string): readonly string[] => [
    ...list,
    value,
  ],
};

const listRecipe = createRecipeKind(listKind);
const listSlotRecipe = createSlotRecipeKind(listKind);

describe("a recipe's config from untyped code", () => {
  it("needs variants", () => {
    expect(() =>
      // @ts-expect-error: variants is required.
      listRecipe({ base: "a" }),
    ).toThrow(
      new TypeError(
        "A recipe's config needs `variants`, an object of the options of each variant. Use `variants: {}` for a recipe without variants.",
      ),
    );
  });

  it("needs a config object", () => {
    expect(() =>
      // @ts-expect-error: a recipe needs a config.
      listRecipe(),
    ).toThrow(new TypeError("A recipe needs a config object."));
  });

  it("needs an object of options for each variant", () => {
    expect(() =>
      // @ts-expect-error: a variant's options are an object.
      listRecipe({ variants: { size: "sm" } }),
    ).toThrow(
      new TypeError('The variant "size" needs an object of its options.'),
    );
  });

  it("needs an array of compound variants", () => {
    expect(() =>
      listRecipe({
        variants: { size: { sm: "a" } },
        // @ts-expect-error: compoundVariants is an array.
        compoundVariants: { variants: { size: "sm" }, value: "b" },
      }),
    ).toThrow(
      new TypeError("`compoundVariants` needs an array of compound variants."),
    );
  });

  it("needs the variants of each compound variant", () => {
    expect(() =>
      listRecipe({
        variants: { size: { sm: "a" } },
        compoundVariants: [
          { variants: { size: "sm" }, value: "b" },
          // @ts-expect-error: a compound variant names its variants in variants.
          { size: "sm", value: "c" },
        ],
      }),
    ).toThrow(
      new TypeError(
        "Compound variant 1 needs `variants`, an object of the options it matches.",
      ),
    );
  });

  it("needs each compound variant to be an object", () => {
    expect(() =>
      listRecipe({
        variants: { size: { sm: "a" } },
        // @ts-expect-error: a compound variant is an object.
        compoundVariants: [null],
      }),
    ).toThrow(
      new TypeError(
        "Compound variant 0 needs `variants`, an object of the options it matches.",
      ),
    );
  });

  it("needs an array of the recipes it composes", () => {
    const message = new TypeError("`composes` needs an array of recipes.");

    expect(() =>
      // @ts-expect-error: composes is an array.
      listRecipe({ composes: listRecipe({ variants: {} }), variants: {} }),
    ).toThrow(message);
    expect(() =>
      // @ts-expect-error: composes is an array.
      listSlotRecipe({ composes: {}, slots: [], variants: {} }),
    ).toThrow(message);
  });

  it("accepts any value, which has the type of the kind", () => {
    const recipe = listRecipe({
      variants: { size: { sm: "a" } },
      compoundVariants: [{ variants: { size: "sm" }, value: "b" }],
    });

    expect(recipe({ size: "sm" })).toStrictEqual(["a", "b"]);
  });
});

describe("a slot recipe's config from untyped code", () => {
  it("needs slots", () => {
    expect(() =>
      // @ts-expect-error: slots is required.
      listSlotRecipe({ variants: {} }),
    ).toThrow(
      new TypeError(
        "A slot recipe's config needs `slots`, an array of the names of its slots.",
      ),
    );
  });

  it("needs variants", () => {
    expect(() =>
      // @ts-expect-error: variants is required.
      listSlotRecipe({ slots: ["root"] }),
    ).toThrow(
      new TypeError(
        "A recipe's config needs `variants`, an object of the options of each variant. Use `variants: {}` for a recipe without variants.",
      ),
    );
  });

  it("needs a value for each slot in base, options, and compound variants", () => {
    expect(() =>
      // @ts-expect-error: base has a value for each slot.
      listSlotRecipe({ slots: ["root"], base: "a", variants: {} }),
    ).toThrow(
      new TypeError("`base` needs an object of the value of each slot."),
    );
    expect(() =>
      listSlotRecipe({
        slots: ["root"],
        // @ts-expect-error: an option has a value for each slot.
        variants: { size: { sm: "a" } },
      }),
    ).toThrow(
      new TypeError(
        'The option "sm" of the variant "size" needs an object of the value of each slot.',
      ),
    );
    expect(() =>
      listSlotRecipe({
        slots: ["root"],
        variants: { size: { sm: { root: "a" } } },
        // @ts-expect-error: a compound variant has a value for each slot.
        compoundVariants: [{ variants: { size: "sm" }, value: "b" }],
      }),
    ).toThrow(
      new TypeError(
        "The `value` of compound variant 0 needs an object of the value of each slot.",
      ),
    );
  });

  it("accepts a compound variant without a value, which adds nothing", () => {
    const card = listSlotRecipe({
      slots: ["root"],
      variants: { size: { sm: { root: "a" } } },
      // @ts-expect-error: a compound variant has a value.
      compoundVariants: [{ variants: { size: "sm" } }],
    });

    expect(card({ size: "sm" })).toStrictEqual({ root: ["a"] });
  });

  it("accepts a slot recipe without a base or values for every slot", () => {
    const card = listSlotRecipe({
      slots: ["root", "title"],
      variants: { size: { sm: { root: "a" }, md: {} } },
    });

    expect(card({ size: "sm" })).toStrictEqual({ root: ["a"], title: [] });
  });
});

const classKind = {
  ...listKind,
  valueCheck: {
    accepts: (value: unknown): boolean => typeof value === "string",
    expected: "a string of classes",
  },
  valueName: "className",
} as const;

const classRecipe = createRecipeKind(classKind);
const classSlotRecipe = createSlotRecipeKind({
  ...classKind,
  valueName: "classNames",
});

describe("a kind that names the value of a compound variant", () => {
  it("reads it under that name", () => {
    const button = classRecipe({
      variants: { size: { sm: "h-8" } },
      compoundVariants: [{ variants: { size: "sm" }, className: "px-2" }],
    });
    const card = classSlotRecipe({
      slots: ["root"],
      variants: { size: { sm: { root: "p-2" } } },
      compoundVariants: [
        { variants: { size: "sm" }, classNames: { root: "gap-1" } },
      ],
    });
    const small = card({ size: "sm" });

    expect(button({ size: "sm" })).toStrictEqual(["h-8", "px-2"]);
    expect(small).toStrictEqual({ root: ["p-2", "gap-1"] });
  });

  it("is composed with a kind that gives it another name", () => {
    const base = listRecipe({
      variants: { size: { sm: "a" } },
      compoundVariants: [{ variants: { size: "sm" }, value: "b" }],
    });
    const button = classRecipe({
      composes: [base],
      variants: {},
      compoundVariants: [{ variants: { size: "sm" }, className: "c" }],
    });

    expect(button({ size: "sm" })).toStrictEqual(["a", "b", "c"]);
  });

  it("rejects the value under another name", () => {
    expect(() =>
      classRecipe({
        variants: { size: { sm: "h-8" } },
        // @ts-expect-error: the kind names the value className.
        compoundVariants: [{ variants: { size: "sm" }, value: "px-2" }],
      }),
    ).toThrow(
      new TypeError(
        "Compound variant 0 needs `className`, a string of classes. Rename `value` to `className`.",
      ),
    );
  });

  it("names no property to rename when several could be the value", () => {
    expect(() =>
      classRecipe({
        variants: { size: { sm: "h-8" } },
        // @ts-expect-error: the condition goes in variants.
        compoundVariants: [{ size: "sm", tone: "dark", class: "px-2" }],
      }),
    ).toThrow(
      new TypeError(
        "Compound variant 0 needs `className`, a string of classes.",
      ),
    );
  });

  it("leaves out a variant from the properties to rename", () => {
    expect(() =>
      classRecipe({
        variants: { size: { sm: "h-8" } },
        // @ts-expect-error: the condition goes in variants.
        compoundVariants: [{ size: "sm", class: "px-2" }],
      }),
    ).toThrow(
      new TypeError(
        "Compound variant 0 needs `className`, a string of classes. Rename `class` to `className`.",
      ),
    );
  });
});

describe("a kind that checks its values", () => {
  it("rejects another value in base, options, and compound variants", () => {
    expect(() =>
      // @ts-expect-error: base is a string.
      classRecipe({ base: 1, variants: {} }),
    ).toThrow(new TypeError("`base` needs a string of classes."));
    expect(() =>
      // @ts-expect-error: the value of an option is a string.
      classRecipe({ variants: { size: { sm: undefined } } }),
    ).toThrow(
      new TypeError(
        'The option "sm" of the variant "size" needs a string of classes.',
      ),
    );
    expect(() =>
      classRecipe({
        variants: {},
        // @ts-expect-error: the value of a compound variant is a string.
        compoundVariants: [{ variants: {}, className: ["a"] }],
      }),
    ).toThrow(
      new TypeError(
        "The `className` of compound variant 0 needs a string of classes.",
      ),
    );
  });

  it("checks the value of each slot, which may be left out", () => {
    const variants = { size: { sm: { root: "p-2", title: undefined } } };
    const card = classSlotRecipe({ slots: ["root", "title"], variants });

    expect(card({ size: "sm" })).toStrictEqual({ root: ["p-2"], title: [] });
    expect(() =>
      classSlotRecipe({
        slots: ["root", "title"],
        // @ts-expect-error: the value of every slot is a string.
        variants: { size: { sm: { root: "p-2", title: 1 } } },
      }),
    ).toThrow(
      new TypeError(
        'The option "sm" of the variant "size" needs an object of slots, each with a string of classes.',
      ),
    );
    expect(() =>
      classSlotRecipe({
        slots: ["root"],
        variants: {},
        // @ts-expect-error: a compound variant gives its values in classNames.
        compoundVariants: [{ variants: {} }],
      }),
    ).toThrow(
      new TypeError(
        "Compound variant 0 needs `classNames`, an object of slots, each with a string of classes.",
      ),
    );
  });
});
