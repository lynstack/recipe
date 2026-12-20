import {
  appendClasses,
  concatClasses,
  createJoinClasses,
} from "./join-classes.js";
import { cachedAddClasses, uncachedAddClasses } from "./add-classes.js";
import type { AddClasses } from "./add-classes.js";
import type { ClassJoin } from "./join.js";
import type { JoinClasses } from "./join-classes.js";
import { cx } from "./cx.js";

/** How the recipes of one set of creators combine and cache their classes. */
interface BuildOptions {
  /** Combines the class strings of a recipe into its class name. */
  readonly joinClasses: JoinClasses;
  /** Whether the classes are concatenated, so that no join has to run. */
  readonly concatenates: boolean;
  /** Whether a recipe caches its class names, unless its config says. */
  readonly cache: boolean;
  /**
   * Returns the function that adds the classes of a call to the class name
   * of a recipe that caches or not. The recipes that cache share one cache,
   * so its size does not grow with their number.
   */
  readonly addClassesOf: (cache: boolean) => AddClasses;
}

function createBuildOptions(join: ClassJoin, cache: boolean): BuildOptions {
  const joinClasses = createJoinClasses(join);
  const concatenates = joinClasses === concatClasses;
  // Concatenating two strings costs less than looking up the result.
  const cached = concatenates ? appendClasses : cachedAddClasses(joinClasses);
  const uncached = concatenates
    ? appendClasses
    : uncachedAddClasses(joinClasses);
  return {
    addClassesOf: (isCached): AddClasses => (isCached ? cached : uncached),
    cache,
    concatenates,
    joinClasses,
  };
}

const defaultBuildOptions: BuildOptions = createBuildOptions(cx, true);

export { createBuildOptions, defaultBuildOptions };
export type { BuildOptions };
