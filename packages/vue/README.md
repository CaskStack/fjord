# Fjord Vue

Native Vue 3.5 controls for Vue and Nuxt applications. Install Vue, the matching Fjord DOM archive and this package. The CSS archive supplies the materials, controls and focus styles.

```sh
npm install vue@^3.5.0 https://caskstack.github.io/fjord/npm/dom.tgz https://caskstack.github.io/fjord/npm/css.tgz https://caskstack.github.io/fjord/npm/vue.tgz
```

Pages tracks the current release. Verify the archive versions against the [manifest](https://caskstack.github.io/fjord/npm/release.json). For a local build, substitute paths to the files in dist/npm.

## Vue

Import the stylesheet once in your entry point. Import individual components inside a single-file component, or use `app.use(FjordPlugin)` to register all 15 globally: the seven controls below and the eight [agent components](#agent-runs).

```vue
<script setup lang="ts">
import { ref } from 'vue'
import '@caskstack/fjord-css'
import { FjordProvider, FjordField, FjordSwitch, FjordButton, FjordDialog } from '@caskstack/fjord-vue'

const title = ref('Cellar notes')
const active = ref(true)
const preview = ref(false)
</script>

<template>
  <FjordProvider material="glass" theme="light" background="glacier">
    <FjordField v-model="title" label="Subject" name="subject" required />
    <FjordSwitch v-model="active" label="Send newsletter" />
    <FjordButton @click="preview = true">Preview</FjordButton>
    <FjordDialog v-model="preview" title="Preview">
      {{ active ? title : 'Delivery paused' }}
    </FjordDialog>
  </FjordProvider>
</template>
```

| Component | Contract |
| --- | --- |
| FjordProvider | Scope material, theme, background and motion. The outermost provider enhances native data-fj-* descendants with Fjord DOM after mount and releases them on unmount. |
| FjordButton | Defaults to type="button". Supply type="submit" for forms. Pass variant="secondary" for a secondary action. |
| FjordField | Bind a string with v-model. Supply label and optional hint, error and native input attributes. Supports text, search, email, tel, password and URL inputs. |
| FjordSwitch | Bind a boolean. Supply a label. Native checkbox name, disabled, required and value attributes pass through. |
| FjordSelect | Bind a string. Supply label and options of type FjordOption[]. Include a matching option for the initial value. |
| FjordTabs | Supply label and items of type FjordOption[]. Optionally bind the current value. Use named slots matching the values or a scoped default slot receiving item. Arrow keys, Home and End skip disabled entries. |
| FjordDialog | Bind a boolean and supply title. Native modal focus, Escape and close events synchronize with the model. Set closeLabel for translated text. |

Each FjordOption has a unique string value, a label and optional disabled state. Choose at least one enabled tab. Example:

```vue
<FjordTabs label="Reports" :items="[{ value: 'sales', label: 'Sales' }, { value: 'orders', label: 'Orders' }]">
  <template #sales>Sales by channel</template>
  <template #orders>Recent orders</template>
</FjordTabs>
```

For native controls outside a provider, call `useFjord(root)` in setup with a template ref to the containing HTML element. Use a separate, non-overlapping root for each mount. Render the same labels, values and options on the server and client so Vue can hydrate stable IDs.

## Agent runs

Eight components show an AI agent's work: what it is doing, its streamed reply, its reasoning, the tools it calls, the actions it needs approved and its plan. They match the React components of the same names and share their styles from the CSS archive.

`FjordAgentRun` renders a whole run from one `parts` array. Keep the array in your own state and replace parts as updates arrive; give every part a stable `id`.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { FjordAgentRun, type FjordAgentPart, type FjordAgentState } from '@caskstack/fjord-vue'

const state = ref<FjordAgentState>('waiting')
const parts = ref<FjordAgentPart[]>([
  { type: 'user', id: 'u1', text: 'Email the June summary to the team' },
  { type: 'reasoning', id: 'r1', text: 'Find the June report, then draft the email.', seconds: 3 },
  { type: 'tool', id: 't1', name: 'search_files', state: 'done', summary: 'June report', input: { query: 'June' }, output: ['june.pdf'] },
  { type: 'text', id: 'x1', text: 'I drafted the email.', streaming: false },
  { type: 'approval', id: 'a1', title: 'Send email to team@example.com?', tool: 'send_email' },
])

function settle(id: string, approved: boolean) {
  parts.value = parts.value.map(p => p.id === id && p.type === 'approval' ? { ...p, state: approved ? 'approved' : 'denied' } : p)
  state.value = approved ? 'calling' : 'stopped'
}
</script>

<template>
  <FjordAgentRun label="Assistant" :state="state" :parts="parts" :usage="{ used: 41000, limit: 200000 }"
    @approve="settle($event, true)" @deny="settle($event, false)"
    @stop="state = 'stopped'" @retry="state = 'thinking'" />
</template>
```

| Component | Contract |
| --- | --- |
| FjordAgentRun | Supply label, state and parts of type FjordAgentPart[]; optional status text, usage `{ used, limit }` and material. The log follows new output until the reader scrolls up, and resumes once they scroll back to the end. `@approve` and `@deny` receive the approval part's id. With `@stop`, a Stop button shows while the agent is busy and Escape inside the run stops it. With `@retry`, a Retry button shows after an error or stop. |
| FjordAgentStatus | Supply state of type FjordAgentState. One live status line with an orb that mirrors the state; the label shimmers while the agent works. Optional label overrides the default wording, and detail (prop or `#detail` slot) adds a second line. |
| FjordStreamingText | Supply text and set streaming while it grows. Only the newly received fragment fades in; text already shown stays still. Pass the whole text each time, not the latest chunk. |
| FjordReasoning | Put the reasoning in the default slot. Opens while streaming and closes when it ends, unless the reader opened or closed it. Pass seconds for "Thought for N seconds", or label to override. |
| FjordToolCall | Supply name and state of type FjordToolCallState; optional summary (prop or `#summary` slot). With input, output or error it expands to show them; objects are shown as formatted JSON. |
| FjordToolApproval | Supply title; optional description (prop or default slot), tool, input, approveLabel and denyLabel. Emits approve and deny. With `@always`, an "Always allow" button is added. Set state to approved or denied to show the outcome, and busy to disable the buttons while you act. |
| FjordAgentSteps | Supply label and steps of type FjordAgentStep[]. Shows "N of M done"; the active step is marked as the current step for assistive technology. |
| FjordContextMeter | Supply used and limit in tokens; optional label, default "Context". An accessible meter that turns amber at 80% and red at 95%. |

FjordAgentState is one of idle, thinking, searching, calling, writing, waiting, done, error and stopped. FjordToolCallState is one of pending, running, done, error and denied. A FjordAgentStep has an id, a title, an optional detail and a state of pending, active, done, error or skipped. A FjordAgentPart is one of:

| type | Fields |
| --- | --- |
| user | text |
| text | text, streaming |
| reasoning | text, streaming, seconds |
| tool | name, state, summary, input, output, error |
| approval | title, description, tool, input, state (pending, approved or denied) |
| steps | label, steps |

`@stop`, `@retry` and `@always` are declared as optional function props (`onStop`, `onRetry`, `onAlways`) so that adding or removing the listener shows or hides its button. Use them in templates like any other event.

All agent motion stops under the system reduced-motion setting and under `motion="none"` or `motion="reduced"` on FjordProvider. Agent runs without Vue are covered by the plain-HTML recipes in the [CSS package README](../css/README.md).

## Nuxt

Add `css: ['@caskstack/fjord-css']` to nuxt.config.ts. Create plugins/fjord.ts in your Nuxt source directory (app/plugins/fjord.ts in a default Nuxt 4 project):

```ts
import { fjordNuxtPlugin } from '@caskstack/fjord-vue'

export default defineNuxtPlugin(app => fjordNuxtPlugin(app))
```

Use the universal plugin on both server and client. Browser behavior starts on mount. The [Nuxt starter](https://github.com/CaskStack/fjord/tree/main/examples/nuxt) explicitly uses the project root as its source directory. Copy it into a new folder, install Nuxt and the packages above, then run `npx nuxt dev`.

Try the [standalone Vue example](https://caskstack.github.io/fjord/vue/) or read [its source](https://github.com/CaskStack/fjord/tree/main/examples/vue). The Vue package covers the controls and agent components listed above. The React-specific Charts and Workspace packages require React.
