import { render, screen } from '@testing-library/react';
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

  await usuario.click(screen.getByRole('button', { name: 'Copiar texto' }));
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

test('avisa quando um treino do dia não tem nada marcado e fica fora do registro', () => {
  render(
    <ProvedorDados dados={dadosTeste()}>
      <TelaRegistrar data="2026-12-14" />
    </ProvedorDados>,
  );
  expect(screen.getByRole('note')).toHaveTextContent(
    'Nada marcado em Ficha A: pernas, core e cardio. Fica fora do registro',
  );
  expect(screen.getByTestId('resumo-texto')).toHaveTextContent('Descanso');
});
