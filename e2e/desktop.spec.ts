import { expect, test } from './apoio';

// só no projeto desktop (os de celular emulam aparelho móvel)
test.skip(({ isMobile }) => isMobile, 'layout de computador');

test('no computador: menu na lateral, exercícios em duas colunas e sem rolagem lateral', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Ficha A/ })).toBeVisible();

  const menu = await page.getByRole('navigation', { name: 'Navegação principal' }).boundingBox();
  expect(menu!.x).toBeLessThan(1);
  expect(menu!.width).toBeLessThan(280);
  expect(menu!.height).toBeGreaterThan(700);

  const cartoes = page.getByTestId('exercicio');
  const [a, b] = [await cartoes.nth(0).boundingBox(), await cartoes.nth(1).boundingBox()];
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(2);
  expect(b!.x).toBeGreaterThan(a!.x + a!.width);

  const conteudo = await page.locator('main').boundingBox();
  expect(conteudo!.x).toBeGreaterThanOrEqual(menu!.width);
  expect(conteudo!.width).toBeGreaterThan(800);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1280);
});

test('no computador: o cronômetro não cobre o menu', async ({ page }) => {
  await page.goto('/');
  const menu = await page.getByRole('navigation', { name: 'Navegação principal' }).boundingBox();
  const cronometro = await page.getByRole('region', { name: /cronômetro/i }).boundingBox();
  expect(cronometro!.x).toBeGreaterThanOrEqual(menu!.width - 1);
});
