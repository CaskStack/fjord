import { test, expect } from '@playwright/test'

async function submit(page, text) {
  await page.getByRole('textbox', {name:'Email subject'}).fill(text)
  await page.getByRole('button', {name:'Save draft', exact:true}).click()
  await page.getByRole('button', {name:'Confirm save'}).click()
}

test('an older tab keeps its unsaved text and shows the server version on conflict', async ({page,context}) => {
  await page.goto('/')
  const other = await context.newPage()
  await other.goto('/')
  await expect(other.locator('#revision')).toHaveText('0')
  await submit(page, '  Harvest update  ')
  await expect(page.locator('#saved-subject')).toHaveText('Harvest update')
  await submit(other, 'Release reminder')
  await expect(other.getByRole('alert')).toContainText('changed')
  await expect(other.locator('#revision')).toHaveText('1')
  await expect(other.locator('#saved-subject')).toHaveText('Harvest update')
  await expect(other.getByRole('textbox')).toHaveValue('Release reminder')
  await submit(other, 'Release reminder')
  await expect(other.locator('#revision')).toHaveText('2')
  await page.reload()
  await expect(page.locator('#saved-subject')).toHaveText('Release reminder')
})

test('lost response after commit recovers the saved subject without replaying the POST', async ({page}) => {
  await page.goto('/')
  let writes = 0
  await page.route('**/draft',async route => {
    writes++
    const committed = await route.fetch({maxRedirects:0})
    expect(committed.status()).toBeGreaterThanOrEqual(300)
    expect(committed.status()).toBeLessThan(400)
    await route.abort('failed')
  })
  await submit(page,'Cellar notes')
  await expect(page.locator('#saved-subject')).toHaveText('Cellar notes')
  await expect(page.locator('#revision')).toHaveText('1')
  await expect(page.locator('.draft-card .fj-orb')).toHaveAttribute('data-state','success')
  expect(writes).toBe(1)
})

test('optimistic preview rolls back without replacing the confirmed subject', async ({page}) => {
  await page.goto('/')
  await submit(page,'First subject')
  await expect(page.locator('#revision')).toHaveText('1')
  const gate = Promise.withResolvers()
  await page.route('**/draft', async route => {
    await gate.promise
    await route.continue()
  })
  const invalid = 'a'.repeat(61)
  await submit(page,invalid)
  try {
    await expect(page.getByTestId('pending-subject')).toContainText(invalid)
    await expect(page.locator('#saved-subject')).toHaveText('First subject')
  } finally {
    gate.resolve()
  }
  await expect(page.locator('.draft-card [role=alert]')).toContainText('60')
  await expect(page.getByTestId('pending-subject')).toHaveCount(0)
  await expect(page.locator('#revision')).toHaveText('1')
  await expect(page.getByRole('textbox',{name:'Email subject'})).toHaveValue(invalid)
})
