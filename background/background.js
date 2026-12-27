/* ==========================================================================
   ADDICTION K1LLER - Background Service Worker & Domain Time Tracking
   ========================================================================== */

const ALARM_HEARTBEAT = 'addiction_k1ller_heartbeat';
const ALARM_TEMP_UNBLOCK = 'addiction_k1ller_temp_unblock';

const MULTI_PART_TLDS = new Set([
  'co.uk', 'com.vn', 'edu.vn', 'gov.vn', 'net.vn', 'org.vn', 'co.jp',
  'com.au', 'com.br', 'co.in', 'co.kr', 'com.ng', 'co.nz', 'com.tw',
  'com.sg', 'com.hk', 'org.uk', 'edu.au', 'gov.uk', 'ac.uk', 'com.my',
  'com.ph', 'com.tr', 'co.id', 'com.mx', 'co.th', 'com.sa', 'org.au', 'net.au'
]);

// --- Storage Helpers ---
function getStorage(keys) {
  return new Promise((resolve) => {
    chrome.storage.local.get(keys, (res) => resolve(res || {}));
  });
}

function setStorage(obj) {
  return new Promise((resolve) => {
    chrome.storage.local.set(obj, () => resolve());
  });
}

// Active tracking session state
let activeSession = {
  domain: null,
  host: null,
  url: null,
  isWhitelisted: false,
  startTime: null
};

// Serializes flushActiveTime calls to prevent read-modify-write races
let flushQueue = Promise.resolve();

// Serializes syncDNRRules calls to prevent overlapping rule updates
let dnrSyncQueue = Promise.resolve();

// Serializes checkTempUnblocks calls to prevent read-modify-write races
let tempUnblockQueue = Promise.resolve();

// Monotonic counter to discard stale async switchActiveDomain results
let sessionSeq = 0;

// Cached DNR rule signature to skip redundant updateDynamicRules calls
let lastSyncedDnrSignature = '';

// In-memory cache of the 6 rule keys used by enforceSpaNavigationBlock
const SPA_RULE_CACHE_KEYS = [
  'customBlockedDomains',
  'quotaExceededDomains',
  'activeSubdomains',
  'tempDomainUnblocks',
  'workSchedule',
  'strictFocusUntil'
];
let spaRuleCache = null;

function normalizeSpaRuleCache(data) {
  const safe = data && typeof data === 'object' ? data : {};
  return {
    customBlockedDomains: Array.isArray(safe.customBlockedDomains) ? safe.customBlockedDomains : [],
    quotaExceededDomains: Array.isArray(safe.quotaExceededDomains) ? safe.quotaExceededDomains : [],
    activeSubdomains: Array.isArray(safe.activeSubdomains) ? safe.activeSubdomains : [],
    tempDomainUnblocks: safe.tempDomainUnblocks && typeof safe.tempDomainUnblocks === 'object' ? safe.tempDomainUnblocks : {},
    workSchedule: safe.workSchedule || null,
    strictFocusUntil: typeof safe.strictFocusUntil === 'number' ? safe.strictFocusUntil : (safe.strictFocusUntil || 0)
  };
}

async function getSpaRuleCache() {
  if (spaRuleCache !== null) return spaRuleCache;
  const data = await getStorage(SPA_RULE_CACHE_KEYS);
  if (spaRuleCache === null) {
    spaRuleCache = normalizeSpaRuleCache(data);
  }
  return spaRuleCache;
}

// Extract normalized hostname for subdomain tracking (e.g., https://www.docs.google.com/a -> docs.google.com)
function extractTrackingHost(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;

    const host = parsed.hostname.toLowerCase().trim().replace(/\.$/, '');
    if (!host || host === 'null' || host === 'undefined') return null;

    // Preserve IPv4 / IPv6 addresses
    if (/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(host) || host.startsWith('[')) {
      return host;
    }

    const clean = host.replace(/^www\./, '');
    if (!clean || clean === 'null' || clean === 'undefined') return null;
    return clean;
  } catch (e) {
    return null;
  }
}

// Extract root domain (e.g., m.facebook.com -> facebook.com)
function extractRootDomain(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;

    const host = parsed.hostname.toLowerCase().trim().replace(/\.$/, '');
    if (!host || host === 'null' || host === 'undefined') return null;

    // Preserve IPv4 / IPv6 addresses
    if (/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(host) || host.startsWith('[')) {
      return host;
    }

    const parts = host.replace(/^www\./, '').split('.');
    if (parts.length <= 2) return parts.join('.');

    const lastTwo = parts.slice(-2).join('.');
    if (MULTI_PART_TLDS.has(lastTwo) && parts.length >= 3) {
      return parts.slice(-3).join('.');
    }
    return parts.slice(-2).join('.');
  } catch (e) {
    return null;
  }
}

function getTodayKey() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Remove legacy invalid domain keys from trackingData
function sanitizeTrackingData(trackingData) {
  if (!trackingData || typeof trackingData !== 'object') return trackingData;

  Object.keys(trackingData).forEach((dateKey) => {
    const dayData = trackingData[dateKey];
    if (!dayData || !dayData.domains) return;
    ['null', 'undefined', '', 'false'].forEach((badKey) => {
      if (badKey in dayData.domains) {
        const badSec = dayData.domains[badKey] || 0;
        delete dayData.domains[badKey];
        if (dayData.totalSeconds && badSec > 0) {
          dayData.totalSeconds = Math.max(0, dayData.totalSeconds - badSec);
        }
      }
    });
  });

  return trackingData;
}

const TRACKING_RETENTION_DAYS = 90;

