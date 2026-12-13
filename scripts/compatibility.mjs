// Smoke-test the standalone download without a server, network or framework setup.
import {chromium, firefox, webkit, expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'

const docs = pathToFileURL('dist/docs/index.html')
for (const engine of [chromium,firefox,webkit]) {
  const browser = await engine.launch(engine===chromium ? {executablePath:process.env.CHROMIUM_PATH} : {})
  try {
    const page = await browser.newPage({viewport:{width:375,height:800}, reducedMotion:'reduce', offline:true})
    const errors = []
    page.on('pageerror',error=>errors.push(error.message))
    const open = async (hash,title) => {
      await page.goto(docs.href+'#'+hash)
      await expect(page.locator('h1')).toHaveText(title)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    }
    await open('schedule','Campaign calendar')
    const finish = page.getByRole('combobox',{name:'Finish',exact:true})
    await finish.selectOption('solid')
    await page.getByRole('navigation',{name:'Campaign views'}).getByText('Composer').click()
    await expect(page.locator('h1')).toHaveText('Campaign composer')
    await expect(finish).toHaveValue('solid')
    await finish.selectOption('glass')
    await open('Drawer','Drawer')
    await page.getByRole('button',{name:'Open bottom sheet'}).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await open('glass-designer','Glass designer')
    const toggle = page.locator('.fgd-scene [role=switch]')
    await toggle.scrollIntoViewIfNeeded()
    const box = await toggle.boundingBox()
    await page.mouse.move(box.x+box.width-14,box.y+box.height/2)
    await page.mouse.down()
    await page.mouse.move(box.x+13,box.y+box.height/2,{steps:4})
    await expect.poll(()=>toggle.evaluate(el=>el.style.getPropertyValue('--fj-drag'))).toBe('0')
    await page.mouse.up()
    await expect(toggle).not.toBeChecked()
    await page.getByRole('slider',{name:'Lens depth'}).press('End')
    await expect(page.locator('.fgd pre')).toContainText('--fj-glass-depth: 1;')
    await page.getByRole('navigation',{name:'Designers'}).getByText('Orb').click()
    await expect(page.locator('.orb-designer .fj-orb')).toBeVisible()
    await page.getByRole('navigation',{name:'Designers'}).getByText('Glass').click()
    await expect(page.locator('.fgd pre')).toContainText('--fj-glass-depth: 1;')
    await open('dashboard','Campaign dashboard')
    expect(errors).toEqual([])
    console.log(engine.name(),browser.version(),'offline smoke check passed')
  } finally { await browser.close() }
}
