import { test, expect } from '@playwright/test'

test('lists cocktails and filters by ingredient and category', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Cocktails' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Negroni' })).toBeVisible()

    const search = page.getByPlaceholder('Search by name or ingredient')
    await search.fill('Campari')
    await expect(page.getByRole('heading', { name: 'Negroni' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Gin Sour' })).toHaveCount(0)

    await search.fill('')
    await page.getByLabel('Filter by category').selectOption('Sour')
    await expect(page.getByRole('heading', { name: 'Gin Sour' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Negroni' })).toHaveCount(0)
})

test('saves cabinet ingredients and pre-fills suggestions', async ({ page }) => {
    await page.goto('/cabinet')
    await expect(page.getByRole('heading', { name: 'My Cabinet' })).toBeVisible()

    await page.getByLabel('Gin', { exact: true }).check()
    await page.getByLabel('Campari', { exact: true }).check()
    await page.getByLabel('Sweet Vermouth', { exact: true }).check()
    await page.getByRole('link', { name: 'Find cocktails' }).click()

    await expect(page).toHaveURL(/\/suggestions/)
    await expect(page.getByLabel('Gin', { exact: true })).toBeChecked()
    await expect(page.getByRole('cell', { name: 'Negroni' })).toBeVisible()
    await expect(page.getByRole('cell', { name: '100%' }).first()).toBeVisible()
})

test('scales recipe amounts on the detail page', async ({ page }) => {
    await page.goto('/')
    await page.locator('.card', { hasText: 'Negroni' }).getByRole('link', { name: 'View Recipe' }).click()
    await expect(page.getByRole('heading', { name: 'Negroni' })).toBeVisible()

    await page.getByLabel('Servings').fill('2')
    await page.getByRole('button', { name: 'Scale' }).click()
    await expect(page.getByRole('cell', { name: '60 ml' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Reset' })).toBeVisible()
})

test('creates, edits, and deletes a cocktail end-to-end', async ({ page }) => {
    const uniqueName = `E2E Drink ${Date.now()}`

    await page.goto('/cocktails/new')
    await page.getByLabel('Name *').fill(uniqueName)
    await page.getByLabel('Category').fill('Test')
    await page.getByLabel('Glass', { exact: true }).fill('Coupe')
    await page.getByLabel('Instructions *').fill('Shake with ice and strain.')
    await page.locator('select').first().selectOption({ label: 'Gin' })
    await page.getByPlaceholder('Amount').first().fill('50')
    await page.getByRole('button', { name: 'Create cocktail' }).click()

    await expect(page).toHaveURL(/\/cocktails\/\d+/)
    await expect(page.getByRole('heading', { name: uniqueName })).toBeVisible()

    await page.getByRole('link', { name: 'Edit' }).click()
    await expect(page).toHaveURL(/\/cocktails\/\d+\/edit/)
    await page.getByLabel('Instructions *').fill('Stir with ice and strain.')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByText('Stir with ice and strain.')).toBeVisible()

    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'Delete' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByText(uniqueName)).toHaveCount(0)
})