# recipe — agent instructions

Three small TypeScript libraries, each a public npm package, ES modules
only, and their documentation site:

- `@lynstack/recipe`, in `packages/recipe`, the engine: it creates recipes
  for values of any type, from a kind that says how to reduce them. It has
  no dependencies.
- `@lynstack/class-recipe`, in `packages/class-recipe`, builds class names
  on that engine (`cx`, `cva`, `sva`).
- `@lynstack/native-recipe`, in `packages/native-recipe`, builds React
  Native style objects on that engine.
- `docs`, the documentation site of the three.

This file says how an agent works here. What people need too (the layout,
commands, conventions, tests, commits, releases) is in
[CONTRIBUTING.md](CONTRIBUTING.md), stated once there and linked from here.

## Before you start

1. Read [Conventions](CONTRIBUTING.md#conventions), which every change
   follows, and the `AGENTS.md` of the folder you change: each package and
   `docs` has one, with its API, its modules, and what applies only there.
2. Read what your change needs:

   | What you change or need                 | Read                                                                 |
   | --------------------------------------- | -------------------------------------------------------------------- |
   | Where code goes, what each folder holds | [Layout](CONTRIBUTING.md#layout)                                     |
   | Which command to run                    | [What to run for a change](CONTRIBUTING.md#what-to-run-for-a-change) |
   | A public type, or any test              | [Tests](CONTRIBUTING.md#tests), with the ways users reach a type     |
   | The `src` of a package, for speed       | [Benchmarks](CONTRIBUTING.md#benchmarks)                             |
   | A bug                                   | [Fixing a bug](CONTRIBUTING.md#fixing-a-bug)                         |
   | A change that users notice, a release   | [Releasing](CONTRIBUTING.md#releasing)                               |

3. Follow the workflow skill of the step you are at, with this project's
   facts in the [Workflow profile](#workflow-profile).

## Boundaries

- **Ask the owner first**, proposing one option with the reason, and wait
  for approval: anything costly to change later, such as a new, renamed,
  or removed export, or a change to what one does; any breaking change; a
  dependency; the build or release process; the oldest versions in
  `compat/versions.json`; a release, a tag, or anything published to npm.
- **Never**:
  - Disable a check, weaken a test, or add an exception to get past an
    obstacle: stop and report instead.
  - Merge a change that makes a benchmark's assertion fail.
  - Update `api` only to make a check pass: read its diff first.
  - Write by hand what a command writes: `api`, `docs/src/measurements`,
    and in the docs, a measured number or what a recipe returns.
  - Change a docs page's slug: the TSDoc, READMEs, and skills link to it.
  - Reach into the internals of `@lynstack/recipe` from the packages built
    on it: extend its public API instead.

## Workflow profile

Facts about this project for the workflow skills (`plan-change`,
`prove-tests`, `find-cause`, `finish-change`), which hold the method. They
are installed on the machine with
`npx skills add lynstack/agent-skills --global`, not in this repository,
whose own skills (`packages/*/skills`) are for the users of the packages.
Without them, this section still applies. A change that makes a line here
untrue updates it.

- **Checks**: `pnpm check` before every commit. Also, by what changed:
  [What to run for a change](CONTRIBUTING.md#what-to-run-for-a-change).
- **Ask first**: [Boundaries](#boundaries), which also says what is never
  done.
- **Risky changes**: the exported types and the declarations they emit,
  where most past bugs were; the engine's public API, which both other
  packages build on; the cache and its keys (`variants.ts`, `selector.ts`);
  composing recipes; the release workflow.
- **Cases**: a recipe, a slot recipe, and in native-recipe the themed form
  of each; `base`, options, compound variants, and defaults, each on its
  own; composing nothing, one recipe, and a long chain; a boolean variant;
  variants or slots whose names are not known to the types; a slot named
  as a property of every object, such as `toString`; the cache on and off;
  a config from untyped code. For a type, also each way of
  [Tests](CONTRIBUTING.md#tests), where inline, declared, and generic
  configs have each broken alone.
- **Shared mechanisms**: variants, the cache, composition, and the slot
  types (`InheritedSlot`, `UnknownSlot`) → `@lynstack/recipe`; what the
  scripts share → `scripts/shared`; what a recipe returns, in the docs →
  `RecipeExample`, and any other value → `EvaluatedCode`; supported
  versions → `compat/versions.json`.
- **Tests**: [Tests](CONTRIBUTING.md#tests). There is no mutation tool:
  break the line or the type the test guards, see it fail, and restore it.
- **Reproducing**: the package's tests first
  (`pnpm --filter @lynstack/recipe test`); then, for a type, the app of
  `consumers/<package>` whose users would write the code; then
  `pnpm consumers`, since a type that compiles in the workspace can fail
  once packed; then the oldest TypeScript, with `--typescript`.
- **Seeing it**: for a type, the diff of `api`, which shows how it prints;
  for the docs, `pnpm docs:dev`, in light and dark, at phone and desktop
  width.
- **Commits**: [Commit messages](CONTRIBUTING.md#commit-messages). A fix
  names its cause and where else you looked. The owner's work is committed
  to `main`, or to `next` for the next major version, with no pull
  request; CI must pass. A change that users of a package notice carries a
  [changeset](CONTRIBUTING.md#note-a-change).

## Working method

What this project asks beyond the skills.

- **Read before you rely.** Before you build on a function or a type, or
  describe it in docs, a comment, or an answer to the owner, read all of
  it and every caller.
- **Look it up.** Never recall a version, and check the official
  documentation before using an API.
- **Fix the cause where it sits.** When the cause is in the engine, propose
  changing the engine, rather than a workaround in each package. A change's
  size is never a reason to recommend a narrower one.
- **Rate each finding you report by its evidence**: read in full, run,
  measured (with the numbers), or not checked. An agent's finding is a
  claim until you check it the same way.
- **Worktrees**: branch from the local branch the work belongs on, never
  its `origin/` copy, which can be behind. Merge each back before starting
  the next that touches the same files, then remove it.
