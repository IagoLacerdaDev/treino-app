import { expect, test } from './apoio';

test('abre sem internet depois da primeira visita', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'service worker do WebKit no Playwright é limitado');
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload(); // a partir daqui a página é controlada pelo service worker
  await expect(page.getByRole('heading', { name: 'Treino de hoje' })).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Treino de hoje' })).toBeVisible();
  await expect(page.getByTestId('exercicio').first()).toBeVisible();
});
