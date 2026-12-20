import type { RecipeKind, ValueCheck } from "@lynstack/recipe";
import type { BuildOptions } from "./build-options.js";
import type { JoinClasses } from "./join-classes.js";
import { appendClasses } from "./join-classes.js";

const valueCheck: ValueCheck = {
  accepts: (value) => typeof value === "string",
  expected: "a string of classes",
};

/** The kind of recipes whose classes are concatenated. */
function concatKind({
  cache,
}: BuildOptions): RecipeKind<string, string, string> {
  return {
    cache,
    combine: appendClasses,
    initial: (base) => base ?? "",
    reduce: appendClasses,
    valueCheck,
  };
}

/** The kind of recipes whose classes are passed to `joinClasses`. */
function joinKind(
  { cache }: BuildOptions,
  joinClasses: JoinClasses,
): RecipeKind<string, readonly string[], string> {
  return {
    cache,
    combine: appendClasses,
    finish: joinClasses,
    initial: (base) => [base ?? ""],
    reduce: (classNames, classes) => [...classNames, classes],
    valueCheck,
  };
}

export { concatKind, joinKind };
