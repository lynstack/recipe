import { describe, expect, expectTypeOf, it } from "vitest";

import type { ClassArray, ClassDictionary, ClassValue } from "./cx.js";
import { cx } from "./cx.js";

describe(cx, () => {
  it("joins class names with single spaces", () => {
    expect(cx("inline-flex", "rounded-md")).toBe("inline-flex rounded-md");
  });

  it("returns an empty string without class names", () => {
    expect(cx()).toBe("");
    expect(cx(false, null, undefined, "", 0)).toBe("");
  });

  it("drops falsy values", () => {
    expect(cx("h-10", false, null, undefined, "", 0, true)).toBe("h-10");
  });

  it("converts non-zero numbers to strings", () => {
    expect(cx(1, "a", -2, 3.5)).toBe("1 a -2 3.5");
  });

  it("keeps the keys of an object whose values are truthy", () => {
    expect(
      cx({ "opacity-0": true, "cursor-progress": false, flex: 1, grid: "" }),
    ).toBe("opacity-0 flex");
  });

  it("flattens nested arrays", () => {
    expect(
      cx(["flex", ["grid", ["hidden", [false, { block: true }]]]], "inline"),
    ).toBe("flex grid hidden block inline");
  });

  it("skips empty arrays and objects", () => {
    expect(cx("flex", [], {}, [[], {}], "grid")).toBe("flex grid");
  });

  it("does not trim or deduplicate class names", () => {
    expect(cx("flex", "flex", " grid ")).toBe("flex flex  grid ");
  });

  const cases: readonly (readonly [inputs: ClassArray, expected: string])[] = [
    [[1, 0, -1, Number.NaN, 2.5], "1 -1 2.5"],
    [
      [
        "flex",
        { grid: true },
        ["hidden", { block: false, inline: true }],
        42,
        [],
        {},
      ],
      "flex grid hidden inline 42",
    ],
    [[{ "": true }], ""],
  ];

  it.for(cases)("joins %j into %j", ([inputs, expected]) => {
    expect(cx(...inputs)).toBe(expected);
  });
});

/** Joins class names with cx, as a user's own helper does. */
const classNamesOf = (...values: readonly ClassValue[]): string =>
  cx(...values);

describe("the types of the values of cx", () => {
  it("accept every value that cx joins as a ClassValue", () => {
    const values: ClassValue[] = [
      "flex",
      1,
      true,
      false,
      null,
      undefined,
      ["grid"],
      { hidden: true },
    ];

    expectTypeOf<ClassValue>().toEqualTypeOf<
      | ClassArray
      | ClassDictionary
      | string
      | number
      | boolean
      | null
      | undefined
    >();

    expect(cx(...values)).toBe("flex 1 grid hidden");
  });

  it("reject a value that is not a ClassValue", () => {
    // @ts-expect-error: a symbol is not a class value.
    expect(cx("flex", Symbol("grid"))).toBe("flex");
  });

  it("accept an object of conditions as a ClassDictionary", () => {
    const isDisabled = true;
    const conditions: ClassDictionary = {
      "cursor-wait": undefined,
      "opacity-50": isDisabled,
    };

    expectTypeOf<ClassDictionary>().toEqualTypeOf<
      Readonly<Record<string, unknown>>
    >();

    expect(cx(conditions)).toBe("opacity-50");

    // @ts-expect-error: a string is not a dictionary of classes.
    const notConditions: ClassDictionary = "opacity-50";

    expect(cx(notConditions)).toBe("opacity-50");
  });

  it("accept a nested, read-only list as a ClassArray", () => {
    const list: ClassArray = ["flex", ["grid", { hidden: true }]] as const;

    expectTypeOf<ClassArray>().toEqualTypeOf<readonly ClassValue[]>();

    expect(cx(list)).toBe("flex grid hidden");

    // @ts-expect-error: a symbol is not a class value.
    const withSymbol: ClassArray = ["flex", Symbol("grid")];

    expect(cx(withSymbol)).toBe("flex");
  });

  it("pass through a function of the user's that takes ClassValues", () => {
    expectTypeOf(classNamesOf).parameters.toEqualTypeOf<
      Parameters<typeof cx>
    >();

    expect(classNamesOf("flex", ["grid"], { hidden: true })).toBe(
      "flex grid hidden",
    );
    // @ts-expect-error: a symbol is not a class value.
    expect(classNamesOf("flex", Symbol("grid"))).toBe("flex");
  });
});
