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
  drift: { value: { animation: 'float var(--float-time) ease-in-out 1s infinite' } },
  planet: {
    value: {
      animation:
        'pop {durations.pick} {easings.glide} var(--after, 0s) backwards, tilt var(--float-time) ease-in-out calc(var(--after, 0s) + 1s) infinite',
    },
  },
});
