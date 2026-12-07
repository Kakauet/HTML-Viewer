const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const http = require('node:http');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { browserType } = require('./browser.cjs');

const root = path.resolve(__dirname, '..');
const port = 4181;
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
      if (Date.now() - started > 10000) return reject(new Error('GitHub import test server unavailable'));
      setTimeout(poll, 50);
    };
    poll();
  });
}

async function setupMockGitHubRoutes(context, mockRepos) {
  await context.route(/^https:\/\/api\.github\.com\/.*/, async route => {
    const url = new URL(route.request().url());
    const repoMatch = url.pathname.match(/^\/repos\/([^/]+)\/([^/]+)$/);
    if (repoMatch) {
      const key = `${decodeURIComponent(repoMatch[1])}/${decodeURIComponent(repoMatch[2])}`;
      const repo = mockRepos[key];
      if (!repo) {
        return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ message: 'Not Found' }) });
      }
      if (repo.rateLimit) {
        return route.fulfill({
          status: 403,
          headers: { 'x-ratelimit-remaining': '0' },
          contentType: 'application/json',
          body: JSON.stringify({ message: 'API rate limit exceeded' })
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ default_branch: repo.defaultBranch || 'main' })
      });
    }

    const treeMatch = url.pathname.match(/^\/repos\/([^/]+)\/([^/]+)\/git\/trees\/(.+)$/);
    if (treeMatch) {
      const key = `${decodeURIComponent(treeMatch[1])}/${decodeURIComponent(treeMatch[2])}`;
      const branch = decodeURIComponent(treeMatch[3]);
      const repo = mockRepos[key];
      if (!repo) {
        return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ message: 'Not Found' }) });
      }
      if (repo.rateLimit) {
        return route.fulfill({
          status: 403,
          headers: { 'x-ratelimit-remaining': '0' },
          contentType: 'application/json',
          body: JSON.stringify({ message: 'API rate limit exceeded' })
        });
      }
      const branchFiles = repo.branches?.[branch];
      if (!branchFiles) {
        return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ message: 'Not Found' }) });
      }
      const tree = Object.entries(branchFiles).map(([filePath, content]) => ({
        path: filePath,
        type: 'blob',
        size: Buffer.byteLength(content)
      }));
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ truncated: false, tree })
      });
    }

    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });

  await context.route(/^https:\/\/raw\.githubusercontent\.com\/.*/, async route => {
    const url = new URL(route.request().url());
    const parts = url.pathname.replace(/^\/+/, '').split('/');
    const [owner, repoName, branch, ...rest] = parts.map(decodeURIComponent);
    const key = `${owner}/${repoName}`;
    const filePath = rest.join('/');
    const content = mockRepos[key]?.branches?.[branch]?.[filePath];
    if (typeof content !== 'string') {
      return route.fulfill({ status: 404, body: 'Not Found' });
    }
    return route.fulfill({ status: 200, contentType: 'text/plain; charset=utf-8', body: content });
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

test('parseGitHubRepoSpec parses short specs, branches, subdirs, full URLs and rejects invalid values', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });

  const results = await page.evaluate(() => ({
    simple: parseGitHubRepoSpec('octocat/hello-world'),
    withBranch: parseGitHubRepoSpec('octocat/hello-world/gh-pages'),
    withTreeSubdir: parseGitHubRepoSpec('octocat/hello-world/tree/main/docs/site'),
    fullUrl: parseGitHubRepoSpec('https://github.com/octocat/hello-world.git'),
    fullTreeUrl: parseGitHubRepoSpec('https://github.com/octocat/hello-world/tree/v2/examples/demo?tab=readme#top'),
    noProtocolUrl: parseGitHubRepoSpec('github.com/octocat/hello-world/tree/dev/app'),
    blobUrl: parseGitHubRepoSpec('https://github.com/octocat/hello-world/blob/main/nested/index.html'),
    invalidHost: parseGitHubRepoSpec('https://gitlab.com/octocat/hello-world'),
    invalidTraversal: parseGitHubRepoSpec('octocat/hello-world/tree/main/../secret'),
    invalidSingle: parseGitHubRepoSpec('octocat'),
    empty: parseGitHubRepoSpec('   ')
  }));

  assert.deepEqual(results.simple, { owner: 'octocat', repo: 'hello-world', branch: '', subdir: '' });
  assert.deepEqual(results.withBranch, { owner: 'octocat', repo: 'hello-world', branch: 'gh-pages', subdir: '' });
  assert.deepEqual(results.withTreeSubdir, { owner: 'octocat', repo: 'hello-world', branch: 'main', subdir: 'docs/site' });
  assert.deepEqual(results.fullUrl, { owner: 'octocat', repo: 'hello-world', branch: '', subdir: '' });
  assert.deepEqual(results.fullTreeUrl, { owner: 'octocat', repo: 'hello-world', branch: 'v2', subdir: 'examples/demo' });
  assert.deepEqual(results.noProtocolUrl, { owner: 'octocat', repo: 'hello-world', branch: 'dev', subdir: 'app' });
  assert.deepEqual(results.blobUrl, { owner: 'octocat', repo: 'hello-world', branch: 'main', subdir: 'nested' });
  assert.equal(results.invalidHost, null);
  assert.equal(results.invalidTraversal, null);
  assert.equal(results.invalidSingle, null);
  assert.equal(results.empty, null);

  await context.close();
});

