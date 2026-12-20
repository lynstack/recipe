import type { ComposableKindSlotRecipe, KindVariants } from "@lynstack/recipe";
import { createEngineRecipes } from "./engine-recipes.js";
import { createSlotRecipeKind } from "@lynstack/recipe";

import {
  appendClasses,
  concatClasses,
  createJoinClasses,
} from "./join-classes.js";
import { concatKind, joinKind } from "./class-kind.js";
import type { BuildOptions } from "./build-options.js";

type LooseSelection = Readonly<Record<string, unknown>>;

type LooseSlotClasses = Readonly<Record<string, string | undefined>>;

type LooseSlotClassNames = Readonly<Record<string, string>>;

interface LooseSlotRecipeConfig {
  readonly composes?: readonly ComposableKindSlotRecipe<string>[] | undefined;
  readonly slots: readonly string[];
  readonly base?: LooseSlotClasses | undefined;
  readonly variants: KindVariants<LooseSlotClasses>;
  readonly compoundVariants?:
    | readonly {
        readonly variants: LooseSelection;
        readonly classNames: LooseSlotClasses;
      }[]
    | undefined;
  readonly defaultVariants?: LooseSelection | undefined;
  readonly cache?: boolean | undefined;
}

interface LooseSlotRecipeProps extends LooseSelection {
  readonly classNames?: LooseSlotClasses | null | undefined;
}

type LooseSlotRecipe = ((
  props?: LooseSlotRecipeProps | null,
) => LooseSlotClassNames) & {
  readonly variantKeys: readonly string[];
  readonly variantOptions: Readonly<Record<string, readonly string[]>>;
  readonly defaultVariants: Readonly<Record<string, string>>;
};

/**
 * The slots of a slot recipe and how it adds the classes of `classNames` to
 * the class name of a slot.
 */
interface Slots {
  readonly names: readonly string[];
  readonly addClasses: (className: string, classes: string) => string;
}

const engineSlotRecipes =
  createEngineRecipes<ComposableKindSlotRecipe<string>>();

/**
 * Returns the slot recipe function for `config`, whose classes are combined
 * with `options.join` and cached unless `options.cache` is false.
 */
function buildSlotRecipe(
  config: LooseSlotRecipeConfig,
  options: BuildOptions,
): LooseSlotRecipe {
  const joinClasses = createJoinClasses(options.join);
  const concatenates = joinClasses === concatClasses;
  const valueName = "classNames";
  const classRecipe = concatenates
    ? createSlotRecipeKind({ ...concatKind(options), valueName })
    : createSlotRecipeKind({ ...joinKind(options, joinClasses), valueName });
  const classNamesOf = classRecipe(engineSlotRecipes.configOf(config));
  const slots: Slots = {
    addClasses: concatenates
      ? appendClasses
      : (className, classes): string => joinClasses([className, classes]),
    // The result of a slot recipe that composes others lists their slots.
    names:
      config.composes === undefined
        ? [...config.slots]
        : Object.keys(classNamesOf()),
  };

  const slotRecipe = (
    props?: LooseSlotRecipeProps | null,
  ): LooseSlotClassNames => {
    const classNames = classNamesOf(props ?? undefined);
    const overrides = props?.classNames;
    return overrides === undefined || overrides === null
      ? classNames
      : withOverrides(slots, classNames, overrides);
  };
  const result = Object.assign(slotRecipe, {
    defaultVariants: classNamesOf.defaultVariants,
    variantKeys: classNamesOf.variantKeys,
    variantOptions: classNamesOf.variantOptions,
  });
  engineSlotRecipes.set(result, classNamesOf);
  return result;
}

/**
 * Returns `classNames` with the classes of `overrides` added to each slot,
 * frozen, or `classNames` itself when `overrides` adds no classes.
 */
function withOverrides(
  slots: Slots,
  classNames: LooseSlotClassNames,
  overrides: LooseSlotClasses,
): LooseSlotClassNames {
  let result: Record<string, string> | undefined;
  for (const slot of slots.names) {
    const classes = classOfSlot(overrides, slot);
    if (classes !== "") {
      result ??= { ...classNames };
      result[slot] = slots.addClasses(classOfSlot(classNames, slot), classes);
    }
  }
  return result === undefined ? classNames : Object.freeze(result);
}

function classOfSlot(classes: LooseSlotClasses, slot: string): string {
  const classesOfSlot = Object.hasOwn(classes, slot) ? classes[slot] : "";
  return typeof classesOfSlot === "string" ? classesOfSlot : "";
}

export { buildSlotRecipe };
export type { LooseSlotRecipe, LooseSlotRecipeConfig, LooseSlotRecipeProps };