// Drop daily tracking buckets older than maxDays (default 90 days)
function pruneOldTrackingData(trackingData, maxDays = TRACKING_RETENTION_DAYS) {
  if (!trackingData || typeof trackingData !== 'object') return false;
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - maxDays);
  const cutoffKey = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;

  let pruned = false;
  for (const dateKey of Object.keys(trackingData)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey) && dateKey < cutoffKey) {
      delete trackingData[dateKey];
      pruned = true;
    }
  }
  return pruned;
}

function isPlatformUrl(url, platform) {
  const root = extractRootDomain(url);
  if (!root) return false;
  if (platform === 'facebook') return root === 'facebook.com';
  if (platform === 'youtube') return root === 'youtube.com';
  if (platform === 'tiktok') return root === 'tiktok.com';
  if (platform === 'instagram') return root === 'instagram.com';
  if (platform === 'threads') return root === 'threads.net';
  return false;
}

function notifyDomainTabsQuotaExceeded(domain) {
  try {
    chrome.tabs.query({}, (tabs) => {
      if (!Array.isArray(tabs)) return;
      tabs.forEach((t) => {
        if (t.id && t.url && extractRootDomain(t.url) === domain) {
          chrome.tabs.sendMessage(t.id, { action: 'QUOTA_EXCEEDED', domain }).catch(() => {});
        }
      });
    });
  } catch (e) {
    console.error('Error notifying tabs on quota exceeded:', e);
  }
}

async function isWindowFocusedAndActive(windowId) {
  if (!windowId || windowId === chrome.windows.WINDOW_ID_NONE) return false;
  try {
    const win = await chrome.windows.get(windowId);
    return !!(win && win.focused && win.state !== 'minimized');
  } catch (e) {
    return false;
  }
}

function resetActiveSession() {
  sessionSeq++;
  activeSession.domain = null;
  activeSession.host = null;
  activeSession.url = null;
  activeSession.isWhitelisted = false;
  activeSession.startTime = null;
}

function computeQuotaExceededUpdate(dayData, dailyQuotas, rawExceeded) {
  const prevArr = Array.isArray(rawExceeded) ? rawExceeded : [];
  const prevSet = new Set(prevArr);
  const newSet = new Set();
  const newlyExceeded = [];
  const domainsMap = (dayData && dayData.domains) || {};
  const whitelistedMap =
    dayData && dayData.whitelistedDomains && typeof dayData.whitelistedDomains === 'object'
      ? dayData.whitelistedDomains
      : {};

  if (dailyQuotas && typeof dailyQuotas === 'object') {
    for (const [dom, quotaMins] of Object.entries(dailyQuotas)) {
      const quotaSec = (Number(quotaMins) || 0) * 60;
      if (quotaSec <= 0) continue;
      const groupMembers = getDomainGroupMembers(dom);
      const spentSec = groupMembers.reduce(
        (sum, member) => sum + Math.max(0, (domainsMap[member] || 0) - (whitelistedMap[member] || 0)),
        0
      );
      if (spentSec >= quotaSec) {
        newSet.add(dom);
        if (!prevSet.has(dom)) {
          newlyExceeded.push(dom);
        }
      }
    }
  }

  let changed = !Array.isArray(rawExceeded) || prevSet.size !== newSet.size;
  if (!changed) {
    for (const dom of newSet) {
      if (!prevSet.has(dom)) {
        changed = true;
        break;
      }
    }
  }

  return {
    quotaExceededDomains: Array.from(newSet),
    changed,
    newlyExceeded
  };
}

function reconcileQuotaExceeded() {
  flushQueue = flushQueue
    .then(() => _reconcileQuotaExceededInternal())
    .catch((err) => console.error('Error in reconcileQuotaExceeded:', err));
  return flushQueue;
}

async function _reconcileQuotaExceededInternal() {
  const todayKey = getTodayKey();
  const {
    trackingData: rawTracking,
    dailyQuotas,
    quotaExceededDomains: rawExceeded
  } = await getStorage(['trackingData', 'dailyQuotas', 'quotaExceededDomains']);

  const dayData = rawTracking && rawTracking[todayKey];
  const { quotaExceededDomains, changed, newlyExceeded } = computeQuotaExceededUpdate(
    dayData,
    dailyQuotas,
    rawExceeded
  );

  if (changed) {
    await setStorage({ quotaExceededDomains });
  }

  for (const dom of newlyExceeded) {
    getDomainGroupMembers(dom).forEach((member) => notifyDomainTabsQuotaExceeded(member));
  }
}

// --- Time Tracking & Daily Quotas ---
function flushActiveTime() {
  flushQueue = flushQueue
    .then(() => _flushActiveTimeInternal())
    .catch((err) => console.error('Error in flushActiveTime:', err));
  return flushQueue;
}

