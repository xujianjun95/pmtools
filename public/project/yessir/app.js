import {
  ACCENT_PRESETS,
  AI_GROUPS,
  CHANGELOG,
  FEATURE_DETAILS,
  INITIAL_CLOSED_TABS,
  INITIAL_DEMO_TABS,
  PRIVACY_PERMISSIONS,
  SHORTCUTS,
  THEME_MODES,
  buildWebSuggestions,
} from './data.js';

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const finePointerQuery = window.matchMedia('(pointer: fine)');

const isReducedMotion = () => reducedMotionQuery.matches;

const SITE_THEME_STORAGE_KEY = 'yessir-site-theme';

function getSavedSiteTheme() {
  try {
    const saved = localStorage.getItem(SITE_THEME_STORAGE_KEY);
    return saved === 'dark' || saved === 'light' ? saved : null;
  } catch {
    return null;
  }
}

const initialSavedSiteTheme = getSavedSiteTheme();
const initialSiteTheme = initialSavedSiteTheme || (systemDarkQuery.matches ? 'dark' : 'light');

const state = {
  siteTheme: initialSiteTheme,
  siteThemeManual: initialSavedSiteTheme !== null,
  query: '',
  webSearchMode: false,
  viewMode: 'domain', // 'domain' | 'ai'
  activeCategory: 'all',
  selectedIndex: 0,
  tabs: INITIAL_DEMO_TABS.map((t) => ({ ...t })),
  closedTabs: INITIAL_CLOSED_TABS.map((t) => ({ ...t })),
  historyStack: ['tab-1', 'tab-2'],
  pinnedSlots: [null, null, null],
  pinnedSide: 'right',
  themeMode: initialSiteTheme,
  themeModeManual: false,
  accent: 'blue',
  settingsOpen: false,
  isGrouping: false,
  platform: /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent) ? 'mac' : 'win',
  changelogExpanded: false,
};

let toastTimer = null;
let autoTypeTimer = null;
let themeTransitionTimer = null;
let activeViewTransition = null;
let activeRippleAnimation = null;
let themeTransitionToken = 0;
let pendingSiteTheme = state.siteTheme;
let dragSession = null;
let pinnedDragJustEnded = false;

// ─── 工具函数 ──────────────────────────────────────────────
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);
}

function highlightMatch(text, query) {
  const safe = escapeHtml(text);
  const q = query.trim();
  if (!q) return safe;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return safe.replace(new RegExp(`(${escaped})`, 'gi'), '<mark>$1</mark>');
}

const SITE_FAVICON_SVGS = {
  飞书: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 3.2c4.1 1.6 7.4 4.2 9.4 7.7L9.3 13.4 4.2 5.4c-.5-.8.4-2.5 1.3-2.2Z" fill="#00D6B9"/><path d="M19.8 6.8c-2.6 1.8-6.4 3.8-10.5 6.6l-1.9 5.5c4.7-1.1 9.6-4.1 12.9-8.8.7-1 .4-3.9-.5-3.3Z" fill="#3370FF"/><path d="M4.2 5.4c2.4 2.5 5.1 4.6 7.9 6.2L9.3 13.4 7.4 18.9c-2.5-3.5-3.8-8.2-3.2-13.5Z" fill="#1456F0"/><path d="M7.4 18.9l4.9-5.5c2.2 1.6 4.7 2.5 7.2 2.4-2.9 2.7-7.4 4.4-12.1 3.1Z" fill="#00B6A0" opacity="0.92"/></svg>',
  Figma: '<svg viewBox="0 0 38 57" aria-hidden="true"><path d="M19 28.5A9.5 9.5 0 1 1 28.5 19 9.5 9.5 0 0 1 19 28.5Z" fill="#1ABCFE"/><path d="M9.5 47.5A9.5 9.5 0 0 1 19 38v9.5a9.5 9.5 0 0 1-9.5 0Z" fill="#0ACF83"/><path d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19Z" fill="#FF7262"/><path d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5Z" fill="#F24E1E"/><path d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5Z" fill="#A259FF"/></svg>',
  GitHub: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>',
};

const SITE_FAVICON_KEYS = {
  飞书: 'feishu',
  Figma: 'figma',
  GitHub: 'github',
};

function renderSiteBadge(item, { extraClass = '', style = '' } = {}) {
  const svg = SITE_FAVICON_SVGS[item.site];
  const classAttr = extraClass ? ` ${extraClass}` : '';
  if (svg) {
    const styleAttr = style ? ` style="${style}"` : '';
    const siteKey = SITE_FAVICON_KEYS[item.site] || '';
    return `<span class="site-badge is-favicon${classAttr}" data-site="${siteKey}"${styleAttr} aria-hidden="true">${svg}</span>`;
  }
  const styleVal = `--badge-bg:${item.badgeBg}${style ? `;${style}` : ''}`;
  return `<span class="site-badge${classAttr}" style="${styleVal}" aria-hidden="true">${escapeHtml(item.badge)}</span>`;
}

function renderDockFavicon(item) {
  const svg = SITE_FAVICON_SVGS[item.site];
  if (svg) {
    const siteKey = SITE_FAVICON_KEYS[item.site] || '';
    return `<span class="dock-win-fav-badge is-favicon" data-site="${siteKey}">${svg}</span>`;
  }
  return `<span class="dock-win-fav-badge" style="--badge-bg:${item.badgeBg}">${escapeHtml(item.badge)}</span>`;
}

function getTabById(id) {
  return state.tabs.find((t) => t.id === id) || null;
}

function findPinnedIndex(tabId) {
  return state.pinnedSlots.findIndex((s) => s && s.id === tabId);
}

function getFilteredTabs() {
  const q = state.query.trim().toLowerCase();
  return state.tabs.filter((tab) => {
    if (state.viewMode === 'ai' && state.activeCategory !== 'all' && tab.aiGroup !== state.activeCategory) {
      return false;
    }
    if (!q) return true;
    return [tab.title, tab.url, tab.site, tab.aiGroup, tab.tag]
      .some((field) => String(field).toLowerCase().includes(q));
  });
}

function getOrderedFilteredTabs() {
  const filtered = getFilteredTabs();
  const groupMap = new Map();
  filtered.forEach((tab) => {
    const key = state.viewMode === 'ai' ? tab.aiGroup : tab.site;
    if (!groupMap.has(key)) groupMap.set(key, []);
    groupMap.get(key).push(tab);
  });
  const groupOrder = state.viewMode === 'ai'
    ? AI_GROUPS.map((g) => g.key).filter((k) => groupMap.has(k))
    : Array.from(groupMap.keys());
  return groupOrder.flatMap((key) => groupMap.get(key));
}

function getSelectableItems() {
  if (state.webSearchMode) {
    return buildWebSuggestions(state.query);
  }
  return getFilteredTabs();
}

function resolveTheme(mode) {
  return mode === 'dark' ? 'dark' : 'light';
}

function syncSiteThemeToggleButton() {
  const btn = document.getElementById('site-theme-toggle');
  if (!btn) return;
  const isDark = state.siteTheme === 'dark';
  const label = isDark ? '切换到浅色模式' : '切换到深色模式';
  btn.setAttribute('aria-pressed', String(isDark));
  btn.setAttribute('aria-label', label);
  btn.setAttribute('title', label);
}

function clearFallbackThemeTransition() {
  if (themeTransitionTimer) {
    clearTimeout(themeTransitionTimer);
    themeTransitionTimer = null;
  }
  document.documentElement.classList.remove('is-theme-transitioning');
}

function startFallbackThemeTransition() {
  clearFallbackThemeTransition();
  const root = document.documentElement;
  root.classList.add('is-theme-transitioning');
  themeTransitionTimer = setTimeout(() => {
    root.classList.remove('is-theme-transitioning');
    themeTransitionTimer = null;
  }, 280);
}

function interruptActiveViewTransition() {
  themeTransitionToken += 1;
  const anim = activeRippleAnimation;
  activeRippleAnimation = null;
  if (anim) {
    try {
      anim.cancel();
    } catch {
      // 忽略已结束或失效的动画取消异常
    }
  }
  const vt = activeViewTransition;
  activeViewTransition = null;
  if (vt && typeof vt.skipTransition === 'function') {
    try {
      vt.skipTransition();
    } catch {
      // 忽略已完成的 ViewTransition 跳过异常
    }
  }
  delete document.documentElement.dataset.themeVt;
}

function commitSiteTheme(next, { persist = false } = {}) {
  const root = document.documentElement;
  state.siteTheme = next;
  pendingSiteTheme = next;
  root.setAttribute('data-site-theme', next);
  root.style.colorScheme = next;

  if (persist) {
    state.siteThemeManual = true;
    try {
      localStorage.setItem(SITE_THEME_STORAGE_KEY, next);
    } catch {
      // 忽略隐私模式或禁用存储异常
    }
  }

  syncSiteThemeToggleButton();
  if (!state.themeModeManual) {
    state.themeMode = next;
  }
  applyThemeAndAccent({ immediate: true });
}

