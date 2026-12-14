import {test,expect} from '@playwright/test'
import {createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {
  Checkbox, Switch, RadioGroup, Textarea, Select, Autocomplete, MultiSelect, Field, ButtonGroup, IconButton,
} from '@caskstack/fjord-react'

const options = [{label:'Email',value:'email'},{label:'SMS',value:'sms'}]
const markup = renderToStaticMarkup(h('form',null,
  h(Switch,{material:'crystal',name:'notify',label:'Notify'}),
  h(Checkbox,{material:'glass',name:'daily',label:'Daily'}),
  h(RadioGroup,{material:'frosted',name:'channel',label:'Channel',options}),
  h(Field,{material:'elevated'},
    h(Textarea,{label:'Message'}),
    h(Select,{material:'solid',label:'Recipient'},h('option',null,'Team')),
    h(Autocomplete,{label:'Category',material:'glass',options}),
    h(MultiSelect,{label:'Methods',material:'frosted',defaultValue:['sms'],options})),
  h(ButtonGroup,{material:'crystal',label:'Tools'},
    h(IconButton,{label:'Edit'},'+'),h(IconButton,{material:'solid',label:'Remove'},'-')),
  h(Checkbox,{label:'No finish'}),
))
const pseudo = (locator,property) => locator.evaluate((el,key)=>getComputedStyle(el,'::before')[key],property)

test.beforeEach(async ({page})=>{
  await page.goto('/packages/css/style.css')
  await page.setContent(`<!doctype html><html data-fjord-mode="light">
    <link rel="stylesheet" href="/packages/css/style.css">
    <body>${markup}</body></html>`)
})

test('selection controls retain native keyboard and submission behavior with glass',async ({page})=>{
  const toggle = page.getByRole('switch')
  const daily = page.getByLabel('Daily')
  const email = page.getByLabel('Email',{exact:true})
  await expect(page.locator('[material]')).toHaveCount(0)
  await expect(toggle).toHaveCSS('backdrop-filter',/blur\(2px\)/)
  await expect(daily).toHaveCSS('backdrop-filter',/blur\(6px\)/)
  await expect(email).toHaveCSS('backdrop-filter',/blur\(16px\)/)
  await expect(page.getByLabel('No finish')).toHaveCSS('appearance','auto')
  expect(await pseudo(email,'transform')).toContain('matrix(0,')
  await email.press('Space')
  await email.press('ArrowRight')
  await expect(page.getByLabel('SMS',{exact:true})).toBeChecked()
  await daily.press('Space')
  const offset = () => toggle.evaluate(el=>new DOMMatrix(getComputedStyle(el,'::before').transform).e)
  await toggle.press('Space')
  await expect.poll(offset).toBeCloseTo(19.2,1)
  await page.locator('html').evaluate(el=>el.dir='rtl')
  await expect.poll(offset).toBeCloseTo(-19.2,1)
  expect(await page.locator('form').evaluate(form=>Object.fromEntries(new FormData(form))))
    .toEqual({daily:'on',notify:'on',channel:'sms'})
})

test('field, button and choice scopes keep solid overrides and respect preferences',async ({page})=>{
  const input = page.getByLabel('Message')
  const toggle = page.getByRole('switch')
  await expect(input).toHaveCSS('backdrop-filter',/blur\(24px\)/)
  await expect(input).toHaveCSS('box-shadow',/inset/)
  await input.focus()
  await expect(input).toHaveCSS('outline-style','solid')
  await expect(page.getByLabel('Recipient')).toHaveCSS('backdrop-filter','none')
  await expect(page.getByRole('combobox',{name:'Category'})).toHaveCSS('backdrop-filter',/blur\(6px\)/)
  await expect(page.getByRole('button',{name:'Remove SMS'})).toHaveCSS('backdrop-filter',/blur\(16px\)/)
  await expect(page.getByRole('button',{name:'Edit'})).toHaveCSS('backdrop-filter',/blur\(2px\)/)
  await expect(page.getByRole('button',{name:'Remove',exact:true})).toHaveCSS('backdrop-filter','none')
  // The host now animates one position shared by the mask and thumb.
  await expect(toggle).toHaveCSS('transition-property','--fj-travel')
  await expect(toggle).not.toHaveCSS('transition-duration','0s')
  await page.locator('form').evaluate(el=>el.dataset.fjordMotion='none')
  await expect(toggle).toHaveCSS('transition-duration','0s')
  await page.locator('form').evaluate(el=>delete el.dataset.fjordMotion)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(toggle).toHaveCSS('transition-duration','0s')
  await page.locator('form').evaluate(el=>el.dataset.fjordPreset='contrast')
  await expect(toggle).toHaveCSS('appearance','auto')
  await expect(toggle).toHaveCSS('backdrop-filter','none')
  await page.locator('form').evaluate(el=>delete el.dataset.fjordPreset)
  await page.emulateMedia({forcedColors:'active'})
  await expect(toggle).toHaveCSS('appearance','auto')
})
