import { createServer } from 'node:net'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, dirname } from 'node:path'
import { once } from 'node:events'
import type { ViteDevServer, WebSocketClient } from 'vite'
import { discovery, parseRender } from '../cli/render.js'

// The CLI connects locally. Only full studio tabs register to handle commands.
export async function bridge(server: ViteDevServer, root: string, out: string) {
  const clients = new Set<WebSocketClient>()
  server.ws.on('siebdruck:ready', (_, client) => {
    if (clients.has(client)) return
    clients.add(client)
    client.socket.once('close', () => clients.delete(client))
  })
  const endpoint = discovery(root)
  const name = 'sd-' + randomBytes(10).toString('hex')
  const path =
    process.platform === 'win32'
      ? `\\\\.\\pipe\\${name}`
      : resolve(tmpdir(), name)
  await mkdir(dirname(endpoint), { recursive: true })
  const ipc = createServer((socket) => {
    let data = ''
    socket.on('error', () => socket.destroy())
    socket.setTimeout(62000, () => socket.destroy())
    socket.setEncoding('utf8').on('data', (chunk) => {
      data += chunk
      if (data.length > 8192) return socket.destroy()
      if (!data.includes('\n')) return
      socket.pause()
      try {
        const job = parseRender(JSON.parse(data))
        const client = [...clients].at(-1)
        if (!client)
          throw Error('Open the studio in a browser before rendering.')
        const request = randomUUID()
        const finish = (error?: string, format = job.format) => {
          cleanup()
          socket.end(
            JSON.stringify({
              error,
              file: resolve(out, job.id + '.' + format),
            }),
          )
        }
        const timer = setTimeout(
          () => finish('Studio render timed out.'),
          60000,
        )
        const closed = () => finish('Studio disconnected during render.')
        const done = (
          result: {
            request: string
            error?: string
            format?: typeof job.format
          },
          from: WebSocketClient,
        ) => {
          if (client === from && result.request === request)
            finish(result.error, result.format)
        }
        function cleanup() {
          clearTimeout(timer)
          server.ws.off('siebdruck:done', done)
          client?.socket.off('close', closed)
        }
        socket.once('close', cleanup)
        client.socket.once('close', closed)
        server.ws.on('siebdruck:done', done)
        client.send('siebdruck:render', { request, ...job })
      } catch (e) {
        socket.end(JSON.stringify({ error: String(e) }))
      }
    })
  })
  ipc.listen(path)
  await once(ipc, 'listening')
  ipc.unref()
  server.httpServer?.once('close', () => ipc.close())
  await writeFile(endpoint, path, { mode: 0o600 })
}
