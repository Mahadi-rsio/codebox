import { expect, test, type Locator, type Page } from '@playwright/test'

async function connectPins(page: Page, source: Locator, target: Locator) {
  const from = (await source.boundingBox())!
  const to = (await target.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 15 })
  await page.mouse.up()
}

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
  await page.keyboard.insertText('export const Greeting: React.FC<{ name: string }> = ({ name = "Ada" }) => <h2>Hello {name}</h2>')
  const pane = (await page.locator('.react-flow__pane').boundingBox())!
  await page.mouse.move(pane.x + 30, pane.y + 40)
  await page.mouse.down()
  await page.mouse.move(pane.x + 30, pane.y + pane.height - 20, { steps: 10 })
  await page.mouse.up()
  await page.getByRole('button', { name: 'Build block' }).click()
  await expect(page.getByRole('status')).toContainText('Greeting built · 1 pins')
  const greeting = page.locator('.component-node').filter({ hasText: 'Greeting' })
  await expect(greeting).toBeInViewport({ ratio: 0.95 })
  await expect(greeting.locator('.port-in')).toHaveText('namestring')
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
  await connectPins(page, source, target)
  await expect(page.frameLocator('iframe[title="CounterCard"]').getByText('Connected title')).toBeVisible()
  await expect(page.getByText('3 wires')).toBeVisible()
})

test('rebuilds an edited node and keeps compatible wires when it is renamed', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Edit CounterCard source' }).click()
  await page.locator('.monaco-editor .view-lines').click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText('export default function Activity({ count, active = true }: { count: number; active: boolean }) { return <p>{active ? count : 0} activities</p> }')
  await page.getByRole('button', { name: 'Build block' }).click()
  const graph = page.getByRole('region', { name: 'Blueprint' })
  await expect(graph.locator('.component-node')).toHaveCount(1)
  await expect(graph.getByText('Activity', { exact: true })).toBeInViewport()
  await expect(graph.locator('.port-in')).toHaveText(['countnumber', 'activeboolean'])
  await expect(graph.locator('.react-flow__edge')).toHaveCount(1)
  await expect(page.frameLocator('iframe[title="Activity"]').getByText('24 activities')).toBeVisible()
})

test('adds library blocks and wires the text field and button to shared state', async ({ page }) => {
  await page.goto('/')
  const blueprint = page.getByRole('region', { name: 'Blueprint' })
  for (const [label, name] of [['Text field', 'TextField'], ['Toast', 'Toast'], ['Button', 'Button']]) {
    await blueprint.getByRole('button', { name: 'Component', exact: true }).click()
    await blueprint.getByRole('group', { name: 'Component library' }).getByRole('button', { name: new RegExp('^' + label) }).click()
    await expect(blueprint.locator('.component-node').getByText(name, { exact: true })).toBeInViewport()
  }

  await blueprint.getByRole('button', { name: 'State' }).click()
  await blueprint.getByLabel('Name', { exact: true }).fill('showToast')
  await blueprint.getByLabel('Type', { exact: true }).selectOption('boolean')
  await blueprint.getByRole('button', { name: 'Add variable' }).click()
  await blueprint.getByRole('button', { name: 'Fit View' }).click()

  const pin = (node: string, handle: string) =>
    blueprint.locator('.component-node').filter({ has: page.getByText(node, { exact: true }) }).locator(`[data-handleid="${handle}"]`)
  const statePin = (name: string, direction: 'source' | 'target') =>
    blueprint.locator('.state-node .variable').filter({ hasText: name }).locator(`.react-flow__handle.${direction}`)
  await connectPins(page, pin('TextField', 'out:onValueChange'), statePin('title', 'target'))
  await page.frameLocator('iframe[title="TextField"]').getByRole('textbox', { name: 'Name' }).fill('Library demo')
  await expect(blueprint.getByRole('textbox', { name: 'title', exact: true })).toHaveValue('Library demo')

  const toast = page.frameLocator('iframe[title="Toast"]')
  await expect(toast.getByRole('status')).toHaveText('Changes savedYour updates are ready.')
  await connectPins(page, statePin('showToast', 'source'), pin('Toast', 'in:open'))
  await expect(toast.getByRole('status')).toBeHidden()
  await connectPins(page, pin('Button', 'out:onPress'), statePin('showToast', 'target'))
  await connectPins(page, pin('Toast', 'out:onOpenChange'), statePin('showToast', 'target'))
  const button = page.frameLocator('iframe[title="Button"]').getByRole('button', { name: 'Continue' })
  await button.click()
  await expect(toast.getByRole('status')).toBeVisible()
  await toast.getByRole('button', { name: 'Dismiss toast' }).click()
  await expect(blueprint.getByRole('combobox', { name: 'showToast' })).toHaveValue('false')
  await button.click()
  await expect(toast.getByRole('status')).toBeVisible()
})

