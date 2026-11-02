/* ==========================================================================
   ADDICTION K1LLER - Background Service Worker & Root Domain Time Tracking
   ========================================================================== */

// --- Cross-Context Broadcast Channel ---
const coreBus = new BroadcastChannel('addiction_k1ller_bus');

coreBus.onmessage = (event) => {
  try {
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.action === 'SYNC_DNR') {
      syncDNRRules();
    } else if (data.action === 'UPDATE_BADGE') {
      updateActionBadge();
    } else if (data.action === 'FORCE_FLUSH') {
      flushActiveTime();
    }
  } catch (err) {
    console.error('[coreBus] Error in onmessage:', err);
  }
};

// --- Storage API Helpers (Promisified) ---
function getStorage(keys) {
  return new Promise((resolve) => {
    chrome.storage.local.get(keys, (res) => {
      resolve(res || {});
    });
  });
}

function setStorage(obj) {
  return new Promise((resolve) => {
    chrome.storage.local.set(obj, () => {
      resolve();
    });
  });
}

// Active tracking session state
let activeSession = {
  domain: null,
  startTime: null
};

// Queue mutex to serialize flushActiveTime executions and prevent race conditions
let flushQueue = Promise.resolve();

// Extract clean Root Domain (e.g., m.facebook.com -> facebook.com, news.ycombinator.com -> ycombinator.com)
function extractRootDomain(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);

    // Only track valid HTTP and HTTPS websites
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return null;
    }

    let host = parsed.hostname.toLowerCase().trim().replace(/\.$/, '');

    if (!host || host === 'null' || host === 'undefined') {
      return null;
    }

    // IP address detection (IPv4 / IPv6)
    if (/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(host) || host.startsWith('[')) {
      return host;
    }

    const parts = host.replace(/^www\./, '').split('.');
    if (parts.length <= 2) {
      return parts.join('.');
    }

    // Extended international multi-part TLDs list
    const multiPartTlds = [
      'co.uk', 'com.vn', 'edu.vn', 'gov.vn', 'net.vn', 'org.vn', 'co.jp', 'com.au', 'com.br', 'co.in',
      'co.kr', 'com.ng', 'co.nz', 'com.tw', 'com.sg', 'com.hk', 'org.uk', 'edu.au', 'gov.uk', 'ac.uk',
      'com.my', 'com.ph', 'com.tr', 'co.id', 'com.mx', 'co.th', 'com.sa', 'org.au', 'net.au'
    ];
    const lastTwo = parts.slice(-2).join('.');

    if (multiPartTlds.includes(lastTwo) && parts.length >= 3) {
      return parts.slice(-3).join('.');
    }

    return parts.slice(-2).join('.');
  } catch (e) {
    return null;
  }
}

// Get today's date formatted as YYYY-MM-DD
function getTodayKey() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Clean legacy invalid "null" / "undefined" domain keys from trackingData
function sanitizeTrackingData(trackingData) {
  if (!trackingData || typeof trackingData !== 'object') return trackingData;

  Object.keys(trackingData).forEach((dateKey) => {
    const dayData = trackingData[dateKey];
    if (dayData && dayData.domains) {
      ['null', 'undefined', '', 'false'].forEach((badKey) => {
        if (badKey in dayData.domains) {
          const badSec = dayData.domains[badKey] || 0;
          delete dayData.domains[badKey];
          if (dayData.totalSeconds && badSec > 0) {
            dayData.totalSeconds = Math.max(0, dayData.totalSeconds - badSec);
          }
        }
      });
    }
  });

  return trackingData;
}

// Notify open tabs of a specific domain when its quota is exceeded
function notifyDomainTabsQuotaExceeded(domain) {
  try {
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach((t) => {
        if (t.id && t.url) {
          const tabDomain = extractRootDomain(t.url);
          if (tabDomain === domain) {
            chrome.tabs.sendMessage(t.id, { action: 'QUOTA_EXCEEDED', domain }).catch(() => {});
          }
        }
      });
    });
  } catch (e) {
    console.error('Error notifying tabs on quota exceeded:', e);
  }
}

