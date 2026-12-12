import { defineConfig }       from 'tsdown'

export default defineConfig({

  clean:                      true,
  dts:                        true,
  format:                     [ 'esm', 'cjs' ],
  sourcemap:                  true,
  target:                     'es2022',
  entry:                      ['src/index.ts'],
  outDir:                     'dist'
})
