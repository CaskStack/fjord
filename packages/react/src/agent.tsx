import type { MaterialProps } from './material.js'
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Button, ThinkingOrb, type OrbState } from './index.js'

const cx = (...names: (string | undefined | false)[]) => names.filter(Boolean).join(' ')

export type AgentState = 'idle' | 'thinking' | 'searching' | 'calling' | 'writing' | 'waiting' | 'done' | 'error' | 'stopped'

const agentStates: Record<AgentState, { label: string; orb: OrbState }> = {
  idle: { label: 'Ready', orb: 'idle' },
  thinking: { label: 'Thinking', orb: 'thinking' },
  searching: { label: 'Searching', orb: 'searching' },
  calling: { label: 'Using a tool', orb: 'working' },
  writing: { label: 'Writing', orb: 'composing' },
  waiting: { label: 'Waiting for approval', orb: 'breathing' },
  done: { label: 'Done', orb: 'success' },
  error: { label: 'Something went wrong', orb: 'error' },
  stopped: { label: 'Stopped', orb: 'idle' },
}
const active = (state: AgentState) => !['idle', 'waiting', 'done', 'error', 'stopped'].includes(state)

export type AgentStatusProps = {
  state: AgentState
  /** Replaces the default label for the state, such as "Searching drafts". */
  label?: string
  /** Secondary text, such as elapsed time or the current step. */
  detail?: ReactNode
  appearance?: 'aurora' | 'glacier' | 'plasma' | 'nebula'
  className?: string
}

/** One line that says what the agent is doing. The orb mirrors the state. */
export function AgentStatus({ state, label, detail, appearance = 'aurora', className }: AgentStatusProps) {
  return <div role="status" className={cx('fj-agent-status', className)} data-state={state}>
    <span aria-hidden="true"><ThinkingOrb appearance={appearance} size={22} state={agentStates[state].orb} /></span>
    <span className={active(state) ? 'fj-shimmer' : undefined}>{label ?? agentStates[state].label}</span>
    {detail != null && <small>{detail}</small>}
  </div>
}

export type StreamingTextProps = {
  /** The full text received so far. Pass a longer string as the reply grows. */
  text: string
  streaming?: boolean
  className?: string
}

const tail = 12

/** Fades in each newly received fragment without animating text already shown. */
export function StreamingText({ text, streaming = false, className }: StreamingTextProps) {
  const shown = useRef('')
  const cuts = useRef<number[]>([0])
  if (!streaming || !text.startsWith(shown.current)) cuts.current = [0]
  else if (text.length > shown.current.length && shown.current) cuts.current.push(shown.current.length)
  shown.current = streaming ? text : ''
  // Merge the oldest fragments so a long reply keeps a small, stable DOM.
  if (cuts.current.length > tail) cuts.current = [0, ...cuts.current.slice(1 - tail)]
  const marks = cuts.current
  return <div className={cx('fj-stream', className)} aria-busy={streaming || undefined} data-streaming={streaming || undefined}>
    {marks.map((start, i) => <span key={start}>{text.slice(start, marks[i + 1])}</span>)}
  </div>
}

export type ReasoningProps = {
  children: ReactNode
  /** Opens the panel and animates the label while the model is reasoning. */
  streaming?: boolean
  /** Whole seconds spent reasoning, shown once streaming ends. */
  seconds?: number
  label?: string
  defaultOpen?: boolean
  className?: string
}

/** A disclosure that follows the reasoning while it streams and collapses when it ends. */
export function Reasoning({ children, streaming = false, seconds, label, defaultOpen = false, className }: ReasoningProps) {
  const [open, setOpen] = useState(defaultOpen || streaming)
  const chosen = useRef(false)
  useEffect(() => {
    if (!chosen.current) setOpen(defaultOpen || streaming)
  }, [streaming, defaultOpen])
  const text = label ?? (streaming ? 'Thinking' :
    seconds == null ? 'Thought process' : 'Thought for ' + seconds + (seconds === 1 ? ' second' : ' seconds'))
  return <details className={cx('fj-reasoning', className)} open={open} data-streaming={streaming || undefined}
    onToggle={event => setOpen(event.currentTarget.open)}>
    <summary onClick={() => { chosen.current = true }}><span className={streaming ? 'fj-shimmer' : undefined}>{text}</span></summary>
    <div>{children}</div>
  </details>
}

export type ToolCallState = 'pending' | 'running' | 'done' | 'error' | 'denied'
const toolLabels: Record<ToolCallState, string> = {
  pending: 'Queued', running: 'Running', done: 'Completed', error: 'Failed', denied: 'Denied',
}

function Glyph({ state }: { state: ToolCallState | 'skipped' }) {
  const paths = { done: 'm4 8.5 3 3 5-6', error: 'm5 5 6 6m0-6-6 6', denied: 'M4.5 8h7', skipped: 'M4.5 8h7' }
  const path = paths[state as keyof typeof paths]
  return <svg className="fj-agent-glyph" data-state={state} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"
    fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {path ? <path d={path} pathLength={1} /> : <circle cx="8" cy="8" r="5.5" pathLength={1} />}
  </svg>
}

