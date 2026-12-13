import {test,expect} from '@playwright/test'
import {build} from 'esbuild'

async function mountFeedback(page) {
  const {outputFiles} = await build({
    bundle:true,write:false,jsx:'automatic',minify:true,
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import {createRoot} from 'react-dom/client'
      import {ActivityPanel,NotificationCenter,AssistantChat} from './packages/react/src/index.tsx'
      window.calls = []
      const job={id:'abc',state:'awaiting_approval',revision:3,version:1,progress:100,results:['Ready to send']}
      createRoot(document.querySelector('main')).render(<>
        <AssistantChat material="frosted" label="Help" initialMessages={[{role:'assistant',text:'Hello'}]}
          respond={(question,{update})=>new Promise(resolve=>window.calls.push({question,update,resolve}))}/>
        <ActivityPanel material="elevated" job={job} onCancel={()=>{}} onApprove={()=>{}}/>
        <NotificationCenter label="Inbox" defaultItems={[{id:'1',title:'Report ready'}]}/>
        <NotificationCenter label="Archive" material="solid"/>
      </>)
    `}
  })
  await page.setViewportSize({width:320,height:720})
  await page.goto('/packages/css/style.css')
  await page.setContent('<!doctype html><link rel="stylesheet" href="/packages/css/style.css"><main data-fjord-background="aurora" data-fjord-material="glass"></main>')
  await page.addScriptTag({content:outputFiles[0].text})
}

test('chat retains the orb and draft through a contrast change and cancels via Escape',async ({page})=>{
  await mountFeedback(page)
  const chat = page.getByRole('region',{name:'Help'})
  await expect(chat).toHaveCSS('backdrop-filter',/blur\(16px\)/)
  const bubble = chat.locator('[data-speaker=assistant] > div')
  await expect(bubble).toHaveCSS('backdrop-filter','none')
  await expect(bubble).toHaveCSS('border-start-start-radius','4px')
  const orb = chat.getByRole('button',{name:/Change orb/})
  await orb.press('Enter')
  const message = chat.getByRole('textbox')
  await message.fill('Compare')
  await message.press('Enter')
  await expect(chat.getByRole('status')).toHaveText('Thinking')
  await message.fill('Next question')
  await page.locator('main').evaluate(el=>el.dataset.fjordPreset='contrast')
  for (const section of await page.getByRole('region').all()) {
    await expect(section).toHaveCSS('backdrop-filter','none')
    await expect(section).toHaveCSS('box-shadow','none')
  }
  await expect(bubble).toHaveCSS('box-shadow','none')
  await expect(orb).toHaveAccessibleName(/glacier/)
  await message.press('Escape')
  await expect(chat.getByRole('status')).toHaveText('Reply stopped')
  await expect(message).toHaveValue('Next question')
  await expect(message).toBeFocused()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('review and inbox keep keyboard actions under nested and opaque finishes',async ({page})=>{
  await mountFeedback(page)
  const inbox = page.getByRole('region',{name:'Inbox'})
  const review = page.getByRole('region',{name:'Review activity'})
  await expect(inbox).toHaveCSS('backdrop-filter',/blur\(6px\)/)
  await expect(page.getByRole('region',{name:'Archive'})).toHaveCSS('backdrop-filter','none')
  await expect(review).toHaveCSS('backdrop-filter',/blur\(24px\)/)
  const approve = review.getByRole('button',{name:'Approve results'})
  await approve.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(approve).toBeFocused()
  const filter = inbox.getByRole('button',{name:'Unread only'})
  await filter.press('Space')
  await page.emulateMedia({contrast:'more'})
  await expect(inbox).toHaveCSS('backdrop-filter','none')
  await expect(review).toHaveCSS('backdrop-filter','none')
  await inbox.getByRole('button',{name:/Mark read/}).press('Enter')
  await expect(filter).toBeFocused()
  await expect(inbox).toContainText('No unread notifications')
})

test('stream previews ignore cancelled tools and commit only the finished reply',async ({page})=>{
  await mountFeedback(page)
  const chat = page.getByRole('region',{name:'Help'})
  const message = chat.getByRole('textbox')
  await message.fill('Summary')
  await message.press('Enter')
  await page.evaluate(()=>window.calls[0].update({status:'Reading data',partial:'Draft'}))
  await expect(chat.getByRole('status')).toHaveText('Reading data')
  await expect(chat.getByRole('log').locator('[aria-hidden=true]')).toHaveText('AssistantDraft')
  await message.press('Escape')
  await chat.getByRole('button',{name:'Retry'}).click()
  await page.evaluate(()=>{
    window.calls[1].update({status:'Writing',partial:'Current'})
    window.calls[0].update({status:'Late',partial:'Stale'})
    window.calls[0].resolve('Superseded')
  })
  await expect(chat.getByRole('status')).toHaveText('Writing')
  await expect(chat.getByRole('log')).toContainText('Current')
  await page.evaluate(()=>window.calls[1].resolve('Final'))
  await expect(chat.getByRole('log')).toHaveText('AssistantHelloYouSummaryAssistantFinal')
  await expect(chat.getByRole('log').locator('[aria-hidden=true]')).toHaveCount(0)
})

test('dashboard launcher focuses chat and voice preview follows the chosen state',async ({page})=>{
  await page.setViewportSize({width:320,height:720})
  await page.goto('/dist/docs/index.html#dashboard')
  const report = page.locator('.report-demo')
  await report.getByRole('button',{name:'Ask about this report'}).click()
  await expect(report.getByRole('textbox',{name:'Message'})).toBeFocused()
  const orb = report.locator('.fj-chat-orb .fj-orb')
  await report.getByRole('radio',{name:'Listening'}).check()
  await expect(orb).toHaveAttribute('data-state','listening')
  await report.getByRole('radio',{name:'Speaking'}).check()
  await expect(orb).toHaveAttribute('data-state','speaking')
  await report.getByRole('button',{name:'Summarize the report'}).click()
  await expect(report.getByRole('radio',{name:'Off',exact:true})).toBeChecked()
  await expect(report.getByRole('log')).toContainText('120 clicks')
})