async function _flushActiveTimeInternal() {
  if (!activeSession.domain || !activeSession.startTime) return;

  const validDom = String(activeSession.domain).trim();
  if (!validDom || validDom === 'null' || validDom === 'undefined' || validDom === 'false') {
    resetActiveSession();
    return;
  }

  const now = Date.now();
  let durationSec = Math.floor((now - activeSession.startTime) / 1000);
  if (durationSec <= 0) return;
  activeSession.startTime = now;

  // Allow up to 65s for 1-min heartbeat alarm; clamp true sleep/hibernate gaps (>120s) to 5s
  if (durationSec > 120) {
    durationSec = 5;
  } else if (durationSec > 65) {
    durationSec = 65;
  }

  const todayKey = getTodayKey();
  const currentHour = new Date().getHours();

  const {
    trackingData: rawTracking,
    dailyQuotas,
    quotaExceededDomains: rawExceeded,
    activeSubdomains = []
  } = await getStorage(['trackingData', 'dailyQuotas', 'quotaExceededDomains', 'activeSubdomains']);

  const trackingData = sanitizeTrackingData(rawTracking || {});
  if (!trackingData[todayKey]) {
    pruneOldTrackingData(trackingData);
    trackingData[todayKey] = {
      totalSeconds: 0,
      domains: {},
      whitelistedDomains: {},
      hourly: new Array(24).fill(0)
    };
  }

  const dayData = trackingData[todayKey];
  if (!dayData.hourly) dayData.hourly = new Array(24).fill(0);
  if (!dayData.domains) dayData.domains = {};
  if (!dayData.subdomains || typeof dayData.subdomains !== 'object') dayData.subdomains = {};
  if (!dayData.subdomains[validDom] || typeof dayData.subdomains[validDom] !== 'object') {
    dayData.subdomains[validDom] = {};
  }

  const rawHost = activeSession.host ? String(activeSession.host).trim() : '';
  const validHost =
    rawHost && rawHost !== 'null' && rawHost !== 'undefined' && rawHost !== 'false'
      ? rawHost
      : validDom;

  const isWhitelisted = activeSession.url
    ? Boolean(matchesUrlPattern(activeSession.url, activeSubdomains))
    : Boolean(activeSession.isWhitelisted);
  activeSession.isWhitelisted = isWhitelisted;

  dayData.totalSeconds = (dayData.totalSeconds || 0) + durationSec;
  dayData.domains[validDom] = (dayData.domains[validDom] || 0) + durationSec;
  dayData.subdomains[validDom][validHost] = (dayData.subdomains[validDom][validHost] || 0) + durationSec;
  dayData.hourly[currentHour] = (dayData.hourly[currentHour] || 0) + durationSec;
  if (isWhitelisted) {
    if (!dayData.whitelistedDomains || typeof dayData.whitelistedDomains !== 'object') {
      dayData.whitelistedDomains = {};
    }
    dayData.whitelistedDomains[validDom] = (dayData.whitelistedDomains[validDom] || 0) + durationSec;
  }

  const toSet = { trackingData };
  const { quotaExceededDomains, changed, newlyExceeded } = computeQuotaExceededUpdate(
    dayData,
    dailyQuotas,
    rawExceeded
  );
  if (changed) {
    toSet.quotaExceededDomains = quotaExceededDomains;
  }

  await setStorage(toSet);

  // Notify tabs only once when a domain newly exceeds its daily quota
  for (const dom of newlyExceeded) {
    getDomainGroupMembers(dom).forEach((member) => notifyDomainTabsQuotaExceeded(member));
  }
}

async function switchActiveDomain(newUrl) {
  const seq = ++sessionSeq;
  await flushActiveTime();
  if (seq !== sessionSeq) return;

  const domain = extractRootDomain(newUrl);
  if (domain && domain !== 'null' && domain !== 'undefined') {
    const { activeSubdomains = [] } = await getStorage(['activeSubdomains']);
    if (seq !== sessionSeq) return;
    activeSession.domain = domain;
    activeSession.host = extractTrackingHost(newUrl) || domain;
    activeSession.url = newUrl;
    activeSession.isWhitelisted = Boolean(matchesUrlPattern(newUrl, activeSubdomains));
    activeSession.startTime = Date.now();
  } else {
    resetActiveSession();
  }
}

async function initActiveDomain() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab && tab.windowId && (await isWindowFocusedAndActive(tab.windowId)) && tab.url) {
      await switchActiveDomain(tab.url);
      return;
    }
  } catch (e) {}

  resetActiveSession();
}

// --- Temporary Unblocks (Alarm-driven) ---
async function scheduleNextTempUnblockAlarm(tempUnblocksOverride, tempDomainUnblocksOverride) {
  if (typeof chrome === 'undefined' || !chrome.alarms || typeof chrome.alarms.create !== 'function') {
    return;
  }

  try {
    const keysToFetch = [];
    if (tempUnblocksOverride === undefined) keysToFetch.push('tempUnblocks');
    if (tempDomainUnblocksOverride === undefined) keysToFetch.push('tempDomainUnblocks');
    const stored = keysToFetch.length > 0 ? await getStorage(keysToFetch) : {};

    const tempUnblocks =
      tempUnblocksOverride !== undefined ? tempUnblocksOverride : stored.tempUnblocks || {};
    const tempDomainUnblocks =
      tempDomainUnblocksOverride !== undefined
        ? tempDomainUnblocksOverride
        : stored.tempDomainUnblocks || {};

    const now = Date.now();
    let soonest = Infinity;

    for (const source of [tempUnblocks, tempDomainUnblocks]) {
      if (!source || typeof source !== 'object') continue;
      for (const entry of Object.values(source)) {
        if (entry && typeof entry.expireTime === 'number' && entry.expireTime > now) {
          if (entry.expireTime < soonest) soonest = entry.expireTime;
        }
      }
    }

    if (soonest < Infinity) {
      chrome.alarms.create(ALARM_TEMP_UNBLOCK, { when: soonest });
    } else if (typeof chrome.alarms.clear === 'function') {
      chrome.alarms.clear(ALARM_TEMP_UNBLOCK);
    }
  } catch (e) {
    console.error('Error scheduling temp unblock alarm:', e);
  }
}

function checkTempUnblocks() {
  tempUnblockQueue = tempUnblockQueue
    .then(() => _checkTempUnblocksInternal())
    .catch((e) => console.error('Error checking temp unblocks:', e));
  return tempUnblockQueue;
}

