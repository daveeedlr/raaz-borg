const { test, expect } = require('@playwright/test');

test.describe('Safari loading regressions', { tag: '@mobile-safari' }, () => {
  // A slow or blocked third-party font must not stall first paint or shared JS.
  for (const base of ['/', '/raaz-borg/']) {
    test(`homepage renders and navigates at ${base} while fonts are pending`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const origin = new URL(test.info().project.use.baseURL).origin;
      page.on('response', response => {
        if (new URL(response.url()).origin === origin && response.status() >= 400)
          errors.push(`${response.status()} ${response.url()}`);
      });
      let release;
      let fontRequested = false;
      const pending = new Promise(resolve => { release = resolve; });
      await page.route('https://fonts.googleapis.com/**', async route => {
        fontRequested = true;
        await pending;
        await route.fulfill({ contentType: 'text/css', body: '' }).catch(() => {});
      });
      try {
        const response = await page.goto(base, { waitUntil: 'commit' });
        expect(response.status()).toBe(200);
        await expect.poll(() => fontRequested).toBe(true);
        await expect(page.locator('h1')).toContainText('Nos vemos');
        await expect(page.locator('h1')).toBeVisible();
        await page.locator('#langToggle').click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page.locator('h1')).toContainText('See you');
        const burger = page.locator('#burger');
        if (await burger.isVisible()) {
          await burger.click();
          await expect(burger).toHaveAttribute('aria-expanded', 'true');
        }
        // Release the optional stylesheet before navigating to avoid abort races.
        release();
        await expect(page.locator('link[href^="https://fonts.googleapis.com/css2"]')).toHaveAttribute('media', 'all');
        await page.locator('nav a[href="fighters.html"]').click();
        await expect(page).toHaveURL(origin + base + 'fighters.html');
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page.locator('.realm-flip-card')).toHaveCount(8);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
        expect(errors).toEqual([]);
      } finally {
        release();
      }
    });
  }

  test('content stays visible if the shared script fails to load', async ({ page }) => {
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.route('**/js/main.js?*', route => route.abort());
    await page.goto('/fighters.html');
    const roster = page.locator('.realm-roster-grid.reveal');
    await expect(roster).toBeVisible();
    await expect(roster).toHaveCSS('opacity', '1');
    await expect(roster.locator('.realm-flip-card')).toHaveCount(8);
  });

  test('missing observer APIs do not break content or mobile controls', async ({ page }) => {
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.addInitScript(() => {
      Object.defineProperty(window, 'IntersectionObserver', { value: undefined });
      Object.defineProperty(window, 'ResizeObserver', { value: undefined });
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('.home-roster .reveal')).toHaveCSS('opacity', '1');
    await expect(page.locator('.deck-pager')).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect.poll(() => page.locator('#realm-deck').evaluate(deck => deck.scrollLeft)).toBeGreaterThan(150);
    await page.locator('#langToggle').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    expect(errors).toEqual([]);
  });

  test('prefixed Pages route keeps athlete entry bilingual without making live auth calls', async ({ page }) => {
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.route('https://*.supabase.co/**', route => route.abort());
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/raaz-borg/competir.html?belt=blue&interest=gp&lang=en');
    await expect(page.locator('#account')).toBeVisible();
    await expect(page.locator('#application')).toBeHidden();
    await expect(page.locator('#belt')).toHaveValue('blue');
    await expect(page.locator('#interest')).toHaveValue('gp');
    await expect(page.locator('#primary-auth')).toHaveText('Create account');
    await page.locator('#auth-signin').click();
    await expect(page.locator('#primary-auth')).toHaveText('Sign in');
    await page.locator('#langToggle').click();
    await expect(page.locator('#primary-auth')).toHaveText('Iniciar sesión');
    expect(errors).toEqual([]);
  });
});
