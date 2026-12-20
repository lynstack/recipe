import { describe, expect, expectTypeOf, it } from "vitest";

import type {
  ComposableKindRecipe,
  ComposableKindSlotRecipe,
  ComposedSlot,
  ComposedVariants,
  CompoundCondition,
  DefaultVariants,
  PropsOf,
  RecipeComposition,
  RecipeFunction,
  SlotClasses,
  SlotRecipeProps,
  VariantOption,
  VariantSelection,
} from "./types.js";
import type {
  Recipe,
  RecipeConfig,
  RecipeProps,
  RecipeVariants,
} from "./recipe.js";
import type { RecipeOf, SlotRecipeOf } from "./recipe-of.js";
import type {
  SlotRecipe,
  SlotRecipeConfig,
  SlotRecipeVariants,
} from "./slot-recipe.js";
import { createRecipe, cva } from "./recipe.js";
import { createSlotRecipe, sva } from "./slot-recipe.js";

const button = createRecipe({
  base: "rounded",
  variants: {
    tone: { neutral: "bg-gray-100", danger: "bg-red-600" },
    size: { sm: "h-8", md: "h-10" },
  },
  defaultVariants: { size: "md" },
});

const card = createSlotRecipe({
  slots: ["root", "title"],
  base: { root: "p-4", title: "font-medium" },
  variants: { size: { sm: { root: "p-2" }, md: { root: "p-4" } } },
});

describe("the props of a recipe", () => {
  it("are its variants and its className", () => {
    /** Passes the props of a component on to its recipe. */
    function buttonClassName(props: PropsOf<typeof button>): string {
      return button(props);
    }

    expect(buttonClassName({ tone: "danger", className: "w-full" })).toBe(
      "rounded bg-red-600 h-10 w-full",
    );

    expectTypeOf<PropsOf<typeof button>>().toEqualTypeOf<{
      readonly tone: "neutral" | "danger";
      readonly size?: "sm" | "md" | undefined;
      readonly className?: string | undefined;
    }>();
  });

  it("are the variants and the classNames of a slot recipe", () => {
    /** Passes the props of a component on to its slot recipe. */
    function cardClassNames(
      props: PropsOf<typeof card>,
    ): Readonly<Record<"root" | "title", string>> {
      return card(props);
    }

    expect(
      cardClassNames({ size: "sm", classNames: { title: "text-sm" } }),
    ).toStrictEqual({ root: "p-4 p-2", title: "font-medium text-sm" });

    expectTypeOf<PropsOf<typeof card>>().toEqualTypeOf<{
      readonly size: "sm" | "md";
      readonly classNames?: SlotClasses<"root" | "title"> | undefined;
    }>();
  });
});

/** Creates a recipe from any config, as a library's own helper does. */
function defineRecipe<
  const Variants extends RecipeVariants,
  const DefaultedName extends keyof Variants = never,
>(
  config: RecipeConfig<Variants, DefaultedName>,
): Recipe<RecipeProps<Variants, DefaultedName>> {
  return createRecipe(config);
}

/** Creates a slot recipe from any config, as a library's own helper does. */
function defineSlotRecipe<
  const Slot extends string,
  const Variants extends SlotRecipeVariants,
  const DefaultedName extends keyof Variants = never,
>(
  config: SlotRecipeConfig<Slot, Variants, DefaultedName>,
): SlotRecipe<Slot, SlotRecipeProps<Slot, Variants, DefaultedName>> {
  return createSlotRecipe(config);
}

describe("a function generic over a config", () => {
  it("returns the recipe of its config as a Recipe", () => {
    const badge = defineRecipe({
      variants: { tone: { neutral: "bg-gray-100", danger: "bg-red-600" } },
      defaultVariants: { tone: "neutral" },
    });

    expect(badge({})).toBe("bg-gray-100");

    expectTypeOf<PropsOf<typeof badge>>().toEqualTypeOf<{
      readonly tone?: "neutral" | "danger" | undefined;
      readonly className?: string | undefined;
    }>();
  });

  it("returns the slot recipe of its config as a SlotRecipe", () => {
    const field = defineSlotRecipe({
      slots: ["label", "input"],
      variants: { invalid: { true: { input: "border-red-600" } } },
    });

    expect(field({ invalid: true })).toStrictEqual({
      label: "",
      input: "border-red-600",
    });

    expectTypeOf<PropsOf<typeof field>>().toEqualTypeOf<{
      readonly invalid?: boolean | "true" | "false" | undefined;
      readonly classNames?: SlotClasses<"label" | "input"> | undefined;
    }>();
  });
});

