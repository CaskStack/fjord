import {useState} from 'react'
import {Button, Card, FjordProvider, TextField} from '@caskstack/fjord-react'

export default function MaterialPreview() {
  const [finish, setFinish] = useState('glass')
  const [name, setName] = useState('Winter release')
  const [draft, setDraft] = useState(name)
  const invalid = !draft.trim()
  return <section aria-label="Material preview" className="material-example">
    <div className="material-tools">
      <label>Section finish <select value={finish} onChange={e=>setFinish(e.target.value)}>
        {['Crystal','Glass','Frosted','Elevated','Solid'].map(label=>
          <option key={label} value={label.toLowerCase()}>{label}</option>)}
      </select></label>
      <a href="#glass-designer">Open glass designer</a>
    </div>
    <FjordProvider material={finish} background="aurora" className="material-stage">
      <Card>
        <div className="material-title"><span>Campaign draft</span><strong role="status">{name}</strong></div>
        <form onSubmit={e=>{ e.preventDefault(); setName(draft.trim()); setDraft(draft.trim()) }}>
          <TextField floatingLabel label="Draft name" value={draft} maxLength={60} onChange={e=>setDraft(e.target.value)}
            error={invalid?'Enter a draft name.':undefined}/>
          <div>
            <Button variant="secondary" onClick={()=>setDraft(name)}>Undo edits</Button>
            <Button type="submit" material="solid" disabled={invalid}>Rename</Button>
          </div>
        </form>
      </Card>
    </FjordProvider>
    <p className="hint">The card, field and Undo edits button inherit the section finish. Rename has its own solid finish. Changes stay in this preview.</p>
  </section>
}
