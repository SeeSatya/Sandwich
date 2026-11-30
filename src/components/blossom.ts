import type { Root, Element, ElementContent } from 'hast';
import type { AppTheme } from '../types';
const punctuationFont = new URL('./blossom-punctuation.woff', import.meta.url).href;

// The font maps ordinary commas and periods to custom glyphs, preserving PDF text.
export function rehypeBlossomPunctuation() {
  function visit(parent: Root | Element, prose = false) {
    if (parent.type === 'element') {
      const classes = parent.properties.className;
      if (/^(a|pre|code|svg|math|script|style|textarea)$/i.test(parent.tagName) ||
          (Array.isArray(classes) && classes.some(name =>
            /^(katex(?:-.*)?|mermaid-container|html-render-block)$/.test(String(name))))) return;
      prose ||= /^(p|li|td|th|blockquote|h[1-6])$/.test(parent.tagName);
    }

    for (let index = parent.children.length - 1; index >= 0; index--) {
      const child = parent.children[index];
      if (child.type === 'element') visit(child, prose);
      if (!prose || child.type !== 'text') continue;
      // Leave decimals, domains and ellipses intact.
      const parts = child.value.split(/(?<!\.)([,.])(?=[\s”’"'\u300d\u300f)\]]|$)/gu);
      if (parts.length === 1) continue;
      parent.children.splice(index, 1, ...parts
        .flatMap((value, index): ElementContent[] => {
          if (!value) return [];
          const text = { type: 'text' as const, value };
          return index % 2 === 0 ? [text] : [{
            type: 'element', tagName: 'span',
            properties: { className: ['blossom-punctuation'] },
            children: [text],
          }];
        }));
    }
  }
  return (tree: Root) => visit(tree);
}

const petals = (color: string) => Array.from({ length: 5 }, (_, index) =>
  `<path fill="${color}" transform="rotate(${index * 72})" d="M0 1C-7-3-8-13-3-15L0-12 3-15C8-13 7-3 0 1Z"/>`
).join('');

function illustration(body: string, viewBox = "-16 -16 32 32", aspectRatio = "xMidYMid meet") {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" preserveAspectRatio="${aspectRatio}">${body}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function blossomBranch(pageNumber: number, isDark: boolean) {
  // The same sheet gets the same variation after reflow, zoom and print.
  let seed = pageNumber;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const ink = isDark ? '#eeb5c9' : '#8c3154';
  const fill = isDark ? '#965670' : '#f6c5d4';
  const height = 62 + random() * 13;
  const flower = (x: number, y: number, size: number) => `
    <g transform="translate(${x} ${y}) rotate(${random() * 72}) scale(${size})">
      ${petals(fill)}
      ${Array.from({ length: 5 }, (_, index) => `
        <g transform="rotate(${index * 72})" stroke="${ink}" stroke-width=".8" stroke-linecap="round">
          <path fill="none" d="M0 1C-7-3-8-13-3-15L0-12 3-15C8-13 7-3 0 1Z M0-2Q-2-6-2-10 M1-3L3-8"/>
          <circle cy="-11" r=".7" fill="${ink}"/>
        </g>`).join('')}
      <circle r="2.5" fill="${ink}"/>
      <circle cx="-.6" cy="-.7" r=".85" fill="#fff0da"/>
    </g>`;

  const sprays = [0.2, 0.41, 0.62, 0.81].map((t, index) => {
    const x = 28 * (1 - t) ** 2 + 2 * 124 * t * (1 - t) + 176 * t ** 2;
    const y = height * (1 - t) ** 2 + 2 * 57 * t * (1 - t);
    const direction = index % 2 ? 1 : -1;
    const tipX = x - 12 - random() * 12;
    const tipY = y + direction * (13 + random() * 12);
    const bloom = index === 1 || index === 2
      ? flower(tipX, tipY, 0.94 + random() * 0.22)
      : `<path transform="translate(${tipX} ${tipY}) rotate(${direction * 31})"
          d="M5 4Q-7 6-10-3Q0-8 5 4ZM4 3Q-2-1-7-2" fill="${fill}" stroke="${ink}" stroke-width="1"/>`;
    return `<path d="M${x} ${y}Q${x - 16} ${y + direction * 3} ${tipX} ${tipY}" fill="none" stroke="${ink}" stroke-width="1.25"/>
      <path transform="translate(${x - 5} ${y}) rotate(${direction * 25})"
        d="M0 0Q-13 5-11 15Q0 13 0 0ZM0 1L-9 12" fill="${fill}" stroke="${ink}" stroke-width=".9"/>
      ${bloom}`;
  }).join('');
  const stem = `M28 ${height}Q124 57 176 0`;
  const template = document.createElement('template');
  template.innerHTML = `<svg class="blossom-branch" aria-hidden="true" focusable="false" viewBox="0 0 176 90" preserveAspectRatio="xMaxYMin meet" xmlns="http://www.w3.org/2000/svg">
    <path d="${stem}" fill="none" stroke="${ink}" stroke-width="3.2"/>
    <path d="${stem}" fill="none" stroke="${fill}" stroke-width="1.1"/>
    <path d="M50 ${height - 4}Q33 ${height - 3} 18 ${height + 2}" fill="none" stroke="${ink}" stroke-width="1"/>
    <path d="M20 ${height + 1}q-5-7-13-1q4 8 13 1Z" fill="${fill}" stroke="${ink}"/>
    ${sprays}
  </svg>`;
  return template.content.firstElementChild!;
}

export function blossomSyntax(dark: boolean) {
  const text = dark ? '#fff1f8' : '#430c23';
  const base = { color: text, textShadow: 'none' };
  const comment = { color: dark ? '#d3a8bb' : '#745466', fontStyle: 'italic' };
  const keyword = { color: dark ? '#ff659f' : '#a5074d' };
  const string = { color: dark ? '#b6df8d' : '#2d601b' };
  const number = { color: dark ? '#e6bd91' : '#8a4b28' };
  const identifier = { color: dark ? '#dec0ff' : '#663a87' };
  return {
    'code[class*="language-"]': base, 'pre[class*="language-"]': base,
    comment, prolog: comment, doctype: comment, cdata: comment,
    keyword, important: keyword, tag: keyword, 'attr-name': keyword,
    string, char: string, 'attr-value': string, inserted: string,
    number, boolean: number, constant: number,
    function: identifier, 'class-name': identifier, builtin: identifier, regex: identifier,
    operator: base, punctuation: base, deleted: keyword,
  };
}

export function blossomStyles(theme: AppTheme) {
  const { primary, border, heading, codeBackground } = theme.colors;
  const wash = theme.isDark ? '#955477' : '#f3b6cd';
  const flower = illustration(`<g stroke="${primary}" stroke-width="1.8">${petals('none')}<circle r="2.6" fill="${primary}"/></g>`);
  const leafPath = 'M-12 8Q-10-10 12-8Q10 10-12 8Z';
  const leaf = illustration(`<path fill="none" stroke="${primary}" stroke-width="2.4" d="${leafPath}"/>`);
  const divider = illustration(`<g fill="${wash}" stroke="${primary}" stroke-width="1">
    <path d="M2 20Q8 2 26 3Q23 16 2 20ZM4 19L22 6M28 24Q32 13 47 13Q43 24 28 24ZM29 23L44 15"/>
  </g>`, '0 0 49 27');
  const bud = illustration(`<g stroke="${primary}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">
    <path fill="none" d="M6 32Q16 19 21 10"/>
    <path fill="${wash}" d="M16 17Q13 6 26 2Q27 14 16 17ZM11 26Q7 25 4 17Q11 17 11 26ZM13 25Q20 17 30 18Q23 26 13 25Z"/>
    <path fill="none" d="M17 15L23 6M15 24L26 20M10 24L6 20"/>
  </g>`, '0 0 34 34');
  // The center stretches with the text. Fixed-size leaves keep their shape on wrapped fragments.
  const stem = illustration(`<path fill="none" stroke="${primary}" stroke-width="1.25" vector-effect="non-scaling-stroke"
    d="M0 6C17 6 23 1.5 43 2.5S76 9 100 4"/>
    <path fill="none" stroke="${primary}" stroke-opacity=".65" stroke-width=".75" vector-effect="non-scaling-stroke"
      d="M18 4C29 1 42 0 55 3"/>`, '0 0 100 8', 'none');
  const tip = illustration(`<path fill="${wash}" stroke="${primary}" stroke-width="1" d="M1 9Q5 1 14 1Q12 8 1 9ZM2 9L11 3"/>`, '0 0 15 11');
  const strike = illustration(`<path stroke="${primary}" stroke-width="1.5" fill="none" d="M0 6Q5 2 10 6T20 6"/>`, '0 0 20 10');
  const scope = '.page.theme-blossom';
  const native = ':not(:where(.html-render-block *, .mermaid-container *, .katex *))';
  return `
    @font-face {
      font-family: "Blossom Punctuation"; src: url("${punctuationFont}") format("woff");
      unicode-range: U+002C, U+002E;
    }
    ${scope} { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    ${scope}:not(.markdown-source-page)::before {
      content: ""; position: absolute; inset: 4mm; border: .65px solid ${border};
      border-radius: 1mm; pointer-events: none;
    }
    ${scope} .blossom-branch {
      position: absolute; top: 4mm; right: 4mm; width: 66mm;
      height: min(29mm, calc(var(--blossom-top-margin) - 4mm));
      pointer-events: none;
    }
    ${scope} h1${native} {
      font-size: 3.85em !important; font-weight: 400 !important;
      line-height: 1.12 !important; letter-spacing: -0.045em; margin-bottom: .34em;
    }
    ${scope} :is(h2, h3)${native} { border: 0 !important; padding: 0; letter-spacing: -.018em; }
    ${scope} :is(strong, b)${native} { color: ${heading} !important; font-weight: 700; letter-spacing: .012em; }
    ${scope} :is(em, i)${native} { color: ${primary} !important; font-style: italic; }
    ${scope} a${native} { text-decoration: underline; text-underline-offset: .19em; }
    ${scope} u${native} {
      text-decoration: none; padding: 0 .32em .29em;
      background: ${tip} right bottom / .88em .66em no-repeat,
        ${stem} left bottom / calc(100% - .38em) .53em no-repeat;
      -webkit-box-decoration-break: clone; box-decoration-break: clone;
    }
    ${scope} :is(del, s, strike)${native} {
      text-decoration: none; background: ${strike} left 52% / 1em .46em repeat-x;
      -webkit-box-decoration-break: clone; box-decoration-break: clone;
    }
    ${scope} mark${native} {
      border-radius: .15em; padding: .01em .17em;
      -webkit-box-decoration-break: clone; box-decoration-break: clone;
    }
    ${scope} :not(pre, .code-block-wrapper *) > code${native} {
      background: ${codeBackground}; color: ${heading};
    }
    ${scope} blockquote${native} {
      position: relative; margin: 1.25em 0 1em 2.35em; padding: .08em 0 .08em .9em;
      border-left: 1px solid ${primary}; background: transparent; font-style: italic; font-size: 1.14em;
    }
    ${scope} blockquote${native}::before {
      content: ""; position: absolute; right: calc(100% + .36em); top: 0; width: 1.8em; height: 1.8em;
      background: ${bud} center / contain no-repeat;
    }
    ${scope} blockquote${native} > :last-child { margin-bottom: 0; }
    ${scope} li${native}::marker { color: ${primary}; }
    ${scope} ul${native} > li:not(.task-list-item)::marker { content: none; }
    ${scope} ul${native} > li { position: relative; }
    ${scope} ul${native} > li:not(.task-list-item)::before {
      content: ""; position: absolute; top: 0.43em; left: -1.13em; width: 0.76em; height: 0.76em;
      background: ${leaf} center / contain no-repeat;
    }
    ${scope} :is(ul, ol) ul${native} > li:not(.task-list-item)::before {
      background: none; border: 1px solid ${primary}; border-radius: 50%; width: 0.36em; height: 0.36em; top: 0.55em;
    }
    ${scope} hr${native} {
      border: 0; height: 1.5em;
      background: ${divider} center / 2.45em auto no-repeat,
        linear-gradient(${primary}, ${primary}) left center / calc(50% - 1.55em) 1px no-repeat,
        linear-gradient(${primary}, ${primary}) right center / calc(50% - 1.55em) 1px no-repeat;
    }
    ${scope} .page-number {
      display: flex; align-items: center; gap: .32em; font-variant-numeric: lining-nums;
    }
    ${scope} .page-number::after {
      content: ""; display: block; width: 1.25em; height: 1.25em;
      background: ${flower} center / contain no-repeat;
    }
    ${scope} .code-block-wrapper { border-radius: .82em; overflow: hidden; }
    ${scope} .blossom-code-header {
      display: flex; align-items: center; justify-content: space-between; padding: .48em .85em 0;
    }
    ${scope} .blossom-language {
      padding: .19em .67em; border-radius: .4em; background: ${wash}; color: ${heading};
      font: 600 .85em ${theme.fonts.code};
    }
    ${scope} .blossom-punctuation {
      font-family: "Blossom Punctuation", Georgia, serif; font-synthesis: none; color: ${primary};
    }
    ${scope} .code-window-dots > :nth-child(1) { background-color: ${primary}; }
    ${scope} .code-window-dots > :nth-child(2) { background-color: ${theme.isDark ? '#d9ad91' : '#c89076'}; }
    ${scope} .code-window-dots > :nth-child(3) { background-color: ${theme.isDark ? '#a9ba9d' : '#82a084'}; }
  `;
}