/** Creates a recipe that may compose others, as a library's helper does. */
function defineComposedRecipe<
  const Variants extends RecipeVariants,
  const DefaultedName extends keyof ComposedVariants<Composed, Variants> =
    never,
  const Composed extends readonly ComposableKindRecipe<string>[] = readonly [],
>(
  config: RecipeConfig<Variants, DefaultedName, Composed>,
): ReturnType<typeof createRecipe<Variants, DefaultedName, Composed>> {
  return createRecipe(config);
}

/** Creates a slot recipe that may compose others, as a library's does. */
function defineComposedSlotRecipe<
  const Slot extends string,
  const Variants extends SlotRecipeVariants,
  const DefaultedName extends keyof ComposedVariants<Composed, Variants> =
    never,
  const Composed extends readonly ComposableKindSlotRecipe<string>[] =
    readonly [],
>(
  config: SlotRecipeConfig<Slot, Variants, DefaultedName, Composed>,
): ReturnType<
  typeof createSlotRecipe<Slot, Variants, DefaultedName, Composed>
> {
  return createSlotRecipe(config);
}

describe("a function generic over a config that composes recipes", () => {
  it("returns a recipe with the variants of the recipes it composes", () => {
    const iconButton = defineComposedRecipe({
      composes: [button],
      variants: { size: { icon: "size-10" } },
    });

    expect(iconButton({ tone: "danger" })).toBe("rounded bg-red-600 h-10");

    expectTypeOf<PropsOf<typeof iconButton>>().toEqualTypeOf<{
      readonly tone: "neutral" | "danger";
      readonly size?: "sm" | "md" | "icon" | undefined;
      readonly className?: string | undefined;
    }>();
  });

  it("returns a slot recipe with the slots of the slot recipes it composes", () => {
    const dialog = defineComposedSlotRecipe({
      composes: [card],
      slots: ["footer"],
      variants: { size: { sm: { footer: "gap-2" } } },
    });

    expect(dialog({ size: "sm" })).toStrictEqual({
      root: "p-4 p-2",
      title: "font-medium",
      footer: "gap-2",
    });

    expectTypeOf(dialog).toExtend<ComposableKindSlotRecipe<string>>();
    expectTypeOf(button).not.toExtend<ComposableKindSlotRecipe<string>>();
    expectTypeOf<PropsOf<typeof dialog>>().toEqualTypeOf<{
      readonly size: "sm" | "md";
      readonly classNames?:
        SlotClasses<"root" | "title" | "footer"> | undefined;
    }>();
  });
});

const pillConfig = {
  base: "rounded-full",
  variants: { size: { sm: "h-6", md: "h-8" } },
  defaultVariants: { size: "md" },
} as const;

const badgeConfig = {
  variants: { tone: { neutral: "bg-gray-100", danger: "bg-red-100" } },
} as const;

const lookConfig = {
  slots: ["root"],
  base: { root: "border" },
  variants: { size: { sm: { root: "h-6" }, md: { root: "h-8" } } },
  defaultVariants: { size: "md" },
} as const;

const toggleConfig = {
  slots: ["icon"],
  variants: { pressed: { true: { root: "ring", icon: "opacity-100" } } },
} as const;

