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

test('Como fazer mostra a ilustração do exercício carregada', async ({ page }) => {
  await page.goto('/');
  const legPress = page.getByTestId('exercicio').nth(1);
  await legPress.getByText('Como fazer').click();
  const img = legPress.getByRole('img', { name: /Leg press, posição/ });
  await expect(img).toBeVisible();
  await expect
    .poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await expect(legPress.getByRole('link', { name: /vídeo/i })).toHaveAttribute(
    'href',
    /youtube\.com\/results\?search_query=Leg%20press/,
  );
});

test('troca pela alternativa, marca feito e o resumo do dia usa a alternativa', async ({
  page,
}) => {
  await page.goto('/');
  const legPress = page.getByTestId('exercicio').nth(1);
  await legPress.getByRole('button', { name: 'Trocar pela alternativa' }).click();
  await legPress.getByRole('checkbox', { name: 'Feito: Agachamento no smith' }).check();
  await page.reload();
  await expect(legPress.getByText('No lugar de: Leg press')).toBeVisible();
  await page.getByRole('link', { name: 'Terminar e registrar o dia' }).click();
  await expect(page.getByText(/Agachamento no smith/).first()).toBeVisible();
});
