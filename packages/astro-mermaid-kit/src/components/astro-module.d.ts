// Lets TypeScript read the `.astro` components. Astro checks their props itself.
declare module '*.astro' {
  const component: (props: Record<string, unknown>) => unknown;
  export default component;
}
