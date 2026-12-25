import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

/** Focus a MathLive field and type the start of the answer at a human-like pace. */
async function typeInto(field: Locator, page: Page): Promise<void> {
  await field.focus();
  await expect(field).toBeFocused();
  await page.keyboard.type('-3e^x', { delay: 30 });
}

// Exercise "derivative", level 2, seed 7 is deterministic: f(x) = -3e^x + 4x^4.
// The content test suite pins generator output, so a change there shows up as a failing test.

test('practice: a typed answer is checked and the attempt survives a reload', async ({ page }) => {
  await page.goto('#/practice/derivative?d=2&seed=7&mode=fixed');
  await expect(page.getByRole('heading', { name: 'Bestem den afledte funktion' })).toBeVisible();

  // f(x) = -3e^x + 4x^4, so f'(x) = -3e^x + 16x^3. Type it as a student would.
  const field = page.locator('math-field').first();
  await expect(field).toBeVisible();
  await typeInto(field, page);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.type('+16x^3', { delay: 30 });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status', { name: 'Svarfeedback' }).getByText('Korrekt', { exact: true })).toBeVisible();

  await page.goto('#/');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Oversigt' })).toBeVisible();
  await expect(page.getByText('Opgaver de sidste 7 dage').locator('..').getByText('1', { exact: true })).toBeVisible();
});

test('practice: a typical mistake is recognised', async ({ page }) => {
  await page.goto('#/practice/derivative?d=2&seed=7&mode=fixed');
  const field = page.locator('math-field').first();
  await field.click();
  // Forgetting to lower the exponent: 4·4x^4.
  await page.keyboard.type('-3e^x', { delay: 30 });
  await page.keyboard.press('ArrowRight');
  await page.keyboard.type('+16x^4', { delay: 30 });
  await page.getByRole('button', { name: /Tjek svar/ }).click();
  const feedback = page.getByRole('status', { name: 'Svarfeedback' });
  await expect(feedback.getByText('Ikke korrekt', { exact: true })).toBeVisible();
  // The wrong exponent is reported with a counterexample, not just "wrong".
  await expect(feedback).toContainText('x =');
});

test('lesson: the tangent point moves with the keyboard', async ({ page }) => {
  await page.goto('#/learn/derivative-concept');
  await expect(page.getByRole('heading', { level: 1, name: 'Differentialkvotient og tangent' })).toBeVisible();
  const handle = page.getByRole('slider', { name: 'Røringspunktets førstekoordinat x₀' }).first();
  await handle.scrollIntoViewIfNeeded();
  const before = Number(await handle.getAttribute('aria-valuenow'));
  await handle.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const after = Number(await handle.getAttribute('aria-valuenow'));
  expect(after).toBeGreaterThan(before);
});

test('command palette jumps to the chain rule', async ({ page }) => {
  await page.goto('#/');
  // The shortcuts work once the app has started, which is later than the page load.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox');
  await expect(input).toBeFocused();
  await input.fill('kædereglen');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/differentiation-rules\/chain|formulas/);
});