// Check window focused state safely (checks focused === true and state !== 'minimized')
async function isWindowFocusedAndActive(windowId) {
  if (!windowId || windowId === chrome.windows.WINDOW_ID_NONE) return false;
  try {
    const win = await chrome.windows.get(windowId);
    return !!(win && win.focused && win.state !== 'minimized');
  } catch (e) {
    return false;
  }
}

// Flush current active domain time to storage with Promise serialization to prevent Race Conditions
function flushActiveTime() {
  flushQueue = flushQueue.then(() => _flushActiveTimeInternal()).catch((err) => {
    console.error('Error in flushActiveTime:', err);
  });
  return flushQueue;
}

async function _flushActiveTimeInternal() {
  if (!activeSession.domain || !activeSession.startTime) return;

  const validDom = String(activeSession.domain).trim();
  if (!validDom || validDom === 'null' || validDom === 'undefined' || validDom === 'false') {
    activeSession.domain = null;
    activeSession.startTime = null;
    return;
  }

  const now = Date.now();
  let durationSec = Math.floor((now - activeSession.startTime) / 1000);
  activeSession.startTime = now; // reset anchor immediately

  if (durationSec <= 0) return;

  // Protect against PC Sleep / Hibernate / Suspension gap (ticker interval is 5s)
  if (durationSec > 30) {
    durationSec = 5;
  }

  const todayKey = getTodayKey();
  const currentHour = new Date().getHours();

  const { trackingData: rawTracking, dailyQuotas, quotaExceededDomains: rawExceeded } = await getStorage([
    'trackingData',
    'dailyQuotas',
    'quotaExceededDomains'
  ]);

  let trackingData = sanitizeTrackingData(rawTracking || {});
  if (!trackingData[todayKey]) {
    trackingData[todayKey] = {
      totalSeconds: 0,
      domains: {},
      hourly: new Array(24).fill(0)
    };
  }

  const dayData = trackingData[todayKey];
  if (!dayData.hourly) {
    dayData.hourly = new Array(24).fill(0);
  }
  if (!dayData.domains) {
    dayData.domains = {};
  }

  dayData.totalSeconds = (dayData.totalSeconds || 0) + durationSec;
  dayData.domains[validDom] = (dayData.domains[validDom] || 0) + durationSec;
  dayData.hourly[currentHour] = (dayData.hourly[currentHour] || 0) + durationSec;

  const toSet = { trackingData };

  // Evaluate dailyQuotas for today
  if (dailyQuotas && typeof dailyQuotas === 'object') {
    const exceededSet = new Set(Array.isArray(rawExceeded) ? rawExceeded : []);
    let updatedExceeded = false;
    let currentDomainExceededNow = false;

    for (const [dom, quotaMins] of Object.entries(dailyQuotas)) {
      const quotaSec = (Number(quotaMins) || 0) * 60;
      const spentSec = dayData.domains[dom] || 0;
      if (quotaSec > 0 && spentSec >= quotaSec) {
        if (!exceededSet.has(dom)) {
          exceededSet.add(dom);
          updatedExceeded = true;
        }
        if (dom === validDom) {
          currentDomainExceededNow = true;
        }
      } else {
        if (exceededSet.has(dom)) {
          exceededSet.delete(dom);
          updatedExceeded = true;
        }
      }
    }

    if (updatedExceeded || !rawExceeded) {
      toSet.quotaExceededDomains = Array.from(exceededSet);
    }

    if (currentDomainExceededNow || exceededSet.has(validDom)) {
      notifyDomainTabsQuotaExceeded(validDom);
    }
  }

  await setStorage(toSet);
}

// Switch active domain tracking target safely
async function switchActiveDomain(newUrl) {
  await flushActiveTime();

  const domain = extractRootDomain(newUrl);
  if (domain && domain !== 'null' && domain !== 'undefined') {
    activeSession.domain = domain;
    activeSession.startTime = Date.now();
  } else {
    activeSession.domain = null;
    activeSession.startTime = null;
  }
}

