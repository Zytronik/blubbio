interface Notices {
  success(text: string): void;
  error(text: string): void;
}

export async function copyText(
  toasts: Notices,
  text: string,
  messages: { copied: string; failed: string },
): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toasts.success(messages.copied);
  } catch {
    toasts.error(messages.failed);
  }
}
