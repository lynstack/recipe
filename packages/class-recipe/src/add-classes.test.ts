import { describe, expect, it } from "vitest";

import type { ClassJoin } from "./join.js";
import { createRecipes } from "./create-recipes.js";
import { generationSize } from "./add-classes.js";

/** A join that concatenates, with the lists of class names it was given. */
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

const config = { base: "px-4", variants: { size: { sm: "h-8", md: "h-10" } } };

describe("the classes that a call adds, with a join", () => {
  it("are joined once for each class name and added classes", () => {
    const { calls, join } = recordingJoin();
    const button = createRecipes({ join }).cva(config);
    button({ size: "sm" });
    button({ size: "md" });
    calls.length = 0;

    expect(button({ size: "sm", className: "mt-2" })).toBe("px-4 h-8 mt-2");
    expect(button({ size: "md", className: "mt-2" })).toBe("px-4 h-10 mt-2");
    expect(button({ size: "sm", className: "mt-4" })).toBe("px-4 h-8 mt-4");
    expect(button({ size: "sm", className: "mt-2" })).toBe("px-4 h-8 mt-2");
    expect(calls).toStrictEqual([
      ["px-4 h-8", "mt-2"],
      ["px-4 h-10", "mt-2"],
      ["px-4 h-8", "mt-4"],
    ]);
  });

  it("are joined once for each slot of a slot recipe", () => {
    const { calls, join } = recordingJoin();
    const card = createRecipes({ join }).sva({
      slots: ["root", "title"],
      base: { root: "p-4", title: "font-bold" },
      variants: {},
    });
    card();
    calls.length = 0;
    const classNames = { root: "mt-2" };

    expect(card({ classNames })).toStrictEqual({
      root: "p-4 mt-2",
      title: "font-bold",
    });
    expect(card({ classNames }).root).toBe("p-4 mt-2");
    expect(calls).toStrictEqual([["p-4", "mt-2"]]);
  });

  it("are joined on every call of a recipe without a cache", () => {
    const { calls, join } = recordingJoin();
    const recipes = createRecipes({ join });
    const uncachedRecipes = createRecipes({ cache: false, join });
    const button = recipes.cva({ ...config, cache: false });
    const uncachedButton = uncachedRecipes.cva(config);
    const added = { className: "mt-2", size: "sm" } as const;

    expect([button(added), button(added)]).toStrictEqual([
      "px-4 h-8 mt-2",
      "px-4 h-8 mt-2",
    ]);
    expect([uncachedButton(added), uncachedButton(added)]).toStrictEqual([
      "px-4 h-8 mt-2",
      "px-4 h-8 mt-2",
    ]);
    expect(
      calls.filter(([, classes]: readonly string[]) => classes === "mt-2"),
    ).toHaveLength(4);
  });
});

describe("the cache of added classes", () => {
  it("keeps what is read and drops what is not, however many it is given", () => {
    const { calls, join } = recordingJoin();
    const button = createRecipes({ join }).cva(config);
    const add = (className: string): string =>
      button({ className, size: "sm" });
    const joinsOf = (className: string): number =>
      calls.filter(([, classes]: readonly string[]) => classes === className)
        .length;

    add("read");
    add("unread");
    for (let round = 0; round < 6; round += 1) {
      for (let index = 0; index < generationSize / 2; index += 1) {
        add(`w-[${String(round)}.${String(index)}px]`);
      }
      add("read");
    }

    expect(add("read")).toBe("px-4 h-8 read");
    expect(add("unread")).toBe("px-4 h-8 unread");
    expect(joinsOf("read")).toBe(1);
    expect(joinsOf("unread")).toBe(2);
  });
});
