import { describe, expect, expectTypeOf, it } from "vitest";
import { twMerge } from "tailwind-merge";

import type {
  ComposableKindRecipe,
  ComposableKindSlotRecipe,
  VariantsOf,
} from "./types.js";
import { createRecipe, cva } from "./recipe.js";
import { createSlotRecipe, sva } from "./slot-recipe.js";
import { createRecipes } from "./create-recipes.js";

const control = cva({
  base: "rounded-md",
  variants: {
    size: { sm: "h-8", md: "h-10" },
    disabled: { true: "opacity-50" },
  },
  compoundVariants: [
    { variants: { size: "md", disabled: true }, className: "cursor-default" },
  ],
  defaultVariants: { size: "md" },
});

const button = cva({
  composes: [control],
  base: "font-medium",
  variants: {
    size: { md: "px-4", lg: "h-12 px-6" },
    tone: { primary: "bg-blue-600", neutral: "bg-gray-100" },
  },
  compoundVariants: [
    { variants: { tone: "primary", disabled: true }, className: "bg-blue-300" },
  ],
  defaultVariants: { tone: "primary" },
});

const field = sva({
  slots: ["root", "label"],
  base: { root: "grid gap-1", label: "text-sm" },
  variants: { invalid: { true: { label: "text-red-700" } } },
});

const select = sva({
  composes: [field],
  slots: ["trigger"],
  base: { trigger: "h-10 rounded-md" },
  variants: {
    invalid: { true: { root: "ring-red-600", trigger: "border-red-600" } },
    dense: { true: { trigger: "h-8" } },
  },
});

describe("a recipe that composes recipes", () => {
  it("adds the classes of each config as one config would", () => {
    expect(button()).toBe("rounded-md font-medium h-10 px-4 bg-blue-600");
    expect(button({ size: "md", disabled: true })).toBe(
      "rounded-md font-medium h-10 px-4 opacity-50 bg-blue-600 cursor-default bg-blue-300",
    );
    expect(button({ size: "lg" })).toBe(
      "rounded-md font-medium h-12 px-6 bg-blue-600",
    );
  });

  it("accepts the variants of every config", () => {
    expect(button.variantKeys).toStrictEqual(["size", "disabled", "tone"]);
    expect(button.variantOptions).toStrictEqual({
      size: ["sm", "md", "lg"],
      disabled: ["false", "true"],
      tone: ["primary", "neutral"],
    });

    expectTypeOf<VariantsOf<typeof button>>().toEqualTypeOf<{
      readonly size?: "sm" | "md" | "lg" | undefined;
      readonly disabled?: boolean | "true" | "false" | undefined;
      readonly tone?: "primary" | "neutral" | undefined;
    }>();
  });

  it("adds className after every class", () => {
    expect(button({ tone: "neutral", className: "w-full" })).toBe(
      "rounded-md font-medium h-10 px-4 bg-gray-100 w-full",
    );
  });

  it("composes a recipe that composes others, each once", () => {
    const iconButton = createRecipe({
      composes: [button, control],
      variants: { shape: { square: "w-10" } },
    });

    expect(iconButton({ shape: "square" })).toBe(
      "rounded-md font-medium h-10 px-4 bg-blue-600 w-10",
    );
  });

  it("joins the classes it composes with its own join", () => {
    const merged = createRecipes({ join: twMerge }).cva({
      composes: [button],
      variants: { tone: { primary: "bg-indigo-600" } },
    });

    expect(merged()).toBe("rounded-md font-medium h-10 px-4 bg-indigo-600");
  });

  it("caches its class names unless its config turns the cache off", () => {
    const uncached = createRecipes({ cache: false }).cva({
      composes: [control],
      variants: {},
    });

    expect(uncached()).toBe("rounded-md h-10");
    expect(createRecipe({ composes: [uncached], variants: {} })()).toBe(
      "rounded-md h-10",
    );
  });

  it("composes only recipes without slots", () => {
    expect(() =>
      // @ts-expect-error: a recipe composes no slot recipe.
      cva({ composes: [field], variants: {} }),
    ).toThrow(TypeError);
    expect(() =>
      // @ts-expect-error: a function is not a recipe.
      cva({ composes: [(): string => ""], variants: {} }),
    ).toThrow(TypeError);
  });

  it("composes no empty object", () => {
    const empty: object = {};

    expect(() =>
      // @ts-expect-error: an empty object is not a recipe.
      cva({ composes: [{}], variants: {} }),
    ).toThrow(TypeError);
    expect(() =>
      // @ts-expect-error: an object is not a recipe.
      cva({ composes: [empty], variants: {} }),
    ).toThrow(TypeError);
  });

  it("rejects an option that no config declares", () => {
    const recipe = cva({
      composes: [control],
      variants: {},
      // @ts-expect-error: "xl" is not an option of size.
      compoundVariants: [{ variants: { size: "xl" }, className: "a" }],
    });

    expect(recipe({ size: "sm" })).toBe("rounded-md h-8");
  });

  it("gives its own variants a default in a function generic over the recipe it composes", () => {
    expect(withTone(control)({ size: "sm" })).toBe("rounded-md h-8 bg-gray");
  });
});

