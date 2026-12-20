import { describe, expect, it, vi } from "vitest";

import { createRecipe, cva } from "./recipe.js";
import { createSlotRecipe, sva } from "./slot-recipe.js";

describe("a recipe's config from untyped code", () => {
  it("needs variants", () => {
    expect(() =>
      // @ts-expect-error: variants is required.
      createRecipe({ base: "rounded" }),
    ).toThrow(
      new TypeError(
        "A recipe's config needs `variants`, an object of the options of each variant. Use `variants: {}` for a recipe without variants.",
      ),
    );
  });

  it("needs a config object", () => {
    expect(() =>
      // @ts-expect-error: a recipe needs a config.
      createRecipe(),
    ).toThrow(new TypeError("A recipe needs a config object."));
  });

  it("needs an object of the options of each variant", () => {
    expect(() =>
      // @ts-expect-error: a variant is an object of its options.
      createRecipe({ variants: { size: "h-8" } }),
    ).toThrow(
      new TypeError('The variant "size" needs an object of its options.'),
    );
  });

  it("needs an array of compound variants", () => {
    expect(() =>
      createRecipe({
        variants: { size: { sm: "h-8" } },
        // @ts-expect-error: compoundVariants is an array.
        compoundVariants: { variants: { size: "sm" }, className: "px-3" },
      }),
    ).toThrow(
      new TypeError("`compoundVariants` needs an array of compound variants."),
    );
  });

  it("needs strings of classes", () => {
    expect(() =>
      // @ts-expect-error: base is a string.
      createRecipe({ base: ["rounded", "px-4"], variants: {} }),
    ).toThrow(new TypeError("`base` needs a string of classes."));
    expect(() =>
      // @ts-expect-error: an option's classes are a string.
      createRecipe({ variants: { size: { sm: ["h-8", "px-3"] } } }),
    ).toThrow(
      new TypeError(
        'The option "sm" of the variant "size" needs a string of classes.',
      ),
    );
    expect(() =>
      // @ts-expect-error: an option's classes are a string.
      createRecipe({ variants: { size: { sm: null } } }),
    ).toThrow(
      new TypeError(
        'The option "sm" of the variant "size" needs a string of classes.',
      ),
    );
  });

  it("names the classes of a compound variant className", () => {
    expect(() =>
      createRecipe({
        variants: { size: { sm: "h-8" } },
        // @ts-expect-error: the classes of a compound variant are className.
        compoundVariants: [{ variants: { size: "sm" }, class: "px-3" }],
      }),
    ).toThrow(
      new TypeError(
        "Compound variant 0 needs `className`, a string of classes. Rename `class` to `className`.",
      ),
    );
  });

  it("needs the variants of a compound variant", () => {
    expect(() =>
      createRecipe({
        variants: { size: { sm: "h-8" } },
        // @ts-expect-error: a compound variant names its variants in variants.
        compoundVariants: [{ size: "sm", className: "px-3" }],
      }),
    ).toThrow(
      new TypeError(
        "Compound variant 0 needs `variants`, an object of the options it matches.",
      ),
    );
  });

  it("needs each compound variant to be an object with classes", () => {
    expect(() =>
      createRecipe({
        variants: { size: { sm: "h-8" } },
        // @ts-expect-error: a compound variant is an object.
        compoundVariants: [null],
      }),
    ).toThrow(
      new TypeError(
        "Compound variant 0 needs `className`, a string of classes.",
      ),
    );
  });

  it("accepts empty classes", () => {
    const recipe = createRecipe({
      base: "",
      variants: { size: { sm: "", md: "h-10" } },
      compoundVariants: [{ variants: { size: "md" }, className: "" }],
    });

    expect(recipe({ size: "md" })).toBe("h-10");
  });
});