function applySiteTheme(theme, { persist = false, transition = 'none' } = {}) {
  const next = theme === 'dark' ? 'dark' : 'light';
  const root = document.documentElement;

  if (transition === 'none' || isReducedMotion()) {
    interruptActiveViewTransition();
    clearFallbackThemeTransition();
    commitSiteTheme(next, { persist });
    return;
  }

  clearFallbackThemeTransition();
  interruptActiveViewTransition();
  pendingSiteTheme = next;

  if (typeof document.startViewTransition !== 'function') {
    startFallbackThemeTransition();
    commitSiteTheme(next, { persist });
    return;
  }

  if (root.getAttribute('data-site-theme') === next) {
    commitSiteTheme(next, { persist });
    return;
  }

  const toggleBtn = document.getElementById('site-theme-toggle');
  const rect = toggleBtn ? toggleBtn.getBoundingClientRect() : null;
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 40;
  const y = rect ? rect.top + rect.height / 2 : 36;
  const endRadius = Math.ceil(
    Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  );
  const isToDark = next === 'dark';
  const token = themeTransitionToken;
  root.dataset.themeVt = isToDark ? 'to-dark' : 'to-light';

  let vt;
  try {
    vt = document.startViewTransition(() => {
      if (themeTransitionToken !== token) return;
      commitSiteTheme(next, { persist });
    });
  } catch {
    delete root.dataset.themeVt;
    startFallbackThemeTransition();
    commitSiteTheme(next, { persist });
    return;
  }

  activeViewTransition = vt;

  vt.ready
    .then(() => {
      if (themeTransitionToken !== token || activeViewTransition !== vt) return;
      const cx = x.toFixed(1);
      const cy = y.toFixed(1);
      const clipPath = isToDark
        ? [`circle(0px at ${cx}px ${cy}px)`, `circle(${endRadius}px at ${cx}px ${cy}px)`]
        : [`circle(${endRadius}px at ${cx}px ${cy}px)`, `circle(0px at ${cx}px ${cy}px)`];
      activeRippleAnimation = root.animate(
        { clipPath },
        {
          duration: isToDark ? 560 : 400,
          easing: isToDark
            ? 'cubic-bezier(0.22, 1, 0.36, 1)'
            : 'cubic-bezier(0.38, 0, 0.18, 1)',
          fill: 'both',
          pseudoElement: isToDark
            ? '::view-transition-new(root)'
            : '::view-transition-old(root)',
        }
      );
    })
    .catch(() => {});

  vt.finished
    .catch(() => {})
    .finally(() => {
      if (themeTransitionToken === token && activeViewTransition === vt) {
        activeViewTransition = null;
        activeRippleAnimation = null;
        delete root.dataset.themeVt;
      }
    });
}

function showToast(msg, duration = 2400) {
  const toast = document.getElementById('sim-toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, duration);
}

// ─── 统一分段滑动底块控制器 ───────────────────────────────
const segmentedRegistry = new WeakMap();
const segmentedContainers = new Set();

function ensureSegmentedControl(container, activeSelector) {
  if (!container) return null;
  let entry = segmentedRegistry.get(container);
  if (!entry) {
    const indicator = document.createElement('span');
    indicator.className = 'seg-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    container.prepend(indicator);
    container.classList.add('has-seg-indicator');

    entry = {
      indicator,
      activeSelector,
      lastW: container.offsetWidth,
      lastH: container.offsetHeight,
      ro: null,
    };

    if ('ResizeObserver' in window) {
      entry.ro = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        const w = rect ? rect.width : container.offsetWidth;
        const h = rect ? rect.height : container.offsetHeight;
        const becameVisible = (entry.lastW === 0 || entry.lastH === 0) && w > 0 && h > 0;
        const resized = Math.abs(w - entry.lastW) > 0.5 || Math.abs(h - entry.lastH) > 0.5;
        entry.lastW = w;
        entry.lastH = h;
        if (becameVisible || resized) {
          syncSegmentedControl(container, { immediate: true });
        }
      });
      entry.ro.observe(container);
    }

    segmentedRegistry.set(container, entry);
    segmentedContainers.add(container);
  } else {
    entry.activeSelector = activeSelector;
    if (!entry.indicator.isConnected) {
      entry.indicator.classList.remove('is-ready');
      container.prepend(entry.indicator);
      container.classList.add('has-seg-indicator');
    }
  }
  return entry;
}

function syncSegmentedControl(container, { immediate = false } = {}) {
  if (!container) return;
  const entry = segmentedRegistry.get(container);
  if (!entry || !entry.indicator.isConnected) return;
  const active = container.querySelector(entry.activeSelector);
  if (!active) {
    entry.indicator.classList.remove('is-ready');
    return;
  }

  const cRect = container.getBoundingClientRect();
  const bRect = active.getBoundingClientRect();
  if (cRect.width < 1 || cRect.height < 1 || bRect.width < 1 || bRect.height < 1) {
    return;
  }

  const cStyle = getComputedStyle(container);
  const borderLeft = parseFloat(cStyle.borderLeftWidth) || 0;
  const borderTop = parseFloat(cStyle.borderTopWidth) || 0;
  const x = bRect.left - cRect.left - borderLeft + container.scrollLeft;
  const y = bRect.top - cRect.top - borderTop + container.scrollTop;
  const w = bRect.width;
  const h = bRect.height;

  const snap = immediate || isReducedMotion() || !entry.indicator.classList.contains('is-ready');
  if (snap) {
    entry.indicator.classList.add('is-instant');
  }
  entry.indicator.style.setProperty('--ind-x', `${x.toFixed(2)}px`);
  entry.indicator.style.setProperty('--ind-y', `${y.toFixed(2)}px`);
  entry.indicator.style.setProperty('--ind-w', `${w.toFixed(2)}px`);
  entry.indicator.style.setProperty('--ind-h', `${h.toFixed(2)}px`);
  if (snap) {
    entry.indicator.classList.add('is-ready');
    void entry.indicator.offsetWidth;
    entry.indicator.classList.remove('is-instant');
  }
}

function syncAllSegmentedControlsImmediate() {
  segmentedContainers.forEach((container) => {
    if (container.isConnected) {
      syncSegmentedControl(container, { immediate: true });
    }
  });
}

// ─── 主题与主题色双向同步 ────────────────────────────────────
function applyThemeAndAccent({ immediate = false } = {}) {
  const resolved = resolveTheme(state.themeMode);
  document.documentElement.setAttribute('data-ys-theme', resolved);
  document.documentElement.setAttribute('data-ys-accent', state.accent);

  const preset = ACCENT_PRESETS.find((p) => p.key === state.accent) || ACCENT_PRESETS[0];
  document.querySelectorAll('#menu-accent-name, #stage-accent-name').forEach((el) => {
    el.textContent = preset.label;
  });

  document.querySelectorAll('.theme-seg-btn').forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.themeMode === state.themeMode));
  });

  ['menu-theme-seg', 'stage-theme-seg'].forEach((id) => {
    const host = document.getElementById(id);
    if (host) syncSegmentedControl(host, { immediate });
  });

  document.querySelectorAll('.accent-dot').forEach((btn) => {
    const p = ACCENT_PRESETS.find((item) => item.key === btn.dataset.accentKey);
    btn.setAttribute('aria-checked', String(btn.dataset.accentKey === state.accent));
    if (p) {
      btn.style.setProperty('--dot-color', resolved === 'dark' ? p.darkSwatch : p.swatch);
    }
  });
}

function renderThemeAndAccentControls() {
  ['menu-theme-seg', 'stage-theme-seg'].forEach((id) => {
    const host = document.getElementById(id);
    if (!host) return;
    host.innerHTML = THEME_MODES.map(
      (m) => `<button type="button" role="radio" class="theme-seg-btn" data-theme-mode="${m.key}" title="${escapeHtml(m.desc)}" aria-checked="${m.key === state.themeMode}">${m.label}</button>`
    ).join('');
    host.querySelectorAll('.theme-seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.themeMode = btn.dataset.themeMode === 'dark' ? 'dark' : 'light';
        state.themeModeManual = true;
        applyThemeAndAccent({ immediate: false });
      });
    });
    ensureSegmentedControl(host, '.theme-seg-btn[aria-checked="true"]');
  });

  ['menu-accent-dots', 'stage-accent-dots'].forEach((id) => {
    const host = document.getElementById(id);
    if (!host) return;
    host.innerHTML = ACCENT_PRESETS.map(
      (p) => `<button type="button" role="radio" class="accent-dot" data-accent-key="${p.key}" aria-label="主题色：${p.label}" title="${p.label}" aria-checked="${p.key === state.accent}" style="--dot-color:${p.swatch}"></button>`
    ).join('');
    host.querySelectorAll('.accent-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.accent = btn.dataset.accentKey;
        applyThemeAndAccent({ immediate: true });
      });
    });
  });

  applyThemeAndAccent({ immediate: true });
}

// ─── 置顶 Dock 渲染、显隐与小窗拖拽 ──────────────────────────
function buildPinIconSvg(slotIdx) {
  const maskId = `ys-d-pin-gap-${slotIdx}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" style="display:block;flex-shrink:0;"><defs><mask id="${maskId}" maskUnits="userSpaceOnUse" x="-2" y="-2" width="20" height="20"><rect x="-2" y="-2" width="20" height="20" fill="#fff"/><g><path d="M9.765 2.398C10.046 2.118 10.296 1.868 10.607 1.868C10.918 1.868 11.168 2.118 11.448 2.398L13.552 4.502C13.832 4.782 14.082 5.032 14.082 5.343C14.082 5.654 13.832 5.904 13.552 6.184L13.551 6.185C13.271 6.465 13.021 6.715 12.71 6.715C12.399 6.715 12.149 6.465 11.869 6.185L9.345 8.709L10.186 9.551C10.467 9.832 10.717 10.081 10.717 10.392C10.717 10.703 10.467 10.952 10.186 11.233C9.906 11.514 9.656 11.764 9.345 11.764C9.034 11.764 8.784 11.514 8.503 11.233L4.717 7.447C4.436 7.166 4.186 6.916 4.186 6.605C4.186 6.294 4.436 6.044 4.717 5.764C4.998 5.483 5.247 5.233 5.558 5.233C5.869 5.233 6.118 5.483 6.399 5.764L7.241 6.605L9.765 4.081C9.485 3.801 9.235 3.551 9.235 3.24C9.235 2.929 9.485 2.679 9.765 2.399Z" fill="#000" stroke="#000" stroke-width="1.846" stroke-linejoin="round"/></g></mask></defs><g transform="translate(8 8) scale(1.083) translate(-8 -8)"><g mask="url(#${maskId})"><path d="M5.331 10.619L2.739 13.211" fill="none" stroke="var(--ys-ico-pin)" stroke-width="1.385" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M9.765 2.398C10.046 2.118 10.296 1.868 10.607 1.868C10.918 1.868 11.168 2.118 11.448 2.398L13.552 4.502C13.832 4.782 14.082 5.032 14.082 5.343C14.082 5.654 13.832 5.904 13.552 6.184L13.551 6.185C13.271 6.465 13.021 6.715 12.71 6.715C12.399 6.715 12.149 6.465 11.869 6.185L9.345 8.709L10.186 9.551C10.467 9.832 10.717 10.081 10.717 10.392C10.717 10.703 10.467 10.952 10.186 11.233C9.906 11.514 9.656 11.764 9.345 11.764C9.034 11.764 8.784 11.514 8.503 11.233L4.717 7.447C4.436 7.166 4.186 6.916 4.186 6.605C4.186 6.294 4.436 6.044 4.717 5.764C4.998 5.483 5.247 5.233 5.558 5.233C5.869 5.233 6.118 5.483 6.399 5.764L7.241 6.605L9.765 4.081C9.485 3.801 9.235 3.551 9.235 3.24C9.235 2.929 9.485 2.679 9.765 2.399Z" fill="var(--ys-ico-pin-soft)"/></g></svg>`;
}

