# Fjord Vue

Native Vue 3.5 controls for Vue and Nuxt applications. Install Vue, the matching Fjord DOM archive and this package. The CSS archive supplies the materials, controls and focus styles.

```sh
npm install vue@^3.5.0 https://caskstack.github.io/fjord/npm/dom.tgz https://caskstack.github.io/fjord/npm/css.tgz https://caskstack.github.io/fjord/npm/vue.tgz
```

Pages tracks the current release. Verify the archive versions against the [manifest](https://caskstack.github.io/fjord/npm/release.json). For a local build, substitute paths to the files in dist/npm.

## Vue

Import the stylesheet once in your entry point. Import individual components inside a single-file component, or use `app.use(FjordPlugin)` to register all seven globally.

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

## Nuxt

Add `css: ['@caskstack/fjord-css']` to nuxt.config.ts. Create plugins/fjord.ts in your Nuxt source directory (app/plugins/fjord.ts in a default Nuxt 4 project):

```ts
import { fjordNuxtPlugin } from '@caskstack/fjord-vue'

export default defineNuxtPlugin(app => fjordNuxtPlugin(app))
```

Use the universal plugin on both server and client. Browser behavior starts on mount. The [Nuxt starter](https://github.com/CaskStack/fjord/tree/main/examples/nuxt) explicitly uses the project root as its source directory. Copy it into a new folder, install Nuxt and the packages above, then run `npx nuxt dev`.

Try the [standalone Vue example](https://caskstack.github.io/fjord/vue/) or read [its source](https://github.com/CaskStack/fjord/tree/main/examples/vue). The Vue package covers the controls listed above. The React-specific Charts and Workspace packages require React.
