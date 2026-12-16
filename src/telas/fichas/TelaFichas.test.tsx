import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { ProvedorDados } from '../../dados/contexto';
import { dadosTeste } from '../../teste/dados';
import { TelaFichas } from './TelaFichas';

test('lista fichas e roteiros e mostra os exercícios ao abrir', async () => {
  render(
    <ProvedorDados dados={dadosTeste()}>
      <TelaFichas />
    </ProvedorDados>,
  );
  for (const nome of [
    /Ficha A/,
    /Ficha B/,
    /Ficha C/,
    /Futevôlei: aquecimento/,
    /Corrida intervalada/,
  ]) {
    expect(screen.getByText(nome)).toBeInTheDocument();
  }
  const fichaA = screen.getByText(/Ficha A/).closest('details')!;
  const legPress = within(fichaA).getByText('Leg press');
  expect(legPress).not.toBeVisible();
  await userEvent.click(screen.getByText(/Ficha A/));
  expect(legPress).toBeVisible();
  expect(within(fichaA).getByText(/Agachamento no smith/)).toBeVisible();
  expect(within(fichaA).getByText(/Descer até uns 90 graus/)).toBeVisible();
});
