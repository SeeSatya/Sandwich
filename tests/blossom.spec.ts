import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('Blossom styles both printed palettes and offers standard typography', async ({ page }, testInfo) => {
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
  if (process.env.PLAYWRIGHT_TAILWIND_CACHE) {
    const tailwind = readFileSync(process.env.PLAYWRIGHT_TAILWIND_CACHE);
    await page.route('https://cdn.tailwindcss.com**', route => route.fulfill({ contentType: 'application/javascript', body: tailwind }));
  }
  await page.goto('/');
  await page.locator('textarea').fill([
    '# The first blossoms',
    '## Notes from the garden',
    'The petals fell, then drifted.',
    '**Bold plum** and *Rose italic*, <u>underlined</u> and ~~crossed out~~, with <mark>rose highlight</mark>.',
    'Leave 3.14, [example.com](https://example.com) and `x.y,` legible.',
    '- Cherry buds\n  - First petals',
    '> A quiet morning in the orchard.',
    '---',
    '```js\n// First bloom\nconst branch = "sakura";\n```',
    '[pagebreak]',
    '# The second sheet',
    'The orchard opens.',
  ].join('\n\n'));
  const settings = page.locator('[title="Document theme"] select:visible');
  const preview = page.locator('.markdown-pages');
  const pages = preview.locator('.theme-blossom');
  const branches = preview.locator('.blossom-branch');
  await page.locator('[title="Show page numbers"]:visible').click();
  await page.locator('[title="Horizontal rules"]:visible').click();

  for (const [mode, palette] of [
    ['Light', { paper: '255, 248, 248', pink: '246, 186, 208', keyword: '147, 39, 84', bold: '103, 44, 76' }],
    ['Dark', { paper: '36, 25, 34', pink: '239, 164, 190', keyword: '255, 166, 199', bold: '255, 208, 224' }],
  ] as const) {
    await settings.selectOption({ label: `Blossom ${mode}` });
    await expect(pages.first()).toHaveCSS('background-color', `rgb(${palette.paper})`);
    await expect(pages).toHaveCount(2);
    await expect(branches).toHaveCount(2);
    expect(await branches.nth(0).innerHTML()).not.toBe(await branches.nth(1).innerHTML());
    await expect(preview.locator('h2')).toHaveText('Notes from the garden');
    await expect(preview.locator('p', { hasText: 'The petals fell' }).locator('.blossom-punctuation')).toHaveText([',', '.']);
    await expect(preview.locator('a .blossom-punctuation, code .blossom-punctuation')).toHaveCount(0);
    await expect(preview.locator('strong')).toHaveCSS('color', `rgb(${palette.bold})`);
    await expect(preview.locator('em')).toHaveCSS('font-style', 'italic');
    await expect(preview.locator('u')).toHaveCSS('text-underline-offset', /px$/);
    await expect(preview.locator('del')).toHaveCSS('text-decoration-line', 'line-through');
    await expect(preview.locator('.code-block-wrapper span', { hasText: /^const$/ })).toHaveCSS('color', `rgb(${palette.keyword})`);
    expect(await preview.locator('ul > li').first().evaluate(li => getComputedStyle(li, '::before').backgroundImage))
      .toContain('data:image/svg+xml');
    await expect(preview.locator('hr')).toHaveCSS('background-image', /linear-gradient/);

    await page.evaluate(() => { window.print = () => document.body.setAttribute('data-test-printed', 'true'); });
    await page.locator('body').evaluate(body => body.removeAttribute('data-test-printed'));
    await page.getByRole('button', { name: 'Export as PDF (print)' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-test-printed', 'true');
    await page.emulateMedia({ media: 'print' });
    await expect(preview.locator('.page-number')).toHaveText(['1', '2']);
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
  await expect(preview).toContainText('The petals fell, then drifted.');

  await settings.selectOption({ label: 'Modern Light' });
  await expect(pages).toHaveCount(0);
  await expect(preview.locator('mark')).toHaveCSS('background-color', 'rgb(255, 241, 118)');
});
