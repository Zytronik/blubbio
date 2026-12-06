const CHOICE_LABELS: Readonly<Record<string, string>> = {
  copyClean: 'Copy clean',
  clean: 'Clean',
  regular: 'Regular',
  bad: 'Bad',
  worst: 'Worst',
  v1: 'v1',
  stay: 'Stay on the board',
  drop: 'Fall, not counted',
  count: 'Fall and count',
  off: 'Off',
  once: 'Once per shot',
  infinite: 'As often as you like',
  time: 'Time',
  cleared: 'Bubbles cleared',
};

export function choiceLabel(option: string): string {
  return CHOICE_LABELS[option] ?? option;
}

// What the number inputs hand on: NaN when empty, which the checks then refuse.
export function numberOf(text: string): number {
  return text.trim() === '' ? Number.NaN : Number(text);
}
