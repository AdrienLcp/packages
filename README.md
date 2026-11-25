# packages

Small TypeScript packages with no runtime dependencies outside this repository
but [culori](https://culorijs.org), which the WCAG contrast check of
`@adrienlcp/styles` reads colours with, each one typed as far as the compiler
lets it go. A package built for a
third-party library is named after it and takes that library as a peer
dependency.

| Package                                                    | What it is                                                                                                                                                                                       |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`@adrienlcp/biome-config`](packages/biome-config)         | Biome lint and format settings: single quotes, no semicolons, sorted keys and imports, no floating promises                                                                                      |
| [`@adrienlcp/browser`](packages/browser)                   | Browser calls that hide a trap: a clipboard copy that works over plain HTTP, a wake lock that survives the tab going away, the reduced-motion preference                                         |
| [`@adrienlcp/i18n`](packages/i18n)                         | A typed translation library in five files, built on `Intl`: a message's arguments are read off the message at compile time                                                                       |
| [`@adrienlcp/measure-font`](packages/measure-font)         | A dev-time bin that measures a self-hosted font against Arial for the fallback faces of `@adrienlcp/styles`, over the app's own text, and converts a `ch` to em                                  |
| [`@adrienlcp/prerender`](packages/prerender)               | Build-time helpers that write one prerendered document per page from a Vite app's shell: the rendered head in the head, language alternates, the page's stylesheets inlined, its fonts preloaded |
| [`@adrienlcp/react`](packages/react)                       | A React context that names its missing provider, and a class name join                                                                                                                           |
| [`@adrienlcp/react-aria`](packages/react-aria)             | For react-aria apps: a className merge that follows the render state, and a Sass focus ring on `data-focus-visible`                                                                              |
| [`@adrienlcp/react-router`](packages/react-router)         | For react-aria apps on react-router: links that navigate on the client, external URLs left alone, `NavigateOptions` typed on every link                                                          |
| [`@adrienlcp/result`](packages/result)                     | A success-or-failure value with no exceptions and no nulls                                                                                                                                       |
| [`@adrienlcp/safe-storage`](packages/safe-storage)         | `localStorage` that never throws: every call returns a `Result`, and typed reads check what they find                                                                                            |
| [`@adrienlcp/styles`](packages/styles)                     | A reset, a reduced-motion switch, and Sass mixins for self-hosted fonts, container queries and a breakpoint                                                                                      |
| [`@adrienlcp/theme-preference`](packages/theme-preference) | Light, dark or system theme with no flash on load, and a browser toolbar that follows the choice                                                                                                 |
| [`@adrienlcp/tsconfig`](packages/tsconfig)                 | The strictest TypeScript settings, for a type-check-only project bundled by something else                                                                                                       |

## Working on it

```bash
pnpm install
pnpm validate      # build + typecheck + biome ci + every package's tests
pnpm lint          # biome check --write
pnpm changeset     # describe a change; it ships with the next release
```

A merge to `main` with pending changesets opens a "Version packages" pull
request; merging that one publishes to npm from GitHub Actions, with
provenance.

Shipping and publishing, the docs site's hosting, secrets, dependency updates
and what to do when a step breaks: [docs/operations](docs/operations/README.md).

## License

MIT
