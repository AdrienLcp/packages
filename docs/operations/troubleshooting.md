# When a step breaks

Find the step, read its log, apply the fix. The pages of each action carry
their own table of errors; this one covers what lies between them.

## Read the failure

The run of a workflow for the last commit, or for `<sha>`:

```powershell
pnpm ci:watch --workflow release.yml
```

(`ci.yml` when `--workflow` is left out; `deploy-docs.yml` for the site.)
Expected: one `ok` or `FAIL` line per job, then, on a red run, the end of
each failing job's log up to its first error, and the command that re-runs the
failed jobs once the cause is fixed — or straight away for a network hiccup.
`pnpm ci:watch --help` gives its options.

## By step

| Step                         | Symptom                                                                   | Fix                                                                                                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Any workflow, `pnpm install` | `ERR_PNPM_OUTDATED_LOCKFILE`                                              | `pnpm install` here, commit `pnpm-lock.yaml`, ship.                                                                                                                            |
| CI lint                      | `biome ci` errors                                                         | `pnpm lint` here, commit, ship.                                                                                                                                                |
| CI spell                     | `Unknown word`                                                            | Fix the typo, or add a real word to `cspell.json` → `words`.                                                                                                                   |
| CI build, typecheck or tests | A failing test or type error                                              | Reproduce with `pnpm validate` here; fix; ship.                                                                                                                                |
| CI test with coverage        | `ERROR: Coverage for … does not meet global threshold`                    | `pnpm test:coverage` here; add the missing tests; ship.                                                                                                                        |
| CI actionlint                | An error on a workflow line                                               | Fix the expression or context it names in `.github/workflows/`; ship.                                                                                                          |
| Release                      | Its steps after _Check this commit is still the head of main_ are skipped | A newer push started meanwhile; its run does the work.                                                                                                                         |
| Release                      | A publish error                                                           | See [publishing.md](publishing.md), _Common errors_.                                                                                                                           |
| Deploy docs                  | Did not run                                                               | The push changed nothing the site shows (see the `paths` in `deploy-docs.yml`): `gh workflow run deploy-docs.yml` to deploy anyway.                                            |
| Deploy docs                  | _Deploy_ step skipped                                                     | Either a newer push started meanwhile, or the repository lacks `CLOUDFLARE_API_TOKEN`: `pnpm secrets:sync` ([secrets.md](secrets.md)), then `gh workflow run deploy-docs.yml`. |
| Deploy docs                  | `Authentication error [code: 10000]`                                      | The Cloudflare token expired or lost a permission: renew it ([secrets.md](secrets.md)).                                                                                        |
| Deploy docs                  | The project is not found                                                  | The hosting is gone: recreate it ([hosting.md](hosting.md)).                                                                                                                   |
| Docs site                    | Old version still showing                                                 | Hard-reload. Check the Deploy docs run deployed the commit you expect.                                                                                                         |
| Docs site                    | Blank page, console errors                                                | Undo the deploy ([hosting.md](hosting.md)), then reproduce with `pnpm build` and `pnpm --filter @adrienlcp/docs preview`.                                                      |
| npm                          | A merged release is not on npm                                            | Read the Release run of the merge commit; see [publishing.md](publishing.md).                                                                                                  |
| Any script                   | A `Bitwarden …` message                                                   | [secrets.md](secrets.md), _Common errors_.                                                                                                                                     |
| Any script                   | `pnpm: command not found` or a wrong pnpm version                         | `corepack enable`, open a new terminal.                                                                                                                                        |

## Still stuck

- Cloudflare status: https://www.cloudflarestatus.com — GitHub:
  https://www.githubstatus.com — npm: https://status.npmjs.org
- Deploy the docs site by hand, from a clean clone of `main`, with the token
  read from Bitwarden: [hosting.md](hosting.md), _Deploy by hand_.
