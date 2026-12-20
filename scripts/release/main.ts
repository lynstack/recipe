/**
 * Writes what the release workflow publishes for a tag into a new folder:
 * the tarball of each package; `packages.txt`, with a line
 * `<name>@<version> <tarball>` for each, in the order to publish them; and
 * `notes.md`, the notes of the GitHub release, from the changelogs. Fails
 * unless every package is at the version of the tag.
 *
 * Arguments: the tag, such as `v2.0.0`, and the folder.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import path from "node:path";

import { packageNames, packagesFolder, root } from "../shared/workspace.ts";
import { readJson, stringField } from "../shared/json.ts";
import { releaseNotes, releasedVersion } from "./notes.ts";
import type { ReleasedPackage } from "./notes.ts";
import { run } from "../shared/commands.ts";

const {
  positionals: [tag, destination],
} = parseArgs({ allowPositionals: true });

if (tag === undefined || destination === undefined) {
  throw new Error("Pass the tag and the folder: v2.0.0 ./release.");
}

/** The engine, which the other packages depend on, so it goes first. */
const engine = "recipe";

function readPackage(folder: string): ReleasedPackage {
  const manifest = readJson(path.join(packagesFolder, folder, "package.json"));
  return {
    changelog: readFileSync(
      path.join(packagesFolder, folder, "CHANGELOG.md"),
      "utf8",
    ),
    folder,
    name: stringField(manifest, "name"),
    version: stringField(manifest, "version"),
  };
}

/** Packs a package into `folder` and returns its line of `packages.txt`. */
function pack(released: ReleasedPackage, folder: string): string {
  run(
    "pnpm",
    ["--filter", released.name, "pack", "--pack-destination", folder],
    root,
  );
  const tarball = `lynstack-${released.folder}-${released.version}.tgz`;
  if (!existsSync(path.join(folder, tarball))) {
    throw new Error(`pnpm pack did not write ${tarball}.`);
  }
  return `${released.name}@${released.version} ${tarball}\n`;
}

const folders = [
  engine,
  ...packageNames().filter((name: string) => name !== engine),
];
const packages = folders.map((folder: string) => readPackage(folder));
const notes = releaseNotes(releasedVersion(tag, packages), packages);

const output = path.resolve(destination);
mkdirSync(output);
const lines = packages.map((released: ReleasedPackage) =>
  pack(released, output),
);
writeFileSync(path.join(output, "packages.txt"), lines.join(""));
writeFileSync(path.join(output, "notes.md"), notes);
