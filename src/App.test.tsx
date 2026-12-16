import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import App from './App';

afterEach(() => {
  vi.useRealTimers();
  window.location.hash = '';
});

test('renderiza o app com o título Treino', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /treino/i })).toBeInTheDocument();
});

test('a tela Hoje vira o dia à meia-noite sem recarregar', () => {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'],
  });
  vi.setSystemTime(new Date('2026-12-14T23:59:50'));
  render(<App />);
  expect(screen.getByText('Segunda, 14/12')).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(15_000));
  expect(screen.getByText('Terça, 15/12')).toBeInTheDocument();
});

test('ao voltar para o app depois da meia-noite mostra o dia novo', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-14T23:00:00'));
  render(<App />);
  vi.setSystemTime(new Date('2026-12-15T07:00:00'));
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(screen.getByText('Terça, 15/12')).toBeInTheDocument();
});
