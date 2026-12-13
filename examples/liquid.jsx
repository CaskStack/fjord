import { useRef, useState } from 'react'
import {
  GlassButton, GlassButtonGroup, GlassInput, GlassSelect, GlassSlider, GlassSwitch,
  GlassBadge, GlassCheckbox, GlassIconButton, GlassTabs, GlassTextarea,
} from '@caskstack/fjord-react'

const initial = [
  ['Harvest weekend', 'Email'], ['Club tasting', 'SMS'], ['Winter release', 'Email'],
  ['Pickup reminder', 'SMS'], ['Cellar notes', 'Email'], ['Welcome series', 'Email'],
].map(([title, type], id) => ({ id, title, type, starred: id === 0 || id === 4 }))

const empty = { title: '', type: 'Email', message: '', starred: false }

export default function LiquidDemo() {
  const [drafts, setDrafts] = useState(initial)
  const [tab, setTab] = useState(0)
  const [draft, setDraft] = useState(empty)
  const [query, search] = useState('')
  const [channel, filter] = useState('All channels')
  const [layout, change] = useState('Grid')
  const [starred, toggle] = useState(false)
  const [spacing, resize] = useState(18)
  const heading = useRef(null)
  const matches = drafts.filter(row =>
    (!starred || row.starred) && (channel === 'All channels' || row.type === channel) &&
    row.title.toLowerCase().includes(query.trim().toLowerCase()))
  function reset() {
    search(''); filter('All channels'); toggle(false); change('Grid'); resize(18)
  }
  function add(event) {
    event.preventDefault()
    if (!draft.title.trim() || !draft.message.trim()) return
    setDrafts([{ ...draft, id: drafts.length, title: draft.title.trim() }, ...drafts])
    reset()
    setDraft(empty)
    setTab(0)
    requestAnimationFrame(() => heading.current?.focus())
  }

  const library = <>
    <div className="liquid-tools">
      <GlassInput type="search" aria-label="Search drafts" placeholder="Search drafts" value={query} onChange={e => search(e.target.value)} />
      <GlassSelect aria-label="Campaign channel" value={channel} onChange={e => filter(e.target.value)}>
        {['All channels','Email','SMS'].map(name => <option key={name}>{name}</option>)}
      </GlassSelect>
      <GlassButtonGroup aria-label="Draft layout">
        {['Grid','List'].map(view => <button type="button" key={view} aria-pressed={view === layout} onClick={() => change(view)}>{view}</button>)}
      </GlassButtonGroup>
      <GlassButton onClick={reset}>Reset view</GlassButton>
    </div>
    <div className="liquid-options">
      <label><GlassSwitch checked={starred} onChange={e => toggle(e.target.checked)} /> Starred only</label>
      <label>Spacing <GlassSlider min="8" max="32" value={spacing} onChange={e => resize(Number(e.target.value))} /></label>
    </div>
    <div className="liquid-results">
      <h3 aria-live="polite" ref={heading} tabIndex={-1}>{matches.length} {matches.length === 1 ? 'draft' : 'drafts'}</h3>
      <ul data-layout={layout} style={{gap:spacing}}>
        {matches.map(row => <li key={row.id}>
          <div><GlassBadge>{row.type}</GlassBadge><strong>{row.title}</strong></div>
          <GlassIconButton aria-label={'Star ' + row.title} aria-pressed={row.starred}
            onClick={() => setDrafts(drafts.map(item => item.id === row.id ? {...item, starred: !item.starred} : item))}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill={row.starred ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
              <path d="M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1z"/>
            </svg>
          </GlassIconButton>
          {row.message && <details><summary>Read message</summary><p>{row.message}</p></details>}
        </li>)}
      </ul>
      {!matches.length && <p>No drafts match. Change your filters or reset the view.</p>}
    </div>
  </>

  const compose = <form className="liquid-compose" onSubmit={add}>
    <label>Draft name
      <GlassInput required maxLength={60} placeholder="Spring release" value={draft.title}
        onChange={e => setDraft({...draft, title:e.target.value})} />
    </label>
    <label>Channel
      <GlassSelect value={draft.type} onChange={e => setDraft({...draft, type:e.target.value})}>
        <option>Email</option><option>SMS</option>
      </GlassSelect>
    </label>
    <label>Message
      <GlassTextarea required rows={4} maxLength={600} placeholder="Write a message…" value={draft.message}
        onChange={e => setDraft({...draft, message:e.target.value})} />
    </label>
    <label><GlassCheckbox checked={draft.starred} onChange={e => setDraft({...draft, starred:e.target.checked})} /> Star this draft</label>
    <GlassButton type="submit" disabled={!draft.title.trim() || !draft.message.trim()}>Add to library</GlassButton>
    <p>Drafts stay in this preview until you reload. No messages are sent.</p>
  </form>

  return <div className="liquid-library" data-fjord-mode="dark">
    <GlassTabs label="Campaign drafts" index={tab} onChange={setTab} items={[
      { label: 'Library', content: library }, { label: 'New draft', content: compose },
    ]} />
  </div>
}
