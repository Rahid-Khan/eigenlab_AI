import { expect, test } from '@playwright/test';

test('solver loads and PCA computes the manual example', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Eigenvalue Solver' })).toBeVisible();
  await page.getByRole('button', { name: 'PCA Laboratory', exact: true }).click();
  await expect(page.getByText(/90(\.0+)?% of sample variance/)).toBeVisible({ timeout: 30_000 });
  await page.locator('summary').filter({ hasText: 'Verify the results' }).click();
  await expect(page.getByText(/sklearn_eigenvalues_agree|PASS/).first()).toBeVisible();
});

test('eigen solver shows characteristic equation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Eigenvalue Solver', exact: true }).click();
  await expect(page.getByText(/Characteristic equation/).first()).toBeVisible({ timeout: 30_000 });
});

test('phase 3 matrix editor properties and generators', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Eigenvalue Solver', exact: true }).click();
  await page.locator('summary').filter({ hasText: 'Matrix properties' }).click();
  await expect(page.getByText('Matrix properties')).toBeVisible();
  await expect(page.getByText('Square', { exact: true })).toBeVisible({ timeout: 30_000 });
  await page.locator('summary').filter({ hasText: 'Edit or generate' }).click();
  await page.getByRole('button', { name: 'Generate identity' }).click();
  await expect(page.getByText('Identity', { exact: true })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('Row 1 column 1')).toHaveValue('4');
});

test('phase 4 derivation and characteristic steps', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Eigenvalue Solver', exact: true }).click();
  await expect(page.getByRole('region', {name:'Eigenpairs'})).toBeVisible();
  await expect(page.locator('summary').filter({hasText:'Characteristic equation'})).toHaveCount(1);
  await expect(page.getByText(/Expand determinant/)).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Calculation settings' }).click();
  await page.getByRole('button', { name: 'Performance mode' }).click();
  await page.getByRole('button', { name: 'Solve eigenproblem' }).click();
  await expect(page.getByText(/Performance mode: concise/)).toBeVisible({ timeout: 30_000 });
});

test('phase 5 eigenvector verification and advanced cases', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Eigenvalue Solver', exact: true }).click();
  await page.locator('summary').filter({ hasText: 'Solve for the eigenvectors' }).click();
  await expect(page.getByText(/Homogeneous equations/).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Absolute residual/).first()).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Basis and diagonalization' }).click();
  await expect(page.getByText(/Advanced cases and basis completeness/)).toBeVisible();
});

test('phase 6 diagonalization and matrix tools', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Eigenvalue Solver', exact: true }).click();
  await page.locator('summary').filter({ hasText: 'Basis and diagonalization' }).click();
  await expect(page.getByText(/Diagonalization A = PDP/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Reconstruction error/)).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Matrix operations' }).click();
  await page.getByRole('button', { name: 'Run matrix tools' }).click();
  await expect(page.getByText(/spectral radius/)).toBeVisible({ timeout: 30_000 });
});

test('phase 7 PCA dataset management and pipeline', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'PCA Laboratory', exact: true }).click();
  await page.locator('summary').filter({ hasText: 'Datasets and feature settings' }).click();
  await expect(page.getByText(/Dataset management/)).toBeVisible({ timeout: 30_000 });
  await page.locator('summary').filter({ hasText: 'Dataset summary' }).click();
  await expect(page.getByText(/PCA pipeline/)).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Center the data' }).click();
  await expect(page.getByText(/Covariance heatmap/)).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Reconstruct and measure' }).click();
  await expect(page.getByText(/Dimensionality reduction, reconstruction and storage/)).toBeVisible();
});