// Check and update work schedule state
async function checkWorkSchedule() {
  try {
    const { workSchedule, isWorkHoursActive: currentActive } = await getStorage(['workSchedule', 'isWorkHoursActive']);
    let isActive = false;

    if (workSchedule && workSchedule.enabled && workSchedule.start && workSchedule.end) {
      const d = new Date();
      const nowMins = d.getHours() * 60 + d.getMinutes();
      const [sH, sM] = workSchedule.start.split(':').map(Number);
      const [eH, eM] = workSchedule.end.split(':').map(Number);
      const startMins = (sH || 0) * 60 + (sM || 0);
      const endMins = (eH || 0) * 60 + (eM || 0);

      if (startMins <= endMins) {
        isActive = nowMins >= startMins && nowMins <= endMins;
      } else {
        // Crosses midnight, e.g. 22:00 - 06:00
        isActive = nowMins >= startMins || nowMins <= endMins;
      }
    }

    if (currentActive !== isActive) {
      await setStorage({ isWorkHoursActive: isActive });
    }
    return isActive;
  } catch (e) {
    console.error('Error checking work schedule:', e);
    return false;
  }
}

// Check expired temporary unblocks
async function checkTempUnblocks() {
  try {
    const { tempUnblocks = {} } = await getStorage(['tempUnblocks']);
    const now = Date.now();
    let modified = false;

    const platforms = Object.keys(tempUnblocks);
    for (const platform of platforms) {
      if (tempUnblocks[platform] && now >= tempUnblocks[platform].expireTime) {
        delete tempUnblocks[platform];
        modified = true;
        await setStorage({ [platform]: true, tempUnblocks });

        // Notify active tabs of that platform to re-enable blocking & reload
        chrome.tabs.query({}, (tabs) => {
          tabs.forEach((t) => {
            if (t.id && t.url && isPlatformUrl(t.url, platform)) {
              chrome.tabs.sendMessage(t.id, { action: 'TEMP_UNBLOCK_EXPIRED', platform }).catch(() => {});
            }
          });
        });
      }
    }
  } catch (e) {
    console.error('Error checking temp unblocks:', e);
  }
}

// Identify whether URL belongs to supported platform
function isPlatformUrl(url, platform) {
  if (!url) return false;
  const lUrl = url.toLowerCase();
  if (platform === 'facebook') return lUrl.includes('facebook.com');
  if (platform === 'youtube') return lUrl.includes('youtube.com');
  if (platform === 'tiktok') return lUrl.includes('tiktok.com');
  if (platform === 'instagram') return lUrl.includes('instagram.com');
  if (platform === 'threads') return lUrl.includes('threads.net');
  return false;
}

// Initialize active domain on service worker start / wake-up
async function initActiveDomain() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab && tab.windowId && (await isWindowFocusedAndActive(tab.windowId)) && tab.url) {
      await switchActiveDomain(tab.url);
      return;
    }
  } catch (e) {}

  activeSession.domain = null;
  activeSession.startTime = null;
}

// Listen to Tab Activation
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    if (await isWindowFocusedAndActive(activeInfo.windowId)) {
      const tab = await chrome.tabs.get(activeInfo.tabId);
      if (tab && tab.url) {
        await switchActiveDomain(tab.url);
        return;
      }
    }
  } catch (e) {}

  await flushActiveTime();
  activeSession.domain = null;
  activeSession.startTime = null;
});

// Listen to Tab URL & Status Changes
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (tab && tab.active && tab.url && tab.windowId) {
    if (await isWindowFocusedAndActive(tab.windowId)) {
      const newDomain = extractRootDomain(tab.url);
      if (newDomain && newDomain !== activeSession.domain) {
        await switchActiveDomain(tab.url);
      }
    }
  }
});

