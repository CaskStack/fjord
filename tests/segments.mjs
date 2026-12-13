import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { GlassSegmentedControl, GlassRadioGroup } from '@caskstack/fjord-react'

const options = [
  { value:'all', label:'All' },
  { value:'mine', label:'Assigned to me' },
  { value:'done', label:'Archived', disabled:true },
]

test('glass choices have label associations and independent names without JavaScript', () => {
  const form = JSDOM.fragment(renderToStaticMarkup(h('form', null,
    h(GlassSegmentedControl, {label:'View', options, defaultValue:'all'}),
    h(GlassRadioGroup, {label:'Filter', options, defaultValue:'mine'}),
  )))
  assert.deepEqual([...form.querySelectorAll('legend')].map(x => x.textContent), ['View','Filter'])
  const radios = [...form.querySelectorAll('input[type=radio]')]
  assert.equal(radios.length, 6)
  assert.equal(new Set(radios.map(x => x.name)).size, 2)
  assert.deepEqual(radios.filter(x => x.checked).map(x => x.value), ['all','mine'])
  assert.deepEqual(radios.map(x => x.labels[0].textContent), [...options,...options].map(x => x.label))
})

for (const Group of [GlassSegmentedControl, GlassRadioGroup]) {
  test(Group.name + ' supports native forms, validation, reset and controlled updates', async () => {
    const {window} = new JSDOM('<form></form>')
    globalThis.window = window
    globalThis.document = window.document
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    const form = document.querySelector('form')
    const root = createRoot(form)
    const changes = []
    const show = props => act(() => root.render(h(Group, {
      key:props.value === undefined ? 'native' : 'controlled',
      options, label:'View', name:'view', required:true, onChange:v => changes.push(v), ...props,
    })))
    const submitted = () => new window.FormData(form).get('view')
    try {
      await show({})
      assert.equal(form.checkValidity(), false)
      const inputs = form.querySelectorAll('input')
      await act(() => inputs[1].click())
      assert.equal(form.checkValidity(), true)
      assert.equal(submitted(), 'mine')
      await act(() => inputs[2].click())
      assert.deepEqual(changes, ['mine'])
      form.reset()
      assert.equal(submitted(), null)
      await show({value:'all'})
      await act(() => form.querySelector('[value=mine]').click())
      assert.deepEqual(changes, ['mine','mine'])
      assert.equal(submitted(), 'all')
      await show({value:'mine'})
      assert.equal(submitted(), 'mine')
      await show({value:'mine',disabled:true})
      assert.equal(submitted(), null)
    } finally {
      await act(() => root.unmount())
      window.close()
      delete globalThis.document
      delete globalThis.window
      delete globalThis.IS_REACT_ACT_ENVIRONMENT
    }
  })
}
