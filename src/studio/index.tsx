import { useState, useLayoutEffect, useRef, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import {
  Download,
  Frame,
  Minus,
  Plus,
  Maximize,
  Sun,
  Moon,
  ArrowUpRight,
  Check,
  PanelLeft,
  PanelRight,
  Layers,
  FileCode2,
  Printer,
} from 'lucide-react'
import { files, name } from 'virtual:siebdruck'
import { dimensions, expandArtboard, type Artboard } from '../index.js'
import { renderArtboard, saveExport, type Format } from '../export/index.js'
import { pageSize, printBoard } from '../export/print.js'
import type { RenderJob } from '../cli/render.js'
import css from './style.css?inline'
import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'
import nunito from '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2'
import mono from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2'

type Board = {
  id: string
  config?: Artboard
  Content?: ComponentType
  error?: string
}
const bare = location.pathname.startsWith('/artboard/')
const wanted = decodeURIComponent(
  bare ? location.pathname.slice(10) : location.hash.slice(1),
)
const boards: Board[] = (
  await Promise.all(
    files
      .filter(([id]) => !bare || wanted === id || wanted.startsWith(id + '@'))
      .map(async ([id, load]) => {
        try {
          const mod = await load()
          if (!mod.default) throw Error('Missing default component')
          return expandArtboard(id, mod.config).map((board) => ({
            ...board,
            Content: mod.default,
          }))
        } catch (e) {
          return [{ id, error: String(e) }]
        }
      }),
  )
).flat()

function mount(
  parent: HTMLElement,
  { id, config, Content }: Board,
  onError: (message: string) => void,
  instance = id,
) {
  if (!config || !Content) return
  const node = document.createElement('div')
  node.id = 'siebdruck-' + instance
  const { width, height } = dimensions(config)
  node.style.cssText = `display:grid;grid-template:100% / 100%;container-type:size;overflow:hidden;width:${width}px;height:${height}px`
  parent.append(node)
  const root = createRoot(node, { onUncaughtError: (e) => onError(String(e)) })
  root.render(<Content {...config.props} />)
  return () => {
    node.remove()
    queueMicrotask(() => root.unmount())
  }
}

async function handleRender(job: RenderJob) {
  const host = document.createElement('siebdruck-capture')
  host.style.cssText = 'position:fixed;top:0;left:-100000px;display:block'
  let cleanup: (() => void) | undefined
  let error: string | undefined
  try {
    const board = boards.find((b) => b.id === job.id)
    if (!board?.config)
      throw Error(
        board?.error ??
          `Unknown artboard: ${job.id}. Available: ${boards.map((b) => b.id).join(', ')}`,
      )
    if (board.config.ppi && job.scale !== 1)
      throw Error('Scale is only available for pixel artboards.')
    document.body.append(host)
    flushSync(() => {
      cleanup = mount(
        host,
        board,
        (s) => {
          error = s
        },
        job.request,
      )
    })
    if (error) throw Error(error)
    const blob = await renderArtboard(job.request, {
      ...job,
      config: board.config,
    })
    if (!error) await saveExport(job.id + '.' + job.format, blob)
  } catch (e) {
    error = String(e)
  } finally {
    cleanup?.()
    host.remove()
    import.meta.hot?.send('siebdruck:done', { request: job.request, error })
  }
}

function Preview({ board, fail }: { board: Board; fail: (s: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState<number>()
  const [fit, setFit] = useState(1)
  const { width, height } = dimensions(board.config!)
  const factor = zoom ?? fit
  const [scroll] = useState(() => document.createElement('siebdruck-viewport'))
  const [paper] = useState(() => document.createElement('siebdruck-paper'))
  useLayoutEffect(() => {
    const area = ref.current!
    scroll.style.cssText =
      'position:fixed;overflow:auto;z-index:2;display:block'
    const space = document.createElement('siebdruck-space')
    space.style.cssText =
      'display:grid;min-width:100%;min-height:100%;place-items:center;overflow:clip'
    space.append(paper)
    scroll.append(space)
    document.body.append(scroll)
    const update = () => {
      const r = area.getBoundingClientRect()
      Object.assign(scroll.style, {
        top: r.top + 'px',
        left: r.left + 'px',
        width: r.width + 'px',
        height: r.height + 'px',
      })
      setFit(
        Math.max(
          0.01,
          Math.min((r.width - 56) / width, (r.height - 56) / height),
        ),
      )
    }
    const observer = new ResizeObserver(update)
    observer.observe(area)
    update()
    const cleanup = mount(paper, board, fail)
    return () => {
      observer.disconnect()
      cleanup?.()
      scroll.remove()
    }
  }, [board])
  useLayoutEffect(() => {
    const w = width * factor,
      h = height * factor
    Object.assign(paper.parentElement!.style, {
      width: w + 56 + 'px',
      height: h + 56 + 'px',
    })
    paper.style.cssText = `display:block;position:absolute;transform:scale(${factor});width:${width}px;height:${height}px;background:white;box-shadow:0 2px 6px #15172919,0 8px 24px #15172912`
    // Contain the unscaled layout box at small zoom levels.
    paper.parentElement!.style.position = 'relative'
    scroll.scrollTo(
      (w + 56 - scroll.clientWidth) / 2,
      (h + 56 - scroll.clientHeight) / 2,
    )
  }, [factor])
  return (
    <>
      <div className="area" ref={ref} />
      <div className="zoom">
        <button
          title="Zoom out"
          onClick={() => setZoom(Math.max(0.01, factor / 1.25))}
        >
          <Minus />
        </button>
        <button
          className="number"
          title="Actual size (100%)"
          onClick={() => setZoom(1)}
        >
          {Math.round(factor * 100)}%
        </button>
        <button title="Zoom in" onClick={() => setZoom(factor * 1.25)}>
          <Plus />
        </button>
        <i />
        <button title="Fit to view" onClick={() => setZoom(undefined)}>
          <Maximize /> Fit
        </button>
      </div>
    </>
  )
}

function Inspector({
  id,
  config,
  disabled,
}: {
  id: string
  config: Artboard
  disabled: boolean
}) {
  const [format, setFormat] = useState<Format | 'pdf'>('png')
  const [bleed, setBleed] = useState(config.ppi ? 3 : 0)
  const valid = Number.isFinite(bleed) && bleed >= 0 && bleed <= 50
  const [quality, setQuality] = useState(90)
  const [scale, setScale] = useState(1)
  const [transparent, setTransparent] = useState(false)
  const [status, setStatus] = useState('')
  const busy = status === 'Exporting…'
  const file = id + '.' + format
  async function save() {
    if (format === 'pdf') {
      window.open(
        '/artboard/' + encodeURIComponent(id) + '?print=' + bleed,
        '_blank',
        'noopener',
      )
      return
    }
    setStatus('Exporting…')
    try {
      const blob = await renderArtboard(id, {
        config,
        format,
        quality,
        scale,
        transparent,
      })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = file
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
      await saveExport(file, blob)
      setStatus('Saved ' + file)
    } catch (e) {
      setStatus(String(e))
    }
  }
  return (
    <>
      <section>
        <div className="row">
          <strong>{config.title}</strong>
          <a
            title="Open artboard"
            href={'/artboard/' + encodeURIComponent(id)}
            target="_blank"
          >
            <ArrowUpRight />
          </a>
        </div>
        <code>
          <FileCode2 />
          {id.split('@')[0]}.tsx
        </code>
        <p>
          Size{' '}
          <b>
            {config.size.join(' × ')} {config.unit}
          </b>
        </p>
        {config.ppi && (
          <p>
            Resolution <b>{config.ppi} ppi</b>
          </p>
        )}
      </section>
      <fieldset disabled={busy} onChange={() => setStatus('')}>
        <strong>Export</strong>
        <label>Format</label>
        <div className="formats">
          {(['png', 'jpg', 'webp', 'pdf'] as const).map((f) => (
            <button
              key={f}
              aria-pressed={format === f}
              onClick={() => {
                setFormat(f)
                setStatus('')
              }}
            >
              {f === 'webp' ? 'WebP' : f.toUpperCase()}
            </button>
          ))}
        </div>
        {format === 'pdf' ? (
          <>
            <label>
              Bleed{' '}
              <input
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={Number.isNaN(bleed) ? '' : bleed}
                onChange={(e) => setBleed(e.target.valueAsNumber)}
              />{' '}
              mm
            </label>
            {valid ? (
              <p>
                Page{' '}
                <b>
                  {pageSize(config, bleed)
                    .map((n) => +n.toFixed(2))
                    .join(' × ')}{' '}
                  mm
                </b>
              </p>
            ) : (
              <p>Enter 0–50 mm.</p>
            )}
            <button
              className="export"
              disabled={!valid || disabled}
              onClick={save}
            >
              <Printer />
              Print to PDF
            </button>
            <output>Choose Save as PDF at 100% scale with no margins.</output>
          </>
        ) : (
          <>
            {config.unit === 'px' && (
              <>
                <label>Scale</label>
                <div className="formats">
                  {[1, 2, 3].map((s) => (
                    <button
                      key={s}
                      aria-pressed={scale === s}
                      onClick={() => {
                        setScale(s)
                        setStatus('')
                      }}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
              </>
            )}
            {format !== 'png' && (
              <label>
                Quality{' '}
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={quality}
                  onChange={(e) => setQuality(+e.target.value)}
                />
                <b>{quality}%</b>
              </label>
            )}
            {format !== 'jpg' && (
              <label>
                <input
                  type="checkbox"
                  checked={transparent}
                  onChange={(e) => setTransparent(e.target.checked)}
                />
                Transparent background
              </label>
            )}
            <p>
              Output <b>{dimensions(config, scale).pixels.join(' × ')} px</b>
            </p>
            <button
              className="export"
              disabled={disabled || busy}
              onClick={save}
            >
              <Download />
              {busy
                ? status
                : 'Export ' +
                  (format === 'webp' ? 'WebP' : format.toUpperCase())}
            </button>
            <output>{!busy && status}</output>
          </>
        )}
      </fieldset>
    </>
  )
}

function Studio() {
  const [live, setLive] = useState(true)
  useLayoutEffect(() => {
    const disconnect = () => setLive(false)
    import.meta.hot?.on('vite:ws:disconnect', disconnect)
    return () => {
      import.meta.hot?.off('vite:ws:disconnect', disconnect)
    }
  }, [])
  const [dark, setDark] = useState(
    (localStorage.theme ??
      (matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light')) === 'dark',
  )
  const [board, select] = useState(
    boards.find((b) => b.id === wanted) ?? boards[0],
  )
  const [error, fail] = useState('')
  const [panel, setPanel] = useState('')
  const message = error || board?.error
  return (
    <div className={'studio ' + (dark ? 'dark ' : '') + panel}>
      <header>
        <button
          className="mobile"
          title="Artboards"
          onClick={() => setPanel(panel === 'left' ? '' : 'left')}
        >
          <PanelLeft />
        </button>
        <Layers className="logo" />
        <div className="brand">
          <mark>Sieb</mark>druck
        </div>{' '}
        <span>/</span>
        <div className="name">{name}</div>
        <div className="live">
          {live ? (
            <>
              <em />
              Live
            </>
          ) : (
            'Offline'
          )}
        </div>
        <i />
        <button
          title={dark ? 'Light mode' : 'Dark mode'}
          onClick={() => {
            localStorage.theme = dark ? 'light' : 'dark'
            setDark(!dark)
          }}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
        <button
          className="mobile"
          title="Properties"
          onClick={() => setPanel(panel === 'right' ? '' : 'right')}
        >
          <PanelRight />
        </button>
      </header>
      <nav>
        <h2>
          Artboards <small>{boards.length}</small>
        </h2>
        {boards.map((b) => (
          <button
            key={b.id}
            aria-current={b === board}
            onClick={() => {
              history.replaceState(null, '', '#' + encodeURIComponent(b.id))
              if (board !== b) {
                select(b)
                fail('')
              }
              setPanel('')
            }}
          >
            <Frame />
            {b.config?.title ?? b.id}
            {b === board && <Check />}
          </button>
        ))}
      </nav>
      <main>
        {message ? (
          <pre>{message}</pre>
        ) : board ? (
          <Preview key={board.id} board={board} fail={fail} />
        ) : (
          <pre>Add a .tsx file in artboards/ to begin.</pre>
        )}
      </main>
      <aside>
        {board?.config && (
          <Inspector
            key={board.id}
            id={board.id}
            config={board.config}
            disabled={!!message}
          />
        )}
      </aside>
    </div>
  )
}

if (bare) {
  const show = (s: string) => {
    document.body.textContent = s
  }
  const board = boards.find((b) => b.id === wanted)
  const print = new URLSearchParams(location.search).get('print')
  if (board?.config) {
    if (print === null) mount(document.body, board, show)
    else {
      flushSync(() => mount(document.body, board, show))
      const node = document.getElementById('siebdruck-' + wanted)
      if (node)
        printBoard(node, board.config, Number(print)).catch((e) =>
          show(String(e)),
        )
    }
  } else show(board?.error ?? 'Unknown artboard')
} else {
  let queue = Promise.resolve()
  import.meta.hot?.on('siebdruck:render', (job: RenderJob) => {
    queue = queue.then(() => handleRender(job))
  })
  import.meta.hot?.send('siebdruck:ready', {})
  for (const [family, url] of [
    ['StudioSans', inter],
    ['StudioDisplay', nunito],
    ['StudioMono', mono],
  ]) {
    document.fonts.add(
      new FontFace(family, `url("${url}")`, { weight: '100 900' }),
    )
  }
  const shadow = document.body
    .appendChild(document.createElement('siebdruck-studio'))
    .attachShadow({ mode: 'open' })
  shadow.appendChild(document.createElement('style')).textContent = css
  createRoot(shadow.appendChild(document.createElement('div'))).render(
    <Studio />,
  )
}
