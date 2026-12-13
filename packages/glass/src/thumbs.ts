import { gesture } from './gesture.js'
import { optics, watchOptics } from './optics.js'

// Bind lazily so dynamic forms don't need a MutationObserver per field.
// The interval rail captures track seeks after focusing the selected end.
const claimed = new WeakSet<Event>()
export function thumbs(root: HTMLElement | Document, quiet: MediaQueryList) {
  const win = (root.ownerDocument ?? root as Document).defaultView!
  let active: ReturnType<typeof gesture> | undefined
  let unwatch: (()=>void) | undefined
  function clear() {
    unwatch?.()
    unwatch = undefined
    active?.destroy()
    active = undefined
  }
  function start(event: Event) {
    const e = event as PointerEvent
    const host = e.target
    if (!e.isPrimary || (e.type === 'pointerdown' && e.button !== 0) || claimed.has(e) || !(host instanceof win.HTMLElement)) return
    const rail = e.type === 'gotpointercapture'
    if (rail ? !host.matches('.fj-interval') : !host.matches(
      '.fj-interval input[type=range],:is(.fj-choice input,input.fj-choice-input)[role=switch]:not(.fj-liquid)'
    )) return
    const input = rail ? host.querySelector('input:focus') : host
    if (!(input instanceof win.HTMLInputElement) || input.matches(':disabled') || input.closest('[aria-disabled=true],[inert]') ||
        !input.closest('[data-fjord-material]')) return
    const {solid, motion} = optics(input)
    if (solid) return
    claimed.add(e)
    clear()
    active = gesture(input,quiet,host)
    active.motion(motion && !quiet.matches)
    active.down(e)
    unwatch = watchOptics(input, () => {
      if (!root.contains(input) || input.matches(':disabled') || input.closest('[aria-disabled=true],[inert]') ||
          !input.closest('[data-fjord-material]') || optics(input).solid) clear()
      else active?.motion(optics(input).motion && !quiet.matches)
    })
  }
  root.addEventListener('pointerdown',start,{passive:true})
  root.addEventListener('gotpointercapture',start)
  quiet.addEventListener('change',clear)
  win.addEventListener('blur',clear)
  return () => {
    clear()
    root.removeEventListener('pointerdown',start)
    root.removeEventListener('gotpointercapture',start)
    quiet.removeEventListener('change',clear)
    win.removeEventListener('blur',clear)
  }
}
