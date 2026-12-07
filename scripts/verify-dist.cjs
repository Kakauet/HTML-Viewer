const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const list = directory => fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
  const full = path.join(directory, entry.name);
  return entry.isDirectory() ? list(full) : [full];
});
const configuredMount = (process.env.BASE_PATH || '').replace(/\/$/, '');
const umamiScript = 'https://cloud.umami.is/script.js';
const homePages = [
  'index.html',
  'es/index.html',
  'pt/index.html',
  'de/index.html',
  'fr/index.html',
  'it/index.html'
];
const toolPages = [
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

async function verify(browser, mount, fullCheck, headers, port) {
  const origin = `http://127.0.0.1:${port}`;
  const base = `${origin}${mount}/`;
  const server = spawn(process.execPath, ['scripts/local-server.cjs', String(port), 'dist', `--base-path=${mount}`, ...(headers ? ['--headers'] : [])], {
    cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'inherit']
  });
  let context;
  try {
    await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(() => { throw new Error('Distribution server failed'); })
    ]);
    context = await browser.newContext();
    await context.route(umamiScript, route => route.fulfill({
      contentType: 'application/javascript',
      body: 'window.umamiEvents = []; window.umami = { track: (...args) => window.umamiEvents.push(args) };'
    }));
    const page = await context.newPage();
    const errors = [], missing = [], requests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => requests.push(request.url()));
    page.on('response', response => {
      if (response.url().startsWith(origin) && response.status() >= 400) missing.push(response.url());
    });
    const checked = new Set();
    for (const relative of [...homePages, ...toolPages, ...(fullCheck ? ['404.html'] : [])]) {
      const response = await page.goto(`${base}${relative}`, { waitUntil: 'load' });
      assert.equal(response.status(), 200, relative);
      assert.equal(await page.locator(`head script[src="${umamiScript}"]`).count(), Number(relative !== '404.html'), relative);
      const references = await page.locator('[src], [href]').evaluateAll(nodes => nodes.flatMap(node => {
        return ['src', 'href'].map(attr => node.getAttribute(attr)).filter(Boolean)
          .filter(value => !value.startsWith('#')).map(value => {
            try { return new URL(value, document.baseURI).href; } catch { return ''; }
          });
      }));
      for (const url of references.filter(url => url.startsWith(`${origin}/`))) {
        assert.ok(url.startsWith(base), `Resource escaped deployment path: ${url}`);
        if (checked.has(url)) continue;
        checked.add(url);
        const resource = await context.request.get(url);
        assert.equal(resource.ok(), true, `Missing published link/asset: ${url}`);
      }
      if (homePages.includes(relative)) {
        const homeLayout = await page.evaluate(() => ({
          hasToolClass: document.body.classList.contains('has-tool-info'),
          hasBand: Boolean(document.querySelector('.tool-info-band')),
          scrollHeight: document.documentElement.scrollHeight,
          innerHeight: window.innerHeight
        }));
        assert.equal(homeLayout.hasToolClass, false, `${relative} must not have has-tool-info`);
        assert.equal(homeLayout.hasBand, false, `${relative} must not have .tool-info-band`);
        assert.ok(homeLayout.scrollHeight <= homeLayout.innerHeight, `${relative} must remain 100vh without vertical scroll`);
      } else if (toolPages.includes(relative)) {
        await page.waitForFunction(() => typeof monacoLoaded !== 'undefined' && monacoLoaded);
        const toolLayout = await page.evaluate(() => {
          const app = document.getElementById('editor')?.getBoundingClientRect();
          const band = document.querySelector('.tool-info-band')?.getBoundingClientRect();
          return {
            hasToolClass: document.body.classList.contains('has-tool-info'),
            preset: document.documentElement.dataset.preset || '',
            appHeight: app ? Math.round(app.height) : 0,
            innerHeight: window.innerHeight,
            bandTop: band ? Math.round(band.top) : 0,
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth
          };
        });
        assert.equal(toolLayout.hasToolClass, true, `${relative} missing has-tool-info`);
        assert.ok(toolLayout.preset.length > 0, `${relative} missing data-preset`);
        assert.ok(Math.abs(toolLayout.appHeight - toolLayout.innerHeight) <= 1, `${relative} .app-container must be 100dvh`);
        assert.ok(toolLayout.bandTop >= toolLayout.innerHeight - 1, `${relative} .tool-info-band must sit below 100dvh`);
        assert.ok(toolLayout.scrollWidth <= toolLayout.innerWidth, `${relative} horizontal overflow`);
      }
    }
    assert.equal(requests.some(url => /^https?:/.test(url) && !url.startsWith(origin) && url !== umamiScript), false, 'Editor startup contacted an unexpected external service');

    for (const lang of ['en', 'es']) {
      await page.goto(lang === 'en' ? base : `${base}es/`, { waitUntil: 'load' });
      await page.waitForFunction(() => typeof monacoLoaded !== 'undefined' && monacoLoaded);
      await page.locator('[data-viewport="tablet"]').click();
      assert.deepEqual(await page.evaluate(() => window.umamiEvents), [], 'Local interactions must stay out of analytics');
      await page.locator('[data-viewport="desktop"]').click();
      // Exercise the workers built from upstream ESM in the published tree.
      if (lang === 'en') {
        const ready = await page.evaluate(async () => {
          const ready = [];
          for (const label of ['editorWorkerService', 'html', 'css', 'json', 'typescript']) {
            const worker = await MonacoEnvironment.getWorker('', label);
            try {
              await new Promise((resolve, reject) => {
                const timer = setTimeout(() => reject(new Error(`Worker timed out: ${label}`)), 15000);
                worker.onmessage = event => {
                  if (event.data?.type === 'html-viewer-worker-ready') { clearTimeout(timer); resolve(); }
                };
                worker.onerror = event => { clearTimeout(timer); reject(new Error(`${label}: ${event.message}`)); };
              });
              ready.push(label);
            } finally { worker.terminate(); }
          }
          return ready;
        });
        assert.equal(ready.length, 5, 'Monaco workers failed to load');
      }
      const frame = page.frameLocator('#preview-iframe');
      async function upload(marker) {
        await page.locator('#file-input').setInputFiles({
          name: 'same.html', mimeType: 'text/html',
          buffer: Buffer.from(`<!doctype html><html><body><h1 id="published-marker">${marker}</h1><script>window.publishedScriptWorks=true</script></body></html>`)
        });
        await frame.locator('#published-marker').filter({ hasText: marker }).waitFor();
        assert.equal(await frame.locator('body').evaluate(() => window.publishedScriptWorks), true);
      }
      await upload('A'); await upload('B');
      await page.locator('#btn-undo').click();
      await frame.locator('#published-marker').filter({ hasText: 'A' }).waitFor();
      await page.locator('#btn-redo').click();
      await frame.locator('#published-marker').filter({ hasText: 'B' }).waitFor();
      await page.locator('#btn-mode-split').click();
      // Project pages show their published URL, served by the worker under the editor's origin.
      await page.waitForFunction(() => { try { return Boolean(document.querySelector('#preview-iframe').contentWindow.__htmlViewerPreview); } catch { return false; } });
      await frame.locator('#published-marker').filter({ hasText: 'B' }).waitFor();
      assert.equal(await page.evaluate(() => navigator.serviceWorker.controller), null, 'Project worker controlled the editor');

      const zipBuffer = await page.evaluate(async () => {
        const Zip = await ensureJSZip();
        const zip = new Zip();
        zip.file('index.html', '<!doctype html><html><head><link rel="stylesheet" href="/assets/site.css"></head><body><h1 id="published-marker">ZIP_OK</h1><a id="next-page" href="/pages/next.html">Next</a><script src="/assets/app.js"></script></body></html>');
        zip.file('assets/site.css', '#published-marker { color: rgb(1, 2, 3); }');
        zip.file('assets/app.js', 'window.projectScriptWorks = true;');
        zip.file('pages/next.html', '<!doctype html><h1 id="next-marker">NEXT_OK</h1>');
        return Array.from(await zip.generateAsync({ type: 'uint8array' }));
      });
      await page.locator('#file-input').setInputFiles({ name: 'project.zip', mimeType: 'application/zip', buffer: Buffer.from(zipBuffer) });
      await frame.locator('#published-marker').filter({ hasText: 'ZIP_OK' }).waitFor();
      assert.equal(await frame.locator('body').evaluate(() => window.projectScriptWorks), true);
      assert.equal(await frame.locator('#published-marker').evaluate(node => getComputedStyle(node).color), 'rgb(1, 2, 3)');
      await frame.locator('#next-page').click();
      await frame.locator('#next-marker').waitFor();

      await page.locator('#btn-about').click();
      assert.equal(await page.locator('#about-panel').getAttribute('aria-hidden'), 'false');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('#about-panel').getAttribute('aria-hidden'), 'true');
      await page.setViewportSize({ width: 390, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Mobile overflow');
      await page.setViewportSize({ width: 1280, height: 720 });
      const targetLang = lang === 'en' ? 'es' : 'en';
      await page.locator('#lang-select').evaluate((select, code) => {
        const opt = Array.from(select.options).find(o => o.dataset.lang === code);
        if (!opt) throw new Error(`Missing language option: ${code}`);
        select.value = opt.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }, targetLang);
      await page.waitForURL(url => new URL(url).pathname.includes(targetLang === 'es' ? '/es/' : '/'));
      assert.equal(await page.locator('html').getAttribute('lang'), targetLang);
    }
    assert.deepEqual(missing, [], 'Missing local runtime assets');
    assert.deepEqual(errors, [], 'JavaScript errors in published site');
    console.log(`dist verified at ${mount || '/'} ${headers ? 'with hosting headers' : 'without custom headers'}: EN/ES, Monaco, HTML/ZIP, undo/redo, project SW, CSS/JS, navigation, help and mobile.`);
  } finally {
    await context?.close();
    if (server.exitCode === null) { server.kill(); await once(server, 'exit'); }
  }
}

