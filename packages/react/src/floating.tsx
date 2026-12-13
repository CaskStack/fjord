import type { MaterialProps } from './material.js';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { mountLiquidGlass } from '../../glass/dist/liquid.js'
import { GlassDock, type GlassDockProps } from './dock.js'
import { GlassButton, GlassIconButton } from './liquid.js'

export type GlassRailProps = GlassDockProps

/** Native destination links, stacked on desktop and wrapped on small screens. */
export function GlassRail({className = '', ...props}: GlassRailProps) {
  return <GlassDock {...props} className={('fj-glass-rail ' + className).trim()} />
}

export type GlassFloatingPanelProps = MaterialProps & {
  label: string
  trigger: ReactNode
  children: ReactNode
  align?: 'start' | 'end'
  className?: string
  onOpenChange?: (open: boolean) => void
}

/** Non-modal, with an inline fallback when the browser lacks the Popover API. */
export function GlassFloatingPanel({
  material, label, trigger, children, className = '', align = 'start', onOpenChange,
}: GlassFloatingPanelProps) {
  const id = useId()
  const anchor = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const active = useRef(false)
  const notify = useRef(onOpenChange)
  useLayoutEffect(() => { notify.current = onOpenChange }, [onOpenChange])

  function change(next: boolean, restore = false) {
    if (active.current === next) return
    active.current = next
    setOpen(next)
    if (restore) anchor.current?.focus({preventScroll:true})
    notify.current?.(next)
  }

  useLayoutEffect(() => {
    if (!open || !panel.current || !anchor.current) return
    const box = panel.current
    const button = anchor.current
    const doc = button.ownerDocument
    const view = doc.defaultView!
    const root = doc.documentElement
    if (typeof box.showPopover === 'function' && typeof box.hidePopover === 'function') {
      box.setAttribute('popover', 'manual')
      try { box.showPopover() }
      catch { box.removeAttribute('popover') }
    }

    function place() {
      if (!button.getClientRects().length) {
        change(false)
        return
      }
      const rect = button.getBoundingClientRect()
      const rtl = view.getComputedStyle(button).direction === 'rtl'
      const gap = 8
      const x = (align === 'end') !== rtl ? rect.right - box.offsetWidth : rect.left
      const below = root.clientHeight - rect.bottom - 2 * gap
      const above = rect.top - 2 * gap
      const y = below >= box.offsetHeight || below >= above
        ? rect.bottom + gap : rect.top - gap - box.offsetHeight
      box.style.left = Math.max(gap, Math.min(x, root.clientWidth - box.offsetWidth - gap)) + 'px'
      box.style.top = Math.max(gap, Math.min(y, root.clientHeight - box.offsetHeight - gap)) + 'px'
    }
    function outside(event: Event) {
      const path = event.composedPath()
      if (!path.includes(box) && !path.includes(button)) change(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault()
        change(false, true)
      }
    }

    let observer: ResizeObserver | undefined
    if (box.hasAttribute('popover')) {
      place()
      view.addEventListener('resize', place)
      view.addEventListener('scroll', place, true)
      if (view.ResizeObserver) {
        observer = new view.ResizeObserver(place)
        observer.observe(box)
        observer.observe(button)
      }
    }
    const glass = mountLiquidGlass(box)
    box.focus({preventScroll:box.hasAttribute('popover')})
    doc.addEventListener('pointerdown', outside, true)
    doc.addEventListener('focusin', outside, true)
    doc.addEventListener('keydown', escape)
    return () => {
      glass.destroy()
      observer?.disconnect()
      view.removeEventListener('resize', place)
      view.removeEventListener('scroll', place, true)
      doc.removeEventListener('pointerdown', outside, true)
      doc.removeEventListener('focusin', outside, true)
      doc.removeEventListener('keydown', escape)
      if (box.hasAttribute('popover')) {
        if (box.isConnected && box.matches(':popover-open')) box.hidePopover()
        box.removeAttribute('popover')
      }
    }
  }, [open, align])

  return <>
    <GlassButton material={material} ref={anchor} aria-haspopup="dialog" aria-expanded={open} aria-controls={id}
      onClick={() => change(!open, open)}>{trigger}</GlassButton>
    <div data-fjord-material={material} ref={panel} id={id} role="dialog" aria-labelledby={id+'-title'} tabIndex={-1}
      onKeyDown={event => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          event.stopPropagation()
          change(false, true)
        }
      }}
      hidden={!open} className={('fj-liquid fj-glass-panel ' + className).trim()}>
      <div className="fj-glass-panel-heading">
        <strong id={id+'-title'}>{label}</strong>
        <GlassIconButton aria-label="Close" onClick={() => change(false,true)}><span aria-hidden="true">×</span></GlassIconButton>
      </div>
      {children}
    </div>
  </>
}
