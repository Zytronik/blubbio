import type { ControlAction, Controls } from '@blubbio/shared';

/** A key bound to an action went down or up, at `time` on the `performance.now()` clock */
export interface ActionEvent {
  action: ControlAction;
  pressed: boolean;
  time: number;
}

/**
 * Turns key presses into actions and knows nothing about the game. Auto-repeat is ignored, and
 * losing focus releases every key: its keyup would never arrive. Returns a function that stops it.
 */
export function readKeyboard(
  controls: Controls,
  onAction: (event: ActionEvent) => void,
): () => void {
  const actionOf = new Map<string, ControlAction>();
  for (const [action, codes] of Object.entries(controls) as [ControlAction, string[]][]) {
    for (const code of codes) actionOf.set(code, action);
  }
  const held = new Set<string>();

  const onKey = (event: KeyboardEvent): void => {
    const action = actionOf.get(event.code);
    if (action === undefined) return;
    // Space, arrows and Ctrl would scroll the page or trigger browser shortcuts.
    event.preventDefault();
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

  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
    window.removeEventListener('blur', releaseAll);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
