import type { MaterialProps } from './material.js'
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'

export type SplitPaneProps = MaterialProps & {
  /** Accessible name of the primary panel and its separator. */
  label: string
  primary: ReactNode
  secondary: ReactNode
  /** Percent of usable width, 15–85. Zero collapses the primary panel. */
  size?: number
  defaultSize?: number
  onSizeChange?: (percent: number) => void
  className?: string
}

const clamp = (n: number) => Number.isFinite(n) ? Math.min(85, Math.max(15, Math.round(n))) : 30
const direction = (el: HTMLElement) => el.ownerDocument.defaultView?.getComputedStyle(el).direction === 'rtl' ? -1 : 1

export function SplitPane({ material, label, primary, secondary, defaultSize = 30, size, onSizeChange, className }: SplitPaneProps) {
  const key = useId()
  const [local, setLocal] = useState(defaultSize)
  const value = size ?? local
  const width = value === 0 ? 0 : clamp(value)
  const previous = useRef(clamp(defaultSize || 30))
  const drag = useRef<{id: number, x: number, scale: number, start: number} | null>(null)
  const action = (width ? 'Collapse ' : 'Expand ') + label
  useEffect(() => {
    if (width) previous.current = width
  }, [width])

  function change(next: number) {
    if (next === width) return
    if (size === undefined) setLocal(next)
    onSizeChange?.(next)
  }
  function toggle() {
    change(width ? 0 : previous.current)
  }
  const tracks = { '--fj-split-tracks': width + 'fr auto ' + (100 - width) + 'fr' } as CSSProperties
  return <div data-fjord-material={material} className={['fj-split', className].filter(Boolean).join(' ')}>
    <div className="fj-split-layout" style={tracks}>
      <div id={key} role="group" aria-label={label} hidden={!width} className="fj-split-primary">{primary}</div>
      <div className="fj-split-rail fj-pane">
        <button type="button" className="fj-split-toggle" title={action} aria-label={action}
          aria-expanded={!!width} aria-controls={key} onClick={toggle}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="1.5" y="2.5" width="15" height="13" rx="2"/>
            <path d="M7 3v12"/>
            {width > 0 && <path d="M2 3h5v12H2z" fill="currentColor" stroke="none"/>}
          </svg>
          <span>{action}</span>
        </button>
        <div role="separator" tabIndex={0} aria-controls={key} aria-label={label}
          aria-orientation="vertical" aria-valuemin={0} aria-valuemax={85} aria-valuenow={width}
          aria-valuetext={width ? width + '%' : 'Collapsed'}
          title="Drag or use arrow keys to resize. Enter toggles the panel."
          onKeyDown={event => {
            const step = direction(event.currentTarget) * (event.shiftKey ? 10 : 1)
            switch (event.key) {
              case 'ArrowLeft':
              case 'ArrowRight': {
                const delta = event.key === 'ArrowLeft' ? -step : step
                if (width || delta > 0) change(clamp(width + delta))
                break
              }
              case 'Home': change(0); break
              case 'End': change(85); break
              case 'Enter': if (!event.repeat) toggle(); break
              default: return
            }
            event.preventDefault()
          }}
          onPointerDown={event => {
            if (event.button !== 0 || drag.current) return
            const handle = event.currentTarget
            const rail = handle.parentElement!
            const available = rail.parentElement!.clientWidth - rail.offsetWidth
            if (available <= 0) return
            handle.focus({preventScroll:true})
            handle.setPointerCapture(event.pointerId)
            drag.current = {id:event.pointerId, x:event.clientX, scale:direction(handle) * 100 / available, start:width}
          }}
          onPointerMove={event => {
            const pointer = drag.current
            if (!pointer || pointer.id !== event.pointerId) return
            const next = pointer.start + (event.clientX - pointer.x) * pointer.scale
            change(pointer.start === 0 && next <= 0 ? 0 : clamp(next))
          }}
          onPointerCancel={event => {
            if (drag.current?.id === event.pointerId) {
              change(drag.current.start)
              drag.current = null
            }
          }}
          onLostPointerCapture={event => {
            if (drag.current?.id === event.pointerId) drag.current = null
          }}
        />
        <button type="button" aria-label={'Widen ' + label} title={'Widen ' + label}
          aria-disabled={width === 85} onClick={() => change(clamp(width + 5))}>+</button>
        <button type="button" aria-label={'Narrow ' + label} title={'Narrow ' + label}
          aria-disabled={width <= 15} onClick={() => width > 15 && change(clamp(width - 5))}>−</button>
      </div>
      <div className="fj-split-secondary">{secondary}</div>
    </div>
  </div>
}