describe("a slot recipe that composes slot recipes", () => {
  it("has the slots of every config, theirs first", () => {
    expect(select({ invalid: true })).toStrictEqual({
      root: "grid gap-1 ring-red-600",
      label: "text-sm text-red-700",
      trigger: "h-10 rounded-md border-red-600",
    });

    expectTypeOf(select).returns.toEqualTypeOf<
      Readonly<Record<"root" | "label" | "trigger", string>>
    >();
  });

  it("adds classNames to the slots it composes", () => {
    expect(select({ classNames: { root: "w-full" } }).root).toBe(
      "grid gap-1 w-full",
    );
  });

  it("accepts the variants of every config", () => {
    expect(select.variantKeys).toStrictEqual(["invalid", "dense"]);

    expectTypeOf<VariantsOf<typeof select>>().toEqualTypeOf<{
      readonly invalid?: boolean | "true" | "false" | undefined;
      readonly dense?: boolean | "true" | "false" | undefined;
    }>();
  });

  it("is not changed by a change to the classes of a slot of a config", () => {
    const base = { root: "grid" };
    const small = { root: "p-2" };
    const box = sva({
      slots: ["root"],
      base,
      variants: { size: { sm: small } },
    });

    base.root = "changed";
    small.root = "changed";
    const composed = sva({ composes: [box], slots: [], variants: {} });

    expect(box({ size: "sm" })).toStrictEqual({ root: "grid p-2" });
    expect(composed({ size: "sm" })).toStrictEqual({ root: "grid p-2" });
  });

  it("composes only slot recipes", () => {
    expect(() =>
      // @ts-expect-error: a slot recipe composes no recipe without slots.
      createSlotRecipe({ composes: [control], slots: [], variants: {} }),
    ).toThrow(TypeError);
  });

  it("composes no empty object", () => {
    const empty: object = {};

    expect(() =>
      // @ts-expect-error: an empty object is not a slot recipe.
      sva({ composes: [{}], slots: [], variants: {} }),
    ).toThrow(TypeError);
    expect(() =>
      // @ts-expect-error: an object is not a slot recipe.
      sva({ composes: [empty], slots: [], variants: {} }),
    ).toThrow(TypeError);
  });

  it("rejects a slot that no config declares", () => {
    const labeled = sva({
      composes: [field],
      slots: [],
      // @ts-expect-error: icon is not a slot.
      base: { icon: "size-4" },
      variants: {},
    });

    expect(labeled()).toStrictEqual({ root: "grid gap-1", label: "text-sm" });
  });

  it("accepts its own slots in a function generic over the slot recipe it composes", () => {
    const footed = withFooter(field);

    expect(footed({ dense: true })).toStrictEqual({
      root: "grid gap-1",
      label: "text-sm",
      footer: "pt-4 pt-2",
    });

    expectTypeOf(footed).returns.toEqualTypeOf<
      Readonly<Record<"root" | "label" | "footer", string>>
    >();
  });

  it("rejects a slot that it does not declare in a function generic over the slot recipe it composes", () => {
    expect(withIcon(field)()).toStrictEqual({
      root: "grid gap-1",
      label: "text-sm",
      footer: "",
    });
  });
});

/** Adds a footer to any slot recipe, as a library's own helper does. */
function withFooter<const Base extends ComposableKindSlotRecipe<string>>(
  base: Base,
): ReturnType<
  typeof sva<
    "footer",
    { readonly dense: { readonly true: { readonly footer: "pt-2" } } },
    never,
    readonly [Base]
  >
> {
  return sva({
    composes: [base],
    slots: ["footer"],
    base: { footer: "pt-4" },
    variants: { dense: { true: { footer: "pt-2" } } },
  });
}

/** Adds a footer, and classes for a slot that no recipe declares. */
function withIcon<const Base extends ComposableKindSlotRecipe<string>>(
  base: Base,
): ReturnType<
  typeof sva<
    "footer",
    { readonly dense: { readonly true: { readonly footer: "pt-2" } } },
    never,
    readonly [Base]
  >
> {
  return sva({
    composes: [base],
    slots: ["footer"],
    // @ts-expect-error: icon is not a slot of the recipe.
    base: { icon: "size-4" },
    variants: { dense: { true: { footer: "pt-2" } } },
  });
}

/** Adds a tone with a default to any recipe, as a library's helper does. */
function withTone<const Base extends ComposableKindRecipe<string>>(
  base: Base,
): ReturnType<
  typeof cva<
    { readonly tone: { readonly gray: "bg-gray"; readonly red: "bg-red" } },
    "tone",
    readonly [Base]
  >
> {
  return cva({
    composes: [base],
    variants: { tone: { gray: "bg-gray", red: "bg-red" } },
    defaultVariants: { tone: "gray" },
  });
}
