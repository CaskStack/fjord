import { test, expect } from '@playwright/test'

const button = (page, name) => page.getByRole('button', { name, exact: true })
const panel = page => page.locator('#draft-review')
const results = page => panel(page).locator('li')
const progress = page => panel(page).getByRole('progressbar', {name: 'Review progress'})
const waitForState = (page, state) =>
  expect(panel(page).getByRole('status')).toHaveText(state, {timeout: 12_000})

async function saveSubject(page, text) {
  await page.getByRole('textbox', {name: 'Email subject'}).fill(text)
  await button(page, 'Save draft').click()
  await button(page, 'Confirm save').click()
  await expect(page.locator('#saved-subject')).toHaveText(text)
}

test.beforeEach(async ({page}) => {
  await page.goto('/')
  await expect(page.getByRole('textbox', {name: 'Email subject'})).toBeVisible()
  await expect(panel(page)).toHaveCount(0)
  await saveSubject(page, 'Harvest notes')
  await expect(button(page, 'Start review')).toBeEnabled()
})

test('reload resumes a running review, shows incremental checks and requires explicit approval', async ({page}) => {
  // Allow for server polling, two reloads and both dialog openings on software-rendered CI.
  test.setTimeout(60_000)
  const starts = []
  const approvals = []
  page.on('request', req => {
    if (req.url().endsWith('/review/start')) starts.push(req)
    if (req.url().endsWith('/review/approve')) approvals.push(req)
  })
  // Pin the first real partial snapshot across reload. The server keeps
  // working, so the next live poll may already contain all three checks.
  let snapshot
  const pinProgress = async route => {
    if (snapshot) return route.fulfill({response:snapshot})
    const response = await route.fetch()
    const {job} = await response.json()
    if (job?.state === 'running' && job.results.length > 0) snapshot = response
    await route.fulfill({response})
  }
  await page.route('**/review', pinProgress)
  await button(page, 'Start review').click()
  await expect(button(page, 'Cancel review')).toBeEnabled()
  await expect(results(page).first()).toContainText('Length: 13 of 60 characters.', {timeout:10_000})
  await page.reload()
  await expect(results(page).first()).toContainText('Length: 13 of 60 characters.', {timeout:10_000})
  expect(await results(page).count()).toBeLessThan(3)
  const partial = await progress(page).evaluate(bar => bar.value / bar.max)
  expect(partial).toBeGreaterThan(0)
  expect(partial).toBeLessThan(1)
  await page.unroute('**/review', pinProgress)
  await waitForState(page, 'Awaiting approval')
  await expect(results(page)).toHaveCount(3)
  await expect(results(page).nth(1)).toContainText('Word count: 2.')
  await expect(results(page).last()).toContainText('Punctuation: no repeated marks.')
  expect(await progress(page).evaluate(bar => bar.value / bar.max)).toBe(1)

  await button(page, 'Approve results').click()
  await expect(page.getByRole('dialog', {name: 'Approve results?'})).toBeVisible()
  await button(page, 'Go back').click()
  await waitForState(page, 'Awaiting approval')
  expect(approvals).toHaveLength(0)
  await button(page, 'Approve results').click()
  await button(page, 'Confirm approval').click()
  await waitForState(page, 'Approved')
  await page.reload()
  await waitForState(page, 'Approved')
  await expect(button(page, 'Start review')).toHaveCount(0)
  expect(starts).toHaveLength(1)
  expect(approvals).toHaveLength(1)
  expect(approvals[0].postDataJSON()).toMatchObject({revision: 1, id: expect.any(String)})
})

test('cancelling while a poll is outstanding prevents an old snapshot from reviving the job', async ({page}) => {
  const release = Promise.withResolvers()
  const finished = Promise.withResolvers()
  let snapshot
  await page.route('**/review', async route => {
    const response = await route.fetch()
    snapshot = await response.json()
    await release.promise
    try {
      // The client may already have aborted this read when it sent cancel.
      if (!route.request().failure()) await route.fulfill({response})
    } finally {
      finished.resolve()
    }
  }, {times: 1})
  await button(page, 'Start review').click()
  try {
    await expect.poll(() => snapshot?.job?.state).toMatch(/^(queued|running)$/)
    await button(page, 'Cancel review').click()
    await waitForState(page, 'Cancelled')
  } finally {
    release.resolve()
  }
  await finished.promise
  await waitForState(page, 'Cancelled')
  await expect(button(page, 'Approve results')).toBeHidden()
  await page.reload()
  await waitForState(page, 'Cancelled')
})

test('retry status recovers a lost start response without repeating the POST', async ({page}) => {
  let starts = 0
  await page.route('**/review/start', async route => {
    starts++
    const response = await route.fetch()
    expect(response.status()).toBe(200)
    await route.abort('failed')
  })
  await page.route('**/review', route => route.abort('failed'), {times: 1})
  await button(page, 'Start review').click()
  await button(page, 'Retry status').click()
  await waitForState(page, 'Awaiting approval')
  await expect(results(page)).toHaveCount(3)
  expect(starts).toBe(1)
})

test('a stale tab must refresh before starting a review of a replaced draft', async ({page,context}) => {
  const other = await context.newPage()
  await other.goto('/')
  await saveSubject(other, 'Winter release')
  await button(page, 'Start review').click()
  await expect(button(page, 'Refresh draft')).toBeVisible()
  await expect(button(page, 'Start review')).toBeDisabled()
  await button(page, 'Refresh draft').click()
  await expect(page.locator('#saved-subject')).toHaveText('Winter release')
  await expect(button(page, 'Start review')).toBeEnabled()
  await expect(results(page)).toHaveCount(0)
})

test('an unresolved field blocks approval until a corrected revision is saved', async ({page}) => {
  await saveSubject(page, 'Hello {{name}}')
  await button(page, 'Start review').click()
  await waitForState(page, 'Failed')
  await expect(results(page).last()).toContainText('merge field')
  await expect(button(page, 'Approve results')).toHaveCount(0)
  await saveSubject(page, 'Hello Alex')
  await waitForState(page, 'Ready for review')
  await expect(results(page)).toHaveCount(0)
})
