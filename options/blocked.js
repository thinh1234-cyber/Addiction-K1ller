document.addEventListener('DOMContentLoaded', () => {
  const statusBadge = document.getElementById('status-badge');
  const blockedDomainElem = document.getElementById('blocked-domain');
  const blockedReasonElem = document.getElementById('blocked-reason');
  const btnBackWork = document.getElementById('btn-back-work');
  const btnEmergencyPass = document.getElementById('btn-emergency-pass');

  let isActivatingEmergencyPass = false;

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function computeEmergencyState(res) {
    const config = (res && res.emergencyPassConfig) || {};
    const usage = (res && res.emergencyPassUsage) || {};
    const strictFocusUntil = (res && res.strictFocusUntil) || 0;
    const now = Date.now();
    const todayKey = getTodayKey();
    const limit = config.dailyLimit || 3;
    const durationMins = config.durationMinutes || 5;
    const usedToday = usage.date === todayKey ? (usage.used || 0) : 0;
    const remaining = Math.max(0, limit - usedToday);
    const isStrictLocked = Boolean(strictFocusUntil && now < strictFocusUntil);
    return { todayKey, limit, durationMins, usedToday, remaining, isStrictLocked, now };
  }

  function renderEmergencyPassState(res) {
    if (!btnEmergencyPass) return;
    const { limit, durationMins, remaining, isStrictLocked } = computeEmergencyState(res);
    if (isStrictLocked) {
      btnEmergencyPass.disabled = true;
      btnEmergencyPass.textContent = 'Strict Focus đang khóa';
    } else if (remaining <= 0) {
      btnEmergencyPass.disabled = true;
      btnEmergencyPass.textContent = `Hết lượt mở gấp hôm nay (0/${limit})`;
    } else {
      btnEmergencyPass.disabled = false;
      btnEmergencyPass.textContent = `Mở tạm ${durationMins} phút (còn ${remaining}/${limit} lượt)`;
    }
  }

  function normalizeTheme(theme) {
    return theme === 'light' || theme === 'light-white' ? 'light' : 'dark';
  }

  const emergencyKeys = ['emergencyPassConfig', 'emergencyPassUsage', 'strictFocusUntil', 'tempDomainUnblocks'];

  if (typeof chrome !== 'undefined' && chrome.storage) {
    if (chrome.storage.local) {
      chrome.storage.local.get(['theme', ...emergencyKeys], (res) => {
        document.body.setAttribute('data-theme', normalizeTheme(res && res.theme));
        renderEmergencyPassState(res);
      });
    }
    if (chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local') return;
        if (changes.theme) {
          document.body.setAttribute('data-theme', normalizeTheme(changes.theme.newValue));
        }
        if (emergencyKeys.some((key) => key in changes) && chrome.storage.local) {
          chrome.storage.local.get(emergencyKeys, (res) => {
            renderEmergencyPassState(res);
          });
        }
      });
    }
  }

  const params = new URLSearchParams(window.location.search);
  let domainParam = params.get('domain');
  const reasonParam = (params.get('reason') || '').toLowerCase().trim();

  if (!domainParam) {
    if (document.referrer) {
      try {
        domainParam = new URL(document.referrer).hostname;
      } catch (e) {
        domainParam = 'website.com';
      }
    } else {
      domainParam = 'website.com';
    }
  }

  const cleanDomain = domainParam.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  if (blockedDomainElem) {
    blockedDomainElem.textContent = cleanDomain || 'website.com';
  }

  if (reasonParam === 'quota') {
    document.body.classList.add('mode-quota');
    if (statusBadge) statusBadge.textContent = 'Hết hạn ngạch';
    if (blockedReasonElem) blockedReasonElem.textContent = 'Hết hạn ngạch hôm nay';
  } else {
    if (statusBadge) statusBadge.textContent = 'Đã chặn';
    if (blockedReasonElem) blockedReasonElem.textContent = 'Bị chặn';
  }

  function isReferrerBlockedDomain() {
    if (!document.referrer) return false;
    try {
      const refHost = new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
      const targetHost = cleanDomain
        .toLowerCase()
        .split(/[/?#]/)[0]
        .split(':')[0]
        .replace(/^\*\./, '')
        .replace(/^www\./, '')
        .replace(/\.$/, '');
      if (!targetHost) return false;
      return refHost === targetHost || refHost.endsWith(`.${targetHost}`);
    } catch (e) {
      return false;
    }
  }

  function handleBackOrClose() {
    window.close();
    setTimeout(() => {
      if (document.referrer && !isReferrerBlockedDomain() && window.history.length > 1) {
        window.history.back();
      } else if (btnBackWork) {
        btnBackWork.disabled = true;
        btnBackWork.textContent = 'Hãy đóng tab này';
      }
    }, 120);
  }

  if (btnBackWork) {
    btnBackWork.addEventListener('click', handleBackOrClose);
  }

  if (btnEmergencyPass) {
    btnEmergencyPass.addEventListener('click', () => {
      if (isActivatingEmergencyPass || btnEmergencyPass.disabled) return;
      if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) return;
      isActivatingEmergencyPass = true;

      chrome.storage.local.get(emergencyKeys, (res) => {
        const state = computeEmergencyState(res);
        if (state.isStrictLocked || state.remaining <= 0) {
          isActivatingEmergencyPass = false;
          renderEmergencyPassState(res);
          return;
        }

        const targetKey = cleanDomain.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '');
        const targetUrl = cleanDomain.replace(/^\*\./, '').replace(/\*+$/, '');
        const existing = res && res.tempDomainUnblocks && typeof res.tempDomainUnblocks === 'object'
          ? res.tempDomainUnblocks
          : {};

        const payload = {
          emergencyPassUsage: { date: state.todayKey, used: state.usedToday + 1 },
          tempDomainUnblocks: {
            ...existing,
            [targetKey]: {
              expireTime: state.now + state.durationMins * 60 * 1000,
              duration: state.durationMins * 60
            }
          }
        };

        chrome.storage.local.set(payload, () => {
          setTimeout(() => {
            window.location.replace(`https://${targetUrl}`);
          }, 150);
        });
      });
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || (e.altKey && e.key === 'ArrowLeft')) {
      e.preventDefault();
      handleBackOrClose();
    }
  });
});
