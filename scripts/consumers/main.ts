/**
 * Installs the packed packages in a copy of each app of `consumers`, with
 * pnpm, outside the repository, as an app installs them from npm, and
 * compiles it with declarations. Inside the workspace, pnpm links the
 * package folders, whose types TypeScript can always name; an app that
 * installs the packages can name only the types that its own dependencies
 * export. It also checks that the declarations of the recipes of each
 * chain of an app, `chain.ts` or a module ending in `-chain.ts`, grow
 * linearly with the level of composition.
 *
 * Options:
 * - `--packages <folder>`: the tarballs to install. Without it, the
 *   packages are packed first.
 * - `--typescript <version>`: the TypeScript to compile with. Defaults to
 *   the one of the repository.
 * - `--react-native <version>`: the React Native of the apps that depend on
 *   it, with the React and React types it asks for. Defaults to the one each
 *   app lists.
 */
import { parseArgs } from "node:util";
import path from "node:path";
import { rmSync } from "node:fs";

import {
  appsIn,
  compiles,
  growsLinearly,
  packLibrary,
  packPackages,
  tarballsIn,
} from "./apps.ts";
import { install, reactNativeAt } from "./install.ts";
import type { Installation } from "./install.ts";
import { readManifest } from "../shared/manifest.ts";
import { root } from "../shared/workspace.ts";
import { temporaryFolder } from "../shared/files.ts";

const consumers = path.join(root, "consumers");

const { values: options } = parseArgs({
  options: {
    packages: { type: "string" },
    "react-native": { type: "string" },
    typescript: { type: "string" },
  },
});

/** The TypeScript of the repository, which its root lists. */
function readRepositoryTypeScript(): string {
  const version = readManifest(path.join(root, "package.json")).devDependencies[
    "typescript"
  ];
  if (version === undefined) {
    throw new Error("The repository lists no TypeScript.");
  }
  return version;
}

/** The TypeScript that the apps compile with. */
const typescript = options.typescript ?? readRepositoryTypeScript();

const folder = temporaryFolder("consumers");
const packages =
  options.packages ?? packPackages(path.join(folder, "packages"));
const tarballs = new Map(tarballsIn(packages));
const installation: Installation = {
  reactNative:
    options["react-native"] === undefined
      ? {}
      : reactNativeAt(options["react-native"]),
  tarballs,
  typescript,
};
const failures: string[] = [];
for (const { library, name } of appsIn(consumers)) {
  const app = path.join(folder, name);
  install(path.join(consumers, name), app, installation);
  if (compiles(app)) {
    if (library !== undefined) {
      tarballs.set(library, packLibrary(app, path.join(folder, "libraries")));
    }
    if (!growsLinearly(app)) {
      failures.push(
        `the declarations of the app of ${name} grow faster than the levels of composition`,
      );
    }
  } else {
    failures.push(`the app of ${name} does not compile`);
  }
}
if (failures.length > 0) {
  throw new Error(`${failures.join("; ")}. The apps are in ${folder}.`);
}
rmSync(folder, { force: true, recursive: true });
