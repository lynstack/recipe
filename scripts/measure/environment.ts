import { cpus } from "node:os";

/** When and where the measurements ran. */
interface Environment {
  /** The day of the measurement, such as `2026-10-02`. */
  readonly date: string;
  readonly cpu: string;
  readonly node: string;
  /** The page of the GitHub Actions run that measured, if one did. */
  readonly run: string | undefined;
}

const isoDate = new Intl.DateTimeFormat("en-CA", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function readRun(): string | undefined {
  const {
    GITHUB_REPOSITORY: repository,
    GITHUB_RUN_ID: id,
    GITHUB_SERVER_URL: server,
  } = process.env;
  return server === undefined || repository === undefined || id === undefined
    ? undefined
    : `${server}/${repository}/actions/runs/${id}`;
}

/** Describes the machine and the day, in the local time zone. */
function readEnvironment(): Environment {
  return {
    cpu: cpus()[0]?.model ?? "an unknown CPU",
    date: isoDate.format(new Date()),
    node: process.versions.node,
    run: readRun(),
  };
}

export { readEnvironment };
export type { Environment };
