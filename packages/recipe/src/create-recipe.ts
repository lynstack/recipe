import type { SelectedVariants, WithVariants } from "./variants.js";
import { compileLayer, compileMergedLayers } from "./build-recipe.js";
import { createRegistry, layerOf, mergeLayers } from "./compose.js";
import { warnUnknownNames, warnUnknownProperties } from "./check-names.js";
import type { KindVariants } from "./recipe-config.js";
import type { LooseRecipeKind } from "./kind.js";
import { checkRecipeConfig } from "./check-config.js";
import { createSelector } from "./selector.js";
import { withVariants } from "./variants.js";

const recipes = createRegistry<unknown>("recipe");

interface LooseKindRecipeConfig {
  readonly composes?: readonly unknown[] | undefined;
  readonly base?: unknown;
  readonly variants: KindVariants<unknown>;
  readonly compoundVariants?:
    readonly { readonly variants: SelectedVariants }[] | undefined;
  readonly defaultVariants?: SelectedVariants | undefined;
  readonly cache?: boolean | undefined;
}

type LooseKindRecipe = WithVariants<
  (selection?: SelectedVariants | null) => unknown
>;

const asIs = (value: unknown): unknown => value;

/** Returns the function that creates the recipes of `kind`. */
function recipeCreatorOf(
  kind: LooseRecipeKind,
): (config: LooseKindRecipeConfig) => LooseKindRecipe {
  const { cache: kindCache = true, valueCheck, valueName = "value" } = kind;
  const rules = { valueCheck, valueName };

  return (config) => {
    checkRecipeConfig(config, rules);
    warnUnknownProperties(config, false);
    const own = layerOf(config, { keep: asIs, slots: [], valueName });
    const layers = recipes.layersOf(config.composes ?? [], own);
    warnUnknownNames(own, layers, false);
    const { compiled, build } =
      layers.length === 1
        ? compileLayer(kind, own)
        : compileMergedLayers(kind, mergeLayers(layers));
    const options = { cache: config.cache ?? kindCache };
    const recipe = createSelector(compiled, build, options);
    return recipes.withLayers(withVariants(recipe, compiled), layers);
  };
}

export { recipeCreatorOf };
export type { LooseKindRecipe, LooseKindRecipeConfig };
