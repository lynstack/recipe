# Contributing

Bug reports, fixes, docs, and ideas are welcome. Open an issue first
to agree on the approach to a larger change, or to one that touches the
public API, a dependency, or the build or release process.

A coding agent starts from [AGENTS.md](AGENTS.md), which points back here.

## Set up

The repository is a pnpm workspace. It uses Node.js 26 LTS and the pnpm
version that `package.json` names.

```sh
pnpm install
pnpm check
```

## Layout

- The repository is a pnpm workspace with a private root. The root holds
  what the packages share: the tools, `tsconfig.base.json`, the shared
  lint rules in `.oxlintrc.json`, the formatting rules, and the scripts.
  `docs` is a private workspace package.
- Each package in `packages` is self-contained: its own `package.json`
  with its scripts and development dependencies, `tsconfig.json`,
  `tsconfig.build.json` (the sources that tsdown builds),
  `vitest.config.ts`, `tsdown.config.ts`, `.oxlintrc.json`, README,
  CHANGELOG, and LICENSE. A package's `.oxlintrc.json`, and that
  of `docs`, extends the shared one and holds its own rules only.
- Each package has one entry point, `src/index.ts`; every public export
  goes through it. tsdown bundles it into `dist/index.js` and
  `dist/index.d.ts`.
- `src` holds the sources and their tests. Tests sit next to the code as
  `*.test.ts`, one file for each module or concept, whatever its length;
  the line limit applies to sources only. The `*.property.test.ts` tests
  generate configs and calls
  with fast-check and compare the results with a reference. Arbitraries
  that several property tests share sit in `*.arbitraries.ts`, which the
  build leaves out. Benchmarks sit in the package's `bench` folder as
  `*.bench.ts`. A benchmark imports its package by its name, so it runs
  against the built bundle, never against the sources directly.
- `consumers` holds the apps that check the published types as the
  users of each package compile them, in `consumers/<package>/<app>`:
  - `app`, an app of the package's users, with components that render
    its recipes, in React for `@lynstack/class-recipe` and in React
    Native for `@lynstack/native-recipe`, and, in `misuse.ts`, one call
    or config for each kind of mistake that the types reject, each
    under a `@ts-expect-error` that says why;
  - `library`, a design system built on the package, which publishes
    the declarations that tsc emits for its recipes and helpers, typed
    by inference;
  - `library-isolated`, a library that sets `isolatedDeclarations`, and
    types each recipe it exports;
  - `library-app`, an app that installs both libraries and not the
    package, uses their recipes, and extends them with their creators,
    with `skipLibCheck` off except where React Native needs it.

  Each is a private workspace package, with its own `package.json`,
  `tsconfig.json`, and `.oxlintrc.json`, that depends on its package, or
  on the libraries of its package, and on no other package of the
  workspace, as an app does, and exports what it builds with it, so that
  compiling it with declarations checks the published types. Each
  compiles with `tsconfig.json`, which emits its declarations, and with
  each profile next to it, which emits nothing: `tsconfig.strictest.json`,
  with the checks that strict projects add, such as
  `exactOptionalPropertyTypes`, and, for an app whose `tsconfig.json`
  resolves modules as Node.js does, `tsconfig.bundler.json`. A library
  lists `exports`, and `pnpm consumers` packs it after compiling it,
  before the apps that install it. In the workspace, pnpm links the
  package folder, whose types TypeScript can always name;
  `scripts/consumers` installs the packed packages in a copy of each app
  outside the repository, where an app can name only the types that its
  dependencies export. A type of `@lynstack/recipe` that the type of a
  recipe names, such as `RecipeComposition`, must therefore be exported
  by the package too. In the workspace, tsc emits declarations for a
  library that name packages it does not depend on, so `library-app` has
  no `check` there: only `pnpm consumers` compiles it.

- `api` keeps the public API of each package in `api/<package>.d.ts`,
  which is its `dist/index.d.ts` without comments, so that every change to
  a public type shows in a diff. Only `pnpm api --update` writes it.
- A package's README is short: what the package does, how to install it,
  one example, and links to the docs. The docs hold everything else.
- A package's `CHANGELOG.md` lists its versions, the newest first, each
  with what changed for its users. `pnpm release:version` writes it from
  the changesets in `.changeset`, and it ships in the package.
  When it grows long, move the entries of earlier major versions to a
  file of their own, such as `CHANGELOG-1.x.md`, and link to it.
