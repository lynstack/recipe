import { describe, expect, it } from "vitest";

import { createRecipe, cx, sva } from "./index.js";
import type { ClassJoin } from "./join.js";
import { createRecipes } from "./create-recipes.js";

function keepLastOfEachPrefix(...classNames: readonly string[]): string {
  const byPrefix = new Map<string, string>();
  for (const className of classNames.join(" ").split(" ")) {
    const [prefix = className] = className.split("-");
    byPrefix.delete(prefix);
    byPrefix.set(prefix, className);
  }
  return [...byPrefix.values()].join(" ");
}

/** Returns a join that records the class strings of each call. */
function recordingJoin(): {
  readonly calls: (readonly string[])[];
  readonly join: ClassJoin;
} {
  const calls: (readonly string[])[] = [];
  return {
    calls,
    join: (...classNames): string => {
      calls.push(classNames);
      return classNames.join(" ");
    },
  };
}

const panel = sva({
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

describe("the cache of a recipe", () => {
  it("calls the join function once per selection", () => {
    const { calls, join } = recordingJoin();
    const recipe = createRecipes({ join }).cva({
      variants: { size: { sm: "p-2", md: "p-4" } },
    });

    expect(recipe({ size: "sm" })).toBe("p-2");
    expect(recipe({ size: "sm" })).toBe("p-2");
    expect(recipe({ size: "md" })).toBe("p-4");
    expect(calls).toStrictEqual([["p-2"], ["p-4"]]);
  });

  it("caches a false option that a boolean variant does not declare", () => {
    const { calls, join } = recordingJoin();
    const recipe = createRecipes({ join }).cva({
      base: "inline-flex",
      variants: { loading: { true: "cursor-wait" } },
    });

    expect(recipe({ loading: false })).toBe("inline-flex");
    expect(recipe({ loading: false })).toBe("inline-flex");
    expect(recipe()).toBe("inline-flex");
    expect(calls).toStrictEqual([["inline-flex"]]);
  });
});

describe("the cache of a slot recipe", () => {
  it("returns the same frozen object for the same selection", () => {
    const first = panel({ tone: "danger" });

    expect(panel({ tone: "danger", size: "md" })).toBe(first);
    expect(Object.isFrozen(first)).toBe(true);
  });

  it("keeps selections that differ apart", () => {
    expect(panel({ tone: "neutral", size: "sm" })).not.toBe(
      panel({ tone: "danger", size: "md" }),
    );
  });

  it("returns the cached object when classNames overrides nothing", () => {
    const cached = panel({ tone: "neutral" });

    expect(panel({ tone: "neutral", classNames: {} })).toBe(cached);
    expect(panel({ tone: "neutral", classNames: { root: "" } })).toBe(cached);
    expect(panel({ tone: "neutral", classNames: { root: undefined } })).toBe(
      cached,
    );
  });

  it("does not change the cached object when classNames is passed", () => {
    panel({ tone: "neutral", classNames: { root: "w-full" } });

    expect(panel({ tone: "neutral" })).toStrictEqual({
      root: "rounded-md bg-surface p-4",
      title: "text-label",
    });
  });
});

describe("the cache option of createRecipes", () => {
  it("keeps the default cx without the cache", () => {
    expect(createRecipes({ cache: false }).cx).toBe(cx);
  });

  it("builds a recipe's class name on every call without the cache", () => {
    const { calls, join } = recordingJoin();
    const button = createRecipes({ cache: false, join }).createRecipe({
      base: "rounded-md",
      variants: { size: { sm: "h-8", md: "h-10" } },
    });

    expect(button({ size: "sm" })).toBe("rounded-md h-8");
    expect(button({ size: "sm" })).toBe("rounded-md h-8");
    expect(calls).toStrictEqual([
      ["rounded-md", "h-8"],
      ["rounded-md", "h-8"],
    ]);
  });

  it("returns a new slot recipe object on every call without the cache", () => {
    const uncached = createRecipes({ cache: false }).createSlotRecipe({
      slots: ["root", "title"],
      base: { root: "p-4" },
      variants: { size: { sm: { title: "text-sm" } } },
    });

    const first = uncached({ size: "sm" });
    const second = uncached({ size: "sm" });

    expect(first).toStrictEqual({ root: "p-4", title: "text-sm" });
    expect(second).toStrictEqual(first);
    expect(second).not.toBe(first);
  });

  it("resolves conflicts without the cache", () => {
    const button = createRecipes({
      cache: false,
      join: keepLastOfEachPrefix,
    }).createRecipe({
      base: "px-4 py-2",
      variants: { size: { sm: "px-2" } },
    });

    expect(button({ size: "sm" })).toBe("py-2 px-2");
  });

  it("rejects a cache setting that is not a boolean", () => {
    const { calls, join } = recordingJoin();
    // @ts-expect-error cache must be a boolean
    const recipes = createRecipes({ cache: "no", join });
    const button = recipes.cva({ variants: { size: { sm: "h-8" } } });

    expect(button({ size: "sm" })).toBe("h-8");
    expect(button({ size: "sm" })).toBe("h-8");
    expect(calls).toStrictEqual([["h-8"]]);
    // @ts-expect-error cache must be a boolean
    expect(createRecipes({ cache: "no" }).createRecipe).toBe(createRecipe);
  });
});

describe("the cache setting of a recipe's config", () => {
  it("builds the class name on every call of that recipe only", () => {
    const { calls, join } = recordingJoin();
    const recipes = createRecipes({ join });
    const uncached = recipes.cva({
      cache: false,
      variants: { size: { sm: "h-8" } },
    });
    const cached = recipes.cva({ variants: { tone: { muted: "opacity-60" } } });

    expect(uncached({ size: "sm" })).toBe("h-8");
    expect(uncached({ size: "sm" })).toBe("h-8");
    expect(cached({ tone: "muted" })).toBe("opacity-60");
    expect(cached({ tone: "muted" })).toBe("opacity-60");
    expect(calls).toStrictEqual([["h-8"], ["h-8"], ["opacity-60"]]);
  });

  it("caches the class name when createRecipes turns the cache off", () => {
    const { calls, join } = recordingJoin();
    const button = createRecipes({ cache: false, join }).cva({
      cache: true,
      variants: { size: { sm: "h-8" } },
    });

    expect(button({ size: "sm" })).toBe("h-8");
    expect(button({ size: "sm" })).toBe("h-8");
    expect(calls).toStrictEqual([["h-8"]]);
  });

  it("rejects a setting that is not a boolean, and caches", () => {
    const { calls, join } = recordingJoin();
    const button = createRecipes({ join }).cva({
      // @ts-expect-error cache must be a boolean
      cache: "no",
      variants: { size: { sm: "h-8" } },
    });

    expect(button({ size: "sm" })).toBe("h-8");
    expect(button({ size: "sm" })).toBe("h-8");
    expect(calls).toStrictEqual([["h-8"]]);
  });
});

describe("the cache setting of a slot recipe's config", () => {
  it("returns a new object on every call of that slot recipe only", () => {
    const uncached = sva({
      cache: false,
      slots: ["root"],
      variants: { size: { sm: { root: "h-8" } } },
    });
    const cached = sva({
      slots: ["root"],
      variants: { size: { sm: { root: "h-8" } } },
    });

    expect(uncached({ size: "sm" })).not.toBe(uncached({ size: "sm" }));
    expect(uncached({ size: "sm" })).toStrictEqual({ root: "h-8" });
    expect(Object.isFrozen(uncached({ size: "sm" }))).toBe(true);
    expect(cached({ size: "sm" })).toBe(cached({ size: "sm" }));
  });

  it("caches the object when createRecipes turns the cache off", () => {
    const card = createRecipes({ cache: false }).sva({
      cache: true,
      slots: ["root"],
      variants: { size: { sm: { root: "h-8" } } },
    });

    expect(card({ size: "sm" })).toBe(card({ size: "sm" }));
  });

  it("rejects a setting that is not a boolean, and caches", () => {
    const card = sva({
      // @ts-expect-error cache must be a boolean
      cache: "no",
      slots: ["root"],
      variants: { size: { sm: { root: "h-8" } } },
    });

    expect(card({ size: "sm" })).toStrictEqual({ root: "h-8" });
    expect(card({ size: "sm" })).toBe(card({ size: "sm" }));
  });
});