function staggerSlotsIn() {
  if (isReducedMotion() || window.innerWidth <= 980) return;
  const host = document.getElementById('dock-slots');
  if (!host) return;
  Array.from(host.children).forEach((wrap, i) => {
    const delay = 30 + i * 20;
    wrap.style.transition = 'none';
    wrap.style.transform = 'translateY(6px)';
    wrap.getBoundingClientRect();
    wrap.style.transition = `transform 220ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`;
    wrap.style.transform = 'translateY(0)';
    setTimeout(() => {
      if (wrap.isConnected && wrap.style.transform === 'translateY(0)') {
        wrap.style.transition = '';
        wrap.style.transform = '';
      }
    }, delay + 260);
  });
}

function syncDockVisibility(forceOpen = false) {
  const stage = document.getElementById('sim-stage');
  const dock = document.getElementById('sim-pinned-dock');
  if (!stage || !dock) return;
  const wasOpen = stage.classList.contains('has-dock-open');
  const prevSide = dock.dataset.side;
  const hasPinned = state.pinnedSlots.some(Boolean);
  const open = forceOpen || hasPinned;
  stage.classList.toggle('has-dock-open', open);
  stage.dataset.dockSide = state.pinnedSide;
  dock.dataset.side = state.pinnedSide;
  if (open && (!wasOpen || prevSide !== state.pinnedSide)) {
    staggerSlotsIn();
  }
}

function bindPinnedSlotDrag(slotEl, sourceIdx, slot) {
  slotEl.addEventListener('pointerdown', (startEvent) => {
    if (startEvent.button !== 0 || !finePointerQuery.matches) return;
    if (startEvent.target.closest('.dock-slot-remove')) return;

    const ghost = document.getElementById('drag-ghost');
    const startX = startEvent.clientX;
    const startY = startEvent.clientY;
    let moved = false;

    const getHitSlotIndex = (x, y) => {
      const wraps = document.querySelectorAll('.dock-slot-wrap');
      for (const wrap of wraps) {
        const r = wrap.getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
          return Number(wrap.dataset.slotIndex);
        }
      }
      return -1;
    };

    const onMove = (e) => {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 8) return;
      if (!moved) {
        moved = true;
        slotEl.classList.add('is-source-dragging');
        if (ghost) {
          ghost.innerHTML = `${renderSiteBadge(slot, { style: 'width:20px;height:20px;padding:3px' })}<span>${escapeHtml(slot.title)}</span>`;
          ghost.hidden = false;
        }
      }
      if (ghost) {
        ghost.style.transform = `translate(${e.clientX + 14}px, ${e.clientY - 18}px) rotate(-1.5deg) scale(1.04)`;
      }
      const hitIdx = getHitSlotIndex(e.clientX, e.clientY);
      document.querySelectorAll('.dock-slot-wrap').forEach((wrap) => {
        wrap.classList.toggle('is-drop-target', Number(wrap.dataset.slotIndex) === hitIdx && hitIdx !== sourceIdx);
      });
    };

    const onUp = (e) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      slotEl.classList.remove('is-source-dragging');
      if (ghost) {
        ghost.hidden = true;
        ghost.style.transform = '';
      }

      document.querySelectorAll('.dock-slot-wrap').forEach((wrap) => {
        wrap.classList.remove('is-drop-target');
      });

      if (!moved) return;
      pinnedDragJustEnded = true;
      setTimeout(() => {
        pinnedDragJustEnded = false;
      }, 0);

      const targetIdx = getHitSlotIndex(e.clientX, e.clientY);
      if (targetIdx !== -1 && targetIdx !== sourceIdx) {
        const host = document.getElementById('dock-slots');
        const oldRects = host ? Array.from(host.children).map((w) => w.getBoundingClientRect()) : [];

        const targetData = state.pinnedSlots[targetIdx] || null;
        state.pinnedSlots[sourceIdx] = targetData;
        state.pinnedSlots[targetIdx] = slot;
        renderDock();
        renderList();

        const newHost = document.getElementById('dock-slots');
        if (newHost) {
          const newWraps = Array.from(newHost.children);
          const flashWrap = newWraps[targetIdx];
          if (flashWrap) {
            flashWrap.classList.add('is-flash');
            setTimeout(() => flashWrap.classList.remove('is-flash'), 260);
          }
          if (!isReducedMotion() && oldRects.length === newWraps.length) {
            newWraps.forEach((w, i) => {
              const nr = w.getBoundingClientRect();
              const dx = oldRects[i].left - nr.left;
              const dy = oldRects[i].top - nr.top;
              if (dx === 0 && dy === 0) return;
              w.style.transition = 'none';
              w.style.transform = `translate(${dx}px, ${dy}px) scale(0.98)`;
              w.getBoundingClientRect();
              requestAnimationFrame(() => {
                w.style.transition = 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1)';
                w.style.transform = '';
              });
            });
          }
        }
      } else if (targetIdx === -1) {
        state.pinnedSlots[sourceIdx] = null;
        renderDock();
        renderList();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });
}

function renderDock() {
  const host = document.getElementById('dock-slots');
  if (!host) return;

  host.innerHTML = state.pinnedSlots
    .map((slot, idx) => {
      if (!slot) {
        return `
          <div class="dock-slot-wrap" data-slot-index="${idx}">
            <div class="dock-slot is-empty">
              <div class="dock-empty-pin">${buildPinIconSvg(idx)}</div>
              <div class="dock-empty-hint">拖入置顶</div>
              <div class="dock-slot-num" aria-hidden="true">${idx + 1}</div>
            </div>
            <div class="dock-slot-outline" aria-hidden="true"></div>
          </div>
        `;
      }
      const tagHtml = slot.tag ? `<div class="dock-win-tag">${escapeHtml(slot.tag)}</div>` : '';
      return `
        <div class="dock-slot-wrap is-filled" data-slot-index="${idx}">
          <div class="dock-slot is-filled">
            <button
              type="button"
              class="dock-slot-open"
              data-dock-open="${slot.id}"
              aria-label="切换到已置顶：${escapeHtml(slot.title)}"
            >
              <div class="dock-win-bar" aria-hidden="true">
                <div class="dock-win-dots">
                  <span class="dock-win-dot is-red"></span>
                  <span class="dock-win-dot is-yellow"></span>
                  <span class="dock-win-dot is-green"></span>
                </div>
                <span class="dock-win-site">${escapeHtml(slot.site)}</span>
              </div>
              <div class="dock-win-body">
                <div class="dock-win-fav" aria-hidden="true">
                  ${renderDockFavicon(slot)}
                </div>
                <div class="dock-win-text">
                  <div class="dock-win-title">${escapeHtml(slot.title)}</div>
                  ${tagHtml}
                </div>
              </div>
            </button>
            <div class="dock-slot-num" aria-hidden="true">${idx + 1}</div>
            <button
              type="button"
              class="dock-slot-remove"
              data-dock-remove="${idx}"
              aria-label="取消置顶：${escapeHtml(slot.title)}"
              title="取消置顶"
            >×</button>
          </div>
          <div class="dock-slot-outline" aria-hidden="true"></div>
        </div>
      `;
    })
    .join('');

  host.querySelectorAll('[data-dock-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (pinnedDragJustEnded) return;
      activateTab(btn.dataset.dockOpen);
    });
  });

  host.querySelectorAll('[data-dock-remove]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(btn.dataset.dockRemove);
      state.pinnedSlots[idx] = null;
      renderDock();
      renderList();
    });
  });

  host.querySelectorAll('.dock-slot.is-filled').forEach((slotEl) => {
    const wrap = slotEl.closest('.dock-slot-wrap');
    const idx = Number(wrap?.dataset.slotIndex ?? -1);
    const slot = state.pinnedSlots[idx];
    if (slot) bindPinnedSlotDrag(slotEl, idx, slot);
  });

  syncDockVisibility();
}

function pinTab(tabId, preferredSlotIndex = -1, side = state.pinnedSide) {
  const tab = getTabById(tabId);
  if (!tab) return;
  state.pinnedSide = side;

  const existing = findPinnedIndex(tabId);
  if (existing !== -1 && preferredSlotIndex === -1) {
    state.pinnedSlots[existing] = null;
    renderDock();
    renderList();
    return;
  }

  let targetIdx = preferredSlotIndex;
  if (targetIdx < 0 || targetIdx > 2) {
    targetIdx = state.pinnedSlots.findIndex((s) => !s);
    if (targetIdx === -1) targetIdx = 2;
  }

  if (existing !== -1) state.pinnedSlots[existing] = null;
  state.pinnedSlots[targetIdx] = { ...tab };
  renderDock();
  renderList();
}

