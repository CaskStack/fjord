import { useRef, useState } from 'react'

// Native and Blade versions use the same attributes and slot content.
const controls = [
  ['Button', 'button', 'type="submit"', 'Save draft'],
  ['IconButton', 'button', 'type="button" aria-label="Add draft"', '＋', 'fj-liquid-icon'],
  ['Badge', 'span', '', 'Draft', 'fj-liquid-badge'],
  ['Input', 'input', 'type="search" name="query" aria-label="Search drafts"'],
  ['Textarea', 'textarea', 'name="message" rows="4" aria-label="Message"'],
  ['Checkbox', 'input', 'name="starred" aria-label="Star draft"'],
  ['Switch', 'input', 'name="dark" aria-label="Dark mode"'],
  ['Slider', 'input', 'min="8" max="32" name="spacing" aria-label="Spacing"'],
  ['Select', 'select', 'name="channel" aria-label="Channel"', '<option>Email</option><option>SMS</option>'],
  ['ButtonGroup', 'div', 'aria-label="Draft actions"', '\n  <button type="submit">Save</button>\n  <button type="reset">Reset</button>\n', 'fj-liquid-group'],
  ['Tabs'],
  ['SegmentedControl', null, 'label="View" defaultValue="board" options={[{value:"board", label:"Board"}, {value:"list", label:"List"}]}'],
  ['RadioGroup', null, 'label="Channel" name="channel" required options={[{value:"email", label:"Email"}, {value:"sms", label:"SMS"}]}'],
]

const reactOnly = choice => controls.some(([name,tag]) => name === choice && !tag)

function example([name, tag, attrs, children, extra], format) {
  const react = format === 'React'
  const blade = format === 'Blade'
  const component = 'Glass' + name
  const bladeTag = 'x-fjord::glass-' + name.replace(/([a-z])([A-Z])/g,'$1-$2').toLowerCase()
  const element = react ? component : blade ? bladeTag : tag
  const extraAttrs = {Checkbox:'type="checkbox"', Slider:'type="range"', Switch:'type="checkbox" role="switch"', ButtonGroup:'role="group"'}
  const props = [!react && !blade && 'class="fj-liquid' + (extra ? ' ' + extra : '') + '"',
    !react && !blade && extraAttrs[name], attrs].filter(Boolean)
  const start = '<' + [element,...props].join(' ')
  const markup = children ? start + '>' + children + '</' + element + '>' :
    react || blade ? start + ' />' : start + '>' + (tag === 'textarea' ? '</textarea>' : '')
  if (react) return `import '@caskstack/fjord-css'
import { ${component} } from '@caskstack/fjord-react'

` + (name === 'Tabs' ? `<GlassTabs label="Drafts" items={[
  { label: 'Library', content: <p>Saved drafts</p> },
  { label: 'Compose', content: <p>New draft</p> },
]} />` : markup)
  return markup
}

export default function GlassCode() {
  const [choice, choose] = useState('Button')
  const [format, setFormat] = useState('React')
  const [result, setResult] = useState('')
  const block = useRef(null)
  const code = example(controls.find(([name]) => name === choice), format)
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setResult('Copied')
    } catch {
      const selection = window.getSelection()
      selection.selectAllChildren(block.current)
      setResult('Selected for copying')
    }
  }
  return <details className="glass-code">
    <summary>Use individual glass controls</summary>
    <div className="glass-tools">
      <select aria-label="Glass component" value={choice} onChange={e => {
        choose(e.target.value)
        if (reactOnly(e.target.value)) setFormat('React')
        setResult('')
      }}>
        {controls.map(([name]) => <option key={name} value={name}>Glass{name}</option>)}
      </select>
      <select aria-label="Glass framework" value={format} disabled={reactOnly(choice)}
        onChange={e => {setFormat(e.target.value); setResult('')}}>
        <option>React</option><option>Blade</option><option>HTML</option>
      </select>
      <button className="quiet" onClick={copy}>{result || 'Copy snippet'}</button>
    </div>
    <pre tabIndex={0}><code ref={block}>{code}</code></pre>
    {format !== 'React' && <p>Load the Fjord stylesheet. For dynamic glass controls, call <code>observeLiquidGlass(document.body)</code> once from <code>@caskstack/fjord-glass</code>. Add <code>observeHighlights(document.body)</code> for pressure and lighting on standard controls inside a material scope.</p>}
    {choice === 'Tabs' && <p>GlassTabs is available in React. Use the arrow keys, Home or End to switch panels.</p>}
  </details>
}
