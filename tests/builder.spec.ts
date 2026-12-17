import { expect, test } from '@playwright/test'

test('shares state in both directions and restores the project', async ({ page }) => {
  await page.goto('/')
  const preview = page.frameLocator('iframe[title="CounterCard"]')
  await expect(preview.locator('strong')).toHaveText('24')
  await preview.getByRole('button', { name: 'Add activity' }).click()
  await expect(page.getByRole('spinbutton', { name: 'count' })).toHaveValue('25')
  await page.getByRole('textbox', { name: 'title', exact: true }).fill('Monthly activity')
  await expect(preview.getByText('Monthly activity')).toBeVisible()
  await page.reload()
  await expect(preview.locator('strong')).toHaveText('25')
  await expect(preview.getByText('Monthly activity')).toBeVisible()
})

test('builds a new TSX component and edits the Puck layout', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.monaco-editor .view-lines')).toBeVisible({ timeout: 15000 })
  await page.locator('.monaco-editor .view-lines').click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText('export default function Greeting({ name = "Ada" }: { name: string }) { return <h2>Hello {name}</h2> }')
  await page.getByRole('button', { name: 'Build block' }).click()
  await expect(page.getByRole('status')).toContainText('Greeting built · 1 pins')
  await expect(page.frameLocator('iframe[title="Greeting"]').getByRole('heading', { name: 'Hello Ada' })).toBeVisible()
  await page.getByRole('button', { name: 'Layout', exact: true }).click()
  await expect(page.getByText('Publish', { exact: true })).toBeVisible()
  await page.getByText('Publish', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Visual workspace' })).toBeVisible()
})

test('connects matching pins by dragging', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('3 wires')).toBeVisible()
  await page.getByRole('button', { name: 'State' }).click()
  await page.getByLabel('Name', { exact: true }).fill('caption')
  await page.getByRole('button', { name: 'Add variable' }).click()
  await page.getByRole('textbox', { name: 'caption' }).fill('Connected title')
  const source = page.locator('.state-node .variable').filter({ hasText: 'caption' }).locator('.react-flow__handle.source')
  const target = page.locator('.component-node .port').filter({ hasText: 'title' }).locator('.react-flow__handle.target')
  const from = (await source.boundingBox())!
  const to = (await target.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 15 })
  await page.mouse.up()
  await expect(page.frameLocator('iframe[title="CounterCard"]').getByText('Connected title')).toBeVisible()
  await expect(page.getByText('3 wires')).toBeVisible()
})
