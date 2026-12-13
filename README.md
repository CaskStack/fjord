# Fjord UI

An open-source design system by CaskStack. The first alpha pairs CSS with React 19 components and a small standalone JavaScript orb. The packages are local npm workspaces and have not been published.

## Try the orb

Use Node 24 and Python 3 from the project root.

```sh
npm ci
npm test
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [the demo](http://127.0.0.1:8080/examples/) to switch between four activity states and two color schemes. The test command also compiles the libraries.

## React and Inertia

Import the stylesheet once in your app entry point. This example takes a page prop from an Inertia application. The server owns the job status.

```tsx
import '@caskstack/fjord-css'
import { Card, ThinkingOrb, type OrbState } from '@caskstack/fjord-react'

export default function Activity({ state }: { state: OrbState }) {
  return <Card glass><ThinkingOrb state={state} /> {state}</Card>
}
```

Button defaults to type="button". TextField connects the label, description and validation error to its input.

## Plain JavaScript

Load packages/css/style.css, provide a host with id="activity" and use the built module.

```js
import { mountOrb } from '@caskstack/fjord-orbs'
const orb = mountOrb(document.querySelector('#activity'), { size: 80 })
orb.update({ state: 'thinking' })
// When work completes
orb.update({ state: 'success' })
// On teardown
orb.destroy()
```

Pair the orb with visible status text. Only the thinking state animates, and only when motion preferences permit. Use data-fjord-mode="light" or "dark" on the root to override the system theme.

## Next milestones

1. Verify keyboard, screen reader and motion behavior in real browsers.
2. Build a Laravel Go and Inertia example with server validation and job updates.
3. Pilot scheduling controls, then evaluate optional WebGL effects.

## Contributing

Keep CSS selectors in packages/css, DOM behavior in packages/orbs and React bindings in packages/react. Coordinate shared state changes through tests/components.mjs. Include reduced-motion behavior for new effects. Run npm test before submitting a pull request.

MIT © CaskStack
