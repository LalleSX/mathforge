import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

// This seeded quadratic has x₀ = 3 and h = −1/2. Its secant slope is 15/2.
const quotient = '#/practice/difference-quotient?d=2&seed=7&mode=fixed';

async function replaceMath(page: Page, field: Locator, text: string) {
  await field.focus();
  await expect(field).toBeFocused();
  await page.keyboard.press('Control+a');
  await page.keyboard.type(text, { delay: 35 });
}

test('retries clear old feedback, a decimal is distinguished from an exact fraction, and only one attempt is saved', async ({ page }) => {
  await page.goto(quotient);
  const field = page.locator('math-field');
  const feedback = page.getByRole('status', { name: 'Svarfeedback' });
  await page.getByRole('button', { name: 'Tjek svar' }).click();
  await expect(feedback).toContainText('Skriv et svar først');
  await replaceMath(page, field, '4');
  await page.keyboard.press('Enter');
  await expect(feedback).toContainText('Ikke korrekt');
  await replaceMath(page, field, '7,5');
  await expect(feedback).toBeEmpty();
  await page.keyboard.press('Enter');
  await expect(feedback).toContainText('Rigtig værdi, men skriv den uden decimaltal');
  await page.getByRole('button', { name: /^Hint/ }).click();
  await replaceMath(page, field, '15/2');
  await page.keyboard.press('Enter');
  await expect(feedback.getByText('Korrekt', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tjek svar' })).toHaveCount(0);
  await page.getByRole('button', { name: /Vis løsning/ }).click();
  await expect(page.getByRole('region', { name: 'Løsning' })).toBeVisible();
  await page.goto('#/progress');
  const recent = page.getByRole('region', { name: 'Seneste opgaver' });
  await expect(recent.getByRole('link')).toHaveCount(1);
  await expect(recent.getByRole('link')).toHaveAttribute('href', quotient);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Eksportér data' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^mathforge-\d{4}-\d\d-\d\d\.json$/);
  const backup = JSON.parse(await readFile(await file.path(), 'utf8'));
  expect(backup.attempts).toMatchObject([{ outcome: 'correct', retries: 1, hintsUsed: 1, skills: ['diff.concept'] }]);
  expect(backup.mastery).toMatchObject([{ skillId: 'diff.concept', attempts: 1 }]);
  const reset = page.getByRole('button', { name: 'Nulstil' });
  await reset.click();
  await expect(page.getByRole('button', { name: 'Annullér' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(recent.getByRole('link')).toHaveCount(1);
  await reset.click();
  await page.getByRole('button', { name: 'Slet alt' }).click();
  await expect(recent).toContainText('Ingen opgaver endnu');
  await page.reload();
  await expect(recent).toContainText('Ingen opgaver endnu');
});

test('step mode lets a learner repair a wrong first line even with a correct final result', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(quotient);
  await page.getByRole('checkbox', { name: 'Skriv mellemregninger' }).check();
  const fields = page.locator('math-field');
  await replaceMath(page, fields.first(), '2');
  await page.getByRole('button', { name: 'Tilføj linje' }).click();
  await expect(fields.nth(1)).toBeFocused();
  await page.keyboard.type('15/2', { delay: 35 });
  await page.keyboard.press('Enter');
  const feedback = page.getByRole('status', { name: 'Svarfeedback' });
  await expect(feedback).toContainText('Rigtigt slutresultat');
  await expect(feedback).toContainText('første linje');
  await page.getByRole('button', { name: 'Fjern linje 1' }).click();
  await expect(fields).toHaveCount(1);
  await expect(feedback).toBeEmpty();
  await page.getByRole('button', { name: 'Tjek svar' }).click();
  await expect(feedback.getByText('Korrekt', { exact: true })).toBeVisible();
});

test('a choice is answered from the keyboard, and a wrong option explains the misconception', async ({ page }) => {
  // The time can be written exactly with a logarithm, but the kitchen timer needs a number.
  await page.goto('#/practice/answer-kind?d=1&seed=6&mode=fixed');
  const options = page.getByRole('group', { name: 'Slags svar' }).getByRole('radio');
  const feedback = page.getByRole('status', { name: 'Svarfeedback' });
  await expect(options).toHaveCount(3);
  await page.getByRole('button', { name: 'Tjek svar' }).click();
  await expect(feedback).toContainText('Vælg et svar først');
  await options.first().focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await expect(feedback).toContainText('Ikke korrekt');
  await expect(feedback).toContainText('Regn eksakt, og rund af til sidst');
  await page.keyboard.press('ArrowDown');
  await expect(options.nth(1)).toBeChecked();
  await expect(feedback).toBeEmpty();
  await page.keyboard.press('Enter');
  await expect(feedback.getByText('Korrekt', { exact: true })).toBeVisible();
  await expect(options.first()).toBeDisabled();
});

test('skill links keep the chosen rule for the next exercise and a revealed answer cannot be graded', async ({ page }) => {
  await page.goto('#/progress');
  await page.getByRole('link', { name: 'Kvotientreglen', exact: true }).click();
  await expect(page).toHaveURL(/practice\/derivative\?d=3&seed=\d+&mode=fixed&skill=diff\.quotient/);
  const url = page.url();
  const exercise = page.getByRole('main');
  await expect(exercise.getByText('· Kvotientreglen')).toBeVisible();
  await page.getByRole('button', { name: /Vis løsning/ }).click();
  await expect(page.getByRole('region', { name: 'Løsning' })).toContainText('Kvotientreglen');
  await expect(page.getByRole('button', { name: 'Tjek svar' })).toHaveCount(0);
  await expect(page.locator('math-field')).toHaveAttribute('read-only');
  await page.getByRole('button', { name: /Ny opgave/ }).click();
  await expect(page).not.toHaveURL(url);
  await expect(page).toHaveURL(/&skill=diff\.quotient$/);
  await expect(exercise.getByText('· Kvotientreglen')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tjek svar' })).toBeEnabled();
});
