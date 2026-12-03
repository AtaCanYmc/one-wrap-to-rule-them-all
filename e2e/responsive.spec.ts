import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: '320px', width: 320, height: 568 },
  { name: '375px', width: 375, height: 812 },
  { name: '1280px', width: 1280, height: 800 },
] as const;

for (const vp of VIEWPORTS) {
  test(`zero horizontal overflow at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');
    await expect(page.locator('header')).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
  });
}

test('editor dialog focus, Escape dismiss, and OG PNG / Slide ZIP export', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');

  // Open QuickEditorDrawer (last visible header button is Edit/Düzenle)
  await page.locator('header button:visible').last().click();
  const drawer = page.locator('dialog.quick-editor-dialog');
  await expect(drawer).toHaveAttribute('open', '');

  // Open GitHub modal inside Step 1 and dismiss with Escape
  await drawer.locator('button:has-text("GitHub")').click();
  const modal = page.locator('dialog.center-modal-dialog');
  await expect(modal).toHaveAttribute('open', '');
  const patLink = modal.locator('a[href^="https://github.com/settings/personal-access-tokens/new"]');
  await expect(patLink).toHaveAttribute('target', '_blank');
  await expect(patLink).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(patLink).toHaveCSS('cursor', 'pointer');
  await page.context().route('https://github.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: 'GitHub token settings' })
  );
  const [patPage] = await Promise.all([page.waitForEvent('popup'), patLink.click()]);
  await expect(patPage).toHaveURL(
    /^https:\/\/github\.com\/settings\/personal-access-tokens\/new\?/
  );
  await patPage.close();
  await page.keyboard.press('Escape');
  await expect(modal).not.toHaveAttribute('open', '');

  // Navigate to Step 4 (Export) and download OG Card PNG
  await drawer.locator('nav button').nth(3).click();
  const [ogDownload] = await Promise.all([
    page.waitForEvent('download'),
    drawer.locator('button:has-text("OG")').click(),
  ]);
  expect(ogDownload.suggestedFilename()).toMatch(/^onewrap-og-.*\.png$/);

  // Download Batch Slide PNG ZIP
  const [zipDownload] = await Promise.all([
    page.waitForEvent('download'),
    drawer.locator('button:has-text("PNG ZIP")').click(),
  ]);
  expect(zipDownload.suggestedFilename()).toMatch(/^onewrap-.*-slides\.zip$/);

  // Dismiss drawer with Escape
  await page.keyboard.press('Escape');
  await expect(drawer).not.toHaveAttribute('open', '');
});

test('embed mode (?embed=1) hides TopBar and has zero horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/?embed=1');
  await expect(page.locator('header')).toHaveCount(0);
  await expect(page.locator('main')).toBeVisible();

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
});

test('GitHub Wrapped content follows the selected language', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'tr'));
  await page.goto('/');
  await page.locator('header select').nth(2).selectOption('en');

  const languageSelect = page.getByLabel('Select Language');
  await expect(languageSelect).toHaveValue('en');

  await page.locator('header button:visible').last().click();
  const drawer = page.locator('dialog.quick-editor-dialog');
  await drawer.getByRole('button', { name: 'Generate GitHub Wrap' }).click();

  await page.route('https://api.github.com/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/users/octocat') {
      await route.fulfill({
        json: {
          login: 'octocat',
          name: 'The Octocat',
          bio: null,
          avatar_url: '',
          public_repos: 8,
          followers: 100,
        },
      });
    } else if (url.pathname.endsWith('/repos')) {
      await route.fulfill({
        json: [{ name: 'Hello-World', stargazers_count: 42, language: 'TypeScript', fork: false }],
      });
    } else {
      await route.fulfill({ json: [] });
    }
  });

  const githubModal = page.locator('dialog.center-modal-dialog');
  await githubModal.locator('input[placeholder="@username"]').fill('octocat');
  await githubModal.getByRole('button', { name: 'Generate GitHub Wrap' }).click();
  await expect(page.locator('main')).toContainText('GITHUB RECAP');
});

test('safe-zone overlay toggles with G, allows click-through navigation, and hides in ?embed=1', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.locator('main')).toBeVisible();

  // Toggle safe-zone on with G
  await page.keyboard.press('g');
  const overlay = page.locator('[data-testid="safe-zone-overlay"]');
  await expect(overlay).toBeVisible();
  await expect(overlay).toHaveCSS('pointer-events', 'none');

  // Click right side of player to advance slide while overlay is active
  const playerCard = page.locator('main div.aspect-\\[9\\/16\\]');
  const box = await playerCard.boundingBox();
  expect(box).not.toBeNull();
  if (box) {
    await page.mouse.click(box.x + box.width * 0.8, box.y + box.height * 0.5);
  }
  await expect(playerCard).toContainText('2 /');

  // Verify ?embed=1 hides safe-zone overlay even if localStorage has it enabled
  await page.goto('/?embed=1');
  await page.keyboard.press('g');
  await expect(page.locator('[data-testid="safe-zone-overlay"]')).toHaveCount(0);
});
