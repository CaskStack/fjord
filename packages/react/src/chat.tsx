import type { MaterialProps } from './material.js'
import {useEffect, useId, useRef, useState} from 'react'
import {Button, ThinkingOrb} from './index.js'

export type ChatMessage = {role:'assistant'|'user', text:string}
type Feedback = {status?:string, partial?:string}
export type AssistantChatProps = MaterialProps & {
  label: string
  /** Optional caller-owned voice visualization. Does not acquire audio. */
  voice?: {state:'listening'|'speaking', amplitude?:number}
  /** History contains prior completed messages only. Respect signal to stop background work. */
  respond: (message:string, context:{
    signal:AbortSignal
    history:readonly ChatMessage[]
    /** Replace temporary tool status and reply preview. Only the resolved string enters history. */
    update:(feedback:Feedback)=>void
  }) => Promise<string>
  initialMessages?: readonly ChatMessage[]
  suggestions?: readonly string[]
  placeholder?: string
  className?: string
}

const appearances = ['aurora','glacier','plasma'] as const
const labels = {idle:'Ready', thinking:'Thinking', stopped:'Reply stopped', error:'Reply failed'}
type Phase = keyof typeof labels

export function AssistantChat({material, voice, label, respond, initialMessages = [], suggestions = [], placeholder = 'Ask a question', className}: AssistantChatProps) {
  const id = useId()
  const [history, setHistory] = useState(initialMessages)
  const [draft, setDraft] = useState('')
  const [question, setQuestion] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [orb, setOrb] = useState(0)
  const pending = phase === 'thinking'
  const [feedback, setFeedback] = useState<Feedback>({})
  const audio = phase === 'idle' ? voice : undefined
  const status = pending ? feedback.status || labels.thinking :
    audio ? (audio.state === 'listening' ? 'Listening' : 'Speaking') : labels[phase]
  const request = useRef<AbortController | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const transcript = useRef<HTMLDivElement>(null)
  const action = useRef<HTMLButtonElement>(null)

  useEffect(() => () => {
    request.current?.abort()
    request.current = null
  }, [])
  useEffect(() => {
    const log = transcript.current
    if (log) log.scrollTop = log.scrollHeight
  }, [history, question, phase, feedback.partial])

  function stop() {
    if (!request.current) return
    request.current.abort()
    request.current = null
    setPhase('stopped')
    input.current?.focus({preventScroll:true})
  }

  async function send(value:string, clearDraft = false) {
    const text = value.trim()
    if (!text || request.current) return
    const controller = new AbortController()
    request.current = controller
    if (clearDraft) setDraft('')
    setQuestion(text)
    setFeedback({})
    setPhase('thinking')
    input.current?.focus({preventScroll:true})
    try {
      const reply = await respond(text, {signal:controller.signal, history, update:next=>{
        if (request.current === controller && !controller.signal.aborted) setFeedback(next)
      }})
      if (controller.signal.aborted) return
      if (!reply.trim()) throw new Error('Empty reply')
      setHistory([...history, {role:'user', text}, {role:'assistant', text:reply}])
      setQuestion('')
      setPhase('idle')
    } catch {
      if (!controller.signal.aborted) setPhase('error')
    } finally {
      if (request.current === controller) {
        request.current = null
        if (action.current?.matches(':focus')) input.current?.focus({preventScroll:true})
      }
    }
  }

  const messages: readonly ChatMessage[] = question ? [...history,{role:'user', text:question}] : history
  return <section data-fjord-material={material} aria-labelledby={id} className={['fj-chat fj-pane',className].filter(Boolean).join(' ')}
    onKeyDown={event => {
      if (pending && event.key === 'Escape' && !event.nativeEvent.isComposing) {
        event.preventDefault()
        event.stopPropagation()
        stop()
      }
    }}>
    <header>
      <button type="button" className="fj-chat-orb" aria-label={'Change orb appearance, currently '+appearances[orb]}
        title="Change orb appearance" onClick={() => setOrb((orb+1)%appearances.length)}>
        <span aria-hidden="true"><ThinkingOrb appearance={appearances[orb]} size={44} amplitude={audio?.amplitude}
          state={audio?.state ?? (pending ? 'thinking' : phase === 'error' ? 'error' : draft ? 'composing' : 'idle')}/></span>
      </button>
      <div><strong id={id}>{label}</strong><span role="status">{status}</span></div>
    </header>
    <div ref={transcript} className="fj-chat-log" role="log" aria-label="Conversation" tabIndex={0}>
      {messages.map(({role,text}, index) => <div key={index} data-speaker={role}>
        <strong>{role === 'user' ? 'You' : 'Assistant'}</strong>
        <div>{text}</div>
      </div>)}
      {/* Announce the completed message once, not every fragment. */}
      {pending && feedback.partial && <div key="preview" aria-hidden="true" data-speaker="assistant">
        <strong>Assistant</strong>
        <div>{feedback.partial}</div>
      </div>}
    </div>
    {(phase === 'error' || phase === 'stopped') && <div className="fj-chat-retry">
      <span>{phase === 'error' ? 'Could not get a reply.' : 'You stopped this reply.'}</span>
      <Button variant="secondary" onClick={() => send(question)}>Retry</Button>
    </div>}
    {suggestions.length > 0 && <div className="fj-chat-prompts">
      {suggestions.map((prompt,i) => <Button key={i} variant="secondary"
        disabled={pending || !prompt.trim()} onClick={() => send(prompt)}>{prompt}</Button>)}
    </div>}
    <div className="fj-chat-compose">
      <textarea ref={input} className="fj-input" aria-label="Message" aria-describedby={id+'-hint'}
        rows={2} placeholder={placeholder} value={draft} onChange={event => setDraft(event.target.value)}
        onKeyDown={event => {
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
          event.preventDefault()
          send(draft, true)
        }}/>
      <Button ref={action} disabled={!pending && !draft.trim()}
        onClick={() => pending ? stop() : send(draft, true)}>{pending ? 'Stop' : 'Send'}</Button>
    </div>
    <small id={id+'-hint'}>Enter to send · Shift+Enter for a new line · Esc to stop</small>
  </section>
}
