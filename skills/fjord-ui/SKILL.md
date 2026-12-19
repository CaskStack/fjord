---
name: fjord-ui
description: Build interfaces with Fjord UI, a zero-runtime-dependency React and Vue design system with liquid glass materials. Use when adding, styling or reviewing Fjord components, tokens, motion or accessibility in a project.
---

# Fjord UI 2.5.0

Fjord is a React 19 and Vue 3 design system built on native DOM and CSS. Components live in the `fjord` cascade layer and are themed with `--fj-*` tokens.

## Install

```sh
npm install https://caskstack.github.io/fjord/npm/css.tgz https://caskstack.github.io/fjord/npm/react.tgz
```

Charts, workspace components and Vue ship as `charts.tgz`, `workspace.tgz` and `vue.tgz` next to the others. Save the archives with the release manifest at https://caskstack.github.io/fjord/npm/release.json.

## Set up

```jsx
import '@caskstack/fjord-css' // once, at the app root
import { FjordProvider } from '@caskstack/fjord-react'

<FjordProvider material="glass" theme="dark" background="aurora">...</FjordProvider>
```

Materials: crystal, glass, frosted, elevated, solid. Set `data-fjord-material="solid"` for an opaque surface.

## Rules

- Add no new dependencies. Do not use Tailwind or animation libraries.
- Use `--fj-*` tokens, not hard-coded colors, durations or easings. The one ease-out curve is `--fj-motion-ease`.
- Gate motion behind `prefers-reduced-motion: no-preference` and `data-fjord-motion=none|reduced` on any ancestor. UI durations stay under 300ms.
- Keep real roles, keyboard operation, visible focus and `aria-live` for changing values. Every gesture needs a keyboard alternative.
- Respect forced-colors, `data-fjord-material=solid` and `data-fjord-preset=contrast`.

## Look things up

- Index: https://caskstack.github.io/fjord/llms.txt
- Structured registry with props and examples: https://caskstack.github.io/fjord/registry.json
- Read-only MCP server (`npx --yes --package=https://caskstack.github.io/fjord/npm/mcp.tgz fjord-mcp`): search components, inspect props, generate examples.
- Manual: https://caskstack.github.io/fjord/docs/2.5.0/

## Components

### Liquid glass

