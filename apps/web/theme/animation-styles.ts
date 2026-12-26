import { defineAnimationStyles } from '@pandacss/dev';

export const animationStyles = defineAnimationStyles({
  rise: {
    value: { animation: 'rise {durations.pick} {easings.glide} var(--after, 0s) backwards' },
  },
  ascend: {
    value: { animation: 'ascend {durations.flight} {easings.glide} var(--after, 0s) backwards' },
  },
  pop: { value: { animation: 'pop {durations.pick} {easings.glide} var(--after, 0s) backwards' } },
  glideIn: {
    value: { animation: 'glideIn {durations.pick} {easings.glide} var(--after, 0s) backwards' },
  },
  glideRight: {
    value: { animation: 'glideRight {durations.pick} {easings.glide} var(--after, 0s) backwards' },
  },
  pulse: { value: { animation: 'pulse 3s ease-in-out {durations.flight} infinite' } },
  drift: { value: { animation: 'float var(--float-time) ease-in-out 1s infinite' } },
  adrift: {
    value: {
      animation:
        'pop {durations.pick} {easings.glide} var(--after, 0s) backwards, float var(--float-time) ease-in-out infinite, tilt calc(var(--float-time) * 1.4) ease-in-out infinite',
    },
  },
  planet: {
    value: {
      animation:
        'pop {durations.pick} {easings.glide} var(--after, 0s) backwards, tilt var(--float-time) ease-in-out calc(var(--after, 0s) + 1s) infinite',
    },
  },
});
