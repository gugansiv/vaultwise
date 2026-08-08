// We intentionally do NOT drop the app's database on teardown — it contains the
// user's real seed/data. The dev server also keeps it open. Global setup is
// idempotent (db push + createMany against fixed IDs), so re-runs are safe.
async function globalTeardown() {
  console.log('[teardown] skipped — app database left intact (idempotent seed).')
}

export default globalTeardown
