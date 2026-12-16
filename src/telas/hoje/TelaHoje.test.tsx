import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { ProvedorDados } from '../../dados/contexto';
import { dadosTeste } from '../../teste/dados';
import { TelaHoje } from './TelaHoje';

function renderizar(data: string) {
  return render(
    <ProvedorDados dados={dadosTeste()}>
      <TelaHoje data={data} />
    </ProvedorDados>,
  );
}

test('mostra a ficha do dia e atualiza o progresso ao marcar', async () => {
  renderizar('2026-12-14');
  expect(screen.getByRole('heading', { name: /Ficha A/ })).toBeInTheDocument();
  expect(screen.getByTestId('progresso-texto')).toHaveTextContent('0/7');
  const primeiro = screen.getAllByTestId('exercicio')[0]!;
  await userEvent.click(within(primeiro).getByRole('checkbox'));
  expect(screen.getByTestId('progresso-texto')).toHaveTextContent('1/7');
});

test('o campo de carga tem rótulo e guarda o valor com vírgula', async () => {
  renderizar('2026-12-14');
  const campo = screen.getAllByLabelText('Carga (kg)')[1]!;
  await userEvent.type(campo, '42,5');
  expect(campo).toHaveValue('42,5');
  expect(localStorage.getItem('treino:v1:dia:2026-12-14')).toContain('42.5');
});

test('dicas e ilustração aparecem só depois de tocar em Como fazer', async () => {
  renderizar('2026-12-14');
  const card = screen.getAllByTestId('exercicio')[1]!;
  const dica = within(card).getByText(/Descer até uns 90 graus/);
  expect(dica).not.toBeVisible();
  await userEvent.click(within(card).getByText('Como fazer'));
  expect(dica).toBeVisible();
  expect(within(card).getByRole('img', { name: /Leg press, posição 1/ })).toBeVisible();
});

test('exercício sem dicas também tem Como fazer, com o vídeo', async () => {
  renderizar('2026-12-14');
  const cards = screen.getAllByTestId('exercicio');
  for (const card of cards) expect(within(card).getByText('Como fazer')).toBeInTheDocument();
});

test('dia de descanso mostra mensagem', () => {
  renderizar('2026-12-20');
  expect(screen.getByText(/dia de descanso/i)).toBeInTheDocument();
  expect(screen.queryByTestId('exercicio')).not.toBeInTheDocument();
});

test('atividade sem roteiro mostra o nome dela', () => {
  renderizar('2026-12-19');
  expect(screen.getByRole('heading', { name: /Baba/ })).toBeInTheDocument();
});
