# Operations

Everything needed to run this repository without help: one page per action,
each with its prerequisites, the exact command, what a good run prints, and
the errors met most often.

| Action                                      | Command                                 | Page                                                          |
| ------------------------------------------- | --------------------------------------- | ------------------------------------------------------------- |
| Ship a change, publish a new version to npm | `pnpm ship`, then `pnpm version-pr`     | [publishing.md](publishing.md)                                |
| Publish the first version of a new package  | `pnpm publish --access public`, by hand | [publishing.md](publishing.md#first-version-of-a-new-package) |
| Update the dependencies                     | `pnpm deps:upgrade`                     | [updating-dependencies.md](updating-dependencies.md)          |
| Create or recreate the docs site's hosting  | `pnpm hosting:create`                   | [hosting.md](hosting.md)                                      |
| Set or renew the secrets                    | `pnpm secrets:sync`                     | [secrets.md](secrets.md)                                      |
| A step broke                                | —                                       | [troubleshooting.md](troubleshooting.md)                      |

## Scripts

Every operation is one command; `--help` on any of them says what it does,
what it needs and how it exits. Exit codes: `0` done, `1` a step failed or
the state was refused (the message says which), `2` a bad option;
`ci:watch --no-wait` exits `3` on a run still going.

| Command                                     | What it is for, and when                                                                                          | Writes                                      |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `pnpm ship`                                 | Push `main` and follow every workflow it starts; once a change is committed                                       | pushes `main`                               |
| `pnpm version-pr`                           | What the open Version PR releases; `--merge` publishes it to npm and follows the release                          | with `--merge`: merges the PR, pulls `main` |
| `pnpm ci:watch [<sha>] [--workflow <file>]` | A workflow's run for a commit, job by job, and the failing log when it is red; after a push, or to read a failure | nothing                                     |
| `pnpm changeset`                            | Describe a change consumers will see; before committing it                                                        | `.changeset/*.md`                           |
| `pnpm secrets:sync`                         | The docs deploy's Cloudflare secrets, from Bitwarden; after renewing the token                                    | GitHub repository secrets                   |
| `pnpm hosting:create`                       | The docs site's Pages project, domain and DNS record, whichever is missing; after losing one, or to check         | on Cloudflare, only what is missing         |
| `pnpm deps:upgrade`                         | Every dependency, pnpm and Biome's config to their latest; when updating them                                     | `package.json` files, the lockfile          |
| `pnpm exports`                              | Rewrite `EXPORTS.md` from the packages' sources; after an export changes                                          | `EXPORTS.md`                                |
| `pnpm --filter @adrienlcp/docs prerender`   | The docs site's prerendered pages; run by `pnpm build`, never alone                                               | `apps/docs/dist`                            |

## Where things live

| What                  | Where                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| The packages          | npm, scope `@adrienlcp`, published by `.github/workflows/release.yml` through npm trusted publishing                                 |
| The docs site         | https://packages.adrienlcp.com — Cloudflare Pages project `adrienlcp-packages`, deployed by `.github/workflows/deploy-docs.yml`      |
| Repository            | `AdrienLcp/packages` on GitHub; a push to `main` runs `ci.yml`, `release.yml`, and `deploy-docs.yml` when the site's sources changed |
| Pending releases      | `.changeset/*.md`, one file per change, until the Version PR turns them into versions and changelogs                                 |
| Secrets               | The personal Bitwarden account, read at run time; never a file in this repository, never a `.env`. There is no npm token             |
| Hosting identifiers   | `scripts/operations/hosting.ts`                                                                                                      |
| Bitwarden entry names | `scripts/operations/secret-entries.ts`                                                                                               |

## Tools on the machine

- Node 26 and pnpm through corepack (`corepack enable`), as `package.json` pins them.
- The GitHub CLI, `gh`, logged in (`gh auth status`) — `pnpm ship` uses it to
  follow the workflow runs, and the Version PR is merged with it. Without it,
  `pnpm ship` still pushes and prints the Actions page to watch.
- The Bitwarden CLI, `bw` — set up once, see [secrets.md](secrets.md). Only
  `secrets:sync` and `hosting:create` need it.
- npm logged in to the `adrienlcp` account (`npm whoami`), only for the first
  version of a new package.
