import { useState } from 'react'
import { GlassButtonGroup, GlassSelect, GlassSlider, GlassSwitch } from '@caskstack/fjord-react'

// Preview settings stay local. Changing the view never submits or edits a draft.
export function InboxPreview({ subject, savedSubject }: { subject: string; savedSubject: string }) {
  const [showSaved, setShowSaved] = useState(false)
  const [dark, setDark] = useState(false)
  const [width, setWidth] = useState('phone')
  const [size, setSize] = useState(16)
  const text = showSaved ? savedSubject : subject.trim()

  return (
    <aside className="inbox" data-fjord-mode="dark" aria-labelledby="inbox-title">
      <h2 id="inbox-title">Inbox preview</h2>
      <div className="inbox-row">
        <GlassButtonGroup aria-label="Subject version">
          <button type="button" aria-pressed={!showSaved} onClick={() => setShowSaved(false)}>Editing</button>
          <button type="button" aria-pressed={showSaved} onClick={() => setShowSaved(true)}>Saved</button>
        </GlassButtonGroup>
        <GlassSelect aria-label="Inbox width" value={width} onChange={event => setWidth(event.target.value)}>
          <option value="phone">Phone</option>
          <option value="wide">Wide</option>
        </GlassSelect>
      </div>
      <div className="inbox-message" data-width={width} data-fjord-mode={dark ? 'dark' : 'light'}>
        <span>North Coast Cellars</span>
        <strong style={{ fontSize: size }} dir="auto">{text || (showSaved ? 'No draft saved yet.' : 'Your subject line')}</strong>
      </div>
      <div className="inbox-row">
        <label><GlassSwitch checked={dark} onChange={event => setDark(event.target.checked)} /> Dark inbox</label>
        <label>Text size
          <GlassSlider min="14" max="24" value={size} aria-valuetext={size + ' pixels'}
            onChange={event => setSize(event.target.valueAsNumber)} />
        </label>
      </div>
      <p>Compare the current edit with the last save. Long subjects may be cut off in a narrow inbox.</p>
    </aside>
  )
}
