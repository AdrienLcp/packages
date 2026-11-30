import { readFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { parseArgs } from 'node:util'

import { HOSTING } from './hosting.ts'
import { isJsonRecord, readString } from './json-api.ts'
import {
  exitWithError,
  printStep,
  REPOSITORY_ROOT,
  readCommand,
  runCommand
} from './shell.ts'

/**
 * `pnpm version-pr` — what the open Version PR releases, and with `--merge`
 * the release itself: merges it, watches the Release run that publishes to
 * npm, checks npm serves each new version, then pulls the merge home.
 *
 *   pnpm version-pr                    lists the bumps, changes nothing
 *   pnpm version-pr --merge            merges, watches Release, checks npm
 *   pnpm version-pr --merge --dry-run  prints what --merge would run
 *
 * Read the changelog entries (`gh pr diff changeset-release/main`) before
 * merging: the merge publishes to npm and a version cannot be taken back.
 * Needs `gh` logged in. Exits 0 when nothing is pending or every version is
 * on npm, 1 when a step fails, 2 on a bad option.
 */

const SCOPE = 'version-pr'
const VERSION_PR_BRANCH = 'changeset-release/main'
const RELEASE_WORKFLOW = 'release.yml'
const RUN_LOOKUP_ATTEMPTS = 15
const RUN_LOOKUP_INTERVAL_MS = 2000
const ACTIONS_URL = `https://github.com/${HOSTING.githubRepository}/actions`
const REPOSITORY = `-R ${HOSTING.githubRepository}`

const USAGE = `Usage: pnpm version-pr [--merge] [--dry-run]

  --merge     merge the Version PR (publishes to npm), watch Release, check npm
  --dry-run   with --merge: print the commands, run nothing
  -h, --help  this help`

type Bump = { from: string; name: string; to: string }

const read = (command: string) => readCommand(command).stdout

const readOptions = () => {
  try {
    return parseArgs({
      options: {
        'dry-run': { type: 'boolean' },
        help: { short: 'h', type: 'boolean' },
        merge: { type: 'boolean' }
      }
    }).values
  } catch (error) {
    process.stderr.write(
      `${SCOPE}: ${error instanceof Error ? error.message : String(error)}\n${USAGE}\n`
    )
    process.exit(2)
  }
}

const readPackageName = (directory: string) => {
  try {
    const manifest: unknown = JSON.parse(
      readFileSync(`${REPOSITORY_ROOT}${directory}/package.json`, 'utf8')
    )

    return isJsonRecord(manifest) ? readString(manifest, 'name') : undefined
  } catch {
    return undefined
  }
}

const VERSION_LINE = /^([+-])\s*"version":\s*"([^"]+)"/
const MANIFEST_HEADER = /^diff --git a\/(\S+)\/package\.json /

type ManifestChange = { directory: string; lines: string[] }

/** Splits the PR's diff into the hunks of each package manifest. */
const readManifestChanges = (diff: string): ManifestChange[] =>
  diff.split(/^(?=diff --git )/m).flatMap((section) => {
    const header = MANIFEST_HEADER.exec(section)

    return header?.[1]
      ? [{ directory: header[1], lines: section.split('\n') }]
      : []
  })

const readVersion = (lines: string[], sign: '+' | '-') =>
  lines
    .map((line) => VERSION_LINE.exec(line))
    .find((match) => match?.[1] === sign)?.[2]

/** Reads each `"version"` change of a package manifest out of the PR's diff. */
const readBumps = (diff: string): Bump[] =>
  readManifestChanges(diff).flatMap(({ directory, lines }) => {
    const to = readVersion(lines, '+')

    return to
      ? [
          {
            from: readVersion(lines, '-') ?? 'new',
            name: readPackageName(directory) ?? directory,
            to
          }
        ]
      : []
  })

