import { fusion } from './fusion.js'
import { allowsMotion, motionMode } from './motion.js'
import { watchOptics } from './optics.js'

// Only individual press targets move. Keep rows, editable surfaces and
// drag handles stable while adjacent controls react to the pointer.
export const presses = [
  'button:is(.fj-button,.fj-liquid,.fj-choice-clear,.fj-split-toggle)',
  ':is(.fj-tabs,.fj-liquid-tabs)>[role=tablist]>button',
  ':is(.fj-toolbar,.fj-editor [role=toolbar],.fj-cal-period,.fj-cal-days,.fj-cal-actions,.fj-tokens,.fj-dashboard-tools,.fj-dashboard-bar,.fj-glass-toast,.fj-liquid-group,.fj-kanban-move,.fj-split-rail,.fj-upload li)>button',
  '.fj-notifications button,.fj-table-tools button.fj-table-action',
  ':is(.fj-glass-dock,.fj-navbar)>a[href],a.fj-button[href],.fj-menu>summary',
  ':is(.fj-segments,.fj-glass-radios)>label,.fj-glass-radios>label>.fj-liquid-badge',
  'input:is(.fj-choice input,.fj-choice-input,.fj-liquid):is([type=checkbox],[type=radio]):not([role=switch])',
].join(',')

export function enabled(control: HTMLElement, mounted = false) {
  const material = control.closest('[data-fjord-material]')?.getAttribute('data-fjord-material')
  return (mounted || !!material) && material !== 'solid' &&
    allowsMotion(control) &&
    control.closest('[data-fjord-preset]')?.getAttribute('data-fjord-preset') !== 'contrast' &&
    !control.matches(':disabled,[draggable=true]') &&
    !control.closest('[aria-disabled=true],[inert],[data-dragging=true]') &&
    !(control.matches('label,.fj-liquid-badge') && control.querySelector(':disabled'))
}

