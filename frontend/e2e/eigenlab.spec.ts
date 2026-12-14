import { expect, test } from '@playwright/test';

test('dashboard loads and PCA computes the manual example', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /EigenLab/ })).toBeVisible();
  await page.getByRole('button', { name: 'PCA Laboratory', exact: true }).click();
  await expect(page.getByText(/90(\.0+)?% of sample variance/)).toBeVisible({ timeout: 30_000 });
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
  await expect(page.getByText('Matrix properties')).toBeVisible();
  await expect(page.getByText('Square', { exact: true })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Generate identity' }).click();
  await expect(page.getByText('Identity', { exact: true })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('Row 1 column 1')).toHaveValue('4');
});

test('phase 4 derivation and characteristic steps', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Eigenvalue Solver', exact: true }).click();
  await expect(page.getByText(/Mathematical foundation/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Automatic characteristic equation/)).toBeVisible();
  await expect(page.getByText(/Expand determinant/)).toBeVisible();
  await page.getByRole('button', { name: 'Performance mode' }).click();
  await page.getByRole('button', { name: 'Solve eigenproblem' }).click();
  await expect(page.getByText(/Performance mode: concise/)).toBeVisible({ timeout: 30_000 });
});

test('phase 5 eigenvector verification and advanced cases', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Eigenvalue Solver', exact: true }).click();
  await expect(page.getByText(/Homogeneous equations/).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Absolute residual/).first()).toBeVisible();
  await expect(page.getByText(/Advanced cases and basis completeness/)).toBeVisible();
});

test('phase 6 diagonalization and matrix tools', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Eigenvalue Solver', exact: true }).click();
  await expect(page.getByText(/Diagonalization A = PDP/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Reconstruction error/)).toBeVisible();
  await page.getByRole('button', { name: 'Run matrix tools' }).click();
  await expect(page.getByText(/spectral radius/)).toBeVisible({ timeout: 30_000 });
});

test('phase 7 PCA dataset management and pipeline', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'PCA Laboratory', exact: true }).click();
  await expect(page.getByText(/Dataset management/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/PCA pipeline/)).toBeVisible();
  await expect(page.getByText(/Covariance heatmap/)).toBeVisible();
  await expect(page.getByText(/Dimensionality reduction, reconstruction and storage/)).toBeVisible();
});

test('phase 8 AI demonstrations', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'AI Applications', exact: true }).click();
  await expect(page.getByText(/Machine vibration monitoring/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Image compression laboratory/)).toBeVisible();
  await expect(page.getByText(/Classification before PCA/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Handwritten digit feature extraction/)).toBeVisible();
});

test('phase 9 interactive visualization', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Matrix Laboratory', exact: true }).click();
  await expect(page.getByText(/2D eigenvector visualization/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Stretching|Shrinking/)).toBeVisible();
  await page.getByRole('button', { name: 'PCA Laboratory', exact: true }).click();
  await expect(page.getByText(/Principal axes and projection lines/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Error heatmap/)).toBeVisible();
});

test('phase 10 automated animation controller', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Eigenvalue Solver', exact: true }).click();
  await expect(page.getByText(/Automated eigenvalue animation/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Next step' }).first().click();
  await expect(page.getByText(/Introduce the identity matrix/)).toBeVisible();
  await page.getByRole('button', { name: 'PCA Laboratory', exact: true }).click();
  await expect(page.getByText(/Automated PCA animation/)).toBeVisible({ timeout: 30_000 });
});

test('phase 11 navigation, theme and responsive resolutions', async ({ page }) => {
  const resolutions: [number, number][] = [
    [320, 568], [375, 812], [430, 932], [768, 1024], [1280, 720],
    [1366, 768], [1440, 900], [1920, 1080], [2560, 1440], [3840, 2160],
  ];
  for (const [width, height] of resolutions) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Start calculation' })).toBeVisible({ timeout: 30_000 });
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `horizontal overflow at ${width}x${height}`).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByText(/Appearance and accessibility/)).toBeVisible();
  await page.getByRole('button', { name: 'Calculation History', exact: true }).click();
  await expect(page.getByText(/Centralized calculation records/)).toBeVisible();
});

test('phase 12 explanation engine levels', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Eigenvalue Solver', exact: true }).click();
  await expect(page.getByText(/Step-by-step explanation engine/)).toBeVisible({ timeout: 30_000 });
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
  await expect(page.getByText(/Project introduction/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Live calculation:')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: '10-slide version' }).click();
  await expect(page.getByText(/Slide 1/)).toBeVisible();
  await expect(page.getByText(/Speaker notes/)).toBeVisible();
});

test('phase 16 browser refresh and backend health', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(/Backend connected/)).toBeVisible({ timeout: 30_000 });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'EigenLab AI' })).toBeVisible({ timeout: 30_000 });
});
