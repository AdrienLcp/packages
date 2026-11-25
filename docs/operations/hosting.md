# Hosting

The packages are hosted by npm ([publishing.md](publishing.md)). This page is
about the docs site.

| Piece         | Provider                              | Identifier (`scripts/operations/hosting.ts`)                          |
| ------------- | ------------------------------------- | --------------------------------------------------------------------- |
| The docs site | Cloudflare Pages, account `431a5290…` | project `adrienlcp-packages`, a direct-upload project                 |
| Its address   | Cloudflare DNS, zone `adrienlcp.com`  | proxied `CNAME packages.adrienlcp.com → adrienlcp-packages.pages.dev` |

The CI secrets that let GitHub deploy to Cloudflare are covered in
[secrets.md](secrets.md).

## How it deploys

`.github/workflows/deploy-docs.yml` builds the site and runs
`wrangler pages deploy apps/docs/dist` on a push to `main` that changes what
the site shows: `apps/docs/`, a package's Markdown, `package.json` or
sources, a changeset, or the workflow itself. A merged Version PR changes
changelogs and versions, so a release redeploys the site.

To redeploy without a commit — after renewing the token, or to bring back a
site deleted by mistake once `hosting:create` recreated its project:

```powershell
gh workflow run deploy-docs.yml
```

Expected: `Created workflow_dispatch event for deploy-docs.yml at main`. Follow
it with `gh run list --workflow deploy-docs.yml --limit 1`, then
`gh run watch <id> --exit-status`.

## Create or recreate it — `pnpm hosting:create`

Creates whichever piece is missing and leaves the others alone: run it after
deleting the project by mistake, or just to check. It never deletes or
changes an existing piece. The project it creates is a direct-upload one,
which the deploy workflow fills.

Prerequisite: the Bitwarden entry `Cloudflare Pages token`
([secrets.md](secrets.md)).

```powershell
pnpm hosting:create
```

Expected, when everything exists:

```text
hosting:create: Pages project adrienlcp-packages exists
hosting:create: packages.adrienlcp.com is attached to the Pages project
hosting:create: DNS packages.adrienlcp.com → adrienlcp-packages.pages.dev exists
hosting:create: done: …
```

Each missing piece prints `created` or `attached` instead.

After recreating the Pages project:

1. Cloudflare may give it a `pages.dev` host with a suffix
   (`adrienlcp-packages-<suffix>.pages.dev`); the script points the DNS at
   it. Put that host in `apps/docs/public/_headers`, so the `pages.dev` copy
   stays out of search engines:

   ```text
   https://<host>.pages.dev/*
     X-Robots-Tag: noindex

   https://:deployment.<host>.pages.dev/*
     X-Robots-Tag: noindex
   ```

2. `pnpm secrets:sync` if the GitHub secrets are new or were lost too.
3. Deploy: `gh workflow run deploy-docs.yml` (or commit the `_headers` change
   and `pnpm ship`). The custom domain answers once its certificate is
   issued, a few minutes after attaching.

## Undo a deploy

The way that leaves the history right: revert the commit, then ship.

```powershell
git revert <commit>
```

```powershell
pnpm ship
```

Faster, while the fix is prepared: Cloudflare dashboard → _Workers & Pages →
adrienlcp-packages → Deployments_, a previous deployment → _Rollback_. The
next deploy replaces the rollback.

## Deploy by hand

The last resort, when CI cannot deploy: from a clean clone of `main` only (it
ships whatever the folder holds). Unlock first ([secrets.md](secrets.md),
_Unlocking_), then in that terminal:

```powershell
pnpm install --frozen-lockfile; pnpm build
```

```powershell
$env:CLOUDFLARE_ACCOUNT_ID = "431a529079f2d76802b95056e39950f0"; $env:CLOUDFLARE_API_TOKEN = bw get password "Cloudflare Pages token"; pnpm dlx wrangler@4 pages deploy apps/docs/dist --project-name adrienlcp-packages --branch main
```

Close the terminal afterwards: it holds the token.

## Common errors

| Message                                                     | Fix                                                                                                                                                                  |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A `Bitwarden …` message                                     | See [secrets.md](secrets.md).                                                                                                                                        |
| `… answered 403` with `Authentication error` (code `10000`) | The Cloudflare token lacks a permission listed in [secrets.md](secrets.md), or expired: renew it.                                                                    |
| `… answered 409` on the Pages project                       | The name `adrienlcp-packages` is taken by a project of another kind (a Worker): rename it in `hosting.ts` and in `.github/workflows/deploy-docs.yml`.                |
| `DNS packages.adrienlcp.com points to …, not …`             | A record exists with another target: in the dashboard, _adrienlcp.com → DNS → Records_, edit it to the `pages.dev` host printed.                                     |
| The site answers `522` or a certificate error               | The certificate is not issued yet: wait ten minutes. Still failing: dashboard → _Workers & Pages → adrienlcp-packages → Custom domains_, and follow what it reports. |
