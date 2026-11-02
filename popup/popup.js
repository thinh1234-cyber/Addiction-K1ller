/* ==========================================================================
   ADDICTION K1LLER - Popup Interface Controller (Ultra-Minimalist 60fps)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const themeSelect = document.getElementById('theme-select');
  const inspectBtn = document.getElementById('inspect-btn');
  const resetZappedBtn = document.getElementById('reset-zapped-btn');
  const settingsBtn = document.getElementById('settings-btn');
  const monkBadge = document.getElementById('monk-status-badge');
  const monkStatusText = document.getElementById('monk-status-text');
  const statusMicrocopy = document.getElementById('status-microcopy');

  const platforms = ['facebook', 'youtube', 'tiktok', 'instagram', 'threads'];
  const DEFAULT_TEMP_UNBLOCK_SECONDS = 60;

  const PLATFORM_NAMES = {
    facebook: 'Facebook',
    youtube: 'YouTube',
    tiktok: 'TikTok',
    instagram: 'Instagram',
    threads: 'Threads'
  };

  // 1. Theme Selector Synchronization
  chrome.storage.local.get(['theme'], (res) => {
    const currentTheme = res.theme || 'dark';
    document.body.setAttribute('data-theme', currentTheme);
    if (themeSelect) themeSelect.value = currentTheme;
  });

  if (themeSelect) {
    themeSelect.addEventListener('change', (e) => {
      const selectedTheme = e.target.value;
      document.body.setAttribute('data-theme', selectedTheme);
      chrome.storage.local.set({ theme: selectedTheme });
    });
  }

  // 2. Load Platform Switch States & Live Countdown Badges (Zero Layout Shift)
  function updateSwitchesAndLabels() {
    chrome.storage.local.get([...platforms, 'tempUnblocks', 'strictFocusUntil'], (res) => {
      const tempUnblocks = res.tempUnblocks || {};
      const now = Date.now();
      let activeUnblocksCount = 0;
      let minRemainingSec = null;

      platforms.forEach((p) => {
        const checkbox = document.getElementById(p);
        const nameElem = document.getElementById(`label-${p}`);
        const countdownElem = document.getElementById(`countdown-${p}`);
        const isChecked = res[p] !== false;

        if (checkbox && checkbox.checked !== isChecked) {
          checkbox.checked = isChecked;
        }

        // Keep platform name static to eliminate jumpy layout shifts
        if (nameElem && nameElem.textContent !== PLATFORM_NAMES[p]) {
          nameElem.textContent = PLATFORM_NAMES[p];
        }

        const item = tempUnblocks[p];
        if (!isChecked && item && item.expireTime) {
          const remainingSec = Math.max(0, Math.ceil((item.expireTime - now) / 1000));
          if (remainingSec > 0) {
            activeUnblocksCount++;
            if (minRemainingSec === null || remainingSec < minRemainingSec) {
              minRemainingSec = remainingSec;
            }
            if (countdownElem) {
              countdownElem.textContent = `${remainingSec}s`;
              countdownElem.classList.add('active');
            }
          } else {
            if (countdownElem) {
              countdownElem.textContent = '';
              countdownElem.classList.remove('active');
            }
          }
        } else {
          if (countdownElem) {
            countdownElem.textContent = '';
            countdownElem.classList.remove('active');
          }
        }
      });

      // Update Monk Mode / Discipline Status Indicator
      if (monkBadge) {
        const isStrictActive = res.strictFocusUntil && now < res.strictFocusUntil;
        const allBlocked = platforms.every((p) => res[p] !== false);

        let statusLabel = 'Monk Mode Active';
        let microcopyText = 'Clean Focus · 0 Distractions';
        let statusClass = 'status-indicator monk-active';

        if (isStrictActive) {
          const leftMins = Math.ceil((res.strictFocusUntil - now) / 60000);
          statusLabel = `Deep Work (${leftMins}m)`;
          microcopyText = 'Khóa kỷ luật tập trung';
          statusClass = 'status-indicator monk-strict';
        } else if (activeUnblocksCount > 0 && minRemainingSec !== null) {
          statusLabel = `Tạm mở (${minRemainingSec}s)`;
          microcopyText = `${activeUnblocksCount} nền tảng tạm dừng chặn`;
          statusClass = 'status-indicator monk-paused';
        } else if (allBlocked) {
          statusLabel = 'Monk Mode Active';
          microcopyText = 'Clean Focus · 0 Distractions';
          statusClass = 'status-indicator monk-active';
        } else {
          statusLabel = 'Focus Shield';
          microcopyText = 'Đang bảo vệ luồng tập trung';
          statusClass = 'status-indicator monk-default';
        }

        if (monkStatusText) {
          monkStatusText.textContent = statusLabel;
        } else {
          monkBadge.textContent = statusLabel;
        }

        if (statusMicrocopy) {
          statusMicrocopy.textContent = microcopyText;
        }

        monkBadge.className = statusClass;
      }
    });
  }

  // Initial Run & 1-Second Countdown Ticker
  updateSwitchesAndLabels();
  const ticker = setInterval(updateSwitchesAndLabels, 1000);

  window.addEventListener('unload', () => {
    clearInterval(ticker);
  });

  // Sync state changes in real time across storage events
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local') {
      const keys = Object.keys(changes);
      const isRelevant = keys.some((k) =>
        platforms.includes(k) || k === 'tempUnblocks' || k === 'strictFocusUntil' || k === 'theme'
      );
      if (isRelevant) {
        if (changes.theme && themeSelect) {
          document.body.setAttribute('data-theme', changes.theme.newValue);
          themeSelect.value = changes.theme.newValue;
        }
        updateSwitchesAndLabels();
      }
    }
  });

  // Attach Switch OnChange Handlers with Strict Focus Lock Enforcement
  platforms.forEach((p) => {
    const checkbox = document.getElementById(p);
    if (checkbox) {
      checkbox.addEventListener('change', (e) => {
        const isChecked = e.target.checked;

        chrome.storage.local.get(['tempUnblocks', 'strictFocusUntil'], (res) => {
          const now = Date.now();
          if (res.strictFocusUntil && now < res.strictFocusUntil) {
            const leftMins = Math.ceil((res.strictFocusUntil - now) / 60000);
            alert(`🔒 Chế Độ Tập Trung Cao Độ đang kích hoạt (còn ${leftMins} phút)!\n\nKhông thể tắt chặn nền tảng trong thời gian này.`);
            checkbox.checked = true; // revert switch state
            updateSwitchesAndLabels();
            return;
          }

          const tempUnblocks = res.tempUnblocks || {};

          if (!isChecked) {
            // Standardized 60 seconds temporary focus reprieve
            const durationSec = DEFAULT_TEMP_UNBLOCK_SECONDS;
            const expireTime = Date.now() + durationSec * 1000;

            tempUnblocks[p] = { expireTime, duration: durationSec };

            chrome.storage.local.set({ [p]: false, tempUnblocks }, () => {
              updateSwitchesAndLabels();
            });
          } else {
            delete tempUnblocks[p];
            chrome.storage.local.set({ [p]: true, tempUnblocks }, () => {
              updateSwitchesAndLabels();
            });
          }
        });
      });
    }
  });

  // 3. Inspect Mode Button Handler (Zapper Mask)
  if (inspectBtn) {
    inspectBtn.addEventListener('click', async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !tab.id) {
          alert('Không tìm thấy tab trình duyệt đang hoạt động.');
          return;
        }

        // Avoid injecting on chrome:// or edge:// internal pages
        if (tab.url && (tab.url.startsWith('chrome://') || tab.url.startsWith('edge://') || tab.url.startsWith('about:'))) {
          alert('Zapper không thể hoạt động trên các trang hệ thống nội bộ của trình duyệt.');
          return;
        }

        chrome.tabs.sendMessage(tab.id, { action: 'TOGGLE_INSPECT' }, (res) => {
          if (chrome.runtime.lastError) {
            alert('Không thể kết nối đến trang web hiện tại. Vui lòng tải lại trang rồi thử lại.');
            return;
          }

          if (res && res.status === 'INSPECT_ENABLED') {
            inspectBtn.innerHTML = '<span class="btn-zapper-label">❌ Dừng Che Vùng (Zapper)</span><kbd class="hotkey-badge">Alt+Z</kbd>';
            inspectBtn.classList.add('btn-zapper-active');
          } else {
            inspectBtn.innerHTML = '<span class="btn-zapper-label">🎯 Bật Zapper (Che Lớp Phủ)</span><kbd class="hotkey-badge">Alt+Z</kbd>';
            inspectBtn.classList.remove('btn-zapper-active');
          }
        });
      } catch (err) {
        console.error('Error toggling inspector:', err);
      }
    });
  }

  // 4. Reset Zapped Elements
  if (resetZappedBtn) {
    resetZappedBtn.addEventListener('click', async () => {
      if (confirm('Bạn có muốn khôi phục lại tất cả các vùng đã che không?')) {
        chrome.storage.local.set({ zappedSelectors: [] }, async () => {
          try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab && tab.id) {
              chrome.tabs.sendMessage(tab.id, { action: 'RESET_ZAPPED' }, () => {
                if (chrome.runtime.lastError) { /* noop */ }
              });
            }
          } catch (e) {
            // ignore
          }
          alert('Đã khôi phục các vùng đã che thành công!');
        });
      }
    });
  }

  // 5. Open Settings Dashboard Button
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
