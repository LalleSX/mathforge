import { expect, test } from '@playwright/test';

test('the review chapters come after the course and lead from one to the next', async ({ page }) => {
  await page.goto('#/learn');
  await expect(page.getByRole('main').getByRole('heading', { level: 2 }).first()).toHaveText('Differentialregning');
  await page.getByRole('link', { name: 'gå til repetitionen' }).click();
  const review = page.getByRole('region', { name: 'Repetition' });
  await expect(review).toBeFocused();
  await expect(review).toBeInViewport();
  await review.getByRole('region', { name: 'Algebra og ligninger' }).getByRole('link', { name: /^Brøker, potenser og rødder/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Brøker, potenser og rødder');
  // The course and the review do not lead into each other.
  await expect(page.getByRole('link', { name: /^Forrige/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Næste: Ligninger og uligheder' }).click();
  await page.getByRole('button', { name: 'Næste: Funktioner og deres grafer' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Funktioner og deres grafer');
  await page.goto('#/learn/modelling-oscillation');
  await expect(page.getByRole('link', { name: /^Forrige/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Næste/ })).toHaveCount(0);
});
