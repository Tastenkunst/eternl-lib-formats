import assert                 from 'node:assert/strict'
import { execFileSync }        from 'node:child_process'
import { access, mkdtemp, mkdir, readFile, readdir, rename, rm, symlink, writeFile } from 'node:fs/promises'
import os                     from 'node:os'
import path                   from 'node:path'

const directory               = await mkdtemp(path.join(os.tmpdir(), 'eternl-formats-package-'))

try {

  execFileSync('pnpm', ['pack', '--pack-destination', directory], { stdio: 'pipe' })

  const archive               = (await readdir(directory)).find(file => file.endsWith('.tgz'))

  assert.ok(archive, 'pnpm pack must produce an archive')
  execFileSync('tar', ['-xzf', path.join(directory, archive), '-C', directory])
  await mkdir(path.join(directory, 'node_modules/@eternl'), { recursive: true })
  const packageDir            = path.join(directory, 'node_modules/@eternl/formats')
  await rename(path.join(directory, 'package'), packageDir)
  const manifest              = JSON.parse(await readFile(path.join(packageDir, 'package.json'), 'utf8'))
  const index                 = await readFile(path.join(packageDir, 'llms.txt'), 'utf8')

  for (const [, link] of index.matchAll(/\]\((\.\/[^)#]+)(?:#[^)]*)?\)/g)) {

    await access(path.join(packageDir, link))
  }

  assert.deepEqual(await readFile(path.join(packageDir, 'CHANGELOG.md')), await readFile('CHANGELOG.md'))
  assert.equal(manifest.license, 'Apache-2.0')
  assert.equal(manifest.name, '@eternl/formats')

  for (const file of ['LICENSE', 'NOTICE', 'llms.txt', 'dist/index.d.mts', 'dist/index.d.cts']) {

    assert.ok((await readFile(path.join(packageDir, file))).length, `Missing archive file: ${file}`)
  }

  assert.equal(manifest.publishConfig.access, 'public')
  assert.ok(manifest.peerDependencies?.['@eternl/big'])
  assert.equal(manifest.dependencies?.['@eternl/big'], undefined)

  await symlink(path.resolve('node_modules/@eternl/big'), path.join(directory, 'node_modules/@eternl/big'), 'dir')
  const fixture               = `
    import { Big } from '@eternl/big'
    import { type CsvColumnSpec, bigAdaFromLovelace, buildCsv, formatCsvNumber, formatDisplayNumber } from '@eternl/formats'
    const column: CsvColumnSpec = {
      header: 'amount',
      accessor: row => {
        // @ts-expect-error An unspecified row cannot be treated as a known record.
        const amount: number = row.amount
        return Array.isArray(row) ? row[0] : row.amount
      }
    }
    const table: string = buildCsv([{ amount: 12 }], [{ header: 'amount', accessor: row => row.amount.toFixed(2) }])
    const csv: string = formatCsvNumber(bigAdaFromLovelace('1234567'), { maxDecimals: 6 })
    const display: string = formatDisplayNumber(Big('-2251799813.68524925'), { locale: 'en-US', maxDecimals: 2 })
  `
  await writeFile(path.join(directory, 'consumer.mts'), fixture)
  const assertion             = `
    if (api.formatCsvNumber(api.bigAdaFromLovelace('1234567'), { maxDecimals: 6 }) !== '1.234567') throw Error('Unexpected quantity')
    if (api.formatDisplayNumber(Big('-2251799813.68524925'), { locale: 'en-US', maxDecimals: 2 }) !== '-2,251,799,813.69') throw Error('Unexpected peer quantity')
  `
  execFileSync(process.execPath, ['--input-type=module', '-e', `import { Big } from '@eternl/big'; import * as api from '@eternl/formats'; ${assertion}`], { cwd: directory })
  execFileSync(process.execPath, ['-e', `const { Big } = require('@eternl/big'); const api = require('@eternl/formats'); ${assertion}`], { cwd: directory })

  execFileSync('tsc', ['--ignoreConfig', '--noEmit', '--strict', '--module', 'NodeNext', '--target', 'ES2022', 'consumer.mts'],
    { cwd: directory, stdio: 'inherit' })
  console.log('Packed ESM, CommonJS, TypeScript and notice checks passed.')
}

finally {

  await rm(directory, { recursive: true, force: true })
}
