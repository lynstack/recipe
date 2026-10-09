import { describe, expect, it } from "vitest";
import { API } from "typescript/unstable/sync";

const cursor = "/*|*/";

const imports = `import { createSlotStyleRecipe, createStyleRecipe, createThemedRecipes } from "../index.js";`;

const testPath = expect.getState().testPath ?? "";
const folder = `${testPath.slice(0, testPath.lastIndexOf("/"))}/completions`;

/**
 * Returns the names that an editor completes at the cursor, `/*|*\/`, in
 * `source`, a module of the package's sources that imports the creators.
 */
function completionsAt(source: string): readonly string[] {
  const module = `${folder}/module.ts`;
  const text = `${imports}\n${source}\n`;
  const files = new Map([
    [
      `${folder}/tsconfig.json`,
      JSON.stringify({
        extends: "../../tsconfig.json",
        include: [],
        files: ["module.ts"],
      }),
    ],
    [module, text],
  ]);
  const api = new API({
    fs: {
      readFile: (file: string): string | undefined => files.get(file),
      fileExists: (file: string): true | undefined =>
        files.has(file) ? true : undefined,
      directoryExists: (directory: string): true | undefined =>
        directory === folder ? true : undefined,
    },
  });
  try {
    const project = api
      .updateSnapshot({ openFiles: [module] })
      .getDefaultProjectForFile(module);
    const info = project?.checker.getCompletionsAtPosition(
      module,
      text.indexOf(cursor),
    );
    const names: string[] = [];
    for (const { name } of info?.entries ?? []) {
      names.push(name.replace(/\?$/u, ""));
    }
    return names;
  } finally {
    api.close();
  }
}

const variants = `{ tone: { neutral: { opacity: 1 }, danger: { opacity: 0.5 } }, size: { sm: {}, md: {} } }`;
const slotVariants = `{ tone: { neutral: { root: { opacity: 1 } }, danger: {} } }`;
const themed = `const themed = createThemedRecipes<{ readonly gap: number }>();`;

describe("completions in the config of createStyleRecipe", () => {
  it("completes the style properties of base", () => {
    expect(
      completionsAt(
        `createStyleRecipe({ base: { ${cursor} }, variants: ${variants} });`,
      ),
    ).toStrictEqual(expect.arrayContaining(["margin", "opacity", "color"]));
  });

  it("completes the style properties of an option", () => {
    expect(
      completionsAt(
        `createStyleRecipe({ variants: { tone: { neutral: { ${cursor} } } } });`,
      ),
    ).toStrictEqual(expect.arrayContaining(["margin", "opacity", "color"]));
  });

  it("completes the variant names of defaultVariants", () => {
    expect(
      completionsAt(
        `createStyleRecipe({ variants: ${variants}, defaultVariants: { ${cursor} } });`,
      ),
    ).toStrictEqual(expect.arrayContaining(["tone", "size"]));
  });

  it("completes the variant names of defaultVariants next to a default", () => {
    expect(
      completionsAt(
        `createStyleRecipe({ variants: ${variants}, defaultVariants: { size: "sm", ${cursor} } });`,
      ),
    ).toStrictEqual(expect.arrayContaining(["tone"]));
  });

  it("completes the options of defaultVariants", () => {
    expect(
      completionsAt(
        `createStyleRecipe({ variants: ${variants}, defaultVariants: { tone: "${cursor}" } });`,
      ),
    ).toStrictEqual(expect.arrayContaining(["neutral", "danger"]));
  });

  it("completes the variant names of a call", () => {
    expect(
      completionsAt(
        `const button = createStyleRecipe({ variants: ${variants} });\nbutton({ ${cursor} });`,
      ),
    ).toStrictEqual(expect.arrayContaining(["tone", "size"]));
  });
});