describe("a slot recipe's config from untyped code", () => {
  it("needs the classes of each slot", () => {
    expect(() =>
      // @ts-expect-error: base has the classes of each slot.
      createSlotRecipe({ slots: ["root"], base: "p-4", variants: {} }),
    ).toThrow(
      new TypeError(
        "`base` needs an object of slots, each with a string of classes.",
      ),
    );
    expect(() =>
      createSlotRecipe({
        slots: ["root"],
        // @ts-expect-error: an option has the classes of each slot.
        variants: { size: { sm: "p-2" } },
      }),
    ).toThrow(
      new TypeError(
        'The option "sm" of the variant "size" needs an object of slots, each with a string of classes.',
      ),
    );
    expect(() =>
      createSlotRecipe({
        slots: ["root"],
        // @ts-expect-error: the classes of a slot are a string.
        variants: { size: { sm: { root: ["p-2"] } } },
      }),
    ).toThrow(
      new TypeError(
        'The option "sm" of the variant "size" needs an object of slots, each with a string of classes.',
      ),
    );
  });

  it("names the classes of a compound variant classNames", () => {
    expect(() =>
      createSlotRecipe({
        slots: ["root"],
        variants: { size: { sm: { root: "p-2" } } },
        // @ts-expect-error: the classes of a compound variant are classNames.
        compoundVariants: [{ variants: { size: "sm" }, class: { root: "x" } }],
      }),
    ).toThrow(
      new TypeError(
        "Compound variant 0 needs `classNames`, an object of slots, each with a string of classes. Rename `class` to `classNames`.",
      ),
    );
    expect(() =>
      createSlotRecipe({
        slots: ["root"],
        variants: { size: { sm: { root: "p-2" } } },
        // @ts-expect-error: classNames has the classes of each slot.
        compoundVariants: [{ variants: { size: "sm" }, classNames: "x" }],
      }),
    ).toThrow(
      new TypeError(
        "The `classNames` of compound variant 0 needs an object of slots, each with a string of classes.",
      ),
    );
  });

  it("accepts a slot without classes", () => {
    const card = createSlotRecipe({
      slots: ["root", "title"],
      base: { root: "p-4", title: undefined },
      variants: { size: { sm: { title: "text-sm" } } },
    });

    expect(card({ size: "sm" })).toStrictEqual({
      root: "p-4",
      title: "text-sm",
    });
  });
});

const heading =
  "A recipe's config names variants, options, or slots that it does not declare, so they add nothing:";

/** Returns what `create` warns about, without printing it. */
function warningsOf(create: () => unknown): readonly string[] {
  const messages: string[] = [];
  const warn = vi
    .spyOn(console, "warn")
    .mockImplementation((message: unknown) => {
      messages.push(String(message));
    });
  try {
    create();
  } finally {
    warn.mockRestore();
  }
  return messages;
}

describe("a config declared before the call", () => {
  it("warns about a compound variant that names an undeclared variant", () => {
    const buttonConfig = {
      compoundVariants: [
        { className: "font-bold", variants: { size: "sm", tonne: "danger" } },
      ],
      variants: {
        size: { md: "h-10", sm: "h-8" },
        tone: { danger: "bg-red-600", neutral: "bg-gray-100" },
      },
    } as const;

    expect(warningsOf(() => cva(buttonConfig))).toStrictEqual([
      `${heading}\n- Compound variant 0 names the variant "tonne".`,
    ]);
    expect(cva(buttonConfig)({ size: "sm", tone: "danger" })).toBe(
      "h-8 bg-red-600",
    );
  });

  it("warns about classes for slots that slots does not name", () => {
    const fieldConfig = {
      base: { lable: "text-sm", root: "flex" },
      compoundVariants: [
        {
          classNames: { lable: "font-bold", root: "gap-2" },
          variants: { size: "sm" },
        },
      ],
      slots: ["root", "label"],
      variants: { size: { sm: { label: "text-xs" } } },
    } as const;

    expect(warningsOf(() => sva(fieldConfig))).toStrictEqual([
      `${heading}\n- \`base\` gives a value to the slot "lable".\n- Compound variant 0 gives a value to the slot "lable".`,
    ]);
    expect(sva(fieldConfig)({ size: "sm" })).toStrictEqual({
      label: "text-xs",
      root: "flex gap-2",
    });
  });

  it("does not warn when it names only what it declares", () => {
    const badgeConfig = {
      compoundVariants: [
        { className: "ring", variants: { outlined: true, tone: "danger" } },
      ],
      defaultVariants: { tone: "neutral" },
      variants: {
        outlined: { true: "border" },
        tone: { danger: "bg-red-600", neutral: "bg-gray-100" },
      },
    } as const;

    expect(warningsOf(() => cva(badgeConfig))).toStrictEqual([]);
  });
});
