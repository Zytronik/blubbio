export function holdMidway(element: Element): void {
  const running = element.getAnimations({ subtree: true }).filter(isEntrance);
  for (const entrance of running) entrance.commitStyles();
  for (const entrance of running) entrance.cancel();
}

export function isEndless(animation: Animation): boolean {
  return animation.effect?.getComputedTiming().endTime === Infinity;
}

function isEntrance(animation: Animation): boolean {
  const { effect } = animation;
  return (
    animation instanceof CSSAnimation &&
    effect instanceof KeyframeEffect &&
    !effect.pseudoElement &&
    !!effect.target?.checkVisibility() &&
    !isEndless(animation)
  );
}
