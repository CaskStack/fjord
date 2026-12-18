import { createApp, h, ref } from 'vue'
import '@caskstack/fjord-css'
import {
  FjordProvider, FjordButton, FjordSwitch, FjordField, FjordSelect, FjordTabs, FjordDialog, FjordAgentRun,
} from '@caskstack/fjord-vue'

const model = state => ({ modelValue:state.value, 'onUpdate:modelValue': value => { state.value = value } })

createApp({
  setup() {
    const title = ref('Autumn release')
    const schedule = ref('weekly')
    const enabled = ref(true)
    const preview = ref(false)
    const options = [{ value:'weekly', label:'Weekly' }, { value:'monthly', label:'Monthly' }]
    const tabs = [{ value:'edit', label:'Edit' }, { value:'summary', label:'Summary' }]
    const run = ref('waiting')
    const parts = ref([
      { type:'user', id:'u', text:'Send the newsletter.' },
      { type:'tool', id:'t', name:'render_newsletter', state:'done', output:{ words:420 } },
      { type:'approval', id:'a', title:'Send to 412 readers?', tool:'send_newsletter' },
    ])
    const answer = state => id => {
      parts.value = parts.value.map(part => part.id === id ? { ...part, state } : part)
      run.value = 'done'
    }
    const summary = () => h('p', enabled.value ? title.value + ' · ' + schedule.value : 'Delivery paused')
    return () => h(FjordProvider, { material:'glass', background:'glacier', theme:'light' }, () =>
      h('main', { class:'fj-card' }, [
        h('h1', 'Newsletter'),
        h(FjordTabs, { items:tabs, label:'Newsletter settings' }, {
          edit: () => [
            h(FjordField, { ...model(title), label:'Subject', error:title.value.trim() ? '' : 'Enter a subject.' }),
            h(FjordSelect, { ...model(schedule), label:'Delivery', options }),
            h(FjordSwitch, { ...model(enabled), label:'Send newsletter' }),
            h(FjordButton, { disabled:!title.value.trim(), onClick:() => { preview.value = true } }, () => 'Preview'),
          ],
          summary,
        }),
        h(FjordDialog, { ...model(preview), title:'Preview' }, summary),
        h(FjordAgentRun, {
          label:'Newsletter agent', state:run.value, parts:parts.value,
          onApprove:answer('approved'), onDeny:answer('denied'), onStop:() => { run.value = 'stopped' }, onRetry:() => { run.value = 'waiting' },
        }),
      ]))
  },
}).mount('#app')
