import {
  useEffect, useId, useImperativeHandle, useRef, useState,
  type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent,
} from 'react'
import type { MaterialProps } from './material.js'
import { playFjordSound } from './feel.js'

export { playFjordSound, type FjordSoundKind } from './feel.js'

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')
const isActivation = (key: string) => key === 'Enter' || key === ' '
const isRtl = (el: Element) => el.ownerDocument.defaultView?.getComputedStyle(el).direction === 'rtl'
  || el.closest('[dir]')?.getAttribute('dir') === 'rtl'

export type HoldButtonProps = MaterialProps & Omit<ComponentPropsWithRef<'button'>, 'type' | 'onClick'> & {
  /** Runs once the press has been held for holdMs. */
  onConfirm: () => void
  /** How long to hold, in milliseconds. 0 turns it into an ordinary button. Defaults to 1000. */
  holdMs?: number
  variant?: 'primary' | 'secondary'
  tone?: 'neutral' | 'danger'
  /** Instructions linked with aria-describedby. */
  hint?: string
  /** Announced once confirmed. */
  confirmedLabel?: string
}

type HoldPhase = 'idle' | 'holding' | 'armed' | 'done'

/**
 * Press and hold to confirm. Pointer, Enter and Space all hold. A click that
 * arrives without a press (from assistive technology) arms the button and a
 * second activation confirms, so holding is never the only way.
 */
export function HoldButton({
  material, variant = 'primary', tone = 'neutral', onConfirm, holdMs = 1000, hint = 'Press and hold to confirm',
  confirmedLabel = 'Confirmed', className, children, disabled, style, ref,
  onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, onKeyDown, onKeyUp, onBlur, onContextMenu, ...props
}: HoldButtonProps) {
  const node = useRef<HTMLButtonElement>(null)
  useImperativeHandle(ref, () => node.current!, [])
  const hintId = useId()
  const ms = Number.isFinite(holdMs) ? Math.max(0, holdMs) : 1000
  const [phase, setPhaseState] = useState<HoldPhase>('idle')
  const [status, setStatus] = useState('')
  const current = useRef<HoldPhase>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  // When a pointer or key press last ended. The click that follows belongs to it.
  const pressed = useRef(0)
  const latest = useRef(onConfirm)
  latest.current = onConfirm
  const off = useRef(disabled)
  off.current = disabled
  // Ends a confirming press that is released off the button, or after focus moved.
  const after = useRef<() => void>(undefined)
  useEffect(() => () => { clearTimeout(timer.current); after.current?.() }, [])
  // Disabling the button mid-hold cancels the hold: it no longer gets the release.
  useEffect(() => {
    if (disabled && current.current === 'holding') {
      clearTimeout(timer.current)
      setPhase('idle')
      setStatus('Not confirmed.')
    }
  }, [disabled])

  // Without motion the fill steps through quarters instead of sliding.
  function steps() {
    const el = node.current
    if (!el) return
    el.style.setProperty('--fj-hold-progress', '0%')
    for (let i = 1; i < 4; i++) {
      const t = setTimeout(() => {
        if (current.current === 'holding') el.style.setProperty('--fj-hold-progress', i * 25 + '%')
      }, ms * i / 4)
      stepTimers.current.push(t)
    }
  }
  const stepTimers = useRef<ReturnType<typeof setTimeout>[]>([])
  function clearSteps() {
    stepTimers.current.forEach(clearTimeout)
    stepTimers.current = []
    node.current?.style.removeProperty('--fj-hold-progress')
  }
  useEffect(() => () => stepTimers.current.forEach(clearTimeout), [])

  function setPhase(next: HoldPhase) {
    current.current = next
    if (next !== 'holding') clearSteps()
    setPhaseState(next)
  }
  function confirm(held = false) {
    clearTimeout(timer.current)
    if (off.current) return
    setPhase('done')
    if (held) {
      const doc = node.current?.ownerDocument
      after.current?.()
      if (doc) {
        const end = (e: Event) => {
          if (e.type === 'keyup' && !isActivation((e as globalThis.KeyboardEvent).key)) return
          after.current?.()
          if (current.current === 'done') setPhase('idle')
        }
        const types = ['pointerup', 'pointercancel', 'keyup'] as const
        types.forEach(t => doc.addEventListener(t, end, true))
        after.current = () => {
          types.forEach(t => doc.removeEventListener(t, end, true))
          after.current = undefined
        }
      }
    }
    setStatus(confirmedLabel)
    playFjordSound(node.current, 'confirm')
    latest.current()
  }
  function start() {
    if (disabled || current.current === 'holding') return
    clearTimeout(timer.current)
    setPhase('holding')
    setStatus('Keep holding')
    playFjordSound(node.current, 'tick')
    steps()
    timer.current = setTimeout(() => confirm(true), ms)
  }
  function release() {
    pressed.current = Date.now()
    if (current.current === 'holding') {
      clearTimeout(timer.current)
      setPhase('idle')
      setStatus('Released early. Not confirmed.')
      playFjordSound(node.current, 'cancel')
    } else if (current.current === 'done') setPhase('idle')
  }

  const hold = ms > 0
  return <>
    <button {...props} ref={node} type="button" disabled={disabled}
      data-fjord-material={material} data-variant={variant} data-tone={tone} data-state={phase}
      className={cx('fj-button fj-hold', className)}
      aria-describedby={cx(props['aria-describedby'], hint && hintId) || undefined}
      style={{ ...style, '--fj-hold-time': ms + 'ms' } as CSSProperties}
      onPointerDown={e => {
        onPointerDown?.(e)
        if (!hold || e.defaultPrevented || !e.isPrimary || e.button !== 0) return
        pressed.current = Date.now()
        start()
      }}
      onPointerUp={e => { onPointerUp?.(e); if (hold) release() }}
      onPointerLeave={e => { onPointerLeave?.(e); if (hold && current.current === 'holding') release() }}
      onPointerCancel={e => { onPointerCancel?.(e); if (hold) release() }}
      onContextMenu={e => { onContextMenu?.(e); if (current.current === 'holding') e.preventDefault() }}
      onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(e)
        if (!hold || e.defaultPrevented || !isActivation(e.key)) return
        e.preventDefault()
        if (e.repeat) return
        pressed.current = Date.now()
        start()
      }}
      onKeyUp={e => {
        onKeyUp?.(e)
        if (!hold || !isActivation(e.key)) return
        e.preventDefault()
        release()
      }}
      onBlur={e => {
        onBlur?.(e)
        if (current.current === 'holding') release()
        if (current.current === 'armed') { setPhase('idle'); setStatus('') }
      }}
      onClick={() => {
        if (disabled) return
        if (!hold) return confirm()
        if (Date.now() - pressed.current < 1000) {
          pressed.current = 0
          return
        }
        // A click with no press before it: confirm on the second activation.
        if (current.current === 'armed') return confirm()
        setPhase('armed')
        setStatus('Activate again to confirm')
      }}>
      <span className="fj-hold-fill" aria-hidden="true" />
      <span className="fj-hold-label">{children}</span>
    </button>
    {hint && <span id={hintId} className="fj-micro-sr">{hint}</span>}
    <span role="status" className="fj-micro-sr">{status}</span>
  </>
}

