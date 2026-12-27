import { defineSlotRecipe } from '@pandacss/dev';

export const modal = defineSlotRecipe({
  className: 'modal',
  slots: ['backdrop', 'content', 'header', 'title', 'body'],
  base: {
    backdrop: {
      pos: 'fixed',
      inset: '0',
      zIndex: 'overlay',
      display: 'grid',
      placeItems: 'center',
      gridTemplateColumns: 'minmax(0, 1fr)',
      p: 'gutter',
      layerStyle: 'backdrop',
      animation: 'fadeIn',
    },
    content: {
      display: 'flex',
      flexDir: 'column',
      w: 'full',
      maxW: 'dialog',
      maxH: 'dialogMax',
      bg: 'bg.surface',
      rounded: 'md',
      shadow: 'raised',
      outline: 'none',
      _galaxy: { rounded: 'card' },
      animation: 'panelIn',
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 'stack',
      pt: 'section',
      px: 'section',
    },
    title: { textStyle: 'heading.sub', _galaxy: { textStyle: 'galaxy.heading' } },
    body: {
      display: 'flex',
      flexDir: 'column',
      gap: 'stack',
      overflowY: 'auto',
      p: 'section',
    },
  },
  variants: {
    wide: { true: { content: { maxW: 'page' } } },
  },
});
