# Roadmap

Status is based on the feature branch at 67ac64c; planned work is not implemented.

## Completed baseline

- CSS, React 19, standalone orbs, optional WebGL2 glass and offline Studio.
- Laravel Go/Inertia subject-check reference application.
- Native form controls, button variants, badges and initials avatars.
- Existing DOM, browser and Go CI checks passed at the baseline.

## P0 — Laravel Go reference workflow

Extend the reference app with a real POST mutation, server validation, CSRF handling and authoritative response reconciliation. Demonstrate pending, cancellation, failure and retry without duplicate submissions. Add typed page props and end-to-end browser coverage. Keep sensitive input out of URLs. Document local versus production settings.

Acceptance: Go route tests and browser tests exercise successful and rejected mutations, keyboard use and pending cleanup; no second API or client source of truth.

## P1 — Native browser primitives

Implement a native dialog integrated with a server-backed confirmation workflow. Evaluate popover for contextual controls, with focus restoration, Escape dismissal, feature detection and fallback. Add View Transitions as optional enhancement respecting reduced motion. Avoid generic menu abstractions until a real workflow needs them.

Acceptance: keyboard and focus tests, unsupported-feature fallback, no new runtime dependency without justification.

## P2 — React/Inertia integration

Document visit lifecycle, errors, cancellation and concurrent requests. Prototype React 19 optimistic patterns only where compatible with Inertia; test rollback and server reconciliation. Extract an optional integration package only after reusable contracts emerge.

## P3 — Real activity and AI-native interfaces

Define job IDs, queued/running/terminal states, progress, authorization, cancellation and reconnect semantics. Bind orbs and visible status to real activity. Prototype streaming results and explicit human approval workflows; test disconnects and stale events.

## P4 — Materials, tokens and Studio

Extend semantic tokens without breaking existing names. Document CSS-first materials and fallback behavior. Add Studio previews for actual workflows and remaining components; measure rendering cost and accessibility. WebGPU remains optional research.

## P5 — Distribution and production readiness

Publish only after API review, package export/build verification, browser support matrix, accessibility review, integration documentation and release policy. Add production reference configuration and security guidance.

## Deferred

Generic component catalog expansion (Tabs, Dropdown, Toast, Skeleton and others) is demand-driven. Do not prioritize it ahead of P0/P1. No release date or version is committed by this roadmap.
