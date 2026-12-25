import { expect, test } from '@playwright/test';

test('the MathForge mark loads and links home in the full sidebar, collapsed sidebar and mobile header', async ({ page }) => {
  await page.goto('#/practice');
  const brand = page.getByRole('link', { name: 'MathForge, Oversigt' });
  const mark = brand.locator('svg use');
  // A missing external SVG fragment still leaves a visible but empty SVG box.
  const width = () => mark.evaluate((node: SVGUseElement) => node.getBBox().width);
  await expect.poll(width).toBeGreaterThan(0);
  await expect(brand).toHaveText('MathForge');
  await page.getByRole('button', { name: 'Skjul sidepanel' }).click();
  await expect(brand).toHaveText('');
  await expect.poll(width).toBeGreaterThan(0);
  await brand.click();
  await expect(page).toHaveTitle('Oversigt · MathForge');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(brand).toHaveText('MathForge');
  await expect.poll(width).toBeGreaterThan(0);
  await expect(brand).toBeInViewport();
});

test('skip link, palette scrolling and malformed routes preserve keyboard navigation', async ({ page }) => {
  await page.goto('#/practice');
  await expect(page).toHaveTitle('Øv · MathForge');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Gå til indhold' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page).toHaveURL(/#\/practice$/);

  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox');
  await expect(input).toBeFocused();
  for (let i = 0; i < 17; i++) await input.press('ArrowDown');
  const selected = page.getByRole('option', { selected: true });
  await expect(selected).toBeInViewport({ ratio: 0.95 });
  await input.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.goto('#/learn/%E0%A4%A');
  await expect(page.getByRole('heading', { name: 'Lektionen findes ikke' })).toBeVisible();
  await page.getByRole('link', { name: 'Se alle lektioner' }).click();
  await expect(page).toHaveTitle('Lær · MathForge');
});

test('formula deep links override a stale filter and bookmarks persist', async ({ page }) => {
  test.slow(); // With `--trace on`, the trace records the whole collection after every step.
  await page.goto('#/formulas');
  const search = page.getByRole('textbox', { name: 'Søg i formler' });
  await search.fill('ingenresultater');
  await expect(page.getByText(/Ingen formler matcher/)).toBeVisible();
  await page.goto('#/formulas/chain-rule');
  const formula = page.getByRole('article', { name: 'Kædereglen' });
  await expect(formula).toBeInViewport();
  await expect(formula).toBeFocused();
  await expect(search).toHaveValue('');
  await formula.getByRole('button', { name: 'Bogmærk Kædereglen' }).click();
  await expect(formula.getByRole('button', { name: 'Fjern bogmærke for Kædereglen' })).toBeVisible();
  await page.reload();
  // The chapters above the formula are added afterwards and must not push it away.
  await expect(page.getByRole('heading', { name: 'Algebra og ligninger' })).toBeAttached();
  await expect(formula).toBeInViewport();
  await expect(formula).toBeFocused();
  await page.getByRole('button', { name: 'Bogmærker 1' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(formula).toBeVisible();
  await formula.getByRole('button', { name: 'Fjern bogmærke for Kædereglen' }).click();
  await expect(page.getByText(/Du har ingen bogmærker/)).toBeVisible();
});

test('a mobile learner can jump to a section, resume it, and keep the chosen theme', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('#/learn/derivative-concept');
  await page.getByRole('button', { name: /Skift tema/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const summary = page.locator('summary').filter({ hasText: 'I denne lektion' });
  await summary.click();
  const toc = page.getByRole('navigation', { name: 'Lektionens afsnit' });
  await toc.getByRole('link', { name: /Fra sekant til tangent/ }).click();
  await expect(toc).toBeHidden();
  await expect(page.locator('#secant')).toBeFocused();
  await expect(page.locator('#secant')).toBeInViewport();
  // The actual reading timer gives credit only after six visible seconds.
  await expect(summary).toContainText('1/', { timeout: 12_000 });
  await page.goto('#/');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const resume = page.getByRole('link', { name: 'Fortsæt lektion' });
  await expect(resume).toHaveAttribute('href', '#/learn/derivative-concept/secant');
  await resume.click();
  await expect(page.locator('#secant')).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Fra sekant til tangent' })).toBeInViewport();
});

test('blocked IndexedDB still allows navigation, practice and answer checks', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'indexedDB', { value: undefined }));
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('#/');
  await expect(page.getByRole('alert')).toContainText('Browseren kunne ikke læse');
  await expect(page.getByRole('link', { name: /Start lektion/ })).toBeVisible();
  await page.goto('#/practice/derivative');
  await expect(page.locator('math-field')).toBeVisible();
  await page.locator('math-field').focus();
  await page.keyboard.type('0', { delay: 35 });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status', { name: 'Svarfeedback' })).toContainText(/Korrekt|Ikke korrekt/);
  await page.goto('#/progress');
  await expect(page.getByText(/Dine fremskridt er ikke tilgængelige/)).toBeVisible();
  expect(errors).toEqual([]);
});