// Listen to Window Focus Changes (check focused and non-minimized)
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    await flushActiveTime();
    activeSession.domain = null;
    activeSession.startTime = null;
  } else {
    try {
      const isFocused = await isWindowFocusedAndActive(windowId);
      if (!isFocused) {
        await flushActiveTime();
        activeSession.domain = null;
        activeSession.startTime = null;
        return;
      }

      const [tab] = await chrome.tabs.query({ active: true, windowId: windowId });
      if (tab && tab.url) {
        await switchActiveDomain(tab.url);
      } else {
        await flushActiveTime();
        activeSession.domain = null;
        activeSession.startTime = null;
      }
    } catch (e) {
      await flushActiveTime();
      activeSession.domain = null;
      activeSession.startTime = null;
    }
  }
});

// Listen to Idle State (e.g. user away for 60s)
chrome.idle.setDetectionInterval(60);
chrome.idle.onStateChanged.addListener(async (newState) => {
  if (newState !== 'active') {
    await flushActiveTime();
    activeSession.domain = null;
    activeSession.startTime = null;
  } else {
    try {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (tab && tab.windowId && (await isWindowFocusedAndActive(tab.windowId)) && tab.url) {
        await switchActiveDomain(tab.url);
        return;
      }
    } catch (e) {}

    activeSession.domain = null;
    activeSession.startTime = null;
  }
});

// --- DeclarativeNetRequest (DNR) Dynamic Rules Synchronization Module ---
// Synchronizes custom blocked domains, daily quota exceeded domains, and active subdomains whitelist at 0ms latency
async function syncDNRRules() {
  if (typeof chrome === 'undefined' || !chrome.declarativeNetRequest || !chrome.declarativeNetRequest.updateDynamicRules) {
    return;
  }

  try {
    const {
      customBlockedDomains = [],
      quotaExceededDomains = [],
      activeSubdomains = []
    } = await getStorage(['customBlockedDomains', 'quotaExceededDomains', 'activeSubdomains']);

    const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
    const removeRuleIds = existingRules.map((r) => r.id);

    const addRules = [];
    let nextId = 1;

    // 1. Whitelist Exceptions (Priority 2: Allow Action)
    // Preserves productive paths and subdomains (e.g., studio.youtube.com, tiktok.com/@my_channel)
    const allowedSet = new Set();
    if (Array.isArray(activeSubdomains)) {
      for (const item of activeSubdomains) {
        if (!item || typeof item !== 'string') continue;
        let cleanItem = item.toLowerCase().trim()
          .replace(/^https?:\/\//, '')
          .replace(/^www\./, '')
          .replace(/\/+$/, '')
          .replace(/\.$/, '');
        if (cleanItem.startsWith('*.')) {
          cleanItem = cleanItem.substring(2);
        }
        if (!cleanItem || allowedSet.has(cleanItem)) continue;
        allowedSet.add(cleanItem);

        // Path-based exceptions vs subdomain/host exceptions
        const filter = cleanItem.includes('/') ? `||${cleanItem}*` : `||${cleanItem}^`;
        addRules.push({
          id: nextId++,
          priority: 2,
          action: {
            type: 'allow'
          },
          condition: {
            urlFilter: filter,
            resourceTypes: ['main_frame', 'sub_frame']
          }
        });
      }
    }

    // 2. Redirect Rules (Priority 1: Redirect to Blocked Landing Page)
    // Intercepts custom blocked domains and quota exceeded domains at the network level
    const blockedSet = new Set();
    const domainsToBlock = [
      ...(Array.isArray(customBlockedDomains) ? customBlockedDomains : []),
      ...(Array.isArray(quotaExceededDomains) ? quotaExceededDomains : [])
    ];

    for (const dom of domainsToBlock) {
      if (!dom || typeof dom !== 'string') continue;
      let cleanDom = dom.toLowerCase().trim()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .replace(/\/.*$/, '')
        .replace(/\.$/, '')
        .split(':')[0];
      if (cleanDom.startsWith('*.')) {
        cleanDom = cleanDom.substring(2);
      }
      if (!cleanDom || blockedSet.has(cleanDom)) continue;
      blockedSet.add(cleanDom);

      const redirectUrl = chrome.runtime.getURL(`options/blocked.html?domain=${encodeURIComponent(cleanDom)}`);
      addRules.push({
        id: nextId++,
        priority: 1,
        action: {
          type: 'redirect',
          redirect: {
            url: redirectUrl
          }
        },
        condition: {
          urlFilter: `||${cleanDom}^`,
          resourceTypes: ['main_frame', 'sub_frame']
        }
      });
    }

    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds,
      addRules
    });

    try {
      coreBus.postMessage({
        type: 'DNR_RULES_SYNCED',
        ruleCount: addRules.length,
        allowCount: allowedSet.size,
        redirectCount: blockedSet.size,
        timestamp: Date.now()
      });
    } catch (e) {}

  } catch (err) {
    console.error('[DNR] Failed to sync dynamic rules:', err);
  }
}