test('?github= loads public repos into Files mode, cancels recovery, filters junk, and handles modal & errors', async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const mockRepos = {
    'acme/site': {
      defaultBranch: 'main',
      branches: {
        main: {
          '.git/HEAD': 'ref: refs/heads/main',
          'node_modules/pkg/index.js': 'module.exports = 1;',
          'package-lock.json': '{}',
          '.DS_Store': 'junk',
          'index.html': '<!doctype html><html><head><link rel="stylesheet" href="styles.css"></head><body><h1 id="gh-title">GITHUB_REPO_OK</h1><script src="app.js"></script></body></html>',
          'styles.css': '#gh-title { color: rgb(20, 120, 220); }',
          'app.js': 'window.ghLoaded = true;'
        },
        dev: {
          'examples/demo/index.html': '<!doctype html><html><body><h1 id="subdir-title">SUBDIR_OK</h1></body></html>',
          'examples/demo/notes.txt': 'hello',
          'README.md': '# root readme outside subdir'
        }
      }
    },
    'acme/limited': {
      rateLimit: true
    },
    'acme/huge': {
      defaultBranch: 'main',
      branches: {
        main: Object.fromEntries([
          ['index.html', '<!doctype html><html><body><h1 id="huge-ok">HUGE_ENTRY_OK</h1></body></html>'],
          ...Array.from({ length: 75 }, (_, i) => [`pages/p-${String(i).padStart(2, '0')}.html`, `<p>Page ${i}</p>`])
        ])
      }
    }
  };
  await setupMockGitHubRoutes(context, mockRepos);

  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  // Seed stale local recovery first, then navigate with ?github=acme/site to prove recovery is cancelled
  await page.goto(baseUrl, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof monacoLoaded !== 'undefined' && monacoLoaded);
  await page.evaluate(() => editor.setValue('<h1>STALE_RECOVERY_WORK</h1>'));
  await page.waitForTimeout(450);

  await page.goto(`${baseUrl}?github=acme/site`, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof monacoLoaded !== 'undefined' && monacoLoaded);
  const frame = page.frameLocator('#preview-iframe');
  await frame.locator('#gh-title').filter({ hasText: 'GITHUB_REPO_OK' }).waitFor({ timeout: 10000 });
  await page.waitForTimeout(400);

  const loadedState = await page.evaluate(() => ({
    mode: editorMode,
    entryName: getEntryFile()?.name || '',
    fileNames: files.filter(f => !f.isFolder).map(f => f.name).sort()
  }));
  assert.equal(loadedState.mode, 'split');
  assert.equal(loadedState.entryName, 'site/index.html');
  assert.deepEqual(loadedState.fileNames, ['site/app.js', 'site/index.html', 'site/styles.css']);
  assert.equal(await frame.locator('#gh-title').evaluate(el => getComputedStyle(el).color), 'rgb(20, 120, 220)');
  assert.equal(await frame.locator('body').evaluate(() => window.ghLoaded), true);

  // Branch + subdir URL via ?github=owner/repo/tree/branch/subdir
  await page.goto(`${baseUrl}?github=acme/site/tree/dev/examples/demo`, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof monacoLoaded !== 'undefined' && monacoLoaded);
  await frame.locator('#subdir-title').filter({ hasText: 'SUBDIR_OK' }).waitFor({ timeout: 10000 });
  const subdirNames = await page.evaluate(() => files.filter(f => !f.isFolder).map(f => f.name).sort());
  assert.deepEqual(subdirNames, ['demo/index.html', 'demo/notes.txt']);

  // Import modal -> "From GitHub" tab
  await page.goto(`${baseUrl}es/`, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof monacoLoaded !== 'undefined' && monacoLoaded);
  await page.click('#btn-import');
  await page.locator('#modal-import.active').waitFor();
  await page.click('#tab-import-github');
  await page.fill('#github-import-input', 'https://github.com/acme/site/tree/dev/examples/demo');
  await page.click('#btn-import-github-submit');
  await page.locator('#modal-import').waitFor({ state: 'hidden' });
  await frame.locator('#subdir-title').filter({ hasText: 'SUBDIR_OK' }).waitFor({ timeout: 10000 });

  // Rate-limit & 404 error toasts
  await page.goto(`${baseUrl}?github=acme/limited`, { waitUntil: 'load' });
  await page.locator('.toast.error').last().waitFor();
  assert.match(await page.locator('.toast.error').last().textContent(), /rate limit/i);

  await page.goto(`${baseUrl}?github=acme/private-or-missing`, { waitUntil: 'load' });
  await page.locator('.toast.error').last().waitFor();
  assert.match(await page.locator('.toast.error').last().textContent(), /not found|not public/i);

  // Safe file cap (>60 files -> 60 files max, index.html preserved)
  await page.goto(`${baseUrl}?github=acme/huge`, { waitUntil: 'load' });
  await frame.locator('#huge-ok').filter({ hasText: 'HUGE_ENTRY_OK' }).waitFor({ timeout: 10000 });
  const hugeCount = await page.evaluate(() => files.filter(f => !f.isFolder).length);
  assert.equal(hugeCount, 60);
  assert.match(await page.locator('.toast.success').last().textContent(), /60/);

  assert.deepEqual(errors, []);
  await context.close();
});
