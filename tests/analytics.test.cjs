const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const analytics = fs.readFileSync(path.join(__dirname, '../src/app/00-analytics.js'), 'utf8');

function createAnalyticsPage(url, storage = new Map()) {
  const document = new EventTarget();
  document.visibilityState = 'visible';
  const window = new EventTarget();
  window.top = window;
  const events = [];
  window.umami = { track: (name, data) => events.push(data ? [name, { ...data }] : [name]) };
  let now = 0;
  let pendingTimer;
  const context = vm.createContext({
    window, document, location: new URL(url),
    sessionStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value)
    },
    performance: { now: () => now },
    setTimeout: (callback, delay) => { pendingTimer = { callback, at: now + delay }; },
    clearTimeout: () => { pendingTimer = null; }
  });
  vm.runInContext(analytics, context);

  return {
    events, window, storage,
    run: code => vm.runInContext(code, context),
    advance(ms) {
      const end = now + ms;
      while (pendingTimer && pendingTimer.at <= end) {
        const { callback, at } = pendingTimer;
        pendingTimer = null;
        now = at;
        callback();
      }
      now = end;
    },
    setVisibility(state) {
      document.visibilityState = state;
      document.dispatchEvent(new Event('visibilitychange'));
    }
  };
}

test('analytics sends only allowlisted event fields, and skips local sessions', () => {
  const production = createAnalyticsPage('https://instantviewer.online/?github=private#p=secret');
  production.run(`trackEvent('import_project', { source: 'github', url: 'https://private.example/repo' });
    trackEvent('import_project', { source: 'index.html' });
    trackEvent('unknown_event', { code: 'private' });
    trackEvent('export_project', { filename: 'private.html' });`);
  assert.deepEqual(production.events, [['import_project', { source: 'github' }], ['export_project']]);
  production.window.umami.track = () => { throw Error('Tracker unavailable'); };
  assert.equal(production.run("trackEvent('export_project')"), false);

  for (const url of ['http://localhost:8000/', 'http://127.0.0.1:8000/', 'file:///index.html']) {
    const local = createAnalyticsPage(url);
    local.run("trackEvent('export_project'); initEngagementTracking();");
    local.advance(120_000);
    assert.deepEqual(local.events, []);
  }
});

test('first edit and visible-time milestones are session-wide across navigation', () => {
  const first = createAnalyticsPage('https://instantviewer.online/');
  first.run("initEngagementTracking(); trackSessionEvent('editor_first_edit'); trackSessionEvent('editor_first_edit');");
  first.advance(20_000);
  first.setVisibility('hidden');
  first.advance(150_000);
  assert.deepEqual(first.events, [['editor_first_edit']]);

  const second = createAnalyticsPage('https://instantviewer.online/es/', first.storage);
  second.run("initEngagementTracking(); trackSessionEvent('editor_first_edit');");
  second.advance(9_999);
  assert.deepEqual(second.events, []);
  second.advance(1);
  assert.deepEqual(second.events, [['engaged_30s']]);
  second.setVisibility('hidden');
  second.advance(100_000);
  second.setVisibility('visible');
  second.advance(89_999);
  assert.deepEqual(second.events, [['engaged_30s']]);
  second.advance(1);
  assert.deepEqual(second.events, [['engaged_30s'], ['engaged_2m']]);

  const third = createAnalyticsPage('https://instantviewer.online/', first.storage);
  third.run('initEngagementTracking();');
  third.advance(120_000);
  assert.deepEqual(third.events, []);
});
