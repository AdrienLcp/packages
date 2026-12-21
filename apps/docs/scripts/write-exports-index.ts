import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { exportsIndexOf } from '../src/features/packages/exports-index.ts'
import { packageSourcesIn } from '../src/features/packages/package-sources.ts'

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  process.stdout.write(`pnpm exports — rewrites EXPORTS.md, the index of every package's exports, from
the packages' sources. Run it after adding, renaming or removing an export.

Usage: pnpm exports [-h, --help]

Writes EXPORTS.md at the repository root. Exits 0 once written.\n`)
  process.exit(0)
}

const repositoryRoot = resolve(import.meta.dirname, '../../..')

writeFileSync(
  resolve(repositoryRoot, 'EXPORTS.md'),
  exportsIndexOf(packageSourcesIn(resolve(repositoryRoot, 'packages')))
)
