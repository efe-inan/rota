import { expect, test } from '@playwright/test';

test.describe('Rota E2E', () => {
  test('bilingual TR/EN switch persists across page reload', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Turn customer feedback/i,
    );

    await page.getByRole('button', { name: 'TR', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Müşteri geri bildirimlerini/i,
    );

    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Müşteri geri bildirimlerini/i,
    );

    // Switch back to EN so subsequent assertions see clean default locale
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Turn customer feedback/i,
    );
  });

  test('dark mode toggle persists across reload and footer exposes portfolio & GitHub links', async ({
    page,
  }) => {
    await page.goto('/');

    // Verify footer links to portfolio and GitHub
    const portfolioLink = page.locator('footer a[href="https://efeinan.dev"]');
    const githubLink = page.locator('footer a[href="https://github.com/efe-inan"]');
    await expect(portfolioLink).toBeVisible();
    await expect(githubLink).toBeVisible();

    // Toggle dark mode on and verify persistence after reload
    await page.getByTestId('theme-toggle').click();
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);

    await page.reload();
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);

    // Toggle back to light mode
    await page.getByTestId('theme-toggle').click();
    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
  });

  test('demo login -> create feedback -> roadmap move -> changelog publish -> verified webhook delivery', async ({
    page,
  }) => {
    const stamp = Date.now().toString().slice(-6);
    const fbTitle = `E2E Webhook Test ${stamp}`;
    const releaseTitle = `E2E Release ${stamp}`;

    await page.goto('/');
    await page.getByRole('button', { name: /Try Live Demo/i }).first().click();
    await page.waitForURL('**/app/acme-cloud/feedback', { timeout: 25000 });

    // Create feedback item
    await page.getByRole('button', { name: 'New feedback' }).click();
    await page.getByLabel('Title').fill(fbTitle);
    await page.getByLabel('Description').fill('Created during Playwright E2E run.');
    await page.getByRole('dialog').getByRole('button', { name: 'Create' }).click();
    await expect(page.getByText(fbTitle)).toBeVisible({ timeout: 10000 });

    // Move item status on Roadmap (move first visible planned item to in_progress)
    await page.getByRole('link', { name: 'Roadmap' }).click();
    await page.waitForURL('**/app/acme-cloud/roadmap');
    const plannedSelect = page
      .locator('section[aria-label="Planned"] select')
      .first();
    await plannedSelect.selectOption('in_progress');
    await expect(page.getByText('Status updated.')).toBeVisible({ timeout: 10000 });

    // Create and publish a changelog entry
    await page.getByRole('link', { name: 'Changelog' }).click();
    await page.waitForURL('**/app/acme-cloud/changelog');
    await page.getByRole('button', { name: 'New release' }).click();
    await page.getByLabel('Release title').fill(releaseTitle);
    await page.getByLabel('Version tag').fill(`v9.${stamp}`);
    await page.getByLabel('Release notes (Markdown)').fill('## E2E\n- Verified webhook dispatch');
    await page.getByRole('button', { name: 'Publish release' }).click();
    await expect(page.getByText(/Release published/i)).toBeVisible({ timeout: 15000 });

    // Check signed webhook delivery log (200 OK from /api/demo/webhook-sink)
    await page.getByRole('link', { name: 'Developers' }).click();
    await page.waitForURL('**/app/acme-cloud/developers');
    await expect(page.getByText('changelog.published').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('200').first()).toBeVisible();

    // Create a scoped API key and verify /api/v1/feedback returns 200 (guards against PGRST201)
    await page.getByRole('button', { name: 'API Keys' }).click();
    await page.getByLabel('Key name').fill(`E2E Key ${stamp}`);
    await page.getByRole('button', { name: 'Create API key' }).click();
    const keyDialog = page.getByRole('dialog');
    await expect(keyDialog).toBeVisible({ timeout: 10000 });
    const plaintextKey = (await keyDialog.locator('code').innerText()).trim();
    const apiRes = await page.request.get('/api/v1/feedback', {
      headers: { Authorization: `Bearer ${plaintextKey}` },
    });
    expect(apiRes.status()).toBe(200);
    await page.keyboard.press('Escape');

    // Reset demo workspace so database stays clean
    const resetRes = await page.request.post('/api/demo/reset');
    expect(resetRes.ok()).toBe(true);
  });

  test('mobile landing fits 375px, /app/[slug] redirects, and unknown portal returns 404', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);

    const missingPortalRes = await page.request.get('/p/does-not-exist-xyz');
    expect(missingPortalRes.status()).toBe(404);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.getByRole('button', { name: /Try Live Demo/i }).first().click();
    await page.waitForURL('**/app/acme-cloud/feedback', { timeout: 25000 });

    await page.goto('/app/acme-cloud');
    await page.waitForURL('**/app/acme-cloud/feedback', { timeout: 10000 });
  });

  test('playground CSS stress test isolates Shadow DOM widget and submits feedback to portal', async ({
    page,
  }) => {
    const stamp = Date.now().toString().slice(-6);
    const widgetTitle = `Widget E2E Feedback ${stamp}`;

    await page.goto('/playground');
    const hostHeading = page.getByTestId('host-heading');
    await expect(hostHeading).toBeVisible();

    // Wait for Shadow DOM launcher mounted by /widget.js
    const launcher = page.locator('#rota-widget-root #rota-launch');
    await expect(launcher).toBeVisible({ timeout: 10000 });

    // Enable aggressive global host CSS stress test
    await page.getByTestId('stress-test-toggle').check();

    // Host heading MUST mutate to red Comic Sans
    const hostStyles = await hostHeading.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { color: cs.color, fontFamily: cs.fontFamily };
    });
    expect(hostStyles.color).toBe('rgb(220, 38, 38)');
    expect(hostStyles.fontFamily.toLowerCase()).toContain('comic sans');

    // Shadow DOM widget launcher MUST remain completely isolated
    const widgetStyles = await launcher.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { color: cs.color, fontFamily: cs.fontFamily, borderRadius: cs.borderRadius };
    });
    expect(widgetStyles.color).toBe('rgb(255, 255, 255)');
    expect(widgetStyles.fontFamily.toLowerCase()).not.toContain('comic sans');
    expect(widgetStyles.borderRadius).not.toBe('0px');

    // Submit feedback via Shadow DOM widget
    await launcher.click();
    await page.locator('#rota-widget-root #rota-t').fill(widgetTitle);
    await page.locator('#rota-widget-root #rota-d').fill('Submitted from CSS-stressed host page.');
    await page.locator('#rota-widget-root #rota-submit').click();
    await expect(page.locator('#rota-widget-root .msg.ok')).toBeVisible({ timeout: 10000 });

    // Confirm item appears on public portal
    await page.goto('/p/acme-cloud');
    await expect(page.getByText(widgetTitle)).toBeVisible({ timeout: 10000 });

    // Clean up test submission from demo workspace
    await page.goto('/');
    await page.getByRole('button', { name: /Try Live Demo/i }).first().click();
    await page.waitForURL('**/app/acme-cloud/feedback', { timeout: 25000 });
    await page.request.post('/api/demo/reset');
  });
});