// ─── AI 分类栏渲染 ─────────────────────────────────────────
function renderCategoryBar() {
  const bar = document.getElementById('sim-category-bar');
  if (!bar) return;

  if (state.viewMode !== 'ai') {
    bar.hidden = true;
    bar.dataset.pillKeys = '';
    bar.innerHTML = '';
    return;
  }

  const wasHidden = bar.hidden;
  bar.hidden = false;
  const counts = {};
  state.tabs.forEach((t) => {
    counts[t.aiGroup] = (counts[t.aiGroup] || 0) + 1;
  });

  const pills = [
    { key: 'all', label: `全部 (${state.tabs.length})`, color: 'var(--ys-accent)' },
    ...AI_GROUPS.map((g) => ({
      key: g.key,
      label: `${g.key} (${counts[g.key] || 0})`,
      color: g.color,
    })),
  ];

  const keysSig = pills.map((p) => p.key).join('|');
  const existingBtns = bar.querySelectorAll('.cat-pill');

  if (bar.dataset.pillKeys === keysSig && existingBtns.length === pills.length) {
    existingBtns.forEach((btn, idx) => {
      const p = pills[idx];
      btn.setAttribute('aria-selected', String(state.activeCategory === p.key));
      btn.style.setProperty('--pill-color', p.color);
      const labelSpan = btn.querySelector('.cat-pill-label');
      if (labelSpan) labelSpan.textContent = p.label;
    });
    ensureSegmentedControl(bar, '.cat-pill[aria-selected="true"]');
    syncSegmentedControl(bar, { immediate: wasHidden });
    return;
  }

  bar.dataset.pillKeys = keysSig;
  bar.innerHTML = pills
    .map(
      (p) => `
      <button
        type="button"
        role="tab"
        class="cat-pill"
        data-category="${escapeHtml(p.key)}"
        aria-selected="${state.activeCategory === p.key}"
        style="--pill-color:${p.color}"
      >
        <span class="cat-pill-dot" aria-hidden="true"></span>
        <span class="cat-pill-label">${escapeHtml(p.label)}</span>
      </button>
    `
    )
    .join('');

  bar.querySelectorAll('.cat-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.activeCategory = pill.dataset.category;
      state.selectedIndex = 0;
      renderCategoryBar();
      renderList({ animateFlip: true });
    });
  });

  ensureSegmentedControl(bar, '.cat-pill[aria-selected="true"]');
  syncSegmentedControl(bar, { immediate: true });
}

// ─── 底栏历史轨迹 ──────────────────────────────────────────
function renderFooter() {
  const prevBtn = document.getElementById('sim-prev-item');
  const modEl = document.getElementById('sim-last-mod');
  const undoBadge = document.getElementById('sim-undo-badge');
  if (modEl) modEl.textContent = state.platform === 'mac' ? 'Command' : 'Ctrl';
  if (undoBadge) {
    undoBadge.textContent = String(state.closedTabs.length);
    undoBadge.hidden = state.closedTabs.length === 0;
  }
  if (!prevBtn) return;

  const currentId = state.historyStack[0];
  const prevId = state.historyStack.slice(1).find((id) => getTabById(id) && id !== currentId);
  const prevTab = prevId ? getTabById(prevId) : null;

  if (!prevTab) {
    prevBtn.innerHTML = `<span class="sim-prev-title">暂无更早记录</span>`;
    prevBtn.disabled = true;
    return;
  }

  prevBtn.disabled = false;
  prevBtn.innerHTML = `
    ${renderSiteBadge(prevTab, { style: 'width:18px;height:18px;padding:2.5px' })}
    <span class="sim-prev-title">${escapeHtml(prevTab.title)}</span>
  `;
}

// ─── 列表渲染（支持 FLIP 平滑重排动画） ──────────────────
function captureRowPositions(container) {
  const map = new Map();
  container.querySelectorAll('[data-tab-id]').forEach((el) => {
    map.set(el.dataset.tabId, el.getBoundingClientRect());
  });
  return map;
}

function playFlip(container, firstMap) {
  if (isReducedMotion() || !firstMap || firstMap.size === 0) return;
  container.querySelectorAll('[data-tab-id]').forEach((el) => {
    const prev = firstMap.get(el.dataset.tabId);
    if (!prev) return;
    const next = el.getBoundingClientRect();
    const dx = prev.left - next.left;
    const dy = prev.top - next.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    el.style.transition = 'none';
    el.style.transform = `translate(${dx}px, ${dy}px)`;
    requestAnimationFrame(() => {
      el.style.transition = 'transform 0.48s cubic-bezier(0.16, 1, 0.3, 1)';
      el.style.transform = '';
    });
  });
}

function renderList({ animateFlip = false } = {}) {
  const listEl = document.getElementById('sim-list');
  const clearBtn = document.getElementById('sim-clear-btn');
  const webToggle = document.getElementById('sim-web-toggle');
  const aiBtn = document.getElementById('sim-ai-btn');
  const aiLabel = document.getElementById('sim-ai-btn-label');

  if (!listEl) return;
  if (clearBtn) clearBtn.hidden = !state.query;
  if (webToggle) webToggle.setAttribute('aria-pressed', String(state.webSearchMode));
  if (aiBtn) aiBtn.setAttribute('aria-pressed', String(state.viewMode === 'ai'));
  if (aiLabel) aiLabel.textContent = state.viewMode === 'ai' ? '已按项目聚合' : 'AI 聚合';

  const firstMap = animateFlip ? captureRowPositions(listEl) : null;

  if (state.webSearchMode) {
    const suggestions = buildWebSuggestions(state.query);
    state.selectedIndex = Math.max(0, Math.min(state.selectedIndex, suggestions.length - 1));
    listEl.innerHTML = `
      <div class="sim-web-banner">
        <span>网页搜索模式</span>
        <span>按 Tab 返回标签搜索</span>
      </div>
      ${suggestions
        .map(
          (word, idx) => `
          <div
            class="sim-tab-row ${idx === state.selectedIndex ? 'is-selected' : ''}"
            role="option"
            aria-selected="${idx === state.selectedIndex}"
            data-web-index="${idx}"
          >
            <svg viewBox="0 0 16 16" width="15" height="15" style="color:var(--ys-accent-text);flex-shrink:0" aria-hidden="true">
              <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
              <path d="M10.6 10.6 13.8 13.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
            <div class="sim-tab-info">
              <span class="sim-tab-title">${escapeHtml(word)}</span>
              <span class="sim-tab-url">按 Enter 在新标签页中搜索</span>
            </div>
            <span class="sim-tab-tag">Enter 搜索</span>
          </div>
        `
        )
        .join('')}
    `;
    listEl.querySelectorAll('[data-web-index]').forEach((row) => {
      row.addEventListener('click', () => {
        const idx = Number(row.dataset.webIndex);
        const word = suggestions[idx];
        showToast(`将在新标签页搜索「${word}」`);
      });
    });
    renderFooter();
    return;
  }

  const filtered = getFilteredTabs();
  if (filtered.length === 0) {
    state.selectedIndex = 0;
    listEl.innerHTML = `
      <div class="sim-empty">
        <div>
          没有找到匹配「<strong>${escapeHtml(state.query)}</strong>」的标签页。<br />
          试试输入「首页」，或按 <strong>Tab</strong> 切换网页搜索。
        </div>
      </div>
    `;
    renderFooter();
    return;
  }

  state.selectedIndex = Math.max(0, Math.min(state.selectedIndex, filtered.length - 1));

  const groupMap = new Map();
  filtered.forEach((tab) => {
    const key = state.viewMode === 'ai' ? tab.aiGroup : tab.site;
    if (!groupMap.has(key)) groupMap.set(key, []);
    groupMap.get(key).push(tab);
  });

  const groupOrder = state.viewMode === 'ai'
    ? AI_GROUPS.map((g) => g.key).filter((k) => groupMap.has(k))
    : Array.from(groupMap.keys());

  let flatIdx = 0;
  const html = groupOrder
    .map((groupName) => {
      const items = groupMap.get(groupName);
      const aiMeta = AI_GROUPS.find((g) => g.key === groupName);
      const groupColor = state.viewMode === 'ai' && aiMeta ? aiMeta.color : 'var(--ys-accent)';
      const rowsHtml = items
        .map((tab) => {
          const idx = flatIdx++;
          const selected = idx === state.selectedIndex;
          const pinned = findPinnedIndex(tab.id) !== -1;
          return `
            <div
              class="sim-tab-row ${selected ? 'is-selected' : ''}"
              role="option"
              aria-selected="${selected}"
              data-tab-id="${tab.id}"
              data-flat-index="${idx}"
            >
              ${renderSiteBadge(tab)}
              <div class="sim-tab-info">
                <span class="sim-tab-title">${highlightMatch(tab.title, state.query)}</span>
                <span class="sim-tab-url">${highlightMatch(tab.url, state.query)} · ${escapeHtml(tab.windowLabel)}</span>
              </div>
              <span class="sim-tab-tag">${escapeHtml(state.viewMode === 'ai' ? tab.site : tab.tag)}</span>
              <div class="sim-row-actions">
                <button
                  type="button"
                  class="sim-row-btn ${pinned ? 'is-pinned' : ''}"
                  data-pin-btn="${tab.id}"
                  aria-label="${pinned ? '取消置顶' : '置顶'}：${escapeHtml(tab.title)}"
                >${pinned ? '已置顶' : '置顶'}</button>
                <button
                  type="button"
                  class="sim-row-btn sim-row-close"
                  data-close-btn="${tab.id}"
                  aria-label="关闭标签页：${escapeHtml(tab.title)}"
                  title="关闭（可用后悔药恢复）"
                >×</button>
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <div class="sim-group-block">
          <div class="sim-group-head">
            ${state.viewMode === 'ai' ? `<span class="sim-group-dot" style="--group-color:${groupColor}" aria-hidden="true"></span>` : ''}
            <span>${escapeHtml(groupName)}</span>
            ${state.viewMode === 'ai' ? `<span class="sim-group-count">${items.length} 页</span>` : ''}
          </div>
          ${rowsHtml}
        </div>
      `;
    })
    .join('');

  listEl.innerHTML = html;
  if (animateFlip) playFlip(listEl, firstMap);

  // 行事件：悬停高亮、点击切换、桌面拖拽置顶
  listEl.querySelectorAll('.sim-tab-row').forEach((row) => {
    const tabId = row.dataset.tabId;
    const flatIndex = Number(row.dataset.flatIndex);

    row.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('button')) return;
      if (e.pointerType !== 'mouse' || window.innerWidth <= 980) return;
      startRowDrag(e, tabId, row);
    });

    row.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (dragSession && dragSession.moved) return;
      state.selectedIndex = flatIndex;
      activateTab(tabId);
    });
  });

  listEl.querySelectorAll('[data-pin-btn]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      pinTab(btn.dataset.pinBtn);
    });
  });

  listEl.querySelectorAll('[data-close-btn]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeDemoTab(btn.dataset.closeBtn);
    });
  });

  renderFooter();
}