describe("the type of the recipe of a config", () => {
  it("is not that of a recipe without the default of the config", () => {
    const variants = { size: { sm: "p-2", md: "p-4" } } as const;
    const config = { variants, defaultVariants: { size: "md" } } as const;
    // @ts-expect-error: the recipe gives size no default.
    const bare: RecipeOf<typeof config> = createRecipe({ variants });

    expect(bare()).toBe("");
    expect(createRecipe(config)()).toBe("p-4");
  });

  it("is the type of the recipe that cva returns for it", () => {
    const pill: RecipeOf<typeof pillConfig> = createRecipe(pillConfig);

    expect(pill({})).toBe("rounded-full h-8");

    expectTypeOf<RecipeOf<typeof pillConfig>>().toEqualTypeOf(
      createRecipe(pillConfig),
    );
  });

  it("composes the recipes that its last parameter lists", () => {
    const pill: RecipeOf<typeof pillConfig> = createRecipe(pillConfig);
    const badge: RecipeOf<typeof badgeConfig, readonly [typeof pill]> =
      createRecipe({ ...badgeConfig, composes: [pill] });

    expect(badge({ tone: "danger", size: "sm" })).toBe(
      "rounded-full h-6 bg-red-100",
    );

    expectTypeOf<
      RecipeOf<typeof badgeConfig, readonly [typeof pill]>
    >().toEqualTypeOf(createRecipe({ ...badgeConfig, composes: [pill] }));
  });

  it("is not that of a slot recipe without the default of the config", () => {
    const { defaultVariants, ...look } = lookConfig;
    // @ts-expect-error: the slot recipe gives size no default.
    const bare: SlotRecipeOf<typeof lookConfig> = createSlotRecipe(look);

    expect(defaultVariants).toStrictEqual({ size: "md" });
    expect(bare()).toStrictEqual({ root: "border" });
  });

  it("is the type of the slot recipe that sva returns for it", () => {
    const look: SlotRecipeOf<typeof lookConfig> = createSlotRecipe(lookConfig);

    expect(look({})).toStrictEqual({ root: "border h-8" });

    expectTypeOf<SlotRecipeOf<typeof lookConfig>>().toEqualTypeOf(
      createSlotRecipe(lookConfig),
    );
  });

  it("composes the slot recipes that its last parameter lists", () => {
    const look: SlotRecipeOf<typeof lookConfig> = createSlotRecipe(lookConfig);
    const toggle: SlotRecipeOf<typeof toggleConfig, readonly [typeof look]> =
      createSlotRecipe({ ...toggleConfig, composes: [look] });

    expect(toggle({ pressed: true, size: "sm" })).toStrictEqual({
      root: "border h-6 ring",
      icon: "opacity-100",
    });

    expectTypeOf<
      SlotRecipeOf<typeof toggleConfig, readonly [typeof look]>
    >().toEqualTypeOf(createSlotRecipe({ ...toggleConfig, composes: [look] }));
  });

  it("rejects a config that lists the recipes it composes", () => {
    const pill = createRecipe(pillConfig);
    const composingConfig = { ...badgeConfig, composes: [pill] } as const;
    const badge = createRecipe(composingConfig);

    expect(badge({ tone: "neutral" })).toBe("rounded-full h-8 bg-gray-100");

    // @ts-expect-error: the recipes it composes are its last parameter.
    expectTypeOf<RecipeOf<typeof composingConfig>>().toBeFunction();
  });
});

/** Any recipe, as the docs type it for a function that reads it. */
type AnyRecipe = ((props: never) => string) &
  Pick<
    Recipe<RecipeProps<RecipeVariants, never>>,
    "variantKeys" | "variantOptions" | "defaultVariants"
  >;

/** Any slot recipe, as the docs type it for a function that reads it. */
type AnySlotRecipe = ((props: never) => Readonly<Record<string, string>>) &
  Pick<
    SlotRecipe<string, SlotRecipeProps<string, SlotRecipeVariants, never>>,
    "variantKeys" | "variantOptions" | "defaultVariants"
  >;

/** Lists the options of each variant of any recipe. */
function optionsOf(recipe: AnyRecipe | AnySlotRecipe): readonly string[] {
  return recipe.variantKeys.flatMap((key) => recipe.variantOptions[key] ?? []);
}

/** Lists the options of a recipe of any selection, which it may call. */
function optionsOfCallable(
  recipe: Recipe<RecipeProps<RecipeVariants, never>>,
): readonly string[] {
  return recipe.variantKeys;
}

const toneRecipe = cva({ variants: { tone: { neutral: "", danger: "" } } });
const sizeRecipe = cva({
  composes: [toneRecipe],
  variants: { size: { sm: "" } },
});
const toneSlotRecipe = sva({
  slots: ["root"],
  variants: { tone: { dark: {} } },
});

describe("a function that takes any recipe", () => {
  it("takes a recipe with required variants as a function of never", () => {
    expect(optionsOf(sizeRecipe)).toStrictEqual(["neutral", "danger", "sm"]);
    expect(optionsOf(toneSlotRecipe)).toStrictEqual(["dark"]);
  });

  it("rejects such a recipe as a recipe of any selection", () => {
    // @ts-expect-error: the function may call toneRecipe without its variant.
    expect(optionsOfCallable(toneRecipe)).toStrictEqual(["tone"]);
  });
});

/** Returns the class name of the small size of any sized recipe. */
function smallOf(
  recipe: RecipeFunction<{ readonly size?: "sm" | "md" }, string>,
): string {
  return recipe({ size: "sm" });
}

const toneVariants = {
  tone: { neutral: "bg-gray-100", danger: "bg-red-600" },
  size: { sm: "h-8", md: "h-10" },
} as const;

