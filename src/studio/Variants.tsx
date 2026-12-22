import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Frame,
  Columns2,
  Plus,
  Minus,
} from 'lucide-react'
import type { Board } from './index.js'
import { Dialog, Divider, Thumbnail } from './Views.js'
import { CopyButton } from './Tools.js'

type Props = { group: Board[]; board: Board; choose: (board: Board) => void }
function title(b: Board) {
  const key = b.id.split('@')[1]
  return key ? (b.source?.variants?.[key]?.title ?? key) : 'Original'
}

export function BoardTree({ group, board, choose }: Props) {
  const active = group.includes(board)
  const [open, setOpen] = useState(active)
  useEffect(() => {
    if (active) setOpen(true)
  }, [active, board])
  const first = group[0]
  if (group.length === 1)
    return (
      <button aria-current={active} onClick={() => choose(first)}>
        <Frame />
        {first.config?.title ?? first.id}
        {active && <Check />}
      </button>
    )
  return (
    <div className="board-group">
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <ChevronDown /> : <ChevronRight />}
        {first.source?.title}
        <small>{group.length}</small>
      </button>
      {open && (
        <div>
          {group.map((item) => (
            <button
              key={item.id}
              aria-current={item === board}
              onClick={() => choose(item)}
            >
              {title(item)}
              {item === board && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Picker({ group, board, choose, label }: { label: string } & Props) {
  return (
    <select
      aria-label={label}
      value={group.indexOf(board)}
      onChange={(e) => {
        choose(group[+e.target.value])
        e.currentTarget.blur()
      }}
    >
      {group.map((b, i) => (
        <option key={b.id} value={i}>
          {title(b)}
        </option>
      ))}
    </select>
  )
}
export function VariantBar({
  group,
  board,
  choose,
  compare,
}: Props & { compare: () => void }) {
  const step = (n: number) =>
    choose(group[(group.indexOf(board) + n + group.length) % group.length])
  return (
    <div className="variant-bar">
      <button title="Previous variant (Shift + ←)" onClick={() => step(-1)}>
        <ChevronLeft />
      </button>
      <Picker label="Variant" {...{ group, board, choose }} />
      <button title="Next variant (Shift + →)" onClick={() => step(1)}>
        <ChevronRight />
      </button>
      <button title="Compare variants" onClick={compare}>
        <Columns2 />
        Compare
      </button>
    </div>
  )
}

function display(value: unknown) {
  try {
    return JSON.stringify(value) ?? String(value)
  } catch {
    return String(value)
  }
}
export function VariantDetails({ board }: { board: Board }) {
  const [file, key] = board.id.split('@')
  const source = board.source!
  const variant = source.variants![key]
  const base = source.props as Record<string, unknown> | undefined
  const changes = Object.entries(variant.props ?? {}).filter(
    ([k, v]) => !Object.is(base?.[k], v),
  )
  const context = [
    `artboards/${file}.tsx · ${board.id} (${title(board)})`,
    `Size: ${board.config!.size.join(' × ')} ${source.unit}`,
    ...changes.map(([k, v]) => `${k}: ${display(base?.[k])} → ${display(v)}`),
    `Modify only the "${key}" variant.`,
  ].join('\n')
  return (
    <section className="variant-details">
      <div className="row">
        Variant <b>{title(board)}</b>
      </div>
      {changes.length > 0 && (
        <details open>
          <summary>Changed props</summary>
          {changes.map(([k, v]) => (
            <div key={k}>
              {k}
              {base && Object.hasOwn(base, k) && <del>{display(base[k])}</del>}
              <ins>{display(v)}</ins>
            </div>
          ))}
        </details>
      )}
      <CopyButton text={context} label="Copy for agent" />
    </section>
  )
}

function Pair({ left, right }: { left: Board; right: Board }) {
  const [zoom, setZoom] = useState(1)
  const panes = useRef<HTMLDivElement>(null)
  return (
    <>
      <div className="pair-zoom">
        <button
          title="Zoom out"
          disabled={zoom <= 1}
          onClick={() => setZoom(zoom / 2)}
        >
          <Minus />
        </button>
        <button title="Fit both" onClick={() => setZoom(1)}>
          {zoom === 1 ? 'Fit' : `${zoom}×`}
        </button>
        <button
          title="Zoom in"
          disabled={zoom >= 8}
          onClick={() => setZoom(zoom * 2)}
        >
          <Plus />
        </button>
      </div>
      <div className="pair" ref={panes}>
        {[left, right].map((item, i) => (
          <div
            className="pane"
            key={i}
            onScroll={(e) => {
              const other = panes.current!.children[1 - i]
              const self = e.currentTarget
              if (other.scrollLeft !== self.scrollLeft)
                other.scrollLeft = self.scrollLeft
              if (other.scrollTop !== self.scrollTop)
                other.scrollTop = self.scrollTop
            }}
          >
            <div style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
              <Thumbnail board={item} />
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

const modes = ['Grid', 'Side by side', 'Slider', 'Difference'] as const
const comparisonKey = 'siebdruck.variantComparison'
function restoreComparison() {
  if (location.pathname.startsWith('/artboard/')) return
  const saved = sessionStorage.getItem(comparisonKey)
  sessionStorage.removeItem(comparisonKey)
  if (!saved) return
  try {
    return JSON.parse(saved) as {
      board: string
      left: string
      right: string
      mode: (typeof modes)[number]
      split: number
      columns: number
    }
  } catch {
    return
  }
}
const restored = restoreComparison()
export const reopenBoard = restored?.board
export function VariantComparison({
  group,
  board,
  choose,
  close,
}: Props & { close: () => void }) {
  const previous = restored?.board === board.id ? restored : undefined
  const [left, setLeft] = useState(
    group.find((b) => b.id === previous?.left) ?? board,
  )
  const [right, setRight] = useState(
    group.find((b) => b.id === previous?.right && b !== left) ??
      group.find((b) => b !== left)!,
  )
  const [mode, setMode] = useState<(typeof modes)[number]>(
    previous?.mode ?? 'Grid',
  )
  const [split, setSplit] = useState(previous?.split ?? 50)
  const [columns, setColumns] = useState(previous?.columns ?? 0)
  useEffect(() => {
    const save = () =>
      sessionStorage.setItem(
        comparisonKey,
        JSON.stringify({
          board: board.id,
          left: left.id,
          right: right.id,
          mode,
          split,
          columns,
        }),
      )
    import.meta.hot?.on('vite:beforeFullReload', save)
    return () => {
      import.meta.hot?.off('vite:beforeFullReload', save)
    }
  }, [board, left, right, mode, split, columns])
  const [w, h] = left.config!.size
  const equal = w === right.config!.size[0] && h === right.config!.size[1]
  const shown =
    !equal && (mode === 'Slider' || mode === 'Difference')
      ? 'Side by side'
      : mode
  const swap = () => {
    setLeft(right)
    setRight(left)
  }
  return (
    <Dialog title={`Compare variants · ${board.source!.title}`} close={close}>
      <div className="formats modes variant-modes">
        {modes.map((m) => (
          <button
            key={m}
            aria-pressed={shown === m}
            disabled={!equal && (m === 'Slider' || m === 'Difference')}
            onClick={() => setMode(m)}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="pair-select">
        <Picker
          group={group}
          board={left}
          label="Left variant"
          choose={(b) => (b === right ? swap() : setLeft(b))}
        />
        <button title="Swap sides" onClick={swap}>
          <ArrowLeftRight />
        </button>
        <Picker
          group={group}
          board={right}
          label="Right variant"
          choose={(b) => (b === left ? swap() : setRight(b))}
        />
      </div>
      {!equal && (
        <p className="size-note">
          Slider and Difference require matching dimensions.
        </p>
      )}
      {shown === 'Grid' ? (
        <>
          <label className="columns">
            Columns
            <select
              value={columns}
              onChange={(e) => setColumns(+e.target.value)}
            >
              <option value={0}>Auto</option>
              {[2, 3, 4].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <div
            className="overview variant-grid"
            style={{
              gridTemplateColumns: columns
                ? `repeat(${columns},minmax(0,1fr))`
                : undefined,
            }}
          >
            {group.map((item) => (
              <button
                key={item.id}
                title={`Open ${title(item)}`}
                onClick={() => choose(item)}
              >
                <Thumbnail board={item} />
                <div className="row">
                  <strong>{title(item)}</strong>
                  <small>{item.config!.size.join(' × ')}</small>
                </div>
              </button>
            ))}
          </div>
        </>
      ) : shown === 'Side by side' ? (
        <Pair left={left} right={right} />
      ) : (
        <>
          <div className="comparison" data-mode={shown}>
            <div
              className="compare-frame variant-layers"
              style={{
                aspectRatio: `${w}/${h}`,
                maxWidth: `${(56 * w) / h}vh`,
              }}
            >
              <Thumbnail board={left} />
              <div
                className="upper"
                style={{
                  clipPath:
                    shown === 'Slider' ? `inset(0 0 0 ${split}%)` : undefined,
                }}
              >
                <Thumbnail board={right} />
              </div>
              {shown === 'Slider' && (
                <Divider split={split} setSplit={setSplit} />
              )}
            </div>
          </div>
          {shown === 'Difference' && <p>Black pixels are unchanged.</p>}
        </>
      )}
    </Dialog>
  )
}
