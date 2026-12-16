import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { ProvedorDados } from '../../dados/contexto';
import { dadosTeste } from '../../teste/dados';
import { TelaHistorico } from './TelaHistorico';

vi.mock('react-chartjs-2', () => ({
  Line: () => <div data-testid="grafico" />,
  Bar: () => <div data-testid="grafico" />,
}));

test('mostra o resumo, quatro gráficos e a lista do mais recente para o mais antigo', () => {
  render(
    <ProvedorDados dados={dadosTeste()}>
      <TelaHistorico />
    </ProvedorDados>,
  );
  expect(screen.getByText('Peso inicial')).toBeInTheDocument();
  expect(screen.getByText('98 kg')).toBeInTheDocument();
  expect(screen.getAllByTestId('grafico')).toHaveLength(4);
  const datas = screen.getAllByTestId('registro-data').map((e) => e.textContent);
  expect(datas[0]).toBe('13/12/2026');
  expect(datas.at(-1)).toBe('05/10/2026');
});
