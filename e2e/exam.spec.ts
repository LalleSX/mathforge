import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

async function write(page: Page, field: Locator, text: string) {
  await field.focus();
  await expect(field).toBeFocused();
  await page.keyboard.type(text, { delay: 35 });
}

test('a mock exam survives a reload, ends on time and explains every answer', async ({ page }) => {
  test.setTimeout(60_000);
  await page.clock.install();
  await page.goto('#/exam');
  await page.getByRole('link', { name: 'Vælg Kort prøve' }).click();
  await expect(page).toHaveURL(/exam\/short\?set=\d+$/);
  const number = page.getByRole('textbox', { name: 'Sætnummer' });
  const start = page.getByRole('button', { name: 'Start prøven' });
  await number.fill('0');
  await expect(start).toBeDisabled();
  // Set 5 asks for the derivative of exp(3x), the roots −2 ± i, a Taylor polynomial and a differential equation.
  await number.fill('5');
  await expect(page).toHaveURL(/exam\/short\?set=5$/);
  await start.click();

  const question = (n: number, of = 4) => page.getByRole('heading', { name: `Opgave ${n} af ${of}` });
  const fields = page.locator('math-field');
  await expect(question(1)).toBeVisible();
  await expect(page.getByRole('timer', { name: 'Tid tilbage' })).toHaveText(/^(20:00|19:5\d)$/);
  await write(page, fields, '3e^(3x)');
  await page.keyboard.press('Enter');
  await expect(question(2)).toBeFocused();
  await write(page, fields.first(), '-2+i');
  await page.getByRole('button', { name: 'Opgave 3, ikke besvaret' }).click();
  await write(page, fields, '3x-27x^3');
  await expect(page.getByRole('button', { name: 'Opgave 3, besvaret' })).toBeVisible();

  // The clock and the answers are stored, so nothing is lost here.
  await page.clock.fastForward('05:00');
  await page.reload();
  await expect(question(4)).toBeVisible();
  await expect(page.getByRole('timer', { name: 'Tid tilbage' })).toHaveText(/^1[45]:/);
  await page.getByRole('button', { name: 'Opgave 1, besvaret' }).click();
  await expect(fields).not.toHaveJSProperty('value', '');

  await page.getByRole('button', { name: 'Aflever', exact: true }).click();
  await expect(page.getByText('2 opgaver mangler et svar')).toBeVisible();
  await page.getByRole('button', { name: 'Aflever del 1' }).click();
  await expect(page.getByRole('heading', { name: 'Del 2 med hjælpemidler' })).toBeFocused();
  // No clock runs between the parts.
  await page.clock.fastForward('30:00');
  await page.getByRole('button', { name: 'Start del 2' }).click();
  await expect(question(1, 3)).toBeVisible();
  await write(page, fields, '5/2');
  await expect(page.getByRole('button', { name: 'Opgave 1, besvaret' })).toBeVisible();
  await page.clock.fastForward('20:01');

  await expect(page.getByRole('heading', { name: 'Resultat' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Point' })).toContainText('38 %');
  await expect(page.getByRole('region', { name: 'Point' })).toContainText('3 af 8 point');
  const first = page.getByRole('region', { name: 'Prøvens del 1' });
  await first.getByText('Opgave 3', { exact: true }).click();
  await expect(first).toContainText('Typisk fejl.');
  await page.goto('#/exam');
  await expect(page.getByRole('region', { name: 'Dine resultater' }).getByRole('link')).toContainText('3 af 8 point');
  // Only the four answered questions say anything about the learner's skills.
  await page.goto('#/progress');
  await expect(page.getByRole('region', { name: 'Seneste opgaver' }).getByText('I prøve')).toHaveCount(4);
});
