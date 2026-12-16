import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import App from './App';

test('renderiza o app com o título Treino', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /treino/i })).toBeInTheDocument();
});
