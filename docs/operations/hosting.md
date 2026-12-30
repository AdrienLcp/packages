# Hosting

The packages are hosted by npm ([publishing.md](publishing.md)). This page is
about the docs site.

| Piece         | Provider                                | Identifier                                                              |
| ------------- | --------------------------------------- | ----------------------------------------------------------------------- |
| The docs site | Cloudflare Workers, account `431a5290…` | `adrienlcp-packages`, the `name` in `apps/docs/cloudflare.config.ts`    |
| Its address   | Custom domain, zone `adrienlcp.com`     | `packages.adrienlcp.com` (`domains`), its DNS record kept by Cloudflare |

It is a Worker with no code, which serves the built `apps/docs/dist/` as static
assets; an unknown address answers `404.html`. The response headers are in
`apps/docs/public/_headers`.

The CI secrets that let GitHub deploy to Cloudflare are covered in
[secrets.md](secrets.md).

## How it deploys

`.github/workflows/deploy-docs.yml` builds the site and runs
`cf deploy ./dist` from `apps/docs` on a push to `main` that changes what
the site shows: `apps/docs/`, a package's Markdown, `package.json` or
sources, a changeset, or the workflow itself. A merged Version PR changes
changelogs and versions, so a release redeploys the site.

To redeploy without a commit — after renewing the token, or to bring back a
site deleted by mistake: the deploy creates the Worker if it is missing, its
custom domain and the DNS record:

```powershell
gh workflow run deploy-docs.yml
```

Expected: `Created workflow_dispatch event for deploy-docs.yml at main`. Follow
it with `gh run list --workflow deploy-docs.yml --limit 1`, then
`gh run watch <id> --exit-status`.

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
$env:CLOUDFLARE_ACCOUNT_ID = "431a529079f2d76802b95056e39950f0"; $env:CLOUDFLARE_API_TOKEN = bw get password "Cloudflare Pages token"; pnpm --filter @adrienlcp/docs exec cf deploy ./dist
```

Close the terminal afterwards: it holds the token.

## Common errors

| Message                                              | Fix                                                                                                                                                   |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| A `Bitwarden …` message                              | See [secrets.md](secrets.md).                                                                                                                         |
| `Authentication error [code: 10000]`                 | The Cloudflare token lacks a permission listed in [secrets.md](secrets.md), or expired: renew it.                                                     |
| A record for `packages.adrienlcp.com` already exists | Another record holds the name: dashboard → _adrienlcp.com → DNS → Records_, delete it, deploy again.                                                  |
| The site answers `522` or a certificate error        | The certificate is not issued yet: wait ten minutes. Still failing: dashboard → _Workers & Pages → adrienlcp-packages → Settings → Domains & Routes_. |