test('connects a button directly to a toast and can reopen it after dismissal', async ({ page }) => {
  await page.goto('/')
  const blueprint = page.getByRole('region', { name: 'Blueprint' })
  for (const label of ['Toast', 'Button']) {
    await blueprint.getByRole('button', { name: 'Component', exact: true }).click()
    await blueprint.getByRole('group', { name: 'Component library' })
      .getByRole('button', { name: new RegExp('^' + label) }).click()
    await expect(blueprint.locator('.component-node').getByText(label, { exact: true })).toBeInViewport()
  }
  await connectPins(page, blueprint.locator('[data-handleid="out:onPress"]'), blueprint.locator('[data-handleid="in:open"]'))
  await expect(blueprint.locator('.react-flow__edge')).toHaveCount(4)

  const toast = page.frameLocator('iframe[title="Toast"]')
  const dismiss = toast.getByRole('button', { name: 'Dismiss toast' })
  const button = page.frameLocator('iframe[title="Button"]').getByRole('button', { name: 'Continue' })
  await dismiss.click()
  await expect(toast.getByRole('status')).toBeHidden()
  await button.click()
  await expect(toast.getByRole('status')).toBeVisible()
  await dismiss.click()
  await expect(toast.getByRole('status')).toBeHidden()
  await button.click()
  await expect(toast.getByRole('status')).toBeVisible()
})

test('runs shadcn dropdown, Sonner, switch, and checkbox blocks', async ({ page }) => {
  await page.goto('/')
  const blueprint = page.getByRole('region', { name: 'Blueprint' })
  for (const [label, component] of [
    ['Dropdown menu', 'DropdownMenu'], ['Sonner', 'Sonner'], ['Switch', 'Switch'], ['Checkbox', 'Checkbox'],
  ]) {
    await blueprint.getByRole('button', { name: 'Component', exact: true }).click()
    await blueprint.getByRole('group', { name: 'Component library' })
      .getByRole('button', { name: new RegExp('^' + label) }).click()
    await expect(blueprint.locator('.component-node').getByText(component, { exact: true })).toBeInViewport()
  }
  await connectPins(page, blueprint.locator('[data-handleid="out:onValueChange"]'), blueprint.locator('[data-handleid="in:message"]'))
  const dropdown = page.frameLocator('iframe[title="DropdownMenu"]')
  await dropdown.getByRole('button', { name: 'Choose an option' }).press('Enter')
  await dropdown.getByRole('menuitemradio', { name: 'Option B' }).click()
  await expect(dropdown.getByRole('button', { name: 'Option B' })).toBeVisible()

  const sonner = page.frameLocator('iframe[title="Sonner"]')
  await sonner.getByRole('button', { name: 'Show notification' }).click()
  await expect(sonner.getByText('Option B', { exact: true })).toBeVisible()
  await sonner.getByRole('button', { name: 'Close toast' }).click()
  await expect(sonner.getByText('Option B', { exact: true })).toBeHidden()

  const toggle = page.frameLocator('iframe[title="Switch"]').getByRole('switch', { name: 'Enable notifications' })
  await toggle.click()
  await expect(toggle).toBeChecked()
  const checkbox = page.frameLocator('iframe[title="Checkbox"]').getByRole('checkbox', { name: 'Accept terms' })
  await checkbox.click()
  await expect(checkbox).toBeChecked()
})
