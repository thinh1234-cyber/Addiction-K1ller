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

  const params = new URLSearchParams(window.location.search);
  const rawDomainParam = params.get('domain');
  const reasonParam = (params.get('reason') || '').toLowerCase().trim();

  function parseValidDomain(raw) {
    if (typeof raw !== 'string' || !raw || /\s/.test(raw)) return '';
    if (raw.includes('://') && !/^https?:\/\//i.test(raw)) return '';
    if (!raw.includes('://') && /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) {
      const afterColon = raw.slice(raw.indexOf(':') + 1);
      if (!/^\d+(?:[/?#]|$)/.test(afterColon)) return '';
    }

    const stripped = raw.replace(/^https?:\/\//i, '');
    if (!stripped || stripped.startsWith('/') || stripped.includes('\\')) return '';

    const candidate = stripped.startsWith('*.') ? stripped.slice(2) : stripped;
    const authority = candidate.split(/[/?#]/)[0];
    if (!authority || authority.includes('@')) return '';

    try {
      const parsed = new URL(`https://${candidate}`);
      if (!parsed.hostname) return '';
      return stripped.replace(/^www\./i, '');
    } catch (e) {
      return '';
    }
  }

  const cleanDomain = parseValidDomain(rawDomainParam);
  const hasValidDomain = Boolean(cleanDomain);

  function renderEmergencyPassState(res) {
    if (!btnEmergencyPass) return;
    if (!hasValidDomain) {
      btnEmergencyPass.disabled = true;
      btnEmergencyPass.textContent = 'Không xác định được trang';
      return;
    }
    if (isActivatingEmergencyPass) {
      btnEmergencyPass.disabled = true;
      return;
    }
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

  if (blockedDomainElem) {
    blockedDomainElem.textContent = hasValidDomain ? cleanDomain : 'Trang bị chặn';
  }
  if (!hasValidDomain && btnEmergencyPass) {
    btnEmergencyPass.disabled = true;
    btnEmergencyPass.textContent = 'Không xác định được trang';
  }

  if (reasonParam === 'quota') {
    document.body.classList.add('mode-quota');
    if (statusBadge) statusBadge.textContent = 'Hết hạn ngạch';
    if (blockedReasonElem) blockedReasonElem.textContent = 'Hết hạn ngạch hôm nay';
  } else {
    if (statusBadge) statusBadge.textContent = 'Đã chặn';
    if (blockedReasonElem) blockedReasonElem.textContent = 'Bị chặn';
  }

  function extractHostWithoutPort(authority) {
    const value = (authority || '').toLowerCase();
    if (value.startsWith('[')) {
      const closingIdx = value.indexOf(']');
      return closingIdx !== -1 ? value.slice(0, closingIdx + 1) : value;
    }
    return value.split(':')[0];
  }

  function isReferrerBlockedDomain() {
    if (!hasValidDomain || !document.referrer) return false;
    try {
      const refUrl = new URL(document.referrer);
      const refHost = refUrl.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
      const refPath = (refUrl.pathname || '/').toLowerCase();

      const lowerTarget = cleanDomain.toLowerCase();
      const slashIdx = lowerTarget.indexOf('/');
      const authorityPart = (slashIdx === -1 ? lowerTarget : lowerTarget.slice(0, slashIdx)).split(/[?#]/)[0];
      const targetHost = extractHostWithoutPort(authorityPart)
        .replace(/^\*\./, '')
        .replace(/^www\./, '')
        .replace(/\.$/, '');
      if (!targetHost) return false;

      const hostMatches = refHost === targetHost || refHost.endsWith(`.${targetHost}`);
      if (!hostMatches) return false;

      if (slashIdx === -1) return true;

      const rawPathRule = lowerTarget.slice(slashIdx).split(/[?#]/)[0];
      if (!rawPathRule || rawPathRule === '/' || rawPathRule === '/*') return true;

      if (rawPathRule.includes('*')) {
        const escaped = rawPathRule.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
        return new RegExp(`^${escaped}`).test(refPath);
      }

      const normalizedRule = rawPathRule.replace(/\/+$/, '');
      return refPath === normalizedRule || refPath.startsWith(`${normalizedRule}/`);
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
      if (!hasValidDomain || isActivatingEmergencyPass || btnEmergencyPass.disabled) return;
      if (typeof chrome === 'undefined' || !chrome.runtime || typeof chrome.runtime.sendMessage !== 'function') {
        btnEmergencyPass.textContent = 'Không thể kết nối nền';
        return;
      }

      isActivatingEmergencyPass = true;
      btnEmergencyPass.disabled = true;
      btnEmergencyPass.textContent = 'Đang mở tạm...';

      chrome.runtime.sendMessage({ action: 'ACTIVATE_EMERGENCY_PASS', domain: cleanDomain }, (resp) => {
        const lastErr = chrome.runtime.lastError;
        if (!lastErr && resp && resp.ok === true) {
          const targetUrl = String(resp.targetUrl || cleanDomain)
            .replace(/^https?:\/\//i, '')
            .replace(/^\*\./, '')
            .replace(/\*+$/, '');
          window.location.replace(`https://${targetUrl}`);
          return;
        }

        isActivatingEmergencyPass = false;
        const errMsg = (lastErr && lastErr.message)
          || (resp && resp.error)
          || 'Không thể mở tạm. Thử lại.';
        if (statusBadge) statusBadge.textContent = 'Lỗi mở tạm';
        btnEmergencyPass.disabled = !hasValidDomain;
        btnEmergencyPass.textContent = errMsg;

        if (chrome.storage && chrome.storage.local) {
          chrome.storage.local.get(emergencyKeys, (res) => {
            const state = computeEmergencyState(res);
            if (state.isStrictLocked || state.remaining <= 0) {
              renderEmergencyPassState(res);
            }
          });
        }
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
