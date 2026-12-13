import {test,expect} from '@playwright/test'

test('calendar preview moves a release, undoes the move and restores the sample',async ({page})=>{
  await page.goto('/dist/docs/index.html#schedule')
  const demo = page.getByRole('region',{name:'Campaign schedule'})
  const release = demo.getByRole('button',{name:/Winter release email/})
  const day = date => demo.locator('[data-date="2027-01-0'+date+'"]')
  await release.dragTo(day(5))
  await expect(day(5)).toHaveAttribute('aria-pressed','true')
  await expect(day(5)).toHaveAttribute('data-count','2')
  await demo.getByRole('button',{name:'Undo',exact:true}).click()
  await expect(day(4)).toHaveAttribute('aria-pressed','true')
  await expect(day(4)).toHaveAttribute('data-count','3')
  await release.click()
  await demo.getByRole('button',{name:'Delete',exact:true}).click()
  await expect(release).toHaveCount(0)
  await demo.getByRole('button',{name:'Reset calendar'}).click()
  await expect(release).toBeVisible()
})

test('mobile calendar edits a date without dragging and retains the update across views',async ({page})=>{
  await page.setViewportSize({width:320,height:812})
  await page.goto('/dist/docs/index.html#schedule')
  const demo = page.getByRole('region',{name:'Campaign schedule'})
  const fits = async ()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await demo.getByRole('button',{name:/Member preview/}).press('Enter')
  const editor = page.getByRole('dialog',{name:'Edit event'})
  await editor.getByLabel('Title').fill('Private tasting')
  await editor.getByLabel('Date').fill('2027-01-06')
  await editor.getByLabel('Time').fill('13:45')
  await fits()
  await editor.getByRole('button',{name:'Save event'}).click()
  for(const view of ['Month','Agenda','Day','Week']) {
    await demo.getByRole('button',{name:view,exact:true}).click()
    await expect(demo.getByRole('button',{name:/13:45.*Private tasting/})).toBeVisible()
    await fits()
  }
})
