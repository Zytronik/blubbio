import { defineAnimationStyles } from '@pandacss/dev';

export const animationStyles = defineAnimationStyles({
  turn: { value: { animation: 'spin var(--turn, 90s) linear infinite' } },
  rise: {
    value: {
      animation:
        'rise {durations.pick} {easings.glide} min(var(--after, 0s), var(--longest-wait, 10s)) backwards',
    },
  },
  ascend: {
    value: { animation: 'ascend {durations.flight} {easings.glide} var(--after, 0s) backwards' },
  },
  pop: {
    value: {
      animation:
        'pop {durations.pick} {easings.glide} min(var(--after, 0s), var(--longest-wait, 10s)) backwards, untouchable {durations.fast} linear min(var(--after, 0s), var(--longest-wait, 10s)) backwards',
    },
  },
  unfold: {
    value: { animation: 'fadeIn {durations.pick} {easings.default} var(--unfolds, 0s) backwards' },
  },
  flyOut: {
    value: {
      animation:
        'flyOut {durations.flight} {easings.flight} var(--after, 0s) backwards, untouchable {durations.flight} linear var(--after, 0s) backwards',
    },
  },
  fadeInLater: {
    value: { animation: 'fadeIn {durations.pick} {easings.default} {durations.pick} backwards' },
  },
  appear: { value: { animation: 'fadeIn {durations.pick} steps(1) backwards' } },
  flyBack: { value: { animation: 'flyBack {durations.flight} {easings.flight} both' } },
  sweepIn: {
    value: {
      animation:
        'sweepIn {durations.pick} {easings.glide} min(var(--after, 0s), var(--longest-wait, 10s)) backwards, untouchable {durations.fast} linear min(var(--after, 0s), var(--longest-wait, 10s)) backwards',
    },
  },
  sweepOut: {
    value: {
      animation:
        'sweepOut 0.35s ease-in calc((0.5 + var(--way) * (var(--across) - 0.5)) * 120ms) both',
    },
  },
  glideIn: {
    value: {
      animation:
        'glideIn {durations.pick} {easings.glide} min(var(--after, 0s), var(--longest-wait, 10s)) backwards',
    },
  },
  glideRight: {
    value: {
      animation:
        'glideRight {durations.pick} {easings.glide} min(var(--after, 0s), var(--longest-wait, 10s)) backwards',
    },
  },
  signal: { value: { animation: 'signal 2.4s ease-out var(--after, 0s) infinite backwards' } },
  pulse: { value: { animation: 'pulse 3s ease-in-out {durations.flight} infinite' } },
  drift: { value: { animation: 'float var(--float-time) ease-in-out 1s infinite' } },
  sway: { value: { animation: 'tilt var(--float-time) ease-in-out infinite' } },
  adrift: {
    value: {
      animation:
        'pop {durations.pick} {easings.glide} min(var(--after, 0s), var(--longest-wait, 10s)) backwards, untouchable {durations.fast} linear min(var(--after, 0s), var(--longest-wait, 10s)) backwards, float var(--float-time) ease-in-out infinite, tilt calc(var(--float-time) * 1.4) ease-in-out infinite',
    },
  },
  clash: {
    value: {
      animation:
        'clash 0.8s ease-out var(--after, 0s) backwards, float var(--float-time) ease-in-out calc(var(--after, 0s) + 0.8s) infinite, tilt calc(var(--float-time) * 1.4) ease-in-out calc(var(--after, 0s) + 0.8s) infinite',
    },
  },
  planet: {
    value: {
      animation:
        'pop {durations.pick} {easings.glide} var(--after, 0s) backwards, untouchable {durations.fast} linear var(--after, 0s) backwards, tilt var(--float-time) ease-in-out calc(var(--after, 0s) + 1s) infinite',
    },
  },
});
