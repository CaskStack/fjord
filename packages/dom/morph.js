// Animate the real surface. Native focus, form state and the top layer stay
// with the browser. Only paint survives dismissal, never an interactive copy.
const flights = new WeakMap()
const quiet = '(prefers-reduced-motion:reduce),(prefers-reduced-transparency:reduce),(forced-colors:active),(prefers-contrast:more)'
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v))
const px = n => n+'px'
const mix = (a,b,t) => a+(b-a)*t
const ns = 'http://www.w3.org/2000/svg'
let serial = 0
let field

// A normalized rounded shoulder, shared across flights. The two channels
// encode the outward normal, falling to neutral in the reading area.
function lens(panel, strength) {
  const doc = panel.ownerDocument
  if (!strength || !doc.defaultView.CSS?.supports('backdrop-filter','url("#lens")')) return
  if (!field) {
    const map = doc.createElement('canvas')
    map.width = map.height = 96
    try {
      const ctx = map.getContext('2d')
      const pixels = ctx.createImageData(96,96)
      for (let y=0; y<96; y++) for (let x=0; x<96; x++) {
        const u=x-47.5, v=y-47.5
        const dx=Math.max(0,Math.abs(u)-31), dy=Math.max(0,Math.abs(v)-31)
        const r=Math.min(1,Math.hypot(dx,dy)/17)
        const i=(y*96+x)*4
        pixels.data[i]=128-Math.sign(u)*dx*r*7
        pixels.data[i+1]=128-Math.sign(v)*dy*r*7
        pixels.data[i+3]=255
      }
      ctx.putImageData(pixels,0,0)
      field=map.toDataURL()
    } catch { return }
  }
  const make = (tag,attrs) => {
    const node=doc.createElementNS(ns,tag)
    for(const key in attrs) node.setAttribute(key,attrs[key])
    return node
  }
  const svg=make('svg',{'aria-hidden':true,width:0,height:0,style:'position:absolute;pointer-events:none'})
  let id
  do { id='fj-flight-'+ ++serial } while (doc.getElementById(id))
  const filter=make('filter',{id,'color-interpolation-filters':'sRGB',x:0,y:0,width:'100%',height:'100%'})
  const bend=make('feDisplacementMap',{in:'SourceGraphic',in2:'normal',xChannelSelector:'R',yChannelSelector:'G',scale:0})
  filter.append(make('feImage',{href:field,preserveAspectRatio:'none',result:'normal'}),bend)
  svg.append(filter)
  doc.body.append(svg)
  const styled=panel.hasAttribute('style')
  panel.style.setProperty('--fj-flight','url("#'+id+'")')
  return {
    draw(t) { bend.setAttribute('scale',String(strength*Math.sin(Math.PI*t)**2)) },
    stop() {
      panel.style.removeProperty('--fj-flight')
      if (!styled && panel.getAttribute('style')==='') panel.removeAttribute('style')
      svg.remove()
    },
  }
}

// A short meniscus joins the two facing edges until the panel clears the
// trigger. Keep the bridge outside the content and the accessibility tree.
function bridge(doc,source,target,back,time) {
  const top=Math.min(source.bottom,target.bottom)
  const gap=Math.max(source.top,target.top)-top
  const left=Math.max(source.left,target.left), right=Math.min(source.right,target.right)
  const w=Math.min(100,(right-left)*.8), h=gap+8
  if (gap<1 || gap>32 || w<18) return
  const neck=doc.createElement('div')
  neck.setAttribute('aria-hidden','true')
  neck.style.cssText='opacity:0;position:fixed;pointer-events:none;z-index:2147483646;backdrop-filter:blur(4px) saturate(1.5);background:linear-gradient(110deg,#ffffff70,#ffffff18 40%,#ffffff4a)'
  Object.assign(neck.style,{left:px((left+right-w)/2),top:px(top-4),width:px(w),height:px(h)})
  function curve(t) {
    const a=w*t, b=w-a
    return 'path("M0 0 H'+w+' C'+b+' 0 '+b+' '+h+' '+w+' '+h+' H0 C'+a+' '+h+' '+a+' 0 0 0Z")'
  }
  doc.body.append(neck)
  neck.animate([{clipPath:curve(.08),opacity:0},{clipPath:curve(.18),opacity:.95,offset:.18},{clipPath:curve(.65),opacity:0}],{
    duration:time*.23,delay:time*(back ? .42 : .23),direction:back ? 'reverse':'normal'
  })
  return neck
}

