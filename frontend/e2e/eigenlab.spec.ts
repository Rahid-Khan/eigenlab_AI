import { expect, test } from '@playwright/test';

test('overview, theme and hash navigation work on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Eigenvalues and Eigenvectors and Their Applications');
  await expect(page.getByRole('navigation', { name: 'Project sections' }).getByRole('link')).toHaveText([
    'Overview', 'Matrix solver', 'PCA laboratory', 'AI application', 'Presentation',
  ]);
  await page.getByRole('button', { name: 'Light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('link', { name: 'Start interactive lab' }).click();
  await expect(page).toHaveURL(/#eigen$/);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'From eigenpairs to PCA' })).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('PCA sample compares compression in one workspace', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/#pca');
  await page.getByRole('button', { name: 'Run PCA', exact: true }).click();
  const results = page.getByRole('region', { name: 'PCA results' });
  await expect(results).toContainText('96.4%');
  await expect(results).toContainText('0.25');
  await expect(results).toContainText('12 vs 16 raw');
  await expect(results).toContainText('25%');
  await page.getByText('5. Measure error, storage, and verify', { exact: true }).click();
  await expect(page.getByText('Pass · Eigenvalues agree with SVD')).toBeVisible();
  await page.getByLabel('Component count', { exact: true }).fill('2');
  await expect(results).toContainText('100%');
  await expect(results).toContainText('22 vs 16 raw');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('PCA recovers from a failed request', async ({ page }) => {
  const endpoint = '**/api/pca/working';
  await page.route(endpoint, (route) => route.fulfill({ status: 503 }));
  await page.goto('/#pca');
  const run = page.getByRole('button', { name: 'Run PCA', exact: true });
  await run.click();
  await expect(page.getByRole('alert')).toContainText('HTTP 503');
  await page.unroute(endpoint);
  await run.click();
  await expect(page.getByText('12 vs 16 raw', { exact: true })).toBeVisible();
});

test('CSV and custom standardized PCA transfer covariance and preserve state', async ({ page }) => {
  await page.goto('/#pca');
  await page.getByLabel('Upload CSV').setInputFiles({
    name: 'measurements.csv', mimeType: 'text/csv', buffer: Buffer.from('1,1\n2,2\n3,3'),
  });
  await page.getByText('PCA options', { exact: true }).click();
  await page.getByLabel('Choose components by').selectOption('variance');
  await page.getByLabel('Target variance (%)').fill('95');
  await page.getByLabel('Standardize each feature before PCA').check();
  await page.getByRole('button', { name: 'Run PCA', exact: true }).click();
  await expect(page.getByText('2 → 1', { exact: true })).toBeVisible();
  await page.getByText('1. Calculate means and center the data', { exact: true }).click();
  await expect(page.getByRole('table', { name: 'Standardized data Z = (X − μ) / s' })).toBeVisible();
  await page.getByText('4. Project and reconstruct', { exact: true }).click();
  await expect(page.getByRole('table', { name: 'Extracted features T = ZW' })).toBeVisible();
  await page.getByText('3. Find principal components and explained variance', { exact: true }).click();
  await page.getByRole('button', { name: 'Work through covariance eigenpairs' }).click();
  await expect(page).toHaveURL(/#eigen$/);
  await page.getByRole('button', { name: 'Solve matrix' }).click();
  await expect(page.getByRole('region', { name: 'Eigenvalues' }).getByRole('listitem')).toHaveText(['2', '0']);
  await page.getByRole('link', { name: 'PCA laboratory', exact: true }).click();
  await expect(page.getByRole('table', { name: 'Extracted features T = ZW' })).toBeVisible();
});

test('AI application compares component counts and downloads the live report', async ({ page }) => {
  await page.goto('/#application');
  await expect(page.getByText('12 vs 16', { exact: true })).toBeVisible();
  await page.getByLabel('Components to keep').selectOption('2');
  await expect(page.getByText('22 vs 16', { exact: true })).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download case study report' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('eigenlab-vibration.md');
  expect(await download.failure()).toBeNull();
});

test('presentation controls, live compression and full screen work', async ({ page }) => {
  await page.goto('/#presentation');
  await expect(page.getByRole('heading', { name: 'Can two sensors share one feature?' })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('heading', { name: 'Eigenpairs give the principal directions' })).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('12 vs 16', { exact: true })).toBeVisible();
  await page.getByLabel('Presentation components').selectOption('2');
  await expect(page.getByText('22 vs 16', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('Check passed', { exact: true })).toBeVisible();
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await page.getByRole('button', { name: 'Full screen', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Exit full screen' })).toBeVisible();
    await page.getByRole('button', { name: 'Exit full screen' }).click();
    await expect(page.getByRole('button', { name: 'Full screen', exact: true })).toBeVisible();
  }
});
