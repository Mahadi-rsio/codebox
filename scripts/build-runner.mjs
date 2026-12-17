import { build } from 'esbuild'

await build({
  entryPoints: ['src/runner.tsx'],
  outfile: 'src/runner.bundle.js',
  bundle: true,
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
})