const code = (value: unknown) => typeof value === 'string' ? value : JSON.stringify(value, null, 2)

export type ToolCallProps = {
  /** The tool's name, shown in a monospaced font. */
  name: string
  state: ToolCallState
  /** A short description of this call, such as the query or file. */
  summary?: ReactNode
  /** Arguments sent to the tool. Objects are shown as indented JSON. */
  input?: unknown
  /** The tool's result. Objects are shown as indented JSON. */
  output?: unknown
  error?: string
  defaultOpen?: boolean
  className?: string
}

/** One tool invocation with its state. Expands to show arguments and the result. */
export function ToolCall({ name, state, summary, input, output, error, defaultOpen = false, className }: ToolCallProps) {
  const head = <>
    <Glyph state={state} />
    <code>{name}</code>
    {summary != null && <span>{summary}</span>}
    <small>{toolLabels[state]}</small>
  </>
  const props = { className: cx('fj-tool', className), 'data-state': state }
  if (input === undefined && output === undefined && !error) return <div {...props}><div className="fj-tool-head">{head}</div></div>
  return <details {...props} open={defaultOpen || undefined}>
    <summary className="fj-tool-head">{head}</summary>
    <div className="fj-tool-body">
      {input !== undefined && <><strong>Input</strong><pre tabIndex={0}>{code(input)}</pre></>}
      {output !== undefined && <><strong>Result</strong><pre tabIndex={0}>{code(output)}</pre></>}
      {error && <p role="alert">{error}</p>}
    </div>
  </details>
}

export type ToolApprovalProps = MaterialProps & {
  /** The question, such as "Send this email?". */
  title: string
  description?: ReactNode
  /** The tool that will run if approved. */
  tool?: string
  /** Exactly what will run. Objects are shown as indented JSON. */
  input?: unknown
  state?: 'pending' | 'approved' | 'denied'
  onApprove: () => void
  onDeny: () => void
  /** Adds a third choice that approves this tool for the rest of the session. */
  onAlways?: () => void
  busy?: boolean
  approveLabel?: string
  denyLabel?: string
  className?: string
}

/** Asks a person to allow or deny an action before the agent runs it. */
export function ToolApproval({
  material, title, description, tool, input, state = 'pending', onApprove, onDeny, onAlways, busy,
  approveLabel = 'Approve', denyLabel = 'Deny', className,
}: ToolApprovalProps) {
  const id = useId()
  return <div role="group" aria-labelledby={id} data-fjord-material={material} data-state={state}
    className={cx('fj-approval fj-pane', className)}>
    <strong id={id}>{title}</strong>
    {description != null && <div>{description}</div>}
    {tool && <code>{tool}</code>}
    {input !== undefined && <pre tabIndex={0}>{code(input)}</pre>}
    {state === 'pending'
      ? <div className="fj-approval-actions">
        <Button variant="secondary" disabled={busy} onClick={onDeny}>{denyLabel}</Button>
        {onAlways && <Button variant="secondary" disabled={busy} onClick={onAlways}>Always allow</Button>}
        <Button disabled={busy} onClick={onApprove}>{approveLabel}</Button>
      </div>
      : <p role="status"><Glyph state={state === 'approved' ? 'done' : 'denied'} />{state === 'approved' ? 'Approved' : 'Denied'}</p>}
  </div>
}

export type AgentStep = {
  id: string
  title: string
  detail?: string
  state: 'pending' | 'active' | 'done' | 'error' | 'skipped'
}
export type AgentStepsProps = {
  label: string
  steps: readonly AgentStep[]
  className?: string
}
const stepLabels = { pending: 'Not started', active: 'In progress', done: 'Completed', error: 'Failed', skipped: 'Skipped' }

/** A plan the agent works through, with one current step. */
export function AgentSteps({ label, steps, className }: AgentStepsProps) {
  const id = useId()
  const done = steps.filter(step => step.state === 'done').length
  return <section className={cx('fj-steps', className)} aria-labelledby={id}>
    <header><strong id={id}>{label}</strong><small>{done} of {steps.length} done</small></header>
    <ol>
      {steps.map(step => <li key={step.id} data-state={step.state} aria-current={step.state === 'active' ? 'step' : undefined}>
        <Glyph state={step.state === 'active' ? 'running' : step.state} />
        <div>
          <span className={step.state === 'active' ? 'fj-shimmer' : undefined}>{step.title}</span>
          <span className="fj-steps-state">{stepLabels[step.state]}</span>
          {step.detail && <small>{step.detail}</small>}
        </div>
      </li>)}
    </ol>
  </section>
}

export type ContextMeterProps = {
  /** Tokens used so far. */
  used: number
  /** The model's context window in tokens. */
  limit: number
  label?: string
  className?: string
}
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

