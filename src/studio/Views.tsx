import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Camera, ChevronsLeftRight, Trash2, X } from 'lucide-react'
import { name } from 'virtual:siebdruck'
import { historyFor, type Capture } from './history.js'
import { dimensions, type Artboard } from '../index.js'
import { snapshot } from '../export/index.js'

export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-body">
        <div className="row">
          <strong>{title}</strong>
          <button title="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

type Summary = { id: string; config?: Artboard; error?: string }
function Thumbnail({ board }: { board: Summary }) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)
  const { width, height } = dimensions(board.config!)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const box = entry.contentRect
      setScale(Math.min(box.width / width, box.height / height))
    })
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [board])
  return (
    <div className="thumb" ref={ref}>
      <iframe
        title={board.id}
        loading="lazy"
        tabIndex={-1}
        inert
        src={'/artboard/' + encodeURIComponent(board.id)}
        style={{
          width: Math.ceil(width),
          height: Math.ceil(height),
          transform: `scale(${scale})`,
        }}
      />
    </div>
  )
}
export function Overview({
  boards,
  choose,
  close,
}: {
  boards: Summary[]
  choose: (board: Summary) => void
  close: () => void
}) {
  return (
    <Dialog title="Artboards" close={close}>
      <div className="overview">
        {boards.map((board) => (
          <button key={board.id} onClick={() => choose(board)}>
            {board.config ? (
              <Thumbnail board={board} />
            ) : (
              <div className="thumb">{board.error}</div>
            )}
            <div className="row">
              <strong>{board.config?.title ?? board.id}</strong>
              {board.config && (
                <small>
                  {board.config.size.join(' × ')} {board.config.unit}
                </small>
              )}
            </div>
          </button>
        ))}
      </div>
    </Dialog>
  )
}

