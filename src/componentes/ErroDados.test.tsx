import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ErroDados } from './ErroDados';

test('lista arquivo, linha, campo e mensagem de cada erro', () => {
  render(
    <ErroDados
      erros={[
        { arquivo: 'fichas.csv', linha: 3, campo: 'Séries x repetições', mensagem: 'sem séries' },
        { arquivo: 'semana.json', mensagem: 'JSON inválido' },
      ]}
    />,
  );
  expect(screen.getByRole('heading', { name: /problema nos dados/i })).toBeInTheDocument();
  const itens = screen.getAllByRole('listitem');
  expect(itens[0]).toHaveTextContent('fichas.csv');
  expect(itens[0]).toHaveTextContent('linha 3');
  expect(itens[0]).toHaveTextContent('Séries x repetições');
  expect(itens[0]).toHaveTextContent('sem séries');
  expect(itens[1]).toHaveTextContent('semana.json');
  expect(itens[1]).toHaveTextContent('JSON inválido');
});
