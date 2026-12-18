import { useEffect, type RefObject } from 'react'

/** Motion may run unless the system or any ancestor (including <html>) asks for less. */
export function motionAllowed(el: Element | null | undefined): boolean {
  if (!el) return false
  const view = el.ownerDocument.defaultView
  if (view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  return !el.closest('[data-fjord-motion=none],[data-fjord-motion=reduced]')
}

export type FjordSoundKind = 'tick' | 'on' | 'off' | 'confirm' | 'cancel'

// [frequency in Hz, start in s, length in s]. Short sine blips, no assets.
const tones: Record<FjordSoundKind, readonly (readonly [number, number, number])[]> = {
  tick: [[1760, 0, .028]],
  on: [[880, 0, .035], [1320, .04, .045]],
  off: [[1320, 0, .035], [880, .04, .045]],
  confirm: [[660, 0, .06], [990, .065, .09]],
  cancel: [[440, 0, .06]],
}
const contexts = new WeakMap<object, AudioContext>()

/**
 * Play a short synthesized UI sound. Silent unless the nearest
 * data-fjord-sound attribute on the target or an ancestor is "on". The audio
 * context is created lazily on the first permitted call, and calls outside a
 * user gesture are ignored where the browser reports activation.
 */
export function playFjordSound(target: Element | null | undefined, kind: FjordSoundKind = 'tick'): boolean {
  const notes = target && tones[kind]
  if (!notes || target.closest('[data-fjord-sound]')?.getAttribute('data-fjord-sound') !== 'on') return false
  const view = target.ownerDocument.defaultView as (Window & { AudioContext?: typeof AudioContext, webkitAudioContext?: typeof AudioContext }) | null
  if (!view) return false
  const activation = (view.navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation
  if (activation && !activation.isActive) return false
  const Context = view.AudioContext ?? view.webkitAudioContext
  if (!Context) return false
  try {
    const audio = contexts.get(view) ?? new Context()
    contexts.set(view, audio)
    if (audio.state === 'suspended') void audio.resume()
    const now = audio.currentTime
    const out = audio.createGain()
    out.gain.value = .08
    out.connect(audio.destination)
    for (const [frequency, start, length] of notes) {
      const tone = audio.createOscillator()
      const envelope = audio.createGain()
      tone.type = 'sine'
      tone.frequency.value = frequency
      envelope.gain.setValueAtTime(.0001, now + start)
      envelope.gain.exponentialRampToValueAtTime(1, now + start + .004)
      envelope.gain.exponentialRampToValueAtTime(.0001, now + start + length)
      tone.connect(envelope).connect(out)
      tone.start(now + start)
      tone.stop(now + start + length + .02)
    }
    return true
  } catch {
    return false
  }
}

/**
 * Pull a range control a few pixels past its ends while a pointer drags
 * beyond them. CSS settles it back on release. Decorative only: the value
 * never leaves its bounds and keyboard input is unaffected.
 */
export function useOverdrag(ref: RefObject<HTMLElement | null>, listenOnParent = false) {
  useEffect(() => {
    const el = ref.current
    const host = listenOnParent ? el?.parentElement : el
    if (!el || !host) return
    let stop: (() => void) | undefined
    function down(event: PointerEvent) {
      if (!el || !event.isPrimary || event.button !== 0 || !motionAllowed(el) ||
        el.closest('[data-disabled]') || host!.matches(':disabled')) return
      stop?.()
      const view = el.ownerDocument.defaultView!
      let pull = 0
      const move = (e: PointerEvent) => {
        if (e.pointerId !== event.pointerId) return
        const box = el.getBoundingClientRect()
        const left = box.left - pull, right = box.right - pull
        const over = e.clientX < left ? e.clientX - left : e.clientX > right ? e.clientX - right : 0
        pull = Math.sign(over) * 10 * (1 - Math.exp(-Math.abs(over) / 60))
        el.setAttribute('data-fj-overdrag', '')
        el.style.setProperty('--fj-overdrag', pull.toFixed(2))
        el.style.setProperty('--fj-overdrag-size', Math.abs(pull).toFixed(2))
      }
      const up = (e: PointerEvent) => { if (e.pointerId === event.pointerId) stop?.() }
      view.addEventListener('pointermove', move)
      view.addEventListener('pointerup', up)
      view.addEventListener('pointercancel', up)
      stop = () => {
        view.removeEventListener('pointermove', move)
        view.removeEventListener('pointerup', up)
        view.removeEventListener('pointercancel', up)
        el.removeAttribute('data-fj-overdrag')
        el.style.removeProperty('--fj-overdrag')
        el.style.removeProperty('--fj-overdrag-size')
        stop = undefined
      }
    }
    host.addEventListener('pointerdown', down)
    return () => {
      host.removeEventListener('pointerdown', down)
      stop?.()
    }
  }, [ref, listenOnParent])
}
