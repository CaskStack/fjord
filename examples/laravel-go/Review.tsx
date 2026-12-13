import { router } from '@inertiajs/react'
import { ActivityPanel, Button, type ActivityJob } from '@caskstack/fjord-react'
import { useEffect, useRef, useState } from 'react'

type Action = 'start' | 'cancel' | 'approve'
type Snapshot = { revision?: number; job: ActivityJob | null; error?: string }
type Status = 'loading' | 'ready' | 'unavailable' | 'changed'

async function request(
  revision: number, id: string, signal: AbortSignal, action?: Action,
): Promise<Snapshot> {
  const headers = new Headers({ Accept: 'application/json' })
  if (action) {
    const token = document.cookie.split('; ').find(entry => entry.startsWith('XSRF-TOKEN='))
    if (token) headers.set('X-XSRF-TOKEN', decodeURIComponent(token.slice('XSRF-TOKEN='.length)))
    headers.set('Content-Type', 'application/json')
  }
  const response = await fetch(action ? '/review/' + action : '/review', {
    signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]),
    headers,
    cache: 'no-store',
    method: action ? 'POST' : 'GET',
    body: action ? JSON.stringify({ revision, id }) : undefined,
  })
  const data: Snapshot = await response.json()
  if (!response.ok && !data.error) throw new Error('Request failed')
  if (data.job !== null && (!data.job?.id || !Array.isArray(data.job.results))) {
    throw new Error('Invalid review response')
  }
  return data
}

// The parent keys this component by saved revision. Each revision has one
// request stream, independent of edits still in the draft form.
export function Review({ revision, pending }: { revision: number; pending: boolean }) {
  const [job, setJob] = useState<ActivityJob | null>(null)
  const [status, setStatus] = useState<Status>('loading')
  const [error, setError] = useState('')
  const run = useRef<(action?: Action) => void>(() => {})

  useEffect(() => {
    let current: ActivityJob | null = null
    let active: AbortController | undefined
    let timer: number | undefined
    let writing = false
    let uncertain: Action | undefined

    async function refresh(action?: Action) {
      if (writing) return
      // A button click supersedes a poll. Only the latest request can publish.
      window.clearTimeout(timer)
      active?.abort()
      active = new AbortController()
      const { signal } = active
      writing = Boolean(action)
      if (action) {
        setStatus('loading')
        setError('')
      }

      try {
        const snapshot = await request(revision, action === 'start' ? '' : current?.id ?? '', signal, action)
        if (signal.aborted) return
        const next = snapshot.job
        if ((snapshot.revision !== undefined && snapshot.revision !== revision) ||
            (next && next.revision !== revision)) {
          setStatus('changed')
          setError('The saved draft has changed. Refresh to review the latest version.')
          setJob(null)
          return
        }
        // Versions increase within a job. A retry starts a new job at version one.
        if (next && next.id === current?.id && next.version < current.version) {
          timer = window.setTimeout(refresh, 400)
          return
        }
        const unconfirmed =
          (uncertain === 'start' && (!next || next.id === current?.id)) ||
          (uncertain === 'approve' && next?.state !== 'approved') ||
          (uncertain === 'cancel' && next?.state !== 'cancelled')
        uncertain = undefined
        current = next
        setJob(next)
        setStatus('ready')
        if (snapshot.error || action) setError(snapshot.error ?? '')
        else if (unconfirmed) setError('Could not confirm the change. Check the latest status and try again.')
        else if (!next || next.state !== 'running') setError('')
        if (next?.state === 'queued' || next?.state === 'running') {
          timer = window.setTimeout(refresh, 400)
        }
      } catch {
        if (signal.aborted) return
        if (action) {
          // The server may have committed before the response was lost.
          // Reconcile with a single read. Never retry a write automatically.
          uncertain = action
          timer = window.setTimeout(refresh, 0)
        } else {
          setError('Could not retrieve the review. Check your connection and retry.')
          setStatus('unavailable')
        }
      } finally {
        if (!signal.aborted) writing = false
      }
    }

    run.current = refresh
    void refresh()
    return () => {
      window.clearTimeout(timer)
      active?.abort()
    }
  }, [revision])

  return (
    <div id="draft-review">
      <ActivityPanel
        job={job}
        onStart={job?.state === 'approved' ? undefined : () => run.current('start')}
        onCancel={() => run.current('cancel')}
        onApprove={() => run.current('approve')}
        busy={pending || status !== 'ready'}
        error={error}
      />
      {job?.state === 'approved' && <p>Approval applies to this saved revision only. Save a new revision to review changes.</p>}
      {status === 'unavailable' && (
        <Button disabled={pending} onClick={() => {
          setError('')
          setStatus('loading')
          run.current()
        }}>Retry status</Button>
      )}
      {status === 'changed' && (
        <Button disabled={pending} onClick={() => router.reload()}>Refresh draft</Button>
      )}
    </div>
  )
}
