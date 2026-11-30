# Publishing

Nothing is published from this machine after a package's first version. A
change ships in three steps:

1. The change is committed with a changeset that says which packages it
   bumps and how.
2. `pnpm ship` pushes it to `main`. The Release workflow opens a pull request
   named _Version packages_ (branch `changeset-release/main`), or updates the
   one already open: it bumps the versions and writes the changelogs.
3. Merging that pull request publishes every bumped package to npm, from
   GitHub Actions, with provenance. No npm token is involved: npm trusts
   `release.yml` of this repository, package by package.

Pending changesets pile up in the same Version PR: merge it when the release
is ready, not after each change.

## Describe a change — `pnpm changeset`

A change a consumer can see — source, types, exported Sass, a dependency or
peer range in a package's `package.json`, a README shown on npm — needs a
changeset. A change to tests, CI, the docs site or these pages does not.

Prerequisite: the change is made and `pnpm validate` passes.

```powershell
pnpm changeset
```

It asks which packages changed, the bump of each (`patch` for a fix, `minor`
for an addition or, under 1.0, a breaking change, `major` from 1.0 on for a
breaking change), and a summary: the line the changelog will show.

Expected: `Changeset added!` and a new `.changeset/<random-name>.md`. Commit
it with the change.

## Ship — `pnpm ship`

Prerequisites: on `main`, everything committed, `origin/main` pulled.

```powershell
pnpm ship
```

Expected: `git push` output, then one `ship: watching <workflow> run <id>`
per run the push started (CI and Release always, Deploy docs when the site's
sources changed), each ticking green, then:

```text
ship: docs deployed to https://packages.adrienlcp.com
ship: Version PR open: https://github.com/AdrienLcp/packages/pull/<n> — pnpm version-pr shows it, --merge publishes it to npm
```

The first line only when Deploy docs ran; `no Version PR open` instead of the
second when no changeset is pending.

| Error                                         | Fix                                                                                                      |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `only main ships`                             | `git switch main`, merge or cherry-pick the work there.                                                  |
| `the working tree has uncommitted changes`    | Commit (or `git stash`) first.                                                                           |
| `origin/main has commits this checkout lacks` | `git pull --rebase` (a merged Version PR is such a commit), then `pnpm validate`, then `pnpm ship`.      |
| `nothing to ship`                             | Every commit is already pushed. To redeploy the docs site, see [hosting.md](hosting.md).                 |
| `failed: <workflow> …`                        | Open the run link it prints; see [troubleshooting.md](troubleshooting.md).                               |
| `pushed; follow the runs on …/actions`        | `gh` is missing or logged out; the push is done, watch the page. `gh auth login` fixes it for next time. |

## Publish — merge the Version PR

Prerequisite: `gh` logged in.

See what is pending — the bumped versions, nothing changed:

```powershell
pnpm version-pr
```

Read the changelog entries it points to (`gh pr diff changeset-release/main`),
then publish:

```powershell
pnpm version-pr --merge
```

(`--dry-run` beside `--merge` prints the commands and runs none.) It squashes
the Version PR into `main`. The merge is a push to `main`: Release runs again,
finds no pending changeset, and publishes every package whose version is not on
npm yet, then tags each one `@adrienlcp/<name>@<version>` and opens a GitHub
release for it. Deploy docs rebuilds the site with the new changelogs. The
script watches the Release run, checks `npm view <name> version` for each bump,
and pulls the merge into the checkout when it is on a clean `main`.

Expected: one `version-pr: @adrienlcp/<name>@<version> on npm` per bump. A
`NOT on npm` line, or `the Release run failed`, leads to _Common errors_ below.
`bring the merge home yourself` means the checkout was not a clean `main`:
`git pull --rebase` there once it is.

The Version PR runs no CI: its content is checked by the CI run of the merge
on `main`.

## First version of a new package

npm only lets a package that already exists trust a workflow, so a package's
first version is published by hand, once. Until then the Release workflow
skips it with the warning `@adrienlcp/<name> needs its first publish by hand`
and publishes the others.

Prerequisites: npm logged in to the `adrienlcp` account (`npm whoami` prints
`adrienlcp`; otherwise `npm login`); everything committed on `main`; the
package's `package.json` at the version to publish.

In Adrien's own PowerShell terminal — npm asks for the second factor in the
browser:

```powershell
pnpm build
```

```powershell
cd packages/<directory>; pnpm publish --access public
```

`pnpm publish`, not `npm publish`: it replaces the `workspace:*` ranges of
sibling packages with their real versions.

Expected: `+ @adrienlcp/<name>@<version>`, and the package on
`https://www.npmjs.com/package/@adrienlcp/<name>`.

Then, before the next push to `main`, make npm trust the workflow: on
npmjs.com, the package → _Settings → Trusted publishing_ → _GitHub Actions_,
with organization or user `AdrienLcp`, repository `packages`, workflow
filename `release.yml`, no environment. Every later version goes through the
Version PR.

## Common errors

| Message                                                                      | Meaning and fix                                                                                                                                                                                                                                 |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No Version PR after shipping a changeset                                     | Read the Release run: its last steps are skipped when a newer push started while it ran — that newer run opens it. Otherwise _Settings → Actions → General_ must allow GitHub Actions to create pull requests, with read and write permissions. |
| Release run: `404 Not Found - PUT https://registry.npmjs.org/@adrienlcp%2f…` | npm does not trust this workflow for that package: set the trusted publisher as in _First version of a new package_; the workflow filename must be `release.yml`. Then re-run the failed run: `gh run rerun <id> --failed`.                     |
| Release run: `You cannot publish over the previously published versions`     | That version is on npm already (published by hand?). Add a changeset that bumps it again, ship, merge the new Version PR.                                                                                                                       |
| Warning `… needs its first publish by hand`                                  | See _First version of a new package_.                                                                                                                                                                                                           |
| `pnpm publish`: `ENEEDAUTH` or `401`                                         | `npm login`, then publish again.                                                                                                                                                                                                                |
| `pnpm publish`: `ERR_PNPM_GIT_UNCLEAN` or `ERR_PNPM_GIT_NOT_CORRECT_BRANCH`  | Commit everything and publish from `main`.                                                                                                                                                                                                      |
| `no Version PR open: nothing waits to be published`                          | No changeset is pending: there is nothing to release.                                                                                                                                                                                           |
