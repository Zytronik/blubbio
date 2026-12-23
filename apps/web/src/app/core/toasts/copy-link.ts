import type { ToastStore } from './toast.store';

export async function copyLink(
  toasts: Pick<InstanceType<typeof ToastStore>, 'success' | 'error'>,
  url: string,
  whenCopied: string,
  otherwise = 'Select it and copy it yourself.',
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url);
    toasts.success({ icon: 'link', title: 'Link copied', text: whenCopied });
    return true;
  } catch {
    toasts.error({ title: "The link couldn't be copied", text: otherwise });
    return false;
  }
}
