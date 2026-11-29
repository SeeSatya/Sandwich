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

function icon(body: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -16 32 32">${body}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function blossomBranch(pageNumber: number, isDark: boolean) {
  // The same sheet gets the same variation after reflow, zoom and print.
  let seed = pageNumber;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const branch = isDark ? '#c18198' : '#945871';
  const pink = isDark ? ['#e797b5', '#ffc5d6', '#b96991'] : ['#d7809f', '#f4b4c9', '#ed9ab6'];
  const end = 13 + Math.round(random() * 14);
  const twigs = [0, 1, 2, 3, 4, 5, 6].map(index => {
    const x = Math.round(27 + index * 37 + random() * 16);
    const t = (x - 9) / 293;
    const y = 10 * (1 - t) ** 2 + 2 * end * t * (1 - t) + 40 * t ** 2;
    const side = index % 2 === 0 ? 1 : -1;
    const tipX = x - 17 - random() * 16;
    const tipY = Math.max(11, Math.min(57, y + side * (12 + random() * 13)));
    const flower = (cx: number, cy: number, size: number) => `
      <g transform="translate(${cx} ${cy}) rotate(${Math.round(random() * 72)}) scale(${size})">
        ${petals(pink[Math.floor(random() * pink.length)])}
        <circle r="3.1" fill="${branch}"/>
        <circle cx="1" cy="-1" r="1.2" fill="#fff0cf"/>
      </g>`;
    return `<path d="M${x} ${y}Q${tipX + 12} ${y} ${tipX} ${tipY}" fill="none" stroke="${branch}" stroke-width="1.2"/>
      ${flower(tipX, tipY, 0.42 + random() * 0.33)}
      ${flower(x + 2, y + side * 3, 0.25 + random() * 0.23)}`;
  }).join('');
  const template = document.createElement('template');
  template.innerHTML = `<svg class="blossom-branch" aria-hidden="true" focusable="false" viewBox="-16 0 320 70" xmlns="http://www.w3.org/2000/svg">
    <path d="M302 40Q155.5 ${end} 9 10" fill="none" stroke="${branch}" stroke-width="2.2" stroke-linecap="round"/>
    ${twigs}
  </svg>`;
  return template.content.firstElementChild!;
}

export function blossomSyntax(dark: boolean) {
  const text = dark ? '#f6e6ee' : '#3e2935';
  const base = { color: text, textShadow: 'none' };
  const comment = { color: dark ? '#d3a8bb' : '#745466', fontStyle: 'italic' };
  const keyword = { color: dark ? '#ffa6c7' : '#932754' };
  const string = { color: dark ? '#b9d7a5' : '#38634b' };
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
  const flower = icon(petals(primary));
  const leaf = icon(`<path fill="${primary}" d="M-14 12Q-13-11 14-12Q12 8-14 12Z"/>`);
  const scope = '.page.theme-blossom';
  const native = ':not(:where(.html-render-block *, .mermaid-container *, .katex *))';
  return `
    @font-face {
      font-family: "Blossom Punctuation"; src: url("${punctuationFont}") format("woff");
      unicode-range: U+002C, U+002E;
    }
    ${scope} { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    ${scope} .blossom-branch {
      position: absolute; top: 1mm; right: 6mm; width: 88mm; height: 11mm;
      pointer-events: none;
    }
    ${scope} h1${native} { letter-spacing: -0.025em; }
    ${scope} :is(strong, b)${native} { color: ${heading} !important; font-weight: 700; }
    ${scope} :is(em, i)${native} { color: ${primary} !important; font-style: italic; }
    ${scope} u${native}, ${scope} a${native} {
      text-decoration: underline solid ${primary}; text-underline-offset: 0.19em;
    }
    ${scope} :is(del, s, strike)${native} {
      text-decoration: line-through solid ${primary}; text-decoration-thickness: 0.09em;
    }
    ${scope} :not(pre, .code-block-wrapper *) > code${native} {
      background: ${codeBackground}; color: ${heading};
    }
    ${scope} blockquote${native} { background: ${codeBackground}; border-radius: 0 0.45em 0.45em 0; }
    ${scope} li${native}::marker { color: ${primary}; }
    ${scope} ul${native} > li:not(.task-list-item)::marker { content: none; }
    ${scope} ul${native} > li { position: relative; }
    ${scope} ul${native} > li:not(.task-list-item)::before {
      content: ""; position: absolute; top: 0.43em; left: -1.02em; width: 0.58em; height: 0.58em;
      background: ${leaf} center / contain no-repeat;
    }
    ${scope} :is(ul, ol) ul${native} > li:not(.task-list-item)::before {
      background: none; border: 1px solid ${primary}; border-radius: 50%; width: 0.36em; height: 0.36em; top: 0.55em;
    }
    ${scope} hr${native} {
      border: 0; height: 1em;
      background: ${icon(`<path fill="${primary}" d="M-12 3Q-8-9 0-3Q-3 5-12 3ZM12-3Q8 9 0 3Q3-5 12-3Z"/>`)} center / 1em no-repeat,
        linear-gradient(to right, transparent, ${border} 30%, ${border} 46%, transparent 46% 54%, ${border} 54%, ${border} 70%, transparent) center / 100% 1px no-repeat;
    }
    ${scope} .page-number::before {
      content: ""; position: absolute; width: 1.7em; height: 1.7em; left: 50%; top: 50%;
      transform: translate(-50%, -50%); background: ${flower} center / contain no-repeat; opacity: 0.35;
    }
    ${scope} .blossom-punctuation {
      font-family: "Blossom Punctuation", Georgia, serif; font-synthesis: none; color: ${primary};
    }
    ${scope} .code-window-dots > :nth-child(1) { background-color: ${primary}; }
    ${scope} .code-window-dots > :nth-child(2) { background-color: ${theme.isDark ? '#d9ad91' : '#c89076'}; }
    ${scope} .code-window-dots > :nth-child(3) { background-color: ${theme.isDark ? '#a9ba9d' : '#82a084'}; }
  `;
}