const readLatestReleaseRunId = () =>
  read(
    `gh run list ${REPOSITORY} --workflow ${RELEASE_WORKFLOW} --branch main --limit 1 --json databaseId -q ".[0].databaseId"`
  )

/** Run ids only grow: the merge's run is the first one newer than `previousRunId`. */
const findRunAfter = async (
  previousRunId: string,
  attemptsLeft: number
): Promise<string> => {
  const latest = readLatestReleaseRunId()
  if (latest && latest !== previousRunId) return latest
  if (attemptsLeft <= 1) return ''
  await wait(RUN_LOOKUP_INTERVAL_MS)

  return findRunAfter(previousRunId, attemptsLeft - 1)
}

const options = readOptions()

if (options.help) {
  process.stdout.write(`${USAGE}\n`)
  process.exit(0)
}
if (options['dry-run'] && !options.merge) {
  process.stderr.write(
    `${SCOPE}: --dry-run goes with --merge; without it nothing changes anyway\n`
  )
  process.exit(2)
}

const versionPr = read(
  `gh pr list ${REPOSITORY} --head ${VERSION_PR_BRANCH} --json url -q ".[0].url"`
)
if (!versionPr) {
  printStep(SCOPE, 'no Version PR open: nothing waits to be published')
  process.exit(0)
}

const diff = readCommand(`gh pr diff ${VERSION_PR_BRANCH} ${REPOSITORY}`)
if (!diff.ok) exitWithError(SCOPE, `could not read the diff of ${versionPr}`)
const bumps = readBumps(diff.stdout)

printStep(SCOPE, `Version PR: ${versionPr}`)
for (const bump of bumps) {
  printStep(SCOPE, `  ${bump.name} ${bump.from} → ${bump.to}`)
}

const merge = `gh pr merge ${VERSION_PR_BRANCH} ${REPOSITORY} --squash`

if (!options.merge) {
  printStep(
    SCOPE,
    `changelogs: gh pr diff ${VERSION_PR_BRANCH} ${REPOSITORY} — then publish with pnpm version-pr --merge`
  )
  process.exit(0)
}
if (options['dry-run']) {
  printStep(SCOPE, `would run: ${merge}`)
  printStep(
    SCOPE,
    `then: watch the Release run, npm view <name> version for ${bumps.length} package(s), git pull --rebase`
  )
  printStep(SCOPE, 'dry run: nothing merged')
  process.exit(0)
}

const previousRunId = readLatestReleaseRunId()
if (!runCommand(merge)) exitWithError(SCOPE, `could not merge ${versionPr}`)

const runId = await findRunAfter(previousRunId, RUN_LOOKUP_ATTEMPTS)
if (!runId) {
  printStep(SCOPE, `merged; follow the Release run on ${ACTIONS_URL}`)
  process.exit(0)
}

printStep(SCOPE, `merged; watching Release run ${runId}`)
if (!runCommand(`gh run watch ${runId} ${REPOSITORY} --exit-status`)) {
  exitWithError(
    SCOPE,
    `the Release run failed: ${ACTIONS_URL}/runs/${runId} — see docs/operations/publishing.md, Common errors`
  )
}

const missing = bumps.filter(
  (bump) => read(`npm view ${bump.name} version`) !== bump.to
)
for (const bump of bumps) {
  printStep(
    SCOPE,
    `${bump.name}@${bump.to} ${missing.includes(bump) ? 'NOT on npm' : 'on npm'}`
  )
}

const onCleanMain =
  read('git branch --show-current') === 'main' &&
  !read('git status --porcelain')
if (onCleanMain && runCommand('git pull --rebase --quiet origin main')) {
  printStep(SCOPE, 'pulled the merge into this checkout')
} else {
  printStep(SCOPE, 'bring the merge home yourself: git pull --rebase on main')
}

if (missing.length > 0) {
  exitWithError(
    SCOPE,
    `${missing.length} version(s) missing on npm: a first publish by hand? see docs/operations/publishing.md`
  )
}
