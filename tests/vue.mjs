import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { JSDOM } from 'jsdom'

// Vue runtime-dom captures document on first import.
const dom = new JSDOM('<!doctype html><body><div id="app"></div></body>')
for (const name of ['window','document','SVGElement','Element','HTMLElement','Node','Document','ShadowRoot']) globalThis[name] = dom.window[name]
const { createApp, createSSRApp, h, nextTick, ref, resolveComponent } = await import('vue')
const { renderToString } = await import('vue/server-renderer')
const {
  FjordProvider, FjordButton, FjordSwitch, FjordDialog, FjordTabs, FjordField, FjordSelect, fjordNuxtPlugin,
} = await import('@caskstack/fjord-vue')

const root = document.getElementById('app')
function mount(t, render) {
  const app = createApp({ render })
  app.mount(root)
  t.after(() => app.unmount())
}
function bind(state) {
  return { modelValue: state.value, 'onUpdate:modelValue': value => { state.value = value } }
}
const choices = [{ label: 'Orders', value: 'orders' }, { label: 'Sales', value: 'sales', disabled: true }, { label: 'Returns', value: 'returns' }]

test('the Vue package imports and renders in Node without any browser globals', () => {
  const html = execFileSync(process.execPath, ['--input-type=module','-e', `
    import {createSSRApp,h} from 'vue'
    import {renderToString} from 'vue/server-renderer'
    import {FjordProvider,FjordField} from '@caskstack/fjord-vue'
    console.log(await renderToString(createSSRApp({render:()=>h(FjordProvider,{material:'glass'},()=>h(FjordField,{label:'Name',modelValue:'Alice'}))})))
  `], { encoding:'utf8' })
  assert.match(html,/data-fjord-material="glass"/)
  assert.match(html,/value="Alice"/)
})

test('Nuxt plugin registers components before SSR and hydration with stable label IDs', async () => {
  const make = () => {
    const vueApp = createSSRApp({
      render: () => h(resolveComponent('FjordProvider'), {theme:'dark'}, () => [
        h(resolveComponent('FjordField'), {label:'Email',type:'email',modelValue:'a@example.com'}),
        h(resolveComponent('FjordSwitch'), {label:'Subscribe',modelValue:true}),
      ]),
    })
    fjordNuxtPlugin({vueApp})
    return vueApp
  }
  root.innerHTML = await renderToString(make())
  assert.equal(root.firstElementChild.dataset.fjordMode,'dark')
  const input = root.querySelector('input')
  assert.equal(root.querySelector('label').control,input)
  assert.ok(root.querySelector('[role=switch]').checked)
  const client = make()
  client.mount(root)
  assert.equal(root.querySelector('input'), input)
  assert.equal(input.value,'a@example.com')
  client.unmount()
})

test('nested providers mount one DOM controller and release managed attributes on teardown', async () => {
  const app = createApp({render: () => h(FjordProvider, {theme:'dark'}, () =>
    h(FjordProvider, {material:'solid'}, () => [
      h(FjordButton, {'data-fj-disclosure':'detail'}, () => 'Details'),
      h('p', {id:'detail',hidden:true}, 'Text'),
    ]))})
  app.mount(root)
  const button = root.querySelector('button')
  assert.equal(button.type,'button')
  assert.equal(button.getAttribute('aria-expanded'),'false')
  button.click()
  await nextTick()
  assert.equal(button.getAttribute('aria-expanded'),'true')
  app.unmount()
  assert.equal(button.hasAttribute('aria-expanded'),false)
})

test('native controls sync in both directions and preserve help and error references', async t => {
  const name = ref(''), enabled = ref(false), choice = ref('returns'), error = ref('Required')
  mount(t, () => h('form', [
    h(FjordField, {...bind(name), label:'Name', hint:'Short', error:error.value, name:'name', required:true}),
    h(FjordSwitch, {...bind(enabled), label:'Weekly digest',name:'digest'}),
    h(FjordSelect, {...bind(choice), label:'Report',options:choices}),
  ]))
  const input = root.querySelector('input')
  assert.ok(input.required)
  assert.equal(input.getAttribute('aria-invalid'),'true')
  assert.deepEqual(input.getAttribute('aria-describedby').split(' ').map(id => document.getElementById(id).textContent),['Short','Required'])
  input.value='Anna'
  input.dispatchEvent(new window.Event('input'))
  root.querySelector('[role=switch]').click()
  const select = root.querySelector('select')
  assert.equal(select.value,'returns')
  select.value='orders'
  select.dispatchEvent(new window.Event('change'))
  assert.deepEqual([name.value,enabled.value,choice.value],['Anna',true,'orders'])
  await nextTick()
  error.value=''
  name.value='Ben'
  enabled.value=false
  choice.value='returns'
  await nextTick()
  assert.equal(input.value,'Ben')
  assert.equal(input.hasAttribute('aria-invalid'),false)
  assert.equal(root.querySelector('[role=switch]').checked,false)
  assert.equal(select.value,'returns')
})

test('keyboard tabs wrap around disabled entries and reveal the labelled slot', async t => {
  const page = ref('orders')
  mount(t, () => h(FjordTabs,{...bind(page),items:choices,label:'Report'}, {returns:()=> 'Refunds'}))
  const tabs=root.querySelectorAll('[role=tab]')
  tabs[0].dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowRight'}))
  await nextTick()
  assert.equal(page.value,'returns')
  assert.equal(document.activeElement,tabs[2])
  const panel = document.getElementById(tabs[2].getAttribute('aria-controls'))
  assert.equal(panel.hidden,false)
  assert.equal(panel.textContent,'Refunds')
  assert.equal(panel.getAttribute('aria-labelledby'),tabs[2].id)
  tabs[2].dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowRight'}))
  assert.equal(page.value,'orders')
})

test('dialog maps native dismissal and explicit close back to the model', async t => {
  const open = ref(false)
  mount(t, () => h(FjordDialog,{...bind(open),title:'Preview'},()=> 'Sample'))
  const dialog=root.querySelector('dialog')
  dialog.showModal=()=>{dialog.open=true}
  dialog.close=()=>{dialog.open=false;dialog.dispatchEvent(new window.Event('close'))}
  open.value=true
  await nextTick()
  assert.ok(dialog.open)
  dialog.close()
  assert.equal(open.value,false)
  await nextTick()
  open.value=true
  await nextTick()
  dialog.querySelector('button').click()
  await nextTick()
  assert.equal(dialog.open,false)
  assert.equal(open.value,false)
})
