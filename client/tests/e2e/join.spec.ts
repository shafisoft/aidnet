import { test, expect } from '@playwright/test'
import { gotoStable } from './lib/ui'

// /join is authenticated ("join = sign in"): the guard sends anon
// visitors to the login page, and opt-ins become account-linked so
// approvals are assignable.
const INDIVIDUAL_STATE = 'tests/e2e/.auth/individual.json'

test.describe('Join Page', () => {
  test.describe('anon access', () => {
    test('When anon opens /join, redirected to the sign-in page', async ({
      page,
    }) => {
      await gotoStable(page, '/join/')
      await expect(page).toHaveURL(/\/auth\/login/)
    })

    test('When anon browses sponsorships, enlisting requires sign-in', async ({
      page,
    }) => {
      await gotoStable(page, '/sponsorships/')
      await expect(
        page.getByRole('button', { name: 'Sign in to start caring' })
      ).toBeVisible()
      await expect(
        page.getByRole('button', { name: 'Introduce Someone' })
      ).toHaveCount(0)
    })
  })

  test.describe('signed-in individual (org-less, no volunteer approval)', () => {
    test.describe.configure({ mode: 'serial' })

    test.use({ storageState: INDIVIDUAL_STATE })

    test('When signed-in user opens /join?type=volunteer, opt-in form shows', async ({
      page,
    }) => {
      await gotoStable(page, '/join/?type=volunteer')
      await expect(
        page.getByRole('heading', { name: 'Volunteer Registration' })
      ).toBeVisible()
      await expect(page.getByText('Full name')).toBeVisible()
      await expect(page.getByText('Mobile number')).toBeVisible()
      await expect(
        page.getByRole('button', { name: 'Register as Volunteer' })
      ).toBeVisible()
    })

    test('When non-volunteer opens sponsorships, Introduce Someone is hidden', async ({
      page,
    }) => {
      await gotoStable(page, '/sponsorships/')
      await expect(
        page.getByRole('button', { name: 'Introduce Someone' })
      ).toHaveCount(0)
      await expect(
        page.getByRole('button', { name: 'Help in person too?' })
      ).toBeVisible()
    })
  })
})
