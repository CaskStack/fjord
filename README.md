# Fjord UI

An open-source design system by CaskStack. Fjord pairs CSS with React 19 components, standalone JavaScript orbs and optional WebGL2 glass. The packages are local npm workspaces and have not been published.

[Explore Fjord Studio](https://caskstack.github.io/fjord/) · [Campaign workspace](https://caskstack.github.io/fjord/#workspace)

## Component catalog

The React workspace exports 38 components. Import the CSS once. See [the interactive example source](examples/catalog.jsx) for working compositions.

| Area | Components |
| --- | --- |
| Forms | Button, IconButton, ButtonGroup, Field, Label, TextField, Textarea, Checkbox, RadioGroup, Switch, Select |
| Navigation | AppShell, Navbar, Sidebar, Breadcrumb, Tabs, Pagination, Menu, PageHeader, Toolbar |
| Surfaces | Card, Dialog, Drawer, Accordion, Collapsible, EmptyState, Separator |
| Feedback | ThinkingOrb, Spinner, Skeleton, Progress, Badge, Alert, Avatar |
| Data and scheduling | Table, DataTable, Calendar, Scheduler |

Scheduler accepts local date and time strings in YYYY-MM-DD and HH:mm format. Use events and onEventsChange to persist edits in your application. The demo keeps edits in memory. DataTable filters and sorts the rows provided by the caller and uses stable row IDs for selection.

## Try the studio

Use Node 24 and Python 3 from the project root.

```sh
npm ci
npm test
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [the interactive documentation](http://127.0.0.1:8080/examples/) to switch between eight activity states and two color schemes. The test command also compiles the libraries.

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

Pair the orb with visible status text. Listening and speaking accept an amplitude from 0 to 1. The studio simulates voice levels locally without requesting microphone access. Searching and composing have distinct motion treatments. Reduced motion is supported. Use data-fjord-mode="light" or "dark" on the root to override the system theme.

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

[Run the Inertia reference application](examples/laravel-go/README.md) to see a real Go route drive an email subject check, form errors and an orb.

## Offline demo and browser checks

Run `npm run studio` after `npm ci` to produce a self-contained `dist/index.html`. Open it directly in a browser. CI also uploads this file as the fjord-studio artifact.

Run `npx playwright install chromium` followed by `npm run test:browser` after building. Alternatively set CHROMIUM_PATH to an installed Chrome executable.

## Contributing

Keep CSS selectors in packages/css, DOM behavior in packages/orbs and React bindings in packages/react. Coordinate shared state changes through tests/components.mjs. Include reduced-motion behavior for new effects. Run npm test before submitting a pull request.

MIT © CaskStack
