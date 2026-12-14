// Font files imported by src/core/font.ts: esbuild (scripts/lib/bundle.ts) turns them into data: URLs
declare module '*.woff2' {
  const url: string;
  export default url;
}
