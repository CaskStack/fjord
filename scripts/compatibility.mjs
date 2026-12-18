// Smoke-test the standalone download without a server, network or framework setup.
import {chromium, firefox, webkit, expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'

const docs = pathToFileURL('dist/docs/index.html')
for (const engine of [chromium,firefox,webkit]) {
  const browser = await engine.launch(engine===chromium ? {executablePath:process.env.CHROMIUM_PATH} : {})
  const errors = [], logs = []
  let page
  try {
    page = await browser.newPage({viewport:{width:375,height:800}, reducedMotion:'reduce', offline:true})
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',message=>{ if (['error','warning'].includes(message.type())) logs.push(message.type()+': '+message.text()) })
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
    await open('GlassDialog','GlassDialog')
    const actions = page.getByRole('button',{name:'Actions',exact:true}).first()
    await actions.press('Enter')
    const rename = page.getByRole('menuitem',{name:'Rename draft'})
    await expect(rename).toBeFocused()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog',{name:'Rename draft'})
    await expect(dialog).toBeVisible()
    const field = dialog.getByLabel('Draft name')
    await field.fill('   ')
    await field.press('Enter')
    await expect(field).toBeFocused()
    expect(await field.evaluate(input=>input.validity.patternMismatch)).toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(actions).toBeFocused()
    await open('Drawer','Drawer')
    await page.evaluate(()=>{ window.__probe=[]; const P=window.__probe
      for (const t of ['pointerdown','mousedown','pointerup','mouseup','click']) document.addEventListener(t,e=>P.push(t+' '+(e.target.outerHTML||e.target.nodeName||'').slice(0,80)+' at '+e.clientX+','+e.clientY),true)
      new MutationObserver(ms=>ms.forEach(m=>P.push('open '+m.target.open+' '+(m.target.querySelector('h2')?.textContent)+' '+new Error().stack.split('\n').slice(1,4).join('|')))).observe(document.body,{subtree:true,attributeFilter:['open']})
      new MutationObserver(ms=>ms.forEach(m=>m.removedNodes.forEach(n=>n.querySelectorAll&&n.querySelectorAll('dialog').length&&P.push('removed dialog subtree '+n.localName+'.'+n.className)))).observe(document.body,{subtree:true,childList:true})
    })
    const sheetButton=page.getByRole('button',{name:'Open bottom sheet'})
    const sheetBox=await sheetButton.boundingBox()
    console.error("probe button box",JSON.stringify(sheetBox),engine.name())
    console.error('probe state',engine.name(),JSON.stringify(await page.evaluate(({x,y})=>{
      const hit=document.elementFromPoint(x,y), all=document.elementsFromPoint(x,y).slice(0,6).map(e=>e.localName+'.'+e.className+(e.id?'#'+e.id:''))
      const cs=el=>{const c=getComputedStyle(el);return [c.pointerEvents,c.visibility,c.display].join('/')}
      return {hit:hit&&hit.outerHTML.slice(0,120),all,html:cs(document.documentElement),body:cs(document.body),htmlAttrs:[...document.documentElement.attributes].map(a=>a.name+'='+a.value).join(' '),
        popovers:[...document.querySelectorAll('[popover]')].filter(e=>e.matches(':popover-open')).map(e=>e.outerHTML.slice(0,100)),
        vt:!!document.activeViewTransition, inert:[...document.querySelectorAll('[inert]')].map(e=>e.localName+'.'+e.className).slice(0,5),
        anims:document.getAnimations().length}
    },{x:sheetBox.x+sheetBox.width/2,y:sheetBox.y+sheetBox.height/2})))
    await sheetButton.click()
    await page.waitForTimeout(500)
    console.error('probe',engine.name(),JSON.stringify(await page.evaluate(()=>window.__probe)))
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
    await page.getByRole('checkbox',{name:'Show refraction grid'}).check()
    await expect(page.locator('.fgd-grid')).toHaveCSS('pointer-events','none')
    await page.getByRole('slider',{name:'Edge width'}).press('Home')
    await expect(page.locator('.fgd pre')).toContainText('--fj-glass-bevel: 0.08;')
    await page.getByRole('slider',{name:'Lens depth'}).press('End')
    await expect(page.locator('.fgd pre')).toContainText('--fj-glass-depth: 1;')
    await page.getByRole('navigation',{name:'Designers'}).getByText('Orb').click()
    await expect(page.locator('.orb-designer .fj-orb')).toBeVisible()
    await page.getByRole('navigation',{name:'Designers'}).getByText('Glass').click()
    await expect(page.locator('.fgd pre')).toContainText('--fj-glass-depth: 1;')
    await open('dashboard','Campaign dashboard')
    await open('controls','Control gallery')
    await page.emulateMedia({reducedMotion:'no-preference'})
    const guests = page.getByRole('tab',{name:'Guests'})
    await guests.hover()
    await page.mouse.down()
    await expect(guests).toHaveAttribute('data-fj-pulling')
    await page.mouse.up()
    await expect(guests).toHaveAttribute('aria-selected','true')
    await expect(guests).not.toHaveAttribute('data-fj-pulling')
    const tabs = page.locator('.fc-gallery [role=tablist]')
    // An unknown transparency query can suppress the whole glass block.
    // Check the native tab indicator in engines that take the opaque path.
    if (await page.evaluate(()=>matchMedia('not (prefers-reduced-transparency:reduce)').matches)) {
      await expect(guests).toHaveCSS('text-decoration-line',/underline/)
    } else {
      await expect(guests).toHaveCSS('border-bottom-width','3px')
      await expect(tabs).toHaveCSS('backdrop-filter','none')
    }
    await expect.poll(()=>tabs.evaluate(el=>el.style.getPropertyValue('--fj-selection-lens'))).toBe('')
    await expect(page.locator('.fc-gallery .fj-stepper input')).toHaveCSS('box-shadow',/inset/)
    const rail = page.locator('.fc-gallery .fj-interval')
    await rail.scrollIntoViewIfNeeded()
    const track = await rail.boundingBox()
    await page.mouse.move(track.x+track.width*.25,track.y+track.height/2)
    await page.mouse.down()
    await page.mouse.move(track.x+track.width*.35,track.y+track.height/2,{steps:3})
    const lift = ()=>rail.locator('input').first().evaluate(el=>el.style.getPropertyValue('--fj-lift'))
    await expect.poll(lift).toBe('1')
    await page.mouse.up()
    await expect.poll(lift).toBe('')
    await page.getByRole('tab',{name:'Art'}).click()
    const sun = page.getByRole('slider',{name:'Sun height'})
    const fill = ()=>sun.evaluate(el=>getComputedStyle(el).getPropertyValue('--fj-track'))
    await expect.poll(fill).toContain('68%')
    await sun.press('ArrowLeft')
    await expect(sun).toHaveValue('67')
    await expect.poll(fill).toContain('67%')
    await open('DataGrid','DataGrid')
    const grid = page.getByRole('treegrid')
    await grid.press('ArrowDown')
    await grid.press('Enter')
    await expect(grid).toHaveAttribute('aria-rowcount','1198')
    await grid.press('Enter')
    await expect(grid).toHaveAttribute('aria-rowcount','1201')
    await open('SmartForm','SmartForm')
    await expect(page.getByRole('region',{name:'Club signup example'})).toBeVisible()
    await open('AnalyticsDashboard','AnalyticsDashboard')
    await open('WorkspaceShell','WorkspaceShell')
    expect(errors).toEqual([])
    console.log(engine.name(),browser.version(),'offline smoke check passed')
  } catch (error) {
    // Say which engine failed and what the page reported, since CI is the only place some engines run.
    console.error(engine.name(),'failed. Page errors:',JSON.stringify(errors),'Console:',JSON.stringify(logs))
    const dialogs = await page?.evaluate(()=>[...document.querySelectorAll('dialog')].map(d=>{
      const {display,visibility,opacity}=getComputedStyle(d), {width,height}=d.getBoundingClientRect()
      return {label:d.getAttribute('aria-label') || d.querySelector('h2')?.textContent, open:d.open, display, visibility, opacity, width, height}
    })).catch(()=>null)
    console.error('Dialogs:',JSON.stringify(dialogs),'URL:',page?.url())
    throw error
  } finally { await browser.close() }
}
