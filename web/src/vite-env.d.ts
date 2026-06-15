// Vite client typings for the `?raw` import suffix used by screen-legal.ts
// to inline markdown source at build time. Vite ships this declaration
// when run via the dev server / build, but plain `tsc` does not pick it
// up, so we re-declare it here to keep `tsc --noEmit` happy.
declare module '*?raw' {
  const content: string;
  export default content;
}
