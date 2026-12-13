import { useState } from 'react'
import { GlassButton, GlassButtonGroup, GlassInput, GlassSelect, GlassSlider, GlassSwitch } from '@caskstack/fjord-react'

const drafts = [
  ['Harvest weekend', 'Email'], ['Club tasting', 'SMS'], ['Winter release', 'Email'],
  ['Pickup reminder', 'SMS'], ['Cellar notes', 'Email'], ['Welcome series', 'Email'],
]

export default function LiquidDemo() {
  const [query, search] = useState('')
  const [channel, filter] = useState('All channels')
  const [layout, change] = useState('Grid')
  const [starred, toggle] = useState(false)
  const [stars, setStars] = useState(['Harvest weekend', 'Cellar notes'])
  const [spacing, resize] = useState(18)
  const matches = drafts.filter(([title, type]) =>
    (!starred || stars.includes(title)) && (channel === 'All channels' || type === channel) &&
    title.toLowerCase().includes(query.trim().toLowerCase()))
  function reset() {
    search(''); filter('All channels'); toggle(false); change('Grid'); resize(18)
  }
  return <div className="liquid-library" data-fjord-mode="dark">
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
      <h3 aria-live="polite">{matches.length} {matches.length === 1 ? 'draft' : 'drafts'}</h3>
      <ul data-layout={layout} style={{gap:spacing}}>
        {matches.map(([title, type]) => <li key={title}>
          <div><span>{type}</span><strong>{title}</strong></div>
          <GlassButton aria-label={'Star ' + title} aria-pressed={stars.includes(title)}
            onClick={() => setStars(stars.includes(title) ? stars.filter(s => s !== title) : [...stars, title])}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill={stars.includes(title) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
              <path d="M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1z"/>
            </svg>
          </GlassButton>
        </li>)}
      </ul>
      {!matches.length && <p>No drafts match. Change your filters or reset the view.</p>}
    </div>
  </div>
}
