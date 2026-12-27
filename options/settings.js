document.addEventListener('DOMContentLoaded', () => {
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const themeToggleLabel = document.getElementById('theme-toggle-label');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');
  const segBtns = document.querySelectorAll('.seg-btn');

  const strictHero = document.querySelector('.hero-command');
  const strictLockBadge = document.getElementById('strict-lock-badge');
  const incognitoWarning = document.getElementById('incognito-warning');
  const focusDurationSelect = document.getElementById('focus-duration-select');
  const startStrictFocusBtn = document.getElementById('start-strict-focus-btn');

  const customDomainInput = document.getElementById('custom-domain-input');
  const customRuleScope = document.getElementById('custom-rule-scope');
  const customRuleRedirect = document.getElementById('custom-rule-redirect');
  const addCustomDomainBtn = document.getElementById('add-custom-domain-btn');
  const customDomainList = document.getElementById('custom-domain-list');
  const blockedCount = document.getElementById('blocked-count');
  const toggleBlockedVisibilityBtn = document.getElementById('toggle-blocked-visibility-btn');
  const toggleBlockedVisibilityLabel = document.getElementById('toggle-blocked-visibility-label');
  const helpBtns = document.querySelectorAll('.help-btn');

  const frictionModal = document.getElementById('friction-modal');
  const frictionDesc = document.getElementById('friction-desc');
  const frictionCountdown = document.getElementById('friction-countdown');
  const frictionCancelBtn = document.getElementById('friction-cancel-btn');
  const frictionConfirmBtn = document.getElementById('friction-confirm-btn');

  const activeSubdomainInput = document.getElementById('active-subdomain-input');
  const addActiveSubdomainBtn = document.getElementById('add-active-subdomain-btn');
  const activeSubdomainList = document.getElementById('active-subdomain-list');
  const whitelistCount = document.getElementById('whitelist-count');

  const quotaDomainInput = document.getElementById('quota-domain-input');
  const quotaMinsInput = document.getElementById('quota-mins-input');
  const quotaLockToggle = document.getElementById('quota-lock-toggle');
  const addQuotaBtn = document.getElementById('add-quota-btn');
  const quotaListContainer = document.getElementById('quota-list-container');
  const quotaChips = document.querySelectorAll('.quota-chip');
  const quotaCount = document.getElementById('quota-count');
  const quotaLockBadge = document.getElementById('quota-lock-badge');

  const emergencyLimitInput = document.getElementById('emergency-limit-input');
  const emergencyDurationInput = document.getElementById('emergency-duration-input');
  const saveEmergencyConfigBtn = document.getElementById('save-emergency-config-btn');
  const emergencyLockBadge = document.getElementById('emergency-lock-badge');
  const emergencyUsageLabel = document.getElementById('emergency-usage-label');

  const scheduleEnableSwitch = document.getElementById('schedule-enable-switch');
  const schedStartInput = document.getElementById('sched-start');
  const schedEndInput = document.getElementById('sched-end');

  const zappedListContainer = document.getElementById('zapped-list-container');
  const zappedCount = document.getElementById('zapped-count');
  const clearAllZappedBtn = document.getElementById('clear-all-zapped');

  const statToday = document.getElementById('stat-today');
  const statPeriodLabel = document.getElementById('stat-period-label');
  const statWeek = document.getElementById('stat-week');
  const modeWeekBtn = document.getElementById('mode-week-btn');
  const modeMonthBtn = document.getElementById('mode-month-btn');
  const periodPrevBtn = document.getElementById('period-prev-btn');
  const periodNextBtn = document.getElementById('period-next-btn');
  const periodRangeLabel = document.getElementById('period-range-label');
  const rangePeriodBtn = document.getElementById('range-period-btn');
  const wellbeingBars = document.getElementById('wellbeing-bars');
  const wellbeingDays = document.getElementById('wellbeing-days');
  const wellbeingYMax = document.getElementById('wellbeing-y-max');
  const wellbeingYMid = document.getElementById('wellbeing-y-mid');
  const wellbeingSelectedLabel = document.getElementById('wellbeing-selected-label');
  const topDomainTitle = document.getElementById('top-domain-title');
  const domainListBody = document.getElementById('domain-list-body');

  const DANGEROUS_SELECTORS = new Set([
    '*', 'html', 'body', 'div', 'span', 'p', 'a', 'main', 'section', 'article',
    '[role="main"]', '[role="feed"]', '[role="region"]', '[role="banner"]', '[role="navigation"]',
    '[role="dialog"]', '[role="complementary"]', '[role="grid"]', '[role="row"]',
    '[role="textbox"]', '[role="list"]', '[role="listitem"]',
    '[data-pagelet="root"]', '[data-pagelet="feed"]', '[data-pagelet="groupfeed"]',
    '[data-pagelet="videofeed"]', '[data-pagelet="stories"]',
    '[data-pressable-container="true"]', '[data-pressable-container]',
    'div[data-pressable-container="true"]', 'a[data-pressable-container="true"]',
    'div[role="feed"]', 'div[role="main"]', 'div[role="region"]'
  ]);

  const DOMAIN_GROUPS = [
    ['facebook.com', 'fb.com', 'fb.watch'],
    ['youtube.com', 'youtu.be'],
    ['x.com', 'twitter.com'],
    ['instagram.com', 'instagr.am'],
    ['threads.net', 'threads.com'],
    ['reddit.com', 'redd.it'],
    ['tiktok.com', 'vm.tiktok.com']
  ];

  let currentRange = 'day'; // 'day' | 'period'
  let timelineMode = 'week'; // 'week' | 'month'
  let periodOffset = 0; // 0 = current week/month, -1 = previous, ...
  let selectedDateKey = getDateKey(new Date());
  const expandedDomains = new Set();
  let statusTicker = null;
  let frictionTimer = null;
  let pendingFrictionAction = null;
  let pendingFrictionKind = null;

  // --------------------------------------------------------------------------
  // Theme (dark / light only)
  // --------------------------------------------------------------------------
  function normalizeTheme(theme) {
    return theme === 'light' || theme === 'light-white' ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    const normalized = normalizeTheme(theme);
    document.body.setAttribute('data-theme', normalized);
    if (themeToggleLabel) {
      themeToggleLabel.textContent = normalized === 'dark' ? 'Sáng' : 'Tối';
    }
  }

  chrome.storage.local.get(['theme'], (res) => {
    applyTheme(res.theme);
  });

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const current = document.body.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      chrome.storage.local.set({ theme: next });
    });
  }

  // --------------------------------------------------------------------------
  // Tabs
  // --------------------------------------------------------------------------
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabBtns.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      tabPanels.forEach((p) => p.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      const panel = document.getElementById(`tab-${btn.dataset.tab}`);
      if (panel) panel.classList.add('active');

      if (btn.dataset.tab === 'analytics') {
        renderAnalytics();
      } else {
        refreshAllConfig();
      }
    });
  });

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------
  function getDateKey(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatTime(seconds) {
    if (!seconds || seconds <= 0) return '0s';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
  }

  function normalizeDomain(raw) {
    return raw.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].split(':')[0];
  }

  function getGroupMembers(dom) {
    const clean = normalizeDomain(String(dom || ''));
    if (!clean) return [];
    for (const group of DOMAIN_GROUPS) {
      if (group.includes(clean)) return group;
    }
    return [clean];
  }

  function normalizeBlockRule(raw) {
    return normalizeWhitelistRule(raw);
  }

  function checkIncognitoAccess() {
    if (!incognitoWarning) return;
    if (typeof chrome !== 'undefined' && chrome.extension && typeof chrome.extension.isAllowedIncognitoAccess === 'function') {
      chrome.extension.isAllowedIncognitoAccess((allowed) => {
        incognitoWarning.hidden = Boolean(allowed);
      });
    }
  }

  function normalizeWhitelistRule(raw) {
    const clean = raw.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '');
    const slashIdx = clean.indexOf('/');
    let host = slashIdx === -1 ? clean : clean.substring(0, slashIdx);
    let path = slashIdx === -1 ? '' : clean.substring(slashIdx);

    host = host.split(':')[0].replace(/\.$/, '');
    if (host.startsWith('*.')) host = host.substring(2);

    path = path.split('?')[0].split('#')[0];
    if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
    if (path === '/') path = '';

    return host ? host + path : '';
  }

  // --------------------------------------------------------------------------
  // Strict Focus Status (single managed interval, no leaks)
  // --------------------------------------------------------------------------
  function updateLockBadges() {
    chrome.storage.local.get([
      'strictFocusUntil',
      'quotaLockUntil',
      'emergencyPassConfig',
      'emergencyPassUsage',
      'emergencyPassLockUntil'
    ], (res) => {
      const now = Date.now();

      const isStrictLocked = Boolean(res.strictFocusUntil && now < res.strictFocusUntil);
      if (strictHero) {
        strictHero.classList.toggle('is-locked', isStrictLocked);
      }
      if (strictLockBadge) {
        if (isStrictLocked) {
          const leftMins = Math.ceil((res.strictFocusUntil - now) / 60000);
          strictLockBadge.hidden = false;
          strictLockBadge.textContent = `Đang khóa (${leftMins}m)`;
        } else {
          strictLockBadge.hidden = true;
        }
      }

      const isQuotaLocked = res.quotaLockUntil && now < res.quotaLockUntil;
      if (quotaLockBadge) {
        if (isQuotaLocked) {
          const leftHours = Math.ceil((res.quotaLockUntil - now) / (1000 * 3600));
          quotaLockBadge.hidden = false;
          quotaLockBadge.textContent = `Khóa xóa (${leftHours}h)`;
        } else {
          quotaLockBadge.hidden = true;
        }
      }

      if (addQuotaBtn) {
        addQuotaBtn.disabled = false;
        addQuotaBtn.textContent = 'Lưu';
      }
      quotaChips.forEach((chip) => {
        chip.disabled = false;
      });

      const epConfig = res.emergencyPassConfig || {};
      const epDailyLimit = parseInt(epConfig.dailyLimit, 10) || 3;
      const epUsage = res.emergencyPassUsage || {};
      const todayKey = getDateKey(new Date());
      const epUsedToday = epUsage.date === todayKey ? (parseInt(epUsage.used, 10) || 0) : 0;

      if (emergencyUsageLabel) {
        emergencyUsageLabel.textContent = `Hôm nay: ${epUsedToday}/${epDailyLimit} lượt`;
      }

      const isEmergencyLocked = Boolean(res.emergencyPassLockUntil && now < res.emergencyPassLockUntil);
      if (emergencyLockBadge) {
        if (isEmergencyLocked) {
          const leftMs = res.emergencyPassLockUntil - now;
          const leftHours = Math.ceil(leftMs / (1000 * 3600));
          if (leftHours >= 24) {
            const leftDays = Math.ceil(leftMs / (1000 * 3600 * 24));
            emergencyLockBadge.textContent = `Khóa còn ${leftDays} ngày`;
          } else {
            emergencyLockBadge.textContent = `Khóa còn ${leftHours}h`;
          }
          emergencyLockBadge.hidden = false;
        } else {
          emergencyLockBadge.hidden = true;
        }
      }

      if (emergencyLimitInput) emergencyLimitInput.disabled = isEmergencyLocked;
      if (emergencyDurationInput) emergencyDurationInput.disabled = isEmergencyLocked;
      if (saveEmergencyConfigBtn) {
        saveEmergencyConfigBtn.disabled = isEmergencyLocked;
        saveEmergencyConfigBtn.textContent = isEmergencyLocked ? 'Đang khóa' : 'Lưu & khóa 7 ngày';
      }
    });
  }

  function startStatusTicker() {
    if (statusTicker !== null) {
      clearInterval(statusTicker);
    }
    updateLockBadges();
    statusTicker = setInterval(updateLockBadges, 1000);
  }

  window.addEventListener('pagehide', () => {
    if (statusTicker !== null) {
      clearInterval(statusTicker);
      statusTicker = null;
    }
    closeFrictionModal();
  });

  if (startStrictFocusBtn && focusDurationSelect) {
    startStrictFocusBtn.addEventListener('click', () => {
      const mins = parseInt(focusDurationSelect.value, 10);
      if (isNaN(mins) || mins <= 0) return;
      const expireTime = Date.now() + mins * 60 * 1000;
      chrome.storage.local.set({ strictFocusUntil: expireTime }, () => {
        refreshAllConfig();
        alert(`Đã bật Strict Focus trong ${mins} phút.`);
      });
    });
  }

  // --------------------------------------------------------------------------
  // Friction Delay Modal (15s pause before removing block rules / quotas)
  // --------------------------------------------------------------------------
  function closeFrictionModal() {
    if (frictionTimer) {
      clearInterval(frictionTimer);
      frictionTimer = null;
    }
    pendingFrictionAction = null;
    pendingFrictionKind = null;
    if (frictionModal) frictionModal.hidden = true;
  }

  function requestFrictionConfirmation(description, onConfirm, kind = null) {
    if (!frictionModal || !frictionConfirmBtn || !frictionCountdown) {
      if (confirm(description)) onConfirm();
      return;
    }
    closeFrictionModal();
    pendingFrictionAction = onConfirm;
    pendingFrictionKind = kind;
    let remaining = 15;
    if (frictionDesc) frictionDesc.textContent = description;
    frictionCountdown.textContent = `${remaining}s`;
    frictionConfirmBtn.disabled = true;
    frictionConfirmBtn.textContent = `Xác nhận gỡ (${remaining}s)`;
    frictionModal.hidden = false;
    if (frictionCancelBtn) frictionCancelBtn.focus();

    frictionTimer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(frictionTimer);
        frictionTimer = null;
        frictionCountdown.textContent = '0s';
        frictionConfirmBtn.disabled = false;
        frictionConfirmBtn.textContent = 'Xác nhận gỡ';
      } else {
        frictionCountdown.textContent = `${remaining}s`;
        frictionConfirmBtn.textContent = `Xác nhận gỡ (${remaining}s)`;
      }
    }, 1000);
  }

  if (frictionCancelBtn) frictionCancelBtn.addEventListener('click', closeFrictionModal);
  if (frictionConfirmBtn) {
    frictionConfirmBtn.addEventListener('click', () => {
      const action = pendingFrictionAction;
      closeFrictionModal();
      if (typeof action === 'function') action();
    });
  }
  let hideBlockedDomains = false;

  // --------------------------------------------------------------------------
  // Help Info Toggles (?)
  // --------------------------------------------------------------------------
  function closeAllHelpNotes(exceptBtn = null) {
    helpBtns.forEach((btn) => {
      if (btn === exceptBtn) return;
      btn.setAttribute('aria-expanded', 'false');
      const targetId = btn.getAttribute('aria-controls');
      const note = targetId ? document.getElementById(targetId) : null;
      if (note) note.hidden = true;
    });
  }

  helpBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const targetId = btn.getAttribute('aria-controls');
      const note = targetId ? document.getElementById(targetId) : null;
      if (!note) return;
      const willOpen = note.hidden;
      closeAllHelpNotes(willOpen ? btn : null);
      note.hidden = !willOpen;
      btn.setAttribute('aria-expanded', String(willOpen));
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && frictionModal && !frictionModal.hidden) {
      closeFrictionModal();
      return;
    }
    if (e.key === 'Escape') {
      closeAllHelpNotes();
    }
  });

  // --------------------------------------------------------------------------
  // Custom Blocked Domains (Profiles + Optional Redirect)
  // --------------------------------------------------------------------------
  const SCOPE_LABELS = { always: 'Luôn', work: 'Work', strict: 'Strict' };

  function normalizeRuleEntry(raw) {
    if (raw && typeof raw === 'object') {
      const pattern = normalizeBlockRule(raw.pattern || '');
      if (!pattern) return null;
      const scope = raw.scope === 'work' || raw.scope === 'strict' ? raw.scope : 'always';
      const redirectUrl = typeof raw.redirectUrl === 'string' ? raw.redirectUrl.trim() : '';
      return { pattern, scope, redirectUrl };
    }
    const pattern = normalizeBlockRule(String(raw || ''));
    return pattern ? { pattern, scope: 'always', redirectUrl: '' } : null;
  }

  function updateBlockedVisibilityToggleUI() {
    if (toggleBlockedVisibilityBtn) {
      toggleBlockedVisibilityBtn.setAttribute('aria-pressed', String(hideBlockedDomains));
      toggleBlockedVisibilityBtn.title = hideBlockedDomains
        ? 'Hiện danh sách domain đã chặn'
        : 'Ẩn danh sách domain nhạy cảm';
    }
    if (toggleBlockedVisibilityLabel) {
      toggleBlockedVisibilityLabel.textContent = hideBlockedDomains ? 'Hiện' : 'Ẩn';
    }
  }

  if (toggleBlockedVisibilityBtn) {
    toggleBlockedVisibilityBtn.addEventListener('click', () => {
      hideBlockedDomains = !hideBlockedDomains;
      updateBlockedVisibilityToggleUI();
      chrome.storage.local.set({ hideBlockedDomains }, loadCustomBlockedDomains);
    });
  }

  function loadCustomBlockedDomains() {
    if (!customDomainList) return;
    chrome.storage.local.get(['customBlockedDomains', 'strictFocusUntil', 'hideBlockedDomains'], (res) => {
      const list = res.customBlockedDomains || [];
      const now = Date.now();
      const isLocked = res.strictFocusUntil && now < res.strictFocusUntil;
      hideBlockedDomains = Boolean(res.hideBlockedDomains);
      updateBlockedVisibilityToggleUI();

      if (blockedCount) {
        blockedCount.textContent = list.length > 0 ? `(${list.length})` : '';
      }

      customDomainList.innerHTML = '';
      if (list.length === 0) {
        const p = document.createElement('p');
        p.className = 'empty-note';
        p.textContent = 'Chưa có domain nào bị chặn.';
        customDomainList.appendChild(p);
        return;
      }

      if (hideBlockedDomains) {
        const mask = document.createElement('div');
        mask.className = 'hidden-domains-note';
        mask.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          <span>Đã ẩn ${list.length} domain/pattern để bảo vệ quyền riêng tư. Bấm <strong>Hiện</strong> để xem hoặc chỉnh sửa.</span>
        `;
        customDomainList.appendChild(mask);
        return;
      }

      list.forEach((rawEntry) => {
        const entry = normalizeRuleEntry(rawEntry);
        if (!entry) return;

        const tag = document.createElement('span');
        tag.className = 'tag';

        const text = document.createElement('span');
        text.textContent = entry.redirectUrl ? `${entry.pattern} → ↪` : entry.pattern;
        if (entry.redirectUrl) text.title = `Chuyển hướng tới: ${entry.redirectUrl}`;
        tag.appendChild(text);

        const scopePill = document.createElement('span');
        scopePill.className = `scope-pill scope-${entry.scope}`;
        scopePill.textContent = SCOPE_LABELS[entry.scope] || 'Luôn';
        tag.appendChild(scopePill);

        if (!isLocked) {
          const remove = document.createElement('button');
          remove.className = 'tag-remove';
          remove.title = 'Bỏ chặn (chờ 15s)';
          remove.textContent = '✕';
          remove.addEventListener('click', () => {
            requestFrictionConfirmation(
              `Bạn đang muốn bỏ chặn "${entry.pattern}". Tạm dừng 15 giây trước khi xác nhận.`,
              () => {
                chrome.storage.local.get(['customBlockedDomains', 'strictFocusUntil'], (latest) => {
                  if (latest.strictFocusUntil && Date.now() < latest.strictFocusUntil) {
                    updateLockBadges();
                    loadCustomBlockedDomains();
                    return;
                  }
                  const arr = Array.isArray(latest.customBlockedDomains) ? latest.customBlockedDomains : [];
                  const next = arr.filter((item) => {
                    const p = normalizeRuleEntry(item);
                    return p && p.pattern !== entry.pattern;
                  });
                  chrome.storage.local.set({ customBlockedDomains: next }, loadCustomBlockedDomains);
                });
              },
              'rule'
            );
          });
          tag.appendChild(remove);
        }

        customDomainList.appendChild(tag);
      });
    });
  }

  if (addCustomDomainBtn && customDomainInput) {
    const handleAddCustom = () => {
      chrome.storage.local.get(['strictFocusUntil', 'customBlockedDomains'], (res) => {
        const now = Date.now();
        if (res.strictFocusUntil && now < res.strictFocusUntil) {
          const leftMins = Math.ceil((res.strictFocusUntil - now) / 60000);
          alert(`Strict Focus đang bật (còn ${leftMins}m). Không thể thay đổi danh sách.`);
          return;
        }
        const pattern = normalizeBlockRule(customDomainInput.value);
        if (!pattern) return;

        const scope = customRuleScope ? customRuleScope.value : 'always';
        let redirectUrl = '';
        if (customRuleRedirect && customRuleRedirect.value.trim()) {
          try {
            const parsed = new URL(customRuleRedirect.value.trim());
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
              alert('URL chuyển hướng phải bắt đầu bằng http:// hoặc https://');
              return;
            }
            redirectUrl = parsed.href;
          } catch (e) {
            alert('URL chuyển hướng không hợp lệ.');
            return;
          }
        }

        const list = res.customBlockedDomains || [];
        const existsIdx = list.findIndex((item) => {
          const parsed = normalizeRuleEntry(item);
          return parsed && parsed.pattern === pattern;
        });

        const newEntry = scope === 'always' && !redirectUrl ? pattern : { pattern, scope, redirectUrl };
        if (existsIdx >= 0) {
          list[existsIdx] = newEntry;
        } else {
          list.push(newEntry);
        }

        chrome.storage.local.set({ customBlockedDomains: list }, () => {
          customDomainInput.value = '';
          if (customRuleRedirect) customRuleRedirect.value = '';
          loadCustomBlockedDomains();
        });
      });
    };

    addCustomDomainBtn.addEventListener('click', handleAddCustom);
    customDomainInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleAddCustom();
    });
    if (customRuleRedirect) {
      customRuleRedirect.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleAddCustom();
      });
    }
  }

  // --------------------------------------------------------------------------
  // Whitelist (Active Subdomains & Paths)
  // --------------------------------------------------------------------------
  function loadActiveSubdomains() {
    if (!activeSubdomainList) return;
    chrome.storage.local.get(['activeSubdomains', 'strictFocusUntil'], (res) => {
      const list = res.activeSubdomains || [];
      const now = Date.now();
      const isLocked = res.strictFocusUntil && now < res.strictFocusUntil;

      if (whitelistCount) {
        whitelistCount.textContent = list.length > 0 ? `(${list.length})` : '';
      }

      activeSubdomainList.innerHTML = '';
      if (list.length === 0) {
        const p = document.createElement('p');
        p.className = 'empty-note';
        p.textContent = 'Chưa có ngoại lệ nào.';
        activeSubdomainList.appendChild(p);
        return;
      }

      list.forEach((rule) => {
        const tag = document.createElement('span');
        tag.className = 'tag tag-ok';

        const linkHref = `https://${rule.replace(/^\*\./, '').replace(/\*+$/, '')}`;
        const link = document.createElement('a');
        link.className = 'tag-link';
        link.href = linkHref;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.title = `Mở ${linkHref}`;
        link.textContent = rule;
        tag.appendChild(link);

        if (!isLocked) {
          const remove = document.createElement('button');
          remove.className = 'tag-remove';
          remove.title = 'Xóa ngoại lệ';
          remove.textContent = '✕';
          remove.addEventListener('click', () => {
            chrome.storage.local.get(['activeSubdomains', 'strictFocusUntil'], (latest) => {
              if (latest.strictFocusUntil && Date.now() < latest.strictFocusUntil) {
                updateLockBadges();
                loadActiveSubdomains();
                return;
              }
              const arr = Array.isArray(latest.activeSubdomains) ? latest.activeSubdomains : [];
              const next = arr.filter((item) => item !== rule);
              chrome.storage.local.set({ activeSubdomains: next }, loadActiveSubdomains);
            });
          });
          tag.appendChild(remove);
        }

        activeSubdomainList.appendChild(tag);
      });
    });
  }

  if (addActiveSubdomainBtn && activeSubdomainInput) {
    const handleAddWhitelist = () => {
      chrome.storage.local.get(['strictFocusUntil', 'activeSubdomains'], (res) => {
        const now = Date.now();
        if (res.strictFocusUntil && now < res.strictFocusUntil) {
          const leftMins = Math.ceil((res.strictFocusUntil - now) / 60000);
          alert(`Strict Focus đang bật (còn ${leftMins}m). Không thể thay đổi danh sách.`);
          return;
        }
        const rule = normalizeWhitelistRule(activeSubdomainInput.value);
        if (!rule) return;
        const list = res.activeSubdomains || [];
        if (!list.includes(rule)) {
          list.push(rule);
          chrome.storage.local.set({ activeSubdomains: list }, () => {
            activeSubdomainInput.value = '';
            loadActiveSubdomains();
          });
        } else {
          activeSubdomainInput.value = '';
        }
      });
    };

    addActiveSubdomainBtn.addEventListener('click', handleAddWhitelist);
    activeSubdomainInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleAddWhitelist();
    });
  }

  // --------------------------------------------------------------------------
  // Daily Quota
  // --------------------------------------------------------------------------
  function loadDailyQuotas() {
    if (!quotaListContainer) return;
    chrome.storage.local.get(['dailyQuotas', 'quotaLockUntil', 'trackingData'], (res) => {
      const quotas = res.dailyQuotas || {};
      const trackingData = res.trackingData || {};
      const todayKey = getDateKey(new Date());
      const todayDomains = (trackingData[todayKey] && trackingData[todayKey].domains) || {};
      const todayWhitelisted = (trackingData[todayKey] && trackingData[todayKey].whitelistedDomains) || {};
      const now = Date.now();
      const isLocked = res.quotaLockUntil && now < res.quotaLockUntil;

      quotaListContainer.innerHTML = '';
      const domains = Object.keys(quotas);
      if (quotaCount) {
        quotaCount.textContent = domains.length > 0 ? `(${domains.length})` : '';
      }
      if (domains.length === 0) {
        const p = document.createElement('p');
        p.className = 'empty-note';
        p.textContent = 'Chưa có giới hạn nào.';
        quotaListContainer.appendChild(p);
        return;
      }

      domains.forEach((dom) => {
        const tag = document.createElement('span');
        tag.className = 'tag';

        const groupMembers = getGroupMembers(dom);
        const spentSec = groupMembers.reduce(
          (sum, member) => sum + Math.max(0, (todayDomains[member] || 0) - (todayWhitelisted[member] || 0)),
          0
        );
        const spentMins = Math.floor(spentSec / 60);
        const text = document.createElement('span');
        text.textContent = `${dom}: ${spentMins}m / ${quotas[dom]}m hôm nay`;
        if (spentSec >= quotas[dom] * 60) {
          tag.title = 'Đã hết hạn ngạch hôm nay — tự làm mới lúc 00:00';
        }
        tag.appendChild(text);

        if (!isLocked) {
          const remove = document.createElement('button');
          remove.className = 'tag-remove';
          remove.title = 'Xóa quota (chờ 15s)';
          remove.textContent = '✕';
          remove.addEventListener('click', () => {
            requestFrictionConfirmation(
              `Bạn đang muốn xóa giới hạn "${dom}" (${quotas[dom]}m/ngày). Tạm dừng 15 giây trước khi xác nhận.`,
              () => {
                chrome.storage.local.get(['dailyQuotas', 'quotaExceededDomains', 'quotaLockUntil'], (latest) => {
                  if (latest.quotaLockUntil && Date.now() < latest.quotaLockUntil) {
                    updateLockBadges();
                    loadDailyQuotas();
                    return;
                  }
                  const q = { ...(latest.dailyQuotas || {}) };
                  delete q[dom];
                  const groupMembers = getGroupMembers(dom);
                  const stillHasQuotaInGroup = groupMembers.some((member) => Object.prototype.hasOwnProperty.call(q, member));
                  const exceeded = Array.isArray(latest.quotaExceededDomains) ? latest.quotaExceededDomains : [];
                  const nextExceeded = stillHasQuotaInGroup
                    ? exceeded
                    : exceeded.filter((item) => !groupMembers.includes(normalizeDomain(String(item || ''))));
                  chrome.storage.local.set({ dailyQuotas: q, quotaExceededDomains: nextExceeded }, loadDailyQuotas);
                });
              },
              'quota'
            );
          });
          tag.appendChild(remove);
        }

        quotaListContainer.appendChild(tag);
      });
    });
  }

  if (quotaChips.length > 0 && quotaDomainInput && quotaMinsInput) {
    quotaChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        if (chip.disabled) return;
        const domain = chip.dataset.domain || '';
        if (!domain) return;
        quotaDomainInput.value = domain;
        if (!quotaMinsInput.value.trim()) {
          quotaMinsInput.value = '30';
        }
        quotaMinsInput.focus();
      });
    });
  }

  if (addQuotaBtn && quotaDomainInput && quotaMinsInput) {
    addQuotaBtn.addEventListener('click', () => {
      chrome.storage.local.get(['quotaLockUntil', 'dailyQuotas'], (res) => {
        const now = Date.now();
        const isLocked = Boolean(res.quotaLockUntil && now < res.quotaLockUntil);
        const dom = normalizeDomain(quotaDomainInput.value);
        const mins = parseInt(quotaMinsInput.value.trim(), 10);
        if (!dom || isNaN(mins) || mins <= 0 || mins > 1440) {
          alert('Vui lòng nhập domain và số phút hợp lệ (1–1440).');
          return;
        }

        const quotas = res.dailyQuotas || {};
        // While locked: allow adding new domains or lowering existing limits, block raising existing limits
        if (isLocked && Object.prototype.hasOwnProperty.call(quotas, dom) && mins > Number(quotas[dom])) {
          const leftHours = Math.ceil((res.quotaLockUntil - now) / (1000 * 3600));
          alert(`Đang khóa xóa/tăng quota (còn ${leftHours} giờ). Bạn chỉ có thể thêm domain mới hoặc giảm số phút.`);
          return;
        }

        quotas[dom] = mins;
        const payload = { dailyQuotas: quotas };
        if (quotaLockToggle && quotaLockToggle.checked) {
          // Lock editing until next local midnight (resets daily like Android Digital Wellbeing)
          const nextMidnight = new Date();
          nextMidnight.setHours(24, 0, 0, 0);
          payload.quotaLockUntil = nextMidnight.getTime();
        }

        chrome.storage.local.set(payload, () => {
          quotaDomainInput.value = '';
          quotaMinsInput.value = '';
          loadDailyQuotas();
          updateLockBadges();
        });
      });
    });
  }

  // --------------------------------------------------------------------------
  // Emergency Pass Config (Weekly 7-day lock)
  // --------------------------------------------------------------------------
  function loadEmergencyPassConfig() {
    chrome.storage.local.get(['emergencyPassConfig'], (res) => {
      const cfg = res.emergencyPassConfig || {};
      const dailyLimit = parseInt(cfg.dailyLimit, 10) || 3;
      const durationMinutes = parseInt(cfg.durationMinutes, 10) || 5;
      if (emergencyLimitInput) emergencyLimitInput.value = String(dailyLimit);
      if (emergencyDurationInput) emergencyDurationInput.value = String(durationMinutes);
    });
  }

  if (saveEmergencyConfigBtn && emergencyLimitInput && emergencyDurationInput) {
    saveEmergencyConfigBtn.addEventListener('click', () => {
      chrome.storage.local.get(['emergencyPassLockUntil'], (res) => {
        const now = Date.now();
        if (res.emergencyPassLockUntil && now < res.emergencyPassLockUntil) {
          updateLockBadges();
          return;
        }

        const dailyLimit = parseInt(emergencyLimitInput.value.trim(), 10);
        const durationMinutes = parseInt(emergencyDurationInput.value.trim(), 10);

        if (isNaN(dailyLimit) || dailyLimit < 1 || dailyLimit > 10) {
          alert('Số lượt / ngày phải từ 1 đến 10.');
          return;
        }
        if (isNaN(durationMinutes) || durationMinutes < 1 || durationMinutes > 30) {
          alert('Thời gian / lượt phải từ 1 đến 30 phút.');
          return;
        }

        const lockUntil = now + 7 * 24 * 60 * 60 * 1000;
        chrome.storage.local.set({
          emergencyPassConfig: { dailyLimit, durationMinutes },
          emergencyPassLockUntil: lockUntil
        }, () => {
          loadEmergencyPassConfig();
          updateLockBadges();
        });
      });
    });
  }

  // --------------------------------------------------------------------------
  // Work Schedule
  // --------------------------------------------------------------------------
  function loadWorkSchedule() {
    chrome.storage.local.get(['workSchedule'], (res) => {
      const sched = res.workSchedule || { enabled: false, start: '08:00', end: '17:00' };
      if (scheduleEnableSwitch) scheduleEnableSwitch.checked = Boolean(sched.enabled);
      if (schedStartInput) schedStartInput.value = sched.start || '08:00';
      if (schedEndInput) schedEndInput.value = sched.end || '17:00';
    });
  }

  function saveWorkSchedule() {
    const workSchedule = {
      enabled: scheduleEnableSwitch ? scheduleEnableSwitch.checked : false,
      start: (schedStartInput && schedStartInput.value) || '08:00',
      end: (schedEndInput && schedEndInput.value) || '17:00'
    };
    chrome.storage.local.set({ workSchedule });
  }

  if (scheduleEnableSwitch) scheduleEnableSwitch.addEventListener('change', saveWorkSchedule);
  if (schedStartInput) schedStartInput.addEventListener('change', saveWorkSchedule);
  if (schedEndInput) schedEndInput.addEventListener('change', saveWorkSchedule);

  // --------------------------------------------------------------------------
  // Zapped Selectors
  // --------------------------------------------------------------------------
  function loadZappedSelectors() {
    if (!zappedListContainer) return;
    chrome.storage.local.get({ zappedSelectors: [] }, (res) => {
      const raw = Array.isArray(res.zappedSelectors) ? res.zappedSelectors : [];
      const list = raw.filter((item) => {
        const sel = typeof item === 'object' && item !== null ? item.selector : item;
        if (!sel || typeof sel !== 'string') return false;
        const clean = sel.trim().toLowerCase();
        if (!clean || DANGEROUS_SELECTORS.has(clean) || /^[a-z]+$/i.test(clean)) return false;
        return true;
      });

      if (list.length !== raw.length) {
        chrome.storage.local.set({ zappedSelectors: list });
      }

      if (zappedCount) {
        zappedCount.textContent = list.length > 0 ? `(${list.length})` : '';
      }

      zappedListContainer.innerHTML = '';
      if (list.length === 0) {
        const p = document.createElement('p');
        p.className = 'empty-note';
        p.textContent = 'Chưa có selector nào bị ẩn.';
        zappedListContainer.appendChild(p);
        return;
      }

      list.forEach((item) => {
        const isObj = typeof item === 'object' && item !== null;
        const sel = isObj ? item.selector : item;
        const rawDomain = isObj && item.domain ? item.domain : '';
        const domain = rawDomain || 'Mọi trang';
        const modeLabel = isObj && item.mode === 'collapse' ? 'Ẩn hẳn' : 'Che mờ';

        const row = document.createElement('div');
        row.className = 'zapped-item';

        const info = document.createElement('div');
        info.className = 'zapped-info';

        const selEl = document.createElement('span');
        selEl.className = 'zapped-selector';
        selEl.textContent = sel;
        selEl.title = sel;

        const metaEl = document.createElement('span');
        metaEl.className = 'zapped-meta';
        metaEl.textContent = `${domain} — ${modeLabel}`;

        info.appendChild(selEl);
        info.appendChild(metaEl);

        const delBtn = document.createElement('button');
        delBtn.className = 'tag-remove';
        delBtn.title = 'Xóa selector';
        delBtn.textContent = '✕';
        delBtn.addEventListener('click', () => {
          chrome.storage.local.get({ zappedSelectors: [] }, (latest) => {
            const arr = Array.isArray(latest.zappedSelectors) ? latest.zappedSelectors : [];
            const next = arr.filter((entry) => {
              const entryIsObj = typeof entry === 'object' && entry !== null;
              const entrySel = entryIsObj ? entry.selector : entry;
              const entryDomain = entryIsObj && entry.domain ? entry.domain : '';
              return !(entrySel === sel && entryDomain === rawDomain);
            });
            chrome.storage.local.set({ zappedSelectors: next }, loadZappedSelectors);
          });
        });

        row.appendChild(info);
        row.appendChild(delBtn);
        zappedListContainer.appendChild(row);
      });
    });
  }

  if (clearAllZappedBtn) {
    clearAllZappedBtn.addEventListener('click', () => {
      if (!confirm('Xóa toàn bộ selector đã ẩn?')) return;
      chrome.storage.local.set({ zappedSelectors: [] }, loadZappedSelectors);
    });
  }

  // --------------------------------------------------------------------------
  // Digital Wellbeing Chronological Timeline (Week / Month) + Analytics Table
  // --------------------------------------------------------------------------
  const DAY_SHORT_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  function formatAxisTime(sec) {
    if (sec >= 3600) {
      const h = sec / 3600;
      return `${Number.isInteger(h) ? h : h.toFixed(1)}h`;
    }
    return `${Math.round(sec / 60)}m`;
  }

  function formatShortLabel(dateKey, todayKey) {
    if (dateKey === todayKey) return 'Hôm nay';
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return `${DAY_SHORT_LABELS[dt.getDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
  }

  function getPeriodDates(mode, offset) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dates = [];

    if (mode === 'month') {
      const target = new Date(today.getFullYear(), today.getMonth() + offset, 1);
      const year = target.getFullYear();
      const month = target.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      for (let day = 1; day <= daysInMonth; day++) {
        dates.push(new Date(year, month, day));
      }
      const label = `Tháng ${String(month + 1).padStart(2, '0')}/${year}`;
      return { dates, label };
    }

    // Chronological Week: Monday (T2) -> Sunday (CN)
    const dayOfWeek = today.getDay(); // 0=Sun..6=Sat
    const mondayDiff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(today);
    monday.setDate(today.getDate() + mondayDiff + offset * 7);
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      dates.push(d);
    }
    const fmt = (dt) => `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const label = `${fmt(dates[0])} – ${fmt(dates[6])}/${dates[6].getFullYear()}`;
    return { dates, label };
  }

  function renderWellbeingChart(trackingData, dates, todayKey) {
    if (!wellbeingBars || !wellbeingDays) return;
    const isMonth = timelineMode === 'month';
    const colsCount = dates.length;

    wellbeingBars.classList.toggle('is-month', isMonth);
    wellbeingDays.classList.toggle('is-month', isMonth);
    wellbeingBars.style.gridTemplateColumns = `repeat(${colsCount}, 1fr)`;
    wellbeingDays.style.gridTemplateColumns = `repeat(${colsCount}, 1fr)`;

    const entries = dates.map((dt) => {
      const key = getDateKey(dt);
      const total = (trackingData[key] && trackingData[key].totalSeconds) || 0;
      const dayLabel = isMonth
        ? String(dt.getDate())
        : (key === todayKey ? 'Nay' : DAY_SHORT_LABELS[dt.getDay()]);
      return { key, total, dayLabel, dayNum: dt.getDate() };
    });

    const rawMax = Math.max(...entries.map((e) => e.total), 0);
    let scaleMax = 3600;
    if (rawMax > 0) {
      const step = rawMax <= 1800 ? 600 : rawMax <= 7200 ? 1800 : 3600;
      scaleMax = Math.ceil(rawMax / step) * step;
    }

    if (wellbeingYMax) wellbeingYMax.textContent = formatAxisTime(scaleMax);
    if (wellbeingYMid) wellbeingYMid.textContent = formatAxisTime(scaleMax / 2);

    const activeTotal = (trackingData[selectedDateKey] && trackingData[selectedDateKey].totalSeconds) || 0;
    if (wellbeingSelectedLabel) {
      wellbeingSelectedLabel.textContent = `${formatShortLabel(selectedDateKey, todayKey)} — ${formatTime(activeTotal)}`;
    }

    wellbeingBars.innerHTML = '';
    wellbeingDays.innerHTML = '';

    entries.forEach((entry, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wellbeing-col';
      if (entry.key === todayKey) btn.classList.add('is-today');
      if (currentRange === 'day' && entry.key === selectedDateKey) btn.classList.add('selected');
      btn.title = `${formatShortLabel(entry.key, todayKey)}: ${formatTime(entry.total)}`;

      const val = document.createElement('span');
      val.className = 'wellbeing-bar-val';
      val.textContent = entry.total <= 0
        ? '0m'
        : entry.total < 60
          ? `${entry.total}s`
          : formatAxisTime(entry.total);

      const bar = document.createElement('div');
      bar.className = 'wellbeing-bar';
      const pct = entry.total > 0 ? Math.max(4, Math.round((entry.total / scaleMax) * 100)) : 2;
      bar.style.height = `${pct}%`;

      btn.appendChild(val);
      btn.appendChild(bar);
      btn.addEventListener('click', () => {
        selectedDateKey = entry.key;
        currentRange = 'day';
        document.querySelectorAll('#tab-analytics [data-range]').forEach((b) => {
          b.classList.toggle('active', b.dataset.range === 'day');
        });
        renderAnalytics();
      });
      wellbeingBars.appendChild(btn);

      const dayEl = document.createElement('span');
      dayEl.className = 'wellbeing-day';
      if (entry.key === todayKey) dayEl.classList.add('is-today');
      if (currentRange === 'day' && entry.key === selectedDateKey) dayEl.classList.add('is-selected');
      // On month view, show clean sparse ticks (1, 5, 10, 15, 20, 25, last)
      const showLabel = !isMonth || entry.dayNum === 1 || entry.dayNum % 5 === 0 || idx === entries.length - 1;
      dayEl.textContent = showLabel ? entry.dayLabel : '';
      wellbeingDays.appendChild(dayEl);
    });
  }

  if (modeWeekBtn) {
    modeWeekBtn.addEventListener('click', () => {
      timelineMode = 'week';
      periodOffset = 0;
      modeWeekBtn.classList.add('active');
      if (modeMonthBtn) modeMonthBtn.classList.remove('active');
      renderAnalytics();
    });
  }
  if (modeMonthBtn) {
    modeMonthBtn.addEventListener('click', () => {
      timelineMode = 'month';
      periodOffset = 0;
      modeMonthBtn.classList.add('active');
      if (modeWeekBtn) modeWeekBtn.classList.remove('active');
      renderAnalytics();
    });
  }
  if (periodPrevBtn) {
    periodPrevBtn.addEventListener('click', () => {
      periodOffset -= 1;
      renderAnalytics();
    });
  }
  if (periodNextBtn) {
    periodNextBtn.addEventListener('click', () => {
      if (periodOffset < 0) {
        periodOffset += 1;
        renderAnalytics();
      }
    });
  }

  segBtns.forEach((btn) => {
    if (!btn.dataset.range) return;
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-range]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentRange = btn.dataset.range;
      renderAnalytics();
    });
  });

  function renderAnalytics() {
    chrome.storage.local.get(['trackingData'], (res) => {
      const trackingData = res.trackingData || {};
      const todayKey = getDateKey(new Date());
      const { dates, label } = getPeriodDates(timelineMode, periodOffset);
      const periodKeys = dates.map((d) => getDateKey(d));
      if (!periodKeys.includes(selectedDateKey)) {
        selectedDateKey = periodKeys.includes(todayKey) ? todayKey : periodKeys[periodKeys.length - 1];
      }

      if (periodRangeLabel) periodRangeLabel.textContent = label;
      if (periodNextBtn) periodNextBtn.disabled = periodOffset >= 0;
      if (statPeriodLabel) {
        if (periodOffset < 0) {
          statPeriodLabel.textContent = timelineMode === 'month' ? 'Tổng tháng đang xem' : 'Tổng tuần đang xem';
        } else {
          statPeriodLabel.textContent = timelineMode === 'month' ? 'Tổng tháng này' : 'Tổng tuần này';
        }
      }
      if (rangePeriodBtn) rangePeriodBtn.textContent = timelineMode === 'month' ? 'Cả tháng' : 'Cả tuần';

      const todayTotal = (trackingData[todayKey] && trackingData[todayKey].totalSeconds) || 0;
      let periodTotal = 0;
      const periodDomains = {};
      const periodSubdomains = {};

      periodKeys.forEach((key) => {
        const day = trackingData[key];
        if (!day) return;
        periodTotal += day.totalSeconds || 0;
        if (day.domains) {
          Object.entries(day.domains).forEach(([dom, sec]) => {
            periodDomains[dom] = (periodDomains[dom] || 0) + (sec || 0);
          });
        }
        if (day.subdomains && typeof day.subdomains === 'object') {
          Object.entries(day.subdomains).forEach(([rootDom, subMap]) => {
            if (!subMap || typeof subMap !== 'object') return;
            if (!periodSubdomains[rootDom]) periodSubdomains[rootDom] = {};
            Object.entries(subMap).forEach(([subHost, sec]) => {
              periodSubdomains[rootDom][subHost] = (periodSubdomains[rootDom][subHost] || 0) + (sec || 0);
            });
          });
        }
      });

      if (statToday) statToday.textContent = formatTime(todayTotal);
      if (statWeek) statWeek.textContent = formatTime(periodTotal);
      renderWellbeingChart(trackingData, dates, todayKey);

      const selectedDayData = trackingData[selectedDateKey] || {};
      const sourceDomains = currentRange === 'day'
        ? (selectedDayData.domains || {})
        : periodDomains;
      const sourceSubdomains = currentRange === 'day'
        ? (selectedDayData.subdomains || {})
        : periodSubdomains;
      const rangeTotal = currentRange === 'day'
        ? (selectedDayData.totalSeconds || 0)
        : periodTotal;

      if (topDomainTitle) {
        topDomainTitle.textContent = currentRange === 'day'
          ? `Top domain — ${formatShortLabel(selectedDateKey, todayKey)}`
          : `Top domain — ${timelineMode === 'month' ? 'Cả tháng' : 'Cả tuần'}`;
      }

      const sorted = Object.entries(sourceDomains)
        .filter(([dom, sec]) => dom && dom !== 'null' && dom !== 'undefined' && sec > 0)
        .sort((a, b) => b[1] - a[1]);

      if (!domainListBody) return;
      domainListBody.innerHTML = '';

      if (sorted.length === 0) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 3;
        td.className = 'empty-note';
        td.style.textAlign = 'center';
        td.style.padding = '18px';
        td.textContent = 'Chưa có dữ liệu cho khoảng thời gian này.';
        tr.appendChild(td);
        domainListBody.appendChild(tr);
        return;
      }

      sorted.forEach(([dom, sec]) => {
        const pct = rangeTotal > 0 ? Math.round((sec / rangeTotal) * 100) : 0;
        const rawSubMap = sourceSubdomains[dom] && typeof sourceSubdomains[dom] === 'object'
          ? sourceSubdomains[dom]
          : {};
        const subEntries = Object.entries(rawSubMap)
          .filter(([sub, s]) => sub && sub !== 'null' && sub !== 'undefined' && s > 0)
          .sort((a, b) => b[1] - a[1]);
        const hasExpandableSubs = subEntries.length > 1 || (subEntries.length === 1 && subEntries[0][0] !== dom);
        const isExpanded = hasExpandableSubs && expandedDomains.has(dom);

        const tr = document.createElement('tr');

        const tdDom = document.createElement('td');
        const domainCell = document.createElement('div');
        domainCell.className = 'domain-cell';

        const toggleDomain = () => {
          if (expandedDomains.has(dom)) {
            expandedDomains.delete(dom);
          } else {
            expandedDomains.add(dom);
          }
          renderAnalytics();
        };

        if (hasExpandableSubs) {
          tr.classList.add('domain-row-expandable');
          tr.addEventListener('click', toggleDomain);

          const toggleBtn = document.createElement('button');
          toggleBtn.type = 'button';
          toggleBtn.className = 'expand-toggle';
          toggleBtn.textContent = isExpanded ? '▾' : '▸';
          toggleBtn.setAttribute('aria-expanded', String(isExpanded));
          toggleBtn.setAttribute('aria-label', isExpanded ? `Thu gọn ${dom}` : `Mở rộng ${dom}`);
          toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleDomain();
          });
          domainCell.appendChild(toggleBtn);
        } else {
          const spacer = document.createElement('span');
          spacer.className = 'expand-spacer';
          spacer.setAttribute('aria-hidden', 'true');
          domainCell.appendChild(spacer);
        }

        const domName = document.createElement('span');
        domName.className = 'domain-name';
        domName.textContent = dom;
        domainCell.appendChild(domName);
        tdDom.appendChild(domainCell);

        const tdTime = document.createElement('td');
        tdTime.textContent = formatTime(sec);

        const tdBar = document.createElement('td');
        const barCell = document.createElement('div');
        barCell.className = 'bar-cell';

        const barBg = document.createElement('div');
        barBg.className = 'bar-bg';
        const barFill = document.createElement('div');
        barFill.className = 'bar-fill';
        barFill.style.width = `${pct}%`;
        barBg.appendChild(barFill);

        const barPct = document.createElement('span');
        barPct.className = 'bar-pct';
        barPct.textContent = `${pct}%`;

        barCell.appendChild(barBg);
        barCell.appendChild(barPct);
        tdBar.appendChild(barCell);

        tr.appendChild(tdDom);
        tr.appendChild(tdTime);
        tr.appendChild(tdBar);
        domainListBody.appendChild(tr);

        if (isExpanded) {
          subEntries.forEach(([subHost, subSec]) => {
            const subPct = sec > 0 ? Math.min(100, Math.round((subSec / sec) * 100)) : 0;

            const subTr = document.createElement('tr');
            subTr.className = 'subdomain-row';

            const subTdDom = document.createElement('td');
            subTdDom.textContent = subHost;

            const subTdTime = document.createElement('td');
            subTdTime.textContent = formatTime(subSec);

            const subTdBar = document.createElement('td');
            const subBarCell = document.createElement('div');
            subBarCell.className = 'bar-cell';

            const subBarBg = document.createElement('div');
            subBarBg.className = 'bar-bg';
            const subBarFill = document.createElement('div');
            subBarFill.className = 'bar-fill';
            subBarFill.style.width = `${subPct}%`;
            subBarBg.appendChild(subBarFill);

            const subBarPct = document.createElement('span');
            subBarPct.className = 'bar-pct';
            subBarPct.textContent = `${subPct}%`;

            subBarCell.appendChild(subBarBg);
            subBarCell.appendChild(subBarPct);
            subTdBar.appendChild(subBarCell);

            subTr.appendChild(subTdDom);
            subTr.appendChild(subTdTime);
            subTr.appendChild(subTdBar);
            domainListBody.appendChild(subTr);
          });
        }
      });
    });
  }

  // --------------------------------------------------------------------------
  // Refresh & Sync
  // --------------------------------------------------------------------------
  function refreshAllConfig() {
    checkIncognitoAccess();
    updateLockBadges();
    loadEmergencyPassConfig();
    loadCustomBlockedDomains();
    loadActiveSubdomains();
    loadDailyQuotas();
    loadWorkSchedule();
    loadZappedSelectors();
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.theme) applyTheme(changes.theme.newValue);
    if (changes.strictFocusUntil || changes.quotaLockUntil) {
      if (
        changes.strictFocusUntil &&
        changes.strictFocusUntil.newValue &&
        Date.now() < changes.strictFocusUntil.newValue &&
        pendingFrictionKind === 'rule'
      ) {
        closeFrictionModal();
      }
      if (
        changes.quotaLockUntil &&
        changes.quotaLockUntil.newValue &&
        Date.now() < changes.quotaLockUntil.newValue &&
        pendingFrictionKind === 'quota'
      ) {
        closeFrictionModal();
      }
      updateLockBadges();
      loadCustomBlockedDomains();
      loadActiveSubdomains();
      loadDailyQuotas();
    }
    if (changes.customBlockedDomains || changes.hideBlockedDomains) loadCustomBlockedDomains();
    if (changes.activeSubdomains) loadActiveSubdomains();
    if (changes.dailyQuotas) loadDailyQuotas();
    if (changes.emergencyPassConfig) {
      loadEmergencyPassConfig();
      updateLockBadges();
    }
    if (changes.emergencyPassUsage || changes.emergencyPassLockUntil) {
      updateLockBadges();
    }
    if (changes.workSchedule) loadWorkSchedule();
    if (changes.zappedSelectors) loadZappedSelectors();
    if (changes.trackingData) {
      const analyticsPanel = document.getElementById('tab-analytics');
      const configPanel = document.getElementById('tab-config');
      if (analyticsPanel && analyticsPanel.classList.contains('active')) {
        renderAnalytics();
      }
      if (configPanel && configPanel.classList.contains('active')) {
        loadDailyQuotas();
      }
    }
  });

  startStatusTicker();
  refreshAllConfig();
  renderAnalytics();
});
