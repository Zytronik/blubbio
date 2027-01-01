import { applicationConfig } from '@storybook/angular-vite';
import {
  DESKTOP_SYSTEM,
  type DesktopSystem,
  MAYBE_A_COMPUTER,
} from '../app/core/desktop/desktop-app';
import { storyApp } from './story-app';

interface OnAComputer extends NonNullable<Parameters<typeof storyApp>[0]> {
  maybeAComputer?: boolean;
}

export const onAComputer = (
  system: DesktopSystem | null,
  { maybeAComputer = false, ...app }: OnAComputer = {},
): ReturnType<typeof applicationConfig>[] => [
  applicationConfig({
    providers: [
      { provide: DESKTOP_SYSTEM, useValue: system },
      { provide: MAYBE_A_COMPUTER, useValue: maybeAComputer },
    ],
  }),
  storyApp(app),
];
