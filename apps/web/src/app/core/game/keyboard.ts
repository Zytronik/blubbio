import type { ControlAction, Controls } from '@blubbio/shared';

export interface ActionEvent {
  action: ControlAction;
  pressed: boolean;
  time: number;
}

const FULL_SCREEN_KEY = 'F11';

function isAllowedShortcut(event: KeyboardEvent): boolean {
  return event.code === 'F12' || (event.ctrlKey && event.shiftKey && event.code === 'KeyR');
}

export function readKeyboard(
  controls: Controls,
  onAction: (event: ActionEvent) => void,
  target: EventTarget = window,
): () => void {
  const actionOf = new Map<string, ControlAction>();
  for (const [action, codes] of Object.entries(controls) as [ControlAction, string[]][]) {
    for (const code of codes) actionOf.set(code, action);
  }
  const held = new Set<string>();
  const scoped = target !== window;

  const onKey = (event: Event): void => {
    if (!(event instanceof KeyboardEvent)) return;
    if (isAllowedShortcut(event) || event.defaultPrevented) return;
    if (scoped && event.code === 'Tab') return;
    const action = actionOf.get(event.code);
    if (action === undefined && event.code === FULL_SCREEN_KEY) return;
    event.preventDefault();
    if (action === undefined) return;
    const pressed = event.type === 'keydown';
    if (pressed === held.has(event.code)) return;
    if (pressed) held.add(event.code);
    else held.delete(event.code);
    onAction({ action, pressed, time: event.timeStamp });
  };

  const releaseAll = (): void => {
    const time = performance.now();
    for (const code of held) {
      const action = actionOf.get(code);
      if (action !== undefined) onAction({ action, pressed: false, time });
    }
    held.clear();
  };
  const onVisibility = (): void => {
    if (document.hidden) releaseAll();
  };

  const leaving = scoped ? 'focusout' : 'blur';
  target.addEventListener('keydown', onKey);
  target.addEventListener('keyup', onKey);
  target.addEventListener(leaving, releaseAll);
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    target.removeEventListener('keydown', onKey);
    target.removeEventListener('keyup', onKey);
    target.removeEventListener(leaving, releaseAll);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
