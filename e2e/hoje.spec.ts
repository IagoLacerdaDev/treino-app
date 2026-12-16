import { expect, test } from './apoio';

test('marca exercícios, preenche carga e mantém tudo depois de recarregar', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Ficha A/ })).toBeVisible();
  const cartoes = page.getByTestId('exercicio');
  const total = await cartoes.count();

  await cartoes.nth(0).getByRole('checkbox').check();
  await cartoes.nth(1).getByRole('checkbox').check();
  await cartoes.nth(1).getByLabel('Carga (kg)').fill('40');
  await expect(page.getByTestId('progresso-texto')).toHaveText(`2/${total}`);

  await page.reload();
  await expect(cartoes.nth(0).getByRole('checkbox')).toBeChecked();
  await expect(cartoes.nth(1).getByRole('checkbox')).toBeChecked();
  await expect(cartoes.nth(2).getByRole('checkbox')).not.toBeChecked();
  await expect(cartoes.nth(1).getByLabel('Carga (kg)')).toHaveValue('40');
  await expect(page.getByTestId('progresso-texto')).toHaveText(`2/${total}`);
});
