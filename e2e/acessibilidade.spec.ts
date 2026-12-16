import { expect, test } from './apoio';

const TELAS = ['hoje', 'semana', 'fichas', 'historico', 'registrar'];

for (const tela of TELAS) {
  test(`alvos de toque com pelo menos 44 px em ${tela}`, async ({ page }) => {
    await page.goto(`/#/${tela}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const pequenos = await page.evaluate(() => {
      const alvos = document.querySelectorAll<HTMLElement>(
        'button, a[href], input, textarea, select, summary',
      );
      return [...alvos]
        .filter((el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed')
        .map((el) => {
          const r = el.getBoundingClientRect();
          const campoTexto = el instanceof HTMLInputElement && el.type !== 'checkbox';
          const ok =
            el instanceof HTMLTextAreaElement || campoTexto
              ? r.height >= 44
              : r.height >= 44 && r.width >= 44;
          return ok
            ? null
            : `${el.tagName} "${el.textContent?.trim() || el.getAttribute('aria-label')}" ${Math.round(r.width)}x${Math.round(r.height)}`;
        })
        .filter(Boolean);
    });
    expect(pequenos).toEqual([]);
  });
}
