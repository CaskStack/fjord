import { MaterialPicker } from './MaterialPicker'
import { Dashboard } from './Dashboard'
import { Pipeline } from './Pipeline'
import { createInertiaApp, router } from '@inertiajs/react'
import { startTransition, useOptimistic, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import '@caskstack/fjord-css'
import { Button, Card, FjordProvider, GlassButton, GlassInput, ThinkingOrb, type FjordMaterial } from '@caskstack/fjord-react'
import { InboxPreview } from './InboxPreview'
import { Review } from './Review'
import './app.css'

type SubjectProps = {
  savedSubject: string
  revision: number
  errors: { subject?: string }
}

const messages = {
  idle: 'Ready to edit.',
  saving: 'Saving draft…',
  checking: 'Checking the saved draft…',
  saved: 'Draft saved.',
  cancelled: 'Save cancelled.',
  validation: 'Check your subject.',
  failed: 'Could not save. Try again.',
  changed: 'The saved version changed. Review it before trying again.',
  unknown: 'Could not verify the save. Check your connection and try again.',
}

type Phase = keyof typeof messages

function Subject({ savedSubject, revision, errors }: SubjectProps) {
  const [material, setMaterial] = useState<FjordMaterial>('glass')
  const [subject, setSubject] = useState(savedSubject)
  const [phase, setPhase] = useState<Phase>(errors.subject ? 'validation' : 'idle')
  // Never treat the proposed subject as the server-confirmed revision.
  const [preview, propose] = useOptimistic<string | null>(null)
  const saveButton = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const locked = useRef(false)
  const cancel = useRef<(() => void) | null>(null)
  const subjectError = phase === 'validation' ? errors.subject : undefined
  const pending = phase === 'saving' || phase === 'checking'
  const failed = phase === 'validation' || phase === 'failed' || phase === 'unknown' || phase === 'changed'
  const orbState = pending ? 'thinking' : failed ? 'error' : phase === 'saved' ? 'success' : 'idle'

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!locked.current && !dialog.current?.open) dialog.current?.showModal()
  }

  function finish(next: Phase) {
    locked.current = false
    cancel.current = null
    setPhase(next)
    requestAnimationFrame(() => {
      if (!locked.current && !dialog.current?.open) {
        const target = next === 'validation' ? field : saveButton
        target.current?.focus()
      }
    })
  }

  // Cancelling the visit cannot roll back a write already committed by the server.
  // Re-read its revision before enabling another submission. Never silently retry a POST.
  function reconcile(interruption: 'failed' | 'cancelled') {
    cancel.current = null
    setPhase('checking')
    router.get('/', {}, {
      replace: true,
      preserveScroll: true,
      preserveState: true,
      onSuccess: ({ props }) => {
        if (typeof props.revision !== 'number' || typeof props.savedSubject !== 'string') {
          finish('unknown')
        } else if (props.revision > revision && props.savedSubject === subject.trim()) {
          setSubject(props.savedSubject)
          finish('saved')
        } else if (props.revision !== revision || props.savedSubject !== savedSubject) {
          finish('changed')
        } else {
          finish(interruption)
        }
      },
      onError: () => finish('validation'),
      onCancel: () => finish('unknown'),
      onHttpException: () => { finish('unknown'); return false },
      onNetworkError: () => { finish('unknown'); return false },
    })
  }

  function save() {
    if (locked.current || !dialog.current?.open) return
    locked.current = true
    dialog.current.close()
    setPhase('saving')
    // The optimistic preview lives only for this visit, including on cancellation.
    let endPreview!: () => void
    const visit = new Promise<void>(resolve => { endPreview = resolve })
    startTransition(async () => {
      propose(subject.trim())
      await visit
    })
    let interruption: 'cancelled' | 'failed' | undefined
    router.post('/draft', { subject, revision }, {
      replace: true,
      preserveState: true,
      preserveScroll: true,
      onCancelToken: token => { cancel.current = token.cancel },
      onCancel: () => { interruption = 'cancelled' },
      onNetworkError: () => { interruption = 'failed'; return false },
      onHttpException: () => { interruption = 'failed'; return false },
      onError: () => finish('validation'),
      onSuccess: ({ props }) => {
        if (typeof props.savedSubject !== 'string' || typeof props.revision !== 'number' || props.revision <= revision) {
          interruption = 'failed'
          return
        }
        if (props.savedSubject !== subject.trim()) {
          finish('changed')
          return
        }
        setSubject(props.savedSubject)
        finish('saved')
      },
      onFinish: () => {
        endPreview()
        const reason = interruption
        if (reason) queueMicrotask(() => reconcile(reason))
      },
    })
  }

  return <FjordProvider material={material} background="glacier">
    <main>
      <Card className="draft-card">
        <header>
          <ThinkingOrb state={orbState} label={messages[phase]} size={72} appearance="dots" />
          <div>
            <small>Fjord UI / Laravel Go</small>
            <h1>Email draft</h1>
          </div>
          <MaterialPicker value={material} onChange={setMaterial} />
        </header>
        <form method="post" action="/draft" onSubmit={review} aria-busy={pending}>
          <div className="fj-field">
            <label htmlFor="subject">Email subject</label>
            <GlassInput
              ref={field}
              id="subject"
              name="subject"
              value={subject}
              onChange={event => { setSubject(event.target.value); setPhase('idle') }}
              aria-invalid={subjectError ? true : undefined}
              aria-describedby={subjectError ? 'subject-help subject-error' : 'subject-help'}
              readOnly={pending}
            />
            <span id="subject-help">Use up to 60 characters. Saving a draft won't send an email.</span>
            {subjectError && <span role="alert" id="subject-error">{subjectError}</span>}
          </div>
          <div className="actions">
            <GlassButton ref={saveButton} type="submit" disabled={pending}>Save draft</GlassButton>
            {phase === 'saving' && <Button variant="secondary" onClick={() => cancel.current?.()}>Cancel save</Button>}
          </div>
        </form>
        <p className={failed ? 'error' : ''} aria-hidden="true">{messages[phase]}</p>
        {preview && phase === 'saving' && (
          <p data-testid="pending-subject"><strong>Pending change</strong> · {preview}</p>
        )}
        <section>
          <small>Last saved · Revision <span id="revision">{revision}</span></small>
          <p id="saved-subject">{savedSubject || 'No draft saved yet.'}</p>
        </section>
      </Card>
      {revision > 0 && <Review key={revision} revision={revision} pending={pending} />}
      <InboxPreview subject={subject} savedSubject={savedSubject} />
      <dialog
        className="fj-modal fj-pane"
        ref={dialog}
        aria-labelledby="review-title"
        aria-describedby="review-text"
        onClose={() => { if (!locked.current) saveButton.current?.focus() }}
      >
        <h2 id="review-title">Save draft?</h2>
        <p id="review-text">{subject.trim() || 'Empty subject'}</p>
        <div className="actions">
          <Button variant="secondary" onClick={() => dialog.current?.close()}>Cancel</Button>
          <Button onClick={save}>Confirm save</Button>
        </div>
      </dialog>
    </main>
  </FjordProvider>
}

createInertiaApp({
  resolve: name => name === 'Dashboard' ? Dashboard : name === 'Pipeline' ? Pipeline : Subject,
  setup({ el, App, props }) {
    createRoot(el).render(<App {...props} />)
  },
})
