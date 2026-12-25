import {
  useState,
  useLayoutEffect,
  useEffect,
  useRef,
  type ComponentType,
} from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import {
  Download,
  Minus,
  Plus,
  Maximize,
  Sun,
  Moon,
  ArrowUpRight,
  PanelLeft,
  PanelRight,
  FileCode2,
  Printer,
  Github,
  Keyboard,
  Presentation,
  LayoutGrid,
  X,
} from 'lucide-react'
import { files, name } from 'virtual:siebdruck'
import {
  ViewSettings,
  ToolInfo,
  Overlay,
  tools,
  type Reading,
  type Tool,
} from './Tools.js'
import { Comparison, Overview, Shortcuts } from './Views.js'
import {
  BoardTree,
  VariantBar,
  VariantDetails,
  VariantComparison,
  reopenBoard,
} from './Variants.js'
import {
  dimensions,
  expandArtboard,
  presetName,
  type Artboard,
} from '../index.js'
import { inspectBoard, type Report } from './inspect.js'
import type { Command } from '../cli/headless.js'
import manifest from '../../package.json?raw'
const version: string = JSON.parse(manifest).version
import { renderArtboard, saveExport, type Format } from '../export/index.js'
import { pageSize, printBoard } from '../export/print.js'
import { Grid } from './Grid.js'
import type { RenderJob } from '../cli/render.js'
import css from './style.css?inline'
import { Logo, PrintLoader, ScreenMark } from './brand/Logo.js'
import favicon from './brand/favicon.svg'
import icon32 from './brand/favicon-32.png'
import touchIcon from './brand/apple-touch-icon.png'
import sans from '@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2'
import nunito from '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2'
import mono from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2'

if (document.title === 'Siebdruck') document.title = `${name} · Siebdruck`
for (const attrs of [
  { rel: 'icon', href: icon32, type: 'image/png', sizes: '32x32' },
  { rel: 'icon', href: favicon, type: 'image/svg+xml' },
  { rel: 'apple-touch-icon', href: touchIcon },
]) {
  const link = document.createElement('link')
  for (const [key, value] of Object.entries(attrs))
    link.setAttribute(key, value)
  document.head.append(link)
}

