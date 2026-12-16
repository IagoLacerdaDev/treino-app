import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { ProvedorDados } from '../../dados/contexto';
import { dadosTeste } from '../../teste/dados';
import { TelaRegistrar } from './TelaRegistrar';

test('preencher peso e doses atualiza o resumo e copiar envia o texto', async () => {
  const usuario = userEvent.setup();
  const escrever = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  render(
    <ProvedorDados dados={dadosTeste()}>
      <TelaRegistrar data="2026-12-14" />
    </ProvedorDados>,
  );
  await usuario.type(screen.getByLabelText('Peso (kg)'), '88,4');
  await usuario.type(screen.getByLabelText('Álcool (doses)'), '2');
  expect(screen.getByTestId('resumo-texto')).toHaveTextContent('Peso: 88,4 kg');
  expect(screen.getByTestId('resumo-texto')).toHaveTextContent('Álcool: 2 dose(s)');

  await usuario.click(screen.getByRole('button', { name: 'Copiar resumo' }));
  expect(escrever).toHaveBeenCalledWith(expect.stringContaining('14/12/2026'));
  expect(await screen.findByText('Copiado')).toBeInTheDocument();
});

test('permite registrar o dia anterior', async () => {
  const usuario = userEvent.setup();
  localStorage.setItem('treino:v1:dia:2026-12-13', JSON.stringify({ itens: {}, pesoKg: 90 }));
  render(
    <ProvedorDados dados={dadosTeste()}>
      <TelaRegistrar data="2026-12-14" />
    </ProvedorDados>,
  );
  await usuario.click(screen.getByRole('button', { name: 'Ontem' }));
  expect(screen.getByRole('button', { name: 'Ontem' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByTestId('resumo-texto')).toHaveTextContent('Treino de 13/12/2026');
  expect(screen.getByLabelText('Peso (kg)')).toHaveValue('90');
});

function renderizar(data: string) {
  return render(
    <ProvedorDados dados={dadosTeste()}>
      <TelaRegistrar data={data} />
    </ProvedorDados>,
  );
}

test('organiza em três passos', () => {
  renderizar('2026-12-14');
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
    '1. O que você fez',
    '2. Como você está',
    '3. Salvar no histórico',
  ]);
});

test('ficha sem nada marcado: avisa, e "Fiz" registra o treino mesmo assim', async () => {
  renderizar('2026-12-14');
  const ficha = screen.getByRole('group', { name: /Ficha A/ });
  expect(within(ficha).getByText('0 de 7 exercícios marcados na tela Hoje')).toBeInTheDocument();
  expect(screen.getByRole('note')).toHaveTextContent('Ficha A: pernas, core e cardio');
  expect(screen.getByTestId('resumo-texto')).toHaveTextContent('Descanso');

  await userEvent.click(within(ficha).getByRole('checkbox', { name: /Fiz/ }));
  expect(screen.queryByRole('note')).not.toBeInTheDocument();
  expect(screen.getByTestId('resumo-texto')).toHaveTextContent('Musculação: Ficha A');
});

test('corrida: marca "Fiz" e informa duração e distância dela', async () => {
  renderizar('2026-12-17'); // quinta: corrida intervalada
  const corrida = screen.getByRole('group', { name: /Corrida intervalada/ });
  expect(within(corrida).queryByLabelText('Distância (km)')).not.toBeInTheDocument();
  await userEvent.click(within(corrida).getByRole('checkbox', { name: /Fiz/ }));
  await userEvent.type(within(corrida).getByLabelText('Duração (min)'), '30');
  await userEvent.type(within(corrida).getByLabelText('Distância (km)'), '5');
  expect(screen.getByTestId('resumo-texto')).toHaveTextContent('30 min · 5 km · pace 6:00 min/km');
});

test('outra atividade fora do plano: escolhe, informa e entra no resumo', async () => {
  renderizar('2026-12-15'); // terça: futevôlei planejado
  await userEvent.click(screen.getByRole('button', { name: /Fiz outra atividade/ }));
  const extra = screen.getByRole('group', { name: 'Outra atividade' });
  await userEvent.selectOptions(within(extra).getByLabelText('Atividade'), 'Caminhada');
  await userEvent.type(within(extra).getByLabelText('Distância (km)'), '4');
  expect(screen.getByTestId('resumo-texto')).toHaveTextContent('Caminhada');
  expect(screen.getByTestId('resumo-texto')).toHaveTextContent('4 km');

  await userEvent.click(within(extra).getByRole('button', { name: 'Remover' }));
  expect(screen.queryByRole('group', { name: 'Outra atividade' })).not.toBeInTheDocument();
});

test('salvar no histórico: copia o pedido para o Claude com as linhas do CSV e explica os passos', async () => {
  const escrever = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  renderizar('2026-12-19');
  await userEvent.click(screen.getByRole('button', { name: 'Copiar para o Claude' }));
  expect(escrever).toHaveBeenCalledWith(expect.stringContaining('data/historico.csv'));
  expect(escrever).toHaveBeenCalledWith(expect.stringContaining('19/12/2026;Futebol;'));
  expect(screen.getByText(/não grava no histórico sozinho/)).toBeInTheDocument();
  expect(screen.getByText(/commit e push/)).toBeInTheDocument();
});