describe("completions in the config of createSlotStyleRecipe", () => {
  it("completes the slot names of base", () => {
    expect(
      completionsAt(`createSlotStyleRecipe({
        slots: ["root", "label"],
        base: { ${cursor} },
        variants: ${slotVariants},
      });`),
    ).toStrictEqual(expect.arrayContaining(["root", "label"]));
  });

  it("completes the style properties of a slot of base", () => {
    expect(
      completionsAt(`createSlotStyleRecipe({
        slots: ["root", "label"],
        base: { root: { ${cursor} } },
        variants: ${slotVariants},
      });`),
    ).toStrictEqual(expect.arrayContaining(["margin", "opacity", "color"]));
  });

  it("completes the slot names of an option", () => {
    expect(
      completionsAt(`createSlotStyleRecipe({
        slots: ["root", "label"],
        variants: { tone: { neutral: { ${cursor} } } },
      });`),
    ).toStrictEqual(expect.arrayContaining(["root", "label"]));
  });

  it("completes the style properties of a slot of an option", () => {
    expect(
      completionsAt(`createSlotStyleRecipe({
        slots: ["root", "label"],
        variants: { tone: { neutral: { label: { ${cursor} } } } },
      });`),
    ).toStrictEqual(expect.arrayContaining(["margin", "opacity", "color"]));
  });

  it("completes the variant names of defaultVariants", () => {
    expect(
      completionsAt(`createSlotStyleRecipe({
        slots: ["root", "label"],
        variants: ${slotVariants},
        defaultVariants: { ${cursor} },
      });`),
    ).toStrictEqual(["tone"]);
  });
});

describe("completions in the compound variants of createStyleRecipe", () => {
  it("completes the variant names of a condition", () => {
    expect(
      completionsAt(`createStyleRecipe({
        variants: ${variants},
        compoundVariants: [{ variants: { ${cursor} }, style: {} }],
      });`),
    ).toStrictEqual(expect.arrayContaining(["tone", "size"]));
  });

  it("completes the style properties", () => {
    expect(
      completionsAt(`createStyleRecipe({
        variants: ${variants},
        compoundVariants: [{ variants: { tone: "danger" }, style: { ${cursor} } }],
      });`),
    ).toStrictEqual(expect.arrayContaining(["margin", "opacity", "color"]));
  });
});

describe("completions in the compound variants of createSlotStyleRecipe", () => {
  it("completes the variant names of a condition", () => {
    expect(
      completionsAt(`createSlotStyleRecipe({
        slots: ["root", "label"],
        variants: ${slotVariants},
        compoundVariants: [{ variants: { ${cursor} }, styles: {} }],
      });`),
    ).toStrictEqual(["tone"]);
  });

  it("completes the slot names", () => {
    expect(
      completionsAt(`createSlotStyleRecipe({
        slots: ["root", "label"],
        variants: ${slotVariants},
        compoundVariants: [{ variants: { tone: "danger" }, styles: { ${cursor} } }],
      });`),
    ).toStrictEqual(expect.arrayContaining(["root", "label"]));
  });

  it("completes the style properties of a slot", () => {
    expect(
      completionsAt(`createSlotStyleRecipe({
        slots: ["root", "label"],
        variants: ${slotVariants},
        compoundVariants: [{ variants: { tone: "danger" }, styles: { label: { ${cursor} } } }],
      });`),
    ).toStrictEqual(expect.arrayContaining(["margin", "opacity", "color"]));
  });
});

describe("completions in the config of themed recipes", () => {
  it("completes the variant names of defaultVariants of a style recipe", () => {
    expect(
      completionsAt(`${themed}
      themed.createStyleRecipe((theme) => ({
        base: { gap: theme.gap },
        variants: ${variants},
        defaultVariants: { ${cursor} },
      }));`),
    ).toStrictEqual(expect.arrayContaining(["tone", "size"]));
  });
});

const themedTones = `variants: { tone: { neutral: {}, danger: {} }, size: { sm: {} } },`;
const themedStyleRecipe = `themed.createStyleRecipe((theme) => ({
  base: { gap: theme.gap },
  ${themedTones}`;
const themedSlotRecipe = `themed.createSlotStyleRecipe((theme) => ({
  slots: ["root", "label"],
  base: { root: { gap: theme.gap } },
  ${themedTones}`;

