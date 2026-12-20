import type { SelectedVariants, WithVariants } from "./variants.js";
import { checkSlotRecipeConfig, slotValuesCheck } from "./check-config.js";
import { compileVariants, withVariants } from "./variants.js";
import { createRegistry, layerOf, mergeLayers } from "./compose.js";
import { createSlotsBuilder, noSlotValues } from "./slots.js";
import { warnUnknownNames, warnUnknownProperties } from "./check-names.js";
import type { KindSlotVariants } from "./slot-recipe-config.js";
import type { LooseRecipeKind } from "./kind.js";
import type { LooseSlotValues } from "./slots.js";
import { createSelector } from "./selector.js";

const slotRecipes = createRegistry<LooseSlotValues>("slot recipe");

interface LooseSlotRecipeConfig {
  readonly composes?: readonly unknown[] | undefined;
  readonly slots: readonly string[];
  readonly base?: LooseSlotValues | undefined;
  readonly variants: KindSlotVariants<unknown>;
  readonly compoundVariants?:
    readonly { readonly variants: SelectedVariants }[] | undefined;
  readonly defaultVariants?: SelectedVariants | undefined;
  readonly cache?: boolean | undefined;
}

type LooseSlotRecipe = WithVariants<
  (selection?: SelectedVariants | null) => Readonly<Record<string, unknown>>
>;

/** Copies the values of some slots, which a checked config may leave out. */
function copySlotValues(values: unknown): unknown {
  return typeof values === "object" ? { ...values } : values;
}

/** Returns the function that creates the slot recipes of `kind`. */
function slotRecipeCreatorOf(
  kind: LooseRecipeKind,
): (config: LooseSlotRecipeConfig) => LooseSlotRecipe {
  const { cache: kindCache = true, valueName = "value" } = kind;
  const rules = { valueCheck: slotValuesCheck(kind.valueCheck), valueName };

  return (config) => {
    checkSlotRecipeConfig(config, rules);
    warnUnknownProperties(config, true);
    const own = layerOf(config, {
      keep: copySlotValues,
      slots: config.slots,
      valueName,
    });
    const layers = slotRecipes.layersOf(config.composes ?? [], own);
    warnUnknownNames(own, layers, true);
    const merged = mergeLayers(layers);
    const compiled = compileVariants<readonly LooseSlotValues[]>({
      ...merged,
      noValue: noSlotValues,
    });
    const build = createSlotsBuilder(kind, compiled, merged);
    const recipe = createSelector(compiled, build, {
      cache: config.cache ?? kindCache,
    });
    return slotRecipes.withLayers(withVariants(recipe, compiled), layers);
  };
}

export { slotRecipeCreatorOf };
export type { LooseSlotRecipe, LooseSlotRecipeConfig };
