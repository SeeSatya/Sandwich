import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { selectTheme } from './themePicker';

test('Blossom styles both printed palettes and offers standard typography', async ({ page }, testInfo) => {
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
  if (process.env.PLAYWRIGHT_TAILWIND_CACHE) {
    const tailwind = readFileSync(process.env.PLAYWRIGHT_TAILWIND_CACHE);
    await page.route('https://cdn.tailwindcss.com**', route => route.fulfill({ contentType: 'application/javascript', body: tailwind }));
  }
  await page.goto('/');
  const picker = page.getByRole('button', { name: /^Document theme:/ });
  await picker.press('ArrowDown');
  await expect(page.getByRole('option', { name: 'Modern Light', selected: true })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option', { name: 'Material Expressive' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(picker).toBeFocused();
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
  await picker.press('Space');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(picker).toHaveAccessibleName('Document theme: Material Expressive');

  await page.locator('textarea').fill([
    '# Notes on spring',
    'Petals drift across the path, and spring arrives quietly.',
    '**Bold plum** and *Rose italic*, <u>underlined</u> and ~~crossed out~~, with <mark>rose highlight</mark>.',
    'Leave 3.14, [example.com](https://example.com) and `x.y,` legible.',
    '> A season of small changes.',
    '- First buds\n  - Falling petals',
    '```js\n// First bloom\nconst season = "spring";\n```',
    '---',
    '[pagebreak]',
    '## Notes from the garden',
    '<u>Blossoms scatter across the garden path and gather beneath the trees as spring arrives in the orchard, while the last buds open along the wall and the morning light reaches the branches.</u>',
    'The orchard opens.',
  ].join('\n\n'));
  const preview = page.locator('.markdown-pages');
  const pages = preview.locator('.theme-blossom');
  const branches = preview.locator('.blossom-branch');
  await page.locator('[title="Show page numbers"]:visible').click();
  await page.locator('[title="Horizontal rules"]:visible').click();

  for (const [mode, palette] of [
    ['Light', { paper: '255, 245, 244', pink: '250, 159, 199', keyword: '165, 7, 77', bold: '87, 11, 41' }],
    ['Dark', { paper: '37, 25, 37', pink: '166, 48, 100', keyword: '255, 101, 159', bold: '255, 247, 251' }],
  ] as const) {
    await selectTheme(page, `Blossom ${mode}`);
    await expect(pages.first()).toHaveCSS('background-color', `rgb(${palette.paper})`);
    await expect(pages).toHaveCount(2);
    await expect(branches).toHaveCount(2);
    expect(await branches.nth(0).innerHTML()).not.toBe(await branches.nth(1).innerHTML());
    await expect(preview.locator('h2')).toHaveText('Notes from the garden');
    await expect(preview.locator('p', { hasText: 'Petals drift across the path' }).locator('.blossom-punctuation')).toHaveText([',', '.']);
    await expect(preview.locator('a .blossom-punctuation, code .blossom-punctuation')).toHaveCount(0);
    await expect(preview.locator('strong')).toHaveCSS('color', `rgb(${palette.bold})`);
    await expect(preview.locator('em')).toHaveCSS('font-style', 'italic');
    const underline = preview.locator('u').last();
    await expect(underline).toHaveCSS('text-decoration-line', 'none');
    await expect(underline).toHaveCSS('box-decoration-break', 'clone');
    await expect(underline).toHaveCSS('background-image', /data:image.*data:image/);
    expect(await underline.evaluate(el => el.getClientRects().length)).toBeGreaterThan(1);
    await expect(preview.locator('del')).toHaveCSS('background-image', /data:image/);
    await expect(preview.locator('.blossom-language')).toHaveText('JavaScript');
    await expect(preview.locator('.code-block-wrapper span', { hasText: /^const$/ })).toHaveCSS('color', `rgb(${palette.keyword})`);
    expect(await preview.locator('ul > li').first().evaluate(li => getComputedStyle(li, '::before').backgroundImage))
      .toContain('data:image/svg+xml');
    await expect(preview.locator('hr')).toHaveCSS('background-image', /linear-gradient/);

    await page.evaluate(() => { window.print = () => document.body.setAttribute('data-test-printed', 'true'); });
    await page.locator('body').evaluate(body => body.removeAttribute('data-test-printed'));
    await page.getByRole('button', { name: 'Export as PDF (print)' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-test-printed', 'true');
    await page.emulateMedia({ media: 'print' });
    await expect.poll(() => page.evaluate(() => Array.from(document.fonts)
      .some(font => font.family.includes('Blossom Punctuation') && font.status === 'loaded'))).toBe(true);
    await expect(preview.locator('.page-number')).toHaveText(['01', '02']);
    await expect(preview.locator('.page-number').first()).toBeVisible();
    await expect(preview.locator('mark')).toHaveCSS('background-color', `rgb(${palette.pink})`);
    const pdf = await page.pdf({ path: testInfo.outputPath(`blossom-${mode.toLowerCase()}.pdf`), preferCSSPageSize: true, printBackground: true });
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(2);
    await page.emulateMedia({ media: 'screen' });
  }

  const originalBranch = await branches.first().innerHTML();
  await page.getByLabel('Blossom typography').filter({ visible: true }).selectOption('standard');
  await expect(preview.locator('.blossom-punctuation')).toHaveCount(0);
  await expect(pages.first()).toHaveCSS('font-family', 'Inter, sans-serif');
  expect(await branches.first().innerHTML()).toBe(originalBranch);
  await expect(preview).toContainText('Petals drift across the path, and spring arrives quietly.');

  await selectTheme(page, 'Modern Light');
  await expect(pages).toHaveCount(0);
  await expect(preview.locator('mark')).toHaveCSS('background-color', 'rgb(255, 241, 118)');
});