function activateTab(tabId) {
  const tab = getTabById(tabId);
  if (!tab) return;
  if (state.webSearchMode) {
    state.webSearchMode = false;
  }
  const filtered = state.historyStack.filter((id) => id !== tabId);
  filtered.unshift(tabId);
  state.historyStack = filtered.slice(0, 20);
  const orderedIdx = getOrderedFilteredTabs().findIndex((t) => t.id === tabId);
  if (orderedIdx !== -1) {
    state.selectedIndex = orderedIdx;
  }
  renderList();
  renderFooter();
}

function switchToLastTab() {
  const currentId = state.historyStack[0];
  const targetId = state.historyStack.slice(1).find((id) => getTabById(id) && id !== currentId);
  if (!targetId) return;
  activateTab(targetId);
}

function closeDemoTab(tabId) {
  const idx = state.tabs.findIndex((t) => t.id === tabId);
  if (idx === -1) return;
  const [removed] = state.tabs.splice(idx, 1);
  state.closedTabs.unshift(removed);
  state.historyStack = state.historyStack.filter((id) => id !== tabId);
  const pinnedIdx = findPinnedIndex(tabId);
  if (pinnedIdx !== -1) state.pinnedSlots[pinnedIdx] = null;
  renderDock();
  renderCategoryBar();
  renderList({ animateFlip: true });
}

function restoreLastClosed() {
  if (state.closedTabs.length === 0) {
    showToast('没有可恢复的已关闭标签页');
    return;
  }
  const restored = state.closedTabs.shift();
  state.tabs.unshift(restored);
  state.query = '';
  const input = document.getElementById('demo-search-input');
  if (input) input.value = '';
  state.activeCategory = 'all';
  state.selectedIndex = 0;
  renderCategoryBar();
  renderList({ animateFlip: true });
}

function toggleAiGrouping() {
  if (state.isGrouping) return;
  const aiBtn = document.getElementById('sim-ai-btn');
  if (state.viewMode === 'ai') {
    state.viewMode = 'domain';
    state.activeCategory = 'all';
    state.selectedIndex = 0;
    renderCategoryBar();
    renderList({ animateFlip: true });
    return;
  }

  state.isGrouping = true;
  if (aiBtn) aiBtn.classList.add('is-working');
  const delay = isReducedMotion() ? 0 : 380;
  setTimeout(() => {
    state.isGrouping = false;
    if (aiBtn) aiBtn.classList.remove('is-working');
    state.viewMode = 'ai';
    state.activeCategory = 'all';
    state.selectedIndex = 0;
    renderCategoryBar();
    renderList({ animateFlip: true });
  }, delay);
}

// ─── 桌面端指针拖拽置顶（三幕剧动效） ──────────────────────
function startRowDrag(startEvent, tabId, rowEl) {
  const tab = getTabById(tabId);
  if (!tab) return;
  const ghost = document.getElementById('drag-ghost');
  const panel = document.getElementById('sim-panel');
  const startX = startEvent.clientX;
  const startY = startEvent.clientY;
  dragSession = { tabId, moved: false, startX, startY, rowEl };

  const onMove = (e) => {
    if (!dragSession) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!dragSession.moved && Math.hypot(dx, dy) < 8) return;
    if (!dragSession.moved) {
      dragSession.moved = true;
      rowEl.classList.add('is-dragging');
      if (ghost) {
        ghost.innerHTML = `${renderSiteBadge(tab, { style: 'width:20px;height:20px;padding:3px' })}<span>${escapeHtml(tab.title)}</span>`;
        ghost.hidden = false;
      }
    }

    if (ghost) {
      ghost.style.transform = `translate(${e.clientX + 14}px, ${e.clientY - 18}px)`;
    }

    const rect = panel.getBoundingClientRect();
    const nearLeft = e.clientX < rect.left + 72;
    const nearRight = e.clientX > rect.right - 72;
    panel.classList.toggle('sense-left', nearLeft);
    panel.classList.toggle('sense-right', nearRight);

    if (nearLeft || e.clientX < rect.left) {
      state.pinnedSide = 'left';
      syncDockVisibility(true);
    } else if (nearRight || e.clientX > rect.right) {
      state.pinnedSide = 'right';
      syncDockVisibility(true);
    }

    document.querySelectorAll('.dock-slot-wrap').forEach((slotEl) => {
      const sr = slotEl.getBoundingClientRect();
      const hit = e.clientX >= sr.left && e.clientX <= sr.right && e.clientY >= sr.top && e.clientY <= sr.bottom;
      slotEl.classList.toggle('is-drop-target', hit);
    });
  };

  const onUp = (e) => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    panel.classList.remove('sense-left', 'sense-right');
    if (ghost) ghost.hidden = true;
    rowEl.classList.remove('is-dragging');

    const wasMoved = dragSession && dragSession.moved;
    let droppedSlot = -1;
    document.querySelectorAll('.dock-slot-wrap').forEach((slotEl) => {
      if (slotEl.classList.contains('is-drop-target')) {
        droppedSlot = Number(slotEl.dataset.slotIndex);
      }
      slotEl.classList.remove('is-drop-target');
    });

    if (wasMoved) {
      const rect = panel.getBoundingClientRect();
      if (droppedSlot !== -1) {
        pinTab(tabId, droppedSlot, state.pinnedSide);
      } else if (e.clientX < rect.left - 10) {
        pinTab(tabId, -1, 'left');
      } else if (e.clientX > rect.right + 10) {
        pinTab(tabId, -1, 'right');
      } else {
        syncDockVisibility();
      }
    }

    setTimeout(() => {
      dragSession = null;
    }, 0);
  };

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
}

// ─── 重置演示 ──────────────────────────────────────────────
function resetDemo() {
  if (autoTypeTimer) {
    clearInterval(autoTypeTimer);
    autoTypeTimer = null;
  }
  state.query = '';
  state.webSearchMode = false;
  state.viewMode = 'domain';
  state.activeCategory = 'all';
  state.selectedIndex = 0;
  state.tabs = INITIAL_DEMO_TABS.map((t) => ({ ...t }));
  state.closedTabs = INITIAL_CLOSED_TABS.map((t) => ({ ...t }));
  state.historyStack = ['tab-1', 'tab-2'];
  state.pinnedSlots = [null, null, null];
  state.pinnedSide = 'right';
  state.themeMode = state.siteTheme;
  state.themeModeManual = false;
  state.accent = 'blue';
  state.settingsOpen = false;
  const input = document.getElementById('demo-search-input');
  if (input) input.value = '';
  toggleSettingsMenu(false);
  applyThemeAndAccent();
  renderDock();
  renderCategoryBar();
  renderList({ animateFlip: true });
}

function toggleSettingsMenu(force) {
  const menu = document.getElementById('sim-settings-menu');
  const btn = document.getElementById('sim-settings-btn');
  if (!menu || !btn) return;
  const next = typeof force === 'boolean' ? force : !state.settingsOpen;
  state.settingsOpen = next;
  menu.hidden = !next;
  btn.setAttribute('aria-expanded', String(next));
  if (next) {
    syncSegmentedControl(document.getElementById('menu-theme-seg'), { immediate: true });
  }
}

// ─── 自动键入演示 ──────────────────────────────────────────
function demoTypeQuery(targetWord) {
  const input = document.getElementById('demo-search-input');
  if (!input) return;
  if (autoTypeTimer) {
    clearInterval(autoTypeTimer);
    autoTypeTimer = null;
  }
  state.webSearchMode = false;
  state.activeCategory = 'all';
  renderCategoryBar();

  if (isReducedMotion()) {
    state.query = targetWord;
    input.value = targetWord;
    state.selectedIndex = 0;
    renderList();
    input.focus({ preventScroll: true });
    return;
  }

  let idx = 0;
  state.query = '';
  input.value = '';
  renderList();
  input.focus({ preventScroll: true });
  autoTypeTimer = setInterval(() => {
    idx += 1;
    state.query = targetWord.slice(0, idx);
    input.value = state.query;
    state.selectedIndex = 0;
    renderList();
    if (idx >= targetWord.length) {
      clearInterval(autoTypeTimer);
      autoTypeTimer = null;
    }
  }, 110);
}

// ─── 静态内容渲染：细节、快捷键、更新日志、权限 ──────────────
function renderFeatureDetails() {
  const host = document.getElementById('feature-details');
  if (!host) return;
  host.innerHTML = FEATURE_DETAILS.map(
    (item) => `
      <div class="detail-item">
        <span class="eyebrow">${escapeHtml(item.eyebrow)}</span>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.text)}</p>
      </div>
    `
  ).join('');
}

const guideKeyAnimState = new WeakMap();
let lastShortcutsPlatform = null;

function buildGuideKeyHtml(text) {
  const safe = escapeHtml(text);
  return `<kbd class="guide-key" data-key-text="${safe}"><span class="guide-key-text is-current">${safe}</span></kbd>`;
}

function buildShortcutKeysHtml(keys) {
  return keys
    .map((k, i) => `${i > 0 ? '<span aria-hidden="true">+</span>' : ''}${buildGuideKeyHtml(k)}`)
    .join('');
}

