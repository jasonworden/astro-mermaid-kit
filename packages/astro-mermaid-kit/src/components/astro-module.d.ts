// Lets TypeScript read `./MermaidDiagram.astro`. The component's props are `{ code: string }`.
declare module '*.astro' {
  const component: (props: { code: string }) => unknown;
  export default component;
}
