import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { act, createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { TreeView } from '@caskstack/fjord-react'

const items = [
  {id:'c', label:'Campaigns', children:[
    {id:'a', label:'Archive', children:[{id:'w', label:'Winter'}]},
    {id:'d', label:'Drafts'},
  ]},
  {id:'t', label:'Teams', children:[{id:'e',label:'Events'}]},
  {id:'s', label:'Settings', children:[]},
]
const tree = props => h(TreeView,{label:'Browse', items, ...props})

test('tree exposes nested groups, leaf semantics and an initial active selection', () => {
  const view = JSDOM.fragment(renderToStaticMarkup(tree({defaultExpanded:['c'], defaultValue:'d'})))
  const root = view.querySelector('[role=tree]')
  assert.equal(root.getAttribute('aria-label'),'Browse')
  assert.equal(root.tabIndex,0)
  assert.equal(view.getElementById(root.getAttribute('aria-activedescendant')).firstElementChild.textContent,'Drafts')
  assert.equal(root.querySelectorAll('[role=group]').length,1)
  assert.equal(root.querySelectorAll('[aria-expanded]').length,3)
  assert.equal(root.querySelectorAll('[aria-selected=true]').length,1)
  assert.equal(root.lastElementChild.hasAttribute('aria-expanded'),false)
  assert.doesNotMatch(root.textContent,/Winter|Events/)
  assert.match(renderToStaticMarkup(tree({items:[]})),/No items/)
})

async function fixture(run) {
  const {window} = new JSDOM('<main></main>')
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const {createRoot} = await import('react-dom/client')
  const app = createRoot(document.querySelector('main'))
  const root = () => document.querySelector('[role=tree]')
  const active = () => document.getElementById(root().getAttribute('aria-activedescendant')).firstElementChild.textContent
  const key = key => act(() => {root().dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}))})
  try {
    await run({root,active,key,render:props=>act(()=>app.render(tree(props)))})
  } finally {
    await act(()=>app.unmount())
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
}

test('tree cursor moves independently from selection across visible branches', () =>
  fixture(async ({root,active,key,render}) => {
    const changes = []
    await render({onChange:id=>changes.push(id)})
    await act(()=>root().focus())
    await key('ArrowRight')
    assert.equal(active(),'Campaigns')
    await key('ArrowRight')
    assert.equal(active(),'Archive')
    await key('ArrowDown')
    await key('Enter')
    assert.deepEqual(changes,['d'])
    await key('ArrowLeft')
    await key('ArrowLeft')
    assert.equal(active(),'Campaigns')
    await key('ArrowDown')
    assert.equal(active(),'Teams')
    await key('*')
    await key('End')
    assert.equal(active(),'Settings')
    await key('ArrowUp')
    assert.equal(active(),'Events')
    await key('d')
    await key('r')
    assert.equal(active(),'Drafts')
    await key('Home')
    assert.equal(active(),'Campaigns')
    await key(' ')
    assert.deepEqual(changes,['d','c'])
    assert.equal(root(),document.activeElement)
  }))

test('controlled expansion and selection wait for updates and handle disappearing nodes', () =>
  fixture(async ({root,active,render,key}) => {
    const changes = []
    const props = {expanded:[],value:'s',onChange:id=>changes.push(id),onExpandedChange:ids=>changes.push(ids)}
    await render(props)
    await act(()=>root().querySelector('.fj-tree-toggle svg').dispatchEvent(new window.MouseEvent('click',{bubbles:true})))
    assert.equal(root().querySelector('[role=group]'),null)
    await render({...props,expanded:['c']})
    await act(()=>root().querySelector('[role=group] [role=treeitem]:last-child .fj-tree-row').click())
    assert.deepEqual(changes,[['c'],'d'])
    assert.equal(active(),'Drafts')
    assert.equal(root().querySelector('[aria-selected=true]').firstElementChild.textContent,'Settings')
    await render(props)
    assert.equal(active(),'Settings')
    await key('ArrowUp')
    assert.equal(active(),'Teams')
  }))
