# @eternl/formats

Format numbers, currencies, percentages, dates, remaining time and CSV rows.
Display functions use locale settings. CSV helpers produce machine-readable
values. Quantity conversions use [@eternl/big](https://github.com/Tastenkunst/eternl-lib-big).

```ts
import { bigAdaFromLovelace, formatCsvNumber } from '@eternl/formats'

const ada = bigAdaFromLovelace('1234567')
formatCsvNumber(ada, { maxDecimals: 6 }) // '1.234567'
```

Pass decimal strings or Big values to preserve input precision. Use
`formatDisplayNumber` for localized presentation and `buildCsv` for tabular
exports. See [the tests](tests/formats.spec.ts) for rounding, escaping and date examples.

## Development

Use Node.js 24 and the pnpm version pinned in package.json.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
pnpm llms:check
pnpm test:package
```

The package test checks imports from the packed archive in an isolated directory.
Source in this repository is licensed under [Apache-2.0](LICENSE).
Previously distributed versions retain their original terms.