/** Shows how much of the context window a conversation has used. */
export function ContextMeter({ used, limit, label = 'Context', className }: ContextMeterProps) {
  const ratio = limit > 0 && Number.isFinite(used / limit) ? Math.min(1, Math.max(0, used / limit)) : 0
  const percent = Math.round(ratio * 100)
  const text = compact.format(Math.max(0, used) || 0) + ' of ' + compact.format(Math.max(0, limit) || 0) + ' tokens'
  return <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
    aria-valuetext={percent + '%, ' + text} className={cx('fj-context', className)}
    data-level={ratio >= .95 ? 'full' : ratio >= .8 ? 'high' : 'ok'} style={{ '--fj-context': ratio } as CSSProperties}>
    <span aria-hidden="true" className="fj-context-ring" />
    <span aria-hidden="true">{percent}%</span>
    <small aria-hidden="true">{text}</small>
  </div>
}

export type AgentPart =
  | { type: 'user'; id: string; text: string }
  | { type: 'text'; id: string; text: string; streaming?: boolean }
  | { type: 'reasoning'; id: string; text: string; streaming?: boolean; seconds?: number }
  | ({ type: 'tool'; id: string } & Omit<ToolCallProps, 'className' | 'defaultOpen'>)
  | ({ type: 'approval'; id: string } & Pick<ToolApprovalProps, 'title' | 'description' | 'tool' | 'input' | 'state'>)
  | { type: 'steps'; id: string; label: string; steps: readonly AgentStep[] }

export type AgentRunProps = MaterialProps & {
  label: string
  state: AgentState
  /** Replaces the default status text for the state. */
  status?: string
  /** Everything the agent has said and done, in order. Give each part a stable id. */
  parts: readonly AgentPart[]
  /** Receives the id of the approval part that was answered. */
  onApprove?: (id: string) => void
  onDeny?: (id: string) => void
  /** Shows Stop while the agent is working. Escape also stops. */
  onStop?: () => void
  /** Shows Retry after an error or a stop. */
  onRetry?: () => void
  usage?: { used: number; limit: number }
  className?: string
}

/** A transcript of one agent run: text, reasoning, tool calls, plans and approvals. */
export function AgentRun({ material, label, state, status, parts, onApprove, onDeny, onStop, onRetry, usage, className }: AgentRunProps) {
  const id = useId()
  const log = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)
  const last = useRef(0)
  const touched = useRef(-Infinity)
  const busy = active(state)
  const touch = (event: { timeStamp: number }) => { touched.current = event.timeStamp }
  const follow = () => {
    const node = log.current
    if (node && pinned.current) node.scrollTop = node.scrollHeight
  }
  // Follow new output unless the reader has scrolled up to review earlier parts.
  useLayoutEffect(follow)
  // Parts also grow without a render here, such as when a reader expands a tool call.
  useEffect(() => {
    if (typeof ResizeObserver !== 'function' || !list.current) return
    const observer = new ResizeObserver(follow)
    observer.observe(list.current)
    return () => observer.disconnect()
  }, [])
  return <section data-fjord-material={material} aria-labelledby={id} className={cx('fj-agent fj-pane', className)} data-state={state}
    onKeyDown={event => {
      if (busy && onStop && event.key === 'Escape' && !event.nativeEvent.isComposing) {
        event.preventDefault()
        event.stopPropagation()
        onStop()
      }
    }}>
    <header>
      <div><strong id={id}>{label}</strong><AgentStatus state={state} label={status} /></div>
      {usage && <ContextMeter used={usage.used} limit={usage.limit} />}
      {busy && onStop && <Button variant="secondary" onClick={onStop}>Stop</Button>}
    </header>
    <div ref={log} className="fj-agent-log" role="log" aria-label="Agent activity" tabIndex={0} aria-busy={busy || undefined}
      onWheel={touch} onTouchMove={touch} onKeyDown={touch}
      onPointerDown={() => { touched.current = Infinity }} onPointerUp={touch} onPointerCancel={touch}
      onScroll={event => {
        // Replacing parts can clamp scrollTop, so only a reader's own scroll towards the start unpins.
        const node = event.currentTarget
        if (node.scrollHeight - node.scrollTop - node.clientHeight < 32) pinned.current = true
        else if (node.scrollTop < last.current && event.timeStamp - touched.current < 1000) pinned.current = false
        last.current = node.scrollTop
      }}>
      <div ref={list}>
        {parts.map(part => <div key={part.id} data-part={part.type}>
          {part.type === 'user' ? <><strong>You</strong><div>{part.text}</div></> :
            part.type === 'text' ? <StreamingText text={part.text} streaming={part.streaming} /> :
            part.type === 'reasoning' ? <Reasoning streaming={part.streaming} seconds={part.seconds}>{part.text}</Reasoning> :
            part.type === 'tool' ? <ToolCall {...part} /> :
            part.type === 'steps' ? <AgentSteps label={part.label} steps={part.steps} /> :
            <ToolApproval {...part} material="solid" onApprove={() => onApprove?.(part.id)} onDeny={() => onDeny?.(part.id)} />}
        </div>)}
      </div>
    </div>
    {(state === 'error' || state === 'stopped') && onRetry && <div className="fj-agent-retry">
      <span>{state === 'error' ? 'The agent could not finish.' : 'You stopped this run.'}</span>
      <Button variant="secondary" onClick={onRetry}>Retry</Button>
    </div>}
  </section>
}