describe("the types shared with the engine", () => {
  it("name the selection of a recipe's variants", () => {
    const tag = cva({
      variants: toneVariants,
      defaultVariants: { size: "md" },
    });

    /** Passes a selection on to its recipe, as a component does. */
    function tagClassName(
      selection: VariantSelection<typeof toneVariants, "size">,
    ): string {
      return tag(selection);
    }

    expect(tagClassName({ tone: "danger" })).toBe("bg-red-600 h-10");

    expectTypeOf<
      VariantSelection<typeof toneVariants, "size">
    >().toEqualTypeOf<{
      readonly tone: "neutral" | "danger";
      readonly size?: "sm" | "md" | undefined;
    }>();

    // @ts-expect-error: tone has no default, so it is required.
    expect(tagClassName({ size: "sm" })).toBe("h-8");
  });

  it("name the options of one variant", () => {
    const tag = cva({ variants: toneVariants });

    /** Returns the class name of a tag of a size, as a component does. */
    function sizeClassName(
      size: VariantOption<(typeof toneVariants)["size"]>,
    ): string {
      return tag({ tone: "neutral", size });
    }

    expect(sizeClassName("sm")).toBe("bg-gray-100 h-8");

    expectTypeOf<VariantOption<(typeof toneVariants)["size"]>>().toEqualTypeOf<
      "sm" | "md"
    >();

    // @ts-expect-error: "lg" is not a size option.
    expect(sizeClassName("lg")).toBe("bg-gray-100");
  });

  it("name the defaults of a config declared before the call", () => {
    const defaultVariants: DefaultVariants<typeof toneVariants, "size"> = {
      size: "sm",
    };
    const tag = cva({ variants: toneVariants, defaultVariants });

    expect(tag({ tone: "danger" })).toBe("bg-red-600 h-8");

    expectTypeOf<PropsOf<typeof tag>>().toEqualTypeOf<{
      readonly tone: "neutral" | "danger";
      readonly size?: "sm" | "md" | undefined;
      readonly className?: string | undefined;
    }>();

    const wrong: DefaultVariants<typeof toneVariants, "size"> = {
      // @ts-expect-error: "lg" is not a size option.
      size: "lg",
    };

    expect(wrong).toStrictEqual({ size: "lg" });
  });

  it("name the condition of a compound variant declared before the call", () => {
    const loud: CompoundCondition<typeof toneVariants> = {
      tone: "danger",
      size: ["sm", "md"],
    };
    const tag = cva({
      variants: toneVariants,
      compoundVariants: [{ variants: loud, className: "font-bold" }],
    });

    expect(tag({ tone: "danger", size: "sm" })).toBe(
      "bg-red-600 h-8 font-bold",
    );
    expect(tag({ tone: "neutral", size: "sm" })).toBe("bg-gray-100 h-8");

    // @ts-expect-error: "warning" is not a tone option.
    const wrong: CompoundCondition<typeof toneVariants> = { tone: "warning" };

    expect(wrong).toStrictEqual({ tone: "warning" });
  });

  it("name a recipe that a function of the user's takes", () => {
    expect(smallOf(createRecipe(pillConfig))).toBe("rounded-full h-6");
    // @ts-expect-error: button requires a tone, which smallOf leaves out.
    expect(smallOf(button)).toBe("rounded h-8");
  });

  it("name what a recipe passes on to the recipes that compose it", () => {
    type PillVariants = (typeof pillConfig)["variants"];
    const pill: Recipe<
      RecipeProps<PillVariants, "size">,
      RecipeComposition<PillVariants, "size", string, undefined>
    > = createRecipe(pillConfig);
    const badge = createRecipe({ ...badgeConfig, composes: [pill] });

    expect(badge({ tone: "danger", size: "sm" })).toBe(
      "rounded-full h-6 bg-red-100",
    );

    expectTypeOf(pill).toEqualTypeOf(createRecipe(pillConfig));
    expectTypeOf<PropsOf<typeof badge>>().toEqualTypeOf<{
      readonly tone: "neutral" | "danger";
      readonly size?: "sm" | "md" | undefined;
      readonly className?: string | undefined;
    }>();
  });

  it("name the slots of a slot recipe that composes others", () => {
    const dialog = createSlotRecipe({
      composes: [card],
      slots: ["footer"],
      variants: { size: { sm: { footer: "gap-2" } } },
    });

    /** Returns the class name of one slot of the dialog. */
    function slotClassName(
      slot: ComposedSlot<readonly [typeof card], "footer">,
    ): string {
      return dialog({ size: "sm" })[slot];
    }

    expect(slotClassName("root")).toBe("p-4 p-2");
    expect(slotClassName("footer")).toBe("gap-2");

    expectTypeOf<
      ComposedSlot<readonly [typeof card], "footer">
    >().toEqualTypeOf<"root" | "title" | "footer">();

    // @ts-expect-error: body is not a slot of the dialog.
    expect(slotClassName("body")).toBeUndefined();
  });
});