// --- Dynamic Action Badge Module ---
const BADGE_PLATFORMS = ['facebook', 'youtube', 'tiktok', 'instagram', 'threads'];

async function updateActionBadge() {
  if (typeof chrome === 'undefined' || !chrome.action) return;

  try {
    const res = await getStorage(['strictFocusUntil', 'tempUnblocks', ...BADGE_PLATFORMS]);
    const now = Date.now();

    // 1. Deep Work (Strict Focus)
    const isStrictActive = !!(res.strictFocusUntil && typeof res.strictFocusUntil === 'number' && now < res.strictFocusUntil);

    // 2. Temp Unblock (Tạm mở)
    const tempUnblocks = res.tempUnblocks || {};
    const isTempUnblockActive = Object.values(tempUnblocks).some(
      (item) => item && typeof item.expireTime === 'number' && now < item.expireTime
    );

    // 3. Monk Mode (All 5 platforms blocked)
    const allPlatformsBlocked = BADGE_PLATFORMS.every((p) => res[p] !== false);

    let text = '';
    let color = '';

    if (isStrictActive) {
      text = 'LOCK';
      color = '#f43f5e';
    } else if (isTempUnblockActive) {
      text = 'WAIT';
      color = '#f59e0b';
    } else if (allPlatformsBlocked) {
      text = 'MONK';
      color = '#10b981';
    } else {
      text = '';
      color = '';
    }

    await chrome.action.setBadgeText({ text });
    if (text && color) {
      await chrome.action.setBadgeBackgroundColor({ color });
      if (chrome.action.setBadgeTextColor) {
        await chrome.action.setBadgeTextColor({ color: '#ffffff' });
      }
    }

    try {
      coreBus.postMessage({
        type: 'ACTION_BADGE_UPDATED',
        badgeText: text,
        badgeColor: color,
        timestamp: now
      });
    } catch (e) {}
  } catch (err) {
    console.error('Error updating action badge:', err);
  }
}

// --- Keyboard Shortcut Commands Listener (Alt+Z Zapper Mask) ---
if (typeof chrome !== 'undefined' && chrome.commands && chrome.commands.onCommand) {
  chrome.commands.onCommand.addListener(async (command) => {
    if (command === 'toggle-zapper') {
      try {
        const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
        if (tab && tab.id) {
          chrome.tabs.sendMessage(tab.id, { action: 'TOGGLE_INSPECT' }).catch(() => {});
        }
      } catch (err) {
        console.error('Error handling toggle-zapper command:', err);
      }
    }
  });
}

// Listen to storage modifications (e.g., work schedule updated via settings UI)
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;

  if (changes.workSchedule) {
    checkWorkSchedule();
  }

  // Auto-sync DeclarativeNetRequest dynamic rules
  if (changes.customBlockedDomains || changes.quotaExceededDomains || changes.activeSubdomains) {
    syncDNRRules();
  }

  // Auto-update Dynamic Action Badge
  const badgeKeys = ['strictFocusUntil', 'tempUnblocks', ...BADGE_PLATFORMS];
  if (badgeKeys.some((k) => k in changes)) {
    updateActionBadge();
  }
});