- `scripts` holds Node.js programs for maintainers, written in TypeScript
  that Node.js runs directly. `scripts/measure` runs the benchmarks of
  each package and saves the raw results, never formatted text, in
  `docs/src/measurements/<package>.json`. It has one module per package,
  which names the benchmarks that package reports. `scripts/consumers`
  compiles the apps of `consumers` with the packed packages,
  `scripts/sources` compiles the sources of each package, tests and
  benchmarks included, with a given TypeScript, and `scripts/api`
  compares the public API of each package with `api`. `scripts/release`
  packs what the release workflow publishes. `scripts/shared`
  holds what several of them use: the paths of the workspace, reading
  JSON and manifests, running commands, and temporary folders.
- `examples` holds an example of each package that readers open in the
  browser, from the Open in StackBlitz or Open in Snack link of its
  overview page: `recipe` and `class-recipe` are React apps, built with
  Vite, that StackBlitz opens from the `main` branch, and
  `native-recipe/App.tsx` is the app of an Expo Snack, whose link
  `docs/src/packages.ts` builds. The examples are not in the workspace:
  they install the published packages, at the exact version of their last
  release, with npm.
- `compat` checks the packed packages where the docs say they run.
  `compat/versions.json` holds the oldest Node.js, Bun, Deno, and
  TypeScript that the packages support, and the docs read their
  requirements from it. `smoke.mjs` imports each package and `smoke.cjs`
  requires it. The sources of each package are compiled with the oldest
  TypeScript.
  To support an older or newer minimum, change `versions.json`; never
  write those versions by hand in the docs.
