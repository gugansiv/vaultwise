import { test as base, expect } from '@playwright/test'
import { SEED } from './global-setup'

export const test = base.extend<{ seed: typeof SEED }>({
  seed: async ({}, use) => {
    await use(SEED)
  },
})

export { expect }
