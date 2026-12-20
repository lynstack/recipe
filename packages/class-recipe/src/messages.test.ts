import { describe, expect, it } from "vitest";
import { API } from "typescript/sync";
import { createFileSystemLayer } from "typescript/fs";

const header = `import { cva, sva } from "../index.js";`;

/** The code of an error about a declaration that the module never reads. */
const unusedDeclaration = 6133;

const testPath = expect.getState().testPath ?? "";
const folder = `${testPath.slice(0, testPath.lastIndexOf("/"))}/messages`;

/**
 * Returns the messages of the errors that TypeScript reports in `source`, a
 * module of the package's sources that imports `cva` and `sva`.
 */
function errorsIn(source: string): readonly string[] {
  const module = `${folder}/module.ts`;
  const fileSystem = createFileSystemLayer([
    [
      `${folder}/tsconfig.json`,
      JSON.stringify({
        extends: "../../tsconfig.json",
        include: [],
        files: ["module.ts"],
      }),
    ],
    [module, `${header}\n${source}\n`],
  ]);
  const api = new API();
  try {
    const { operation } = api.createSnapshot({
      fileSystem,
      openFiles: [module],
    });
    const [{ project }] = operation.openedFiles;
    const messages: string[] = [];
    for (const { code, text } of project.program.getSemanticDiagnostics(
      module,
    )) {
      if (code !== unusedDeclaration) {
        messages.push(text);
      }
    }
    return messages;
  } finally {
    api.close();
  }
}

const variants = `{ tone: { neutral: "bg-gray-100", danger: "bg-red-600" } }`;

describe("the error messages of a recipe", () => {
  it("names the options of a variant", () => {
    expect(
      errorsIn(`cva({ variants: ${variants} })({ tone: "muted" });`),
    ).toStrictEqual([
      `Type '"muted"' is not assignable to type '"danger" | "neutral"'.`,
    ]);
  });

  it("names the options of a variant that composes another", () => {
    expect(
      errorsIn(`const base = cva({ variants: ${variants} });
cva({ composes: [base], variants: { tone: { muted: "bg-gray-50" } } })({ tone: "loud" });`),
    ).toStrictEqual([
      `Type '"loud"' is not assignable to type '"danger" | "muted" | "neutral"'.`,
    ]);
  });
});

describe("the error messages of a slot recipe", () => {
  it("names a slot that an option gives and the slots", () => {
    expect(
      errorsIn(`sva({
  slots: ["root", "label"],
  variants: { size: { sm: { root: "p-2", lable: "text-sm" } } },
});`),
    ).toStrictEqual([
      `Type '"text-sm"' is not assignable to type '"text-sm" & UnknownSlot<"lable", "label" | "root">'.`,
    ]);
  });
});
