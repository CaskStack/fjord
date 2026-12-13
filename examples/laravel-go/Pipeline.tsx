import { router } from '@inertiajs/react'
import { useState, type FormEvent } from 'react'
import { Card, GlassButton, GlassSelect } from '@caskstack/fjord-react'

type PipelineProps = {
  stages: string[]
  stage: number
  version: number
  errors: { stage?: string }
}

export function Pipeline({ stages, stage, version, errors }: PipelineProps) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  function interrupted() {
    setFailed(true)
    return false
  }
  function move(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || failed) return
    const destination = new FormData(event.currentTarget).get('stage')
    if (typeof destination !== 'string') return
    setBusy(true)
    router.post('/pipeline', {stage: destination, version}, {
      preserveScroll: true,
      onNetworkError: interrupted,
      onHttpException: interrupted,
      onCancel: interrupted,
      onFinish: () => setBusy(false),
    })
  }

  return <main data-fjord-background="fjord" data-fjord-material="frosted">
    <Card className="draft-card">
      <small>Campaign planning</small>
      <h1>Harvest weekend</h1>
      <p>Move this sample campaign one stage at a time. Changes last for this session.</p>
      <ol>
        {stages.map((name, index) => <li key={name} aria-current={stage === index ? 'step' : undefined}>
          {stage === index ? <strong>{name} · Current</strong> : name}
        </li>)}
      </ol>
      <form onSubmit={move} method="post" action="/pipeline" aria-busy={busy}>
        <div className="fj-field">
          <label htmlFor="stage">Move to</label>
          <GlassSelect key={version} name="stage" id="stage" required defaultValue="" disabled={busy || failed}
            aria-invalid={errors.stage ? true : undefined} aria-describedby={errors.stage ? 'stage-error' : undefined}>
            <option disabled value="">Choose a stage</option>
            {stages.map((name, i) => Math.abs(i-stage) === 1 && <option key={name}>{name}</option>)}
          </GlassSelect>
          {!failed && errors.stage && <span role="alert" id="stage-error">{errors.stage}</span>}
        </div>
        <GlassButton type="submit" disabled={busy || failed}>Move campaign</GlassButton>
      </form>
      {failed ? <p role="alert">Could not confirm this move. <a href="/pipeline">Reload the campaign</a></p>
        : <p role="status"><span className="fj-liquid fj-liquid-badge">Current stage · {stages[stage]}</span></p>}
      <a href="/">Open the draft editor</a>
    </Card>
  </main>
}