async function _checkTempUnblocksInternal() {
  try {
    const { tempUnblocks = {}, tempDomainUnblocks = {} } = await getStorage([
      'tempUnblocks',
      'tempDomainUnblocks'
    ]);
    const now = Date.now();
    const expiredPlatforms = [];
    const updates = {};

    for (const platform of Object.keys(tempUnblocks)) {
      const entry = tempUnblocks[platform];
      if (entry && typeof entry.expireTime === 'number' && entry.expireTime <= now) {
        delete tempUnblocks[platform];
        expiredPlatforms.push(platform);
        updates[platform] = true;
      }
    }

    let domainUnblocksChanged = false;
    for (const pattern of Object.keys(tempDomainUnblocks)) {
      const entry = tempDomainUnblocks[pattern];
      if (entry && typeof entry.expireTime === 'number' && entry.expireTime <= now) {
        delete tempDomainUnblocks[pattern];
        domainUnblocksChanged = true;
      }
    }

    if (expiredPlatforms.length > 0) {
      updates.tempUnblocks = tempUnblocks;
    }
    if (domainUnblocksChanged) {
      updates.tempDomainUnblocks = tempDomainUnblocks;
    }

    if (expiredPlatforms.length > 0 || domainUnblocksChanged) {
      await setStorage(updates);
    }

    if (expiredPlatforms.length > 0) {
      chrome.tabs.query({}, (tabs) => {
        if (!Array.isArray(tabs)) return;
        tabs.forEach((t) => {
          if (!t.id || !t.url) return;
          for (const platform of expiredPlatforms) {
            if (isPlatformUrl(t.url, platform)) {
              chrome.tabs.sendMessage(t.id, { action: 'TEMP_UNBLOCK_EXPIRED', platform }).catch(() => {});
            }
          }
        });
      });
    }

    await scheduleNextTempUnblockAlarm(tempUnblocks, tempDomainUnblocks);
  } catch (e) {
    console.error('Error checking temp unblocks:', e);
  }
}

async function checkEmergencyPassDailyReset() {
  try {
    const { emergencyPassUsage } = await getStorage(['emergencyPassUsage']);
    const todayKey = getTodayKey();
    if (emergencyPassUsage && emergencyPassUsage.date && emergencyPassUsage.date !== todayKey) {
      await setStorage({ emergencyPassUsage: { date: todayKey, used: 0 } });
    }
  } catch (e) {
    console.error('Error resetting emergency pass usage:', e);
  }
}

// --- DeclarativeNetRequest (DNR) Dynamic Rules ---
// --- Domain Groups (shared aliases for Daily Quota & DNR) ---
const DOMAIN_GROUPS = [
  ['facebook.com', 'fb.com', 'fb.watch'],
  ['youtube.com', 'youtu.be'],
  ['x.com', 'twitter.com'],
  ['instagram.com', 'instagr.am'],
  ['threads.net', 'threads.com'],
  ['reddit.com', 'redd.it'],
  ['tiktok.com', 'vm.tiktok.com']
];

function getDomainGroupMembers(domain) {
  const clean = normalizeBlockPattern(domain).split('/')[0];
  if (!clean) return [];
  for (const group of DOMAIN_GROUPS) {
    if (group.includes(clean)) return group;
  }
  return [clean];
}

function isWorkHoursActive(sched) {
  if (!sched || !sched.enabled || !sched.start || !sched.end) return false;
  const timeRe = /^([01]?\d|2[0-3]):([0-5]\d)$/;
  const startMatch = timeRe.exec(String(sched.start).trim());
  const endMatch = timeRe.exec(String(sched.end).trim());
  if (!startMatch || !endMatch) return false;
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const start = Number(startMatch[1]) * 60 + Number(startMatch[2]);
  const end = Number(endMatch[1]) * 60 + Number(endMatch[2]);
  return start <= end ? cur >= start && cur < end : cur >= start || cur < end;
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
  activeBlockRules,
  expandedQuotaDomains,
  activeSubdomains,
  workSchedule,
  strictFocusUntil
) {
  const safeUrl = sanitizeRedirectUrl(redirectUrl);
  if (!safeUrl) return false;
  if (matchesUrlPattern(safeUrl, activeSubdomains)) return true;
  if (matchesUrlPattern(safeUrl, expandedQuotaDomains)) return false;
  if (matchesUrlPattern(safeUrl, activeBlockRules, workSchedule, strictFocusUntil)) return false;
  return true;
}

// --- URL Pattern Normalization, Profiles & Matching (Shared for DNR + SPA Guard) ---
function normalizeBlockPattern(raw) {
  if (raw && typeof raw === 'object') raw = raw.pattern;
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.toLowerCase().trim();
  if (trimmed.includes('://') && !trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return '';
  }
  const clean = trimmed
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('?')[0]
    .split('#')[0];
  const slashIdx = clean.indexOf('/');
  let host = slashIdx === -1 ? clean : clean.slice(0, slashIdx);
  let path = slashIdx === -1 ? '' : clean.slice(slashIdx);

  if (host.startsWith('[')) {
    const bracketEnd = host.indexOf(']');
    if (bracketEnd !== -1) {
      host = host.slice(0, bracketEnd + 1);
    }
  } else {
    host = host.split(':')[0];
  }
  host = host.replace(/\.$/, '');
  let prevHost;
  do {
    prevHost = host;
    host = host.replace(/^\*\./, '').replace(/^www\./, '');
  } while (host !== prevHost);
  if (!host) return '';

  if (!path) return host;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  if (path === '/') return host;
  return host + path;
}

function normalizeBlockRule(entry) {
  if (entry && typeof entry === 'object') {
    const pattern = normalizeBlockPattern(entry.pattern);
    if (!pattern) return null;
    const scope = entry.scope === 'work' || entry.scope === 'strict' ? entry.scope : 'always';
    return { pattern, scope, redirectUrl: sanitizeRedirectUrl(entry.redirectUrl) };
  }
  const pattern = normalizeBlockPattern(entry);
  return pattern ? { pattern, scope: 'always', redirectUrl: '' } : null;
}

