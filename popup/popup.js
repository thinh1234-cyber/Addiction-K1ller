document.addEventListener('DOMContentLoaded', () => {
  const inspectBtn = document.getElementById('inspect-btn');
  const inspectLabel = document.getElementById('inspect-label');
  const resetZappedBtn = document.getElementById('reset-zapped-btn');
  const settingsBtn = document.getElementById('settings-btn');
  const monkBadge = document.getElementById('monk-status-badge');
  const monkStatusText = document.getElementById('monk-status-text');
  const passCounterEl = document.getElementById('pass-counter');
  const strictDurationSelect = document.getElementById('popup-strict-duration');
  const strictBtn = document.getElementById('popup-strict-btn');
  const workSwitch = document.getElementById('popup-work-switch');
  const workTimeEl = document.getElementById('popup-work-time');
  const whitelistCountEl = document.getElementById('popup-whitelist-count');
  const whitelistListEl = document.getElementById('popup-whitelist-list');

  const DEFAULT_EMERGENCY_LIMIT = 3;

  function getTodayKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getPassState(res) {
    const config = res.emergencyPassConfig || {};
    const usage = res.emergencyPassUsage || {};
    const todayKey = getTodayKey();
    const limit = config.dailyLimit || DEFAULT_EMERGENCY_LIMIT;
    const usedToday = usage.date === todayKey ? (usage.used || 0) : 0;
    const remaining = Math.max(0, limit - usedToday);
    return { limit, remaining };
  }

  function normalizeTheme(theme) {
    return theme === 'light' || theme === 'light-white' ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    document.body.setAttribute('data-theme', normalizeTheme(theme));
  }

  chrome.storage.local.get(['theme'], (res) => {
    applyTheme(res.theme);
  });

  function updateUI() {
    chrome.storage.local.get(
      ['strictFocusUntil', 'emergencyPassConfig', 'emergencyPassUsage', 'workSchedule'],
      (res) => {
        const now = Date.now();
        const isStrict = Boolean(res.strictFocusUntil && now < res.strictFocusUntil);
        const sched = res.workSchedule || { enabled: false, start: '08:00', end: '17:00' };

        if (workSwitch && workSwitch.checked !== Boolean(sched.enabled)) {
          workSwitch.checked = Boolean(sched.enabled);
        }
        if (workTimeEl) {
          workTimeEl.textContent = `${sched.start || '08:00'} – ${sched.end || '17:00'}`;
        }

        if (passCounterEl) {
          const { limit, remaining } = getPassState(res);
          passCounterEl.textContent = `${remaining}/${limit} lượt`;
          passCounterEl.classList.toggle('empty', remaining === 0);
        }

        if (strictDurationSelect) strictDurationSelect.disabled = isStrict;
        if (strictBtn) {
          strictBtn.disabled = isStrict;
          if (isStrict) {
            const leftMins = Math.ceil((res.strictFocusUntil - now) / 60000);
            strictBtn.textContent = `Đang khóa (${leftMins}m)`;
          } else {
            strictBtn.textContent = 'Bật Strict Mode';
          }
        }

        if (!monkBadge || !monkStatusText) return;
        monkBadge.classList.remove('monk-strict', 'monk-paused', 'monk-active', 'monk-default');
        if (isStrict) {
          const leftMins = Math.ceil((res.strictFocusUntil - now) / 60000);
          monkBadge.classList.add('monk-strict');
          monkStatusText.textContent = `Strict Focus (${leftMins}m)`;
        } else {
          monkBadge.classList.add('monk-active');
          monkStatusText.textContent = 'Sẵn sàng';
        }
      }
    );
  }

  function renderWhitelist() {
    if (!whitelistListEl) return;
    chrome.storage.local.get(['activeSubdomains'], (res) => {
      const raw = Array.isArray(res.activeSubdomains) ? res.activeSubdomains : [];
      const rules = raw
        .filter((item) => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim());

      if (whitelistCountEl) {
        whitelistCountEl.textContent = rules.length > 0 ? String(rules.length) : '';
      }

      whitelistListEl.innerHTML = '';
      if (rules.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'whitelist-empty';
        empty.textContent = 'Chưa có whitelist (thêm trong Cài đặt)';
        whitelistListEl.appendChild(empty);
        return;
      }

      const frag = document.createDocumentFragment();
      rules.forEach((rule) => {
        const target = rule
          .replace(/^https?:\/\//i, '')
          .replace(/^\*\./, '')
          .replace(/\*+$/, '');
        const link = document.createElement('a');
        link.className = 'whitelist-item';
        link.href = `https://${target}`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.title = rule;
        link.textContent = rule;
        frag.appendChild(link);
      });
      whitelistListEl.appendChild(frag);
    });
  }

  updateUI();
  renderWhitelist();
  const ticker = setInterval(updateUI, 1000);
  window.addEventListener('pagehide', () => clearInterval(ticker));

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.theme) applyTheme(changes.theme.newValue);
    if (changes.activeSubdomains) renderWhitelist();
    if (changes.strictFocusUntil || changes.emergencyPassConfig || changes.emergencyPassUsage || changes.workSchedule) {
      updateUI();
    }
  });

  if (workSwitch) {
    workSwitch.addEventListener('change', () => {
      chrome.storage.local.get(['workSchedule'], (res) => {
        const sched = res.workSchedule || { enabled: false, start: '08:00', end: '17:00' };
        chrome.storage.local.set({
          workSchedule: {
            enabled: workSwitch.checked,
            start: sched.start || '08:00',
            end: sched.end || '17:00'
          }
        });
      });
    });
  }

  if (strictBtn && strictDurationSelect) {
    strictBtn.addEventListener('click', () => {
      const mins = parseInt(strictDurationSelect.value, 10);
      if (isNaN(mins) || mins <= 0) return;
      const expireTime = Date.now() + mins * 60 * 1000;
      chrome.storage.local.set({ strictFocusUntil: expireTime }, updateUI);
    });
  }

  if (inspectBtn) {
    inspectBtn.addEventListener('click', async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !tab.id) {
          alert('Không tìm thấy tab đang hoạt động.');
          return;
        }
        if (tab.url && (tab.url.startsWith('chrome://') || tab.url.startsWith('edge://') || tab.url.startsWith('about:'))) {
          alert('Zapper không hoạt động trên trang hệ thống của trình duyệt.');
          return;
        }

        chrome.tabs.sendMessage(tab.id, { action: 'TOGGLE_INSPECT' }, (res) => {
          if (chrome.runtime.lastError) {
            alert('Không kết nối được tới trang. Hãy tải lại trang rồi thử lại.');
            return;
          }
          const enabled = res && res.status === 'INSPECT_ENABLED';
          inspectBtn.classList.toggle('active', enabled);
          if (inspectLabel) {
            inspectLabel.textContent = enabled ? 'Dừng Zapper' : 'Ẩn phần tử (Zapper)';
          }
        });
      } catch (err) {
        console.error('Error toggling inspector:', err);
      }
    });
  }

  if (resetZappedBtn) {
    resetZappedBtn.addEventListener('click', () => {
      if (!confirm('Khôi phục tất cả các vùng đã ẩn?')) return;
      chrome.storage.local.set({ zappedSelectors: [] }, async () => {
        try {
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (tab && tab.id) {
            chrome.tabs.sendMessage(tab.id, { action: 'RESET_ZAPPED', scope: 'all' }, () => {
              if (chrome.runtime.lastError) { /* noop */ }
            });
          }
        } catch (e) {
          // ignore
        }
        alert('Đã khôi phục các vùng đã ẩn.');
      });
    });
  }

  if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
      if (chrome.runtime.openOptionsPage) {
        chrome.runtime.openOptionsPage();
      } else {
        window.open(chrome.runtime.getURL('options/settings.html'));
      }
    });
  }
});