function updateGuideKey(kbdEl, nextText, { immediate = false, direction = 1 } = {}) {
  if (kbdEl.dataset.keyText === nextText) return;

  const prevAnim = guideKeyAnimState.get(kbdEl);
  if (prevAnim?.timer) clearTimeout(prevAnim.timer);
  const token = (prevAnim?.token || 0) + 1;
  guideKeyAnimState.set(kbdEl, { token, timer: null });

  if (immediate || isReducedMotion()) {
    kbdEl.querySelectorAll('.guide-key-text.is-exiting').forEach((el) => el.remove());
    kbdEl.classList.remove('is-swapping');
    kbdEl.style.width = '';
    kbdEl.style.transition = '';
    kbdEl.style.removeProperty('--key-dir');
    let currentSpan = kbdEl.querySelector('.guide-key-text.is-current');
    if (!currentSpan) {
      currentSpan = document.createElement('span');
      currentSpan.className = 'guide-key-text is-current';
      kbdEl.appendChild(currentSpan);
    }
    currentSpan.classList.remove('is-entering');
    currentSpan.textContent = nextText;
    kbdEl.dataset.keyText = nextText;
    return;
  }

  const fromWidth = kbdEl.getBoundingClientRect().width;
  kbdEl.querySelectorAll('.guide-key-text.is-exiting').forEach((el) => el.remove());

  const prevSpan = kbdEl.querySelector('.guide-key-text.is-current');
  if (prevSpan) {
    const prevOpacity = getComputedStyle(prevSpan).opacity;
    prevSpan.classList.remove('is-current', 'is-entering');
    prevSpan.classList.add('is-exiting');
    prevSpan.setAttribute('aria-hidden', 'true');
    prevSpan.style.setProperty('--exit-from-opacity', prevOpacity);
  }

  const nextSpan = document.createElement('span');
  nextSpan.className = 'guide-key-text is-current is-entering';
  nextSpan.textContent = nextText;
  kbdEl.appendChild(nextSpan);

  kbdEl.classList.remove('is-swapping');
  kbdEl.style.transition = 'none';
  kbdEl.style.width = 'auto';
  const toWidth = kbdEl.getBoundingClientRect().width;

  kbdEl.dataset.keyText = nextText;
  kbdEl.style.setProperty('--key-dir', String(direction));

  if (Math.abs(toWidth - fromWidth) >= 0.5) {
    kbdEl.style.width = `${fromWidth}px`;
    void kbdEl.offsetWidth;
    kbdEl.style.transition = '';
    kbdEl.classList.add('is-swapping');
    kbdEl.style.width = `${toWidth}px`;
  } else {
    kbdEl.style.transition = '';
    kbdEl.style.width = '';
  }

  const timer = setTimeout(() => {
    const current = guideKeyAnimState.get(kbdEl);
    if (!current || current.token !== token) return;
    current.timer = null;
    if (prevSpan && prevSpan.isConnected) prevSpan.remove();
    kbdEl.querySelectorAll('.guide-key-text.is-exiting').forEach((el) => el.remove());
    nextSpan.classList.remove('is-entering');
    kbdEl.classList.remove('is-swapping');
    kbdEl.style.width = '';
  }, 340);

  guideKeyAnimState.set(kbdEl, { token, timer });
}