function isRuleActive(rule, workSchedule, strictFocusUntil) {
  if (!rule) return false;
  if (rule.scope === 'work') return isWorkHoursActive(workSchedule);
  if (rule.scope === 'strict') return Boolean(strictFocusUntil && Date.now() < strictFocusUntil);
  return true;
}

function matchesUrlPattern(urlStr, patternList, workSchedule, strictFocusUntil) {
  if (!urlStr || !Array.isArray(patternList) || patternList.length === 0) return null;
  let parsed;
  try {
    parsed = new URL(urlStr);
  } catch (e) {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;

  const cleanHost = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  const cleanPath = (parsed.pathname || '/').toLowerCase();

  for (const raw of patternList) {
    const rule = normalizeBlockRule(raw);
    if (!rule || !isRuleActive(rule, workSchedule, strictFocusUntil)) continue;
    const slashIdx = rule.pattern.indexOf('/');
    const ruleHost = slashIdx === -1 ? rule.pattern : rule.pattern.slice(0, slashIdx);
    const rulePath = slashIdx === -1 ? '' : rule.pattern.slice(slashIdx);

    const hostMatch = cleanHost === ruleHost || cleanHost.endsWith('.' + ruleHost);
    if (!hostMatch) continue;

    if (!rulePath) return rule;
    if (rulePath.endsWith('*')) {
      const prefix = rulePath.slice(0, -1);
      if (cleanPath.startsWith(prefix)) return rule;
    } else if (cleanPath === rulePath || cleanPath.startsWith(rulePath + '/')) {
      return rule;
    }
  }
  return null;
}

function buildDnrUrlFilters(pattern) {
  if (!pattern || typeof pattern !== 'string') return [];
  if (!pattern.includes('/')) return [`||${pattern}^`];
  if (pattern.endsWith('*')) return [`||${pattern}`];
  return [
    `||${pattern}|`,
    `||${pattern}/*`,
    `||${pattern}?*`
  ];
}

// --- DNR Dynamic Rules (Whitelist + Domain/Path Profiles + Custom Redirect + iframe Block) ---
function syncDNRRules() {
  dnrSyncQueue = dnrSyncQueue
    .then(() => _syncDNRRulesInternal())
    .catch((err) => console.error('[DNR] Failed to sync dynamic rules:', err));
  return dnrSyncQueue;
}

async function _syncDNRRulesInternal() {
  if (typeof chrome === 'undefined' || !chrome.declarativeNetRequest || !chrome.declarativeNetRequest.updateDynamicRules) {
    return;
  }

  try {
    const storedRuleData = await getStorage(SPA_RULE_CACHE_KEYS);
    spaRuleCache = normalizeSpaRuleCache(storedRuleData);
    const {
      customBlockedDomains,
      quotaExceededDomains,
      activeSubdomains,
      tempDomainUnblocks,
      workSchedule,
      strictFocusUntil
    } = spaRuleCache;

    const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
    const removeRuleIds = existingRules.map((r) => r.id);

    const addRules = [];
    let nextId = 1;

    // 0. Temporary domain/pattern unblocks (priority 3: allow, overrides block & quota)
    const now = Date.now();
    const tempAllowedSet = new Set();
    if (tempDomainUnblocks && typeof tempDomainUnblocks === 'object') {
      for (const [rawPattern, info] of Object.entries(tempDomainUnblocks)) {
        if (!info || typeof info.expireTime !== 'number' || info.expireTime <= now) continue;
        const normalized = normalizeBlockPattern(rawPattern);
        if (!normalized) continue;
        const expanded = normalized.includes('/') ? [normalized] : getDomainGroupMembers(normalized);
        for (const pattern of expanded) {
          if (!pattern || tempAllowedSet.has(pattern)) continue;
          tempAllowedSet.add(pattern);

          for (const filter of buildDnrUrlFilters(pattern)) {
            addRules.push({
              id: nextId++,
              priority: 3,
              action: { type: 'allow' },
              condition: {
                urlFilter: filter,
                resourceTypes: ['main_frame', 'sub_frame']
              }
            });
          }
        }
      }
    }

    // 1. Whitelist exceptions (priority 2: allow)
    const allowedSet = new Set();
    // Root domains (and group aliases) with a path-level whitelist skip blanket sub_frame
    // blocking so helper iframes outside the allowed path (e.g. Messenger on facebook.com) keep working.
    const pathWhitelistRoots = new Set();
    if (Array.isArray(activeSubdomains)) {
      for (const item of activeSubdomains) {
        const cleanItem = normalizeBlockPattern(item);
        if (!cleanItem || allowedSet.has(cleanItem)) continue;
        allowedSet.add(cleanItem);

        if (cleanItem.includes('/')) {
          const itemHost = cleanItem.split('/')[0];
          const itemRoot = extractRootDomain(`https://${itemHost}`) || itemHost;
          for (const member of getDomainGroupMembers(itemRoot)) {
            if (member) pathWhitelistRoots.add(member);
          }
        }

        for (const filter of buildDnrUrlFilters(cleanItem)) {
          addRules.push({
            id: nextId++,
            priority: 2,
            action: { type: 'allow' },
            condition: {
              urlFilter: filter,
              resourceTypes: ['main_frame', 'sub_frame']
            }
          });
        }
      }
    }

    // 2. Block rules for active custom profiles & quota-exceeded domain groups (priority 1)
    const blockedSet = new Set();
    const entries = [];

    // Push quota-exceeded entries first so reason=quota consistently wins (matching enforceSpaNavigationBlock)
    const expandedQuota = [];
    if (Array.isArray(quotaExceededDomains)) {
      for (const raw of quotaExceededDomains) {
        const members = getDomainGroupMembers(raw);
        expandedQuota.push(...members);
        for (const member of members) {
          entries.push({ pattern: member, reason: 'quota', redirectUrl: '' });
        }
      }
    }

    const activeBlockRules = [];
    if (Array.isArray(customBlockedDomains)) {
      for (const raw of customBlockedDomains) {
        const rule = normalizeBlockRule(raw);
        if (!rule || !isRuleActive(rule, workSchedule, strictFocusUntil)) continue;
        activeBlockRules.push(rule);
        entries.push({ pattern: rule.pattern, reason: 'block', redirectUrl: rule.redirectUrl });
      }
    }

    for (const { pattern, reason, redirectUrl: customRedirect } of entries) {
      if (!pattern || blockedSet.has(pattern)) continue;
      blockedSet.add(pattern);

      const urlFilters = buildDnrUrlFilters(pattern);
      const reasonParam = reason === 'quota' ? '&reason=quota' : '';
      const safeCustomRedirect = isSafeRedirectTarget(
        customRedirect,
        activeBlockRules,
        expandedQuota,
        activeSubdomains,
        workSchedule,
        strictFocusUntil
      )
        ? customRedirect
        : '';
      const targetRedirect = safeCustomRedirect || chrome.runtime.getURL(
        `options/blocked.html?domain=${encodeURIComponent(pattern)}${reasonParam}`
      );

      const isBlanketDomainRule = !pattern.includes('/');
      const patternRoot = isBlanketDomainRule
        ? (extractRootDomain(`https://${pattern}`) || pattern)
        : '';
      const skipSubFrameBlock = isBlanketDomainRule && (
        pathWhitelistRoots.has(pattern) || pathWhitelistRoots.has(patternRoot)
      );

      for (const urlFilter of urlFilters) {
        // Full-page redirect for main_frame
        addRules.push({
          id: nextId++,
          priority: 1,
          action: {
            type: 'redirect',
            redirect: { url: targetRedirect }
          },
          condition: {
            urlFilter,
            resourceTypes: ['main_frame']
          }
        });

        // Silently block embedded iframes (sub_frame) from blocked domains/paths,
        // unless this root domain has a path-level whitelist whose helper iframes must load.
        if (!skipSubFrameBlock) {
          addRules.push({
            id: nextId++,
            priority: 1,
            action: { type: 'block' },
            condition: {
              urlFilter,
              resourceTypes: ['sub_frame']
            }
          });
        }
      }
    }

    const signature = JSON.stringify(addRules.map((r) => ({ p: r.priority, a: r.action, c: r.condition })));
    if (signature === lastSyncedDnrSignature && existingRules.length === addRules.length) {
      return;
    }

    await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
    lastSyncedDnrSignature = signature;
  } catch (err) {
    console.error('[DNR] Failed to sync dynamic rules:', err);
  }
}

// --- Anti-Bypass Guard for Client-Side SPA Navigation (pushState / hash) ---
async function enforceSpaNavigationBlock(details) {
  if (!details || details.frameId !== 0 || !details.url) return;
  if (!details.url.startsWith('http://') && !details.url.startsWith('https://')) return;

  try {
    const {
      customBlockedDomains,
      quotaExceededDomains,
      activeSubdomains,
      tempDomainUnblocks,
      workSchedule,
      strictFocusUntil
    } = await getSpaRuleCache();

    const now = Date.now();
    const activeTempPatterns = [];
    if (tempDomainUnblocks && typeof tempDomainUnblocks === 'object') {
      for (const [rawPattern, info] of Object.entries(tempDomainUnblocks)) {
        if (!info || typeof info.expireTime !== 'number' || info.expireTime <= now) continue;
        const normalized = normalizeBlockPattern(rawPattern);
        if (!normalized) continue;
        if (normalized.includes('/')) {
          activeTempPatterns.push(normalized);
        } else {
          activeTempPatterns.push(...getDomainGroupMembers(normalized));
        }
      }
    }
    if (matchesUrlPattern(details.url, activeTempPatterns)) return;

    if (matchesUrlPattern(details.url, activeSubdomains)) return;

    const expandedQuota = [];
    if (Array.isArray(quotaExceededDomains)) {
      quotaExceededDomains.forEach((d) => expandedQuota.push(...getDomainGroupMembers(d)));
    }
    let targetUrl = '';
    const matchedQuota = matchesUrlPattern(details.url, expandedQuota);
    if (matchedQuota) {
      targetUrl = chrome.runtime.getURL(
        `options/blocked.html?domain=${encodeURIComponent(matchedQuota.pattern)}&reason=quota`
      );
    } else {
      const matchedBlock = matchesUrlPattern(details.url, customBlockedDomains, workSchedule, strictFocusUntil);
      if (matchedBlock) {
        const safeRedirect = isSafeRedirectTarget(
          matchedBlock.redirectUrl,
          customBlockedDomains,
          expandedQuota,
          activeSubdomains,
          workSchedule,
          strictFocusUntil
        )
          ? matchedBlock.redirectUrl
          : '';
        targetUrl = safeRedirect || chrome.runtime.getURL(
          `options/blocked.html?domain=${encodeURIComponent(matchedBlock.pattern)}`
        );
      }
    }

    if (!targetUrl) return;
    const tab = await chrome.tabs.get(details.tabId);
    if (!tab || tab.url !== details.url) return;
    chrome.tabs.update(details.tabId, { url: targetUrl }).catch(() => {});
  } catch (err) {}
}

if (typeof chrome !== 'undefined' && chrome.webNavigation) {
  if (chrome.webNavigation.onHistoryStateUpdated) {
    chrome.webNavigation.onHistoryStateUpdated.addListener(enforceSpaNavigationBlock);
  }
  if (chrome.webNavigation.onReferenceFragmentUpdated) {
    chrome.webNavigation.onReferenceFragmentUpdated.addListener(enforceSpaNavigationBlock);
  }
}

// --- Action Badge ---
async function updateActionBadge() {
  if (typeof chrome === 'undefined' || !chrome.action) return;

  try {
    const res = await getStorage(['strictFocusUntil', 'tempUnblocks']);
    const now = Date.now();

    const isStrictActive = !!(
      res.strictFocusUntil &&
      typeof res.strictFocusUntil === 'number' &&
      now < res.strictFocusUntil
    );

    const tempUnblocks = res.tempUnblocks || {};
    const isTempUnblockActive = Object.values(tempUnblocks).some(
      (item) => item && typeof item.expireTime === 'number' && now < item.expireTime
    );

    let text = '';
    let color = '';
    if (isStrictActive) {
      text = 'LOCK';
      color = '#f43f5e';
    } else if (isTempUnblockActive) {
      text = 'WAIT';
      color = '#f59e0b';
    }

    await chrome.action.setBadgeText({ text });
    if (text && color) {
      await chrome.action.setBadgeBackgroundColor({ color });
      if (chrome.action.setBadgeTextColor) {
        await chrome.action.setBadgeTextColor({ color: '#ffffff' });
      }
    }
  } catch (err) {
    console.error('Error updating action badge:', err);
  }
}

// --- Zapped Selector Sanitization ---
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

function sanitizeStoredZappedSelectors() {
  if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) return;

  chrome.storage.local.get({ zappedSelectors: [] }, (res) => {
    const raw = res.zappedSelectors;
    if (!Array.isArray(raw) || raw.length === 0) return;

    const filtered = raw.filter((item) => {
      const sel = item && typeof item === 'object' ? item.selector : item;
      if (!sel || typeof sel !== 'string') return false;
      const clean = sel.trim().toLowerCase();
      if (!clean) return false;
      if (DANGEROUS_SELECTORS.has(clean)) return false;
      if (/^[a-z]+$/i.test(clean)) return false;
      return true;
    });

    if (filtered.length !== raw.length) {
      chrome.storage.local.set({ zappedSelectors: filtered });
    }
  });
}

