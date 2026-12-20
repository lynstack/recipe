import type { ComposableKindRecipe, KindVariants } from "@lynstack/recipe";
import { createRecipeKind } from "@lynstack/recipe";

import { concatKind, joinKind } from "./class-kind.js";
import type { BuildOptions } from "./build-options.js";
import { createEngineRecipes } from "./engine-recipes.js";
import { createJoinClasses } from "./join-classes.js";
import { cx } from "./cx.js";

type LooseSelection = Readonly<Record<string, unknown>>;

interface LooseRecipeConfig {
  readonly composes?: readonly ComposableKindRecipe<string>[] | undefined;
  readonly base?: string | undefined;
  readonly variants: KindVariants<string>;
  readonly compoundVariants?:
    | readonly {
        readonly variants: LooseSelection;
        readonly className: string;
      }[]
    | undefined;
  readonly defaultVariants?: LooseSelection | undefined;
  readonly cache?: boolean | undefined;
}

interface LooseRecipeProps extends LooseSelection {
  readonly className?: string | undefined;
}

type LooseRecipe = ((props?: LooseRecipeProps | null) => string) & {
  readonly variantKeys: readonly string[];
  readonly variantOptions: Readonly<Record<string, readonly string[]>>;
  readonly defaultVariants: Readonly<Record<string, string>>;
};

const noProps: LooseRecipeProps = Object.freeze({});

const engineRecipes = createEngineRecipes<ComposableKindRecipe<string>>();

/**
 * Returns the function that builds the recipe of a config, whose classes
 * are combined with `options.join` and cached unless `options.cache` is
 * false.
 */
function createRecipeBuilder(
  options: BuildOptions,
): (config: LooseRecipeConfig) => LooseRecipe {
  const joinClasses = createJoinClasses(options.join);
  const valueName = "className";
  const classRecipe =
    options.join === cx
      ? createRecipeKind({ ...concatKind(options), valueName })
      : createRecipeKind({ ...joinKind(options, joinClasses), valueName });

  return (config) => {
    const classesOf = classRecipe(engineRecipes.configOf(config));

    const recipe = (props?: LooseRecipeProps | null): string => {
      const selected = props ?? noProps;
      const classes = classesOf(selected);
      const { className } = selected;
      return typeof className === "string" && className !== ""
        ? joinClasses([classes, className])
        : classes;
    };
    const result = Object.assign(recipe, {
      defaultVariants: classesOf.defaultVariants,
      variantKeys: classesOf.variantKeys,
      variantOptions: classesOf.variantOptions,
    });
    engineRecipes.set(result, classesOf);
    return result;
  };
}

export { createRecipeBuilder };
export type { LooseRecipe, LooseRecipeConfig, LooseRecipeProps };
