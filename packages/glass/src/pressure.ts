// Animate only the active button. The resting box stays the reference for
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
    if (!button || !root.contains(button) || button.matches(':disabled,[aria-disabled=true]')) return
    const finish = button.closest('[data-fjord-material]')?.getAttribute('data-fjord-material')
    const motion = button.closest('[data-fjord-motion]')?.getAttribute('data-fjord-motion')
    if ((!bend && !finish) || finish==='solid' || motion==='none' ||
        button.closest('[data-fjord-preset]')?.getAttribute('data-fjord-preset')==='contrast') return
    const gain = Math.max(0,Math.min(1,Number(win.getComputedStyle(button).getPropertyValue('--fj-glass-elasticity').trim() || .78)))
    if (!gain) return
    handled.add(e)
    stop?.()
    const box = button.getBoundingClientRect()
    const style = button.style
    button.setAttribute('data-fj-pulling','')
    const damping = motion==='spring' ? 15 : 22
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
      const [x,y,p] = error < .005 ? target : pos
      frame = error < .005 ? 0 : win.requestAnimationFrame(tick)
      if ((!frame && !target[2]) || !button!.isConnected) return clear()
      const strain = (Math.abs(x)-Math.abs(y))*.006
      style.setProperty('--fj-pull',x+'px '+y+'px')
      style.setProperty('--fj-tilt',x*.26+'deg')
      style.setProperty('--fj-squish',(1+.07*p+strain)+' '+(1-.038*p-strain*.7))
      style.setProperty('--fj-gather',String(Math.max(.24,1-.62*p/gain+Math.hypot(x,y)*.05)))
      bend?.(1+.25*p)
    }
    function wake() {
      if (frame) return
      last=win.performance.now()
      frame=win.requestAnimationFrame(tick)
    }
    function move(point: PointerEvent) {
      if (point.pointerId!==e.pointerId) return
      const force = .5 + (point.pressure || .5)
      target[2]=force*gain
      target[0]=gain*14*Math.tanh((point.clientX-e.clientX+(e.clientX-box.left-box.width/2)*.2)/42)
      target[1]=gain*10*Math.tanh((point.clientY-e.clientY+(e.clientY-box.top-box.height/2)*.25)/30)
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
      win.removeEventListener('pointermove',move,true)
      target.fill(0)
      wake()
    }
    function clear() {
      detach()
      win.cancelAnimationFrame(frame)
      for(const key of ['pull','tilt','squish','gather']) style.removeProperty('--fj-'+key)
      button!.removeAttribute('data-fj-pulling')
      bend?.(1)
      stop=undefined
    }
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