describe("completions in the compound variants of themed recipes", () => {
  it.each([
    [
      themedStyleRecipe,
      `{ variants: { ${cursor} }, style: {} }`,
      ["tone", "size"],
    ],
    [
      themedStyleRecipe,
      `{ variants: { tone: "danger", ${cursor} }, style: {} }`,
      ["size"],
    ],
    [
      themedSlotRecipe,
      `{ variants: { ${cursor} }, styles: {} }`,
      ["tone", "size"],
    ],
    [
      themedSlotRecipe,
      `{ variants: { tone: "danger", ${cursor} }, styles: {} }`,
      ["size"],
    ],
    [
      themedSlotRecipe,
      `{ variants: { tone: "danger" }, styles: { root: {} } }, { variants: { ${cursor} }, styles: {} }`,
      ["tone", "size"],
    ],
    [
      themedSlotRecipe,
      `{ variants: { tone: "danger" }, styles: { ${cursor} } }`,
      ["root", "label"],
    ],
    [
      themedSlotRecipe,
      `{ variants: { tone: "danger" }, styles: { root: {}, ${cursor} } }`,
      ["label"],
    ],
    [
      themedSlotRecipe,
      `{ variants: { tone: "danger" }, styles: { label: { ${cursor} } } }`,
      ["margin", "opacity", "color"],
    ],
  ] as const)("completes in %s, in %s", (recipe, compounds, names) => {
    expect(
      completionsAt(
        `${themed}\n${recipe}\n  compoundVariants: [${compounds}],\n}));`,
      ),
    ).toStrictEqual(expect.arrayContaining([...names]));
  });
});

describe("completions in a themed config being written", () => {
  it.each([
    "(theme: { readonly gap: number }) => ({ base: { root: { gap: theme.gap } },",
    "() => ({ base: { root: { gap: themed.themeToken.gap, paddng: 1 } },",
  ])("completes variant and slot names in %s", (config) => {
    const recipe = `${themed}\nthemed.createSlotStyleRecipe(${config} slots: ["root", "label"], variants: { raised: { true: {} } }, compoundVariants:`;
    const condition = `${recipe} [{ variants: { r${cursor} }, styles: {} }] }));`;
    const styles = `${recipe} [{ variants: {}, styles: { ${cursor} } }] }));`;

    expect(completionsAt(condition)).toStrictEqual(["raised"]);
    expect(completionsAt(styles)).toStrictEqual(
      expect.arrayContaining(["label", "root"]),
    );
  });
});

const themedConfigs = [
  ["(theme) =>", "theme.gap"],
  ["() =>", "themed.themeToken.gap"],
] as const;

describe.each(themedConfigs)(
  "completions in the config of a themed style recipe, %s",
  (parameter, gap) => {
    const recipe = (config: string): string =>
      `${themed}\nthemed.createStyleRecipe(${parameter} ({ ${config} }));`;

    it("completes the style properties of base", () => {
      expect(
        completionsAt(
          recipe(`base: { gap: ${gap}, ${cursor} }, variants: ${variants},`),
        ),
      ).toStrictEqual(expect.arrayContaining(["margin", "opacity", "color"]));
    });

    it("completes the style properties of an option", () => {
      expect(
        completionsAt(
          recipe(
            `base: { gap: ${gap} }, variants: { tone: { neutral: { ${cursor} } } },`,
          ),
        ),
      ).toStrictEqual(expect.arrayContaining(["margin", "opacity", "color"]));
    });

    it("completes the options of defaultVariants", () => {
      expect(
        completionsAt(
          recipe(
            `base: { gap: ${gap} }, variants: ${variants}, defaultVariants: { tone: "${cursor}" },`,
          ),
        ),
      ).toStrictEqual(["danger", "neutral"]);
    });
  },
);