// Check expired temporary unblocks every second when worker is awake
setInterval(() => {
  checkTempUnblocks();
}, 1000);

// Flush data periodically (5s) & check window focus
setInterval(async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab && tab.windowId && (await isWindowFocusedAndActive(tab.windowId))) {
      if (tab.url) {
        const dom = extractRootDomain(tab.url);
        if (dom && dom !== activeSession.domain) {
          await switchActiveDomain(tab.url);
        }
      }
    } else {
      // Window lost focus or minimized
      if (activeSession.domain) {
        await flushActiveTime();
        activeSession.domain = null;
        activeSession.startTime = null;
      }
    }
  } catch (e) {}

  if (activeSession.domain) {
    await flushActiveTime();
  }
}, 5000);

// --- Chrome Alarms Engine (Service Worker MV3 Heartbeat & Anti-Hibernation) ---
const ALARM_HEARTBEAT = 'addiction_k1ller_heartbeat';

async function setupAlarms() {
  if (typeof chrome === 'undefined' || !chrome.alarms) return;
  try {
    if (typeof chrome.alarms.get === 'function') {
      chrome.alarms.get(ALARM_HEARTBEAT, (alarm) => {
        if (!alarm && chrome.alarms.create) {
          try {
            chrome.alarms.create(ALARM_HEARTBEAT, { periodInMinutes: 1 });
          } catch (err) {}
        }
      });
    }
  } catch (e) {
    console.error('Error initializing chrome.alarms:', e);
  }
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_HEARTBEAT) {
    await checkTempUnblocks();
    await checkWorkSchedule();
    await flushActiveTime();
    await updateActionBadge();
  }
});

// Sanitize stored zapped selectors to auto-heal any corrupt/dangerous broad rules
function sanitizeStoredZappedSelectors() {
  if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) return;
  chrome.storage.local.get({ zappedSelectors: [] }, (res) => {
    const raw = res.zappedSelectors;
    if (!Array.isArray(raw) || raw.length === 0) return;
    const DANGEROUS = new Set([
      '*', 'html', 'body', 'div', 'span', 'p', 'a', 'main', 'section', 'article',
      '[role="main"]', '[role="feed"]', '[role="region"]', '[role="banner"]', '[role="navigation"]',
      '[data-pagelet="root"]', '[data-pagelet="Feed"]', '[data-pagelet="GroupFeed"]',
      '[data-pagelet="VideoFeed"]', '[data-pagelet="Stories"]',
      '[data-pressable-container="true"]', '[data-pressable-container]',
      'div[data-pressable-container="true"]', 'a[data-pressable-container="true"]',
      'div[role="feed"]', 'div[role="main"]', 'div[role="region"]'
    ]);
    const filtered = raw.filter((item) => {
      const sel = typeof item === 'object' ? item.selector : item;
      if (!sel || typeof sel !== 'string') return false;
      const clean = sel.trim().toLowerCase();
      if (!clean) return false;
      if (DANGEROUS.has(clean)) return false;
      if (/^[a-z]+$/i.test(clean)) return false;
      return true;
    });
    if (filtered.length !== raw.length) {
      chrome.storage.local.set({ zappedSelectors: filtered });
    }
  });
}

// Initialization handlers
chrome.runtime.onInstalled.addListener(() => {
  sanitizeStoredZappedSelectors();
  setupAlarms();
  checkWorkSchedule();
  initActiveDomain();
  syncDNRRules();
  updateActionBadge();
});

chrome.runtime.onStartup.addListener(() => {
  sanitizeStoredZappedSelectors();
  setupAlarms();
  checkWorkSchedule();
  initActiveDomain();
  syncDNRRules();
  updateActionBadge();
});

// Immediate initialization on script load
sanitizeStoredZappedSelectors();
setupAlarms();
checkWorkSchedule();
initActiveDomain();
syncDNRRules();
updateActionBadge();