// --- Tab, Window & Idle Listeners ---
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
  resetActiveSession();
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (!changeInfo || (!changeInfo.url && changeInfo.status !== 'complete')) return;
  if (!tab || !tab.active || !tab.url || !tab.windowId) return;

  const newDomain = extractRootDomain(tab.url);
  if (!newDomain) return;
  const newHost = extractTrackingHost(tab.url) || newDomain;
  const newPathUrl = tab.url.split('#')[0];
  const activePathUrl = activeSession.url ? activeSession.url.split('#')[0] : '';
  if (newDomain === activeSession.domain && newHost === activeSession.host && newPathUrl === activePathUrl) {
    return;
  }

  if (await isWindowFocusedAndActive(tab.windowId)) {
    await switchActiveDomain(tab.url);
  }
});

chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    await flushActiveTime();
    resetActiveSession();
    return;
  }

  try {
    if (!(await isWindowFocusedAndActive(windowId))) {
      await flushActiveTime();
      resetActiveSession();
      return;
    }

    const [tab] = await chrome.tabs.query({ active: true, windowId });
    if (tab && tab.url) {
      await switchActiveDomain(tab.url);
    } else {
      await flushActiveTime();
      resetActiveSession();
    }
  } catch (e) {
    await flushActiveTime();
    resetActiveSession();
  }
});

