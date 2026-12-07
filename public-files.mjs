// Explicit publication boundary: never ship source, tests, tools or local data.
export const publicDirectories = ['assets'];
export const homePages = [
  'index.html',
  'es/index.html',
  'pt/index.html',
  'de/index.html',
  'fr/index.html',
  'it/index.html'
];
export const toolPages = [
  'multi-file-html-editor/index.html',
  'es/editor-html-css-js/index.html',
  'pt/editor-html-css-js/index.html',
  'de/html-css-js-editor/index.html',
  'fr/editeur-html-css-js/index.html',
  'it/editor-html-css-js/index.html',
  'html-zip-viewer/index.html',
  'es/visor-zip-html/index.html',
  'pt/visualizador-zip-html/index.html',
  'de/html-zip-viewer/index.html',
  'fr/visionneuse-zip-html/index.html',
  'it/visualizzatore-zip-html/index.html',
  'html-email-preview/index.html',
  'es/previsualizar-email-html/index.html',
  'pt/visualizar-email-html/index.html',
  'de/html-email-vorschau/index.html',
  'fr/apercu-email-html/index.html',
  'it/anteprima-email-html/index.html',
  'preview-ai-html/index.html',
  'es/previsualizar-html-ia/index.html',
  'pt/visualizar-html-ia/index.html',
  'de/ki-html-vorschau/index.html',
  'fr/apercu-html-ia/index.html',
  'it/anteprima-html-ia/index.html'
];
export const publicPages = [...homePages, '404.html', 'preview.html', ...toolPages];
export const publicSocialImage = {
  source: 'docs/screenshots/files-mode.png',
  destination: 'assets/social-preview.png'
};
export const publicFiles = [
  ...homePages, '404.html', 'preview.html', 'preview-bridge.html', '_headers', 'app.bundle.js', 'preview-sw.js',
  ...toolPages,
  'robots.txt', 'sitemap.xml',
  'styles.min.css', 'lucide.min.js', 'jszip.min.js', 'LICENSE', 'THIRD-PARTY-NOTICES.md',
  'apple-touch-icon.png', 'favicon.ico', 'favicon-16x16.png',
  'favicon-32x32.png', 'favicon-48x48.png', 'favicon-96x96.png',
  'favicon-144x144.png', 'favicon-192x192.png',
  'logo.png'
];
