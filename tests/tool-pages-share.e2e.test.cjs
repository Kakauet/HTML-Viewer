const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const http = require('node:http');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { browserType } = require('./browser.cjs');

const root = path.resolve(__dirname, '..');
const port = 4179;
const baseUrl = `http://127.0.0.1:${port}/`;
let server;
let browser;

function waitForServer(url) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const poll = () => {
      const request = http.get(url, response => {
        response.resume();
        if (response.statusCode === 200) return resolve();
        retry();
      });
      request.on('error', retry);
      request.setTimeout(500, () => request.destroy());
    };
    const retry = () => {
      if (Date.now() - started > 10000) return reject(new Error('Tool/share test server unavailable'));
      setTimeout(poll, 50);
    };
    poll();
  });
}

before(async () => {
  server = spawn(process.execPath, ['scripts/local-server.cjs', String(port), 'dist', '--headers'], {
    cwd: root,
    stdio: ['ignore', 'ignore', 'pipe'],
    windowsHide: true
  });
  server.stderr.on('data', chunk => process.stderr.write(chunk));
  await Promise.race([
    waitForServer(baseUrl),
    once(server, 'exit').then(([code]) => { throw new Error(`Server exited (${code})`); })
  ]);
  browser = await browserType.launch({ headless: true });
});

after(async () => {
  await browser?.close();
  if (server && server.exitCode === null) {
    server.kill();
    await once(server, 'exit').catch(() => {});
  }
});

