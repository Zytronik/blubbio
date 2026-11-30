import { defineLayerStyles } from '@pandacss/dev';

export const layerStyles = defineLayerStyles({
  surface: {
    value: { bg: 'bg.surface', color: 'fg.default' },
  },
  muted: {
    value: { color: 'fg.muted' },
  },
  backdrop: {
    value: { bg: 'bg.overlay' },
  },
  /** Keyboard focus, the same everywhere */
  focusRing: {
    value: {
      outlineWidth: 'thick',
      outlineStyle: 'solid',
      outlineColor: 'accent.default',
      outlineOffset: '2px',
    },
  },
});
