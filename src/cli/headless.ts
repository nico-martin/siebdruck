import { randomUUID } from 'node:crypto'
import type { ViteDevServer } from 'vite'
import type { RenderJob } from './render.js'
import type { Report } from '../studio/inspect.js'

export interface Command {
  command: 'list' | 'inspect' | 'check' | 'render'
  id?: string
  job?: Omit<RenderJob, 'request'>
}

// A private, temporary studio uses the same React mounting and export path as a tab.
export async function runHeadless(server: ViteDevServer, command: Command) {
  const { launch } = await import('chrome-launcher')
  const request = randomUUID()
  const url = server.resolvedUrls?.local[0]
  if (!url)
    throw Error('Could not start a local studio for the headless browser.')
  let timer: NodeJS.Timeout | undefined
  let chrome: Awaited<ReturnType<typeof launch>> | undefined
  try {
    const result = new Promise<Report[]>((resolve, reject) => {
      server.ws.on('siebdruck:headless', (_, client) =>
        client.send('siebdruck:command', { ...command, request }),
      )
      server.ws.on(
        'siebdruck:result',
        (data: { request: string; error?: string; reports: Report[] }) => {
          if (data.request !== request) return
          if (data.error) reject(Error(data.error))
          else resolve(data.reports)
        },
      )
      timer = setTimeout(
        () =>
          reject(
            Error(
              'Headless studio timed out. Check the project in siebdruck dev.',
            ),
          ),
        60000,
      )
    })
    const start = launch({
      startingUrl: url + '?headless',
      chromePath: process.env.CHROME_PATH,
      chromeFlags: [
        '--headless',
        '--disable-background-timer-throttling',
        '--window-size=1600,1200',
      ],
    }).then((instance) => {
      chrome = instance
    })
    const [reports] = await Promise.all([result, start])
    return reports
  } finally {
    clearTimeout(timer)
    await chrome?.kill()
  }
}
