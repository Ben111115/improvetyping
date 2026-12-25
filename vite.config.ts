import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Production pages get a strict Content Security Policy: everything comes from
// the same origin and nothing is sent anywhere. Dev is left alone because
// Vite injects inline styles for hot reload.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

function securityHeaders(): Plugin {
  return {
    name: 'security-headers',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head' },
    ],
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Relative asset paths, so the build works under any sub-path such as GitHub Pages.
  base: './',
  plugins: [react(), securityHeaders()],
})