describe.each(themedConfigs)(
  "completions in the config of a themed slot style recipe, %s",
  (parameter, gap) => {
    const recipe = (config: string): string =>
      `${themed}\nthemed.createSlotStyleRecipe(${parameter} ({ slots: ["root", "label"], ${config} }));`;

    it("completes the slot names of base", () => {
      expect(
        completionsAt(
          recipe(
            `base: { root: { gap: ${gap} }, ${cursor} }, variants: ${slotVariants},`,
          ),
        ),
      ).toStrictEqual(["label"]);
    });

    it("completes the style properties of a slot of base", () => {
      expect(
        completionsAt(
          recipe(
            `base: { root: { gap: ${gap}, ${cursor} } }, variants: ${slotVariants},`,
          ),
        ),
      ).toStrictEqual(expect.arrayContaining(["margin", "opacity", "color"]));
    });

    it("completes the slot names of an option", () => {
      expect(
        completionsAt(
          recipe(
            `base: { root: { gap: ${gap} } }, variants: { tone: { neutral: { ${cursor} } } },`,
          ),
        ),
      ).toStrictEqual(expect.arrayContaining(["root", "label"]));
    });

    it("completes the style properties of a slot of an option", () => {
      expect(
        completionsAt(
          recipe(
            `base: { root: { gap: ${gap} } }, variants: { tone: { neutral: { label: { ${cursor} } } } },`,
          ),
        ),
      ).toStrictEqual(expect.arrayContaining(["margin", "opacity", "color"]));
    });

    it("completes the options of defaultVariants", () => {
      expect(
        completionsAt(
          recipe(
            `base: { root: { gap: ${gap} } }, variants: ${slotVariants}, defaultVariants: { tone: "${cursor}" },`,
          ),
        ),
      ).toStrictEqual(["danger", "neutral"]);
    });
  },
);

describe("completions in a call of a recipe", () => {
  it("completes the options of a variant of a style recipe", () => {
    expect(
      completionsAt(
        `const button = createStyleRecipe({ variants: ${variants} });\nbutton({ tone: "${cursor}" });`,
      ),
    ).toStrictEqual(["danger", "neutral"]);
  });

  it("completes the options of a variant of a slot style recipe", () => {
    expect(
      completionsAt(
        `const field = createSlotStyleRecipe({ slots: ["root"], variants: ${slotVariants} });\nfield({ tone: "${cursor}" });`,
      ),
    ).toStrictEqual(["danger", "neutral"]);
  });
});

const composed = `const control = createStyleRecipe({ variants: { size: { sm: {}, md: {} } } });
const field = createSlotStyleRecipe({ slots: ["root", "label"], variants: { invalid: { true: {} } } });`;
const composesControl = `composes: [control], variants: { tone: { neutral: {} } },`;
const composesField = `composes: [field], slots: ["icon"], variants: { dense: { true: {} } },`;

describe("completions in a config that composes recipes", () => {
  it.each([
    [
      `createStyleRecipe({ ${composesControl} defaultVariants: { ${cursor} } });`,
      ["size", "tone"],
    ],
    [
      `createStyleRecipe({ ${composesControl} defaultVariants: { size: "${cursor}" } });`,
      ["md", "sm"],
    ],
    [
      `createStyleRecipe({ ${composesControl} compoundVariants: [{ variants: { ${cursor} }, style: {} }] });`,
      ["size", "tone"],
    ],
    [
      `createStyleRecipe({ ${composesControl} compoundVariants: [{ variants: { size: "${cursor}" }, style: {} }] });`,
      ["md", "sm"],
    ],
    [
      `createSlotStyleRecipe({ ${composesField} defaultVariants: { ${cursor} } });`,
      ["dense", "invalid"],
    ],
    [
      `createSlotStyleRecipe({ ${composesField} compoundVariants: [{ variants: { ${cursor} }, styles: {} }] });`,
      ["dense", "invalid"],
    ],
    [
      `createSlotStyleRecipe({ composes: [field], slots: ["icon"], base: { ${cursor} }, variants: {} });`,
      ["icon", "label", "root"],
    ],
    [
      `createSlotStyleRecipe({ composes: [field], slots: ["icon"], variants: { dense: { true: { ${cursor} } } } });`,
      ["icon", "label", "root"],
    ],
    [
      `createSlotStyleRecipe({ ${composesField} compoundVariants: [{ variants: { dense: true }, styles: { ${cursor} } }] });`,
      ["icon", "label", "root"],
    ],
  ] as const)("completes in %s", (source, names) => {
    expect(new Set(completionsAt(`${composed}\n${source}`))).toStrictEqual(
      new Set(names),
    );
  });
});
