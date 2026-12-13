import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  FjordProvider, Button, Card, TextField, GlassButton, GlassBadge, GlassSwitch,
  GlassIconButton, GlassTabs, GlassFloatingPanel, GlassDropdown, GlassRail, GlassNav, FloatingToolbar,
} from '@caskstack/fjord-react'

const render = node => JSDOM.fragment(renderToStaticMarkup(node))

test('FjordProvider scopes a branded material and keeps native markup and overrides during SSR', () => {
  const scope = render(h(FjordProvider, {
    material:'glass', background:'brand', brandColor:'#225577', theme:'dark',
    id:'preview', style:{padding:12},
  }, h(Card,{material:'frosted'},
    h(TextField,{label:'Email',type:'email',name:'sender',required:true}),
    h(Button,{material:'crystal',type:'submit'},'Send'),
    h(FjordProvider,{theme:'light',material:'solid'},h('button',{className:'fj-button'},'Cancel')),
  ))).firstElementChild
  assert.equal(scope.id,'preview')
  assert.equal(scope.dataset.fjordMode,'dark')
  assert.equal(scope.dataset.fjordBackground,'brand')
  assert.equal(scope.style.getPropertyValue('--fj-brand'),'#225577')
  assert.equal(scope.style.padding,'12px')
  assert.equal(scope.dataset.fjordMaterial,'glass')
  const input = scope.querySelector('input')
  assert.equal(input.required,true)
  assert.equal(input.labels[0].textContent,'Email')
  assert.equal(input.closest('[data-fjord-material]'),scope.querySelector('.fj-card'))
  assert.equal(input.closest('.fj-card').dataset.fjordMaterial,'frosted')
  assert.equal(scope.querySelector('button[type=submit]').dataset.fjordMaterial,'crystal')
  assert.equal(scope.querySelector('[data-fjord-mode=light] button').parentElement.dataset.fjordMaterial,'solid')
  assert.equal(scope.querySelector('[material],[theme],[brandcolor],[background]'),null)
})

test('material props leave existing glass classes and native data attributes intact', () => {
  const root = render(h(FjordProvider,{'data-fjord-mode':'dark','data-fjord-background':'fjord'},
    h(Card,{glass:true},h(Button,{'data-fjord-material':'solid'},'Save')),
    h(TextField,{label:'Name',material:'crystal',error:'Required'}),
    h(GlassButton,{'data-fjord-material':'elevated'},'Edit'),
    h(GlassSwitch,{material:'glass',defaultChecked:true}),
    h(GlassIconButton,{'aria-label':'Add',material:'frosted'},'+'),
    h(GlassBadge,{'data-fjord-glass':'clear'},'Saved'),
  )).firstElementChild
  assert.equal(root.dataset.fjordMode,'dark')
  assert.equal(root.dataset.fjordBackground,'fjord')
  assert.equal(root.querySelector('.fj-glass .fj-button').dataset.fjordMaterial,'solid')
  assert.equal(root.querySelector('.fj-input[aria-invalid=true]').dataset.fjordMaterial,'crystal')
  assert.equal(root.querySelector('button.fj-liquid').dataset.fjordMaterial,'elevated')
  assert.equal(root.querySelector('[role=switch]:checked').dataset.fjordMaterial,'glass')
  assert.equal(root.querySelector('.fj-liquid-icon').dataset.fjordMaterial,'frosted')
  assert.equal(root.querySelector('.fj-liquid-badge').dataset.fjordGlass,'clear')
  assert.equal(root.querySelector('[material]'),null)
})

test('composite controls scope the material to both trigger and surface', () => {
  const material = 'elevated'
  const root = render(h('div',null,
    h(GlassDropdown,{material,label:'Menu',items:[{label:'Save',onSelect(){}}]}),
    h(GlassFloatingPanel,{material,label:'Help',trigger:'Info'},'Help text'),
    h(GlassRail,{material,label:'Sections',items:[{label:'Overview',href:'#overview'}]}),
    h(GlassNav,{material},'Home'),
    h(FloatingToolbar,{material,label:'Actions'},'Delete'),
    h(GlassTabs,{material,label:'Views',items:[{label:'Grid',content:'Data'}]}),
  ))
  for (const selector of ['[aria-haspopup=dialog]','[aria-haspopup=menu]','[role=menu]','[role=dialog]','nav','.fj-glass-nav','.fj-floating-toolbar','[role=tablist]']) {
    assert.equal(root.querySelector(selector).closest('[data-fjord-material]').dataset.fjordMaterial,material)
  }
})

test('numeric fields retain native constraints, labels, help and errors in floating mode',()=>{
  const scope = render(h(TextField,{label:'Guests',type:'number',name:'seats',min:1,max:8,step:1,
    description:'Include yourself',floatingLabel:true,error:'Required',material:'glass'}))
  const input=scope.querySelector('.fj-floating-label input')
  assert.equal(input.labels[0].textContent,'Guests')
  assert.equal(input.type,'number')
  assert.equal(input.min,'1')
  assert.equal(input.max,'8')
  assert.equal(input.placeholder,' ')
  assert.equal(input.getAttribute('aria-invalid'),'true')
  assert.equal(input.getAttribute('aria-describedby').split(' ').length,2)
  assert.equal(input.hasAttribute('floatingLabel'),false)
})
