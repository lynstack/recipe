import type { JoinClasses } from "./join-classes.js";

/** Adds `classes` to a class name that a recipe returned. */
type AddClasses = (className: string, classes: string) => string;

/** The class names of one generation, by class name, then added classes. */
type Generation = Map<string, Map<string, string>>;

/**
 * How many class names a generation holds. The cache keeps two, so that it
 * never holds more than twice as many, whatever the added classes are.
 */
const generationSize = 1000;

/**
 * Returns a function that adds classes with `joinClasses`, and keeps the
 * class names it returned last, since a join that merges classes does much
 * more work than a lookup. A class name that is read moves to the current
 * generation; when that is full, it replaces the previous one, with the
 * class names that were not read since.
 */
function cachedAddClasses(joinClasses: JoinClasses): AddClasses {
  let current: Generation = new Map();
  let previous: Generation = new Map();
  let size = 0;

  const keep = (className: string, classes: string, joined: string): void => {
    if (size >= generationSize) {
      previous = current;
      current = new Map();
      size = 0;
    }
    const joinedByClasses = current.get(className);
    if (joinedByClasses === undefined) {
      current.set(className, new Map([[classes, joined]]));
    } else {
      joinedByClasses.set(classes, joined);
    }
    size += 1;
  };

  return (className, classes) => {
    const cached = current.get(className)?.get(classes);
    if (cached !== undefined) {
      return cached;
    }
    const joined =
      previous.get(className)?.get(classes) ??
      joinClasses([className, classes]);
    keep(className, classes, joined);
    return joined;
  };
}

/** Returns a function that adds classes with `joinClasses` on every call. */
function uncachedAddClasses(joinClasses: JoinClasses): AddClasses {
  return (className, classes) => joinClasses([className, classes]);
}

export { cachedAddClasses, generationSize, uncachedAddClasses };
export type { AddClasses };
