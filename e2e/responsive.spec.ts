import { expect, test, type Page } from '@playwright/test';

const VIEWPORTS = [
  { name: '320px', width: 320, height: 568 },
  { name: '375px', width: 375, height: 812 },
  { name: '1280px', width: 1280, height: 800 },
] as const;

const DESKTOP_MIN_WIDTH = 1024;

const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= DESKTOP_MIN_WIDTH;

/** Desktop keeps the editor docked as a panel; smaller viewports open it as a dialog. */
async function openEditor(page: Page) {
  if (isDesktop(page)) {
    const panel = page.getByTestId('desktop-editor-panel');
    await expect(panel).toBeVisible();
    return panel;
  }
  await page.getByTestId('mobile-actions').getByRole('button').last().click();
  const dialog = page.locator('dialog.quick-editor-dialog');
  await expect(dialog).toHaveAttribute('open', '');
  return dialog;
}

for (const vp of VIEWPORTS) {
  test(`landing page fits without overflow and opens studio at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');
    await expect(page.getByTestId('open-studio-btn')).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

    await page.getByTestId('color-mode-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'light');
    const lightOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(lightOverflow.scrollWidth).toBeLessThanOrEqual(lightOverflow.innerWidth);
    await page.getByTestId('color-mode-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');

    await page.getByTestId('open-studio-btn').click();
    await expect(page.locator('header')).toBeVisible();
  });

  test(`zero horizontal overflow at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/?studio=1');
    await expect(page.locator('header')).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
  });

  test(`fusion import controls fit at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/?studio=1');
    const drawer = await openEditor(page);
    await expect(drawer.locator('fieldset').first()).toBeVisible();
    await expect(drawer.locator('input[type="radio"]')).toHaveCount(3);

    await drawer.locator('button:has-text("GitHub")').click();
    const modal = page.locator('dialog.center-modal-dialog');
    await expect(modal.locator('fieldset')).toBeVisible();
    await expect(modal.locator('input[type="radio"]')).toHaveCount(3);
    const controlOverflow = await modal.locator('fieldset').evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(controlOverflow.scrollWidth).toBeLessThanOrEqual(controlOverflow.clientWidth);

    await page.keyboard.press('Escape');
    await expect(modal).not.toHaveAttribute('open', '');
  });

  test(`npm source dialog validates and dismisses at ${vp.name}`, async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => consoleErrors.push(error.message));
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'en'));
    await page.goto('/?studio=1');
    const drawer = await openEditor(page);
    await drawer.getByRole('button', { name: 'npm', exact: true }).click();
    const modal = page.locator('dialog.center-modal-dialog');
    await expect(modal.getByRole('heading', { name: 'npm Wrapped' })).toBeVisible();
    await modal.getByRole('button', { name: 'Package', exact: true }).click();
    await modal.getByLabel('Package', { exact: true }).fill('invalid/name');
    await modal.getByRole('button', { name: 'Generate npm Wrap' }).click();
    await expect(modal.getByRole('alert')).toHaveText('Enter a valid npm username or package name.');

    const overflow = await modal.evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

    await page.keyboard.press('Escape');
    await expect(modal).not.toHaveAttribute('open', '');
    expect(consoleErrors).toEqual([]);
  });

  test(`PyPI source dialog validates and dismisses at ${vp.name}`, async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => consoleErrors.push(error.message));
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'en'));
    await page.goto('/?studio=1');
    const drawer = await openEditor(page);
    await drawer.getByRole('button', { name: 'PyPI', exact: true }).click();
    const modal = page.locator('dialog.center-modal-dialog');
    await expect(modal.getByRole('heading', { name: 'PyPI Wrapped' })).toBeVisible();
    await expect(modal.getByText('Enter up to 20 package names', { exact: false })).toBeVisible();
    await modal.getByLabel('PyPI Wrapped', { exact: true }).fill('invalid package');
    await modal.getByRole('button', { name: 'Generate PyPI Wrap' }).click();
    await expect(modal.getByRole('alert')).toHaveText('Enter one or more valid PyPI package names.');

    const overflow = await modal.evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

    await page.keyboard.press('Escape');
    await expect(modal).not.toHaveAttribute('open', '');
    expect(consoleErrors).toEqual([]);
  });

  test(`Discogs source dialog validates and dismisses at ${vp.name}`, async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => consoleErrors.push(error.message));
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'en'));
    await page.goto('/?studio=1');
    const drawer = await openEditor(page);
    await drawer.getByRole('button', { name: 'Discogs', exact: true }).click();
    const modal = page.locator('dialog.center-modal-dialog');
    await expect(modal.getByRole('heading', { name: 'Discogs Wrapped' })).toBeVisible();
    await expect(modal.getByText('For private collections', { exact: false })).toBeVisible();
    await modal.getByLabel('Public username').fill('bad/name');
    await modal.getByRole('button', { name: 'Build from public collection' }).click();
    await expect(modal.getByRole('alert')).toHaveText(/Enter a valid Discogs username/);

    const overflow = await modal.evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

    await page.keyboard.press('Escape');
    await expect(modal).not.toHaveAttribute('open', '');
    expect(consoleErrors).toEqual([]);
  });

  test(`AI Chat tabs and paste validation fit at ${vp.name}`, async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => consoleErrors.push(error.message));
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'en'));
    await page.goto('/?studio=1');
    const drawer = await openEditor(page);
    await drawer.getByRole('button', { name: 'AI Chat Wrapped' }).click();
    const modal = page.locator('dialog.center-modal-dialog');
    await expect(modal.getByRole('heading', { name: 'AI Chat Wrapped' })).toBeVisible();
    await expect(modal.getByRole('tab', { name: 'Upload export' })).toBeVisible();
    await modal.getByRole('tab', { name: 'Ask your AI' }).click();
    await modal.getByRole('button', { name: 'Copy prompt' }).click();
    await expect(modal.getByRole('button', { name: 'Prompt copied.' })).toBeVisible();
    await modal.getByLabel('Paste the JSON response').fill('{ invalid json }');
    await modal.getByRole('button', { name: 'Build Wrap' }).click();
    await expect(modal.getByRole('alert')).toHaveText('The response is not valid WrapProject JSON.');

    const overflow = await modal.evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

    await page.keyboard.press('Escape');
    await expect(modal).not.toHaveAttribute('open', '');
    expect(consoleErrors).toEqual([]);
  });

  test(`soundtrack controls work without browser errors at ${vp.name}`, async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => consoleErrors.push(error.message));
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'en'));
    await page.goto('/?studio=1');

    const soundToggle = page.locator('header').getByRole('button', { name: 'Unmute' });
    await soundToggle.click();
    await expect(page.locator('header').getByRole('button', { name: 'Mute' })).toBeVisible();
    const drawer = await openEditor(page);
    await drawer.locator('nav button').nth(1).click();
    const soundtrack = drawer.getByLabel('Background rhythm');
    await expect(soundtrack).toHaveValue('auto');
    await soundtrack.selectOption('matcha-ambient');
    await expect(soundtrack).toHaveValue('matcha-ambient');
    await soundtrack.selectOption('off');
    await expect(soundtrack).toHaveValue('off');

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
    expect(consoleErrors).toEqual([]);
  });
}

test('mobile and tablet controls reflow without horizontal overflow', async ({ page }) => {
  const widths = [320, 375, 640, 768, 1023, 1024, 1280];
  await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'en'));
  await page.goto('/?studio=1');

  for (const width of widths) {
    await page.setViewportSize({ width, height: 812 });
    const pageSize = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(pageSize.scrollWidth, `page overflow at ${width}px`).toBeLessThanOrEqual(pageSize.innerWidth);

    const actions = page.getByTestId('mobile-actions');
    if (width < 1024) {
      await expect(actions).toBeVisible();
      const buttons = actions.getByRole('button');
      await expect(buttons).toHaveCount(4);
      for (const button of await buttons.all()) {
        const bounds = await button.boundingBox();
        expect(bounds, `mobile action missing at ${width}px`).not.toBeNull();
        expect(bounds?.width).toBeGreaterThanOrEqual(44);
        expect(bounds?.height).toBeGreaterThanOrEqual(44);
        expect(bounds?.x + (bounds?.width ?? 0)).toBeLessThanOrEqual(width);
      }
    } else {
      await expect(actions).toBeHidden();
    }
  }
});

test('mobile editor targets and source dialog stay usable at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'en'));
  await page.goto('/?studio=1');
  await page.getByTestId('mobile-actions').getByRole('button', { name: 'Edit' }).click();

  const drawer = page.locator('dialog.quick-editor-dialog');
  await expect(drawer).toBeVisible();
  for (const button of await drawer.locator('nav button').all()) {
    const bounds = await button.boundingBox();
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
  }

  await drawer.locator('nav button').nth(3).click();
  const safeZoneButtons = drawer.getByRole('button', {
    name: /^(Off|Universal|Reels|TikTok|Shorts)$/,
  });
  await expect(safeZoneButtons).toHaveCount(5);
  for (const button of await safeZoneButtons.all()) {
    const bounds = await button.boundingBox();
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
  }

  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await page.getByTestId('mobile-actions').getByRole('button', { name: 'Edit' }).click();
  await page.locator('dialog.quick-editor-dialog').getByRole('button', { name: 'Discogs', exact: true }).click();

  const modal = page.locator('dialog.center-modal-dialog');
  const modalBounds = await modal.boundingBox();
  expect(modalBounds?.y).toBeGreaterThanOrEqual(0);
  expect((modalBounds?.y ?? 0) + (modalBounds?.height ?? 0)).toBeLessThanOrEqual(568);
  await expect(modal.locator('.source-modal-content')).toHaveCSS('overflow-y', 'auto');
  await page.keyboard.press('Escape');
  await expect(modal).not.toHaveAttribute('open', '');
});

test('AI Chat export upload imports locally and closes the source dialog', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'en'));
  await page.goto('/?studio=1');
  const drawer = await openEditor(page);
  await drawer.getByRole('button', { name: 'AI Chat Wrapped' }).click();
  const modal = page.locator('dialog.center-modal-dialog');
  await modal.locator('input[type="radio"]').first().check();
  await modal.getByLabel('Select a chat export JSON file').setInputFiles({
    name: 'conversations.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([{
      mapping: {
        user: {
          message: {
            author: { role: 'user' },
            create_time: 1_735_725_600,
            content: { parts: ['Python question'] },
          },
        },
        assistant: {
          message: {
            author: { role: 'assistant' },
            create_time: 1_735_725_660,
            content: { parts: ['A private response'] },
          },
        },
      },
    }])),
  });
  await expect(page.locator('header')).toContainText('ChatGPT Wrapped');
  await expect(page.locator('dialog.center-modal-dialog[open]')).toHaveCount(0);
  await expect(drawer).toBeVisible();
});

test('Discogs CSV upload imports locally and closes the source dialog', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'en'));
  await page.goto('/?studio=1');
  const drawer = await openEditor(page);
  await drawer.getByRole('button', { name: 'Discogs', exact: true }).click();
  const modal = page.locator('dialog.center-modal-dialog');
  await modal.getByLabel('Choose Discogs CSV').setInputFiles({
    name: 'discogs_collection.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from([
      'Artist,Title,Label,Catalog#,Format,Released,Date Added',
      '"Artist Name (2)","Record, Title","Example Label","CAT-1","LP, Album",1978,2026-03-15',
    ].join('\r\n')),
  });

  await expect(page.locator('header').getByText('Discogs Wrapped', { exact: true })).toBeVisible();
  await expect(page.locator('dialog.center-modal-dialog[open]')).toHaveCount(0);
  await expect(drawer).toBeHidden();
});

test('Discogs source dialog opens across all themes', async ({ page }) => {
  const themes = [
    'spotify-2027-acid',
    'editorial-noir',
    'vapor-sunset',
    'cyber-brutalism',
    'swiss-crimson',
    'matcha-studio',
    'terracotta-warm',
    'cobalt-gold',
  ];
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'en'));
  await page.goto('/?studio=1');

  const themeSelect = page.locator('header select').nth(1);
  for (const theme of themes) {
    await themeSelect.selectOption(theme);
    const drawer = await openEditor(page);
    await drawer.getByRole('button', { name: 'Discogs', exact: true }).click();
    const modal = page.locator('dialog.center-modal-dialog');
    await expect(modal.getByRole('heading', { name: 'Discogs Wrapped' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(modal).not.toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
  }
});

test('smart fusion import can be applied and undone as one change', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'en'));
  await page.goto('/?studio=1');
  const drawer = await openEditor(page);
  await drawer.locator('input[value="smart-merge"]').check();
  await drawer.getByRole('button', { name: 'GitHub', exact: true }).click();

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

  const modal = page.locator('dialog.center-modal-dialog');
  await modal.locator('input[placeholder="@username"]').fill('octocat');
  await modal.getByRole('button', { name: 'Generate GitHub Wrap' }).click();
  await expect(modal.getByRole('button', { name: 'Apply merge' })).toBeVisible();
  await modal.getByRole('button', { name: 'Apply merge' }).click();
  await expect(page.locator('dialog.center-modal-dialog[open]')).toHaveCount(0);

  const mergedSources = drawer.getByText('Merged sources').locator('..');
  await expect(mergedSources).toBeVisible();
  await expect(mergedSources.getByText('GitHub', { exact: true })).toBeVisible();
  await drawer.getByRole('button', { name: 'Undo' }).click();
  await expect(drawer.getByText('Merged sources')).toHaveCount(0);
});

test('editor dialog focus, Escape dismiss, and OG PNG / Slide ZIP export', async ({ page }) => {
  await page.setViewportSize({ width: 1023, height: 800 });
  await page.goto('/?studio=1');

  // The editor is a dismissible dialog only below the desktop breakpoint
  const drawer = await openEditor(page);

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
  await expect(drawer).toBeHidden();
});

for (const width of [1023, 1280]) {
  test(`project JSON is filled in and follows project changes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() => window.localStorage.setItem('onewrap.locale', 'en'));
    await page.goto('/?studio=1');
    const drawer = await openEditor(page);
    await drawer.locator('nav button').nth(2).click();
    await drawer.locator('details > summary').click();

    const json = drawer.locator('details textarea');
    const slideCount = async () => {
      const text = await json.inputValue();
      return text ? (JSON.parse(text) as { slides: unknown[] }).slides.length : 0;
    };
    await expect.poll(slideCount).toBeGreaterThan(0);
    const initialCount = await slideCount();

    await drawer.getByRole('button', { name: 'Add Stat' }).click();
    await expect.poll(slideCount).toBe(initialCount + 1);
  });
}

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
  await page.goto('/?studio=1');
  await page.locator('header select').nth(2).selectOption('en');

  const languageSelect = page.getByLabel('Select Language');
  await expect(languageSelect).toHaveValue('en');

  const drawer = await openEditor(page);
  await drawer.getByRole('button', { name: 'GitHub', exact: true }).click();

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
  await page.goto('/?studio=1');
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
