import {test,expect} from '@playwright/test'

test('seat actions refract independently, preserve limits and release filters in solid mode',async ({page})=>{
  await page.goto('/dist/docs/index.html#controls')
  await page.getByRole('tab',{name:'Guests'}).click()
  const buttons=page.locator('.fc-gallery .fj-stepper button')
  const filters=()=>buttons.evaluateAll(nodes=>nodes.map(el=>el.style.getPropertyValue('--fj-lens')))
  if (await page.evaluate(()=>CSS.supports('backdrop-filter','url("#lens")'))) {
    await expect.poll(filters).toEqual([expect.stringContaining('fj-liquid-'),expect.stringContaining('fj-liquid-')])
    expect(new Set(await filters()).size).toBe(2)
  }
  await buttons.first().click()
  await expect(buttons.first()).toBeDisabled()
  await expect(page.getByRole('spinbutton')).toHaveValue('1')
  await page.getByLabel('Material',{exact:true}).selectOption('solid')
  await expect.poll(filters).toEqual(['',''])
  await buttons.last().click()
  await expect(page.getByRole('spinbutton')).toHaveValue('2')
})