(async () => {
  const files = list(dist);
  for (const item of ['src', 'tests', 'scripts', 'node_modules', '.git', 'vendor', 'public', 'about', 'guides', 'legal', 'es/guias', 'docs', '.claude', '.codex']) {
    assert.equal(fs.existsSync(path.join(dist, item)), false, `Extra content in dist: ${item}`);
  }
  assert.ok(fs.existsSync(path.join(dist, '.nojekyll')));
  for (const notice of ['LICENSE', 'THIRD-PARTY-NOTICES.md', 'assets/licenses/Lucide.txt', 'assets/licenses/JSZip.txt', 'assets/licenses/Pako.txt', 'assets/licenses/Pako-zlib.txt']) {
    assert.ok(fs.statSync(path.join(dist, notice)).size > 0, `Missing license: ${notice}`);
  }
  assert.ok(fs.existsSync(path.join(dist, 'robots.txt')));
  assert.ok(fs.existsSync(path.join(dist, 'sitemap.xml')));
  assert.deepEqual(
    files.filter(file => file.endsWith('.html')).map(file => path.relative(dist, file).split(path.sep).join('/')).sort(),
    ['404.html', ...homePages, 'preview-bridge.html', 'preview.html', ...toolPages].sort()
  );
  const browser = await chromium.launch({ headless: true });
  try {
    await verify(browser, configuredMount, true, true, 4186);
    await verify(browser, configuredMount === '/HTML-Viewer' ? '/nested/repository' : '/HTML-Viewer', false, false, 4187);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
