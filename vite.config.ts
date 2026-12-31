import { defineConfig, type Plugin } from 'vite';

// CSP chỉ gắn vào bản build: dev server của Vite cần script nội tuyến để HMR.
const csp: Plugin = {
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: () => [{
    tag: 'meta',
    injectTo: 'head-prepend',
    attrs: {
      'http-equiv': 'Content-Security-Policy',
      content: "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'",
    },
  }],
};

// Mạng xã hội cần địa chỉ tuyệt đối cho ảnh xem trước: SITE_URL=https://ten-mien.vn npm run build
const site = process.env.SITE_URL?.replace(/\/+$/, '');
const social: Plugin = {
  name: 'social-url',
  buildStart() { if (!site) this.warn('Chưa đặt SITE_URL: ảnh xem trước có thể không hiện khi gửi qua Zalo, Messenger.'); },
  transformIndexHtml: (html) => (site ? html.replace('content="./og.jpg"', `content="${site}/og.jpg">\n  <meta property="og:url" content="${site}/"`) : html),
};

export default defineConfig({
  base: './',
  plugins: [csp, social],

  build: { target: 'es2022', cssTarget: ['safari14', 'chrome87'], assetsInlineLimit: 0, modulePreload: { polyfill: false } },
});