function renderShortcuts({ immediate = false } = {}) {
  const host = document.getElementById('shortcut-list');
  if (!host) return;

  if (host.children.length !== SHORTCUTS.length) {
    host.innerHTML = SHORTCUTS.map((row) => {
      const keys = state.platform === 'mac' ? row.mac : row.win;
      return `
        <div class="shortcut-row">
          <div>
            <div class="shortcut-action">${escapeHtml(row.action)}</div>
            <div class="shortcut-detail">${escapeHtml(row.detail)}</div>
          </div>
          <div class="shortcut-keys">${buildShortcutKeysHtml(keys)}</div>
        </div>
      `;
    }).join('');
    lastShortcutsPlatform = state.platform;
  } else {
    const direction = lastShortcutsPlatform === 'win' && state.platform === 'mac' ? -1 : 1;
    Array.from(host.children).forEach((rowEl, rowIdx) => {
      const row = SHORTCUTS[rowIdx];
      const keys = state.platform === 'mac' ? row.mac : row.win;
      const keysHost = rowEl.querySelector('.shortcut-keys');
      if (!keysHost) return;
      const kbdEls = keysHost.querySelectorAll('kbd.guide-key');
      if (kbdEls.length !== keys.length) {
        keysHost.innerHTML = buildShortcutKeysHtml(keys);
        return;
      }
      keys.forEach((keyText, keyIdx) => {
        updateGuideKey(kbdEls[keyIdx], keyText, { immediate, direction });
      });
    });
    lastShortcutsPlatform = state.platform;
  }

  document.querySelectorAll('.platform-btn').forEach((btn) => {
    const active = btn.dataset.platform === state.platform;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  const platformToggle = document.querySelector('.platform-toggle');
  if (platformToggle) {
    ensureSegmentedControl(platformToggle, '.platform-btn.is-active');
    syncSegmentedControl(platformToggle, { immediate });
  }
}

function renderReleaseRowHtml(item) {
  return `
    <article class="release-row">
      <div class="release-meta">
        <span class="release-version">${escapeHtml(item.version)}</span>
        <time class="release-date">${escapeHtml(item.date)}</time>
      </div>
      <div>
        <h3 class="release-title">${escapeHtml(item.title)}</h3>
        <ul class="release-bullets">
          ${item.bullets
            .map((b) => `<li><strong>${escapeHtml(b.lead)}</strong>${escapeHtml(b.text)}</li>`)
            .join('')}
        </ul>
      </div>
    </article>
  `;
}

function syncChangelogExpanded() {
  const extraEl = document.getElementById('changelog-extra');
  const toggleBtn = document.getElementById('changelog-toggle');
  const labelEl = toggleBtn?.querySelector('.changelog-toggle-label');
  const expanded = Boolean(state.changelogExpanded);

  if (extraEl) {
    extraEl.classList.toggle('is-expanded', expanded);
    extraEl.setAttribute('aria-hidden', String(!expanded));
    extraEl.inert = !expanded;
  }

  if (toggleBtn) {
    toggleBtn.setAttribute('aria-expanded', String(expanded));
    const text = expanded ? '收起更早版本' : '展开更早版本（V1.5.5 – V1.5.0）';
    if (labelEl) {
      labelEl.textContent = text;
    } else {
      toggleBtn.textContent = text;
    }
  }
}

function renderChangelog() {
  const host = document.getElementById('changelog-list');
  const moreWrap = document.querySelector('.changelog-more');
  if (!host) return;

  const primary = CHANGELOG.slice(0, 3);
  const earlier = CHANGELOG.slice(3);

  host.innerHTML = [
    ...primary.map(renderReleaseRowHtml),
    earlier.length > 0
      ? `<div class="changelog-extra" id="changelog-extra" aria-hidden="true">
          <div class="changelog-extra-inner">
            <div class="changelog-extra-content">
              ${earlier.map(renderReleaseRowHtml).join('')}
            </div>
          </div>
        </div>`
      : '',
  ].join('');

  if (moreWrap) {
    moreWrap.hidden = earlier.length === 0;
  }

  syncChangelogExpanded();
}

function renderPermissions() {
  const host = document.getElementById('permission-list');
  if (!host) return;
  host.innerHTML = PRIVACY_PERMISSIONS.map(
    (p) => `
      <div class="perm-item">
        <strong>${escapeHtml(p.name)}</strong>
        <span>${escapeHtml(p.desc)}</span>
      </div>
    `
  ).join('');
}

// ─── 首屏动效：飞入、沿边追光、3D 倾斜、多景深弹簧与滚动衔接 ────
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function createSpring(stiffness, damping) {
  return { x: 0, v: 0, target: 0, k: stiffness, c: damping };
}

function stepSpring(spring, dt) {
  const force = -spring.k * (spring.x - spring.target) - spring.c * spring.v;
  spring.v += force * dt;
  spring.x += spring.v * dt;
}

function isSpringSettled(spring, epsilon = 0.001) {
  return Math.abs(spring.x - spring.target) < epsilon && Math.abs(spring.v) < epsilon;
}

function snapSpring(spring, value = spring.target) {
  spring.x = value;
  spring.target = value;
  spring.v = 0;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function setupHeroMotion() {
  const heroSection = document.getElementById('hero-section');
  const stage = document.getElementById('hero-stage');
  const folderBtn = document.getElementById('hero-folder-btn');
  const simLogoBtn = document.getElementById('sim-logo-btn');

  if (stage) {
    stage.dataset.motionIdle = 'true';

    let floatingTimer = null;
    if (isReducedMotion()) {
      stage.classList.add('is-entered');
    } else {
      requestAnimationFrame(() => {
        stage.classList.add('is-entered');
      });
      floatingTimer = setTimeout(() => {
        if (!isReducedMotion()) stage.classList.add('is-floating');
      }, 950);
    }

    // 几何热区 + 多深度二阶弹簧物理引擎（仅非 touch、非 reduced-motion）
    const INNER_RATIO = 1.24;
    const OUTER_RATIO = 1.72;

    const prox = createSpring(165, 25);
    const rim = createSpring(165, 24);
    const sunX = createSpring(130, 21);
    const sunY = createSpring(130, 21);
    const folderX = createSpring(185, 19);
    const folderY = createSpring(185, 19);
    const chip1X = createSpring(235, 18.5);
    const chip1Y = createSpring(235, 18.5);
    const chip2X = createSpring(175, 16.5);
    const chip2Y = createSpring(175, 16.5);
    const chip3X = createSpring(135, 15);
    const chip3Y = createSpring(135, 15);
    const sheenX = createSpring(145, 22);
    const sheenY = createSpring(145, 22);
    const eyeX = createSpring(170, 20);
    const eyeY = createSpring(170, 20);

    const allSprings = [
      prox, rim,
      sunX, sunY,
      folderX, folderY,
      chip1X, chip1Y,
      chip2X, chip2Y,
      chip3X, chip3Y,
      sheenX, sheenY,
      eyeX, eyeY,
    ];

    let rimAngle = 145;
    let targetRimAngle = 145;
    let pointerInWindow = false;
    let lastClientX = 0;
    let lastClientY = 0;
    let rafId = null;
    let lastTime = 0;

    const writeVars = () => {
      const p = clamp(prox.x, 0, 1);
      const r = clamp(rim.x, 0, 1);

      const c1x = clamp(chip1X.x * 26, -16, 24);
      const c1y = chip1Y.x * 20;
      const c1r = chip1X.x * 3.8 - chip1Y.x * 1.4;
      const c1s = 1 + p * 0.032;

      const c2x = clamp(chip2X.x * 22, -22, 16);
      const c2y = chip2Y.x * 17;
      const c2r = -chip2X.x * 3.2 + chip2Y.x * 1.6;
      const c2s = 1 + p * 0.022;

      const c3x = chip3X.x * 16;
      const c3y = chip3Y.x * 14;
      const c3r = chip3X.x * 2.6 - chip3Y.x * 1.8;
      const c3s = 1 + p * 0.015;

      stage.style.setProperty('--prox', p.toFixed(4));
      stage.style.setProperty('--rim-angle', `${rimAngle.toFixed(2)}deg`);
      stage.style.setProperty('--rim-opacity', r.toFixed(4));
      stage.style.setProperty('--sheen-x', `${sheenX.x.toFixed(2)}px`);
      stage.style.setProperty('--sheen-y', `${sheenY.x.toFixed(2)}px`);
      stage.style.setProperty('--sheen-opacity', (p * 0.85).toFixed(4));

      stage.style.setProperty('--sun-x', `${(sunX.x * -9).toFixed(2)}px`);
      stage.style.setProperty('--sun-y', `${(sunY.x * -8).toFixed(2)}px`);
      stage.style.setProperty('--sun-scale', (1 + p * 0.016).toFixed(4));

      stage.style.setProperty('--folder-x', `${(folderX.x * 14).toFixed(2)}px`);
      stage.style.setProperty('--folder-y', `${(folderY.x * 12).toFixed(2)}px`);
      stage.style.setProperty('--folder-rx', `${(-folderY.x * 13).toFixed(2)}deg`);
      stage.style.setProperty('--folder-ry', `${(folderX.x * 14).toFixed(2)}deg`);
      stage.style.setProperty('--folder-scale', (1 + p * 0.03).toFixed(4));
      stage.style.setProperty('--shadow-x', `${(-folderX.x * 14).toFixed(2)}px`);
      stage.style.setProperty('--shadow-y', `${(-folderY.x * 10).toFixed(2)}px`);
      stage.style.setProperty('--gloss-x', `${(folderX.x * 16).toFixed(2)}%`);
      stage.style.setProperty('--gloss-y', `${(folderY.x * 16).toFixed(2)}%`);
      stage.style.setProperty('--eye-x', eyeX.x.toFixed(4));
      stage.style.setProperty('--eye-y', eyeY.x.toFixed(4));

      stage.style.setProperty('--chip1-x', `${c1x.toFixed(2)}px`);
      stage.style.setProperty('--chip1-y', `${c1y.toFixed(2)}px`);
      stage.style.setProperty('--chip1-rot', `${c1r.toFixed(2)}deg`);
      stage.style.setProperty('--chip1-scale', c1s.toFixed(4));

      stage.style.setProperty('--chip2-x', `${c2x.toFixed(2)}px`);
      stage.style.setProperty('--chip2-y', `${c2y.toFixed(2)}px`);
      stage.style.setProperty('--chip2-rot', `${c2r.toFixed(2)}deg`);
      stage.style.setProperty('--chip2-scale', c2s.toFixed(4));

      stage.style.setProperty('--chip3-x', `${c3x.toFixed(2)}px`);
      stage.style.setProperty('--chip3-y', `${c3y.toFixed(2)}px`);
      stage.style.setProperty('--chip3-rot', `${c3r.toFixed(2)}deg`);
      stage.style.setProperty('--chip3-scale', c3s.toFixed(4));

      stage.classList.toggle('is-pointer-active', p > 0.005);
    };

    const setStageRestTargets = () => {
      prox.target = 0;
      rim.target = 0;
      sunX.target = 0;
      sunY.target = 0;
      folderX.target = 0;
      folderY.target = 0;
      chip1X.target = 0;
      chip1Y.target = 0;
      chip2X.target = 0;
      chip2Y.target = 0;
      chip3X.target = 0;
      chip3Y.target = 0;
      sheenX.target = 0;
      sheenY.target = 0;
    };

    const hasActiveMotion = () => {
      if (prox.target > 0 || prox.x > 0.001 || Math.abs(prox.v) > 0.001) return true;
      return allSprings.some((s) => !isSpringSettled(s, 0.001));
    };

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000 || 0.016, 0.032);
      lastTime = now;

      allSprings.forEach((s) => stepSpring(s, dt));

      const angleDelta = ((targetRimAngle - rimAngle + 540) % 360) - 180;
      const angleFollow = 1 - Math.exp(-15 * dt);
      rimAngle += angleDelta * angleFollow;

      const springsSettled = allSprings.every((s) => isSpringSettled(s, 0.001));
      const angleSettled = rim.target <= 0.01 || Math.abs(angleDelta) < 0.08;

      if (springsSettled && angleSettled) {
        allSprings.forEach((s) => snapSpring(s, s.target));
        if (rim.target > 0.01) rimAngle = targetRimAngle;
        writeVars();
        rafId = null;
        stage.dataset.motionIdle = 'true';
        return;
      }

      writeVars();
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId !== null) return;
      lastTime = performance.now();
      stage.dataset.motionIdle = 'false';
      rafId = requestAnimationFrame(tick);
    };

    const releaseStageProximity = () => {
      setStageRestTargets();
      if (hasActiveMotion()) {
        startLoop();
      } else {
        writeVars();
        stage.dataset.motionIdle = 'true';
      }
    };

    const releaseAllMotion = () => {
      pointerInWindow = false;
      setStageRestTargets();
      eyeX.target = 0;
      eyeY.target = 0;
      if (hasActiveMotion()) {
        startLoop();
      } else {
        allSprings.forEach((s) => snapSpring(s, 0));
        writeVars();
        stage.dataset.motionIdle = 'true';
      }
    };

    const resetImmediate = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      pointerInWindow = false;
      allSprings.forEach((s) => snapSpring(s, 0));
      rimAngle = 145;
      targetRimAngle = 145;
      writeVars();
      stage.dataset.motionIdle = 'true';
      stage.classList.remove('is-pointer-active');
    };

    const updateEyeTargetFromClient = (clientX, clientY) => {
      if (isReducedMotion()) {
        eyeX.target = 0;
        eyeY.target = 0;
        return;
      }

      const rect = stage.getBoundingClientRect();
      const scrollOffset = parseFloat(stage.style.getPropertyValue('--hero-scroll') || '0') * 28;
      const fSize = rect.width * 0.63;
      const originX = rect.left + (rect.width - fSize) / 2;
      const originY = rect.top + (rect.height - fSize) / 2 + scrollOffset;

      if (originY + fSize < -40 || originY > window.innerHeight + 40) {
        if (eyeX.target !== 0 || eyeY.target !== 0 || !isSpringSettled(eyeX) || !isSpringSettled(eyeY)) {
          eyeX.target = 0;
          eyeY.target = 0;
          startLoop();
        }
        return;
      }

      const eyeMidX = originX + fSize * 0.4968;
      const eyeMidY = originY + fSize * 0.6069;
      const dx = clientX - eyeMidX;
      const dy = clientY - eyeMidY;
      const dist = Math.hypot(dx, dy);
      const refRadius = Math.max(fSize * 0.55, 1);
      const mag = dist / Math.hypot(dist, refRadius);
      const ux = dist > 0.5 ? dx / dist : 0;
      const uy = dist > 0.5 ? dy / dist : 0;

      eyeX.target = ux * mag;
      eyeY.target = uy * mag;
      startLoop();
    };

    const handlePointerMove = (e) => {
      if (e.pointerType === 'touch' || isReducedMotion()) return;
      if (window.scrollY > window.innerHeight * 0.95) {
        releaseStageProximity();
        return;
      }
      if (e.target && e.target.closest && e.target.closest('.hero-actions')) {
        releaseStageProximity();
        return;
      }

      const rect = stage.getBoundingClientRect();
      const scrollOffset = parseFloat(stage.style.getPropertyValue('--hero-scroll') || '0') * 28;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2 + scrollOffset;
      const radius = Math.max(rect.width * 0.42, 1);

      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const normDist = dist / radius;

      const rawProx = normDist <= INNER_RATIO
        ? 1
        : normDist >= OUTER_RATIO
          ? 0
          : 1 - smoothstep(INNER_RATIO, OUTER_RATIO, normDist);

      if (rawProx <= 0) {
        releaseStageProximity();
        return;
      }

      const dirScale = Math.min(1, dist / Math.max(radius * 0.92, 1));
      const ux = dist > 0.001 ? dx / dist : 0;
      const uy = dist > 0.001 ? dy / dist : 0;
      const tx = ux * dirScale * rawProx;
      const ty = uy * dirScale * rawProx;

      const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);
      if (prox.x < 0.03) {
        rimAngle = angleDeg;
      }
      targetRimAngle = angleDeg;

      const edgeWeight = Math.min(1, Math.max(0.28, (normDist - 0.08) / 0.52));
      const maxSheen = radius * 0.34;

      prox.target = rawProx;
      rim.target = rawProx * edgeWeight;
      sunX.target = tx;
      sunY.target = ty;
      folderX.target = tx;
      folderY.target = ty;
      chip1X.target = tx;
      chip1Y.target = ty;
      chip2X.target = tx;
      chip2Y.target = ty;
      chip3X.target = tx;
      chip3Y.target = ty;
      sheenX.target = ux * Math.min(dist, maxSheen) * rawProx;
      sheenY.target = uy * Math.min(dist, maxSheen) * rawProx;

      startLoop();
    };

    // 全窗口平滑眼神追踪（涵盖左侧文案与圆盘外）
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || isReducedMotion()) return;
      pointerInWindow = true;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      updateEyeTargetFromClient(e.clientX, e.clientY);
    }, { passive: true });

    if (heroSection) {
      heroSection.addEventListener('pointermove', handlePointerMove, { passive: true });
      heroSection.addEventListener('pointerleave', releaseStageProximity, { passive: true });
    }
    document.documentElement.addEventListener('mouseleave', releaseAllMotion, { passive: true });
    document.addEventListener('pointerout', (e) => {
      if (!e.relatedTarget && e.pointerType !== 'touch') releaseAllMotion();
    }, { passive: true });
    window.addEventListener('blur', releaseAllMotion);
    window.addEventListener('resize', () => {
      if (pointerInWindow && !isReducedMotion()) {
        updateEyeTargetFromClient(lastClientX, lastClientY);
      }
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) releaseAllMotion();
    });

    // 动态响应系统「减弱动态效果」切换
    reducedMotionQuery.addEventListener('change', () => {
      if (isReducedMotion()) {
        if (floatingTimer) {
          clearTimeout(floatingTimer);
          floatingTimer = null;
        }
        stage.classList.remove('is-floating');
        stage.style.setProperty('--hero-scroll', '0');
        resetImmediate();
      } else {
        stage.classList.add('is-floating');
      }
    });

    // 滚动衔接：首屏标签轻微向文件夹聚拢，并同步更新眼神方向
    let scrollTicking = false;
    const onScroll = () => {
      if (scrollTicking || isReducedMotion()) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        const progress = Math.max(0, Math.min(1, window.scrollY / 520));
        stage.style.setProperty('--hero-scroll', progress.toFixed(4));
        if (window.scrollY > window.innerHeight * 0.95 && prox.target > 0) {
          releaseStageProximity();
        }
        if (pointerInWindow) {
          updateEyeTargetFromClient(lastClientX, lastClientY);
        }
        scrollTicking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    if (!isReducedMotion()) onScroll();
  }

  // 小黄文件夹彩蛋弹跳
  if (folderBtn) {
    folderBtn.addEventListener('click', () => {
      folderBtn.classList.remove('is-popping');
      void folderBtn.offsetWidth;
      folderBtn.classList.add('is-popping');
    });
  }
  if (simLogoBtn) {
    simLogoBtn.addEventListener('click', () => {
      showToast('YesSir 1.5.8 就在这儿，双击 ⌘/Ctrl 随时唤出');
    });
  }

  // 点击首屏浮动标签：滚动到演示区并定位到对应页面
  document.querySelectorAll('[data-hero-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tabId = btn.dataset.heroTab;
      const demo = document.getElementById('demo');
      if (demo) demo.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      setTimeout(() => {
        state.webSearchMode = false;
        state.viewMode = 'domain';
        state.activeCategory = 'all';
        renderCategoryBar();
        demoTypeQuery('首页');
        const idx = INITIAL_DEMO_TABS.filter((t) => t.title.includes('首页')).findIndex((t) => t.id === tabId);
        if (idx >= 0) state.selectedIndex = idx;
        renderList();
      }, isReducedMotion() ? 0 : 280);
    });
  });
}

