import { describe, expect, it, vi } from "vitest";

import { createSlotStyleRecipe } from "./slot-style-recipe.js";
import { createStyleRecipe } from "./style-recipe.js";
import { createThemedRecipes } from "./themed-recipes.js";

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

describe("a style recipe's config from untyped code", () => {
  it("needs variants", () => {
    expect(() =>
      // @ts-expect-error: variants is required.
      createStyleRecipe({ base: { padding: 8 } }),
    ).toThrow(
      new TypeError(
        "A recipe's config needs `variants`, an object of the options of each variant. Use `variants: {}` for a recipe without variants.",
      ),
    );
  });

  it("needs style objects", () => {
    expect(() =>
      // @ts-expect-error: base is a style object.
      createStyleRecipe({ base: [{ padding: 8 }], variants: {} }),
    ).toThrow(new TypeError("`base` needs a style object."));

    const styles = [{ padding: 8 }];

    expect(() =>
      // @ts-expect-error: base is a style object.
      createStyleRecipe({ base: styles, variants: {} }),
    ).toThrow(new TypeError("`base` needs a style object."));
    expect(() =>
      // @ts-expect-error: an option's style is an object.
      createStyleRecipe({ variants: { size: { sm: 32 } } }),
    ).toThrow(
      new TypeError(
        'The option "sm" of the variant "size" needs a style object.',
      ),
    );
    expect(() =>
      // @ts-expect-error: an option's style is an object.
      createStyleRecipe({ variants: { size: { sm: [{ padding: 8 }] } } }),
    ).toThrow(
      new TypeError(
        'The option "sm" of the variant "size" needs a style object.',
      ),
    );
  });

  it("needs a config object", () => {
    expect(() =>
      // @ts-expect-error: a config is an object.
      createStyleRecipe(null),
    ).toThrow(new TypeError("A recipe needs a config object."));
  });

  it("needs an object of the options of each variant", () => {
    expect(() =>
      // @ts-expect-error: a variant is an object of its options.
      createStyleRecipe({ variants: { size: ["sm", "md"] } }),
    ).toThrow(
      new TypeError('The variant "size" needs an object of its options.'),
    );
  });

  it("needs an array of compound variants", () => {
    expect(() =>
      createStyleRecipe({
        variants: { size: { sm: { height: 32 } } },
        // @ts-expect-error: compoundVariants is an array.
        compoundVariants: { variants: { size: "sm" }, style: { opacity: 0.5 } },
      }),
    ).toThrow(
      new TypeError("`compoundVariants` needs an array of compound variants."),
    );
  });

  it("needs each compound variant to be an object with a style", () => {
    expect(() =>
      createStyleRecipe({
        variants: { size: { sm: { height: 32 } } },
        // @ts-expect-error: a compound variant is an object.
        compoundVariants: [null],
      }),
    ).toThrow(
      new TypeError("Compound variant 0 needs `style`, the style it adds."),
    );
  });

  it("needs the style of a compound variant to be a style object", () => {
    expect(() =>
      createStyleRecipe({
        variants: { size: { sm: { height: 32 } } },
        compoundVariants: [
          // @ts-expect-error: the style of a compound variant is an object.
          { variants: { size: "sm" }, style: [{ opacity: 0.5 }] },
        ],
      }),
    ).toThrow(
      new TypeError("The `style` of compound variant 0 needs a style object."),
    );
  });

  it("names the style of a compound variant style", () => {
    expect(() =>
      createStyleRecipe({
        variants: { size: { sm: { height: 32 } } },
        compoundVariants: [
          // @ts-expect-error: the style of a compound variant is style.
          { variants: { size: "sm" }, styles: { padding: 4 } },
        ],
      }),
    ).toThrow(
      new TypeError(
        "Compound variant 0 needs `style`, the style it adds. Rename `styles` to `style`.",
      ),
    );
  });

  it("checks the config of each theme", () => {
    const { createStyleRecipe: createThemedStyleRecipe } = createThemedRecipes<{
      readonly gap: number;
    }>();
    const stack = createThemedStyleRecipe((theme) => ({
      base: { gap: theme.gap },
      // @ts-expect-error: an option's style is an object.
      variants: { wrap: { true: "wrap" } },
    }));

    expect(() => stack({ gap: 8 })).toThrow(
      new TypeError(
        'The option "true" of the variant "wrap" needs a style object.',
      ),
    );
  });

  it("accepts an empty style", () => {
    const box = createStyleRecipe({
      base: {},
      variants: { size: { sm: {}, md: { height: 40 } } },
      compoundVariants: [{ variants: { size: "md" }, style: {} }],
    });

    expect(box({ size: "md" })).toStrictEqual({ height: 40 });
  });
});

