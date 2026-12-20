import { describe, expect, it } from "vitest";

import type { KindVariants } from "./recipe-config.js";
import { createRecipeKind } from "./recipe-kind.js";
import { createSlotRecipeKind } from "./slot-recipe-kind.js";

type Style = Readonly<Record<string, number>>;

const listRecipe = createRecipeKind({
  initial: (base: string | undefined): readonly string[] =>
    base === undefined ? [] : [base],
  reduce: (list: readonly string[], value: string): readonly string[] => [
    ...list,
    value,
  ],
});

/** Returns a list recipe kind that counts the results it builds. */
function countingListRecipe(options: { readonly cache?: boolean } = {}): {
  readonly builds: () => number;
  readonly recipe: typeof listRecipe;
} {
  let builds = 0;
  return {
    builds: () => builds,
    recipe: createRecipeKind({
      ...options,
      initial: (): readonly string[] => {
        builds += 1;
        return [];
      },
      reduce: (list: readonly string[], value: string): readonly string[] => [
        ...list,
        value,
      ],
    }),
  };
}

/** A style kind that counts the results it builds. */
function countingStyleKind(cache?: boolean): {
  readonly builds: () => number;
  readonly kind: Parameters<typeof createRecipeKind<Style, Style>>[0];
} {
  let builds = 0;
  return {
    builds: () => builds,
    kind: {
      cache,
      finish: (style: Style): Style => Object.freeze(style),
      initial: (base: Style | undefined): Style => {
        builds += 1;
        return { ...base };
      },
      reduce: (style: Style, value: Style): Style => ({ ...style, ...value }),
    },
  };
}

describe("the cache setting of a recipe's config", () => {
  it("turns the cache off for that recipe only", () => {
    const { builds, kind } = countingStyleKind();
    const styleRecipe = createRecipeKind(kind);
    const uncached = styleRecipe({
      cache: false,
      variants: { size: { sm: { height: 32 } } },
    });
    const cached = styleRecipe({ variants: { size: { sm: { height: 32 } } } });

    expect(uncached({ size: "sm" })).not.toBe(uncached({ size: "sm" }));
    expect(uncached({ size: "sm" })).toStrictEqual({ height: 32 });
    expect(cached({ size: "sm" })).toBe(cached({ size: "sm" }));
    expect(builds()).toBe(4);
  });

  it("turns on the cache of an uncached kind", () => {
    const { builds, kind } = countingStyleKind(false);
    const sizes = createRecipeKind(kind)({
      cache: true,
      variants: { size: { sm: { height: 32 } } },
    });

    expect(sizes({ size: "sm" })).toBe(sizes({ size: "sm" }));
    expect(builds()).toBe(1);
  });

  it("rejects a setting that is not a boolean, and caches when it is truthy", () => {
    const { builds, kind } = countingStyleKind(false);
    const sizes = createRecipeKind(kind)({
      // @ts-expect-error cache must be a boolean
      cache: "no",
      variants: { size: { sm: { height: 32 } } },
    });

    expect(sizes({ size: "sm" })).toStrictEqual({ height: 32 });
    expect(sizes({ size: "sm" })).toBe(sizes({ size: "sm" }));
    expect(builds()).toBe(1);
  });
});

describe("the cache setting of a slot recipe's config", () => {
  it("turns the cache off for that slot recipe only", () => {
    const { builds, kind } = countingStyleKind();
    const slotStyleRecipe = createSlotRecipeKind(kind);
    const uncached = slotStyleRecipe({
      cache: false,
      slots: ["root"],
      variants: { size: { sm: { root: { height: 32 } } } },
    });
    const cached = slotStyleRecipe({
      slots: ["root"],
      variants: { size: { sm: { root: { height: 32 } } } },
    });

    expect(uncached({ size: "sm" })).not.toBe(uncached({ size: "sm" }));
    expect(uncached({ size: "sm" })).toStrictEqual({ root: { height: 32 } });
    expect(cached({ size: "sm" })).toBe(cached({ size: "sm" }));
    expect(builds()).toBe(4);
  });

  it("turns on the cache of an uncached kind", () => {
    const { builds, kind } = countingStyleKind(false);
    const card = createSlotRecipeKind(kind)({
      cache: true,
      slots: ["root"],
      variants: { size: { sm: { root: { height: 32 } } } },
    });

    expect(card({ size: "sm" })).toBe(card({ size: "sm" }));
    expect(builds()).toBe(1);
  });

  it("rejects a setting that is not a boolean, and caches when it is truthy", () => {
    const { builds, kind } = countingStyleKind(false);
    const card = createSlotRecipeKind(kind)({
      // @ts-expect-error cache must be a boolean
      cache: "no",
      slots: ["root"],
      variants: { size: { sm: { root: { height: 32 } } } },
    });

    expect(card({ size: "sm" })).toStrictEqual({ root: { height: 32 } });
    expect(card({ size: "sm" })).toBe(card({ size: "sm" }));
    expect(builds()).toBe(1);
  });
});