// ─── 滚动揭幕与导航高亮 ────────────────────────────────────
function setupScrollRevealAndNav() {
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !isReducedMotion()) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    reveals.forEach((el) => observer.observe(el));
    // 兜底：若视口高度极大或未触发交叉，短暂后确保可见
    setTimeout(() => {
      reveals.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.15) el.classList.add('is-visible');
      });
    }, 500);
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  const navLinks = document.querySelectorAll('[data-nav]');
  const sections = ['demo', 'guide', 'changelog']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length > 0) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.dataset.nav === entry.target.id);
            });
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    sections.forEach((sec) => navObs.observe(sec));
  }
}

// ─── 事件绑定 ──────────────────────────────────────────────
function bindEvents() {
  // 首屏主按钮：试试搜索
  const tryBtn = document.getElementById('hero-try-btn');
  if (tryBtn) {
    tryBtn.addEventListener('click', () => {
      const demo = document.getElementById('demo');
      if (demo) demo.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      setTimeout(() => {
        if (!state.query) demoTypeQuery('首页');
        else document.getElementById('demo-search-input')?.focus({ preventScroll: true });
      }, isReducedMotion() ? 0 : 280);
    });
  }

  // 快捷引导条
  document.querySelectorAll('[data-quick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.quick;
      if (action === 'search') {
        demoTypeQuery('首页');
      } else if (action === 'ai') {
        state.query = '';
        const input = document.getElementById('demo-search-input');
        if (input) input.value = '';
        state.webSearchMode = false;
        if (state.viewMode === 'ai') {
          state.activeCategory = 'all';
          renderCategoryBar();
          renderList({ animateFlip: true });
        } else {
          toggleAiGrouping();
        }
      } else if (action === 'pin') {
        const firstTab = state.tabs[0];
        if (firstTab) pinTab(firstTab.id);
      } else if (action === 'accent') {
        const curIdx = ACCENT_PRESETS.findIndex((p) => p.key === state.accent);
        const nextPreset = ACCENT_PRESETS[(curIdx + 1) % ACCENT_PRESETS.length];
        state.accent = nextPreset.key;
        applyThemeAndAccent();
      } else if (action === 'reset') {
        resetDemo();
      }
    });
  });

  // 搜索框与键盘控制
  const input = document.getElementById('demo-search-input');
  if (input) {
    input.addEventListener('input', () => {
      if (autoTypeTimer) {
        clearInterval(autoTypeTimer);
        autoTypeTimer = null;
      }
      state.query = input.value;
      state.selectedIndex = 0;
      renderList();
    });

    input.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        state.webSearchMode = !state.webSearchMode;
        state.selectedIndex = 0;
        renderList();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const items = getSelectableItems();
        if (items.length === 0) return;
        state.selectedIndex = (state.selectedIndex + 1) % items.length;
        renderList();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const items = getSelectableItems();
        if (items.length === 0) return;
        state.selectedIndex = (state.selectedIndex - 1 + items.length) % items.length;
        renderList();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (state.webSearchMode) {
          const suggestions = buildWebSuggestions(state.query);
          const word = suggestions[state.selectedIndex] || state.query || 'YesSir';
          showToast(`将在新标签页搜索「${word}」`);
        } else {
          const ordered = getOrderedFilteredTabs();
          const tab = ordered[state.selectedIndex];
          if (tab) activateTab(tab.id);
        }
      } else if (e.key === 'Escape') {
        if (state.settingsOpen) {
          toggleSettingsMenu(false);
        } else if (state.webSearchMode) {
          state.webSearchMode = false;
          renderList();
        } else if (state.query) {
          state.query = '';
          input.value = '';
          state.selectedIndex = 0;
          renderList();
        }
      }
    });
  }

  document.getElementById('sim-clear-btn')?.addEventListener('click', () => {
    state.query = '';
    if (input) {
      input.value = '';
      input.focus();
    }
    state.selectedIndex = 0;
    renderList();
  });

  document.getElementById('sim-web-toggle')?.addEventListener('click', () => {
    state.webSearchMode = !state.webSearchMode;
    state.selectedIndex = 0;
    renderList();
  });

  document.getElementById('sim-ai-btn')?.addEventListener('click', toggleAiGrouping);
  document.getElementById('sim-undo-btn')?.addEventListener('click', restoreLastClosed);
  document.getElementById('sim-settings-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSettingsMenu();
  });
  document.getElementById('sim-prev-item')?.addEventListener('click', switchToLastTab);
  document.getElementById('sim-switch-last-btn')?.addEventListener('click', switchToLastTab);

  // 点击面板外部收起设置菜单
  document.addEventListener('click', (e) => {
    if (!state.settingsOpen) return;
    if (e.target.closest('#sim-settings-menu') || e.target.closest('#sim-settings-btn')) return;
    toggleSettingsMenu(false);
  });

  // 面板内支持 Cmd/Ctrl + E 快速切回上一页
  document.getElementById('sim-panel')?.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
      e.preventDefault();
      switchToLastTab();
    }
  });

  // 平台按键切换
  document.querySelectorAll('.platform-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.platform === btn.dataset.platform) return;
      state.platform = btn.dataset.platform;
      renderShortcuts({ immediate: false });
      renderFooter();
    });
  });

  // 一键复制 chrome://extensions
  const copyBtn = document.getElementById('copy-ext-url-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const target = 'chrome://extensions';
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(target);
          copied = true;
        }
      } catch {
        copied = false;
      }
      if (!copied) {
        const ta = document.createElement('textarea');
        ta.value = target;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          copied = document.execCommand('copy');
        } catch {
          copied = false;
        }
        ta.remove();
      }
      copyBtn.textContent = copied ? '已复制' : '请手动复制';
      setTimeout(() => {
        copyBtn.textContent = '复制地址';
      }, 1800);
    });
  }

  // 整站浅色 / 深色模式切换按钮（鼠标点击与键盘 Enter/Space 均触发波纹）
  document.getElementById('site-theme-toggle')?.addEventListener('click', () => {
    const next = pendingSiteTheme === 'dark' ? 'light' : 'dark';
    applySiteTheme(next, { persist: true, transition: 'ripple' });
  });

  // 更新日志展开/收起
  document.getElementById('changelog-toggle')?.addEventListener('click', () => {
    state.changelogExpanded = !state.changelogExpanded;
    syncChangelogExpanded();
  });

  // 系统外观变化联动（后台变化直接就位，不放波纹）
  systemDarkQuery.addEventListener('change', () => {
    if (!state.siteThemeManual) {
      applySiteTheme(systemDarkQuery.matches ? 'dark' : 'light', { persist: false, transition: 'none' });
    }
  });
}

// ─── 动态同步吸顶页头高度（供锚点 scroll-padding-top 与首屏高度使用） ───
function setupHeaderHeightSync() {
  const header = document.getElementById('site-header');
  if (!header) return;
  const sync = () => {
    const height = Math.ceil(header.getBoundingClientRect().height);
    if (height > 0) {
      document.documentElement.style.setProperty('--site-header-height', `${height}px`);
    }
  };
  sync();
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(sync);
    ro.observe(header);
  }
  window.addEventListener('resize', sync, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(sync);
  }
}

// ─── 启动 ──────────────────────────────────────────────────
function init() {
  renderThemeAndAccentControls();
  applySiteTheme(state.siteTheme, { persist: false, transition: 'none' });
  setupHeaderHeightSync();
  renderDock();
  renderCategoryBar();
  renderList();
  renderFeatureDetails();
  renderShortcuts({ immediate: true });
  renderChangelog();
  renderPermissions();
  setupHeroMotion();
  setupScrollRevealAndNav();
  bindEvents();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => syncAllSegmentedControlsImmediate());
  }
}

init();