const modes = ['Slider', 'Side by side', 'Difference'] as const
function label(item: Capture) {
  return item.time
    ? new Date(item.time).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'medium',
      })
    : 'Previous tab snapshot'
}
function CaptureImage({
  image,
  alt,
  clipPath,
}: {
  image: Blob
  alt: string
  clipPath?: string
}) {
  const ref = useRef<HTMLImageElement>(null)
  useLayoutEffect(() => {
    const url = URL.createObjectURL(image)
    ref.current!.src = url
    return () => URL.revokeObjectURL(url)
  }, [image])
  return <img ref={ref} alt={alt} loading="lazy" style={{ clipPath }} />
}
export function Comparison({
  id,
  config,
  disabled,
}: {
  id: string
  config: Artboard
  disabled: boolean
}) {
  const board = JSON.stringify([name, location.pathname, id])
  const [history, setHistory] = useState<Capture[]>([])
  const [before, setBefore] = useState<Capture>()
  const [after, setAfter] = useState<Blob>()
  const [mode, setMode] = useState<(typeof modes)[number]>('Slider')
  const [split, setSplit] = useState(50)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(true)
  useEffect(() => {
    let active = true
    async function load() {
      const legacy = `siebdruck.snapshot:${location.pathname}:${id}`
      const old = sessionStorage.getItem(legacy)
      const entries = await historyFor(
        board,
        old
          ? {
              board,
              key: crypto.randomUUID(),
              time: 0,
              image: await (await fetch(old)).blob(),
            }
          : undefined,
      )
      if (old) sessionStorage.removeItem(legacy)
      if (active) setHistory(entries)
    }
    load()
      .catch((e) => {
        if (active) setMessage(String(e))
      })
      .finally(() => {
        if (active) setBusy(false)
      })
    return () => {
      active = false
    }
  }, [board, id])
  async function capture(compare?: Capture) {
    setBusy(true)
    setMessage('')
    try {
      const image = await snapshot(id, config)
      if (compare) {
        setBefore(compare)
        setAfter(image)
      } else
        setHistory(
          await historyFor(board, {
            board,
            key: crypto.randomUUID(),
            time: Date.now(),
            image,
          }),
        )
    } catch (e) {
      setMessage(String(e))
    } finally {
      setBusy(false)
    }
  }
  async function remove(item: Capture) {
    if (!confirm(`Delete snapshot: ${label(item)}?`)) return
    setBusy(true)
    setMessage('')
    try {
      setHistory(await historyFor(board, item.key))
    } catch (e) {
      setMessage(String(e))
    } finally {
      setBusy(false)
    }
  }
  const { width, height } = dimensions(config)
  return (
    <div className="snapshots">
      <h2>
        Snapshots <small>{history.length}</small>
      </h2>
      <button disabled={busy || disabled} onClick={() => capture()}>
        <Camera />
        Take snapshot
      </button>
      {history.length > 0 && (
        <p>Choose a snapshot to compare with the current artwork.</p>
      )}
      {history.map((item) => (
        <div className="row" key={item.key}>
          <button
            disabled={disabled || busy}
            onClick={() => capture(item)}
            title={`Compare ${label(item)}`}
          >
            <CaptureImage image={item.image} alt="" />
            <span>
              {item.time ? (
                <>
                  {new Date(item.time).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                  <time>{new Date(item.time).toLocaleTimeString()}</time>
                </>
              ) : (
                label(item)
              )}
            </span>
          </button>
          <button
            disabled={busy}
            title={`Delete ${label(item)}`}
            onClick={() => remove(item)}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      {message && <output>{message}</output>}
      {after && before && (
        <Dialog title="Compare changes" close={() => setAfter(undefined)}>
          <div className="row comparison-labels">
            <select
              aria-label="Compare snapshot"
              value={before.key}
              onChange={(e) =>
                setBefore(history.find((item) => item.key === e.target.value))
              }
            >
              {history.map((item) => (
                <option key={item.key} value={item.key}>
                  {label(item)}
                </option>
              ))}
            </select>
            <span>Current artwork</span>
          </div>
          <div className="formats modes">
            {modes.map((m) => (
              <button
                key={m}
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="comparison" data-mode={mode}>
            <div
              className="compare-frame"
              style={{
                aspectRatio: `${width}/${height}`,
                maxWidth: `${(56 * width) / height}vh`,
              }}
            >
              <CaptureImage alt={label(before)} image={before.image} />
              <CaptureImage
                alt="Current"
                image={after}
                clipPath={
                  mode === 'Slider' ? `inset(0 0 0 ${split}%)` : undefined
                }
              />
              {mode === 'Slider' && (
                <div
                  className="wipe"
                  style={{ left: split + '%' }}
                  role="slider"
                  tabIndex={0}
                  aria-label="Comparison split"
                  aria-valuenow={Math.round(split)}
                  aria-valuetext={`${Math.round(split)}% snapshot, ${100 - Math.round(split)}% current`}
                  onPointerDown={(e) => {
                    if (e.button === 0 && e.isPrimary)
                      e.currentTarget.setPointerCapture(e.pointerId)
                  }}
                  onPointerMove={(e) => {
                    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
                    const frame = e.currentTarget.parentElement!.getBoundingClientRect()
                    const percent = ((e.clientX - frame.left) / frame.width) * 100
                    setSplit(Math.max(0, Math.min(100, percent)))
                  }}
                  onKeyDown={(e) => {
                    const step = e.shiftKey ? 10 : 1
                    const positions: Record<string, number> = {
                      ArrowLeft: split - step,
                      ArrowDown: split - step,
                      ArrowRight: split + step,
                      ArrowUp: split + step,
                      Home: 0,
                      End: 100,
                    }
                    if (!Object.hasOwn(positions, e.key)) return
                    e.preventDefault()
                    setSplit(Math.max(0, Math.min(100, positions[e.key])))
                  }}
                >
                  <ChevronsLeftRight aria-hidden="true" />
                </div>
              )}
            </div>
          </div>
          {mode === 'Difference' && <p>Black pixels are unchanged.</p>}
        </Dialog>
      )}
    </div>
  )
}

export const shortcuts = [
  ['+ / −', 'Zoom in / out'],
  ['0 / 1', 'Fit / actual size'],
  ['← / →', 'Previous / next artboard'],
  ['G', 'Alignment grid'],
  ['V', 'Preview'],
  ['I', 'Inspect element'],
  ['M', 'Measure'],
  ['C', 'Pick color'],
  ['S', 'Snapshot area to clipboard'],
  ['O', 'Overview'],
  ['P', 'Presentation'],
  ['E', 'Export current settings'],
  ['?', 'Keyboard shortcuts'],
  ['Esc', 'Close or return to preview'],
]
export function Shortcuts({ close }: { close: () => void }) {
  return (
    <Dialog title="Keyboard shortcuts" close={close}>
      {shortcuts.map(([key, label]) => (
        <div key={key} className="row shortcut">
          {label}
          <small>{key}</small>
        </div>
      ))}
    </Dialog>
  )
}
