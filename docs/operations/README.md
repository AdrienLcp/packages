# Operations

Everything needed to run this repository without help: one page per action,
each with its prerequisites, the exact command, what a good run prints, and
the errors met most often.

| Action                                      | Command                                 | Page                                                          |
| ------------------------------------------- | --------------------------------------- | ------------------------------------------------------------- |
| Ship a change, publish a new version to npm | `pnpm ship`, then merge the Version PR  | [publishing.md](publishing.md)                                |
| Publish the first version of a new package  | `pnpm publish --access public`, by hand | [publishing.md](publishing.md#first-version-of-a-new-package) |
| Update the dependencies                     | `pnpm deps:upgrade`                     | [updating-dependencies.md](updating-dependencies.md)          |
| Create or recreate the docs site's hosting  | `pnpm hosting:create`                   | [hosting.md](hosting.md)                                      |
| Set or renew the secrets                    | `pnpm secrets:sync`                     | [secrets.md](secrets.md)                                      |
| A step broke                                | —                                       | [troubleshooting.md](troubleshooting.md)                      |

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
