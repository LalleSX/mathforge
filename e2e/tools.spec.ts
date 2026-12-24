import { expect, test } from '@playwright/test';

test('the dashboard tangent follows the keyboard and pointer across the vertex', async ({ page }) => {
  await page.goto('#/');
  const graph = page.getByRole('group', { name: /Grafen for f\(x\) = x²/ });
  const point = graph.getByRole('slider', { name: 'Flyt røringspunktet' });
  await point.press('ArrowRight');
  await expect(point).toHaveAttribute('aria-valuetext', /x₀ = 1,3, tangentens hældning er 2,6/);
  const area = (await graph.boundingBox())!;
  const handle = (await point.boundingBox())!;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width * (1.75 / 6), area.y + area.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(point).toHaveAttribute('aria-valuetext', /x₀ = -1, tangentens hældning er -2/);
  await point.press('Home');
  await expect(point).toHaveAttribute('aria-valuenow', '-1.95');
  await point.press('End');
  await expect(point).toHaveAttribute('aria-valuenow', '1.95');
});

test('function visibility controls its entire overlay and adding a function focuses the editor', async ({ page }) => {
  await page.goto('#/explore');
  const graph = page.getByRole('group', { name: 'Graf over de valgte funktioner' });
  await expect(graph.getByRole('slider')).toHaveCount(1);
  await page.getByRole('checkbox', { name: 'Sekant' }).check();
  await expect(graph.getByRole('slider')).toHaveCount(2);
  await page.getByRole('button', { name: 'Skjul funktion 1' }).click();
  await expect(graph.getByRole('slider')).toHaveCount(0);
  await expect(graph.locator('path')).toHaveCount(1);
  await expect(page.getByText('Funktion 1 er skjult.', { exact: false })).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Parameter a' })).toHaveCount(0);
  await page.getByRole('button', { name: /Vælg funktion 2/ }).click();
  await expect(graph.getByRole('slider')).toHaveCount(2);
  await page.getByRole('button', { name: 'Fjern funktion 2' }).click();
  await page.getByRole('button', { name: 'Fjern funktion 1' }).click();
  await expect(page.getByText('Tilføj en funktion for at tegne en graf.')).toBeVisible();
  await page.getByRole('button', { name: 'Tilføj funktion' }).click();
  await expect(page.locator('math-field')).toBeFocused();
  await page.keyboard.type('x^2', { delay: 35 });
  await expect(graph.getByRole('slider')).toHaveCount(2);
  await expect(page.locator('.katex-error')).toHaveCount(0);
});

test('numeric edits and equal scales use actual mobile geometry', async ({ page }) => {
  await page.setViewportSize({ width: 350, height: 800 });
  await page.goto('#/explore');
  const graph = page.getByRole('group', { name: 'Graf over de valgte funktioner' });
  const min = page.getByRole('textbox', { name: 'Mindste x-værdi' });
  const max = page.getByRole('textbox', { name: 'Største x-værdi' });
  await expect(graph).toBeVisible();
  await min.fill('');
  await min.press('Enter');
  await expect(min).toHaveAttribute('aria-invalid', 'true');
  await min.press('Escape');
  await expect(min).toHaveValue('-6');
  await min.fill('6');
  await min.press('Tab');
  await expect(page.getByRole('alert')).toContainText('Minimum skal være mindre');
  await min.fill('−1,25');
  await min.press('Enter');
  await expect(min).toHaveValue('-1,25');
  await max.fill('10000');
  await max.press('Enter');
  await max.blur();
  await expect(max).toHaveValue('10000');
  await page.getByRole('button', { name: 'Nulstil udsnit' }).click();
  await page.getByRole('button', { name: 'Samme enhed på akserne' }).click();
  const box = await graph.boundingBox();
  const top = Number((await page.getByRole('textbox', { name: 'Største y-værdi' }).inputValue()).replace(',', '.'));
  expect(2 * top).toBeCloseTo((12 * box!.height) / box!.width, 5);
  await page.getByRole('checkbox', { name: 'Sekant' }).check();
  const h = page.getByRole('textbox', { name: 'Tilvækst h' });
  await h.fill('0');
  await h.press('Enter');
  await expect(h).toHaveAttribute('aria-invalid', 'true');
  await h.press('Escape');
  await expect(h).toHaveValue('1');
  const x = page.getByRole('textbox', { name: 'Førstekoordinat x₀' });
  await x.fill('12');
  await x.press('Enter');
  await expect(graph.getByRole('slider')).toHaveCount(0);
  await page.getByRole('button', { name: 'Vis begge punkter' }).click();
  await expect(graph.getByRole('slider')).toHaveCount(2);
  await expect(x).toHaveValue('12');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(350);
});

