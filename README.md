# Fjord UI

An open-source, future-forward UI system by CaskStack for Laravel Go, React 19+ and Inertia. Native by default, server-driven by design, accessible at its core and GPU-enhanced where meaningful. Fjord pairs CSS with React components, standalone JavaScript orbs and optional WebGL2 glass. The packages are local npm workspaces and have not been published.

Read the [vision](VISION.md), [architecture](ARCHITECTURE.md) and [roadmap](ROADMAP.md). Laravel Go integration and modern native browser primitives take priority over generic component expansion.

## Try the studio

Use Node 24 and Python 3 from the project root.

```sh
npm ci
npm test
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [the interactive documentation](http://127.0.0.1:8080/examples/) to switch between four activity states and two color schemes. The test command also compiles the libraries.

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

## Application components

`Button` supports primary, secondary, ghost and danger variants. Set `loading` to disable activation and expose the busy state; provide meaningful visible text such as Saving.

```tsx
import { Button, Badge, Avatar } from '@caskstack/fjord-react'

<Button variant="secondary" loading>Saving</Button>
<Badge tone="success">Ready</Badge>
<Avatar name="Ada Lovelace" />
```

Badge tones are neutral, success and danger. Avatar displays initials and exposes the supplied name to assistive technology. The matching CSS classes can also be used without React.

## Form controls

`Checkbox` and `Switch` use native checkbox inputs; Switch adds switch semantics. `Select` wraps a native select. All accept labels, descriptions, errors, native form attributes and controlled or uncontrolled values.

```tsx
import { Checkbox, Switch, Select } from '@caskstack/fjord-react'
<Switch label="Notifications" name="notifications" defaultChecked />
<Checkbox label="Receive updates" name="updates" />
<Select label="Frequency" name="frequency" defaultValue="daily">
  <option value="daily">Daily</option>
  <option value="weekly">Weekly</option>
</Select>
```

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

## Orb appearances

Choose `appearance="aurora"`, `"glacier"` or `"plasma"` on ThinkingOrb, or pass the same string as the appearance option to mountOrb. Each material uses CSS and preserves the text status. Success and error have shared treatments across all materials.

## Glass

```js
import { mountGlass } from '@caskstack/fjord-glass'
const glass = mountGlass(outputCanvas, paintedSourceCanvas, { highlight: 0.8 })
// On teardown
glass.destroy()
```

Set CSS dimensions on the output and layer it over a fallback image or CSS surface. The renderer refracts a snapshot of a painted canvas. Remount for a new source. It skips WebGL when transparency preferences require an opaque surface. Set motion to false to disable pointer tracking.

## Laravel Go

Laravel Go is the reference backend: it owns validation and authoritative state, while Inertia handles visits and React renders the interface. The current example is local-only and uses sample GET input; POST mutations, durable jobs and streaming are roadmap items, not shipped features.

[Run the Inertia reference application](examples/laravel-go/README.md) to see a real Go route drive an email subject check, form errors and an orb.

## Offline demo and browser checks

Run `npm run studio` after `npm ci` to produce a self-contained `dist/index.html`. Open it directly in a browser. CI also uploads this file as the fjord-studio artifact.

Run `npx playwright install chromium` followed by `npm run test:browser` after building. Alternatively set CHROMIUM_PATH to an installed Chrome executable.

## Contributing

Keep CSS selectors in packages/css, DOM behavior in packages/orbs and React bindings in packages/react. Coordinate shared state changes through tests/components.mjs. Include reduced-motion behavior for new effects. Run npm test before submitting a pull request.

MIT © CaskStack
