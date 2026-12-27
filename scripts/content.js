/* ==========================================================================
   ADDICTION K1LLER - Streamlined Content Script (Option A)
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEYS = [
    'facebook', 'youtube', 'tiktok', 'instagram', 'threads',
    'customBlockedDomains', 'activeSubdomains', 'zappedSelectors',
    'dailyQuotas', 'workSchedule', 'strictFocusUntil', 'trackingData', 'quotaExceededDomains', 'tempUnblocks',
    'tempDomainUnblocks'
  ];

  const DYNAMIC_ZAPPED_STYLE_ID = 'kill-addiction-zapped-stylesheet';
  const BLOCKER_OVERLAY_ID = 'kill-addiction-full-site-blocker-overlay';
  const COUNTDOWN_WIDGET_ID = 'kill-addiction-countdown-widget';

  const DANGEROUS_SELECTORS = new Set([
    '*', 'html', 'body', 'div', 'span', 'p', 'a', 'main', 'section', 'article',
    '[role="main"]', '[role="feed"]', '[role="region"]', '[role="banner"]', '[role="navigation"]',
    '[data-pagelet="root"]', '[data-pagelet="feed"]', '[data-pagelet="groupfeed"]',
    '[data-pagelet="videofeed"]', '[data-pagelet="stories"]',
    '[data-pressable-container="true"]', '[data-pressable-container]',
    'div[data-pressable-container="true"]', 'a[data-pressable-container="true"]',
    'div[role="feed"]', 'div[role="main"]', 'div[role="region"]',
    '[role="dialog"]', '[role="complementary"]', '[role="grid"]', '[role="row"]',
    '[role="textbox"]', '[role="list"]', '[role="listitem"]'
  ]);

  const MULTI_PART_TLDS = new Set([
    'co.uk', 'com.vn', 'edu.vn', 'gov.vn', 'net.vn', 'org.vn', 'co.jp', 'com.au',
    'com.br', 'co.in', 'co.kr', 'com.ng', 'co.nz', 'com.tw', 'com.sg', 'com.hk',
    'org.uk', 'edu.au', 'gov.uk', 'ac.uk', 'com.my', 'com.ph', 'com.tr', 'co.id',
    'com.mx', 'co.th', 'com.sa', 'org.au', 'net.au'
  ]);

  const PLATFORM_RULES = [
    {
      key: 'facebook',
      attr: 'data-kill-facebook',
      match: (h) => h.includes('facebook.com'),
      skip: (p) => p.startsWith('/messages') || p.startsWith('/search'),
      mediaSel: '[role="feed"], [data-pagelet="VideoFeed"], [data-pagelet="WatchFeed"], [data-pagelet="Stories"]',
      bannerSel: '[role="feed"], [data-pagelet="Feed"], [data-pagelet="GroupFeed"]',
      insertBefore: false,
      title: 'News Feed Cleared',
      subtitle: 'Focus on messaging & work. Messenger remains active.'
    },
    {
      key: 'youtube',
      attr: 'data-kill-youtube',
      match: (h) => h.includes('youtube.com'),
      mediaSel: 'ytd-reel-shelf-renderer, ytd-rich-grid-renderer',
      bannerSel: 'ytd-rich-grid-renderer',
      insertBefore: true,
      title: 'YouTube Feed Cleared',
      subtitle: 'Use the search bar directly. Home recommendations are hidden.'
    },
    {
      key: 'tiktok',
      attr: 'data-kill-tiktok',
      match: (h) => h.includes('tiktok.com'),
      skip: (p) => p.startsWith('/messages'),
      mediaSel: '[data-e2e="recommend-feed-container"], [data-e2e="feed-video"]',
      bannerSel: '[data-e2e="recommend-feed-container"], [data-e2e="feed-video"], div[class*="DivFeedContainer"]',
      insertBefore: true,
      title: 'TikTok Feed Cleared',
      subtitle: 'Short video stream hidden. Stay on track.'
    },
    {
      key: 'instagram',
      attr: 'data-kill-instagram',
      match: (h) => h.includes('instagram.com'),
      skip: (p) => p.startsWith('/direct/'),
      mediaSel: 'main[role="main"] article',
      bannerSel: 'main[role="main"] section',
      insertBefore: true,
      title: 'Instagram Feed Cleared',
      subtitle: 'Feed and stories hidden. Direct Messages remain active.'
    },
    {
      key: 'threads',
      attr: 'data-kill-threads',
      match: (h) => h === 'threads.net' || h.endsWith('.threads.net'),
      mediaSel: '[data-pressable-container="true"]',
      bannerSel: '[data-pressable-container="true"]',
      insertBefore: false,
      title: 'Threads Feed Cleared',
      subtitle: 'Timeline posts hidden. Focus on your priorities.'
    }
  ];

  const DEFAULT_CONFIG = {
    facebook: true, youtube: true, tiktok: true, instagram: true, threads: true,
    customBlockedDomains: [], activeSubdomains: [], zappedSelectors: [],
    dailyQuotas: {}, workSchedule: null, strictFocusUntil: 0, trackingData: {},
    quotaExceededDomains: [], tempUnblocks: {}, tempDomainUnblocks: {}
  };

  function cloneDefaultValue(key) {
    const val = DEFAULT_CONFIG[key];
    if (Array.isArray(val)) return [];
    if (val && typeof val === 'object') return {};
    return val;
  }

  // Cached config loaded once on init and updated via chrome.storage.onChanged
  const config = { ...DEFAULT_CONFIG };
  const dirtyKeysFromOnChanged = new Set();
  let isInitialLoadPending = true;

  const RELEVANT_STATE_KEYS = new Set([
    'customBlockedDomains', 'activeSubdomains', 'dailyQuotas',
    'quotaExceededDomains', 'strictFocusUntil', 'workSchedule',
    'tempDomainUnblocks', 'zappedSelectors'
  ]);

  let isInspectMode = false;
  let hoveredElement = null;
  let selectionHistory = [];
  let tooltipHost = null;
  let tooltipTextEl = null;
  let countdownHost = null;
  let countdownShadow = null;
  let countdownTimerId = null;
  let transitionTimerId = null;
  let scheduledTransitionTargetMs = null;
  let lastUrl = window.location.href;
  let mutationObserver = null;
  let mutationDebounceTimer = null;
  let mutationMaxWaitTimer = null;
  let hasAddedElementNodes = false;

  // Zapper cache to avoid redundant selector validation, <style> rewrites, and DOM scans
  let cachedZappedSelectorsRef = null;
  let cachedZappedHost = '';
  let cachedZappedValidSelectors = [];
  let lastZappedCssText = '';
  let hasAppliedZappedState = false;

  // --------------------------------------------------------------------------
  // 1. Domain, Schedule, Quota & Chat Helpers
  // --------------------------------------------------------------------------
  function normalizeHost(host) {
    if (!host || typeof host !== 'string') return '';
    return host.toLowerCase().trim()
      .replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\.$/, '')
      .split('/')[0].split(':')[0];
  }

  function extractRootDomain(host) {
    const clean = normalizeHost(host);
    if (!clean) return '';
    const parts = clean.split('.');
    if (parts.length <= 2) return clean;
    const lastTwo = parts.slice(-2).join('.');
    return MULTI_PART_TLDS.has(lastTwo) && parts.length >= 3 ? parts.slice(-3).join('.') : lastTwo;
  }

  function getCurrentPlatform(host) {
    const clean = normalizeHost(host || window.location.hostname);
    const rule = PLATFORM_RULES.find((r) => r.match(clean));
    return rule ? rule.key : null;
  }

  const CHAT_CONTAINER_SELECTOR = '[data-pagelet="ChatTab"], [role="dialog"], [aria-label="Messenger"], [aria-label="Đoạn chat"], [aria-label="Messaging"], [role="complementary"]';

  function isInsideChat(el) {
    return !!(el && el.closest && el.closest(CHAT_CONTAINER_SELECTOR));
  }

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function isWorkHoursActive(sched) {
    if (!sched || !sched.enabled || !sched.start || !sched.end) return false;
    const timeRe = /^([01]?\d|2[0-3]):([0-5]\d)$/;
    const sMatch = String(sched.start).trim().match(timeRe);
    const eMatch = String(sched.end).trim().match(timeRe);
    if (!sMatch || !eMatch) return false;
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    const start = Number(sMatch[1]) * 60 + Number(sMatch[2]);
    const end = Number(eMatch[1]) * 60 + Number(eMatch[2]);
    return start <= end ? cur >= start && cur < end : cur >= start || cur < end;
  }

  const DOMAIN_GROUPS = [
    ['facebook.com', 'fb.com', 'fb.watch'],
    ['youtube.com', 'youtu.be'],
    ['x.com', 'twitter.com'],
    ['instagram.com', 'instagr.am'],
    ['reddit.com', 'redd.it'],
    ['tiktok.com', 'vm.tiktok.com'],
    ['threads.net', 'threads.com']
  ];

  function getDomainGroupMembers(domain) {
    const clean = normalizeHost(domain);
    if (!clean) return [];
    for (const group of DOMAIN_GROUPS) {
      if (group.includes(clean)) return group;
    }
    return [clean];
  }

  function sanitizeRedirectUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
      if (!parsed.hostname || !parsed.hostname.trim()) return '';
      return parsed.href;
    } catch (e) {
      return '';
    }
  }

  function isSafeRedirectTarget(
    redirectUrl,
    blockedList,
    quotaExceededDomains,
    activeSubdomains,
    workSchedule,
    strictFocusUntil
  ) {
    const safeUrl = sanitizeRedirectUrl(redirectUrl);
    if (!safeUrl) return false;
    const parsed = new URL(safeUrl);
    const host = normalizeHost(parsed.hostname);
    const path = (parsed.pathname || '/').toLowerCase();
    if (checkActiveSubdomain(host, path, activeSubdomains)) return true;
    if (checkDailyQuotaExceeded(host, config.dailyQuotas, config.trackingData, quotaExceededDomains)) return false;
    if (checkCustomDomainBlock(host, path, blockedList, workSchedule, strictFocusUntil)) return false;
    return true;
  }

  function checkCustomDomainBlock(host, path, blockedList, workSchedule, strictFocusUntil) {
    if (!Array.isArray(blockedList) || !host) return null;
    const cleanHost = normalizeHost(host);
    const cleanPath = (path || '/').toLowerCase().trim();
    for (const raw of blockedList) {
      let patternStr = raw;
      let scope = 'always';
      let redirectUrl = '';
      if (raw && typeof raw === 'object') {
        patternStr = raw.pattern;
        scope = raw.scope === 'work' || raw.scope === 'strict' ? raw.scope : 'always';
        redirectUrl = sanitizeRedirectUrl(raw.redirectUrl);
      }
      if (scope === 'work' && !isWorkHoursActive(workSchedule)) continue;
      if (scope === 'strict' && !(strictFocusUntil && Date.now() < strictFocusUntil)) continue;
      if (!patternStr || typeof patternStr !== 'string') continue;

      const ruleStr = patternStr.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\.$/, '');
      const idx = ruleStr.indexOf('/');
      let ruleHost = (idx === -1 ? ruleStr : ruleStr.slice(0, idx)).split(':')[0];
      let rulePath = idx === -1 ? '' : ruleStr.slice(idx).split('?')[0].split('#')[0];
      if (ruleHost.startsWith('*.')) ruleHost = ruleHost.slice(2);
      if (!ruleHost) continue;

      if (rulePath.length > 1 && rulePath.endsWith('/')) rulePath = rulePath.slice(0, -1);
      if (!rulePath || rulePath === '/') {
        const candidates = getDomainGroupMembers(ruleHost);
        if (candidates.some((member) => cleanHost === member || cleanHost.endsWith('.' + member))) {
          return { pattern: ruleHost, redirectUrl };
        }
        continue;
      }

      const hostMatch = cleanHost === ruleHost || cleanHost.endsWith('.' + ruleHost);
      if (!hostMatch) continue;
      if (cleanPath === rulePath || cleanPath.startsWith(rulePath + '/') ||
        (rulePath.endsWith('*') && cleanPath.startsWith(rulePath.slice(0, -1)))) {
        return { pattern: ruleHost + rulePath, redirectUrl };
      }
    }
    return null;
  }

  function checkActiveSubdomain(host, path, activeList) {
    if (!Array.isArray(activeList) || !host) return false;
    const cleanHost = normalizeHost(host);
    const cleanPath = (path || '/').toLowerCase().trim();
    for (const item of activeList) {
      if (!item || typeof item !== 'string') continue;
      const ruleStr = item.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\.$/, '');
      const idx = ruleStr.indexOf('/');
      let ruleHost = (idx === -1 ? ruleStr : ruleStr.slice(0, idx)).split(':')[0];
      let rulePath = idx === -1 ? '' : ruleStr.slice(idx).split('?')[0].split('#')[0];
      if (ruleHost.startsWith('*.')) ruleHost = ruleHost.slice(2);
      if (!(cleanHost === ruleHost || cleanHost.endsWith('.' + ruleHost))) continue;
      if (rulePath.length > 1 && rulePath.endsWith('/')) rulePath = rulePath.slice(0, -1);
      if (!rulePath || rulePath === '/') return true;
      if (cleanPath === rulePath || cleanPath.startsWith(rulePath + '/') ||
        (rulePath.endsWith('*') && cleanPath.startsWith(rulePath.slice(0, -1)))) return true;
    }
    return false;
  }

  function isTempDomainUnblocked(host, path, tempDomainUnblocks) {
    if (!tempDomainUnblocks || typeof tempDomainUnblocks !== 'object' || !host) return false;
    const cleanHost = normalizeHost(host);
    const cleanPath = (path || '/').toLowerCase().trim();
    const now = Date.now();

    for (const [rawPattern, info] of Object.entries(tempDomainUnblocks)) {
      if (!rawPattern || !info || typeof info.expireTime !== 'number' || info.expireTime <= now) continue;
      const ruleStr = String(rawPattern).toLowerCase().trim()
        .replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\.$/, '');
      const idx = ruleStr.indexOf('/');
      let ruleHost = (idx === -1 ? ruleStr : ruleStr.slice(0, idx)).split(':')[0];
      let rulePath = idx === -1 ? '' : ruleStr.slice(idx).split('?')[0].split('#')[0];
      if (ruleHost.startsWith('*.')) ruleHost = ruleHost.slice(2);
      if (!ruleHost) continue;

      if (rulePath.length > 1 && rulePath.endsWith('/')) rulePath = rulePath.slice(0, -1);
      if (!rulePath || rulePath === '/') {
        const candidates = getDomainGroupMembers(ruleHost);
        if (candidates.some((member) => cleanHost === member || cleanHost.endsWith('.' + member))) {
          return true;
        }
        continue;
      }

      const hostMatch = cleanHost === ruleHost || cleanHost.endsWith('.' + ruleHost);
      if (!hostMatch) continue;
      if (cleanPath === rulePath || cleanPath.startsWith(rulePath + '/') ||
        (rulePath.endsWith('*') && cleanPath.startsWith(rulePath.slice(0, -1)))) {
        return true;
      }
    }
    return false;
  }

  function checkDailyQuotaExceeded(host, dailyQuotas, trackingData, quotaExceededDomains) {
    if (!host) return null;
    const cleanHost = normalizeHost(host);
    const rootDom = extractRootDomain(cleanHost);

    if (Array.isArray(quotaExceededDomains)) {
      for (const d of quotaExceededDomains) {
        const cleanD = normalizeHost(d);
        const members = getDomainGroupMembers(cleanD);
        if (cleanD && (members.includes(cleanHost) || (rootDom && members.includes(rootDom)))) {
          const quotaMins = (dailyQuotas && (dailyQuotas[cleanD] || dailyQuotas[cleanHost] || dailyQuotas[rootDom])) || 0;
          return { domain: cleanD, quotaMins };
        }
      }
    }
    if (!dailyQuotas || typeof dailyQuotas !== 'object') return null;

    const currentMembers = getDomainGroupMembers(rootDom || cleanHost);
    let targetRule = null;
    for (const member of [cleanHost, ...currentMembers]) {
      if (dailyQuotas[member] !== undefined) { targetRule = member; break; }
    }
    const quotaMins = targetRule ? Number(dailyQuotas[targetRule]) : 0;
    if (!targetRule || Number.isNaN(quotaMins) || quotaMins <= 0) return null;

    const todayEntry = trackingData && trackingData[getTodayKey()];
    const todayDomains = todayEntry && todayEntry.domains;
    if (todayDomains) {
      const todayWhitelisted = (todayEntry && todayEntry.whitelistedDomains) || {};
      const ruleMembers = getDomainGroupMembers(targetRule);
      const spentSec = ruleMembers.reduce((sum, m) => sum + Math.max(0, (todayDomains[m] || 0) - (todayWhitelisted[m] || 0)), 0);
      if (spentSec >= quotaMins * 60) return { domain: targetRule, quotaMins, spentSec };
    }
    return null;
  }

  function matchesRuleDomain(ruleDomain, currentHost) {
    if (!ruleDomain) return true; // Legacy string rules without domain
    const cleanRule = normalizeHost(ruleDomain);
    const cleanHost = normalizeHost(currentHost);
    return !!(cleanRule && cleanHost && (cleanHost === cleanRule || cleanHost.endsWith('.' + cleanRule)));
  }

  function freezeMedia(target) {
    if (!target) return;
    try {
      const media = [];
      if (target.matches && target.matches('video, audio')) media.push(target);
      if (target.querySelectorAll) media.push(...target.querySelectorAll('video, audio'));
      media.forEach((m) => {
        try { m.pause(); m.muted = true; m.removeAttribute('autoplay'); } catch (e) {}
      });
    } catch (e) {}
  }

  const hasChromeStorage = () => typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

  // --------------------------------------------------------------------------
  // 2. Unified Blocker Overlay (Closed Shadow DOM)
  // --------------------------------------------------------------------------
  function renderBlockerOverlay({ badge, title, body, isQuota = false }) {
    const mount = document.body || document.documentElement;
    if (!mount) return;
    const kind = isQuota ? 'quota' : 'block';
    const existing = document.getElementById(BLOCKER_OVERLAY_ID);
    if (existing) {
      if (existing.getAttribute('data-kind') === kind) return;
      existing.remove();
    }

    const accent = isQuota ? '#0284c7' : '#e11d48';
    const host = document.createElement('div');
    host.id = BLOCKER_OVERLAY_ID;
    host.setAttribute('data-kind', kind);
    host.style.cssText = 'all:initial !important; position:fixed !important; inset:0 !important; z-index:2147483647 !important; display:block !important;';

    const shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `
      <style>
        :host { all:initial; position:fixed; inset:0; z-index:2147483647; display:block; }
        * { box-sizing:border-box; margin:0; padding:0; }
        .wrap { width:100vw; height:100vh; display:flex; align-items:center; justify-content:center; padding:24px; background:#0f172a; color:#f8fafc; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; }
        .card { width:100%; max-width:440px; padding:32px 28px; border-radius:12px; background:#1e293b; border:1px solid #334155; text-align:center; }
        .badge { display:inline-block; font-size:11px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:${accent}; border:1px solid ${accent}; padding:3px 10px; border-radius:999px; margin-bottom:14px; }
        h1 { font-size:20px; font-weight:700; margin-bottom:10px; color:#f8fafc; }
        p { font-size:14px; line-height:1.55; color:#cbd5e1; margin-bottom:22px; }
        button { background:${accent}; color:#fff; border:none; border-radius:8px; padding:9px 20px; font-size:13px; font-weight:600; cursor:pointer; }
        button:hover { opacity:0.9; }
        @media (prefers-color-scheme: light) {
          .wrap { background:#f1f5f9; color:#0f172a; }
          .card { background:#fff; border-color:#cbd5e1; }
          h1 { color:#0f172a; }
          p { color:#475569; }
        }
      </style>
      <div class="wrap"><div class="card">
        <div class="badge" id="ka-badge"></div>
        <h1 id="ka-title"></h1>
        <p id="ka-body"></p>
        <button type="button" id="ka-close">Close Tab (Ctrl + W)</button>
      </div></div>
    `;
    shadow.getElementById('ka-badge').textContent = badge;
    shadow.getElementById('ka-title').textContent = title;
    shadow.getElementById('ka-body').textContent = body;
    shadow.getElementById('ka-close').onclick = () => window.close();
    mount.appendChild(host);
  }

  function removeBlockerOverlay() {
    const el = document.getElementById(BLOCKER_OVERLAY_ID);
    if (el) el.remove();
  }

  // --------------------------------------------------------------------------
  // 3. Collapse-Only Zapper Stylesheet (Domain-Scoped)
  // --------------------------------------------------------------------------
  function hasStableSelectorAnchor(selector) {
    return /#[a-zA-Z0-9_\\-]+|\[[^\]]+\]|\.[a-zA-Z0-9_\\-]+/.test(selector);
  }

  function sanitizeZappedSelectors(selectors) {
    if (!Array.isArray(selectors)) return [];
    return selectors.filter((item) => {
      const sel = typeof item === 'object' && item !== null ? item.selector : item;
      if (!sel || typeof sel !== 'string') return false;
      const clean = sel.trim().toLowerCase();
      return Boolean(
        clean &&
        !DANGEROUS_SELECTORS.has(clean) &&
        !/^[a-z]+$/i.test(clean) &&
        hasStableSelectorAnchor(clean)
      );
    });
  }

  function isValidCssSelector(sel) {
    if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
      try {
        return CSS.supports(`selector(${sel})`);
      } catch (e) {}
    }
    try {
      document.querySelector(sel);
      return true;
    } catch (e) {
      return false;
    }
  }

  function getValidZappedSelectorsForHost(selectors, currentHost) {
    if (selectors === cachedZappedSelectorsRef && currentHost === cachedZappedHost) {
      return { valid: cachedZappedValidSelectors, changed: false };
    }
    const valid = [];
    sanitizeZappedSelectors(selectors).forEach((item) => {
      if (typeof item === 'object' && !matchesRuleDomain(item.domain, currentHost)) return;
      const sel = (typeof item === 'object' ? item.selector : item).trim();
      if (sel && isValidCssSelector(sel)) valid.push(sel);
    });
    cachedZappedSelectorsRef = selectors;
    cachedZappedHost = currentHost;
    cachedZappedValidSelectors = valid;
    return { valid, changed: true };
  }

  function clearAppliedZappedState() {
    try {
      const styleEl = document.getElementById(DYNAMIC_ZAPPED_STYLE_ID);
      if (styleEl) styleEl.remove();
      if (hasAppliedZappedState || styleEl) {
        document.querySelectorAll('.kill-addiction-zapped-collapsed').forEach((el) => {
          el.classList.remove('kill-addiction-zapped-collapsed');
        });
      }
    } catch (e) {
      // Ignore DOM errors during cleanup
    } finally {
      hasAppliedZappedState = false;
      lastZappedCssText = '';
    }
  }

  function applyZappedSelectors(selectors, forceDomScan = false) {
    const currentHost = window.location.hostname;
    const { valid, changed } = getValidZappedSelectorsForHost(selectors, currentHost);

    if (valid.length === 0) {
      clearAppliedZappedState();
      return;
    }

    if (!forceDomScan && !changed) return;

    const matched = new Set();
    valid.forEach((sel) => {
      try {
        document.querySelectorAll(sel).forEach((el) => {
          if (!changed && el.classList.contains('kill-addiction-zapped-collapsed')) return;
          if (!isInsideChat(el)) {
            matched.add(el);
            el.classList.add('kill-addiction-zapped-collapsed');
            freezeMedia(el);
          }
        });
      } catch (e) {}
    });

    if (changed && hasAppliedZappedState) {
      try {
        document.querySelectorAll('.kill-addiction-zapped-collapsed').forEach((el) => {
          if (!matched.has(el)) {
            el.classList.remove('kill-addiction-zapped-collapsed');
          }
        });
      } catch (e) {}
    }

    hasAppliedZappedState = changed ? matched.size > 0 : (hasAppliedZappedState || matched.size > 0);
  }

  // --------------------------------------------------------------------------
  // 4. Platform Banners & Conditional Countdown Ticker
  // --------------------------------------------------------------------------
  function createBanner(platform, title, subtitle) {
    const host = document.createElement('div');
    host.id = `kill-addiction-${platform}-banner`;
    host.style.cssText = 'all:initial !important; display:block !important; width:100% !important; margin:24px auto !important;';
    const shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `
      <style>
        .card { max-width:480px; margin:0 auto; padding:28px 20px; border-radius:12px; background:#0f172a; border:1px solid #334155; text-align:center; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; }
        h3 { margin:0 0 8px; color:#f43f5e; font-size:18px; font-weight:700; }
        p { margin:0; color:#94a3b8; font-size:13.5px; line-height:1.5; }
      </style>
      <div class="card"><h3></h3><p></p></div>
    `;
    shadow.querySelector('h3').textContent = title;
    shadow.querySelector('p').textContent = subtitle;
    return host;
  }

  function removeBanner(platform) {
    const el = document.getElementById(`kill-addiction-${platform}-banner`);
    if (el) el.remove();
  }

  function removeCountdownWidget() {
    document.getElementById(COUNTDOWN_WIDGET_ID)?.remove();
    countdownHost = null;
    countdownShadow = null;
  }

  function stopCountdownTicker() {
    if (countdownTimerId) {
      clearInterval(countdownTimerId);
      countdownTimerId = null;
    }
    removeCountdownWidget();
  }

  function renderCountdownWidget(rem) {
    const mount = document.body || document.documentElement;
    if (!mount) return;
    if (!countdownHost || !countdownShadow || !document.getElementById(COUNTDOWN_WIDGET_ID)) {
      removeCountdownWidget();
      countdownHost = document.createElement('div');
      countdownHost.id = COUNTDOWN_WIDGET_ID;
      countdownHost.style.cssText = 'all:initial !important; position:fixed !important; top:20px !important; right:20px !important; z-index:2147483647 !important; pointer-events:none !important;';
      countdownShadow = countdownHost.attachShadow({ mode: 'closed' });
      countdownShadow.innerHTML = `
        <style>.pill{min-width:52px;padding:6px 12px;border-radius:999px;background:#0f172a;border:2px solid #22c55e;color:#f8fafc;font:700 13px/1 ui-monospace,SFMono-Regular,Menlo,monospace;text-align:center;}</style>
        <div class="pill" id="ka-timer"></div>
      `;
      mount.appendChild(countdownHost);
    }
    const pill = countdownShadow.getElementById('ka-timer');
    if (pill) {
      pill.textContent = `${rem}s`;
      pill.style.borderColor = rem <= 5 ? '#ef4444' : rem <= 10 ? '#eab308' : '#22c55e';
    }
  }

  function syncCountdownTicker() {
    const platform = getCurrentPlatform();
    const expireTime = platform && config.tempUnblocks?.[platform]?.expireTime;
    if (!expireTime || expireTime <= Date.now()) {
      stopCountdownTicker();
      return;
    }
    const tick = () => {
      const rem = Math.ceil((expireTime - Date.now()) / 1000);
      if (rem <= 0) {
        stopCountdownTicker();
        window.location.reload();
      } else if (rem <= 15) {
        renderCountdownWidget(rem);
      } else {
        removeCountdownWidget();
      }
    };
    if (countdownTimerId) clearInterval(countdownTimerId);
    tick();
    countdownTimerId = setInterval(tick, 1000);
  }

  function scheduleNextStateTransition() {
    const now = Date.now();
    let soonest = Infinity;

    if (typeof config.strictFocusUntil === 'number' && config.strictFocusUntil > now) {
      soonest = Math.min(soonest, config.strictFocusUntil);
    }

    if (config.tempDomainUnblocks && typeof config.tempDomainUnblocks === 'object') {
      for (const info of Object.values(config.tempDomainUnblocks)) {
        if (info && typeof info.expireTime === 'number' && info.expireTime > now) {
          soonest = Math.min(soonest, info.expireTime);
        }
      }
    }

    const sched = config.workSchedule;
    if (sched && sched.enabled) {
      for (const rawTime of [sched.start, sched.end]) {
        if (typeof rawTime !== 'string') continue;
        const m = /^(\d{1,2}):(\d{2})$/.exec(rawTime.trim());
        if (!m) continue;
        const h = Number(m[1]);
        const min = Number(m[2]);
        if (h < 0 || h > 23 || min < 0 || min > 59) continue;
        const d = new Date(now);
        d.setHours(h, min, 0, 0);
        if (d.getTime() <= now) d.setDate(d.getDate() + 1);
        soonest = Math.min(soonest, d.getTime());
      }
    }

    if (soonest === Infinity) {
      if (transitionTimerId) {
        clearTimeout(transitionTimerId);
        transitionTimerId = null;
      }
      scheduledTransitionTargetMs = null;
      return;
    }

    if (soonest === scheduledTransitionTargetMs) return;

    if (transitionTimerId) {
      clearTimeout(transitionTimerId);
      transitionTimerId = null;
    }
    scheduledTransitionTargetMs = soonest;
    const MAX_DELAY = 24 * 60 * 60 * 1000;
    const delayMs = Math.min(Math.max(0, soonest - now) + 250, MAX_DELAY);
    transitionTimerId = setTimeout(() => {
      transitionTimerId = null;
      scheduledTransitionTargetMs = null;
      applyState();
    }, delayMs);
  }

  // --------------------------------------------------------------------------
  // 5. Main State Application (Zero storage IPC calls)
  // --------------------------------------------------------------------------
  function applyState(options = {}) {
    const html = document.documentElement;
    if (!html) return;
    const host = normalizeHost(window.location.hostname);
    const path = window.location.pathname;
    const forceZappedDomScan = options.forceZappedDomScan === true;

    try {
      // 1. Subdomain / Path whitelist & temporary Emergency Pass unblock
      if (
        checkActiveSubdomain(host, path, config.activeSubdomains) ||
        isTempDomainUnblocked(host, path, config.tempDomainUnblocks)
      ) {
        ['data-kill-custom-blocked', ...PLATFORM_RULES.map((r) => r.attr)].forEach((a) => html.removeAttribute(a));
        removeBlockerOverlay();
        PLATFORM_RULES.forEach((r) => removeBanner(r.key));
        clearAppliedZappedState();
        return;
      }

      // 2. Daily quota check
      const quota = checkDailyQuotaExceeded(host, config.dailyQuotas, config.trackingData, config.quotaExceededDomains);
      if (quota) {
        html.setAttribute('data-kill-custom-blocked', 'true');
        renderBlockerOverlay({
          badge: 'Daily Quota Reached',
          title: 'Time limit reached for today',
          body: `You have used your ${quota.quotaMins > 0 ? `${quota.quotaMins}-minute ` : ''}daily quota on ${quota.domain}. Close this tab and return to your work.`,
          isQuota: true
        });
        applyZappedSelectors(config.zappedSelectors, forceZappedDomScan);
        return;
      }

      // 3. Full-site / profile custom block check
      const matchedRule = checkCustomDomainBlock(host, path, config.customBlockedDomains, config.workSchedule, config.strictFocusUntil);
      if (matchedRule) {
        if (
          matchedRule.redirectUrl &&
          isSafeRedirectTarget(
            matchedRule.redirectUrl,
            config.customBlockedDomains,
            config.quotaExceededDomains,
            config.activeSubdomains,
            config.workSchedule,
            config.strictFocusUntil
          )
        ) {
          window.location.replace(matchedRule.redirectUrl);
          return;
        }
        html.setAttribute('data-kill-custom-blocked', 'true');
        renderBlockerOverlay({
          badge: 'Site Blocked',
          title: 'Stay focused',
          body: `${matchedRule.pattern} is on your block list. Close this tab and get back to what matters.`,
          isQuota: false
        });
        applyZappedSelectors(config.zappedSelectors, forceZappedDomScan);
        return;
      }

      html.removeAttribute('data-kill-custom-blocked');
      removeBlockerOverlay();

      // Feed blocking removed by user preference — keep sites clean except custom blocks, quotas & Zapper
      PLATFORM_RULES.forEach((rule) => {
        html.removeAttribute(rule.attr);
        removeBanner(rule.key);
      });
      html.removeAttribute('data-is-ig-direct');

      // 5. Collapse-only user zapped selectors (domain-scoped)
      applyZappedSelectors(config.zappedSelectors, forceZappedDomScan);
    } finally {
      scheduleNextStateTransition();
    }
  }

  function loadConfig() {
    if (!hasChromeStorage()) {
      isInitialLoadPending = false;
      applyState();
      return;
    }
    chrome.storage.local.get(STORAGE_KEYS, (res) => {
      isInitialLoadPending = false;
      if (!res) {
        applyState();
        return;
      }
      Object.keys(res).forEach((k) => {
        if (STORAGE_KEYS.includes(k) && !dirtyKeysFromOnChanged.has(k)) {
          config[k] = res[k];
        }
      });
      if (!dirtyKeysFromOnChanged.has('zappedSelectors')) {
        const raw = Array.isArray(res.zappedSelectors) ? res.zappedSelectors : [];
        const sanitized = sanitizeZappedSelectors(raw);
        config.zappedSelectors = sanitized;
        if (sanitized.length !== raw.length) chrome.storage.local.set({ zappedSelectors: sanitized });
      }
      dirtyKeysFromOnChanged.clear();
      const legacyStyleEl = document.getElementById(DYNAMIC_ZAPPED_STYLE_ID);
      if (legacyStyleEl) legacyStyleEl.remove();
      applyState({ forceZappedDomScan: true });
      syncCountdownTicker();
    });
  }

  // --------------------------------------------------------------------------
  // 6. Lean Collapse-Only Element Picker (TOGGLE_INSPECT / Alt+Z)
  // --------------------------------------------------------------------------
  function showToast(message) {
    const mount = document.body || document.documentElement;
    if (!mount) return;
    const toast = document.createElement('div');
    toast.style.cssText = 'all:initial !important; position:fixed !important; bottom:24px !important; left:50% !important; transform:translateX(-50%) !important; z-index:2147483647 !important; pointer-events:none !important;';
    const shadow = toast.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `<style>.t{background:#0f172a;color:#f8fafc;border:1px solid #38bdf8;padding:8px 16px;border-radius:999px;font:600 12.5px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;}</style><div class="t"></div>`;
    shadow.querySelector('.t').textContent = message;
    mount.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
  }

  function ensureTooltip() {
    if (tooltipHost) return;
    tooltipHost = document.createElement('div');
    tooltipHost.id = 'kill-addiction-selector-tooltip';
    tooltipHost.style.cssText = 'all:initial !important; position:fixed !important; z-index:2147483647 !important; display:none; pointer-events:none !important;';
    const shadow = tooltipHost.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `<style>.tip{background:#0f172a;color:#38bdf8;border:1px solid #38bdf8;border-radius:6px;padding:4px 10px;max-width:380px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 11px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;}</style><div class="tip" id="ka-tip"></div>`;
    tooltipTextEl = shadow.getElementById('ka-tip');
    (document.body || document.documentElement)?.appendChild(tooltipHost);
  }

  function removeTooltip() {
    if (tooltipHost) tooltipHost.remove();
    tooltipHost = null;
    tooltipTextEl = null;
  }

  function generateSelector(el) {
    if (!el || el.nodeType !== 1) return '';
    const esc = (v) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(v) : v);

    if (el.id && !/\d{4,}/.test(el.id) && !/^[a-z0-9]{10,}$/i.test(el.id)) return `#${esc(el.id)}`;

    for (const attr of ['data-e2e', 'data-testid', 'data-test-id', 'data-component', 'data-qa', 'data-id', 'aria-label', 'name']) {
      const val = el.getAttribute(attr);
      if (!val) continue;
      const cand = `${el.tagName.toLowerCase()}[${attr}="${esc(val)}"]`;
      try {
        const n = document.querySelectorAll(cand).length;
        if (n >= 1 && n <= 4) return cand;
      } catch (e) {}
    }

    if (el.tagName === 'A' && el.getAttribute('href') && /\/(shorts|reels|watch|explore)/.test(el.getAttribute('href'))) {
      const hrefVal = el.getAttribute('href').split('?')[0];
      const escapedHref = hrefVal.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      const cand = `a[href*="${escapedHref}"]`;
      try {
        const n = document.querySelectorAll(cand).length;
        if (n >= 1 && n <= 4) return cand;
      } catch (e) {}
    }

    if (typeof el.className === 'string') {
      const stable = el.className.split(/\s+/).filter((c) =>
        c && !/^(css-|r-|kill-|sc-)/.test(c) &&
        !/^[a-zA-Z0-9]{10,}$/.test(c) && !/^x[0-9a-zA-Z]{5,}/.test(c) && !/_[a-zA-Z0-9]{5,}$/.test(c)
      );
      if (stable.length > 0) {
        const cand = `${el.tagName.toLowerCase()}.${esc(stable[0])}`;
        try { if (document.querySelectorAll(cand).length <= 4) return cand; } catch (e) {}
      }
    }

    const parts = [];
    for (let curr = el, depth = 0; curr && curr.nodeType === 1 && curr.tagName !== 'BODY' && curr.tagName !== 'HTML' && depth < 4; curr = curr.parentElement, depth++) {
      if (curr.id && !/\d{4,}/.test(curr.id) && !/^[a-z0-9]{10,}$/i.test(curr.id)) {
        parts.unshift(`#${esc(curr.id)}`);
        break;
      }
      const tag = curr.tagName.toLowerCase();
      const parent = curr.parentElement;
      const sameTag = parent ? Array.from(parent.children).filter((c) => c.tagName === curr.tagName) : [];
      parts.unshift(sameTag.length > 1 ? `${tag}:nth-of-type(${sameTag.indexOf(curr) + 1})` : tag);
    }
    return parts.join(' > ');
  }

  function updateTooltip(el, prefix = '') {
    if (!tooltipHost || !tooltipTextEl || !el) return;
    tooltipTextEl.textContent = `${prefix}${generateSelector(el) || el.tagName.toLowerCase()}`;
    tooltipHost.style.display = 'block';
  }

  function isExtensionElement(el) {
    if (!el) return false;
    if (el.id && el.id.startsWith('kill-addiction-')) return true;
    return !!(el.closest && el.closest('[id^="kill-addiction-"]'));
  }

  function commitZap(targetEl) {
    if (!targetEl || isExtensionElement(targetEl)) return;
    targetEl.classList.remove('kill-addiction-highlight');
    if (isInsideChat(targetEl)) {
      disableInspectMode();
      showToast('Cannot hide elements inside chat');
      return;
    }

    const selector = generateSelector(targetEl);
    if (!selector) {
      disableInspectMode();
      return;
    }

    if (sanitizeZappedSelectors([selector]).length === 0) {
      disableInspectMode();
      showToast('Selector is too broad or unstable to hide');
      return;
    }

    const domain = normalizeHost(window.location.hostname);
    const nextList = sanitizeZappedSelectors(config.zappedSelectors).filter((item) => {
      const s = typeof item === 'object' ? item.selector : item;
      const d = typeof item === 'object' ? normalizeHost(item.domain) : '';
      return !(s === selector && d === domain);
    });
    nextList.push({ selector, mode: 'collapse', domain, createdAt: Date.now() });
    config.zappedSelectors = nextList;

    if (hasChromeStorage()) chrome.storage.local.set({ zappedSelectors: nextList });
    applyZappedSelectors(nextList, true);
    disableInspectMode();
    showToast(`Hidden: ${selector}`);
  }

  const onMouseMove = (e) => {
    if (isInspectMode && tooltipHost) {
      tooltipHost.style.left = `${e.clientX + 14}px`;
      tooltipHost.style.top = `${e.clientY + 14}px`;
    }
  };
  const onMouseOver = (e) => {
    if (!isInspectMode) return;
    if (e.target === document.body || e.target === document.documentElement) return;
    if (isExtensionElement(e.target)) return;
    e.stopPropagation();
    hoveredElement?.classList.remove('kill-addiction-highlight');
    hoveredElement = e.target;
    selectionHistory = [];
    hoveredElement.classList.add('kill-addiction-highlight');
    updateTooltip(hoveredElement);
  };
  const onMouseOut = () => {
    if (!isInspectMode) return;
    hoveredElement?.classList.remove('kill-addiction-highlight');
    hoveredElement = null;
    if (tooltipHost) tooltipHost.style.display = 'none';
  };
  const onClick = (e) => {
    if (!isInspectMode) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    if (hoveredElement) commitZap(hoveredElement);
  };
  const onKeyDown = (e) => {
    if (!isInspectMode) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      disableInspectMode();
      return;
    }
    const target = e.target;
    if (target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable
    )) {
      return;
    }
    if (e.key === 'Enter' && hoveredElement) {
      e.preventDefault();
      commitZap(hoveredElement);
    } else if (/^(w|W|ArrowUp)$/.test(e.key) && hoveredElement?.parentElement) {
      const parent = hoveredElement.parentElement;
      if (parent !== document.body && parent !== document.documentElement) {
        e.preventDefault();
        hoveredElement.classList.remove('kill-addiction-highlight');
        selectionHistory.push(hoveredElement);
        hoveredElement = parent;
        hoveredElement.classList.add('kill-addiction-highlight');
        updateTooltip(hoveredElement, '[W] ');
      }
    } else if (/^(s|S|ArrowDown)$/.test(e.key) && selectionHistory.length > 0) {
      e.preventDefault();
      hoveredElement?.classList.remove('kill-addiction-highlight');
      hoveredElement = selectionHistory.pop();
      hoveredElement.classList.add('kill-addiction-highlight');
      updateTooltip(hoveredElement, '[S] ');
    }
  };

  function enableInspectMode() {
    if (isInspectMode) return;
    isInspectMode = true;
    selectionHistory = [];
    ensureTooltip();
    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('mouseover', onMouseOver, true);
    document.addEventListener('mouseout', onMouseOut, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKeyDown, true);
    if (document.body) document.body.style.cursor = 'crosshair';
    showToast('Picker active: Click to hide, W/S resize, Esc exit');
  }

  function disableInspectMode() {
    isInspectMode = false;
    selectionHistory = [];
    document.removeEventListener('mousemove', onMouseMove, true);
    document.removeEventListener('mouseover', onMouseOver, true);
    document.removeEventListener('mouseout', onMouseOut, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKeyDown, true);
    if (document.body) document.body.style.cursor = '';
    hoveredElement?.classList.remove('kill-addiction-highlight');
    hoveredElement = null;
    removeTooltip();
  }

  const isEditableTarget = (el) => !!(el && (
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    el.isContentEditable ||
    (el.closest && el.closest('[contenteditable="true"], [role="textbox"]'))
  ));

  document.addEventListener('keydown', (e) => {
    if (!e.altKey || (e.key !== 'z' && e.key !== 'Z')) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey || (e.getModifierState && e.getModifierState('AltGraph'))) return;
    if (isEditableTarget(e.target) || isEditableTarget(document.activeElement)) return;
    e.preventDefault();
    if (isInspectMode) disableInspectMode();
    else enableInspectMode();
  });

  // --------------------------------------------------------------------------
  // 7. Observer, Message Handlers & Boot
  // --------------------------------------------------------------------------
  function handleUrlChange() {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      applyState({ forceZappedDomScan: true });
      syncCountdownTicker();
    }
  }

  function hasDailyQuotaForCurrentHost() {
    const quotas = config.dailyQuotas;
    if (!quotas || typeof quotas !== 'object') return false;
    const cleanHost = normalizeHost(window.location.hostname);
    if (!cleanHost) return false;
    const rootDom = extractRootDomain(cleanHost);
    const candidates = [cleanHost, ...getDomainGroupMembers(rootDom || cleanHost)];
    return candidates.some((m) => m && Number(quotas[m]) > 0);
  }

  function startObserver() {
    if (!document.body || mutationObserver) return;
    const flush = () => {
      if (mutationDebounceTimer) {
        clearTimeout(mutationDebounceTimer);
        mutationDebounceTimer = null;
      }
      if (mutationMaxWaitTimer) {
        clearTimeout(mutationMaxWaitTimer);
        mutationMaxWaitTimer = null;
      }
      if (document.hidden) return;
      const shouldScanDom = hasAddedElementNodes;
      hasAddedElementNodes = false;
      applyState({ forceZappedDomScan: shouldScanDom });
    };
    mutationObserver = new MutationObserver((mutations) => {
      handleUrlChange();
      if (!hasAddedElementNodes && Array.isArray(mutations)) {
        for (const m of mutations) {
          if (m.addedNodes && m.addedNodes.length > 0) {
            for (let i = 0; i < m.addedNodes.length; i++) {
              if (m.addedNodes[i].nodeType === 1) {
                hasAddedElementNodes = true;
                break;
              }
            }
          }
          if (hasAddedElementNodes) break;
        }
      }
      if (mutationDebounceTimer) clearTimeout(mutationDebounceTimer);
      mutationDebounceTimer = setTimeout(flush, 200);
      if (!mutationMaxWaitTimer) {
        mutationMaxWaitTimer = setTimeout(flush, 500);
      }
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });
  }

  loadConfig();
  window.addEventListener('popstate', handleUrlChange);
  window.addEventListener('pagehide', () => {
    if (isInspectMode) disableInspectMode();
    if (countdownTimerId) {
      clearInterval(countdownTimerId);
      countdownTimerId = null;
    }
    if (mutationDebounceTimer) {
      clearTimeout(mutationDebounceTimer);
      mutationDebounceTimer = null;
    }
    if (mutationMaxWaitTimer) {
      clearTimeout(mutationMaxWaitTimer);
      mutationMaxWaitTimer = null;
    }
    if (transitionTimerId) {
      clearTimeout(transitionTimerId);
      transitionTimerId = null;
    }
    scheduledTransitionTargetMs = null;
    if (mutationObserver) {
      mutationObserver.disconnect();
      mutationObserver = null;
    }
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      startObserver();
      applyState({ forceZappedDomScan: true });
      syncCountdownTicker();
    }
  });
  if (document.body) startObserver();
  else document.addEventListener('DOMContentLoaded', startObserver);

  if (hasChromeStorage() && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      let shouldApplyState = false;
      let zappedChanged = false;
      Object.keys(changes).forEach((k) => {
        if (!STORAGE_KEYS.includes(k)) return;
        if (isInitialLoadPending) dirtyKeysFromOnChanged.add(k);
        config[k] = changes[k].newValue === undefined ? cloneDefaultValue(k) : changes[k].newValue;
        if (RELEVANT_STATE_KEYS.has(k)) shouldApplyState = true;
        if (k === 'zappedSelectors') zappedChanged = true;
      });
      if (!shouldApplyState && changes.trackingData && hasDailyQuotaForCurrentHost()) {
        shouldApplyState = true;
      }
      if (shouldApplyState) {
        applyState({ forceZappedDomScan: zappedChanged });
      }
      if (changes.tempUnblocks) syncCountdownTicker();
    });
  }

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
      if (!req || !req.action) return;
      if (req.action === 'TOGGLE_INSPECT') {
        if (isInspectMode) { disableInspectMode(); sendResponse({ status: 'INSPECT_DISABLED' }); }
        else { enableInspectMode(); sendResponse({ status: 'INSPECT_ENABLED' }); }
      } else if (req.action === 'RESET_ZAPPED') {
        const cleanHost = normalizeHost(window.location.hostname);
        const nextList = req.scope === 'all'
          ? []
          : (config.zappedSelectors || []).filter((item) => {
            if (!item) return false;
            if (typeof item === 'string') return true;
            const itemDomain = normalizeHost(item.domain);
            if (!itemDomain) return true;
            return itemDomain !== cleanHost;
          });
        config.zappedSelectors = nextList;
        if (hasChromeStorage()) chrome.storage.local.set({ zappedSelectors: nextList });
        document.querySelectorAll('.kill-addiction-zapped-collapsed, .kill-addiction-zapped').forEach((el) => {
          el.classList.remove('kill-addiction-zapped-collapsed', 'kill-addiction-zapped');
          el.style.removeProperty('display');
        });
        applyZappedSelectors(nextList, true);
        showToast('Reset hidden elements for this site');
        sendResponse({ status: 'ZAPPED_RESET' });
      } else if (req.action === 'TEMP_UNBLOCK_EXPIRED') {
        const platform = req.platform || getCurrentPlatform();
        if (platform && config.tempUnblocks && config.tempUnblocks[platform]) {
          delete config.tempUnblocks[platform];
        }
        stopCountdownTicker();
        applyState();
        sendResponse({ status: 'TEMP_UNBLOCK_EXPIRED_HANDLED' });
      } else if (req.action === 'QUOTA_EXCEEDED') {
        const cleanHost = normalizeHost(window.location.hostname);
        const path = window.location.pathname;
        if (
          checkActiveSubdomain(cleanHost, path, config.activeSubdomains) ||
          isTempDomainUnblocked(cleanHost, path, config.tempDomainUnblocks)
        ) {
          sendResponse({ status: 'QUOTA_SKIPPED_WHITELISTED' });
          return;
        }
        const reqDom = normalizeHost(req.domain);
        const rootDom = extractRootDomain(cleanHost);
        const reqMembers = reqDom ? getDomainGroupMembers(reqDom) : [];
        if (!reqDom || reqMembers.includes(cleanHost) || (rootDom && reqMembers.includes(rootDom))) {
          let mins = req.quotaMinutes || req.mins || 0;
          if (!mins && config.dailyQuotas && typeof config.dailyQuotas === 'object') {
            const candidates = [
              ...getDomainGroupMembers(reqDom || cleanHost),
              cleanHost,
              rootDom
            ];
            for (const m of candidates) {
              if (m && config.dailyQuotas[m] > 0) {
                mins = Number(config.dailyQuotas[m]);
                break;
              }
            }
          }
          document.documentElement?.setAttribute('data-kill-custom-blocked', 'true');
          renderBlockerOverlay({
            badge: 'Daily Quota Reached',
            title: 'Time limit reached for today',
            body: `You have used your ${mins > 0 ? `${mins}-minute ` : ''}daily quota on ${reqDom || cleanHost}. Close this tab and return to your work.`,
            isQuota: true
          });
          applyZappedSelectors(config.zappedSelectors);
        }
        sendResponse({ status: 'QUOTA_BLOCKED_APPLIED' });
      }
    });
  }
})();
