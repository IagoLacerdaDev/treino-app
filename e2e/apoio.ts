import { test as base, expect, type Page } from '@playwright/test';

declare global {
  interface Window {
    __copiado?: string;
  }
}

/** Segunda-feira, 14/12/2026, 10h em Brasília. */
export const SEGUNDA = new Date('2026-12-14T10:00:00-03:00');
export const TERCA = new Date('2026-12-15T10:00:00-03:00');

export const test = base.extend<{ page: Page }>({
  page: async ({ page }, usar) => {
    await page.clock.setFixedTime(SEGUNDA);
    // área de transferência simulada (o WebKit não deixa ler a real nos testes)
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (texto: string) => {
            window.__copiado = texto;
          },
        },
      });
    });
    await usar(page);
  },
});

export { expect };
