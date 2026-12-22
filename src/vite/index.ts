import { fileURLToPath } from 'node:url'
import { basename, resolve } from 'node:path'
import { mkdir, readdir, writeFile, rename, rm } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { normalizePath, type Plugin } from 'vite'
import { bridge } from './render.js'

export const core = fileURLToPath(new URL('../../', import.meta.url))

export function studio(
  root: string,
  name: string,
  out: string,
  headless = false,
): Plugin {
  const dir = resolve(root, 'artboards')
  const title = name.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const entry = normalizePath(resolve(core, 'dist/studio/index.js'))
  const registry = 'virtual:siebdruck'
  async function boards() {
    return (await readdir(dir)).filter((f) => f.endsWith('.tsx')).sort()
  }
  return {
    name: 'siebdruck',
    resolveId(id) {
      if (id === registry) return '\0' + id
    },
    async load(id) {
      if (id !== '\0' + registry) return
      const entries = (await boards()).map(
        (f) =>
          `[${JSON.stringify(f.slice(0, -4))},()=>import(${JSON.stringify('/artboards/' + f)})]`,
      )
      return `export const name=${JSON.stringify(name)}; export const files=[${entries.join(',')}]`
    },
    async configureServer(server) {
      await mkdir(dir, { recursive: true })
      if (!headless) await bridge(server, root, out)
      server.watcher.on('all', (event, path) => {
        if (
          (event === 'add' || event === 'unlink') &&
          path.startsWith(dir + '/') &&
          path.endsWith('.tsx')
        ) {
          const mod = server.moduleGraph.getModuleById('\0' + registry)
          if (mod) server.moduleGraph.invalidateModule(mod)
          server.ws.send({ type: 'full-reload' })
        }
      })
      server.middlewares.use(async (req, res, next) => {
        try {
          const path = req.url?.split('?')[0] ?? ''
          if (
            req.method === 'GET' &&
            (path === '/' || path.startsWith('/artboard/'))
          ) {
            const html = await server.transformIndexHtml(
              '/',
              `<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Siebdruck</title></head><body style="margin:0"><script type="module" src="/@fs/${entry}"></script></body></html>`,
            )
            res.setHeader('Content-Type', 'text/html')
            return res.end(html)
          }
          if (req.method !== 'POST' || !path.startsWith('/__export/'))
            return next()
          const file = decodeURIComponent(path.slice(10))
          if (
            req.headers['x-siebdruck'] !== 'save' ||
            !req.headers.origin ||
            new URL(req.headers.origin).host !== req.headers.host ||
            basename(file) !== file ||
            !/\.(png|jpg|webp)$/.test(file) ||
            !(await boards()).includes(
              file.replace(/(?:@[\w-]+)?\.\w+$/, '.tsx'),
            )
          ) {
            res.writeHead(403).end()
            return
          }
          await mkdir(out, { recursive: true })
          const temp = resolve(out, '.' + randomUUID())
          try {
            await writeFile(temp, req, { flag: 'wx' })
            await rename(temp, resolve(out, file))
          } finally {
            await rm(temp, { force: true })
          }
          res.writeHead(204).end()
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
