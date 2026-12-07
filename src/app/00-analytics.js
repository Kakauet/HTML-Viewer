// Only known events and fixed values can leave the editor.
const eventFields = {
  editor_first_edit: null,
  import_project: ['source', ['file', 'folder', 'zip', 'github']],
  export_project: null,
  share_url: null,
  switch_mode: ['mode', ['simple', 'files']],
  switch_viewport: ['viewport', ['desktop', 'tablet', 'mobile']],
  open_example: ['example', ['basic', 'multi-file', 'zip-viewer', 'email-preview', 'ai-html']],
  ui_action: ['action', ['full_page', 'focus_mode', 'clear_all', 'help', 'theme_dark', 'theme_light']],
  change_language: ['to', ['en', 'es', 'fr', 'de', 'it', 'pt']],
  engaged_30s: null,
  engaged_2m: null
};

const analyticsEnabled = location.protocol === 'https:' &&
  location.hostname === 'instantviewer.online' && window === window.top;
const analyticsSessionEvents = new Set();

function trackEvent(name, data) {
  try {
    if (!analyticsEnabled || typeof window.umami?.track !== 'function') return false;
    if (!Object.hasOwn(eventFields, name)) return false;
    const field = eventFields[name];
    let payload;
    if (field) {
      const [key, values] = field;
      const value = data?.[key];
      if (!values.includes(value)) return false;
      payload = { [key]: value };
    }
    window.umami.track(name, payload)?.catch?.(() => {});
    return true;
  } catch {
    return false;
  }
}

function trackSessionEvent(name) {
  if (!analyticsEnabled || analyticsSessionEvents.has(name)) return;
  const key = `instantviewer:analytics:${name}`;
  try {
    if (sessionStorage.getItem(key)) {
      analyticsSessionEvents.add(name);
      return;
    }
  } catch {}
  if (!trackEvent(name)) return;
  analyticsSessionEvents.add(name);
  try {
    sessionStorage.setItem(key, '1');
  } catch {}
}

function initEngagementTracking() {
  if (!analyticsEnabled) return;
  const storageKey = 'instantviewer:analytics:visible-ms';
  const milestones = [[30_000, 'engaged_30s'], [120_000, 'engaged_2m']];
  let visibleMs = 0;
  let visibleSince = null;
  let timeout;
  let pageActive = true;

  function updateVisibleTime() {
    clearTimeout(timeout);
    const now = performance.now();
    if (visibleSince !== null) visibleMs += now - visibleSince;
    visibleSince = pageActive && document.visibilityState === 'visible' ? now : null;

    // Restore time accumulated before a reload or a visit to another editor page.
    // On BFCache resume, the cached page may have an older in-memory value.
    try {
      const stored = Number(sessionStorage.getItem(storageKey));
      if (Number.isFinite(stored)) visibleMs = Math.max(visibleMs, stored);
      sessionStorage.setItem(storageKey, String(Math.min(visibleMs, 120_000)));
    } catch {}
    if (visibleSince === null) return;

    for (const [threshold, name] of milestones) {
      if (visibleMs < threshold) {
        timeout = setTimeout(updateVisibleTime, threshold - visibleMs);
        break;
      }
      trackSessionEvent(name);
    }
  }

  document.addEventListener('visibilitychange', updateVisibleTime);
  window.addEventListener('pagehide', () => {
    pageActive = false;
    updateVisibleTime();
  });
  window.addEventListener('pageshow', () => {
    pageActive = true;
    updateVisibleTime();
  });
  updateVisibleTime();
}
