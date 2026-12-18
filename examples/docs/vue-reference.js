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
  ['FjordAgentStatus','One line that says what the agent is doing, with an orb that mirrors the state.',
    '<FjordAgentStatus state="searching" label="Searching drafts" detail="12s" />'],
  ['FjordStreamingText','Fade in each new fragment of a streamed reply. The DOM stays at 12 spans or fewer.',
    '<FjordStreamingText text="June had 412 orders, up 8% on May." streaming />'],
  ['FjordReasoning','A disclosure that stays open while the model reasons, then collapses unless the reader chose.',
    '<FjordReasoning :seconds="3">Check June first.</FjordReasoning>'],
  ['FjordToolCall','One tool invocation with its state. Expands to show the input, result and error.',
    `<FjordToolCall name="search_orders" state="done" summary="June 2026" :input="{ month: '2026-06' }" :output="{ orders: 412 }" />`],
  ['FjordToolApproval','Ask for approval before a tool runs. Emits approve and deny, and always when it has a listener.',
    `<FjordToolApproval title="Send this email?" tool="send_email" :state="answer"
  @approve="answer = 'approved'" @deny="answer = 'denied'" @always="answer = 'approved'" />`],
  ['FjordAgentSteps','A plan with one current step and a count of finished steps.',
    `<FjordAgentSteps label="Plan" :steps="[{ id: '1', title: 'Find orders', state: 'done' }, { id: '2', title: 'Write', state: 'active' }]" />`],
  ['FjordContextMeter','A meter for how much of the context window is used.',
    '<FjordContextMeter :used="168000" :limit="200000" />'],
  ['FjordAgentRun','A transcript of one agent run. The log follows new output until the reader scrolls up, and Escape stops.',
    `<FjordAgentRun label="Research agent" :state="state" :parts="parts"
  @approve="state = 'done'" @deny="state = 'stopped'" @stop="state = 'stopped'" @retry="state = 'thinking'" />`],
].map(([name,description,code])=>({name,description,code}))
