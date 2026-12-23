import { expect, test } from '@playwright/test';

test('PCA sample compares compression and reconstruction using one workspace', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Eigenvalues and Eigenvectors and Their Applications');
  await expect(page.getByRole('navigation', { name: 'Project sections' }).getByRole('button')).toHaveText([
    'Matrix solver', 'PCA case study',
  ]);
  await page.getByRole('button', { name: 'PCA case study' }).click();
  await page.getByRole('button', { name: 'Run PCA', exact: true }).click();
  const results = page.getByRole('region', { name: 'PCA results' });
  await expect(results).toContainText('96.4%');
  await expect(results).toContainText('0.25');
  await expect(results).toContainText('12 vs 16 raw');
  await expect(results).toContainText('25% fewer values');
  await page.getByText('5. Measure error, storage, and verify', { exact: true }).click();
  await expect(page.getByText('Pass · Eigenvalues agree with SVD')).toBeVisible();
  await page.getByText('Hand calculation and Python', { exact: true }).click();
  await page.getByText('View the NumPy code', { exact: true }).click();
  await expect(page.locator('pre')).toContainText('np.linalg.svd');

  await page.getByLabel('Component count', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Run PCA', exact: true }).click();
  await expect(results).toContainText('100%');
  await expect(results).toContainText('22 vs 16 raw');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('PCA recovers from a failed request', async ({ page }) => {
  const endpoint = '**/api/pca/working';
  await page.route(endpoint, (route) => route.fulfill({ status: 503 }));
  await page.goto('/');
  await page.getByRole('button', { name: 'PCA case study' }).click();
  const run = page.getByRole('button', { name: 'Run PCA', exact: true });
  await run.click();
  await expect(page.getByRole('alert')).toContainText('HTTP 503');
  await page.unroute(endpoint);
  await run.click();
  await expect(page.getByText('12 vs 16 raw', { exact: true })).toBeVisible();
});

test('custom standardized PCA shows the working and transfers the covariance', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'PCA case study' }).click();
  await page.getByLabel('Observations', { exact: true }).fill('1,1\n2,2\n3,3');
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
  await expect(page.getByLabel('Square matrix', { exact: true })).toHaveValue('1, 1\n1, 1');
  await page.getByRole('button', { name: 'Solve matrix' }).click();
  await expect(page.getByRole('region', { name: 'Eigenvalues' }).getByRole('listitem')).toHaveText(['2', '0']);
  await page.getByRole('button', { name: 'PCA case study' }).click();
  await expect(page.getByRole('table', { name: 'Extracted features T = ZW' })).toBeVisible();
});