test('phase 8 AI demonstrations', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'AI Applications', exact: true }).click();
  await expect(page.getByText(/Machine vibration monitoring/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Image compression', exact: true }).click();
  await expect(page.getByText(/Image compression laboratory/)).toBeVisible();
  await page.getByRole('button', { name: 'Iris classification', exact: true }).click();
  await expect(page.getByText(/Classification before PCA/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Handwritten digits', exact: true }).click();
  await expect(page.getByText(/Handwritten digit feature extraction/)).toBeVisible();
});

test('phase 9 interactive visualization', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Matrix Laboratory', exact: true }).click();
  await expect(page.getByText(/2D eigenvector visualization/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Stretching|Shrinking/)).toBeVisible();
  await page.getByRole('button', { name: 'PCA Laboratory', exact: true }).click();
  await page.locator('summary').filter({ hasText: 'Charts and projections' }).click();
  await expect(page.getByText(/Principal axes and projection lines/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Error heatmap/)).toBeVisible();
});

test('phase 10 automated animation controller', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Eigenvalue Solver', exact: true }).click();
  await page.locator('summary').filter({ hasText: 'Guided walkthrough' }).click();
  await expect(page.getByText(/Automated eigenvalue animation/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Next step' }).first().click();
  await expect(page.getByText(/Introduce the identity matrix/)).toBeVisible();
  await page.getByRole('button', { name: 'PCA Laboratory', exact: true }).click();
  await page.locator('summary').filter({ hasText: 'Guided walkthrough' }).click();
  await expect(page.getByText(/Automated PCA animation/)).toBeVisible({ timeout: 30_000 });
});

test('white theme and responsive resolutions', async ({ page }) => {
  const resolutions: [number, number][] = [
    [320, 568], [375, 812], [430, 932], [768, 1024], [1280, 720],
    [1366, 768], [1440, 900], [1920, 1080], [2560, 1440], [3840, 2160],
  ];
  for (const [width, height] of resolutions) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Solve eigenproblem' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("region",{name:"Eigenpairs"})).toBeVisible();
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `horizontal overflow at ${width}x${height}`).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => localStorage.setItem('eigenlab-theme', 'dark'));
  await page.reload();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.locator('aside')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.getByRole('button', { name: 'Calculation History', exact: true }).click();
  await expect(page.getByRole('heading', {name:'Calculation history'})).toBeVisible();
});

test('phase 12 explanation engine levels', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Eigenvalue Solver', exact: true }).click();
  await page.locator('summary').filter({ hasText: 'Guided walkthrough' }).click();
  await expect(page.getByText(/Explanation level/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Beginner', exact: true }).first().click();
  await expect(page.getByText(/Construct the characteristic equation/)).toBeVisible({ timeout: 30_000 });
});

test('phase 14 full academic report exports', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Reports', exact: true }).click();
  await page.getByRole('button', { name: 'Generate full report' }).click();
  await expect(page.getByText(/24 sections/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('button', { name: 'Jupyter Notebook' })).toBeVisible();
});

test('phase 15 classroom presentation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Presentation Mode', exact: true }).click();
  await expect(page.getByText(/Can one number/)).toBeVisible();
  await expect(page.getByText(/Speaker notes/)).toHaveCount(0);
  for (let i = 1; i < 10; i++) {
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.stage .katex')).toBeVisible();
    await expect(page.locator('.katex-error')).toHaveCount(0);
    if (i === 8) await expect(page.getByText('Live calculation:')).toBeVisible();
  }
  await page.getByText('Presentation tools').click();
  await page.getByRole('button', {name:'22-slide version'}).click();
  await expect(page.getByText('Slide 1 / 22')).toBeVisible();
  await page.getByRole('button', {name:'Presenter notes'}).click();
  await expect(page.getByText(/Speaker notes/)).toBeVisible();
});

test('edits clear stale answers and complex eigenvectors retain their imaginary parts', async ({page}) => {
  await page.goto('/');
  const result = page.getByRole('region',{name:'Eigenpairs'});
  await expect(result).toBeVisible();
  await page.getByLabel('Square matrix A sample').selectOption({index:3});
  await expect(result).toHaveCount(0);
  await page.getByRole('button',{name:'Solve eigenproblem'}).click();
  await expect(result.locator('tbody tr').first().locator('td').nth(1)).toContainText('i');
  await page.reload();
  await expect(result).toBeVisible();
});

test('solves edited 3 × 3 matrices and a 5 × 5 example', async ({ page }) => {
  await page.goto('/');
  const result = page.getByRole('region', { name: 'Eigenpairs' });
  await expect(result).toBeVisible();
  await page.getByLabel('Matrix order').selectOption('3');
  await expect(page.getByRole('grid').locator('input')).toHaveCount(9);
  await page.getByLabel('Row 3 column 3').fill('9');
  await page.getByRole('button', { name: 'Solve eigenproblem' }).click();
  const values = result.locator('tbody tr td:first-child');
  await expect(values).toHaveCount(3);
  expect((await values.allTextContents()).sort()).toEqual(['2', '5', '9']);
  await expect(page.getByText('Calculate A − λI', { exact: true })).toBeVisible();
  await page.getByLabel('Square matrix A sample').selectOption({ label: '5 × 5 diagonal matrix' });
  await expect(page.getByLabel('Matrix order')).toHaveValue('5');
  await expect(page.getByRole('grid').locator('input')).toHaveCount(25);
  await page.getByRole('button', { name: 'Solve eigenproblem' }).click();
  await expect(values).toHaveCount(5);
  expect((await values.allTextContents()).sort()).toEqual(['2', '3', '4', '5', '6']);
  await expect(page.getByText(/Exact symbolic expansion is limited/).first()).toBeVisible();
});
