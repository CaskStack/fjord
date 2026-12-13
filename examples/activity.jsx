import React, { useEffect, useRef, useState } from 'react'
import { ActivityPanel, Button, TextField } from '@caskstack/fjord-react'

const sample = 'Your invitation to the winter cellar tasting'

// Each check runs on demand, so cancelling skips the remaining checks.
const checks = [
  subject => subject.trim()
    ? { result: 'The subject contains text.' }
    : { error: 'Enter a subject before requesting approval.' },
  subject => /{{|}}/.test(subject)
    ? { error: 'Replace the unfinished merge field before approval.' }
    : { result: 'No unresolved double-brace fields found.' },
  subject => {
    const count = Array.from(subject.trim()).length
    return { result: count > 60
      ? `${count} characters. Consider shortening the subject for narrow screens.`
      : `${count} characters. Within the 60-character preview target.` }
  },
  subject => ({ result: /[!?]{2,}/.test(subject)
    ? 'Consider removing repeated punctuation.'
    : 'No repeated question marks or exclamation points found.' }),
]

function advance(job, change) {
  return { ...job, ...change, version: job.version + 1 }
}

function takeStep(job, subject) {
  if (job.state === 'queued') return advance(job, { state: 'running', progress: 10 })
  const { result, error } = checks[job.results.length](subject)
  if (error) return advance(job, { state: 'failed', progress: 100, results: [...job.results, error] })
  const results = [...job.results, result]
  return advance(job, {
    results,
    state: results.length === checks.length ? 'awaiting_approval' : 'running',
    progress: Math.round(100 * results.length / checks.length),
  })
}

export default function ReviewDemo() {
  const [subject, setSubject] = useState(sample)
  const [revision, setRevision] = useState(1)
  const [job, setJob] = useState(null)
  const sequence = useRef(0)

  useEffect(() => {
    if (job?.state !== 'queued' && job?.state !== 'running') return
    // Space out local work to make cancellation and incremental results observable.
    const timer = setTimeout(() => {
      setJob(current => current === job ? takeStep(job, subject) : current)
    }, 480)
    return () => clearTimeout(timer)
  }, [job, subject])

  function edit(value) {
    setSubject(value)
    setRevision(previous => previous + 1)
    setJob(null)
  }

  function start() {
    setJob({
      id: 'preview-' + (++sequence.current),
      revision,
      version: 1,
      state: 'queued',
      progress: 0,
      results: [],
    })
  }

  function transition(state) {
    setJob(current => {
      if (!current || current !== job || current.revision !== revision) return current
      const allowed = state === 'approved'
        ? current.state === 'awaiting_approval'
        : ['queued', 'running', 'awaiting_approval'].includes(current.state)
      return allowed ? advance(current, { state }) : current
    })
  }

  return <div className="review-grid">
    <div className="review-compose">
      <div className="review-envelope">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="3" />
          <path d="M3 6l9 7 9-7" />
        </svg>
        <strong>North Coast</strong>
        <span>Draft {revision}</span>
      </div>
      <TextField label="Campaign subject" value={subject} maxLength={160}
        onChange={event => edit(event.target.value)}
        description="Editing the draft clears any previous review." />
      <p>Try <code>{'Hello {{name}}'}</code> to see a failed check. Replace the merge field and run the review again.</p>
      <div className="review-note">
        <Button variant="secondary" onClick={() => edit(sample)}>Reset demo</Button>
        <span>Local checks only. No AI requests or email sends.</span>
      </div>
    </div>
    <div className="review-output">
      <ActivityPanel job={job} onStart={start}
        onCancel={() => transition('cancelled')}
        onApprove={() => transition('approved')} />
    </div>
  </div>
}
