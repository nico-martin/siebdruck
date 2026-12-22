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
import { render, parseRender } from './render.js'
import { parseArgs } from 'node:util'
import { runHeadless } from './headless.js'

const [, , command, ...args] = process.argv
try {
  if (command === 'init') await init(args)
  else if (
    command === 'render' &&
    !args.includes('--headless') &&
    !args.includes('--json')
  )
    await render(args)
  else if (command === 'dev') {
    const { server } = await start(false)
    server.printUrls()
  } else if (
    command === 'list' ||
    command === 'inspect' ||
    command === 'check' ||
    command === 'render'
  ) {
    const json = args.includes('--json')
    const rest = args.filter((a) => a !== '--json' && a !== '--headless')
    const job = command === 'render' ? parseRender(rest) : undefined
    const ids = job
      ? [job.id]
      : parseArgs({ args: rest, allowPositionals: true }).positionals
    if (
      ids.length > 1 ||
      (command === 'inspect' && !ids.length) ||
      (command === 'list' && ids.length)
    )
      throw Error(
        'Usage: siebdruck list | inspect <id> | check [id] | render <id> --headless',
      )
    const { server, out } = await start(true)
    try {
      const results = await runHeadless(server, { command, id: ids[0], job })
      if (command === 'render') {
        const result = results[0]
        if (result?.error || !result?.file)
          throw Error(result?.error ?? 'No file was exported.')
        result.file = resolve(out, result.file)
      }
      if (json) console.log(JSON.stringify(results, null, 2))
      else
        for (const [index, item] of results.entries()) {
          if (item.file) console.log(item.file)
          else if (command === 'inspect')
            console.log(JSON.stringify(item, null, 2))
          else {
            const group = command === 'list' ? item.group : undefined
            if (
              group &&
              results[index - 1]?.id !== group &&
              results[index - 1]?.group !== group
            )
              console.log(group)
            const prefix = group
              ? results[index + 1]?.group === group
                ? '  ├─ '
                : '  └─ '
              : ''
            const marker =
              item.defaultVariant &&
              item.id === `${group}@${item.defaultVariant}`
                ? ' (default)'
                : ''
            console.log(
              `${prefix}${item.id}${marker}  ${item.title ?? ''}  ${item.size?.join(' × ') ?? ''} ${item.unit ?? ''}`,
            )
            if (item.issues)
              console.log(
                item.issues
                  .map((issue) => `  ${issue.level}: ${issue.message}`)
                  .join('\n') || '  OK',
              )
            if (item.error) console.error(item.error)
          }
        }
      if (
        results.some(
          (item) =>
            item.error || item.issues?.some((issue) => issue.level === 'error'),
        )
      )
        process.exitCode = 1
    } finally {
      await server.close()
    }
  } else {
    console.log(`siebdruck init [directory] [--no-install]
siebdruck dev
siebdruck list [--json]
siebdruck inspect <id> [--json]
siebdruck check [id] [--json]
siebdruck render <id> [--headless] [--json] [--preset name | --format png|jpg|webp --scale 1|2|3 --quality 1-100 --transparent]`)
    if (command && command !== '--help') process.exitCode = 1
  }
} catch (e) {
  const message = e instanceof Error ? e.message : String(e)
  if (args.includes('--json')) console.log(JSON.stringify({ error: message }))
  else console.error(message)
  process.exitCode = 1
}
async function start(headless: boolean) {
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
  const out = resolve(root, project.outDir ?? 'out')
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
    plugins: [studio(root, name, out, headless)],
  }
  const options = mergeConfig(defaults, project.vite ?? {})
  if (headless) {
    options.logLevel = 'silent'
    options.server = {
      ...options.server,
      port: 0,
      host: '127.0.0.1',
      open: false,
      https: undefined,
      hmr: true,
      strictPort: false,
    }
    options.base = '/'
  }
  const server = await createServer(options)
  await server.listen()
  return { server, out }
}
