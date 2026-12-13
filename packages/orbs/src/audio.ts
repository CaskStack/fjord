export interface OrbAudioOptions {
  /** Visual sensitivity applied to RMS amplitude. Does not change audio volume. */
  gain?: number
}

const bindings = new WeakMap<HTMLElement, () => void>()

/** Release the active binding, if any, when the owning orb is removed. */
export function releaseOrbAudio(element: HTMLElement) {
  bindings.get(element)?.()
}

/** Read a caller-owned analyser without connecting, disconnecting or acquiring audio. */
export function bindOrbAudio(element: HTMLElement, analyser: AnalyserNode, {gain = 2}: OrbAudioOptions = {}) {
  if (!Number.isFinite(gain) || gain < 0) throw new RangeError('Expected a finite, nonnegative gain.')
  const doc = element.ownerDocument
  const view = doc.defaultView
  if (!view?.matchMedia || !view.requestAnimationFrame) throw new Error('An animation-capable window is required.')
  releaseOrbAudio(element)
  const reduced = view.matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active), (prefers-contrast: more)')
  const property = '--fj-amplitude'
  const saved = element.style.getPropertyValue(property)
  const priority = element.style.getPropertyPriority(property)
  let samples = new Float32Array(analyser.fftSize)
  let frame = 0
  let previous = -Infinity
  let envelope = 0
  let visible = true
  let disposed = false

  function restore() {
    if (saved) element.style.setProperty(property, saved, priority)
    else element.style.removeProperty(property)
  }

  const tick = (now: number) => {
    if (disposed || !visible || doc.hidden || reduced.matches) return
    if (now - previous >= 32) {
      previous = now
      if (samples.length !== analyser.fftSize) samples = new Float32Array(analyser.fftSize)
      analyser.getFloatTimeDomainData(samples)
      let power = 0
      for (const sample of samples) power += sample * sample
      const rms = Math.sqrt(power / samples.length)
      const target = Number.isFinite(rms) ? Math.min(1, gain * rms) : 0
      // Faster attack than release keeps syllables responsive while damping jitter.
      envelope += (target - envelope) * (target > envelope ? .7 : .22)
      const next = String(Math.round(envelope * 1000) / 1000)
      if (element.style.getPropertyValue(property) !== next) element.style.setProperty(property, next)
    }
    frame = view.requestAnimationFrame(tick)
  }

  const refresh = () => {
    view.cancelAnimationFrame(frame)
    if (disposed) return
    if (reduced.matches || doc.hidden || !visible) {
      envelope = 0
      previous = -Infinity
      restore()
    } else frame = view.requestAnimationFrame(tick)
  }
  const observer = view.IntersectionObserver && new view.IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  })
  function destroy() {
    if (disposed) return
    disposed = true
    view!.cancelAnimationFrame(frame)
    observer?.disconnect()
    reduced.removeEventListener('change', refresh)
    doc.removeEventListener('visibilitychange', refresh)
    bindings.delete(element)
    restore()
  }
  bindings.set(element, destroy)
  observer?.observe(element)
  doc.addEventListener('visibilitychange', refresh)
  reduced.addEventListener('change', refresh)
  refresh()
  return { destroy }
}