chrome.idle.setDetectionInterval(60);
chrome.idle.onStateChanged.addListener(async (newState) => {
  if (newState !== 'active') {
    await flushActiveTime();
    resetActiveSession();
    return;
  }
  await initActiveDomain();
});

// --- Keyboard Shortcut (Alt+Z Zapper) ---
if (typeof chrome !== 'undefined' && chrome.commands && chrome.commands.onCommand) {
  chrome.commands.onCommand.addListener(async (command) => {
    if (command !== 'toggle-zapper') return;
    try {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (tab && tab.id) {
        chrome.tabs.sendMessage(tab.id, { action: 'TOGGLE_INSPECT' }).catch(() => {});
      }
    } catch (err) {
      console.error('Error handling toggle-zapper command:', err);
    }
  });
}

// --- Runtime Messages (Atomic Emergency Pass) ---
if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
  chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
    if (!req || req.action !== 'ACTIVATE_EMERGENCY_PASS') return;

    (async () => {
      try {
        const cleanKey = normalizeBlockPattern(req.domain);
        if (!cleanKey) {
          sendResponse({ ok: false, error: 'Invalid domain' });
          return;
        }

        const {
          strictFocusUntil = 0,
          emergencyPassConfig = {},
          emergencyPassUsage = null,
          tempDomainUnblocks = {}
        } = await getStorage([
          'strictFocusUntil',
          'emergencyPassConfig',
          'emergencyPassUsage',
          'tempDomainUnblocks'
        ]);

        const now = Date.now();
        if (strictFocusUntil && typeof strictFocusUntil === 'number' && now < strictFocusUntil) {
          sendResponse({ ok: false, error: 'Strict Focus mode is active' });
          return;
        }

        const config = emergencyPassConfig && typeof emergencyPassConfig === 'object' ? emergencyPassConfig : {};
        const dailyLimit = Math.max(0, Number(config.dailyLimit ?? 3));
        const durationMinutes = Math.max(1, Number(config.durationMinutes ?? 5));

        const todayKey = getTodayKey();
        const epUsage = emergencyPassUsage && emergencyPassUsage.date === todayKey
          ? { date: todayKey, used: Number(emergencyPassUsage.used) || 0 }
          : { date: todayKey, used: 0 };

        if (epUsage.used >= dailyLimit) {
          sendResponse({ ok: false, error: 'Daily emergency pass limit reached' });
          return;
        }

        const expireTime = now + durationMinutes * 60 * 1000;
        const nextUsage = { date: todayKey, used: epUsage.used + 1 };
        const baseTempUnblocks = tempDomainUnblocks && typeof tempDomainUnblocks === 'object' ? tempDomainUnblocks : {};
        const nextTempDomainUnblocks = {
          ...baseTempUnblocks,
          [cleanKey]: { expireTime, durationMinutes }
        };

        await setStorage({
          emergencyPassUsage: nextUsage,
          tempDomainUnblocks: nextTempDomainUnblocks
        });
        if (spaRuleCache !== null) {
          spaRuleCache.tempDomainUnblocks = nextTempDomainUnblocks;
        }
        await scheduleNextTempUnblockAlarm(undefined, nextTempDomainUnblocks);
        await syncDNRRules();

        sendResponse({ ok: true, targetUrl: cleanKey, expireTime });
      } catch (err) {
        sendResponse({ ok: false, error: (err && err.message) || 'Failed to activate emergency pass' });
      }
    })();

    return true;
  });
}

