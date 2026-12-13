import { test, expect } from '@playwright/test'

test('campaign views share appearance and retain planner selections', async ({page}) => {
  await page.goto('/dist/docs/index.html#planner')
  const workspace = page.locator('.workspace-demo')
  const views = workspace.getByRole('navigation', {name:'Campaign views'})
  const planner = workspace.locator('.plan-demo')
  await planner.getByLabel('Filter by Channel').selectOption({label:'Email'})
  await planner.getByRole('button',{name:'Select all matches'}).click()
  await workspace.getByRole('combobox',{name:'Finish',exact:true}).selectOption('frosted')
  await workspace.getByRole('combobox',{name:'Backdrop',exact:true}).selectOption('sunset')
  for (const name of ['Calendar','Workflow','Composer','Dashboard','Planner']) {
    const link = views.getByRole('link',{name})
    await link.click()
    await expect(link).toHaveAttribute('aria-current','page')
    await expect(workspace).toHaveAttribute('data-fjord-material','frosted')
    await expect(workspace).toHaveAttribute('data-fjord-background','sunset')
  }
  await workspace.getByRole('combobox',{name:'Finish',exact:true}).selectOption('solid')
  await expect(workspace).toHaveAttribute('data-fjord-material','solid')
  await expect(planner.getByText('7 rows · 7 selected')).toBeVisible()
})
