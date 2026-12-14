// A neck between two rounded edges, driven by the existing pressure spring.
// All coordinates are local to the row. Never blur or stretch a label.
const rows = new WeakMap<HTMLElement,()=>void>()

export function fusion(button: HTMLElement, eligible: (el: HTMLElement)=>boolean) {
  const row = button.parentElement
  if (!row?.matches('.fj-toolbar,[data-fjord-fusion]') ||
      row.dataset.fjordFusion==='none' || button.localName!=='button') return
  rows.get(row)?.()
  const win = button.ownerDocument.defaultView!
  const peers = [button.previousElementSibling,button.nextElementSibling]
    .filter((el):el is HTMLButtonElement=>el instanceof win.HTMLButtonElement && eligible(el))
  if (!peers.length) return

  const style = row.style
  const hide = () => {
    for (const name of ['neck','join-x','join-y','join-w','join-h','join-alpha'])
      style.removeProperty('--fj-'+name)
  }
  function stop() {
    observer.disconnect()
    resize?.disconnect()
    hide()
    rows.delete(row!)
  }
  // End the join if the group changes while a finger is resting on it.
  const observer = new win.MutationObserver(stop)
  observer.observe(row,{childList:true,attributes:true,attributeFilter:['data-fjord-fusion','class','dir']})
  for (const peer of peers) observer.observe(peer,{attributes:true,
    attributeFilter:['disabled','hidden','aria-disabled','inert','class','data-fjord-material','data-fjord-motion','data-fjord-preset']})
  // Only layout boxes are needed. Cache them once instead of reading
  // geometry between writes on every spring frame.
  const measure = (el: HTMLElement) => ({
    el, left:el.offsetLeft, top:el.offsetTop, w:el.offsetWidth, h:el.offsetHeight,
  })
  const origin = measure(button)
  const neighbors = peers.map(measure)
  const boxes = [measure(row),origin,...neighbors]
  const resize = win.ResizeObserver && new win.ResizeObserver(()=>{
    if (boxes.some(({el,w,h})=>el.offsetWidth!==w || el.offsetHeight!==h)) stop()
  })
  for (const {el} of boxes) resize?.observe(el)
  rows.set(row,stop)
  return {
    stop:()=>{ if (rows.get(row)===stop) stop() },
    draw(x:number,y:number,scale:number,p:number) {
      if (rows.get(row)!==stop) return
      const ax = origin.left+origin.w/2+x, ay = origin.top+origin.h/2+y
      let best = 0
      let path = ''
      let bounds: number[] = []
      for (const peer of neighbors) {
        const dx = peer.left+peer.w/2-ax, dy = peer.top+peer.h/2-ay
        const h = Math.min(origin.h,peer.h,60)
        const gap = Math.abs(dx)-(origin.w*scale+peer.w)/2
        if (!h || !peer.w || Math.abs(dy)>h*.42 || gap < -h*.4) continue
        // Outward tension thins the neck even for small controls with short travel.
        const distance = Math.hypot(Math.max(0,gap),dy)+Math.max(0,-x*Math.sign(dx))*.6
        const strength = Math.min(1,Math.max(0,p)*1.6)*Math.min(1,1.85-distance/(.21*h))
        if (strength<=best) continue
        best = strength
        const r = h*(.14+.23*best)
        const w = Math.max(1,gap+2*r)
        const left = dx>0 ? peer.left-gap-r : peer.left+peer.w-r
        const a = dx>0 ? Math.max(0,-dy) : Math.max(0,dy)
        const b = Math.abs(dy)-a
        const k = r*(1.15-.72*best)
        const m = w/2
        // Paired cubic curves pinch toward the middle as distance increases.
        path = `path("M0 ${a} C${m} ${a+k} ${m} ${b+k} ${w} ${b} v${2*r} C${m} ${b+2*r-k} ${m} ${a+2*r-k} 0 ${a+2*r}Z")`
        bounds = [left,ay+Math.min(0,dy)-r,w,2*r+Math.abs(dy)]
      }
      if (!best) return hide()
      style.setProperty('--fj-neck',path)
      const keys = ['x','y','w','h']
      keys.forEach((key,i)=>style.setProperty('--fj-join-'+key,bounds[i]+'px'))
      style.setProperty('--fj-join-alpha',String(best))
    },
  }
}
