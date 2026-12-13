# Architecture

## Boundaries

| Layer | Responsibility |
| --- | --- |
| Laravel Go | Routes, authentication, authorization, validation, persistence, job lifecycle |
| Inertia | Page props, navigation, form visits and server response reconciliation |
| React 19+ | Rendering, local state, accessible components and temporary interaction state |
| Fjord CSS | Tokens, layout, native control styling, materials and preferences |
| Optional effects | Standalone orbs and WebGL2 glass; no business logic |

The server is authoritative. Never infer authorization from UI state. Keep secrets on the server. Do not put sensitive input in GET URLs; the current subject demo explicitly uses sample text only.

## Current packages

- packages/css: cascade-layered CSS, light/dark tokens, native controls and orb materials.
- packages/react: typed React bindings, Button, Card, TextField, ThinkingOrb, Badge, Avatar, Switch, Checkbox and Select.
- packages/orbs: standalone DOM activity indicator.
- packages/glass: optional WebGL2 canvas refraction with fallback and cleanup.
- examples: static/offline Studio; HTML/CSS previews do not replace React integration tests.
- examples/laravel-go: actual Laravel Go routes and Inertia React application.

## Request and activity lifecycle

1. React submits a user action via Inertia.
2. Laravel Go authorizes and validates the request and returns authoritative page props or errors.
3. Client visit lifecycle drives transient pending state; completion, cancellation and failure must clear it.
4. Render server results and accessible status text. Optimistic updates must reconcile or roll back.

Current reference: GET subject check, server validation and a pending orb driven by onStart/onFinish. It is a local demo with in-memory sessions and ephemeral key, not a production deployment. Concurrent visits, cancellation, POST/CSRF, persistent jobs, streaming and authentication examples remain to be verified or implemented.

## Browser primitives

Prefer native dialog (showModal, close/cancel, focus restoration), popover (feature detection and dismissal), native forms and semantic navigation. Tabs need explicit keyboard semantics; a popover alone is not an ARIA menu. Evaluate CSS anchor positioning, container queries, OKLCH and View Transitions with fallbacks and reduced-motion behavior. Do not require experimental APIs for essential functionality.

## Integration evolution

Start with a typed reference workflow and documented Inertia contracts before extracting an adapter package. Avoid duplicate React and Inertia dependencies; keep integration optional. React Actions/useOptimistic/useActionState and Suspense require demonstrated interoperability with the actual Inertia version. For future job/streaming protocols, define authorization, cancellation, reconnect, ordering and terminal states before UI bindings. Do not conflate a navigation visit with a durable server job.

## Quality gates

Preserve existing API compatibility, native semantics, keyboard operation, visible focus, reduced motion/transparency and forced colors. Test unit/DOM semantics, real browser behavior and Go routes; add end-to-end Laravel Go browser tests. Validate production build, fallback paths and resource cleanup. Manual assistive-technology testing and performance budgets remain outstanding.

## Audit baseline

At commit 67ac64c, the existing Components workflow passed (run 49097595156). The architecture is aligned but incomplete: basic server-driven example, no reusable Inertia adapter, no native overlays, no streaming/job contract, no demonstrated React optimistic workflow. Existing components remain; prioritize integration over catalog breadth.