function allowed(el) {
  const mode=el.closest('[data-fjord-motion]')?.getAttribute('data-fjord-motion')
  return (!mode || mode==='liquid') &&
    el.closest('[data-fjord-material]')?.getAttribute('data-fjord-material')!=='solid' &&
    !el.closest('[data-fjord-preset=contrast]')
}

export function stopMorph(panel) {
  flights.get(panel)?.stop()
}

export function morph(panel,button,point) {
  const doc=panel.ownerDocument, win=doc.defaultView
  const old=flights.get(panel)
  const interrupted=old?.rect()
  old?.stop()
  if (!panel.animate || !win?.matchMedia || !allowed(panel)) return
  const media=win.matchMedia(quiet)
  if (media.matches) return
  const details=panel.parentElement?.matches('details.fj-menu') ? panel.parentElement : null
  const owner=details || panel
  const modal=panel.localName==='dialog'
  const tip=panel.getAttribute('role')==='tooltip'
  const style=win.getComputedStyle(panel)
  if (!style.getPropertyValue('--fj-can-morph').trim()) return
  const speed=style.getPropertyValue('--fj-glass-speed').trim()
  const ms=parseFloat(speed)*(speed.endsWith('ms')?1:1000)
  if (ms===0) return
  const duration=ms>0 ? clamp(ms,80,1200) : tip ? 210 : modal ? 490 : 440
  const exit=Math.min(300,duration*.64)
  let frame,animation,optic,neck
  const effects=[]
  const observer=new win.MutationObserver(()=>{
    if (details ? !details.open : modal ? !panel.open : panel.hidden) close()
  })
  function clear() {
    win.cancelAnimationFrame(frame)
    media.removeEventListener('change',stop)
    neck?.remove()
    optic?.stop()
    optic=undefined
    for (const effect of effects) effect.cancel()
    effects.length=0
    animation=undefined
  }
  function stop() {
    observer.disconnect()
    clear()
    panel.removeAttribute('data-fj-morph')
    flights.delete(panel)
  }
  function close() {
    observer.disconnect()
    if (!panel.isConnected || !allowed(panel) || media.matches) return stop()
    const current=rect()
    // A quick dismissal must not flash previously unrevealed rows.
    current.rows=Array.from(panel.children).slice(0,16).map(el=>win.getComputedStyle(el).opacity)
    clear()
    play(true,current)
  }
  function play(back,from) {
    media.addEventListener('change',stop)
    const target=panel.getBoundingClientRect()
    const {width:w,height:h}=target
    if (!w || !h) return stop()
    const trigger=button?.isConnected && button!==doc.body && !panel.contains(button) && button.getBoundingClientRect()
    const anchored=trigger && trigger.width && trigger.height && trigger.right>0 && trigger.bottom>0 &&
      trigger.left<win.innerWidth && trigger.top<win.innerHeight
    const cx=target.left+w/2, cy=target.top+h/2
    const x=anchored ? trigger.left+(point?.x ?? trigger.width/2) : cx
    const y=anchored ? trigger.top+(point?.y ?? trigger.height/2) : cy+Math.min(36,h*.2)
    const sw=anchored ? point ? 12 : trigger.width : w*.86
    const sh=anchored ? point ? 12 : trigger.height : h*.83
    const source={width:sw,height:sh,left:x-sw/2,top:y-sh/2}
    const start=from?.width ? from : back ? target : source
    const end=back ? source : target
    const [ox,oy]=style.transformOrigin.split(' ').map(parseFloat)
    const radius=parseFloat(style.borderTopLeftRadius)||0
    const opacity=from?.opacity ?? (back ? 1 : .56)
    const time=back ? exit : duration
    // Position, width and height use separate spring samples. The leading
    // edge travels first, then the trailing edge catches up and recoils.
    const stops=back ? [[0,0,0,0,opacity],[.22,.09,.18,.1,1],[.55,.58,.7,.56,.96],[.85,.96,.985,.97,.72],[1,1,1,1,0]] :
      [[0,0,0,0,opacity],[.12,.19,.09,.15,.94],[.26,.67,.48,.64,1],
       [.42,1.1,1.025,1.07,1],[.52,1.07,1.048,1.02,1],[.72,.986,.988,.995,1],[.88,1.003,1.002,1.003,1],[1,1,1,1,1]]
    const frames=stops.map(([offset,p,a,b,opacity])=>{
      const sx=Math.max(.01,mix(start.width,end.width,a)/w)
      const sy=Math.max(.01,mix(start.height,end.height,b)/h)
      const dx=mix(start.left+start.width/2,end.left+end.width/2,p)-cx
      const dy=mix(start.top+start.height/2,end.top+end.height/2,p)-cy
      const round=mix(radius,Math.min(sw,sh)/2,back ? p : 1-Math.min(1,p))
      return {offset,opacity,scale:sx+' '+sy,
        translate:px(dx+(w/2-ox)*(1-sx))+' '+px(dy+(h/2-oy)*(1-sy)),
        borderRadius:px(round/sx)+' / '+px(round/sy)}
    })
    // Preserve the actual end corners, including edge-aligned drawers.
    const rest=back ? frames[0] : frames.at(-1)
    rest.borderRadius=style.borderRadius
    animation=panel.animate(frames,{duration:time,fill:'both',id:'fj-surface'})
    effects.push(animation)
    if (anchored && !point && !tip && !modal && !button.closest('dialog')) {
      neck=bridge(doc,trigger,target,back,time)
    }
    if (anchored && !point && !tip && !from && !back) {
      effects.push(button.animate([{opacity:1},{opacity:.18,offset:.13},{opacity:1}],{duration:time*.76}))
    }
    const items=Array.from(panel.children).slice(0,16)
    for(const [i,item] of items.entries()) {
      if (item.hidden || !item.animate) continue
      const delay=back ? 0 : time*(.21+Math.min(i,6)*.038)
      const hidden={opacity:0,filter:'blur(5px)',scale:'1.12'}
      const visible={opacity:from?.rows?.[i] ?? win.getComputedStyle(item).opacity,filter:'none',scale:'1'}
      effects.push(item.animate(back ? [visible,hidden] : [hidden,visible],{
        id:'fj-reveal',duration:time*(back ? .36 : .48),delay,easing:'cubic-bezier(.2,.75,.25,1)',fill:back?'forwards':'backwards'
      }))
    }
    const gain=parseFloat(style.getPropertyValue('--fj-glass-ior'))===1 ? 0 :
      parseFloat(style.getPropertyValue('--fj-glass-refraction'))
    optic=lens(panel,Math.min(34,w*.2,h*.25)*(Number.isFinite(gain)?clamp(gain,0,1):1))
    function draw() {
      if (!panel.isConnected || !allowed(panel) || animation.playState==='idle') return stop()
      optic?.draw(clamp(animation.currentTime/time,0,1))
      frame=win.requestAnimationFrame(draw)
    }
    animation.onfinish=event=>{
      if(event.target!==animation) return
      if(back) stop()
      else clear()
    }
    animation.oncancel=event=>{ if (event.target===animation) stop() }
    draw()
  }
  function rect() {
    const box=panel.getBoundingClientRect()
    box.opacity=Number(style.opacity)
    return box
  }
  flights.set(panel,{stop,rect:()=>animation && rect()})
  panel.setAttribute('data-fj-morph','')
  observer.observe(owner,{attributeFilter:[modal || details?'open':'hidden']})
  play(false,interrupted)
}