test('home pages stay 100vh without scroll while dedicated tool pages show app-first + info band', async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  for (const homePath of ['', 'es/', 'pt/', 'de/', 'fr/', 'it/']) {
    await page.goto(`${baseUrl}${homePath}`, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof monacoLoaded !== 'undefined' && monacoLoaded);
    const state = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      hasClass: document.body.classList.contains('has-tool-info'),
      hasBand: Boolean(document.querySelector('.tool-info-band')),
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
      hreflangs: Array.from(document.querySelectorAll('link[rel="alternate"][hreflang]')).map(el => el.getAttribute('hreflang')).sort(),
      langOptions: Array.from(document.querySelectorAll('#lang-select option')).map(el => el.dataset.lang),
      selectedLang: document.querySelector('#lang-select')?.selectedOptions?.[0]?.dataset?.lang || '',
      examplesOpen: Boolean(document.querySelector('.sidebar-examples-menu')?.hasAttribute('open')),
      exampleLinks: document.querySelectorAll('.sidebar-examples-list a.sidebar-example-item').length,
      hasSampleBtn: Boolean(document.querySelector('.sidebar-examples-list #btn-sample')),
      hasLegacyTools: Boolean(document.querySelector('.sidebar-tools-list')),
      brandTag: document.querySelector('.brand-section .brand-title')?.tagName
    }));
    assert.equal(state.hasClass, false);
    assert.equal(state.hasBand, false);
    assert.ok(state.scrollHeight <= state.innerHeight);
    assert.ok(state.canonical?.startsWith('https://instantviewer.online/'));
    assert.deepEqual(state.hreflangs, ['de', 'en', 'es', 'fr', 'it', 'pt', 'x-default']);
    assert.deepEqual(state.langOptions, ['en', 'es', 'pt', 'de', 'fr', 'it']);
    assert.equal(state.selectedLang, state.lang);
    assert.equal(state.examplesOpen, false);
    assert.equal(state.exampleLinks, 4);
    assert.equal(state.hasSampleBtn, true);
    assert.equal(state.hasLegacyTools, false);
    assert.equal(state.brandTag, 'DIV');

    await page.click('.sidebar-examples-summary');
    const opened = await page.evaluate(() => {
      const menu = document.querySelector('.sidebar-examples-menu');
      const sidebar = document.querySelector('.sidebar');
      return {
        open: Boolean(menu?.hasAttribute('open')),
        sampleVisible: Boolean(document.querySelector('#btn-sample')?.offsetParent),
        overflowX: sidebar ? sidebar.scrollWidth > sidebar.clientWidth : true
      };
    });
    assert.equal(opened.open, true);
    assert.equal(opened.sampleVisible, true);
    assert.equal(opened.overflowX, false);
  }

  const routes = [
    { path: 'multi-file-html-editor/', lang: 'en', preset: 'multi-file', mode: 'split', expectedText: 'Quick Sprint Checklist' },
    { path: 'es/editor-html-css-js/', lang: 'es', preset: 'multi-file', mode: 'split', expectedText: 'Planificador rápido de tareas' },
    { path: 'pt/editor-html-css-js/', lang: 'pt', preset: 'multi-file', mode: 'split', expectedText: 'Lista rápida de tarefas' },
    { path: 'de/html-css-js-editor/', lang: 'de', preset: 'multi-file', mode: 'split', expectedText: 'Schnelle Sprint-Checkliste' },
    { path: 'fr/editeur-html-css-js/', lang: 'fr', preset: 'multi-file', mode: 'split', expectedText: 'Liste de tâches rapide' },
    { path: 'it/editor-html-css-js/', lang: 'it', preset: 'multi-file', mode: 'split', expectedText: 'Checklist rapida del progetto' },
    { path: 'html-zip-viewer/', lang: 'en', preset: 'zip-viewer', mode: 'split', expectedText: 'Multi-file static bundle' },
    { path: 'es/visor-zip-html/', lang: 'es', preset: 'zip-viewer', mode: 'split', expectedText: 'Mini web estática lista para ZIP' },
    { path: 'pt/visualizador-zip-html/', lang: 'pt', preset: 'zip-viewer', mode: 'split', expectedText: 'Mini site estático pronto para ZIP' },
    { path: 'de/html-zip-viewer/', lang: 'de', preset: 'zip-viewer', mode: 'split', expectedText: 'Statisches Multi-Datei-Paket' },
    { path: 'fr/visionneuse-zip-html/', lang: 'fr', preset: 'zip-viewer', mode: 'split', expectedText: 'Site statique prêt pour ZIP' },
    { path: 'it/visualizzatore-zip-html/', lang: 'it', preset: 'zip-viewer', mode: 'split', expectedText: 'Sito statico multi-file per ZIP' },
    { path: 'html-email-preview/', lang: 'en', preset: 'email-preview', mode: 'unified', expectedText: 'Northwind Studio' },
    { path: 'es/previsualizar-email-html/', lang: 'es', preset: 'email-preview', mode: 'unified', expectedText: 'Pago confirmado' },
    { path: 'pt/visualizar-email-html/', lang: 'pt', preset: 'email-preview', mode: 'unified', expectedText: 'Pagamento confirmado' },
    { path: 'de/html-email-vorschau/', lang: 'de', preset: 'email-preview', mode: 'unified', expectedText: 'Zahlung bestätigt' },
    { path: 'fr/apercu-email-html/', lang: 'fr', preset: 'email-preview', mode: 'unified', expectedText: 'Paiement confirmé' },
    { path: 'it/anteprima-email-html/', lang: 'it', preset: 'email-preview', mode: 'unified', expectedText: 'Pagamento confermato' },
    { path: 'preview-ai-html/', lang: 'en', preset: 'ai-html', mode: 'unified', expectedText: 'Interactive Pricing Component' },
    { path: 'es/previsualizar-html-ia/', lang: 'es', preset: 'ai-html', mode: 'unified', expectedText: 'Selector interactivo de planes' },
    { path: 'pt/visualizar-html-ia/', lang: 'pt', preset: 'ai-html', mode: 'unified', expectedText: 'Seletor interativo de planos' },
    { path: 'de/ki-html-vorschau/', lang: 'de', preset: 'ai-html', mode: 'unified', expectedText: 'Interaktive Preisauswahl' },
    { path: 'fr/apercu-html-ia/', lang: 'fr', preset: 'ai-html', mode: 'unified', expectedText: 'Sélecteur interactif de formules' },
    { path: 'it/anteprima-html-ia/', lang: 'it', preset: 'ai-html', mode: 'unified', expectedText: 'Selettore interattivo dei piani' }
  ];

  for (const route of routes) {
    await page.goto(`${baseUrl}${route.path}`, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof monacoLoaded !== 'undefined' && monacoLoaded);
    const frame = page.frameLocator('#preview-iframe');
    await frame.locator('body').filter({ hasText: route.expectedText }).waitFor({ timeout: 10000 });

    const info = await page.evaluate(() => {
      const appRect = document.getElementById('editor').getBoundingClientRect();
      const bandRect = document.querySelector('.tool-info-band').getBoundingClientRect();
      const jsonLd = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
      const hreflangs = {};
      document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(el => {
        hreflangs[el.getAttribute('hreflang')] = el.getAttribute('href');
      });
      return {
        lang: document.documentElement.lang,
        preset: document.documentElement.dataset.preset,
        mode: editorMode,
        hasClass: document.body.classList.contains('has-tool-info'),
        appHeight: Math.round(appRect.height),
        innerHeight: window.innerHeight,
        bandTop: Math.round(bandRect.top),
        cards: document.querySelectorAll('.tool-benefit-card').length,
        faqs: document.querySelectorAll('.tool-faq-item').length,
        types: jsonLd['@graph'].map(item => item['@type']).sort(),
        jsonLdLangs: jsonLd['@graph'].map(item => item.inLanguage),
        hreflangs,
        examplesOpen: Boolean(document.querySelector('.sidebar-examples-menu')?.hasAttribute('open')),
        activeSidebarLinks: document.querySelectorAll('.sidebar-examples-list a.sidebar-example-item.active[aria-current="page"]').length,
        brandHomeHref: document.querySelector('.brand-section a.brand-title')?.getAttribute('href') || '',
        mobileHomeHref: document.querySelector('.mobile-header a.mobile-brand')?.getAttribute('href') || ''
      };
    });

    assert.equal(info.lang, route.lang);
    assert.equal(info.preset, route.preset);
    assert.equal(info.mode, route.mode);
    assert.equal(info.hasClass, true);
    assert.ok(Math.abs(info.appHeight - info.innerHeight) <= 1);
    assert.ok(info.bandTop >= info.innerHeight - 1);
    assert.equal(info.cards, 3);
    assert.ok(info.faqs >= 3 && info.faqs <= 4);
    assert.deepEqual(info.types, ['FAQPage', 'WebApplication']);
    assert.deepEqual(info.jsonLdLangs, [route.lang, route.lang]);
    assert.deepEqual(Object.keys(info.hreflangs).sort(), ['de', 'en', 'es', 'fr', 'it', 'pt', 'x-default']);
    assert.equal(info.hreflangs[route.lang], `https://instantviewer.online/${route.path}`);
    assert.equal(info.examplesOpen, false);
    assert.equal(info.activeSidebarLinks, 1);
    const expectedHomeHref = route.lang === 'en' ? '../' : `../../${route.lang}/`;
    assert.equal(info.brandHomeHref, expectedHomeHref);
    assert.equal(info.mobileHomeHref, expectedHomeHref);
  }

  // Cross-language navigation via #lang-select preserves the equivalent tool page
  await page.goto(`${baseUrl}es/visor-zip-html/`, { waitUntil: 'load' });
  const zipLangExpectations = [
    { code: 'pt', expectedPath: '/pt/visualizador-zip-html/' },
    { code: 'de', expectedPath: '/de/html-zip-viewer/' },
    { code: 'fr', expectedPath: '/fr/visionneuse-zip-html/' },
    { code: 'it', expectedPath: '/it/visualizzatore-zip-html/' },
    { code: 'en', expectedPath: '/html-zip-viewer/' }
  ];
  for (const target of zipLangExpectations) {
    const optionValue = await page.locator(`#lang-select option[data-lang="${target.code}"]`).getAttribute('value');
    assert.ok(optionValue, `Missing option for ${target.code}`);
    await Promise.all([
      page.waitForURL(url => new URL(url).pathname === target.expectedPath),
      page.selectOption('#lang-select', optionValue)
    ]);
    assert.equal(await page.locator('html').getAttribute('lang'), target.code);
    assert.equal(await page.locator('html').getAttribute('data-preset'), 'zip-viewer');
  }

  assert.deepEqual(errors, []);
  await context.close();
});