test('calculator examples produce steps and open the correct practice rule', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('#/formulas/calculator');
  await expect(page.getByRole('heading', { name: 'Afledt funktion' })).toBeVisible();
  await page.getByRole('button', { name: 'Ryd felt' }).click();
  await expect(page.locator('math-field')).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Afledt funktion' })).toHaveCount(0);
  await page.keyboard.type('x^3', { delay: 35 });
  await expect(page.getByRole('link', { name: 'Øv potensreglen' })).toBeVisible();
  await page.getByRole('button', { name: 'Sammensat funktion' }).click();
  await expect(page.getByRole('link', { name: 'Øv kædereglen' })).toBeVisible();
  await page.getByRole('button', { name: 'Kvotient' }).click();
  await expect(page.locator('.katex-error')).toHaveCount(0);
  await page.getByRole('link', { name: 'Øv kvotientreglen' }).click();
  await expect(page).toHaveURL(/practice\/derivative\?d=3&seed=\d+&mode=fixed&skill=diff\.quotient/);
});

test('the integral calculator is exact where it can be, numerical where it must be, and refuses a pole', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('#/formulas/integral');
  const result = page.getByRole('region', { name: 'Integration' });
  await page.getByRole('button', { name: 'Substitution' }).click();
  await expect(result).toContainText('\\frac{1}{2}\\mathrm{e}^{x^{2}} + C');
  await expect(result).toContainText('\\approx 0{,}859141');
  await expect(page.getByText('Integrationsprøven', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Kun numerisk' }).click();
  await expect(result).toContainText('MathForge kan ikke finde en stamfunktion');
  await expect(result).toContainText('\\approx 0{,}746824');
  await expect(page.getByRole('heading', { name: 'Regler og mellemregninger' })).toHaveCount(0);
  // 1/x from −1 to 1 crosses a pole, although ln|x| has a value at both ends.
  await page.getByRole('button', { name: 'Ryd felt' }).click();
  await expect(page.locator('math-field').first()).toBeFocused();
  await page.keyboard.type('1/x', { delay: 35 });
  await page.locator('math-field[aria-label="Nedre grænse a"]').focus();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('-1', { delay: 35 });
  await expect(result).toContainText('MathForge kan ikke beregne integralet');
  await expect(page.locator('.katex-error')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('the integral in Explore follows its bounds and tells a negative area apart', async ({ page }) => {
  await page.goto('#/explore');
  await page.getByRole('button', { name: /Vælg funktion 2/ }).click();
  await page.getByRole('checkbox', { name: 'Integral' }).check();
  // x²/4 from 0 to 2 is 2/3.
  const upper = page.getByRole('slider', { name: 'Integralets øvre grænse x₂' });
  await expect(upper).toHaveAttribute('aria-valuetext', 'x₂ = 2, integralet er cirka 0,6667');
  await upper.press('ArrowRight');
  await expect(upper).not.toHaveAttribute('aria-valuetext', /0,6667/);
  await page.getByRole('textbox', { name: 'Nedre grænse x₁' }).fill('3');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Vælg et tal under x₂');
});
