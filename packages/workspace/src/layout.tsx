import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'

export interface WorkspaceLink {
  label: string
  /** Unique route within the workspace. Also used to identify the current page. */
  href: string
  children?: readonly WorkspaceLink[]
}

export interface WorkspaceShellProps {
  label: string
  items: readonly WorkspaceLink[]
  current: string
  children: ReactNode
  actions?: ReactNode
  /** Handle unmodified navigation locally. Modified clicks keep native link behavior. */
  onNavigate?: (href: string) => void
  /** Opt in to remembering the desktop sidebar preference on this device. */
  storageKey?: string
  mainAs?: 'main' | 'div'
  material?: 'crystal' | 'glass' | 'frosted' | 'elevated' | 'solid'
}

function trail(items: readonly WorkspaceLink[], current: string): WorkspaceLink[] {
  for (const item of items) {
    if (item.href === current) return [item]
    const nested = item.children && trail(item.children, current)
    if (nested?.length) return [item, ...nested]
  }
  return []
}

const css = `
.fj-ws-shell { container: fj-shell-frame / inline-size; color: var(--fj-text, CanvasText); overflow-wrap: anywhere }
.fj-ws-bar, .fj-ws-row, .fj-ws-body, .fj-ws-actions { display:flex; align-items:center; gap:.5rem }
.fj-ws-bar, .fj-ws-actions { flex-wrap:wrap; min-width:0 }
.fj-ws-bar { padding:.6rem; margin-block-end:1rem }
.fj-ws-actions { margin-inline-start:auto }
.fj-ws-body { align-items:flex-start; gap:1rem }
.fj-ws-side { flex:0 0 min(15rem,34%); min-width:0; box-sizing:border-box }
.fj-ws-shell .fj-ws-content { flex:1; min-width:0 }
.fj-ws-crumbs { margin-block-end:1rem }
.fj-ws-shell .fj-ws-button { font:inherit; color:inherit; background:transparent; border:1px solid var(--fj-line,currentColor); border-radius:var(--fj-radius,.75rem); min-inline-size:2.5rem; min-block-size:2.5rem; padding:.35rem; cursor:pointer }
.fj-ws-button:hover { background:var(--fj-bg,Canvas) }
.fj-ws-shell :is(.fj-ws-button,.fj-ws-row a,.fj-ws-content):focus-visible { outline:2px solid var(--fj-focus,currentColor); outline-offset:2px }
.fj-ws-shell .fj-ws-links { display:block; padding:.65rem }
.fj-ws-links ul { list-style:none; padding:0; margin:0 }
.fj-ws-links ul ul { margin-inline-start:.65rem; padding-inline-start:.4rem; border-inline-start:1px solid var(--fj-line,currentColor) }
.fj-ws-row a { flex:1; min-width:0 }
.fj-ws-row a[aria-current] { font-weight:650 }
.fj-ws-drawer { box-sizing:border-box; width:min(21rem,94vw); max-width:100%; height:100dvh; max-height:100dvh; margin:0; margin-inline-end:auto; padding:1rem; border:0; background:var(--fj-surface,Canvas); color:inherit; overscroll-behavior:contain }
.fj-ws-drawer::backdrop { background:#00132466 }
.fj-ws-drawer > .fj-ws-row { justify-content:space-between; margin-block-end:1rem }
.fj-ws-menu { display:none }
@container fj-shell-frame (width < 42rem) {
  .fj-ws-side, .fj-ws-toggle { display:none }
  .fj-ws-menu { display:inline-block }
}
@media(prefers-reduced-motion:no-preference){
  .fj-ws-drawer[open] { animation:fj-ws-enter .18s ease-out }
  [data-fjord-motion=reduced] .fj-ws-drawer[open], [data-fjord-motion=none] .fj-ws-drawer[open] { animation:none }
}
@keyframes fj-ws-enter { from { transform:translateY(-.5rem) } }
`

type Follow = (event: MouseEvent<HTMLAnchorElement>, href: string) => void