describe("the cache of a recipe", () => {
  it("calls initial for each result it builds", () => {
    const { builds, recipe } = countingListRecipe();
    const sizes = recipe({ variants: { size: { sm: "a", lg: "b" } } });

    expect(sizes({ size: "sm" })).toStrictEqual(["a"]);
    expect(sizes({ size: "lg" })).toStrictEqual(["b"]);
    expect(builds()).toBe(2);
  });

  it("returns the same result for the same selection", () => {
    const { builds, recipe } = countingListRecipe();
    const sizes = recipe({
      variants: { size: { sm: "a", lg: "b" } },
      defaultVariants: { size: "sm" },
    });

    expect(sizes({ size: "sm" })).toBe(sizes());
    expect(builds()).toBe(1);
  });

  it("caches the results of each recipe on its own", () => {
    const { builds, recipe } = countingListRecipe();
    const first = recipe({ variants: { size: { sm: "a" } } });
    const second = recipe({ variants: { size: { sm: "b" } } });

    expect(first({ size: "sm" })).toStrictEqual(["a"]);
    expect(second({ size: "sm" })).toStrictEqual(["b"]);
    expect(builds()).toBe(2);
  });

  it("keeps the result of every selection apart", () => {
    const variants: KindVariants<string> = {
      size: { sm: "sm", lg: "lg" },
      wide: { on: "on" },
      tone: { neutral: "neutral", danger: "danger" },
    };
    const sizes = listRecipe({ variants });
    const selections = ["none", "sm", "lg"].flatMap((size) =>
      ["none", "on"].flatMap((wide) =>
        ["none", "neutral", "danger"].map((tone) => [size, wide, tone]),
      ),
    );
    const expected = selections.map((options: readonly string[]) =>
      options.filter((option) => option !== "none"),
    );
    const results = (): unknown =>
      expected.map((options: readonly string[]) =>
        sizes({
          size: options.find((option) => ["sm", "lg"].includes(option)),
          tone: options.find((option) =>
            ["neutral", "danger"].includes(option),
          ),
          wide: options.find((option) => option === "on"),
        }),
      );

    expect(expected).toHaveLength(18);
    expect(results()).toStrictEqual(expected);
    expect(results()).toStrictEqual(expected);
  });

  it("caches an undefined result", () => {
    let builds = 0;
    const lastValue = createRecipeKind({
      initial: (base: string | undefined): string | undefined => {
        builds += 1;
        return base;
      },
      reduce: (_last: string | undefined, value: string) => value,
    });
    const label = lastValue({ variants: { muted: { true: "muted" } } });

    expect(label()).toBeUndefined();
    expect(label({ muted: false })).toBeUndefined();
    expect(builds).toBe(1);
  });

  it("builds the result on every call without the cache", () => {
    const { builds, recipe } = countingListRecipe({ cache: false });
    const sizes = recipe({ variants: { size: { sm: "a" } } });

    expect(sizes({ size: "sm" })).toStrictEqual(sizes({ size: "sm" }));
    expect(builds()).toBe(2);
  });

  it("adds nothing for an undeclared option and does not cache it", () => {
    const { builds, recipe } = countingListRecipe();
    const sizes = recipe({
      variants: { size: { sm: "a" }, tone: { danger: "b" } },
    });

    // @ts-expect-error: "xl" is not an option of size.
    expect(sizes({ size: "xl", tone: "danger" })).toStrictEqual(["b"]);
    // @ts-expect-error: "xl" is not an option of size.
    expect(sizes({ size: "xl", tone: "danger" })).toStrictEqual(["b"]);
    expect(builds()).toBe(2);
  });
});

describe("the cache of a slot recipe", () => {
  it("builds the result on every call without the cache", () => {
    const { kind } = countingStyleKind(false);
    const recipe = createSlotRecipeKind(kind)({
      slots: ["root"],
      variants: { size: { sm: { root: { height: 32 } } } },
    });

    expect(recipe({ size: "sm" })).not.toBe(recipe({ size: "sm" }));
    expect(recipe({ size: "sm" })).toStrictEqual({ root: { height: 32 } });
  });
});

describe("the cache of a recipe that composes others", () => {
  it("caches its results unless its own config turns the cache off", () => {
    const { builds, recipe } = countingListRecipe();
    const cached = recipe({ variants: { size: { sm: "a" } } });
    const uncached = listRecipe({
      composes: [cached],
      variants: {},
      cache: false,
    });

    expect(uncached({ size: "sm" })).toStrictEqual(["a"]);
    expect(uncached({ size: "sm" })).not.toBe(uncached({ size: "sm" }));
    expect(builds()).toBe(0);
  });
});