describe("a slot style recipe's config from untyped code", () => {
  it("needs the style of each slot", () => {
    expect(() =>
      // @ts-expect-error: base has the style of each slot.
      createSlotStyleRecipe({ slots: ["root"], base: 8, variants: {} }),
    ).toThrow(
      new TypeError(
        "`base` needs the style of each slot, such as `{ root: { padding: 16 } }`.",
      ),
    );
    expect(() =>
      createSlotStyleRecipe({
        slots: ["root"],
        // @ts-expect-error: an option has the style of each slot.
        variants: { size: { sm: { root: 8 } } },
      }),
    ).toThrow(
      new TypeError(
        'The option "sm" of the variant "size" needs the style of each slot, such as `{ root: { padding: 16 } }`.',
      ),
    );
  });

  it("needs the styles of a compound variant to be the style of each slot", () => {
    expect(() =>
      createSlotStyleRecipe({
        slots: ["root"],
        variants: { size: { sm: { root: { padding: 8 } } } },
        compoundVariants: [
          // @ts-expect-error: the styles of a compound variant are per slot.
          { variants: { size: "sm" }, styles: { root: 4 } },
        ],
      }),
    ).toThrow(
      new TypeError(
        "The `styles` of compound variant 0 needs the style of each slot, such as `{ root: { padding: 16 } }`.",
      ),
    );
  });

  it("names the styles of a compound variant styles", () => {
    expect(() =>
      createSlotStyleRecipe({
        slots: ["root"],
        variants: { size: { sm: { root: { padding: 8 } } } },
        compoundVariants: [
          // @ts-expect-error: the styles of a compound variant are styles.
          { variants: { size: "sm" }, style: { root: { padding: 4 } } },
        ],
      }),
    ).toThrow(
      new TypeError(
        "Compound variant 0 needs `styles`, the style it adds. Rename `style` to `styles`.",
      ),
    );
  });

  it("accepts a slot without a style", () => {
    const card = createSlotStyleRecipe({
      slots: ["root", "title"],
      base: { root: { padding: 16 } },
      variants: { size: { sm: { title: { fontSize: 12 } }, md: {} } },
    });

    expect(card({ size: "md" })).toStrictEqual({
      root: { padding: 16 },
      title: {},
    });
  });
});

describe("the names of a config declared before the call", () => {
  it("warns about a compound variant that names an undeclared variant", () => {
    const boxConfig = {
      compoundVariants: [
        {
          style: { borderWidth: 2 },
          variants: { size: "sm", tonne: "danger" },
        },
      ],
      variants: {
        size: { md: { padding: 8 }, sm: { padding: 4 } },
        tone: { danger: { opacity: 1 }, neutral: { opacity: 0.6 } },
      },
    } as const;

    expect(warningsOf(() => createStyleRecipe(boxConfig))).toStrictEqual([
      `${heading}\n- Compound variant 0 names the variant "tonne".`,
    ]);
    expect(
      createStyleRecipe(boxConfig)({ size: "sm", tone: "danger" }),
    ).toStrictEqual({ opacity: 1, padding: 4 });
  });
});
