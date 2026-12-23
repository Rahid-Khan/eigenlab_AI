import { expect, test } from '@playwright/test';

test('the light workspace opens at the matrix solver and supports mobile navigation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.addInitScript(() => localStorage.setItem('eigenlab-theme', 'dark'));
  await page.goto('/');
  const navigation = page.getByRole('navigation', { name: 'Project sections' });
  const solve = page.getByRole('button', { name: 'Solve matrix', exact: true });
  await expect(solve).toBeVisible();
  await expect(navigation.getByRole('link')).toHaveText(['Matrix solver', 'PCA laboratory', 'AI application']);
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
  await navigation.getByRole('link', { name: 'PCA laboratory' }).click();
  await expect(page.getByRole('button', { name: 'Run PCA', exact: true })).toBeVisible();
  await page.goBack();
  await expect(solve).toBeVisible();
  await page.goto('/#presentation');
  await expect(solve).toBeVisible();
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
  await expect(page.locator('.pca-bar-track > .retained').first()).toHaveCSS('background-color', 'rgb(128, 86, 152)');
  const chart = page.getByRole('article', { name: 'Interactive PCA chart' });
  await chart.getByRole('button', { name: 'Center data', exact: true }).click();
  await chart.getByLabel('Chart observation').selectOption({ value: '1' });
  const selectedObservation = chart.locator('.pca-observation');
  await expect(selectedObservation).toContainText('(2, 1)');
  await expect(selectedObservation).toContainText('(-3.25, -4.25)');
  await chart.getByLabel('Centering progress').fill('0.5');
  await expect(chart.getByLabel('Centering progress')).toHaveValue('0.5');
  await expect(selectedObservation).toContainText('At 50% (-0.625, -1.625)');
  await chart.getByRole('button', { name: 'View scores' }).click();
  await expect(chart.getByRole('img', { name: /Principal-component scores/ })).toBeVisible();
  await page.getByLabel('Metric').selectOption('cumulative');
  await expect(page.getByRole('list', { name: 'Cumulative explained variance' })).toContainText('100%');
  await page.getByRole('button', { name: '5. Measure error, storage, and verify' }).click();
  await expect(page.getByText('Pass · Eigenvalues agree with SVD')).toBeVisible();
  await page.getByLabel('Retained components').fill('2');
  await expect(results).toContainText('100%');
  await expect(results).toContainText('22 vs 16 raw');
  await expect(page.getByRole('button', { name: '5. Measure error, storage, and verify' })).toHaveAttribute('aria-current', 'step');
  await page.getByRole('button', { name: '1. Calculate means and center the data' }).click();
  await page.getByLabel('Observation 1, Sensor 1', { exact: true }).fill('9');
  await expect(page.getByRole('table', { name: 'Feature means μ' })).toContainText('6.25');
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
  await page.getByRole('button', { name: '1. Calculate means and center the data' }).click();
  await expect(page.getByRole('table', { name: 'Standardized data Z = (X − μ) / s' })).toBeVisible();
  await page.getByRole('button', { name: '4. Project and reconstruct' }).click();
  await expect(page.getByRole('table', { name: 'Extracted features T = ZW' })).toBeVisible();
  await page.getByRole('button', { name: '3. Find principal components and explained variance' }).click();
  await page.getByRole('button', { name: 'Work through covariance eigenpairs' }).click();
  await expect(page).toHaveURL(/#eigen$/);
  await page.getByRole('button', { name: 'Solve matrix' }).click();
  await expect(page.getByRole('region', { name: 'Eigenvalues' }).getByRole('listitem')).toHaveText(['2', '0']);
  await page.getByRole('link', { name: 'PCA laboratory', exact: true }).click();
  await page.getByRole('button', { name: '4. Project and reconstruct' }).click();
  await expect(page.getByRole('table', { name: 'Extracted features T = ZW' })).toBeVisible();
});

test('AI application compares component counts and downloads the live report', async ({ page }) => {
  await page.goto('/#application');
  await expect(page.getByText('12 vs 16', { exact: true })).toBeVisible();
  await page.getByLabel('Components to keep').selectOption('2');
  await expect(page.getByText('22 vs 16', { exact: true })).toBeVisible();
  await page.getByText('How the first window was reconstructed', { exact: true }).click();
  await expect(page.getByText('Project onto the first 2 components', { exact: true })).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download case study report' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('eigenlab-vibration.md');
  expect(await download.failure()).toBeNull();
  await page.getByRole('button', { name: 'Open this sample in PCA' }).click();
  await expect(page.getByLabel('Component count', { exact: true })).toHaveValue('2');
  await expect(page.getByText('22 vs 16 raw', { exact: true })).toBeVisible();
});

test('mixed CSV prepares numeric, date, and categorical columns without sending identifiers', async ({ page }) => {
  await page.goto('/#pca');
  await page.getByLabel('Upload CSV').setInputFiles({
    name: 'mixed.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Index,Email,Country,Subscription Date,Amount\n'
      + '1,case1@example.invalid,"North, Coast",2021-01-01,10\n'
      + '2,case2@example.invalid,South,2021-02-01,\n'
      + '3,case3@example.invalid,"North, Coast",2021-03-01,30\n'
      + '4,case4@example.invalid,South,2021-04-01,40'),
  });
  await expect(page.getByLabel('Use Email as')).toHaveValue('auto');
  await expect(page.getByLabel('Use Email as').locator('option:checked')).toHaveText('Auto · exclude');
  await expect(page.getByLabel('Use Subscription Date as').locator('option:checked')).toHaveText('Auto · date');
  await expect(page.getByRole('alert')).toContainText('Fill missing values in “Amount”');
  await page.getByLabel('Missing values').selectOption('impute');
  const submitted = page.waitForRequest((request) => request.url().endsWith('/api/pca/working'));
  await page.getByRole('button', { name: 'Run PCA', exact: true }).click();
  const request = (await submitted).postDataJSON();
  expect(request.feature_names).toEqual(['Country = North, Coast', 'Country = South', 'Subscription Date (days since 1970)', 'Amount']);
  expect(request.text).not.toContain('example.invalid');
  expect(request.text.split('\n')[1].split(',').at(-1)).toBe('30');
  await expect(page.getByRole('region', { name: 'PCA results' })).toContainText('4 → 1');
  await page.getByLabel('Use Country as').selectOption('ignore');
  await expect(page.getByRole('region', { name: 'PCA results' })).toContainText('2 → 1');
});
