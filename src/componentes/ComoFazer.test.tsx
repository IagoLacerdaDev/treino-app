import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { ProvedorDados } from '../dados/contexto';
import type { Exercicio } from '../dados/schemas';
import { dadosTeste } from '../teste/dados';
import { ComoFazer } from './ComoFazer';

function exercicio(nome: string): Exercicio {
  const ex = dadosTeste()
    .fichas.flatMap((f) => f.exercicios)
    .find((e) => e.nome === nome);
  if (!ex) throw new Error(`sem ${nome} no exemplo`);
  return ex;
}

function renderizar(ex: Exercicio, comDicas?: boolean) {
  return render(
    <ProvedorDados dados={dadosTeste()}>
      <ComoFazer exercicio={ex} comDicas={comDicas} />
    </ProvedorDados>,
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('ao abrir mostra as dicas, a ilustração alternando as posições e o crédito', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  renderizar(exercicio('Leg press'));
  expect(screen.queryByRole('img')).not.toBeInTheDocument();

  await user.click(screen.getByText('Como fazer'));
  expect(screen.getByText(/Descer até uns 90 graus/)).toBeVisible();
  const img = screen.getByRole('img', { name: 'Leg press, posição 1 de 2' });
  expect(img).toHaveAttribute('src', '/imagens/leg-press-1.svg');
  expect(screen.getByText(/Everkinetic/)).toBeVisible();

  act(() => vi.advanceTimersByTime(1500));
  expect(screen.getByRole('img', { name: 'Leg press, posição 2 de 2' })).toHaveAttribute(
    'src',
    '/imagens/leg-press-2.svg',
  );
});

test('o crédito repetido nas duas posições aparece uma vez só', async () => {
  renderizar(exercicio('Leg press'));
  await userEvent.click(screen.getByText('Como fazer'));
  expect(screen.getAllByText(/Everkinetic/)).toHaveLength(1);
});

test('tem link para vídeo no YouTube com o nome do exercício, em outra aba', async () => {
  renderizar(exercicio('Prancha'));
  await userEvent.click(screen.getByText('Como fazer'));
  const link = screen.getByRole('link', { name: /vídeo/i });
  expect(link).toHaveAttribute(
    'href',
    'https://www.youtube.com/results?search_query=Prancha%20como%20fazer',
  );
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});

test('com movimento reduzido, as posições ficam lado a lado, sem animar', async () => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q }));
  renderizar(exercicio('Leg press'));
  await userEvent.click(screen.getByText('Como fazer'));
  expect(screen.getByRole('img', { name: 'Leg press, posição 1 de 2' })).toBeVisible();
  expect(screen.getByRole('img', { name: 'Leg press, posição 2 de 2' })).toBeVisible();
});

test('sem as dicas (tela Fichas): rótulo "Ver execução" e as dicas não se repetem', async () => {
  renderizar(exercicio('Leg press'), false);
  await userEvent.click(screen.getByText('Ver execução'));
  expect(screen.queryByText(/Descer até uns 90 graus/)).not.toBeInTheDocument();
  expect(screen.getByRole('img', { name: /Leg press, posição 1/ })).toBeVisible();
});

test('sem abrir: miniatura da ilustração e botão de vídeo já aparecem', () => {
  renderizar(exercicio('Leg press'));
  const botao = screen.getByRole('button', { name: /Como fazer/ });
  expect(botao).toHaveAttribute('aria-expanded', 'false');
  const miniatura = botao.querySelector('img');
  expect(miniatura).toHaveAttribute('src', '/imagens/leg-press-1.svg');
  expect(screen.getByRole('link', { name: /vídeo/i })).toBeVisible();
});

test('o botão Como fazer abre e fecha o painel', async () => {
  renderizar(exercicio('Leg press'));
  const botao = screen.getByRole('button', { name: /Como fazer/ });
  await userEvent.click(botao);
  expect(botao).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText(/Descer até uns 90 graus/)).toBeVisible();
  await userEvent.click(botao);
  expect(botao).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByText(/Descer até uns 90 graus/)).not.toBeVisible();
});