// --- Storage Change Listener ---
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;

  if (changes.dailyQuotas) {
    reconcileQuotaExceeded().catch((err) => console.error('Error reconciling quota exceeded:', err));
  }

  let spaRulesChanged = false;
  for (const key of SPA_RULE_CACHE_KEYS) {
    if (changes[key]) {
      spaRulesChanged = true;
      if (spaRuleCache !== null) {
        const nextVal = changes[key].newValue;
        if (key === 'customBlockedDomains' || key === 'quotaExceededDomains' || key === 'activeSubdomains') {
          spaRuleCache[key] = Array.isArray(nextVal) ? nextVal : [];
        } else if (key === 'tempDomainUnblocks') {
          spaRuleCache[key] = nextVal && typeof nextVal === 'object' ? nextVal : {};
        } else if (key === 'workSchedule') {
          spaRuleCache[key] = nextVal || null;
        } else if (key === 'strictFocusUntil') {
          spaRuleCache[key] = typeof nextVal === 'number' ? nextVal : (nextVal || 0);
        }
      }
    }
  }
  if (spaRulesChanged) {
    syncDNRRules();
  }

  if (changes.tempUnblocks || changes.tempDomainUnblocks) {
    scheduleNextTempUnblockAlarm(
      changes.tempUnblocks ? changes.tempUnblocks.newValue || {} : undefined,
      changes.tempDomainUnblocks ? changes.tempDomainUnblocks.newValue || {} : undefined
    );
  }

  if (changes.strictFocusUntil || changes.tempUnblocks) {
    updateActionBadge();
  }
});

// --- Periodic Tracking Flush (30s while worker is awake) ---
setInterval(async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab && tab.windowId && (await isWindowFocusedAndActive(tab.windowId))) {
      if (tab.url) {
        const newDomain = extractRootDomain(tab.url);
        const newHost = extractTrackingHost(tab.url) || newDomain;
        const newPathUrl = tab.url.split('#')[0];
        const activePathUrl = activeSession.url ? activeSession.url.split('#')[0] : '';
        if (newDomain && (newDomain !== activeSession.domain || newHost !== activeSession.host || newPathUrl !== activePathUrl)) {
          await switchActiveDomain(tab.url);
        }
      }
    } else if (activeSession.domain) {
      await flushActiveTime();
      resetActiveSession();
    }
  } catch (e) {}

  if (activeSession.domain) {
    await flushActiveTime();
  }
}, 30000);

// --- Chrome Alarms Setup ---
function setupAlarms() {
  if (typeof chrome === 'undefined' || !chrome.alarms || typeof chrome.alarms.get !== 'function') {
    return;
  }

  try {
    chrome.alarms.get(ALARM_HEARTBEAT, (alarm) => {
      if (!alarm && typeof chrome.alarms.create === 'function') {
        try {
          chrome.alarms.create(ALARM_HEARTBEAT, { periodInMinutes: 1 });
        } catch (err) {}
      }
    });
    scheduleNextTempUnblockAlarm();
  } catch (e) {
    console.error('Error initializing chrome.alarms:', e);
  }
}

if (typeof chrome !== 'undefined' && chrome.alarms && chrome.alarms.onAlarm) {
  chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === ALARM_TEMP_UNBLOCK) {
      await checkTempUnblocks();
      await updateActionBadge();
    } else if (alarm.name === ALARM_HEARTBEAT) {
      await checkEmergencyPassDailyReset();
      await checkTempUnblocks();
      if (!activeSession.domain) {
        await initActiveDomain();
      }
      await flushActiveTime();
      await reconcileQuotaExceeded();
      await syncDNRRules();
      await updateActionBadge();
    }
  });
}

// --- Lifecycle Initialization ---
chrome.runtime.onInstalled.addListener(() => {
  sanitizeStoredZappedSelectors();
  setupAlarms();
  initActiveDomain();
  syncDNRRules();
  updateActionBadge();
});

chrome.runtime.onStartup.addListener(() => {
  setupAlarms();
  initActiveDomain();
  syncDNRRules();
  updateActionBadge();
});