function Branch({item, path, follow}: {item: WorkspaceLink; path: WorkspaceLink[]; follow: Follow}) {
  const [open,setOpen] = useState(path.includes(item))
  const id = useId()
  const nested = !!item.children?.length
  return <li>
    <div className="fj-ws-row">
      <a href={item.href} aria-current={path.at(-1) === item ? 'page' : undefined}
        onClick={e => follow(e,item.href)}>{item.label}</a>
      {nested && <button type="button" className="fj-ws-button" aria-label={item.label+' sections'}
        aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>}
    </div>
    {nested && <ul id={id} hidden={!open}>
      {item.children!.map(child => <Branch key={child.href} item={child} path={path} follow={follow}/>)}
    </ul>}
  </li>
}

export function WorkspaceShell({label,items,current,children,actions,onNavigate,storageKey,
  mainAs: Content = 'main',material}: WorkspaceShellProps) {
  const id = useId()
  const drawer = useRef<HTMLDialogElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const desktop = useRef<HTMLButtonElement>(null)
  const [collapsed,setCollapsed] = useState(false)
  const path = trail(items,current)
  useEffect(() => {
    try { setCollapsed(!!storageKey && localStorage.getItem(storageKey) === 'collapsed') }
    catch { setCollapsed(false) }
  },[storageKey])
  useEffect(() => {
    if (!frame.current || typeof ResizeObserver === 'undefined') return
    const resize = new ResizeObserver(() => {
      if (drawer.current?.open && desktop.current?.getClientRects().length) {
        drawer.current.close()
        desktop.current.focus()
      }
    })
    resize.observe(frame.current)
    return () => resize.disconnect()
  },[])
  function toggle() {
    setCollapsed(!collapsed)
    if (storageKey) {
      try { localStorage.setItem(storageKey,collapsed ? 'expanded' : 'collapsed') }
      catch { /* Storage is optional in private or embedded contexts. */ }
    }
  }
  function focusPage() {
    frame.current?.ownerDocument.getElementById(id)?.focus()
  }
  const follow: Follow = (event,href) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    if (drawer.current?.open) drawer.current.close()
    if (onNavigate) {
      event.preventDefault()
      onNavigate(href)
      focusPage()
    }
  }
  const navigation = <nav key={current} className="fj-sidebar fj-ws-links" aria-label={label+' navigation'}>
    <ul>{items.map(item => <Branch key={item.href} item={item} path={path} follow={follow}/>)}</ul>
  </nav>
  return <div ref={frame} data-fjord-material={material} className="fj-ws-shell">
    <style>{css}</style>
    <a className="fj-skip" href={'#'+id} onClick={e => { e.preventDefault(); focusPage() }}>Skip to content</a>
    <div className="fj-pane fj-ws-bar">
      <button type="button" ref={desktop} className="fj-ws-button fj-ws-toggle" aria-controls={id+'-side'}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} onClick={toggle}>
        <span aria-hidden="true">☰</span>
      </button>
      <button type="button" className="fj-ws-button fj-ws-menu" aria-label="Open navigation"
        aria-haspopup="dialog" aria-controls={id+'-drawer'} onClick={() => drawer.current?.showModal()}>
        <span aria-hidden="true">☰</span>
      </button>
      <strong>{label}</strong>
      {actions && <div className="fj-ws-actions">{actions}</div>}
    </div>
    <dialog ref={drawer} id={id+'-drawer'} className="fj-ws-drawer" aria-label={label+' menu'}>
      <div className="fj-ws-row">
        <strong>{label}</strong>
        <button type="button" className="fj-ws-button" aria-label="Close navigation" onClick={() => drawer.current?.close()}>×</button>
      </div>
      {navigation}
    </dialog>
    <div className="fj-ws-body">
      <div className="fj-ws-side" hidden={collapsed} id={id+'-side'}>{navigation}</div>
      <Content id={id} tabIndex={-1} className="fj-ws-content" aria-label={Content === 'main' ? label : undefined}>
        {path.length > 0 && <nav className="fj-breadcrumb fj-ws-crumbs" aria-label={label+' breadcrumb'}>
          <ol>{path.map((item,i) => <li key={item.href}>
            {i > 0 && <span aria-hidden="true"> / </span>}
            {i === path.length-1 ? <span aria-current="page">{item.label}</span>
              : <a href={item.href} onClick={e=>follow(e,item.href)}>{item.label}</a>}
          </li>)}</ol>
        </nav>}
        {children}
      </Content>
    </div>
  </div>
}
