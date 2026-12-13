import { useState } from 'react'
import {
  Autocomplete, Button, FileUpload, GlassTabs, MultiSelect, RichTextEditor, TextField,
} from '@caskstack/fjord-react'

const senders = [
  {value:'club', label:'Club team'},
  {value:'events', label:'Events team'},
  {value:'tasting', label:'Tasting room'},
]
const groups = [
  {value:'members', label:'Club members'},
  {value:'visitors', label:'Recent visitors'},
  {value:'locals', label:'Local subscribers'},
  {value:'trade', label:'Trade partners'},
]
const example = '<p>Join us for a <strong>spring tasting</strong> at the winery.</p><p>Bring a friend and explore three new releases with our team.</p>'

export default function Composer() {
  const [sender, setSender] = useState('club')
  const [audience, setAudience] = useState(['members'])
  const [subject, setSubject] = useState('An invitation to our spring tasting')
  const [message, setMessage] = useState(example)
  const [files, setFiles] = useState([])
  const [page, setPage] = useState(0)
  const senderName = senders.find(item => item.value === sender)?.label
  const labels = audience.map(id => groups.find(item => item.value === id)?.label)
  function download() {
    const metadata = files.map(({name, size, type}) => ({name, size, type}))
    const json = JSON.stringify({ sender, audience, subject, message, attachments: metadata }, null, 2)
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([json], {type:'application/json'}))
    link.download = 'fjord-draft.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  const write = <div className="compose-fields">
    <div className="compose-pair">
      <Autocomplete label="Sender" name="sender" options={senders} value={sender} onChange={setSender} placeholder="Find a team"/>
      <MultiSelect label="Audience" name="audience" options={groups} value={audience} onChange={setAudience} placeholder="Add a group"/>
    </div>
    <TextField label="Subject" name="subject" value={subject} onChange={e => setSubject(e.target.value)} maxLength={120} />
    <RichTextEditor label="Message" name="message" value={message} onChange={setMessage} placeholder="Write your invitation…"/>
    <FileUpload label="Attachments" name="attachments" multiple maxFiles={3} maxSize={5242880}
      accept="image/png,image/jpeg,application/pdf" description="Choose files or drop them below." onChange={setFiles}/>
  </div>
  const preview = <article className="compose-preview fj-card">
    <div className="compose-art" aria-hidden="true">
      <svg viewBox="0 0 760 150" preserveAspectRatio="xMidYMid slice">
        <rect width="760" height="150" fill="#ffcfaa"/>
        <circle cx="486" cy="82" r="55" fill="#fff4ca"/>
        <path d="M0 45 Q100 95 200 63 T410 77 T600 55 T800 42 V150 H0" fill="#c67a6c"/>
        <path d="M0 88 Q115 44 275 93 T546 92 T800 73 V150 H0" fill="#356e67"/>
        <path d="M0 122 Q213 52 410 116 T760 89 V150 H0" fill="#0c4849"/>
        {Array.from({length:24},(_,i) => <path key={i} d={`M${i*33} 152 Q${i*27+88} 120 ${i*18+190} 110`} stroke="#8bc196" fill="none" opacity=".6"/>)}
      </svg>
    </div>
    <h2>{subject.trim() || 'Untitled draft'}</h2>
    <dl>
      <dt>From</dt><dd>{senderName || 'Choose a sender'}</dd>
      <dt>To</dt><dd>{labels.join(', ') || 'Choose an audience'}</dd>
    </dl>
    <RichTextEditor label="Message preview" readOnly value={message}/>
    {files.length > 0 && <><h3>Attachments</h3><ul>{files.map((file,i) => <li key={i}>{file.name}</li>)}</ul></>}
  </article>
  return <div className="compose-demo">
    <GlassTabs label="Draft view" index={page} onChange={setPage}
      items={[{label:'Write',content:write},{label:'Preview',content:preview}]}/>
    <div className="compose-actions">
      <p>Drafts last until reload. The JSON download includes attachment names, sizes and types only.</p>
      <Button onClick={download}>Download draft</Button>
    </div>
  </div>
}
