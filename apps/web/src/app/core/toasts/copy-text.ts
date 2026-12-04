interface Notices {
  success(text: string): void;
  error(text: string): void;
}

// Copies to the clipboard and says whether it worked: browsers may refuse.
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
