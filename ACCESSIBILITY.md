# Accessibility audit

## Sprint 30 keyboard and text resizing checks

Run `npm run test:browser -- keyboard30` after building. Chromium emulates forced colors and reduced motion at 320 CSS pixels. The board test moves a card within and between lanes, checking restored focus and live status text. The grid test tracks the active cell, outline and visible bounds to the last of 10,000 records and back. The dialog test doubles the root font size, checks page width at six widths from 320 to 1280 pixels and follows focus through Browse, the Actions menu and the rename dialog.

These checks cannot verify spoken announcements or physical device behavior. For manual review, repeat the board and grid paths with a screen reader, verify the close button and draft field are announced in order, and try the icon controls with voice input. Review contrast over each glass background in both themes.

## Motion, chart and agent checks

Check these by hand. Automated tests cover the markup but not what a person perceives.

- With a screen reader, open and close an Accordion panel. Content in a closed panel must leave the reading order and the tab order immediately.
- Switch tabs with the arrow keys. The selected tab must still be announced as selected and the underline must not hide the tab label.
- Turn on the system reduced motion setting, then repeat with `data-fjord-motion="none"` on `<html>`. Panels, tabs, alerts and charts must appear in their final state without movement.
- Turn on forced colors and a high contrast setting. Chart series must show flat colors with no halo, and the progress bar must remain visible.
- With a glow finish chart, check that text is not blurred and that the contrast of lines and bars is sufficient on the page background.
- Use the From and To range controls of a brushed chart with a keyboard and a screen reader. Each slider must announce its label and the label at its position. They must stop one label apart. Narrowing the range must clear an inspected label that is out of view. The data table must still list every label.
- Inspect a chart mark with arrow keys, Home, End and Escape and listen for the same readout as with the pointer.
- In an agent run, check that the log (`role="log"`) announces new messages, the status line (`role="status"`) announces each state, the approval group is announced with its title and Escape stops a running agent. Repeat in Vue and in the plain HTML markup.

## Automated audit scope

The audit exercises the built Studio, controls lab and documentation in Chromium. Each scenario runs axe-core 4.14.1 against the visible document with reduced motion enabled. The checks include applicable WCAG 2.0 and 2.1 Level A and AA rules, WCAG 2.2 AA rules and axe best practices. Each scenario also checks for horizontal overflow of the page. Individual tables and code samples may scroll within their own containers.

| Page or state | Viewport | Theme |
| --- | --- | --- |
| Studio, calendar and glass controls | 1280 × 840 | Dark |
| Studio, glass examples expanded | 375 × 840 | Light |
| Standalone controls lab | 1280 × 840 | Dark |
| Standalone controls lab | 375 × 840 | Light |
| Standalone controls lab | 320 × 840 | High contrast |
| Glass designer | 1280 × 840 | Light |
| Glass designer | 320 × 840 | Dark |
| Orb designer | 1280 × 840 | Dark |
| Orb designer | 320 × 840 | Light |
| Material preview | 1280 × 840 | Dark |
| Material preview | 320 × 840 | Light |
| Control gallery | 1280 × 840 | Light |
| Control gallery | 320 × 840 | Dark |
| Campaign calendar | 1280 × 840 | Dark |
| Campaign calendar | 320 × 840 | Light |
| Campaign planner | 1280 × 840 | Light |
| Documentation home | 1280 × 840 | Light |
| Documentation home | 320 × 840 | Dark |
| Glass dropdown, menu open | 320 × 840 | Dark |
| Rename draft dialog | 375 × 840 | Light |
| Rename draft dialog | 1280 × 840 | Dark |
| Calendar, Add event dialog | 320 × 840 | Dark |
| Calendar, Add event dialog | 1280 × 840 | Light |
| Campaign planner | 375 × 840 | Dark |
| Theme designer | 1280 × 840 | Dark |
| Component playground | 375 × 840 | Light |
| Campaign composer, Write panel | 1280 × 840 | Light |
| Campaign composer, Write panel | 375 × 840 | Dark |
| Campaign dashboard, charts and chat | 1280 × 840 | Light |
| Campaign dashboard, charts and chat | 375 × 840 | Dark |
| Campaign workflow, board and notifications | 1280 × 840 | Light |
| Campaign workflow, board and notifications | 375 × 840 | Dark |
| Campaign workflow, filters and virtual grid | 1280 × 840 | Dark |
| Campaign workflow, filters and virtual grid | 375 × 840 | Light |

## Findings

The suite covers 34 scenarios. Each must fit the viewport and have zero violations under the selected axe rules. The following table records earlier fixes. For the results of a specific build, download the **fjord-browser-report** artifact from its Components run and review the axe attachments, including incomplete checks.

The offline Chromium, Firefox and WebKit smoke tests open Actions with the keyboard, check focus on Rename draft, reject whitespace-only input and confirm that Escape returns focus to Actions.

| Finding | Change |
| --- | --- |
| A calendar date with a numeric event badge had visible text that differed from its accessible name. | Render the decorative count separately and retain the full date and event count in the accessible name. |
| Long code samples on narrow screens could not receive keyboard focus. | Make scrollable examples focusable so keyboard users can read the entire line. |
| The playground copy button had a text contrast ratio of 1.08 to 1 in light mode. | Use a dark background and a light foreground on the button in both modes. |
| The editor’s numbered list control showed a label that differed from its accessible name. | Align the visible and spoken labels for this toolbar action. |

## Reproduce the audit

From a fresh checkout, install dependencies and build the release artifacts. Set CHROMIUM_PATH to your Chromium executable if Playwright does not have a browser installed.

```sh
npm ci
npm run build
npm run test:browser -- tests/browser/accessibility.spec.mjs --reporter=html
```

The [audit suite](tests/browser/accessibility.spec.mjs) fails on detected violations. Each Playwright result includes an `axe-results` attachment with the number of passing rules, violations and checks requiring human review. Run `npm run test:browser` for the wider interaction and visual regression suites.

## Limits and follow-up

Automated results do not establish WCAG conformance. In particular, axe may report incomplete contrast checks on gradients, illustrations and refracted backgrounds. Review these with the actual content and theme used by each app. Verify visible labels and accessible names with voice input.

Before a production rollout, use a keyboard and screen reader to check focus order, calendar changes, editor formatting announcements, selection counts, validation and file removal. Verify moving a card without dragging, tracking unread updates, expanding tree nodes and navigating from the first to last grid cell as rows enter and leave the DOM. Check that moving widgets preserves focus, chart data tables are readable and the chat announces responses and cancellation. Check zoom and text resizing, Windows forced colors, mobile Safari with VoiceOver, and Firefox with NVDA. This audit does not cover all browser and assistive technology combinations, custom themes, or the complete Laravel and Livewire application flows.
