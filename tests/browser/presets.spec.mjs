import {test, expect} from '@playwright/test'

test('nested presets switch independently and keep contrast controls opaque', async ({page}) => {
  await page.goto('/dist/docs/index.html#theme')
  await page.locator('body').evaluate(body => {
    const host = document.createElement('section')
    host.id = 'fixture'
    host.dataset.fjordPreset = 'contrast'
    host.innerHTML = '<button class="fj-liquid">Save</button><div data-fjord-preset="dark"><button class="fj-button">Next</button></div>'
    body.append(host)
  })
  const host = page.locator('#fixture')
  await expect(host).toHaveCSS('color', 'rgb(0, 0, 0)')
  await expect(host).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(host.locator('.fj-liquid')).toHaveCSS('backdrop-filter','none')
  await expect(host.locator('.fj-liquid')).toHaveCSS('border-top-color','rgb(0, 0, 0)')
  const nested = host.locator('.fj-button')
  await expect(nested).toHaveCSS('background-color', 'rgb(99, 239, 198)')
  await host.locator('div').evaluate(el => { el.dataset.fjordPreset = 'light' })
  await expect(nested).toHaveCSS('background-color', 'rgb(0, 103, 81)')
  await host.evaluate(el => { el.dataset.fjordMode = 'dark' })
  await expect(host).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await expect(host.locator('.fj-liquid')).toHaveCSS('color','rgb(255, 255, 255)')
  await expect(nested).toHaveCSS('background-color', 'rgb(0, 103, 81)')
})

test('designer exports a scoped high contrast pair and resets cleanly', async ({page}) => {
  await page.setViewportSize({width:375,height:820})
  await page.goto('/dist/docs/index.html#theme')
  const ui = page.locator('.fj-designer')
  await ui.getByRole('button',{name:'High contrast'}).click()
  await expect(ui.locator('.fjd-ratios')).toContainText('21.00:1')
  await expect(ui.locator('.fjd-card')).toHaveCSS('color','rgb(0, 0, 0)')
  await ui.getByRole('button',{name:'Dark',exact:true}).click()
  await expect(ui.locator('.fjd-card')).toHaveCSS('color','rgb(255, 255, 255)')
  await expect(ui.locator('.fjd-card')).toHaveCSS('background-color','rgb(0, 0, 0)')
  const code = ui.locator('pre')
  await expect(code).toContainText('[data-fjord-preset="contrast"]')
  await expect(code).toContainText('--fj-border: light-dark(#000000, #ffffff)')
  await expect(code).toContainText('--fj-primary: light-dark(#003955, #ffeb60)')
  const url = await ui.getByRole('link',{name:'Download CSS'}).getAttribute('href')
  expect(decodeURIComponent(url.split(',')[1])).toBe(await code.textContent())
  await ui.getByRole('button',{name:'Reset theme'}).click()
  await expect(code).not.toContainText('--fj-border')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
