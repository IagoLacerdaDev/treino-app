import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { ProvedorDados } from '../../dados/contexto';
import { dadosTeste } from '../../teste/dados';
import { TelaSemana } from './TelaSemana';

// 2026-12-16 é quarta; semana de 14/12 (seg) a 20/12 (dom)
function renderizar() {
  return render(
    <ProvedorDados dados={dadosTeste()}>
      <TelaSemana hoje="2026-12-16" />
    </ProvedorDados>,
  );
}

test('mostra os sete dias de segunda a domingo com hoje destacado', () => {
  renderizar();
  const dias = screen.getAllByTestId(/^dia-/);
  expect(dias.map((d) => d.dataset.testid)).toEqual([
    'dia-2026-12-14',
    'dia-2026-12-15',
    'dia-2026-12-16',
    'dia-2026-12-17',
    'dia-2026-12-18',
    'dia-2026-12-19',
    'dia-2026-12-20',
  ]);
  expect(screen.getByTestId('dia-2026-12-16')).toHaveAttribute('aria-current', 'date');
  expect(screen.getByTestId('dia-2026-12-14')).toHaveTextContent('Ficha A');
  expect(screen.getByTestId('dia-2026-12-19')).toHaveTextContent('Baba');
});

test('troca o treino de um dia e volta ao padrão', async () => {
  renderizar();
  await userEvent.click(screen.getByTestId('dia-2026-12-15'));
  const dialogo = screen.getByRole('dialog');
  await userEvent.click(within(dialogo).getByRole('button', { name: /Ficha C/ }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByTestId('dia-2026-12-15')).toHaveTextContent('Ficha C');
  expect(screen.getByTestId('dia-2026-12-15')).toHaveTextContent(/alterado/i);
  expect(localStorage.getItem('treino:v1:excecoes')).toContain('"2026-12-15":"C"');

  await userEvent.click(screen.getByTestId('dia-2026-12-15'));
  await userEvent.click(screen.getByRole('button', { name: /voltar ao padrão/i }));
  expect(screen.getByTestId('dia-2026-12-15')).toHaveTextContent('Futevôlei');
});

test('navega para a próxima semana', async () => {
  renderizar();
  await userEvent.click(screen.getByRole('button', { name: /próxima semana/i }));
  expect(screen.getByTestId('dia-2026-12-21')).toBeInTheDocument();
  expect(screen.getByTestId('dia-2026-12-25')).toHaveTextContent('Descanso');
  expect(screen.queryByRole('button', { current: 'date' })).not.toBeInTheDocument();
});

test('com rodízio, mostra em que semana do ciclo está', async () => {
  const dados = dadosTeste();
  dados.semana.ciclo = { inicio: '2026-12-14', semanas: [{}, { quinta: 'descanso' }] };
  render(
    <ProvedorDados dados={dados}>
      <TelaSemana hoje="2026-12-16" />
    </ProvedorDados>,
  );
  expect(screen.getByText('Semana 1 de 2 do ciclo')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Próxima semana' }));
  expect(screen.getByText('Semana 2 de 2 do ciclo')).toBeInTheDocument();
  expect(screen.getByTestId('dia-2026-12-24')).toHaveTextContent('Descanso');
});

test('sem rodízio, não mostra semana do ciclo', () => {
  renderizar();
  expect(screen.queryByText(/do ciclo/)).not.toBeInTheDocument();
});
