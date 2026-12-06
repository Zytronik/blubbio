import { slug } from '@blubbio/shared';
import { Marked, type Tokens } from 'marked';
import { css } from 'styled-system/css';

const PAGE_LINK = /^([\w-]+)\.md(#[\w-]+)?$/;

// Each tag the markdown makes gets its own class: the styles stay on the element they belong to.
const TAG_STYLES: Readonly<Record<string, string>> = {
  h1: css({ textStyle: 'heading.screen' }),
  h2: css({ textStyle: 'heading.sub', paddingBlockStart: 'stack' }),
  h3: css({ textStyle: 'body.label', color: 'accent.default', paddingBlockStart: 'field' }),
  ul: css({ display: 'flex', flexDir: 'column', gap: 'field', ps: 'stack', listStyle: 'disc' }),
  ol: css({ display: 'flex', flexDir: 'column', gap: 'field', ps: 'stack', listStyle: 'decimal' }),
  a: css({ color: 'accent.default', textDecoration: 'underline' }),
  strong: css({ fontWeight: 'bold' }),
  em: css({ fontStyle: 'italic', layerStyle: 'muted' }),
  code: css({ color: 'fg.muted' }),
  blockquote: css({
    display: 'flex',
    flexDir: 'column',
    gap: 'field',
    ps: 'stack',
    borderStartWidth: 'thick',
    borderColor: 'accent.default',
  }),
  table: css({ borderCollapse: 'collapse', textStyle: 'body.small' }),
  th: css({
    px: 'field',
    py: 'field',
    borderBlockEndWidth: 'thin',
    borderColor: 'border.strong',
    textAlign: 'start',
    color: 'fg.muted',
  }),
  td: css({
    px: 'field',
    py: 'field',
    borderBlockEndWidth: 'thin',
    borderColor: 'border.subtle',
    verticalAlign: 'top',
  }),
};

// Headings get GitHub's anchors and links between pages point into the game, so the same files
// read well on GitHub and here.
const marked = new Marked({
  walkTokens: (token): void => {
    if (token.type === 'link') token.href = token.href.replace(PAGE_LINK, '/wiki/$1$2');
  },
  renderer: {
    heading({ tokens, depth, text }: Tokens.Heading): string {
      return `<h${depth} id="${slug(text)}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
    },
  },
});

export function renderWiki(markdown: string): string {
  return marked
    .parse(markdown, { async: false })
    .replace(/<(\w+)(?=[\s>])/g, (tag, name: string) =>
      TAG_STYLES[name] ? `<${name} class="${TAG_STYLES[name]}"` : tag,
    );
}
