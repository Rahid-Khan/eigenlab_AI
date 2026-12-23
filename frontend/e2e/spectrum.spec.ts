import { expect, test } from '@playwright/test';

test('solves six matrix types and verifies the eigenvectors', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  const matrix = page.getByLabel('Square matrix', { exact: true });
  const solve = page.getByRole('button', { name: 'Solve matrix' });
  const values = page.getByRole('region', { name: 'Eigenvalues' }).getByRole('listitem');

  await solve.click();
  await expect(values).toHaveText(['5', '2']);
  await expect(page.getByRole('heading', { name: 'Step-by-step solution' })).toBeVisible();
  await expect(page.getByText('(λ - 5)*(λ - 2) = 0', { exact: true })).toBeVisible();
  await page.getByText('Row reduction for λ = 5', { exact: true }).click();
  await expect(page.getByRole('table', { name: 'Reduced row echelon form' })).toBeVisible();
  await expect(page.getByText(/Multiplying gives Av = \(10, 5\)/)).toBeVisible();
  const vector = page.getByRole('region', { name: 'Unit eigenvector' });
  await expect(vector).toContainText('Relative residual');
  await expect(vector.locator('.vector-entries')).toContainText('0.894427');
  await page.getByLabel('Choose eigenvalue').selectOption('1');
  await expect(vector.locator('.vector-entries')).toContainText('0.707106');

  await page.getByLabel('Load an example').selectOption('Rotation with complex eigenvalues');
  await expect(values).toHaveCount(0);
  await solve.click();
  await expect(values).toHaveText(['i', '−i']);
  for (const [input, expected] of [
    ['7/2', ['3.5']],
    ['1,1\n0,1', ['1', '1']],
    ['2,i,0\n-i,2,0\n0,0,4', ['4', '3', '1']],
    ['1,3,2,0,5\n0,2,1,0,5\n0,0,3,1,0\n0,0,0,4,2\n0,0,0,0,5', ['5', '4', '3', '2', '1']],
  ] as const) {
    await matrix.fill(input);
    await expect(values).toHaveCount(0);
    await solve.click();
    await expect(values).toHaveText(expected);
  }

  await matrix.fill('1,2,3\n4,5,6');
  await solve.click();
  await expect(page.getByRole('alert')).toContainText('needs a square matrix');
  await matrix.fill('1,2\n3');
  await solve.click();
  await expect(page.getByRole('alert')).toContainText('Every row must contain the same number');

  await page.getByLabel('Include eigenvectors').uncheck();
  await matrix.fill('4 2; 1 3');
  await solve.click();
  await expect(values).toHaveText(['5', '2']);
  await expect(vector).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('returns all eigenvalues above the old order limit and preserves input when switching views', async ({ page }) => {
  await page.goto('/');
  const matrix = page.getByLabel('Square matrix', { exact: true });
  const order = 145;
  const input = Array.from({ length: order }, (_, row) =>
    Array.from({ length: order }, (_, column) => row === column ? row : 0).join('\t'),
  ).join('\n');
  await matrix.fill(input);
  await page.getByLabel('Include eigenvectors').uncheck();
  await page.getByRole('button', { name: 'Solve matrix' }).click();
  const values = page.getByRole('region', { name: 'Eigenvalues' }).getByRole('listitem');
  await expect(values).toHaveCount(order);
  await expect(values.first()).toHaveText('144');
  await expect(values.last()).toHaveText('0');
  await page.getByRole('button', { name: 'PCA case study' }).click();
  await page.getByRole('button', { name: 'Matrix solver' }).click();
  await expect(matrix).toHaveValue(input);
  await expect(values).toHaveCount(order);
});
