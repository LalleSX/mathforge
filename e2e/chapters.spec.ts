import { writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/** Type an answer from left to right. "→" leaves an exponent or index, as a learner would. */
async function typeMath(page: Page, field: Locator, keys: string) {
  await field.focus();
  await expect(field).toBeFocused();
  await page.keyboard.press('Control+a');
  for (const part of keys.split(/(→)/)) {
    if (part === '→') await page.keyboard.press('ArrowRight');
    else await page.keyboard.type(part, { delay: 30 });
  }
}

const feedbackOf = (page: Page) => page.getByRole('status', { name: 'Svarfeedback' });

// Seeds are deterministic. y'' + 2y' + 5y = 0 has the roots -1 ± 2i.
test('a general solution typed from left to right is checked by substitution', async ({ page }) => {
  await page.goto('#/practice/ode-second-order?d=2&seed=3&mode=fixed');
  const field = page.locator('math-field');
  await typeMath(page, field, 'e^-x→C_1→cos(2x)');
  await page.keyboard.press('Enter');
  await expect(feedbackOf(page)).toContainText('På rette vej, men ikke færdig');
  await typeMath(page, field, 'e^-x→(C_1→cos(2x)+C_2→sin(2x))');
  await page.keyboard.press('Enter');
  await expect(feedbackOf(page)).toContainText('opfylder den');
});

// z² + 2z + 17 = 0 has the solutions -1 ± 4i.
test('several solutions may be given in any order, but not twice', async ({ page }) => {
  await page.goto('#/practice/complex-equations?d=1&seed=3&mode=fixed');
  const fields = page.locator('math-field');
  await expect(fields).toHaveCount(2);
  await typeMath(page, fields.nth(0), '-1-4i');
  await typeMath(page, fields.nth(1), '-1-4i');
  await page.keyboard.press('Enter');
  await expect(feedbackOf(page)).toContainText('1 af 2 svar er rigtige');
  await expect(feedbackOf(page)).toContainText('allerede skrevet denne løsning');
  await typeMath(page, fields.nth(1), '-1+4i');
  await expect(feedbackOf(page)).toBeEmpty();
  await page.keyboard.press('Enter');
  await expect(feedbackOf(page).getByText('Korrekt', { exact: true })).toBeVisible();
});

test('a chapter leads to its own exercises and formulas', async ({ page }) => {
  await page.goto('#/learn');
  const chapter = page.getByRole('region', { name: 'Taylorpolynomier' });
  await expect(chapter.getByRole('listitem')).toHaveCount(2);
  await chapter.getByRole('link', { name: 'Øv taylorpolynomier' }).click();
  await expect(page.getByRole('button', { name: 'Taylorpolynomier' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(['Bestem et Taylorpolynomium', 'Tilnærmede værdier og fejl']);
  await page.goto('#/learn');
  await chapter.getByRole('link', { name: 'Formler til taylorpolynomier' }).click();
  await expect(page.getByRole('article')).toHaveCount(4);
  await page.getByRole('button', { name: 'Alle' }).click();
  await expect(page.getByRole('article', { name: 'Panserformlen' })).toBeVisible();
});

test('the Taylor figure follows the keyboard and its polynomial changes with the order', async ({ page }) => {
  await page.goto('#/learn/taylor-polynomials/explore');
  const figure = page.locator('figure').filter({ hasText: 'hvor langt polynomiet følger' });
  await expect(figure.getByRole('group', { name: /Taylorpolynomiet af orden 3/ })).toBeVisible();
  const order = figure.getByRole('slider', { name: 'Orden n' });
  await order.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(figure.getByRole('group', { name: /Taylorpolynomiet af orden 5/ })).toBeVisible();
  const point = figure.getByRole('slider', { name: 'Punktet x, hvor fejlen måles' });
  const before = await point.getAttribute('aria-valuetext');
  await point.press('ArrowLeft');
  await expect(point).not.toHaveAttribute('aria-valuetext', before!);
});

test('a lesson that cannot be fetched explains itself and loads on a new attempt', async ({ page }) => {
  let blocked = true;
  await page.route(/lessons\/newton-method|newton-method-.*\.js/, (route) => (blocked ? route.abort() : route.continue()));
  await page.goto('#/learn/newton-method');
  await expect(page.getByRole('alert')).toContainText('Lektionen kunne ikke hentes');
  blocked = false;
  await page.getByRole('button', { name: 'Prøv igen' }).click();
  await expect(page.getByRole('heading', { name: 'Når det går galt' })).toBeVisible();
});

test('exported data can be imported again, and other files are refused', async ({ page }, info) => {
  await page.goto('#/formulas/euler-formula');
  await page.getByRole('button', { name: 'Bogmærk Eulers formel' }).click();
  await expect(page.getByRole('button', { name: 'Fjern bogmærke for Eulers formel' })).toBeVisible();
  await page.goto('#/progress');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Eksportér data' }).click();
  const backup = info.outputPath('backup.json');
  await (await download).saveAs(backup);
  await page.getByRole('button', { name: 'Nulstil' }).click();
  await page.getByRole('button', { name: 'Slet alt' }).click();
  await expect(page.getByText('Dine læringsdata er slettet')).toBeVisible();

  const file = page.getByLabel('Fil med eksporterede data');
  const wrong = info.outputPath('andet.json');
  await writeFile(wrong, JSON.stringify({ format: 'noget-andet' }));
  await file.setInputFiles(wrong);
  await expect(page.getByText(/andet\.json.*ikke en gyldig eksport/)).toBeVisible();

  await file.setInputFiles(backup);
  await expect(page.getByRole('dialog')).toContainText('1 bogmærke');
  await page.getByRole('button', { name: 'Erstat mine data' }).click();
  await expect(page.getByText('Dine læringsdata er indlæst fra filen.')).toBeVisible();
  await page.goto('#/formulas');
  await page.getByRole('button', { name: 'Bogmærker 1' }).click();
  await expect(page.getByRole('article', { name: 'Eulers formel' })).toBeVisible();
});
