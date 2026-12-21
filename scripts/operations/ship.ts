import { setTimeout as wait } from 'node:timers/promises'

import { HOSTING } from './hosting.ts'
import { isJsonRecord, readString } from './json-api.ts'
import {
  exitOnHelp,
  exitWithError,
  printStep,
  readCommand,
  runCommand
} from './shell.ts'

exitOnHelp(`pnpm ship — pushes main and watches every workflow the push starts: CI
validates it, Release opens or updates the Version PR, Deploy docs rebuilds the
site when what it shows changed. Nothing is built, deployed or published from
this machine. Run it once a change is committed on main.

Usage: pnpm ship [-h, --help]

Needs main checked out, everything committed, origin/main pulled; gh logged
in to follow the runs (without it, the push is done and the Actions page printed).
Exits 0 once every run is green (or pushed without gh), 1 when a check
refuses, the push fails or a run fails. docs/operations/publishing.md`)

const SCOPE = 'ship'
/** CI and Release run on every push to `main`; Deploy docs only on some. */
const ALWAYS_TRIGGERED = ['CI', 'Release']
const DOCS_WORKFLOW = 'Deploy docs'
const VERSION_PR_BRANCH = 'changeset-release/main'
const RUN_LOOKUP_ATTEMPTS = 15
const RUN_LOOKUP_INTERVAL_MS = 2000
const ACTIONS_URL = `https://github.com/${HOSTING.githubRepository}/actions`

const read = (command: string) => readCommand(command).stdout

if (read('git branch --show-current') !== 'main') {
  exitWithError(SCOPE, 'only main ships: switch to main first')
}
if (read('git status --porcelain')) {
  exitWithError(
    SCOPE,
    'the working tree has uncommitted changes: commit or stash them first'
  )
}
if (!runCommand('git fetch --quiet origin main')) {
  exitWithError(SCOPE, 'could not reach origin')
}
if (read('git rev-list --count HEAD..origin/main') !== '0') {
  exitWithError(
    SCOPE,
    'origin/main has commits this checkout lacks: run `git pull --rebase` first'
  )
}
if (read('git rev-list --count origin/main..HEAD') === '0') {
  exitWithError(SCOPE, 'nothing to ship: origin/main already has every commit')
}

const commit = read('git rev-parse HEAD')
if (!runCommand('git push origin main')) {
  exitWithError(SCOPE, 'git push failed, nothing shipped')
}

type WorkflowRun = {
  id: string
  workflow: string
}

const toWorkflowRun = (value: unknown): WorkflowRun[] => {
  if (!isJsonRecord(value)) return []

  const id = value.databaseId
  const workflow = readString(value, 'workflowName')

  return typeof id === 'number' && workflow
    ? [{ id: String(id), workflow }]
    : []
}

const listRuns = (): WorkflowRun[] => {
  const { ok, stdout } = readCommand(
    `gh run list -R ${HOSTING.githubRepository} --commit ${commit} --json databaseId,workflowName`
  )
  if (!ok || !stdout) return []

  try {
    const parsed: unknown = JSON.parse(stdout)

    return Array.isArray(parsed) ? parsed.flatMap(toWorkflowRun) : []
  } catch {
    return []
  }
}

const hasEveryAlwaysTriggered = (runs: WorkflowRun[]) =>
  ALWAYS_TRIGGERED.every((name) => runs.some((run) => run.workflow === name))

/** GitHub creates the runs of one push together; one more look catches a late one. */
const findRuns = async (attemptsLeft: number): Promise<WorkflowRun[]> => {
  const runs = listRuns()
  if (hasEveryAlwaysTriggered(runs)) {
    await wait(RUN_LOOKUP_INTERVAL_MS)
    return listRuns()
  }
  if (attemptsLeft <= 1) return runs
  await wait(RUN_LOOKUP_INTERVAL_MS)

  return findRuns(attemptsLeft - 1)
}

const runs = await findRuns(RUN_LOOKUP_ATTEMPTS)
if (runs.length === 0) {
  printStep(SCOPE, `pushed; follow the runs on ${ACTIONS_URL}`)
  process.exit(0)
}

const failed = runs.filter((run) => {
  printStep(SCOPE, `watching ${run.workflow} run ${run.id}`)

  return !runCommand(
    `gh run watch ${run.id} -R ${HOSTING.githubRepository} --exit-status`
  )
})

if (failed.length > 0) {
  exitWithError(
    SCOPE,
    `failed: ${failed.map((run) => `${run.workflow} ${ACTIONS_URL}/runs/${run.id}`).join(', ')} — see docs/operations/troubleshooting.md`
  )
}

if (runs.some((run) => run.workflow === DOCS_WORKFLOW)) {
  printStep(SCOPE, `docs deployed to https://${HOSTING.publicDomain}`)
}

const versionPr = read(
  `gh pr list -R ${HOSTING.githubRepository} --head ${VERSION_PR_BRANCH} --json url -q ".[0].url"`
)
printStep(
  SCOPE,
  versionPr
    ? `Version PR open: ${versionPr} — pnpm version-pr shows it, --merge publishes it to npm`
    : 'no Version PR open: nothing waits to be published'
)
