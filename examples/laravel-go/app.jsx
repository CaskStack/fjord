import { createInertiaApp, router } from '@inertiajs/react'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@caskstack/fjord-css'
import { Card, TextField, Button, ThinkingOrb } from '@caskstack/fjord-react'
import './app.css'

function Subject({ subject, state, message }) {
  const [pending, setPending] = useState(false)

  function check(event) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('subject')
    router.get('/', { subject: value }, {
      onStart: () => setPending(true),
      onFinish: () => setPending(false),
    })
  }

  return (
    <main>
      <Card glass>
        <ThinkingOrb
          state={pending ? 'thinking' : state}
          label={pending ? 'Checking subject' : message}
          appearance="aurora"
          size={88}
        />
        <p>Fjord UI / Laravel Go</p>
        <h1>Subject line check</h1>
        <form action="/" method="get" onSubmit={check}>
          <TextField
            name="subject"
            defaultValue={subject}
            label="Email subject"
            description="Try a sample of up to 60 characters. It will appear in the URL."
            error={!pending && state === 'error' ? message : undefined}
          />
          <Button type="submit" disabled={pending}>{pending ? 'Checking…' : 'Check subject'}</Button>
          {!pending && state !== 'error' && <span>{message}</span>}
        </form>
      </Card>
    </main>
  )
}

createInertiaApp({
  resolve: () => Subject,
  setup({ el, App, props }) {
    createRoot(el).render(<App {...props} />)
  },
})