// Animate only the active control. The resting box stays the reference for
// pointer coordinates so the moving lens cannot feed back into its own pull.
const handled = new WeakSet<Event>()
export function pressure(root: HTMLElement | Document, selector: string, bend?: (amount:number)=>void) {
  const win = (root.ownerDocument ?? root as Document).defaultView!
  const quiet = win.matchMedia('(prefers-reduced-motion:reduce),(prefers-reduced-transparency:reduce),(prefers-contrast:more),(forced-colors:active)')
  let stop: (()=>void) | undefined

  function begin(event: Event) {
    const e = event as PointerEvent
    if (handled.has(e) || !e.isPrimary || e.button || quiet.matches || !(e.target instanceof win.Element)) return
    const button = e.target.closest<HTMLElement>(selector)
    if (!button || !root.contains(button) || !enabled(button,!!bend)) return
    const motion = motionMode(button)
    const gain = Math.max(0,Math.min(1,Number(win.getComputedStyle(button).getPropertyValue('--fj-glass-elasticity').trim() || .78)))
    if (!gain) return
    handled.add(e)
    stop?.()
    const box = button.getBoundingClientRect()
    // Small checkboxes and day cells should stay beneath the finger.
    // Rail labels anchor the sliding selection. Keep its pressure response
    // within the rail padding, even for long labels or an outward pull.
    const onRail = button.matches('[role=tablist]>button,.fj-glass-dock>a,.fj-liquid-group>:is(label,button),.fj-cal-actions>button[aria-pressed]')
    const reach = onRail ? 1.5 : Math.min(14,box.width*.16)
    const rise = onRail ? 0 : Math.min(10,box.height*.22)
    const join = fusion(button, el=>enabled(el,!!bend))
    const style = button.style
    button.setAttribute('data-fj-pulling','')
    const liquid = motion === 'liquid'
    const damping = liquid ? 13 : motion==='spring' ? 15 : 22
    const pos = [0,0,0], velocity = [0,0,0], target = [0,0,0]
    let frame = 0, last = 0
    function tick() {
      // A delayed frame can carry a timestamp older than the press.
      // Catch up in stable steps of at most eight milliseconds.
      const now = win.performance.now()
      const elapsed = Math.min(.25, (now-last)/1000)
      const steps = Math.max(4, Math.ceil(elapsed*125))
      const dt = elapsed/steps
      last = now
      let error = 0
      for (let i=0;i<3;i++) {
        for(let n=0;n<steps;n++) {
          velocity[i] += ((target[i]-pos[i])*620 - damping*velocity[i])*dt
          pos[i] += velocity[i]*dt
        }
        error += Math.abs(pos[i]-target[i])+Math.abs(velocity[i])/25
      }
      const [x,y,force] = error < .005 ? target : pos
      // Keep pulls and joins responsive while easing mouse compression.
      const p = e.pointerType==='mouse' && liquid ? force*.48 : force
      frame = error < .005 ? 0 : win.requestAnimationFrame(tick)
      if ((!frame && !target[2]) || !button!.isConnected) return clear()
      // In liquid mode, stretch along the pull and conserve more height
      // on the rebound. Keep neighboring targets and anchored rails fixed.
      const strain = (Math.abs(x)-Math.abs(y))*(liquid ? .011 : .006)
      // Cap growth at three pixels per edge so wide actions can pull apart.
      const stretch = 1+Math.min(join ? 6/box.width : Infinity,(liquid ? .1 : .07)*p+strain)
      join?.draw(x,y,stretch,force)
      style.setProperty('--fj-pull',x+'px '+y+'px')
      style.setProperty('--fj-tilt',(onRail ? 0 : x*.26)+'deg')
      style.setProperty('--fj-squish',onRail ? '1 '+(1-.05*p) : stretch+' '+(1-.038*p-strain*.7))
      // A tilted lens shifts its broad shadow away from the raised edge.
      if (!onRail) style.setProperty('--fj-cast-x', (2-.32*x)+'px')
      style.setProperty('--fj-gather',String(Math.max(.24,1-.62*force/gain+Math.hypot(x,y)*.05)))
      bend?.(1+(liquid ? .45 : .25)*p)
    }
    function wake() {
      if (frame) return
      last=win.performance.now()
      frame=win.requestAnimationFrame(tick)
    }
    function move(point: PointerEvent) {
      if (point.pointerId!==e.pointerId) return
      // Keep touch light on the rim rather than obscuring the label.
      if (point.pointerType==='touch' && box.width) {
        style.setProperty('--fj-pointer-x', Math.max(0,Math.min(100,(point.clientX-box.left)*100/box.width))+'%')
      }
      const force = .5 + (point.pressure || .5)
      target[2]=force*gain
      target[0]=gain*reach*Math.tanh((point.clientX-e.clientX+(e.clientX-box.left-box.width/2)*.2)/42)
      target[1]=gain*rise*Math.tanh((point.clientY-e.clientY+(e.clientY-box.top-box.height/2)*.25)/30)
      wake()
    }
    function detach() {
      win.removeEventListener('pointermove',move,true)
      win.removeEventListener('pointerup',release,true)
      win.removeEventListener('pointercancel',release,true)
      win.removeEventListener('blur',clear)
      quiet.removeEventListener('change',clear)
    }
    function release(point:PointerEvent) {
      if (point.pointerId!==e.pointerId) return
      // A cancelled press may hand off to scrolling with no more animation frames.
      if (point.type === "pointercancel") return clear()
      win.removeEventListener('pointermove',move,true)
      // Even a tap shorter than one frame should displace the lens.
      if (liquid) velocity[2] = pos[2] < .4 ? 16*gain : -9*gain
      target.fill(0)
      wake()
    }
    function clear() {
      join?.stop()
      unwatch()
      detach()
      win.cancelAnimationFrame(frame)
      for(const key of ['pull','tilt','squish','gather','cast-x']) style.removeProperty('--fj-'+key)
      if (e.pointerType==='touch') style.removeProperty('--fj-pointer-x')
      button!.removeAttribute('data-fj-pulling')
      bend?.(1)
      stop=undefined
    }
    const unwatch = watchOptics(button, () => {
      if (!root.contains(button) || !enabled(button,!!bend) ||
          motion !== motionMode(button)) clear()
    })
    stop=clear
    win.addEventListener('pointermove',move,{capture:true,passive:true})
    win.addEventListener('pointerup',release,true)
    win.addEventListener('pointercancel',release,true)
    win.addEventListener('blur',clear)
    quiet.addEventListener('change',clear)
    velocity[2]=9*gain
    move(e)
  }
  root.addEventListener('pointerdown',begin,{passive:true})
  return () => { stop?.(); root.removeEventListener('pointerdown',begin) }
}
