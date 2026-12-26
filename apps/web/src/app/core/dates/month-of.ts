export function monthOf(time: string): string {
  return new Date(time).toLocaleDateString('en', { month: 'long', year: 'numeric' });
}
