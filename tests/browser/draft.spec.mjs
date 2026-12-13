import { test, expect } from '@playwright/test'

function draft(page) {
  const button = name => page.getByRole('button', { name, exact: true })
  const subject = page.getByRole('textbox', { name: 'Email subject' })
  const save = button('Save draft')
  const cancel = button('Cancel save')
  const confirm = button('Confirm save')
  const orb = page.locator('.draft-card .fj-orb')
  const revision = page.locator('#revision')
  const saved = page.locator('#saved-subject')
  const dialog = page.getByRole('dialog', { name: 'Save draft?' })
  async function submit() {
    await save.click()
    await confirm.click()
  }
  async function settled(state, version) {
    await expect(orb).toHaveAttribute('data-state', state)
    await expect(revision).toHaveText(String(version))
    await expect(save).toBeEnabled()
    await expect(cancel).toBeHidden()
    await expect(dialog).toBeHidden()
  }
  return { button, subject, save, cancel, confirm, orb, revision, saved, dialog, submit, settled }
}

test.beforeEach(async ({page}) => {
  await page.goto('/')
  await expect(draft(page).revision).toHaveText('0')
})

test('keyboard dismissal restores focus and a confirmed draft survives reload', async ({page}) => {
  const ui = draft(page)
  const title = 'Harvest notes 🍇'
  await ui.subject.fill(title)
  await page.keyboard.press('Tab')
  await expect(ui.save).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(ui.dialog).toBeVisible()
  await expect(ui.button('Cancel')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(ui.save).toBeFocused()
  await ui.settled('idle', 0)
  await page.keyboard.press('Enter')
  await expect(ui.button('Cancel')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(ui.confirm).toBeFocused()
  const request = page.waitForRequest(r => r.method() === 'POST' && new URL(r.url()).pathname === '/draft')
  await page.keyboard.press('Enter')
  expect((await request).postDataJSON()).toMatchObject({subject: title, revision: 0})
  await ui.settled('success', 1)
  await expect(ui.saved).toHaveText(title)
  expect(new URL(page.url()).search).toBe('')
  await page.reload()
  await expect(ui.saved).toHaveText(title)
  await expect(ui.revision).toHaveText('1')
})

test('server rejects blank and long subjects and accepts 60 Unicode code points', async ({page}) => {
  const ui = draft(page)
  for (const [subject, message] of [
    ['   ', 'Enter a subject line.'],
    ['🍇'.repeat(61), 'Shorten the subject to 60 characters or fewer.'],
  ]) {
    await ui.subject.fill(subject)
    const response = page.waitForResponse(r => r.request().method() === 'POST')
    await ui.submit()
    expect((await response).status()).toBe(302)
    await ui.settled('error', 0)
    await expect(ui.subject).toHaveAttribute('aria-invalid', 'true')
    await expect(ui.subject).toHaveAccessibleDescription(new RegExp(message))
  }
  const title = '🍇'.repeat(60)
  await ui.subject.fill(title)
  await ui.submit()
  await ui.settled('success', 1)
  await expect(ui.subject).not.toHaveAttribute('aria-invalid', 'true')
  await expect(ui.saved).toHaveText(title)
})

// Gate the POST before it reaches Go. A real server handles the released request.
async function holdSave(page) {
  const gate = Promise.withResolvers()
  let count = 0
  await page.route('**/draft', async route => {
    count++
    const abort = await gate.promise
    if (abort) await route.abort()
    else await route.continue()
  })
  const ui = draft(page)
  await ui.subject.fill('Cellar notes')
  await ui.submit()
  await expect.poll(() => count).toBe(1)
  await expect(ui.orb).toHaveAttribute('data-state', 'thinking')
  await expect(ui.save).toBeDisabled()
  await expect(ui.cancel).toBeEnabled()
  return { release: gate.resolve, count: () => count }
}

test('pending save ignores duplicate submissions and restores the controls', async ({page}) => {
  const ui = draft(page)
  const pending = await holdSave(page)
  try {
    await ui.subject.evaluate(input => input.form.requestSubmit())
    await expect(ui.dialog).toBeHidden()
    await expect(ui.save).toBeDisabled()
  } finally {
    pending.release(false)
  }
  await ui.settled('success', 1)
  await expect(ui.saved).toHaveText('Cellar notes')
  expect(pending.count()).toBe(1)
})

test('cancel before delivery keeps the unsaved text and clears pending state', async ({page}) => {
  const ui = draft(page)
  const pending = await holdSave(page)
  try {
    await ui.cancel.click()
    await ui.settled('idle', 0)
    await expect(ui.subject).toHaveValue('Cellar notes')
  } finally {
    pending.release(true)
  }
  await page.reload()
  await expect(ui.revision).toHaveText('0')
})

test('retry after a transport failure persists the draft once', async ({page}) => {
  const ui = draft(page)
  await page.route('**/draft', route => route.abort('failed'), {times:1})
  await ui.subject.fill('Second attempt')
  await ui.submit()
  await ui.settled('error', 0)
  await expect(ui.subject).toHaveValue('Second attempt')
  await ui.submit()
  await ui.settled('success', 1)
  await expect(ui.saved).toHaveText('Second attempt')
})
