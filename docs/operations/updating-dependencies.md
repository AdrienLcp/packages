# Updating the dependencies

Brings every dependency of the workspace — the packages, the docs site and
the root — pnpm itself and Biome's configuration to their latest.

Prerequisites: on `main`, everything committed; Node 26 (`node --version`).

```powershell
pnpm deps:upgrade
```

It runs `corepack use pnpm@latest`, `pnpm -r up -L` (every dependency to its
latest, majors included) and `biome migrate --write`. Sibling packages stay on
`workspace:*`. A version published less than a day ago is not installed
(`minimumReleaseAge` in `pnpm-workspace.yaml`): the next run takes it.

Then:

1. Read `git diff -- '*package.json'`: for each version whose first number
   changed (or second, under 1.0), read the package's release notes for
   breaking changes.
2. Check everything:

   ```powershell
   pnpm validate
   ```

   Expected: build, typecheck, lint, spelling and tests all pass.
3. A change consumers receive needs a changeset (`pnpm changeset`,
   [publishing.md](publishing.md)): a bumped range under `dependencies` or
   `peerDependencies` of a published package. A `devDependencies` bump, or
   any change to the root or `apps/docs`, needs none.
4. Commit, then `pnpm ship` ([publishing.md](publishing.md)).

The CI actions (the `uses:` lines of `.github/workflows/ci.yml`,
`release.yml` and `deploy-docs.yml`, the `actionlint` image included) and
`wrangler@4` in `deploy-docs.yml` are not touched by this command: bump them
by hand when a new major ships.

## Common errors

| Symptom                                                    | Fix                                                                                                                                                                            |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ERR_PNPM_PEER_DEP_ISSUES` or peer warnings                | A package has not caught up with a new major of its peer. Hold the peer one major back in its `package.json` (`"name": "^<previous major>"`), `pnpm install`, and retry later. |
| Biome errors after the upgrade                             | Run `pnpm lint` (it fixes what it can), then read what remains: a new rule, or a renamed option `biome migrate` could not move.                                                |
| TypeScript errors in code nobody touched                   | A dependency's types changed: read its release notes; fix the call sites.                                                                                                      |
| `pnpm test:coverage` fails in CI, not `pnpm validate` here | Coverage fell under the thresholds in `vitest.config.ts`: run `pnpm test:coverage` here and cover what the upgrade changed.                                                    |
| `corepack` refuses to download pnpm                        | `corepack enable` (as administrator once), or update Node.                                                                                                                     |
| Something breaks and there is no time                      | `git checkout -- '*package.json' pnpm-lock.yaml`, then `pnpm install`: back to the previous versions.                                                                          |
