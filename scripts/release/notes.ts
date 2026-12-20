/** A package of a release, as the tagged commit holds it. */
interface ReleasedPackage {
  /** The name of its folder in `packages`. */
  readonly folder: string;
  readonly name: string;
  readonly version: string;
  /** The text of its `CHANGELOG.md`. */
  readonly changelog: string;
}

/** What Changesets writes for a package that a release does not change. */
const unchanged = "No changes in this release.";

/**
 * The version that `tag` names, such as `2.0.0-next.0` for
 * `v2.0.0-next.0`.
 *
 * @throws {Error} When `tag` names no version, or a package is at another.
 */
function releasedVersion(
  tag: string,
  packages: readonly ReleasedPackage[],
): string {
  const version = /^v(?<version>\d+\.\d+\.\d+(?:-next\.\d+)?)$/u.exec(tag)
    ?.groups?.["version"];
  if (version === undefined) {
    throw new Error(`${tag} is not the tag of a release, such as v2.0.0.`);
  }
  const others = packages
    .filter((released: ReleasedPackage) => released.version !== version)
    .map(
      (released: ReleasedPackage) => `${released.name} at ${released.version}`,
    );
  if (others.length > 0) {
    throw new Error(`The commit of ${tag} holds ${others.join(", ")}.`);
  }
  return version;
}

/**
 * What the changelog of a package says of `version`.
 *
 * @throws {Error} When it has no entry for `version`.
 */
function changesOf(released: ReleasedPackage, version: string): string {
  const heading = `## ${version}\n`;
  const [, entry] = released.changelog.split(`\n${heading}`);
  if (entry === undefined) {
    throw new Error(`The changelog of ${released.name} has no ${version}.`);
  }
  const [changes = ""] = entry.split("\n## ");
  return changes.trim();
}

/**
 * The notes of the GitHub release of `version`: what changed in each
 * package, under its name.
 *
 * @throws {Error} When no package changed.
 */
function releaseNotes(
  version: string,
  packages: readonly ReleasedPackage[],
): string {
  const notes = packages
    .map((released: ReleasedPackage) => ({
      changes: changesOf(released, version),
      name: released.name,
    }))
    .filter(
      ({ changes }: Readonly<{ changes: string }>) =>
        changes !== "" && changes !== unchanged,
    )
    .map(
      ({ changes, name }: Readonly<{ changes: string; name: string }>) =>
        `## ${name}\n\n${changes}\n`,
    );
  if (notes.length === 0) {
    throw new Error(`No changelog says what ${version} changes.`);
  }
  return notes.join("\n");
}

export { releaseNotes, releasedVersion };
export type { ReleasedPackage };
