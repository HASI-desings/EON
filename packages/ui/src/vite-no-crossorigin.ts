import type { Plugin } from 'vite'
/** Vite adds `crossorigin` to module scripts/styles. Under file:// (Electron) that makes Chromium
 *  treat them as CORS requests, which fail → blank white window. Strip it from the built HTML. */
export const noCrossorigin = (): Plugin => ({
  name: 'eon-no-crossorigin', enforce: 'post',
  transformIndexHtml: (html) => html.replace(/\s+crossorigin(=("[^"]*"|'[^']*'))?/g, ''),
})
