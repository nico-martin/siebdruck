#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs'
import { resolve, basename } from 'node:path'
import {
  createServer,
  loadConfigFromFile,
  mergeConfig,
  type InlineConfig,
} from 'vite'
import type { Project } from '../index.js'
import { core, studio } from '../vite/index.js'
import { init } from './init.js'
import { render } from './render.js'

const [, , command, ...args] = process.argv
try {
  if (command === 'init') await init(args)
  else if (command === 'render') await render(args)
  else if (command === 'dev') await dev()
  else {
    console.log(`siebdruck init [directory] [--no-install]
siebdruck dev
siebdruck render <id> [--format png|jpg|webp] [--scale 1|2|3] [--quality 1-100] [--transparent]`)
    if (command && command !== '--help') process.exitCode = 1
  }
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e))
  process.exitCode = 1
}
async function dev() {
  const root = process.cwd()
  const file = resolve(root, 'siebdruck.config.ts')
  const project: Project = existsSync(file)
    ? ((await loadConfigFromFile(
        { command: 'serve', mode: 'development' },
        file,
      ))!.config as Project)
    : {}
  const name =
    JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).name ||
    basename(root)
  const defaults: InlineConfig = {
    root,
    configFile: false,
    appType: 'custom',
    resolve: { dedupe: ['react', 'react-dom'] },
    server: { fs: { allow: [root, core] } },
    esbuild: { jsx: 'automatic' },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'siebdruck > lucide-react',
        'siebdruck > @zumer/snapdom',
      ],
    },
    plugins: [studio(root, name, resolve(root, project.outDir ?? 'out'))],
  }
  const server = await createServer(mergeConfig(defaults, project.vite ?? {}))
  await server.listen()
  server.printUrls()
}
