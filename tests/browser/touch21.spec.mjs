import {test, expect} from '@playwright/test'

test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'})

test('split action follows horizontal touch, cancels cleanly and allows vertical scrolling', async ({page})=>{
  await page.goto('/dist/docs/index.html#controls')
  const action = page.getByRole('button',{name:'Save draft',exact:true})
  await action.evaluate(el=>{
    el.scrollIntoView({block:'center',behavior:'instant'})
    el.dataset.clicks='0'
    el.addEventListener('pointercancel',()=>el.dataset.cancelled=String(!el.hasAttribute('data-fj-pulling')),{once:true})
    el.addEventListener('click',()=>el.dataset.clicks=String(+el.dataset.clicks+1))
  })
  await expect(action).toHaveCSS('touch-action','pan-y pinch-zoom')
  await expect(page.getByRole('tab',{name:'Guests'})).toHaveCSS('touch-action','auto')
  const session = await page.context().newCDPSession(page)
  const {x,y,width,height} = await action.boundingBox()
  const touch = (type,dx,dy=0)=>session.send('Input.dispatchTouchEvent',{
    type,touchPoints:dx===undefined ? [] : [{x:x+width*.25+dx,y:y+height/2+dy,force:.9}]
  })
  await touch('touchStart',0)
  await touch('touchMove',width*.45)
  await expect.poll(()=>action.evaluate(el=>parseFloat(getComputedStyle(el).translate))).toBeGreaterThan(5)
  expect(await action.evaluate(el=>parseFloat(el.style.getPropertyValue('--fj-pointer-x')))).toBeCloseTo(70,0)
  await touch('touchCancel')
  await expect(action).toHaveAttribute('data-cancelled','true')
  await expect(action).not.toHaveAttribute('data-fj-pulling')
  await expect(action).toHaveAttribute('data-clicks','0')
  expect(await action.evaluate(el=>el.style.getPropertyValue('--fj-pointer-x'))).toBe('')
  await action.tap()
  await expect(action).toHaveAttribute('data-clicks','1')
  await expect(action).not.toHaveAttribute('data-fj-pulling')
  const scroll = ()=>page.evaluate(()=>scrollY)
  const before = await scroll()
  await touch('touchStart',0)
  for (const dy of [-30,-60,-90]) await touch('touchMove',0,dy)
  await touch('touchEnd')
  await expect.poll(scroll).toBeGreaterThan(before)
  await expect(action).not.toHaveAttribute('data-fj-pulling')
  await expect(action).toHaveAttribute('data-clicks','1')
})
