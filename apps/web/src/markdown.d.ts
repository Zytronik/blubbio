// Markdown is imported as text (`loader` in angular.json), e.g. the root CHANGELOG.md.
declare module '*.md' {
  const text: string;
  export default text;
}
