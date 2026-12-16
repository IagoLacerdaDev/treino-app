import { expect, test } from './apoio';

test('gera o resumo, copia o texto e baixa o CSV', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('exercicio').nth(1).getByRole('checkbox').check();
  await page.getByRole('navigation').getByRole('link', { name: 'Registrar' }).click();

  await page.getByLabel('Peso (kg)').fill('88,4');
  await page.getByLabel('Álcool (doses)').fill('0');
  await expect(page.getByTestId('resumo-texto')).toContainText('Peso: 88,4 kg');

  await page.getByRole('button', { name: 'Copiar resumo' }).click();
  await expect(page.getByRole('status')).toHaveText('Copiado');
  const copiado = await page.evaluate(() => window.__copiado);
  expect(copiado).toContain('14/12/2026');
  expect(copiado).toContain('88,4');
  expect(copiado).toContain('Leg press');

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Baixar CSV' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('treino-2026-12-14.csv');
});
