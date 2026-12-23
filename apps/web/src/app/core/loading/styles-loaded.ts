export async function stylesLoaded(): Promise<void> {
  const links = document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]');
  const loading = [...links].filter(({ sheet }) => sheet === null);
  await Promise.all(
    loading.map((link) => new Promise((resolve) => link.addEventListener('load', resolve))),
  );
}