export type Board = {
  id: string
  source?: Artboard
  config?: Artboard
  Content?: ComponentType
  error?: string
}
const bare = location.pathname.startsWith('/artboard/')
const headless = new URLSearchParams(location.search).has('headless')
function darkTheme() {
  return (
    (localStorage.theme ??
      (matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light')) === 'dark'
  )
}
function openStudio() {
  for (const [family, url, weight] of [
    ['StudioSans', sans, '200 1000'],
    ['StudioDisplay', nunito, '200 1000'],
    ['StudioMono', mono, '100 800'],
  ]) {
    document.fonts.add(new FontFace(family, `url("${url}")`, { weight }))
  }
  const shadow = document.body
    .appendChild(document.createElement('siebdruck-studio'))
    .attachShadow({ mode: 'open' })
  shadow.appendChild(document.createElement('style')).textContent = css
  const root = createRoot(shadow.appendChild(document.createElement('div')))
  const timer = window.setTimeout(
    () =>
      root.render(
        <div
          className="studio opening"
          data-theme={darkTheme() ? 'dark' : 'light'}
        >
          <PrintLoader size={96} />
          <span role="status">Opening {name}…</span>
        </div>,
      ),
    400,
  )
  return () => {
    clearTimeout(timer)
    root.render(<Studio />)
  }
}
const showStudio = !bare && !headless ? openStudio() : undefined
const wanted = decodeURIComponent(
  bare ? location.pathname.slice(10) : location.hash.slice(1),
)
const groups: Board[][] = await Promise.all(
  files
    .filter(([id]) => !bare || wanted === id || wanted.startsWith(id + '@'))
    .map(async ([id, load]) => {
      try {
        const mod = await load()
        if (!mod.default) throw Error('Missing default component')
        return expandArtboard(id, mod.config).map((board) => ({
          ...board,
          source: mod.config,
          Content: mod.default,
        }))
      } catch (e) {
        return [{ id, error: String(e) }]
      }
    }),
)
const boards = groups.flat()
function lookup(id: string) {
  return (
    boards.find((b) => b.id === id) ||
    groups.find((g) => g[0].id.split('@')[0] === id)?.[0]
  )
}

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

async function runCommand({
  command,
  id,
  job,
  request,
}: Command & { request: string }): Promise<Report[]> {
  const match = id && lookup(id)
  const selected = id ? (match ? [match] : []) : boards
  if (!selected.length && id)
    throw Error(
      `Unknown artboard: ${id}. Available: ${boards.map((b) => b.id).join(', ')}`,
    )
  const reports: Report[] = []
  for (const board of selected) {
    const { config } = board
    const report: Report = {
      id: board.id,
      group: board.id.includes('@') ? board.id.split('@')[0] : undefined,
      defaultVariant: board.source?.defaultVariant,
      title: config?.title,
      size: config?.size,
      unit: config?.unit,
      ppi: config?.ppi,
      exports: config?.exports,
      safeAreas: config?.safeAreas,
      error: board.error,
    }
    reports.push(report)
    if (!config || command === 'list') continue
    const host = document.createElement('siebdruck-capture')
    host.style.cssText = 'position:fixed;top:0;left:-100000px;display:block'
    let cleanup: (() => void) | undefined
    let error: string | undefined
    try {
      document.body.append(host)
      flushSync(() => {
        cleanup = mount(
          host,
          board,
          (s) => {
            error = s
          },
          request,
        )
      })
      if (error) throw Error(error)
      if (job) {
        const preset = config.exports?.find((p) => presetName(p) === job.preset)
        if (job.preset && !preset)
          throw Error(`Unknown preset "${job.preset}" for ${board.id}`)
        const options = { ...job, ...preset, config }
        if (config.ppi && options.scale !== 1)
          throw Error('Scale is only available for pixel artboards.')
        const blob = await renderArtboard(request, options)
        if (!error) {
          report.file = job.id + '.' + options.format
          await saveExport(report.file, blob)
        }
      } else
        Object.assign(
          report,
          await inspectBoard(
            host.firstElementChild as HTMLElement,
            config,
            command === 'inspect',
          ),
        )
    } catch (e) {
      error = String(e)
    } finally {
      cleanup?.()
      host.remove()
      report.error = error
    }
  }
  return reports
}
async function handleRender(job: RenderJob) {
  try {
    const [result] = await runCommand({
      command: 'render',
      id: job.id,
      job,
      request: job.request,
    })
    import.meta.hot?.send('siebdruck:done', {
      request: job.request,
      error: result.error,
      format: result.file?.split('.').pop(),
    })
  } catch (e) {
    import.meta.hot?.send('siebdruck:done', {
      request: job.request,
      error: String(e),
    })
  }
}

function useKeys(handler: (key: string, shift: boolean) => void) {
  useLayoutEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.isComposing
      )
        return
      const target = e.composedPath()[0]
      if (target instanceof Element && target.closest('dialog')) return
      if (
        e.key !== 'Escape' &&
        target instanceof HTMLElement &&
        (target.isContentEditable || target.matches('input,select,textarea'))
      )
        return
      if (e.repeat && !['+', '-', '='].includes(e.key)) return
      handler(e.key, e.shiftKey)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
}

function Preview({
  board,
  fail,
  background,
  area,
  tool,
  report,
  present,
}: {
  board: Board
  fail: (s: string) => void
  background: string
  area: number
  tool: Tool
  report: (reading: Reading) => void
  present: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState<number>()
  const [fit, setFit] = useState(1)
  const { width, height } = dimensions(board.config!)
  const factor = present ? fit : (zoom ?? fit)
  useKeys((key) => {
    if (present) return
    if (key === '+' || key === '=') setZoom(factor * 1.25)
    if (key === '-') setZoom(Math.max(0.01, factor / 1.25))
    if (key === '0') setZoom(undefined)
    if (key === '1') setZoom(1)
  })
  const [scroll] = useState(() => document.createElement('siebdruck-viewport'))
  const [paper] = useState(() => document.createElement('siebdruck-paper'))
  const [space] = useState(() => document.createElement('siebdruck-space'))
  useLayoutEffect(() => {
    const area = ref.current!
    scroll.style.cssText =
      'position:fixed;overflow:auto;z-index:2;display:block'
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
    return () => {
      observer.disconnect()
      scroll.remove()
    }
  }, [width, height])
  useLayoutEffect(() => mount(paper, board, fail), [paper, board, fail])
  useLayoutEffect(() => {
    const w = width * factor,
      h = height * factor
    Object.assign(paper.parentElement!.style, {
      width: w + 56 + 'px',
      height: h + 56 + 'px',
    })
    paper.style.cssText = `display:block;position:absolute;transform:scale(${factor});width:${width}px;height:${height}px;box-shadow:0 2px 6px #15172919,0 8px 24px #15172912`
    paper.style.background = background
    // Contain the unscaled layout box at small zoom levels.
    paper.parentElement!.style.position = 'relative'
    scroll.scrollTo(
      (w + 56 - scroll.clientWidth) / 2,
      (h + 56 - scroll.clientHeight) / 2,
    )
  }, [factor])
  useLayoutEffect(() => {
    paper.style.background = background
  }, [paper, background])
  return (
    <>
      <div className="area" ref={ref} />
      {!present && (
        <Overlay
          key={board.id + ':' + tool}
          space={space}
          id={board.id}
          config={board.config!}
          tool={tool}
          area={area}
          width={width * factor}
          height={height * factor}
          report={report}
        />
      )}
      {!present && (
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
          <i />
          <Grid space={space} width={width * factor} height={height * factor} />
        </div>
      )}
    </>
  )
}

function Inspector({
  id,
  config,
  disabled,
  present,
}: {
  id: string
  config: Artboard
  disabled: boolean
  present: boolean
}) {
  const [format, setFormat] = useState<Format | 'pdf'>('png')
  const [bleed, setBleed] = useState(config.ppi ? 3 : 0)
  const valid = Number.isFinite(bleed) && bleed >= 0 && bleed <= 50
  const [quality, setQuality] = useState(90)
  const [scale, setScale] = useState(1)
  const [transparent, setTransparent] = useState(false)
  const [status, setStatus] = useState('')
  const busy = status === 'Exporting…'
  const [feedback, setFeedback] = useState<'idle' | 'loading' | 'done'>('idle')
  useEffect(() => {
    if (busy) {
      setFeedback('idle')
      const timer = setTimeout(() => setFeedback('loading'), 400)
      return () => clearTimeout(timer)
    }
    if (status.startsWith('Saved ')) {
      setFeedback('done')
      const timer = setTimeout(() => setFeedback('idle'), 1500)
      return () => clearTimeout(timer)
    }
    setFeedback('idle')
  }, [status, busy])
  const formatLabel = format === 'webp' ? 'WebP' : format.toUpperCase()
  const file = id + '.' + format
  useKeys((key) => {
    if (
      key === 'e' &&
      !present &&
      !disabled &&
      !busy &&
      (format !== 'pdf' || valid)
    )
      void save()
  })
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
        {!!config.exports?.length && (
          <label>
            Preset
            <select
              aria-label="Export preset"
              value=""
              onChange={(e) => {
                const preset = config.exports?.[+e.target.value]
                if (!preset) return
                setFormat(preset.format)
                setQuality(preset.quality ?? 90)
                setScale(preset.scale ?? 1)
                setTransparent(preset.transparent ?? false)
                setStatus('')
              }}
            >
              <option value="" disabled>
                Apply preset…
              </option>
              {config.exports.map((preset, i) => (
                <option value={i} key={i}>
                  {presetName(preset)}
                </option>
              ))}
            </select>
          </label>
        )}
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
              <span className="sd-on-primary">
                {feedback === 'loading' ? (
                  <PrintLoader size={20} />
                ) : feedback === 'done' ? (
                  <ScreenMark size={20} />
                ) : (
                  <Download />
                )}
              </span>
              <span role="status">
                {feedback === 'done'
                  ? 'Exported'
                  : `${feedback === 'loading' ? 'Exporting' : 'Export'} ${formatLabel}`}
              </span>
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
  const [dark, setDark] = useState(darkTheme)
  const [board, select] = useState(lookup(wanted) ?? boards[0])
  const [error, fail] = useState('')
  const [panel, setPanel] = useState('')
  const [present, setPresent] = useState(false)
  const group = groups.find((g) => g.includes(board)) ?? []
  const variants = group.length > 1
  const [dialog, setDialog] = useState<'overview' | 'keys' | 'variants' | null>(
    variants && reopenBoard === board.id ? 'variants' : null,
  )
  const [background, setBackground] = useState('#ffffff')
  const [area, setArea] = useState(-1)
  const [tool, setTool] = useState<Tool>('select')
  const [reading, report] = useState<Reading>({})
  const message = error || board?.error
  function activate(next: Tool) {
    setTool(next)
    report({})
    setPanel('')
  }
  function choose(b: Board) {
    history.replaceState(null, '', '#' + encodeURIComponent(b.id))
    if (board !== b) {
      select(b)
      fail('')
      setArea(-1)
      report({})
    }
    setDialog(null)
    setPanel('')
  }
  useKeys((key, shift) => {
    if (key === 'Escape') {
      setPresent(false)
      activate('select')
      setDialog(null)
      return
    }
    if (key === 'p' && board) {
      setPresent(!present)
      setPanel('')
      return
    }
    if (board && (key === 'ArrowLeft' || key === 'ArrowRight')) {
      const direction = key === 'ArrowLeft' ? -1 : 1
      if (shift)
        choose(
          group[
            (group.indexOf(board) + direction + group.length) % group.length
          ],
        )
      else if (groups.length > 1)
        choose(
          groups[
            (groups.indexOf(group) + direction + groups.length) % groups.length
          ][0],
        )
    }
    if (present) return
    if (key === '?') setDialog('keys')
    if (key === 'o') setDialog('overview')
    const shortcuts: Record<string, Tool> = {
      i: 'inspect',
      v: 'select',
      m: 'measure',
      s: 'snapshot',
      c: 'color',
    }
    if (shortcuts[key]) activate(shortcuts[key])
  })
  return (
    <div
      data-theme={dark ? 'dark' : 'light'}
      className={'studio ' + panel + (present ? ' presenting' : '')}
    >
      {dialog === 'keys' && <Shortcuts close={() => setDialog(null)} />}
      {dialog === 'variants' && (
        <VariantComparison
          group={group}
          board={board}
          choose={choose}
          close={() => setDialog(null)}
        />
      )}
      {dialog === 'overview' && (
        <Overview
          boards={boards}
          choose={choose}
          close={() => setDialog(null)}
        />
      )}
      {present && (
        <button
          className="exit"
          title="Exit presentation (Esc)"
          onClick={() => setPresent(false)}
        >
          <X />
        </button>
      )}
      <header>
        <button
          className="mobile"
          title="Artboards"
          onClick={() => setPanel(panel === 'left' ? '' : 'left')}
        >
          <PanelLeft />
        </button>
        <Logo size={20} className="brand" />
        <span className="separator">/</span>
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
        <button title="Overview (O)" onClick={() => setDialog('overview')}>
          <LayoutGrid />
        </button>
        <button
          title="Present (P)"
          disabled={!board}
          onClick={() => setPresent(true)}
        >
          <Presentation />
        </button>
        <button
          title="Keyboard shortcuts (?)"
          onClick={() => setDialog('keys')}
        >
          <Keyboard />
        </button>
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
          Artboards <small>{groups.length}</small>
        </h2>
        {groups.map((items) => (
          <BoardTree
            key={items[0].id}
            group={items}
            board={board}
            choose={choose}
          />
        ))}
        {board?.config && (
          <>
            <h2>Tools</h2>
            <div className="tools">
              {tools.map(([key, title, Icon]) => (
                <button
                  title={title}
                  key={key}
                  aria-label={title}
                  aria-pressed={key === tool}
                  onClick={() => activate(tool === key ? 'select' : key)}
                >
                  <Icon />
                </button>
              ))}
            </div>
            <Comparison
              key={board.id}
              id={board.id}
              config={board.config}
              disabled={!!message}
            />
          </>
        )}
      </nav>
      <main className={variants && !present ? 'with-variants' : ''}>
        {variants && !present && (
          <VariantBar
            group={group}
            board={board}
            choose={choose}
            compare={() => setDialog('variants')}
          />
        )}
        {message ? (
          <pre>{message}</pre>
        ) : board ? (
          <Preview
            key={`${group[0].id}:${board.config?.size.join('x')}`}
            board={board}
            fail={fail}
            background={background}
            area={area}
            tool={tool}
            report={report}
            present={present}
          />
        ) : (
          <pre>Add a .tsx file in artboards/ to begin.</pre>
        )}
      </main>
      <aside>
        {board?.config && (
          <>
            {tool !== 'select' && (
              <ToolInfo id={board.id} tool={tool} reading={reading} />
            )}
            {board.id.includes('@') && (
              <VariantDetails key={`variant:${board.id}`} board={board} />
            )}
            <Inspector
              key={`inspector:${board.id}`}
              id={board.id}
              config={board.config}
              disabled={!!message}
              present={present}
            />
            <ViewSettings
              config={board.config}
              area={area}
              setArea={setArea}
              background={background}
              setBackground={setBackground}
            />
          </>
        )}
        <footer>
          <div className="credit">
            <code>v{version}</code> by{' '}
            <a href="https://nico.dev" target="_blank" rel="noreferrer">
              <span>nico</span>.dev
            </a>
          </div>
          <a
            href="https://github.com/nico-martin/siebdruck"
            target="_blank"
            rel="noreferrer"
          >
            <Github />
            GitHub
          </a>
        </footer>
      </aside>
    </div>
  )
}

if (bare) {
  const show = (s: string) => {
    document.body.textContent = s
  }
  const board = lookup(wanted)
  const print = new URLSearchParams(location.search).get('print')
  if (board?.config) {
    if (print === null) mount(document.body, board, show)
    else {
      flushSync(() => mount(document.body, board, show))
      const node = document.getElementById('siebdruck-' + board.id)
      if (node)
        printBoard(node, board.config, Number(print)).catch((e) =>
          show(String(e)),
        )
    }
  } else show(board?.error ?? 'Unknown artboard')
} else if (headless) {
  import.meta.hot?.on(
    'siebdruck:command',
    async (command: Command & { request: string }) => {
      const { request } = command
      try {
        const reports = await runCommand(command)
        import.meta.hot?.send('siebdruck:result', { request, reports })
      } catch (error) {
        import.meta.hot?.send('siebdruck:result', {
          request,
          error: String(error),
        })
      }
    },
  )
  import.meta.hot?.send('siebdruck:headless', {})
} else {
  let queue = Promise.resolve()
  import.meta.hot?.on('siebdruck:render', (job: RenderJob) => {
    queue = queue.then(() => handleRender(job))
  })
  import.meta.hot?.send('siebdruck:ready', {})
  showStudio!()
}