- [GlassDock](https://caskstack.github.io/fjord/docs/2.5.0/#GlassDock) Move between destinations using ordinary links in a compact glass navigation bar.
- [GlassDropdown](https://caskstack.github.io/fjord/docs/2.5.0/#GlassDropdown) Open Actions with a keyboard, pointer or touch. Watch the menu grow from the button, then choose Rename draft. Escape folds the dialog back into Actions.
- [GlassDialog](https://caskstack.github.io/fjord/docs/2.5.0/#GlassDialog) Choose Actions, then Rename draft. Press Escape to fold the dialog back into Actions. Focus returns immediately.
- [GlassToast](https://caskstack.github.io/fjord/docs/2.5.0/#GlassToast) Announce a result without moving focus away from the current task.
- [GlassRail](https://caskstack.github.io/fjord/docs/2.5.0/#GlassRail) Stack glass navigation links that wrap on smaller screens.
- [GlassFloatingPanel](https://caskstack.github.io/fjord/docs/2.5.0/#GlassFloatingPanel) Open an anchored glass panel without blocking the page.
- [GlassSegmentedControl](https://caskstack.github.io/fjord/docs/2.5.0/#GlassSegmentedControl) Select one workspace view with a glass switcher.
- [GlassRadioGroup](https://caskstack.github.io/fjord/docs/2.5.0/#GlassRadioGroup) Choose one form value from individual glass controls.
- [GlassButton](https://caskstack.github.io/fjord/docs/2.5.0/#GlassButton) Place a translucent action over a varied background.
- [GlassButtonGroup](https://caskstack.github.io/fjord/docs/2.5.0/#GlassButtonGroup) Combine related buttons in a shared glass surface.
- [GlassInput](https://caskstack.github.io/fjord/docs/2.5.0/#GlassInput) Give a native text or search input a refractive edge.
- [GlassSelect](https://caskstack.github.io/fjord/docs/2.5.0/#GlassSelect) Choose an option with a glass field and the browser’s native picker.
- [GlassSlider](https://caskstack.github.io/fjord/docs/2.5.0/#GlassSlider) Adjust a numeric setting on a glass range track.
- [GlassSwitch](https://caskstack.github.io/fjord/docs/2.5.0/#GlassSwitch) Show a binary setting with a sliding glass switch.
- [GlassCheckbox](https://caskstack.github.io/fjord/docs/2.5.0/#GlassCheckbox) Include a single selectable option in a glass form.
- [GlassTextarea](https://caskstack.github.io/fjord/docs/2.5.0/#GlassTextarea) Write a longer message inside a rounded glass field.
- [GlassBadge](https://caskstack.github.io/fjord/docs/2.5.0/#GlassBadge) Mark a category or short status with a glass pill.
- [GlassIconButton](https://caskstack.github.io/fjord/docs/2.5.0/#GlassIconButton) Fit a named icon action into a compact glass button.
- [GlassTabs](https://caskstack.github.io/fjord/docs/2.5.0/#GlassTabs) Switch glass panels with arrow keys, Home and End while preserving edits.

### Materials

- [FjordProvider](https://caskstack.github.io/fjord/docs/2.5.0/#FjordProvider) Set a shared surface, color mode and background for a section or an entire app.
- [AmbientBackground](https://caskstack.github.io/fjord/docs/2.5.0/#AmbientBackground) Fill a section with a slow mesh gradient, film grain or fluted glass behind the content.

### Forms

- [Slider](https://caskstack.github.io/fjord/docs/2.5.0/#Slider) Adjust a value on a native range input.
- [RangeSlider](https://caskstack.github.io/fjord/docs/2.5.0/#RangeSlider) Choose lower and upper limits with two keyboard-accessible thumbs.
- [Stepper](https://caskstack.github.io/fjord/docs/2.5.0/#Stepper) Enter a number directly or adjust it with the increment and decrement buttons.
- [SplitButton](https://caskstack.github.io/fjord/docs/2.5.0/#SplitButton) Pair a primary action with a menu of alternatives.
- [RichTextEditor](https://caskstack.github.io/fjord/docs/2.5.0/#RichTextEditor) Format a message with bold, italic, underline and lists.
- [Autocomplete](https://caskstack.github.io/fjord/docs/2.5.0/#Autocomplete) Filter choices and select one result with the keyboard or pointer.
- [MultiSelect](https://caskstack.github.io/fjord/docs/2.5.0/#MultiSelect) Search a list and remove selected values individually.
- [FileUpload](https://caskstack.github.io/fjord/docs/2.5.0/#FileUpload) Choose or drop files and review them before upload.
- [DatePicker](https://caskstack.github.io/fjord/docs/2.5.0/#DatePicker) Choose a calendar date using the native date control.
- [TimePicker](https://caskstack.github.io/fjord/docs/2.5.0/#TimePicker) Choose a local time without converting to UTC.
- [DateRangePicker](https://caskstack.github.io/fjord/docs/2.5.0/#DateRangePicker) Select a start and end date with an ordering check.
- [Button](https://caskstack.github.io/fjord/docs/2.5.0/#Button) Trigger an action or submit a form. The default type prevents accidental submission.
- [IconButton](https://caskstack.github.io/fjord/docs/2.5.0/#IconButton) Name an action that uses only a symbol or icon.
- [ButtonGroup](https://caskstack.github.io/fjord/docs/2.5.0/#ButtonGroup) Give related actions a shared accessible name.
- [Field](https://caskstack.github.io/fjord/docs/2.5.0/#Field) Arrange a custom control, visible label and supporting text.
- [Label](https://caskstack.github.io/fjord/docs/2.5.0/#Label) Associate a visible name with a form control.
- [TextField](https://caskstack.github.io/fjord/docs/2.5.0/#TextField) Collect one line of text with linked help and validation feedback.
- [Textarea](https://caskstack.github.io/fjord/docs/2.5.0/#Textarea) Collect a multiline message with an associated label and optional error.
- [Checkbox](https://caskstack.github.io/fjord/docs/2.5.0/#Checkbox) Let a user opt into an independent choice.
- [RadioGroup](https://caskstack.github.io/fjord/docs/2.5.0/#RadioGroup) Present mutually exclusive choices under a shared legend.
- [Switch](https://caskstack.github.io/fjord/docs/2.5.0/#Switch) Express an on or off setting with a labeled native checkbox.
- [Select](https://caskstack.github.io/fjord/docs/2.5.0/#Select) Offer a compact native choice list with built-in field feedback.
- [HoldButton](https://caskstack.github.io/fjord/docs/2.5.0/#HoldButton) Confirm a destructive action by pressing and holding, with a fill that shows the time left.
- [SlideToConfirm](https://caskstack.github.io/fjord/docs/2.5.0/#SlideToConfirm) Confirm by dragging a thumb to the end of a track.

### Navigation

- [CommandCenter](https://caskstack.github.io/fjord/docs/2.5.0/#CommandCenter) Prioritize commands for the active selection or view.
- [TreeView](https://caskstack.github.io/fjord/docs/2.5.0/#TreeView) Navigate nested choices with arrow keys and typeahead.
- [GlassNav](https://caskstack.github.io/fjord/docs/2.5.0/#GlassNav) Place navigation links in a translucent navigation landmark.
- [FloatingToolbar](https://caskstack.github.io/fjord/docs/2.5.0/#FloatingToolbar) Keep actions near the bottom of a scrolling region.
- [CommandPalette](https://caskstack.github.io/fjord/docs/2.5.0/#CommandPalette) Search actions by label and keywords, then activate a result with Enter.
- [AppShell](https://caskstack.github.io/fjord/docs/2.5.0/#AppShell) Arrange a header, optional sidebar and content with a skip link.
- [Navbar](https://caskstack.github.io/fjord/docs/2.5.0/#Navbar) Group primary links in a named navigation landmark.
- [Sidebar](https://caskstack.github.io/fjord/docs/2.5.0/#Sidebar) Present vertical navigation for a workspace.
- [Breadcrumb](https://caskstack.github.io/fjord/docs/2.5.0/#Breadcrumb) Show a path to the current page.
- [Tabs](https://caskstack.github.io/fjord/docs/2.5.0/#Tabs) Switch related panels with the keyboard while keeping their contents mounted.
- [Pagination](https://caskstack.github.io/fjord/docs/2.5.0/#Pagination) Move through a one-based sequence with Previous and Next buttons.
- [Menu](https://caskstack.github.io/fjord/docs/2.5.0/#Menu) Reveal a small list of links or buttons. Escape returns focus to the trigger.
- [PageHeader](https://caskstack.github.io/fjord/docs/2.5.0/#PageHeader) Introduce a page with a heading and optional actions.
- [Toolbar](https://caskstack.github.io/fjord/docs/2.5.0/#Toolbar) Let users move between actions with arrow keys, Home and End.

### Surfaces

- [DashboardBuilder](https://caskstack.github.io/fjord/docs/2.5.0/#DashboardBuilder) Reorder, hide or widen individual dashboard widgets.
- [SplitPane](https://caskstack.github.io/fjord/docs/2.5.0/#SplitPane) Resize and collapse a panel next to its content.
- [Popover](https://caskstack.github.io/fjord/docs/2.5.0/#Popover) Reveal contextual help next to its trigger, with an inline fallback.
- [Card](https://caskstack.github.io/fjord/docs/2.5.0/#Card) Group related content in a padded surface.
- [Dialog](https://caskstack.github.io/fjord/docs/2.5.0/#Dialog) Open a native modal with a heading and built-in close action.
- [Drawer](https://caskstack.github.io/fjord/docs/2.5.0/#Drawer) Slide a panel in from the trailing edge or raise a sheet from the bottom of the screen.
- [Accordion](https://caskstack.github.io/fjord/docs/2.5.0/#Accordion) Organize several native disclosures under one group.
- [Collapsible](https://caskstack.github.io/fjord/docs/2.5.0/#Collapsible) Hide optional details behind a single expandable summary.
- [EmptyState](https://caskstack.github.io/fjord/docs/2.5.0/#EmptyState) Explain a missing result and suggest a useful next action.
- [Separator](https://caskstack.github.io/fjord/docs/2.5.0/#Separator) Mark a boundary between related sections or controls.

### Feedback

- [AssistantChat](https://caskstack.github.io/fjord/docs/2.5.0/#AssistantChat) Offer suggested questions and cancellable replies with a thinking orb.
- [NotificationCenter](https://caskstack.github.io/fjord/docs/2.5.0/#NotificationCenter) Review updates, filter unread messages and dismiss items.
- [ActivityPanel](https://caskstack.github.io/fjord/docs/2.5.0/#ActivityPanel) Show review progress, intermediate results and explicit approval for a job.
- [AgentRun](https://caskstack.github.io/fjord/docs/2.5.0/#AgentRun) Show one agent run as a transcript of text, reasoning, tool calls, plans and approvals.
- [AgentStatus](https://caskstack.github.io/fjord/docs/2.5.0/#AgentStatus) Say what an agent is doing in one line with a matching orb.
- [StreamingText](https://caskstack.github.io/fjord/docs/2.5.0/#StreamingText) Fade in newly received text without animating what is already shown.
- [Reasoning](https://caskstack.github.io/fjord/docs/2.5.0/#Reasoning) Disclose a model’s reasoning while it streams and collapse it afterwards.
- [ToolCall](https://caskstack.github.io/fjord/docs/2.5.0/#ToolCall) Show one tool invocation, its state and its arguments and result.
- [ToolApproval](https://caskstack.github.io/fjord/docs/2.5.0/#ToolApproval) Ask a person to allow or deny an action before an agent runs it.
- [AgentSteps](https://caskstack.github.io/fjord/docs/2.5.0/#AgentSteps) List the steps of a plan and mark the one in progress.
- [ContextMeter](https://caskstack.github.io/fjord/docs/2.5.0/#ContextMeter) Show how much of a model’s context window a conversation has used.
- [ThinkingOrb](https://caskstack.github.io/fjord/docs/2.5.0/#ThinkingOrb) Communicate an assistant’s current activity through motion and a spoken status.
- [Spinner](https://caskstack.github.io/fjord/docs/2.5.0/#Spinner) Announce a pending operation with an indeterminate indicator.
- [Skeleton](https://caskstack.github.io/fjord/docs/2.5.0/#Skeleton) Reserve space for pending content without announcing a placeholder.
- [Progress](https://caskstack.github.io/fjord/docs/2.5.0/#Progress) Show how much of an operation has finished.
- [Badge](https://caskstack.github.io/fjord/docs/2.5.0/#Badge) Identify a category or state in a compact inline label.
- [Alert](https://caskstack.github.io/fjord/docs/2.5.0/#Alert) Announce an update or call attention to an error.
- [Avatar](https://caskstack.github.io/fjord/docs/2.5.0/#Avatar) Show a person’s photo with initials as the fallback.
- [RollingNumber](https://caskstack.github.io/fjord/docs/2.5.0/#RollingNumber) Roll each digit to a new value in tabular numerals.
- [playFjordSound](https://caskstack.github.io/fjord/docs/2.5.0/#playFjordSound) Play a short synthesized tick for a user action, only where sound is switched on.

### Data and scheduling

- [DonutChart](https://caskstack.github.io/fjord/docs/2.5.0/#DonutChart) Inspect the share of each category with a selectable legend and data table.
- [TrendChart](https://caskstack.github.io/fjord/docs/2.5.0/#TrendChart) Compare multiple series at a selected point in time.
- [KanbanBoard](https://caskstack.github.io/fjord/docs/2.5.0/#KanbanBoard) Move cards between stages and reorder them within a column.
- [VirtualGrid](https://caskstack.github.io/fjord/docs/2.5.0/#VirtualGrid) Browse large local datasets with fixed-height rows and sortable columns.
- [Table](https://caskstack.github.io/fjord/docs/2.5.0/#Table) Place native table markup inside a keyboard-focusable scrolling region.
- [DataTable](https://caskstack.github.io/fjord/docs/2.5.0/#DataTable) Search, sort, page and select rows by stable ID.
- [Calendar](https://caskstack.github.io/fjord/docs/2.5.0/#Calendar) Select a local date in a month or week grid with keyboard navigation.
- [Scheduler](https://caskstack.github.io/fjord/docs/2.5.0/#Scheduler) Add, edit or reschedule events in day, week, month and agenda views.
- [MetricCard](https://caskstack.github.io/fjord/docs/2.5.0/#MetricCard) Highlight a single measure with an optional comparison.
- [LineChart](https://caskstack.github.io/fjord/docs/2.5.0/#LineChart) Plot an ordered series with keyboard-readable points and a data table.
- [BarChart](https://caskstack.github.io/fjord/docs/2.5.0/#BarChart) Compare categories on a shared zero baseline with a matching data table.
- [Chart](https://caskstack.github.io/fjord/docs/2.5.0/#Chart) Visualize series with the optional Fjord Charts package. Choose area, stacked-area, sparkline, grouped-bar, stacked-bar, combo, heatmap, gauge, scatter, bubble, funnel, waterfall, treemap, sankey or radar.
- [PeriodSwitcher](https://caskstack.github.io/fjord/docs/2.5.0/#PeriodSwitcher) Switch one chart between periods such as 7, 30 and 90 days. Charts of the same kind ease to the new values, and the headline figures update with an announcement.

### Application workspace

- [DataGrid](https://caskstack.github.io/fjord/docs/2.5.0/#DataGrid) Edit, group, sort and filter large tables with pinned columns, saved views and virtual rows and columns.
- [GridActions](https://caskstack.github.io/fjord/docs/2.5.0/#GridActions) Export a grid selection to Excel or CSV and chart a numeric column.
- [WorkspaceShell](https://caskstack.github.io/fjord/docs/2.5.0/#WorkspaceShell) Navigate an application with a collapsible sidebar, mobile drawer, breadcrumbs and nested links.
- [AnalyticsDashboard](https://caskstack.github.io/fjord/docs/2.5.0/#AnalyticsDashboard) Build and edit a dashboard of metrics, linked charts and saved widget layouts.
- [SmartForm](https://caskstack.github.io/fjord/docs/2.5.0/#SmartForm) Validate a multi-step form with conditional fields, asynchronous rules and accessible error recovery.

### Vue

- [Vue.FjordProvider](https://caskstack.github.io/fjord/docs/2.5.0/#vue) Set material, background, motion and light or dark mode for a subtree.
- [Vue.FjordButton](https://caskstack.github.io/fjord/docs/2.5.0/#vue) Trigger an action with a native button. The default type is button.
- [Vue.FjordField](https://caskstack.github.io/fjord/docs/2.5.0/#vue) Bind a text input to a string with linked hint and error text.
- [Vue.FjordSwitch](https://caskstack.github.io/fjord/docs/2.5.0/#vue) Bind a switch to a boolean.
- [Vue.FjordSelect](https://caskstack.github.io/fjord/docs/2.5.0/#vue) Bind a native select to a string from a set of named options.
- [Vue.FjordTabs](https://caskstack.github.io/fjord/docs/2.5.0/#vue) Switch between named slots with arrow keys, Home and End.
- [Vue.FjordDialog](https://caskstack.github.io/fjord/docs/2.5.0/#vue) Bind a native modal dialog to a boolean and dismiss with Escape.
- [Vue.FjordAgentStatus](https://caskstack.github.io/fjord/docs/2.5.0/#vue) One line that says what the agent is doing, with an orb that mirrors the state.
- [Vue.FjordStreamingText](https://caskstack.github.io/fjord/docs/2.5.0/#vue) Fade in each new fragment of a streamed reply. The DOM stays at 12 spans or fewer.
- [Vue.FjordReasoning](https://caskstack.github.io/fjord/docs/2.5.0/#vue) A disclosure that stays open while the model reasons, then collapses unless the reader chose.
- [Vue.FjordToolCall](https://caskstack.github.io/fjord/docs/2.5.0/#vue) One tool invocation with its state. Expands to show the input, result and error.
- [Vue.FjordToolApproval](https://caskstack.github.io/fjord/docs/2.5.0/#vue) Ask for approval before a tool runs. Emits approve and deny, and always when it has a listener.
- [Vue.FjordAgentSteps](https://caskstack.github.io/fjord/docs/2.5.0/#vue) A plan with one current step and a count of finished steps.
- [Vue.FjordContextMeter](https://caskstack.github.io/fjord/docs/2.5.0/#vue) A meter for how much of the context window is used.
- [Vue.FjordAgentRun](https://caskstack.github.io/fjord/docs/2.5.0/#vue) A transcript of one agent run. The log follows new output until the reader scrolls up, and Escape stops.
