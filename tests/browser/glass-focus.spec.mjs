import {test,expect} from '@playwright/test'

test.beforeEach(async ({page})=>{
  await page.goto('/packages/css/style.css')
  await page.setContent(`<!doctype html><link rel="stylesheet" href="/packages/css/style.css">
    <button class="fj-liquid">Start</button>
    <div data-fjord-material="glass">
      <button class="fj-button">Send</button><input class="fj-input" aria-label="Name">
      <input class="fj-liquid" type="checkbox" role="switch" aria-label="Wifi">
      <input class="fj-liquid" type="range" aria-label="Volume">
      <div class="fj-liquid fj-glass-menu"><button role="menuitem">Rename</button></div>
      <div class="fj-liquid fj-liquid-group fj-segments"><label><input type="radio"><span>Today</span></label></div>
      <div class="fj-glass-radios"><label><span class="fj-liquid fj-liquid-badge"><input type="radio">All</span></label></div>
      <button class="fj-button" data-fjord-material="solid">Plain</button>
    </div>`)
})

test('keyboard rims stay inside clipped actions, editable fields and radio proxies',async ({page})=>{
  for(const selector of ['button.fj-liquid','button.fj-button','input.fj-input','[role=switch]','[type=range]','[role=menuitem]','.fj-segments span','.fj-liquid-badge']){
    await page.keyboard.press('Tab')
    const el=page.locator(selector).first()
    await expect(el).toHaveCSS('outline-offset','-4px')
    await expect(el).toHaveCSS('outline-color','rgb(255, 255, 255)')
    await expect(el).toHaveCSS('box-shadow',/rgb\(7, 26, 50\)/)
  }
  await page.keyboard.press('Tab')
  await expect(page.getByText('Plain')).toHaveCSS('outline-offset','3px')
})

test('mouse clicks leave buttons clear and keyboard focus returns without motion',async ({page})=>{
  const start=page.getByText('Start')
  await start.click()
  await expect(start).toHaveCSS('outline-style','none')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.keyboard.press('Tab')
  await expect(page.getByText('Send')).toHaveCSS('outline-offset','-4px')
  await page.emulateMedia({forcedColors:'active'})
  await expect(page.getByText('Send')).toHaveCSS('outline-width','3px')
  await expect(page.getByText('Send')).toHaveCSS('outline-style','solid')
  await page.emulateMedia({forcedColors:'none',contrast:'more'})
  await expect(page.getByText('Send')).toHaveCSS('outline-width','3px')
})

test('the manual keeps the keyboard rim through menu and dialog focus restoration',async ({page})=>{
  await page.goto('/dist/docs/index.html#GlassDropdown')
  const action=page.getByRole('button',{name:'Actions',exact:true}).first()
  await action.click()
  const item=page.getByRole('menuitem',{name:'Rename draft'})
  await item.press('End')
  await page.keyboard.press('Home')
  await expect(item).toBeFocused()
  await expect(item).toHaveCSS('outline-offset','-4px')
  await page.keyboard.press('Enter')
  const dialog=page.locator('dialog[open]')
  await expect(dialog.locator(':focus-visible')).toHaveCSS('outline-offset','-4px')
  await page.keyboard.press('Escape')
  await expect(action).toBeFocused()
  await expect(action).toHaveCSS('outline-offset','-4px')
})
