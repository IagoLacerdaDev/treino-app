import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { alertarFim } from '../dominio/alerta';
import { Cronometro } from './Cronometro';

vi.mock('../dominio/alerta', () => ({ alertarFim: vi.fn(), prepararAudio: vi.fn() }));

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'],
  });
  vi.setSystemTime(new Date('2026-12-14T10:00:00'));
});
afterEach(() => {
  vi.useRealTimers();
  vi.mocked(alertarFim).mockClear();
});

test('conta o descanso e continua certo depois de bloquear a tela', () => {
  const { unmount } = render(<Cronometro />);
  fireEvent.click(screen.getByRole('button', { name: /60 segundos/ }));
  act(() => vi.advanceTimersByTime(30_000));
  expect(screen.getByRole('timer')).toHaveTextContent('0:30');

  // tela bloqueada: o componente some e o tempo passa
  unmount();
  vi.setSystemTime(new Date('2026-12-14T10:01:10'));
  render(<Cronometro />);
  act(() => vi.advanceTimersByTime(300));
  expect(screen.getByRole('timer')).toHaveTextContent('Fim');
  act(() => vi.advanceTimersByTime(5_000));
  expect(alertarFim).toHaveBeenCalledTimes(1);
});

test('parar limpa o cronômetro', () => {
  render(<Cronometro />);
  fireEvent.click(screen.getByRole('button', { name: /90 segundos/ }));
  fireEvent.click(screen.getByRole('button', { name: /parar/i }));
  expect(screen.getByRole('timer')).toHaveTextContent('0:00');
  expect(alertarFim).not.toHaveBeenCalled();
});
