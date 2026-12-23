import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function pasteMatrix(page: Page, text: string) {
  await page.getByLabel('Row 1 column 1', { exact: true }).evaluate((cell, value) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', value);
    cell.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
  }, text);
}

test('solves six matrix types and verifies the eigenvectors', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/#eigen');
  const solve = page.getByRole('button', { name: 'Solve matrix' });
  const values = page.getByRole('region', { name: 'Eigenvalues' }).getByRole('listitem');

  await solve.click();
  await expect(values).toHaveText(['5', '2']);
  await expect(page.getByRole('heading', { name: 'Step-by-step solution' })).toBeVisible();
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(page.getByText('Factored form', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '3. Find the eigenvectors' }).click();
  await page.getByLabel('Exact root').selectOption({ label: 'λ = 5' });
  await expect(page.getByRole('table', { name: 'Reduced row echelon form' })).toBeVisible();
  await page.getByRole('button', { name: '4. Check the eigenpair' }).click();
  await expect(page.getByText(/multiplying gives Av = \(10, 5\)/)).toBeVisible();
  const vector = page.getByRole('region', { name: 'Unit eigenvector' });
  await expect(vector).toContainText('Relative residual');
  await expect(vector.locator('.vector-entries')).toContainText('0.894427');
  await page.getByLabel('Choose eigenvalue').selectOption('1');
  await expect(vector.locator('.vector-entries')).toContainText('0.707106');
  const transform = page.getByRole('region', { name: 'Matrix transformation' });
  await expect(transform.getByRole('img')).toBeVisible();
  await transform.getByRole('button', { name: 'Reset transformation' }).click();
  await expect(transform.getByLabel('Transformation')).toHaveValue('0');
  await transform.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(transform.getByLabel('Transformation')).toHaveValue('1');

  await expect(page.getByLabel('Load an example')).toHaveCount(0);
  await expect(page.getByText('Paste or edit as text', { exact: true })).toHaveCount(0);
  await pasteMatrix(page, '0, -1\n1, 0');
  await expect(values).toHaveCount(0);
  await solve.click();
  await expect(values).toHaveText(['i', '−i']);
  await expect(transform.getByText(/no real eigenvector directions/)).toBeVisible();
  await page.getByLabel('Matrix order').selectOption('1');
  await page.getByLabel('Row 1 column 1', { exact: true }).fill('7/2');
  await solve.click();
  await expect(values).toHaveText(['3.5']);
  for (const [input, expected] of [
    ['1,1\n0,1', ['1', '1']],
    ['2,i,0\n-i,2,0\n0,0,4', ['4', '3', '1']],
    ['1,3,2,0,5\n0,2,1,0,5\n0,0,3,1,0\n0,0,0,4,2\n0,0,0,0,5', ['5', '4', '3', '2', '1']],
  ] as const) {
    await pasteMatrix(page, input);
    await expect(values).toHaveCount(0);
    await solve.click();
    await expect(values).toHaveText(expected);
  }

  await pasteMatrix(page, '1,2,3\n4,5,6');
  await solve.click();
  await expect(page.getByRole('alert')).toContainText('needs a square matrix');
  await pasteMatrix(page, '1,2\n3');
  await solve.click();
  await expect(page.getByRole('alert')).toContainText('Every row must contain the same number');

  await page.getByLabel('Include eigenvectors').uncheck();
  await pasteMatrix(page, '4 2; 1 3');
  await solve.click();
  await expect(values).toHaveText(['5', '2']);
  await expect(vector).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('returns all eigenvalues above the old order limit and preserves input when switching views', async ({ page }) => {
  await page.goto('/#eigen');
  const order = 145;
  const input = Array.from({ length: order }, (_, row) =>
    Array.from({ length: order }, (_, column) => row === column ? row : 0).join('\t'),
  ).join('\n');
  await pasteMatrix(page, input);
  await page.getByLabel('Include eigenvectors').uncheck();
  await page.getByRole('button', { name: 'Solve matrix' }).click();
  const values = page.getByRole('region', { name: 'Eigenvalues' }).getByRole('listitem');
  await expect(values).toHaveCount(order);
  await expect(values.first()).toHaveText('144');
  await expect(values.last()).toHaveText('0');
  await page.locator('nav').getByText('PCA laboratory', { exact: true }).click();
  await page.locator('nav').getByText('Matrix solver', { exact: true }).click();
  await expect(page.getByLabel('Matrix order')).toHaveValue(String(order));
  await expect(values).toHaveCount(order);
});

test('edits matrix cells and order without opening the text input', async ({ page }) => {
  await page.goto('/#eigen');
  await page.getByLabel('Matrix order').selectOption('3');
  await expect(page.getByLabel('Row 3 column 3')).toHaveValue('0');
  await page.getByLabel('Row 3 column 3').fill('7');
  await page.getByLabel('Show mathematical working').uncheck();
  await page.getByRole('button', { name: 'Solve matrix' }).click();
  await expect(page.getByRole('region', { name: 'Eigenvalues' }).getByRole('listitem')).toHaveText(['7', '5', '2']);
  await expect(page.getByRole('heading', { name: 'Step-by-step solution' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear matrix' }).click();
  await expect(page.getByLabel('Row 1 column 1')).toHaveValue('');
  await page.getByRole('button', { name: 'Reset matrix' }).click();
  await expect(page.getByLabel('Row 1 column 1')).toHaveValue('4');
});
