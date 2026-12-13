import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {JSDOM} from 'jsdom'
import {Slider, Stepper, RangeSlider, SplitButton} from '@caskstack/fjord-react'

function form(...controls) {
  const win = new JSDOM(renderToStaticMarkup(h('form',null,...controls))).window
  return {root:win.document, values:Object.fromEntries(new win.FormData(win.document.forms[0]))}
}

test('numeric controls render named form data, valid bounds and local material overrides',()=>{
  const {root,values} = form(
    h(Slider,{label:'Volume',name:'volume',step:10,defaultValue:72,material:'elevated'}),
    h(RangeSlider,{label:'Budget',names:['from','to'],min:10,max:50,defaultValue:[28,12]}),
    h(Stepper,{label:'Guests',name:'guests',min:1,max:8,value:20}),
    h(Stepper,{label:'Ignored',name:'skip',disabled:true}),
  )
  assert.deepEqual(values,{volume:'70',from:'28',to:'28',guests:'8'})
  assert.ok(root.querySelector('[name=volume]').closest('[data-fjord-material=elevated]'))
  assert.equal(root.querySelector('[name=guests]').labels[0].textContent,'Guests')
  assert.equal(root.querySelector('[aria-label="Increase Guests"]').disabled,true)
  assert.equal(root.querySelector('[name=from]').max,'28')
  assert.equal(root.querySelector('[name=to]').min,'28')
})

test('decimal steps and invalid options never produce out-of-bounds values',()=>{
  const {values} = form(
    h(Stepper,{label:'Amount',name:'a',min:-1,max:1,step:.1,defaultValue:.30000000000004}),
    h(Slider,{label:'Value',name:'b',min:3,max:10,step:3,value:10}),
    h(RangeSlider,{label:'Range',names:['low','high'],min:8,max:1,step:0}),
  )
  assert.deepEqual(values,{a:'0.3',b:'9',low:'8',high:'8'})
})

test('disabled split actions cannot submit or open a menu',()=>{
  const {root} = form(h(SplitButton,{label:'Save',onClick(){},disabled:true,items:[{label:'Send',onSelect(){}}]}))
  assert.equal(root.querySelectorAll('button[type=button]:disabled').length,2)
  assert.equal(root.querySelector('[aria-haspopup=menu]').getAttribute('aria-expanded'),'false')
})