- `.github/workflows` holds three workflows:
  - `ci.yml` runs every check on each push to `main` and `next` and on
    each pull request: the scripts, `api`, knip, and the docs; each package with
    its apps of `consumers`; the benchmarks of each package, except the
    comparisons with other libraries, with their speeds in the summary of
    the run; the sources with the oldest TypeScript; and,
    with the packages packed once, `compat` on the oldest and the newest
    of each runtime, and `pnpm consumers` with the oldest and the newest
    TypeScript and React Native.
  - `release.yml` runs `ci.yml`, then publishes every package
    ([Releasing](#releasing)), and after a stable version measures the
    packages and commits the results to `main`.
  - `docs.yml` builds the docs and deploys them to GitHub Pages on every
    push to `main` that changes them, and when `release.yml` asks.

## Commands

Run `pnpm check` at the root before every commit. It runs the `check`
script of each package and of the docs, dependencies first, then
checks the public API of each package with `pnpm api` and the exports
that nothing uses with `pnpm knip`, typechecks and lints the scripts, and checks formatting. The docs' `check`
typechecks them, lints them, checks their formatting, and builds them. A
package's `check` builds it
(which runs publint and Are the Types Wrong), typechecks it, lints it,
checks its formatting, and runs its tests. The `check` of an app of
`consumers` compiles it and lints it.
`@lynstack/class-recipe` and `@lynstack/native-recipe` need
`@lynstack/recipe` built first.

Run a package's scripts with `pnpm --filter <name> <script>`, such as
`pnpm --filter @lynstack/recipe test`, or from its folder. To check a
package with its apps, run
`pnpm --filter @lynstack/class-recipe --filter "./consumers/class-recipe/**" check`.

### What to run for a change

`pnpm check` before every commit, and, by what you changed:

| You changed                                            | Also run                                                |
| ------------------------------------------------------ | ------------------------------------------------------- |
| A public type, or a dependency between the packages    | `pnpm build`, `pnpm api --update`, and `pnpm consumers` |
| A type that a test exercises in a new way              | `pnpm sources --typescript <oldest>`                    |
| Something that affects speed                           | `pnpm bench`                                            |
| What the packages need from React Native or TypeScript | `pnpm consumers` with `--react-native`/`--typescript`   |

The oldest TypeScript is the one in `compat/versions.json`. Run these one
after another, since each builds the packages into the same `dist`, and
run the benchmarks with nothing else running.

### Every command

- `pnpm test` runs the tests of every package.
- `pnpm api` checks that the public API of each built package is the one
  that `api/<package>.d.ts` keeps, and writes how they differ. After a
  change to a public type, run `pnpm api --update` and commit `api` with
  the change.
- `pnpm knip` finds the files, dependencies, and exports that nothing
  uses, as `knip.json` sets it up. It also checks the public exports of the
  packages: name a new one where its users would, in an app of
  `consumers/<package>`.
- `test:coverage`, in a package, runs its tests and reports coverage. Use
  it to find behavior without a test; it sets no threshold, and a test
  written only to cover a line adds nothing.
- `pnpm bench` builds each package and runs its benchmarks. `ci.yml` runs
  them on every push, so run it yourself only while you work on speed.
- `pnpm measure` builds the packages, runs their benchmarks, and saves the
  results, with the date, in `docs/src/measurements`. Pass
  package folder names, as in `pnpm measure class-recipe`, to measure only
  those. It takes a few minutes. `release.yml` runs it after each stable
  release and commits the results to `main`, so never commit the results
  of your own machine.
- `pnpm consumers` packs the packages, installs them in a copy of each
  app of `consumers` outside the repository, and compiles it, the
  libraries first, each packed for the apps that install it. It also
  checks that the declarations of the recipes of each chain of an app,
  `chain.ts` or a module ending in `-chain.ts`, each of which composes
  the one before, grow linearly with the level of composition. Pass
  `--typescript <version>` or `--react-native <version>` to compile with
  those.
  Run it after a change to a public type, or to the dependencies between
  the packages, and before a release; `ci.yml` runs
  it on the oldest and newest TypeScript and React Native.
- `pnpm sources --typescript <version>` builds the packages and compiles
  the sources of each, tests and benchmarks included, with that
  TypeScript. CI runs it with the oldest TypeScript in `compat/versions.json`;
  run it after a change to a type that a test exercises in a new way.
- `pnpm docs:dev` serves the docs locally, and `pnpm docs:build` builds
  them into `docs/dist`.
- `pnpm format` formats every file.
- `pnpm changeset` writes a changeset, `pnpm release:version` applies them,
  and `pnpm release:pack <tag> <folder>` writes what the release workflow
  publishes ([Releasing](#releasing)).

## Conventions

**Treat the public API as a contract.** Everything exported from each
package's `src/index.ts`, including types, follows semantic versioning,
and the packages share one version, so a breaking
change to one is a major version of all three. Do not rename, remove, or change the
behavior of an export without a major version. Keep internals out of
`src/index.ts`; export a type only when users need to name it.
`@lynstack/class-recipe` and `@lynstack/native-recipe` use only the public
API of `@lynstack/recipe`; when they need more, extend that API instead of
reaching into its internals.

**Review every change to `api`.** A change to `api` is a change to the
types that users compile with, and its diff is the review of that change.
Read it before you commit, and check that it changes only what the change
means to: a change that adds a feature adds declarations and leaves the
existing ones as they were, or it changes the types of code that does not
use the feature. Never update `api` only to make a check pass.

**Document every public export with TSDoc.** Describe what it does, its
parameters (`@param`), its type parameters (`@typeParam`), and its return
value (`@returns`), with an `@example` for each function. Keep the docs
and the TSDoc in agreement, and check that every example produces the
output it shows.

**Keep the docs, the READMEs, the TSDoc, and the skills in agreement.** The
docs of each package describe the same API as its TSDoc, the docs of
`@lynstack/class-recipe` and of `@lynstack/native-recipe` give the same
advice as their skills, and each
README agrees with the docs it links to. When a change affects what one
of them says, update the others in the same commit, and check that every
example in the docs, the READMEs, and the skills produces the output it
shows. Never write by hand in the docs what a recipe returns: show the
call with `RecipeExample`. Never write a measured number by hand: the
docs read every number from `docs/src/measurements/<package>.json`, which
only `pnpm measure` writes.

**Add no other runtime dependencies.** `@lynstack/recipe` ships with
none, and `@lynstack/class-recipe` and `@lynstack/native-recipe` depend
only on `@lynstack/recipe`, through a range, as the rule on pinning
dependencies describes. `@lynstack/native-recipe` also has React Native
as a peer dependency, for its types only. A
development dependency is added only when its value clearly outweighs its
cost.

**Ship ES modules only.** Do not add a CommonJS build. Write relative
imports with the `.js` extension, as `module: nodenext` requires.

**Pin dependencies to exact versions.** Do not use version ranges, except
between the packages of this workspace: a package that depends on another
does so through `workspace:^`, which publishing turns into a range from
the version in the workspace, such as `^1.1.2`. An app that installs
several of them then shares one copy of each, and a fix to one reaches
the users of the packages built on it without a release of theirs. Pin
GitHub Actions to a commit SHA, with the version in a comment.

**Use the latest stable release.** Add languages, runtimes, tools, and
dependencies at their latest stable version, never a pre-release (alpha,
beta, RC, or nightly). If a project publishes long-term support (LTS)
releases, use its latest LTS release. Look up the current version when you
add it; do not rely on memory.

**Use only current, recommended practices.** Do not use any feature, API,
library, option, or pattern that its maintainers have deprecated, marked as
legacy, or discouraged, even if it still works. Check the official
documentation for the currently recommended approach before relying on
something. When a dependency deprecates something the project uses,
migrate away from it; do not suppress the warning.

**Comment only when truly necessary.** Code that explains itself needs no
comment. If code needs a comment to be understood, first rewrite it to be
clearer (better names, smaller functions); a comment is never an excuse for
hard-to-read code. When a comment is needed, keep it short and describe the
code as it is now, never its history or earlier versions. TSDoc on public
exports is documentation, not a comment, and is always required.

**Language.** Write code, comments, commit messages, and documentation in
American English.

## Tests

**Test behavior and types.** Every behavior has a runtime test, and every
public type has a type test (`expectTypeOf`, or `@ts-expect-error` for
input that must be rejected). A test that only exercises the types still
asserts the runtime outcome.

**Keep each test where it belongs, and once.** Put a test in the file of
the module or concept it tests, never in a new file of its own. Assert
what a call returns or the exact message it throws, not only that it
returns or throws. Keep one readable example of each behavior, even when
a property test covers it. Remove a runtime test only when another test of
the same package already checks it, by an example or by a property test
that generates that input: the tests of `@lynstack/recipe` do not cover
the packages built on it. Never remove a type assertion.

**Test types the way users use them.** A type that works on one inline
call can still fail in a user's project. Check each public type, in a
test or in an app of `consumers`, in each way users reach it. Each way
names where `consumers/<package>` holds it, in the packages it applies
to:

- inferred from an inline argument (`app/inline.ts`), and from a value
  declared before the call (`app/types.ts`, and
  `library-isolated` for configs declared `as const`);
- passed through a function of the user's that is generic over it, and
  returned from that function (`app/generic.ts`, `library/helpers.ts`);
- exported from one module and used in another, with declarations
  emitted, as an app that installs the packed package compiles it
  (`app/exported.ts` and `app/configured-recipes.ts` of class-recipe,
  `app/themed-*.ts` of native-recipe, `app/inline.ts` with
  `app/generic.ts`);
- published by a design system, whose declarations tsc emits, and used
  and extended by an app that installs it and not the package
  (`library`, `library-app`);
- with `isolatedDeclarations` (`library-isolated`);
- nested or composed several levels deep, where its declarations must
  grow linearly (`app/chain.ts` and each `app/*-chain.ts`);
- rendered by components, in React for class-recipe and React Native for
  native-recipe (`app/components.tsx`);
- rejected when the input is wrong, with the error at the mistake
  (`app/misuse.ts`);
- with the oldest and the newest TypeScript that the packages support,
  and with the options of strict projects and of bundlers
  (`tsconfig.strictest.json`, `tsconfig.bundler.json`);
- completed by an editor in a config written inline in the call: the
  names of its variants, options, and slots, and the values of each, in
  `base`, the variants, compound variants, and defaults, which each
  package checks in `src/completions.test.ts` with the API of the
  TypeScript of the repository.

When a feature adds a way to use a type, add that way to every type it
applies to, and to this list. When a way does not apply to a type, say so
in its TSDoc and its docs, with the way that does: `RecipeOf` and the
other types of the recipe of a config, for example, do not apply in a
function generic over the whole config.

### Benchmarks

**Performance comes first.** A recipe and a slot recipe of any kind, a
class name recipe and slot recipe, and a style recipe and slot style
recipe must be faster with the cache than without it. The benchmarks
assert this; never merge a change that makes them fail. Back
every optimization with a benchmark showing that it matters, and keep the
hot paths (`cx`, and a cached call of a recipe) free of allocations. A
difference of a few percent is within the noise of one run; to compare
two versions, run the benchmarks of each several times, alternating
between them, and compare the medians.

**Keep the editor fast.** `completions.bench.ts` of `@lynstack/recipe`
and of `@lynstack/native-recipe` compare completing a value in a large
slot recipe with completing it in a plain function that takes as many, and
fail when a check on the config makes it many times as slow. A type that
every option of a config goes through never repeats a union of values, such
as React Native's styles. `sva` uses the engine's check, with strings.

**Benchmark soundly.** Check that the code returns the expected values
before timing it, rotate between several inputs in each iteration, and
measure only the library's work.

## Fixing a bug

**Fix a bug everywhere it lives.** The packages and the docs share
patterns: the same type helper, the same check, the same example. When
you fix a bug, find the pattern that caused it, then search every
package, the docs, the skills, and the READMEs for that pattern. Fix
each place in the same change, with a test for each, or say why a place
is not affected. List in the commit body where you looked. When a bug
was found outside the repository, by a user or a review, add the code
that shows it to the app of `consumers` whose users would write it,
next to the way it belongs to in the list of [Tests](#tests), or add the way it
shows if the list lacks it.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/), with one
logical change per commit: `type(scope): subject`, such as
"fix(recipe): emit valid declarations for helpers without a return type".

- The type is one of `feat`, `fix`, `refactor`, `docs`, `test`, `build`,
  `ci`, `perf`, `style` (formatting alone), and `chore`.
- The scope is the folder of the package, `recipe`, `class-recipe`, or
  `native-recipe`, or `docs`, left out when a change spans several.
- The subject is lowercase and imperative, with no trailing period.
- Mark a breaking change with `!` and a `BREAKING CHANGE:` footer that says
  what users change.
- The body says why, when it is not obvious, and how the change was
  proven.
- A change that users of a package notice carries a
  [changeset](#note-a-change) in the same commit.

## Releasing

A release is one version of the three packages, published together even
when some did not change. The owner decides when one is made.

### Note a change

A change that users of a package notice comes with a changeset, in the
same commit: a Markdown file in `.changeset`, under any name, which
`pnpm changeset` writes by asking, or you write yourself.

```md
---
"@lynstack/class-recipe": minor
---

`cva` and `sva` warn once about a default that names no declared variant.
```

- Name the packages whose users notice the change. A change to the engine
  that users of another package notice names that package too.
- Write it for the person who updates, not from the commit: what they
  notice, and for a breaking change, what they must change.
- A fix is a `patch`, a feature a `minor`, and a breaking change a
  `major`. The highest one moves the version of all three packages.
- A refactor, a test, or a change to the docs alone needs none.

### Make a release

1. On `main`, with CI green, run `pnpm release:version`.
   It deletes the changesets, moves the three packages to the next
   version, and writes each `CHANGELOG.md`.
2. Read the changelogs as a person updating would, and edit them, but keep
   their `## <version>` headings. Run `pnpm check`, and
   `pnpm consumers`, which installs the packages at their new version.
   Commit as `chore: release 1.10.0`.
3. Push the commit, then its tag:

   ```sh
   git tag v1.10.0
   git push origin main v1.10.0
   ```

4. After the version is on npm, set it in each app of `examples`, and
   update their `package-lock.json` with `npm install`. Pull `main` first:
   the workflow commits the new measurements to it.

The tag runs `release.yml`, which refuses a stable version that `main`
does not hold, and a prerelease that `next` does not hold, runs every
check of `ci.yml`, and packs the packages with
`pnpm release:pack`, which fails when a package or its changelog is
not at the version of the tag. It then publishes them to npm, the engine
first, and creates the GitHub release with the entries of the changelogs.
After a stable version, it runs `pnpm measure`, commits the results to
`main`, and deploys the docs, which show the earlier results until then.
Run a run that failed partway again from GitHub: it leaves out what is
published already. A published version never changes, and its tag never
moves: fix a broken release with the next patch.

npm trusts only `release.yml` to publish, through the trusted publisher in
the settings of each package on npmjs.com: GitHub Actions, the repository
`lynstack/recipe`, the workflow `release.yml`, and the environment `npm`.

### Prereleases of the next major version

The next major version, whatever its number, is developed on the `next`
branch, which CI checks as it checks `main`:

1. Create `next` from `main`, and run `pnpm changeset pre enter next`
   there, which makes `pnpm release:version` write versions such as
   `2.0.0-next.0`. Until `pre exit`, that command moves the changesets it
   applies to `.changeset/pre` instead of deleting them: leave them there,
   since the stable version lists them again.
2. Release a prerelease from `next` as a version is released from `main`,
   with a tag such as `v2.0.0-next.0`. It goes to the npm tag `next`, so
   that `npm install` keeps installing the latest stable version.
3. Merge `main` into `next` after each release from `main`, so that `next`
   has its fixes.
4. When the version is ready, run `pnpm changeset pre exit` on `next`,
   merge it into `main`, and release from there.

### A new package

npm sets up trusted publishing only for a package that exists, so the
first version of a new package is published by hand, from the `release`
artifact of the workflow's run. Never run `npm publish` in the package
folder: it keeps `workspace:^` and publishes a version that no package
manager can install. Add the package to `fixed` in
`.changeset/config.json`.
