/** The recipes of the engine that the recipes of this package are built on. */
interface EngineRecipes<Composable extends object> {
  /**
   * Returns `config` with the recipe of the engine in place of each recipe
   * of this package in `composes`. Anything else that it lists stays, and
   * the engine rejects it unless it created it.
   */
  readonly configOf: <Config extends ComposingConfig<Composable>>(
    config: Config,
  ) => Config;
  /** Records that `recipe` is built on `engineRecipe`. */
  readonly set: (recipe: object, engineRecipe: Composable) => void;
}

interface ComposingConfig<Composable> {
  readonly composes?: readonly Composable[] | undefined;
}

/** Whether `config`, which untyped code may leave out, composes recipes. */
function isComposing(config: unknown): boolean {
  return (
    typeof config === "object" &&
    config !== null &&
    "composes" in config &&
    Array.isArray(config.composes)
  );
}

function createEngineRecipes<
  Composable extends object,
>(): EngineRecipes<Composable> {
  const engineRecipes = new WeakMap<object, Composable>();
  return {
    configOf: <Config extends ComposingConfig<Composable>>(
      config: Config,
    ): Config =>
      isComposing(config)
        ? {
            ...config,
            composes: config.composes?.map(
              (recipe) => engineRecipes.get(recipe) ?? recipe,
            ),
          }
        : config,
    set: (recipe, engineRecipe): void => {
      engineRecipes.set(recipe, engineRecipe);
    },
  };
}

export { createEngineRecipes };
export type { EngineRecipes };