export type SlideToConfirmProps = MaterialProps & Omit<ComponentPropsWithRef<'div'>, 'children' | 'onChange'> & {
  /** Names the slider and shows on the track. */
  label: string
  onConfirm: () => void
  /** Shown and announced once confirmed. */
  confirmedLabel?: string
  /** Keyboard and gesture instructions linked with aria-describedby. */
  hint?: string
  disabled?: boolean
}

const step = .25

/**
 * Drag the thumb to the end of the track to confirm. Arrow keys, Page Up and
 * Page Down move it in steps, End or Enter confirm at once and Escape resets.
 */
export function SlideToConfirm({
  material, label, onConfirm, confirmedLabel = 'Confirmed', hint = 'Slide to the end, or press Enter, to confirm',
  disabled, className, style, ...props
}: SlideToConfirmProps) {
  const hintId = useId()
  const [progress, setProgressState] = useState(0)
  const [mode, setMode] = useState<'idle' | 'dragging' | 'settling' | 'done'>('idle')
  const [status, setStatus] = useState('')
  const value = useRef(0)
  const thumb = useRef<HTMLSpanElement>(null)
  const drag = useRef<{ id: number, x: number, from: number, span: number, dir: number } | null>(null)
  const done = mode === 'done'

  function setProgress(n: number) {
    value.current = n
    setProgressState(n)
  }
  function finish() {
    drag.current = null
    setProgress(1)
    setMode('done')
    setStatus(confirmedLabel)
    playFjordSound(thumb.current, 'confirm')
    onConfirm()
  }
  function moveTo(n: number) {
    if (disabled || done) return
    const next = Math.min(1, Math.max(0, n))
    if (next >= 1) return finish()
    if (next !== value.current) playFjordSound(thumb.current, 'tick')
    setMode('idle')
    setProgress(next)
  }
  // Only a deliberate release confirms. A cancelled gesture springs back.
  function settle(release: boolean) {
    if (!drag.current) return
    drag.current = null
    if (release && !disabled && value.current >= .9) return finish()
    setMode('settling')
    setProgress(0)
  }

  useEffect(() => {
    if (disabled) settle(false)
  }, [disabled])

  const percent = Math.round(progress * 100)
  return <div {...props} data-fjord-material={material} className={cx('fj-slide', className)}
    data-state={mode} data-disabled={disabled || undefined}
    style={{ ...style, '--fj-slide-progress': progress } as CSSProperties}>
    <span className="fj-slide-fill" aria-hidden="true" />
    <span className="fj-slide-text" aria-hidden="true">{done ? confirmedLabel : label}</span>
    <span ref={thumb} role="slider" className="fj-slide-thumb" tabIndex={disabled ? -1 : 0}
      aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
      aria-valuetext={done ? confirmedLabel : percent + '%'} aria-disabled={disabled || undefined}
      aria-describedby={hint ? hintId : undefined}
      onPointerDown={e => {
        if (disabled || done || !e.isPrimary || e.button !== 0) return
        e.preventDefault()
        const el = e.currentTarget
        el.focus({ preventScroll: true })
        el.setPointerCapture(e.pointerId)
        const track = el.parentElement!.getBoundingClientRect()
        const rtl = isRtl(el)
        drag.current = { id: e.pointerId, x: e.clientX, from: value.current,
          span: Math.max(1, track.width - el.offsetWidth - 8), dir: rtl ? -1 : 1 }
        setMode('dragging')
      }}
      onPointerMove={e => {
        const d = drag.current
        if (disabled || !d || d.id !== e.pointerId) return
        setProgress(Math.min(1, Math.max(0, d.from + d.dir * (e.clientX - d.x) / d.span)))
      }}
      onPointerUp={e => { if (drag.current?.id === e.pointerId) settle(true) }}
      onPointerCancel={e => { if (drag.current?.id === e.pointerId) settle(false) }}
      onLostPointerCapture={e => { if (drag.current?.id === e.pointerId) settle(false) }}
      onKeyDown={e => {
        if (disabled || done) return
        const rtl = isRtl(e.currentTarget)
        const forward = rtl ? 'ArrowLeft' : 'ArrowRight', back = rtl ? 'ArrowRight' : 'ArrowLeft'
        const now = value.current
        let next: number
        switch (e.key) {
          case forward: case 'ArrowUp': next = now + step; break
          case back: case 'ArrowDown': next = now - step; break
          case 'PageUp': next = now + 2 * step; break
          case 'PageDown': next = now - 2 * step; break
          case 'Home': case 'Escape': next = 0; break
          case 'End': case 'Enter': next = 1; break
          default: return
        }
        // Nothing to reset: leave Escape to an enclosing dialog or popover.
        if (e.key === 'Escape' && drag.current) {
          e.preventDefault()
          settle(false)
          return
        }
        if (e.key === 'Escape' && now === 0) return
        e.preventDefault()
        moveTo(next)
      }}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
        <path d={done ? 'M3 8.5 6.5 12 13 4.5' : 'M6 3.5 10.5 8 6 12.5'} fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
    {hint && <span id={hintId} className="fj-micro-sr">{hint}</span>}
    <span role="status" className="fj-micro-sr">{status}</span>
  </div>
}

