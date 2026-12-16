export const vueControls = [
  ['FjordProvider','Set material, background, motion and light or dark mode for a subtree.',
    '<FjordProvider material="glass"><p>Preview</p></FjordProvider>'],
  ['FjordButton','Trigger an action with a native button. The default type is button.',
    '<FjordButton type="submit">Save</FjordButton>'],
  ['FjordField','Bind a text input to a string with linked hint and error text.',
    '<FjordField v-model="subject" label="Subject" />'],
  ['FjordSwitch','Bind a switch to a boolean.',
    '<FjordSwitch v-model="enabled" label="Weekly report" />'],
  ['FjordSelect','Bind a native select to a string from a set of named options.',
    `<FjordSelect v-model="frequency" label="Delivery" :options="[{value:'weekly',label:'Weekly'}]" />`],
  ['FjordTabs','Switch between named slots with arrow keys, Home and End.',
    `<FjordTabs label="Account" :items="[{value:'profile',label:'Profile'},{value:'plan',label:'Plan'}]">
  <template #profile>Account details</template>
  <template #plan>Plan details</template>
</FjordTabs>`],
  ['FjordDialog','Bind a native modal dialog to a boolean and dismiss with Escape.',
    '<FjordDialog v-model="open" title="Preview">Newsletter preview</FjordDialog>'],
].map(([name,description,code])=>({name,description,code}))
