import { defineSlotRecipe } from '@pandacss/dev';

/** A dialog over a dimmed screen */
export const modal = defineSlotRecipe({
  className: 'modal',
  slots: ['backdrop', 'content', 'header', 'title', 'close', 'body'],
  base: {
    backdrop: {
      pos: 'fixed',
      inset: '0',
      zIndex: 'overlay',
      display: 'grid',
      placeItems: 'center',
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
      animation: 'slideIn',
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 'stack',
      pt: 'section',
      px: 'section',
    },
    title: { textStyle: 'heading.sub' },
    close: {
      bg: 'bg.clear',
      border: 'none',
      color: 'inherit',
      textStyle: 'heading.sub',
      cursor: 'pointer',
      _hover: { opacity: 'muted' },
    },
    body: {
      display: 'flex',
      flexDir: 'column',
      gap: 'stack',
      overflowY: 'auto',
      p: 'section',
    },
  },
});