export type RollingNumberProps = Omit<ComponentPropsWithRef<'span'>, 'children'> & {
  value: number
  /** Intl.NumberFormat options, such as currency or fraction digits. */
  format?: Intl.NumberFormatOptions
  locales?: string | string[]
  /** Announce new values politely (default) or not at all. */
  live?: 'polite' | 'off'
}

const digits = '0123456789'.split('')

/**
 * A number whose digits roll to each new value. Screen readers get the plain
 * formatted value. Without motion the digits swap at once.
 */
export function RollingNumber({ value, format, locales, live = 'polite', className, ...props }: RollingNumberProps) {
  let text: string
  try {
    text = new Intl.NumberFormat(locales, format).format(value)
  } catch {
    text = String(value)
  }
  const chars = Array.from(text)
  return <span {...props} className={cx('fj-rolling', className)}>
    <span className="fj-micro-sr" aria-live={live} aria-atomic="true">{text}</span>
    <span className="fj-rolling-digits" aria-hidden="true">
      {chars.map((char, i) => {
        // Key columns from the end so units stay units when the length changes.
        const place = chars.length - i
        return digits.includes(char)
          ? <span key={'d' + place} className="fj-roll" style={{ '--fj-digit': char } as CSSProperties}>
              <span>{digits.map(d => <span key={d}>{d}</span>)}</span>
            </span>
          : <span key={'s' + place + char} className="fj-roll-mark">{char}</span>
      })}
    </span>
  </span>
}