test('share button compresses Simple & Files projects into #p= URLs, restores them and enforces limits', async () => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    permissions: ['clipboard-read', 'clipboard-write']
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto(baseUrl, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof monacoLoaded !== 'undefined' && monacoLoaded);

  // 1. Simple mode share + restore (overriding any local recovery snapshot)
  const simpleHtml = '<!doctype html><html><body><h1 id="shared">SHARED_SIMPLE</h1></body></html>';
  await page.evaluate(val => editor.setValue(val), simpleHtml);
  await page.waitForTimeout(450); // let recovery save run so we prove #p= beats recovery
  await page.click('#btn-share');
  await page.locator('.toast.success').last().waitFor();
  const simpleUrl = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(simpleUrl.includes('#p='));

  await page.evaluate(() => editor.setValue('<h1>STALE_LOCAL_WORK</h1>'));
  await page.waitForTimeout(450);

  const page2 = await context.newPage();
  await page2.goto(simpleUrl, { waitUntil: 'load' });
  await page2.waitForFunction(() => typeof monacoLoaded !== 'undefined' && monacoLoaded);
  await page2.frameLocator('#preview-iframe').locator('#shared').filter({ hasText: 'SHARED_SIMPLE' }).waitFor({ timeout: 10000 });
  await page2.waitForTimeout(400);
  assert.equal(await page2.evaluate(() => editor.getValue()), simpleHtml);

  // 2. Files mode share + restore
  await page.evaluate(() => {
    loadProjectFiles([
      createTextFileRecord('shared-app/index.html', '<!doctype html><html><head><link rel="stylesheet" href="app.css"></head><body><h1 id="multi">SHARED_FILES</h1><script src="app.js"></script></body></html>'),
      createTextFileRecord('shared-app/app.css', '#multi { color: rgb(12, 34, 56); }'),
      createTextFileRecord('shared-app/app.js', 'window.sharedJsLoaded = true;')
    ], '', 'shared-app');
  });
  await page.frameLocator('#preview-iframe').locator('#multi').waitFor({ timeout: 10000 });
  await page.evaluate(() => navigator.clipboard.writeText(''));
  await page.click('#btn-share');
  await page.waitForFunction(async () => (await navigator.clipboard.readText()).includes('#p='));
  const filesUrl = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(filesUrl.includes('#p='));

  const page3 = await context.newPage();
  await page3.goto(filesUrl, { waitUntil: 'load' });
  await page3.waitForFunction(() => typeof monacoLoaded !== 'undefined' && monacoLoaded);
  await page3.frameLocator('#preview-iframe').locator('#multi').filter({ hasText: 'SHARED_FILES' }).waitFor({ timeout: 10000 });
  assert.equal(await page3.evaluate(() => editorMode), 'split');
  assert.equal(await page3.frameLocator('#preview-iframe').locator('#multi').evaluate(el => getComputedStyle(el).color), 'rgb(12, 34, 56)');
  assert.equal(await page3.frameLocator('#preview-iframe').locator('body').evaluate(() => window.sharedJsLoaded), true);

  // 3. Heavy binary refusal
  await page.evaluate(() => {
    const bigBlob = new Blob([new Uint8Array(6000)], { type: 'image/png' });
    loadProjectFiles([
      createTextFileRecord('bin-app/index.html', '<h1>BIN</h1>'),
      createBinaryFileRecord('bin-app/photo.png', bigBlob, { mimeType: 'image/png', size: 6000 })
    ], '', 'bin-app');
  });
  await page.click('#btn-share');
  const binToast = await page.locator('.toast.error').last().textContent();
  assert.match(binToast, /Export ZIP/i);

  // 4. Oversized incompressible text refusal (> 24,000 chars)
  await page.evaluate(() => {
    const arr = new Uint8Array(26000);
    for (let i = 0; i < arr.length; i += 1) {
      arr[i] = 65 + ((i * 73 + (i >> 3) * 19 + (i * i)) % 26);
    }
    const randomText = Array.from(arr, code => String.fromCharCode(code)).join('');
    loadProjectFiles([
      createTextFileRecord('huge-app/index.html', `<pre>${randomText}</pre>`)
    ], '', 'huge-app');
  });
  await page.click('#btn-share');
  const sizeToast = await page.locator('.toast.error').last().textContent();
  assert.match(sizeToast, /Export ZIP/i);

  assert.deepEqual(errors, []);
  await context.close();
});
