import { expect, test, TERCA } from './apoio';

test('troca o treino de terça e a tela Hoje passa a mostrar o novo treino', async ({ page }) => {
  await page.goto('/#/semana');
  const terca = page.getByTestId('dia-2026-12-15');
  await expect(terca).toContainText('Futevôlei');
  await expect(page.getByTestId('dia-2026-12-14')).toHaveAttribute('aria-current', 'date');

  await terca.click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Ficha C/ })
    .click();
  await expect(terca).toContainText('Ficha C');
  await expect(terca).toContainText('alterado');

  await page.reload();
  await expect(page.getByTestId('dia-2026-12-15')).toContainText('Ficha C');

  await page.clock.setFixedTime(TERCA);
  await page.goto('/#/hoje');
  await page.reload();
  await expect(page.getByRole('heading', { name: /Ficha C/ })).toBeVisible();
});
