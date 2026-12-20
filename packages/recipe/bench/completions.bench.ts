import { describe, expect, it } from "vitest";
import { API } from "typescript/sync";
import { createFileSystemLayer } from "typescript/fs";

const cursor = "/*|*/";

const testPath = expect.getState().testPath ?? "";
const folder = `${testPath.slice(0, testPath.lastIndexOf("/"))}/completions`;

/** The text of an object with `length` properties, named from `prefix`. */
function objectOf(
  prefix: string,
  length: number,
  valueOf: (index: number) => string,
): string {
  const properties = Array.from(
    { length },
    (_each, index) => `${prefix}${String(index)}: ${valueOf(index)}`,
  );
  return `{ ${properties.join(", ")} }`;
}

const slots = ["slot0", "slot1", "slot2", "slot3", "slot4", "slot5"];

/** Three kinds of style that share most of their properties. */
const types = ["a", "b", "c"]
  .map((own) => {
    const properties = objectOf("property", 60, () => '"on" | "off" | number');
    return `interface Style_${own} extends Partial<${properties}> { ${own}?: number }`;
  })
  .join("\n");

const styleUnion = "Style_a | Style_b | Style_c";

const styleOf = (index: number): string =>
  `{ property0: ${String(index)}, property1: 4, property2: "on" }`;

const variants = objectOf("variant", 5, () =>
  objectOf("option", 6, (option) =>
    objectOf("slot", slots.length, (slot) => styleOf(option + slot)),
  ),
);

const slotRecipe = `import { createSlotRecipeKind } from "@lynstack/recipe";
${types}
const slotRecipe = createSlotRecipeKind({
  initial: (base: ${styleUnion} | undefined): object => ({ ...base }),
  reduce: (style: object, value: ${styleUnion}): object => ({ ...style, ...value }),
});
slotRecipe({
  slots: ${JSON.stringify(slots)},
  variants: ${variants},
  compoundVariants: [
    { variants: { variant0: "option0" }, value: { slot0: { ${cursor} } } },
  ],
});`;

const plainFunction = `${types}
declare function create(styles: Readonly<Record<string, ${styleUnion}>>): void;
create({
  ...${objectOf("style", 5 * 6 * slots.length, styleOf)},
  last: { ${cursor} },
});`;

/**
 * How many times as long as in a plain function that takes as many values
 * a completion in a slot recipe may take. It takes
 * less than twice as long; a check that
 * repeats a union of values for each slot of each option makes it
 * about thirteen times.
 */
const limit = 5;

const rounds = 7;

interface Completion {
  readonly names: readonly string[];
  readonly milliseconds: number;
}

/**
 * Completes each of `sources` at its cursor, in turn, several times, each
 * as after an edit, and returns the names and the shortest time of each. It
 * times the completion alone, since opening the module takes longer than
 * most completions and would hide a slow one.
 */
function completionsOf(sources: readonly string[]): readonly Completion[] {
  const module = `${folder}/module.ts`;
  const config = JSON.stringify({
    extends: "../../tsconfig.json",
    include: [],
    files: ["module.ts"],
  });
  const api = new API();

  const complete = (source: string, round: number): Completion => {
    const { operation } = api.createSnapshot({
      fileSystem: createFileSystemLayer([
        [`${folder}/tsconfig.json`, config],
        [module, `${source}\n// ${String(round)}`],
      ]),
      openFiles: [module],
    });
    const [{ project }] = operation.openedFiles;
    const start = performance.now();
    const info = project.languageService.getCompletionsAtPosition(
      module,
      source.indexOf(cursor),
    );
    const milliseconds = performance.now() - start;
    const names: string[] = [];
    for (const { name } of info?.entries ?? []) {
      names.push(name);
    }
    return { milliseconds, names };
  };

  try {
    const completions = Array.from({ length: rounds }, (_each, round) =>
      sources.map((source) => complete(source, round)),
    );
    return sources.map((_source, index) => {
      const each = completions.flatMap((round: readonly Completion[]) =>
        round.slice(index, index + 1),
      );
      return {
        milliseconds: Math.min(...each.map(({ milliseconds }) => milliseconds)),
        names: each.flatMap(({ names }) => names),
      };
    });
  } finally {
    api.close();
  }
}

describe("completions of a value in a large slot recipe", () => {
  it("take at most a few times as long as in a plain function", () => {
    const [inRecipe, inFunction] = completionsOf([slotRecipe, plainFunction]);

    expect(new Set(inRecipe?.names)).toStrictEqual(new Set(inFunction?.names));
    expect(inRecipe?.names).toContain("property0?");
    expect(inRecipe?.milliseconds).toBeLessThan(
      limit * Number(inFunction?.milliseconds),
    );
  });
});
