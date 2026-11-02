/* ==========================================================================
   ADDICTION K1LLER - Dynamic Content Script & Multi-Platform Eradicator
   ========================================================================== */

(function () {
  'use strict';

  const hostname = window.location.hostname;

  let isInspectMode = false;

  let settings = {
    facebook: true,
    youtube: true,
    tiktok: true,
    instagram: true,
    threads: true,
    customBlockedDomains: [],
    zappedSelectors: []
  };

  // 30 Gen Z Sarcastic / Motivational Quotes for Custom Blocked Sites
  const GENZ_SARCASTIC_QUOTES = [
    // 1 - 10
    "Bớt lướt web vô bổ lại đi bạn ơi. Tương lai sáng lạn không nằm ở cái sự lười biếng này đâu!",
    "Ủa rồi định lướt tới mấy giờ? KPI chưa xong mà tâm trí cứ đòi sang chảnh giải trí 'xíu' à?",
    "Vào đây làm gì nữa? Tính trốn việc à? Thôi quay lại làm việc đi cho đời bớt nợ!",
    "Tầm này người ta đang cày tiền cày tri thức, còn bạn thì đang cố vào cái trang này. Thấy sai sai chưa?",
    "Nghèo thì phải bôn ba, lười biếng thì chỉ có ăn cám thôi! Đóng tab ngay còn kịp!",
    "Ủa alo? Não bảo làm việc mà tay lại linh tinh gì đấy? Tỉnh táo lại giùm cái!",
    "Định vô đây kiếm tý dopamine bẩn đúng không? Mơ đi, mở công việc lên mà cày!",
    "Sống có trách nhiệm với bản thân chút đi bạn ơi. Trang này đâu có trả lương cho bạn đâu?",
    "Chán bạn thật sự luôn á! Mới tập trung được 5 phút đã mò vào đây rồi. Yếu đuối vậy?",
    "Muốn giàu sang thành công hay muốn thất nghiệp ăn bám? Chọn đi rồi tắt tab này ngay!",
    // 11 - 20
    "Mở tab này lên tính giải trí hay tính giải tán luôn sự nghiệp?",
    "Nhìn lại cái To-Do List đi bạn ơi, nó đang khóc thét kìa chứ ngồi đó mà lướt!",
    "Tuổi trẻ này ngắn lắm, đừng lãng phí nó vào mấy cái click chuột vô nghĩa này nữa!",
    "Ủa rồi ai làm công việc giùm bạn? Cả thế giới đang tiến lên mà bạn lại đứng đây lướt web?",
    "Nuôi hoài hoài chưa thấy lớn, mới gặp tý áp lực đã mò vào trang web này tìm cảm giác an toàn à?",
    "Trang này không giúp bạn trả tiền nhà, tiền điện hay tiền cà phê đâu. Tắt đi cày tiếp!",
    "Đừng biến sự lười biếng thành thói quen. Đóng tab lại và làm điều có ích hơn đi!",
    "Muốn có kết quả hơn người thì phải chịu được cảm giác làm việc khi người khác đang chơi!",
    "Thôi đừng tự lừa dối bản thân nữa. Bạn thừa biết vào đây chỉ tốn thời gian thôi mà?",
    "Bật chế độ nghiêm túc lên đi! Trẻ không bôn ba, già hối hận không kịp đâu!",
    // 21 - 30
    "Ủa tưởng hôm nay quyết tâm cày code/học tập dữ lắm mà? Sao lại xuất hiện ở đây?",
    "Mặt hồ gợn sóng vì gió, còn sự nghiệp bạn gợn sóng vì mấy cái tab vô bổ này đó!",
    "Tắt tab này ngay trước khi sự lười biếng nuốt chửng nấc thang sự nghiệp của bạn!",
    "Bạn có 24h mỗi ngày giống như mọi tỷ phú. Khác biệt là họ không lướt trang web này!",
    "Hành động nhỏ tạo nên số phận lớn. Việc đóng tab này chính là bước đầu tiên đó!",
    "Đừng để sự nuông chiều bản thân hôm nay trở thành nước mắt của ngày mai!",
    "Tính lướt 'nốt 5 phút' nữa đúng không? 5 phút của bạn kéo dài từ sáng tới chiều rồi đó!",
    "Thời gian là tài sản duy nhất mất đi không lấy lại được. Đừng ném nó qua cửa sổ!",
    "Vắng bạn trang này vẫn hoạt động bình thường, nhưng thiếu sự tập trung thì tương lai bạn bị ảnh hưởng đó!",
    "Đủ rồi đấy! Quay lại làm việc ngay và luôn, chiến binh không được gục ngã trước cám dỗ!"
  ];

  // Helper: Is element inside a Messenger or Chat container?
  function isInsideChat(el) {
    if (!el) return false;
    return !!(
      el.closest('[data-pagelet="ChatTab"]') ||
      el.closest('[role="dialog"]') ||
      el.closest('[aria-label="Messenger"]') ||
      el.closest('[aria-label="Đoạn chat"]') ||
      el.closest('[aria-label="Messaging"]') ||
      el.closest('[role="complementary"]')
    );
  }

  // Helper: Get today's date formatted as YYYY-MM-DD
  function getTodayKey() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Helper: Check if domain is specifically threads.net
  function isThreadsDomain(host) {
    if (!host) return false;
    const clean = host.toLowerCase().trim().replace(/^www\./, '').split(':')[0];
    return clean === 'threads.net' || clean.endsWith('.threads.net');
  }

  // Helper: Check if currently within active workSchedule hours
  function isWorkHoursActive(sched) {
    if (!sched || !sched.enabled || !sched.start || !sched.end) return false;
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const [sH, sM] = sched.start.split(':').map(Number);
    const [eH, eM] = sched.end.split(':').map(Number);
    const startMinutes = (sH || 0) * 60 + (sM || 0);
    const endMinutes = (eH || 0) * 60 + (eM || 0);

    if (startMinutes <= endMinutes) {
      return currentMinutes >= startMinutes && currentMinutes < endMinutes;
    } else {
      return currentMinutes >= startMinutes || currentMinutes < endMinutes;
    }
  }

  // Helper: Check if domain exceeded daily quota
  function checkDailyQuotaExceeded(host, dailyQuotas, trackingData, quotaExceededDomains) {
    if (!host) return null;
    const cleanHost = host.toLowerCase().trim().replace(/^www\./, '').split(':')[0];
    const rootDom = extractRootDomain(host);

    // 1. Explicit list from background
    if (Array.isArray(quotaExceededDomains)) {
      for (const d of quotaExceededDomains) {
        if (!d) continue;
        const cleanD = d.toLowerCase().trim().replace(/^www\./, '').split(':')[0];
        if (cleanD === cleanHost || cleanD === rootDom) {
          const quotaMins = (dailyQuotas && (dailyQuotas[cleanD] || dailyQuotas[cleanHost] || dailyQuotas[rootDom])) || 0;
          return { domain: cleanD, quotaMins };
        }
      }
    }

    // 2. Computed against dailyQuotas and trackingData
    if (!dailyQuotas || typeof dailyQuotas !== 'object') return null;

    let targetRule = null;
    let quotaMins = 0;

    if (dailyQuotas[cleanHost] !== undefined) {
      targetRule = cleanHost;
      quotaMins = Number(dailyQuotas[cleanHost]);
    } else if (rootDom && dailyQuotas[rootDom] !== undefined) {
      targetRule = rootDom;
      quotaMins = Number(dailyQuotas[rootDom]);
    }

    if (!targetRule || isNaN(quotaMins) || quotaMins <= 0) return null;

    const quotaSeconds = quotaMins * 60;
    const todayKey = getTodayKey();
    const todayDomains = trackingData && trackingData[todayKey] && trackingData[todayKey].domains;

    if (todayDomains) {
      const spentSec = (todayDomains[targetRule] || 0) + (cleanHost !== targetRule ? (todayDomains[cleanHost] || 0) : 0);
      if (spentSec >= quotaSeconds) {
        return { domain: targetRule, quotaMins, spentSec };
      }
    }

    return null;
  }

  // --------------------------------------------------------------------------
  // DYNAMIC CSS RULE INJECTION (0ms FOUC) & USER ZAPPED SELECTORS
  // --------------------------------------------------------------------------
  const DYNAMIC_ZAPPED_STYLE_ID = 'kill-addiction-zapped-stylesheet';

  // Sanitizer: Purge dangerous or over-broad selectors that could blank out entire pages
  function sanitizeZappedSelectors(selectors) {
    if (!Array.isArray(selectors)) return [];
    const DANGEROUS = new Set([
      '*', 'html', 'body', 'div', 'span', 'p', 'a', 'main', 'section', 'article',
      '[role="main"]', '[role="feed"]', '[role="region"]', '[role="banner"]', '[role="navigation"]',
      '[data-pagelet="root"]', '[data-pagelet="Feed"]', '[data-pagelet="GroupFeed"]',
      '[data-pagelet="VideoFeed"]', '[data-pagelet="Stories"]',
      '[data-pressable-container="true"]', '[data-pressable-container]',
      'div[data-pressable-container="true"]', 'a[data-pressable-container="true"]',
      'div[role="feed"]', 'div[role="main"]', 'div[role="region"]'
    ]);

    return selectors.filter((item) => {
      const sel = typeof item === 'object' ? item.selector : item;
      if (!sel || typeof sel !== 'string') return false;
      const clean = sel.trim().toLowerCase();
      if (!clean) return false;
      if (DANGEROUS.has(clean)) return false;
      if (/^[a-z]+$/i.test(clean)) return false; // bare tag name like 'div', 'span'
      return true;
    });
  }

  function updateDynamicZappedStylesheet(selectors) {
    let styleEl = document.getElementById(DYNAMIC_ZAPPED_STYLE_ID);
    const sanitized = sanitizeZappedSelectors(selectors);
    if (sanitized.length === 0) {
      if (styleEl) styleEl.remove();
      return;
    }

    // Filter valid CSS selectors to prevent syntax errors from breaking the stylesheet
    const validRules = [];
    sanitized.forEach((item) => {
      const sel = typeof item === 'object' ? item.selector : item;
      const mode = (typeof item === 'object' && item.mode) ? item.mode : 'mask';
      if (!sel || typeof sel !== 'string') return;
      const trimmed = sel.trim();
      if (!trimmed) return;
      try {
        document.querySelector(trimmed);
        validRules.push({ selector: trimmed, mode });
      } catch (e) {}
    });

    if (validRules.length === 0) {
      if (styleEl) styleEl.remove();
      return;
    }

    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = DYNAMIC_ZAPPED_STYLE_ID;
      const targetParent = document.head || document.documentElement;
      if (targetParent) {
        targetParent.appendChild(styleEl);
      }
    }

    // Dynamic CSS Rules injected for 0ms FOUC
    const rules = validRules
      .map(({ selector: sel, mode }) => {
        if (mode === 'collapse') {
          return `
      ${sel} {
        display: none !important;
      }`;
        }
        return `
      ${sel} {
        position: relative !important;
        isolation: isolate !important;
        user-select: none !important;
      }
      ${sel}:not(.kill-addiction-peeking)::before {
        content: '' !important;
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        background: radial-gradient(circle at 50% 30%, rgba(30, 41, 59, 0.96), rgba(9, 13, 22, 0.99)) !important;
        backdrop-filter: blur(25px) !important;
        -webkit-backdrop-filter: blur(25px) !important;
        border-radius: inherit !important;
        border: 1px dashed rgba(255, 255, 255, 0.22) !important;
        z-index: 2147483640 !important;
        pointer-events: auto !important;
        cursor: pointer !important;
        visibility: visible !important;
        transition: opacity 0.3s ease !important;
      }
      ${sel}:not(.kill-addiction-peeking) > :not(.kill-addiction-zapper-mask-host):not(kill-addiction-zapper-mask) {
        visibility: hidden !important;
        pointer-events: none !important;
      }
      ${sel}:is(img, video, iframe, canvas, embed):not(.kill-addiction-peeking),
      img${sel}:not(.kill-addiction-peeking),
      video${sel}:not(.kill-addiction-peeking) {
        filter: blur(30px) grayscale(100%) brightness(0.2) !important;
        opacity: 0.12 !important;
        pointer-events: none !important;
        transition: filter 0.3s ease, opacity 0.3s ease !important;
      }`;
      })
      .join('\n');

    styleEl.textContent = rules;
  }

  // Freeze & mute media inside zapped container to prevent background audio leaks & bandwidth waste
  function freezeMedia(target) {
    if (!target) return;
    const mediaList = [];
    try {
      if (target.matches && target.matches('video, audio')) mediaList.push(target);
      if (target.querySelectorAll) mediaList.push(...target.querySelectorAll('video, audio'));
      mediaList.forEach((m) => {
        try {
          m.pause();
          m.muted = true;
          m.removeAttribute('autoplay');
        } catch (e) {}
      });
    } catch (e) {}
  }

  // --------------------------------------------------------------------------
  // NEXT-GEN ZAPPER MASK: ROBUST CLOSED SHADOW DOM MASK COMPONENT
  // --------------------------------------------------------------------------

  // Helper: Create robust Closed Shadow DOM Mask Host (never fails on CSP / custom element registry)
  function createZapperMaskHost(mountParent, selector) {
    const host = document.createElement('div');
    host.className = 'kill-addiction-zapper-mask-host';
    host.setAttribute('data-selector', selector || '');
    host.style.cssText = 'all: initial !important; position: absolute !important; inset: 0 !important; top: 0 !important; left: 0 !important; width: 100% !important; height: 100% !important; z-index: 2147483641 !important; display: flex !important; align-items: center !important; justify-content: center !important; pointer-events: auto !important; box-sizing: border-box !important;';

    const shadow = host.attachShadow({ mode: 'closed' });
    let isPeeking = false;
    let peekTimer = null;
    let remainingSec = 5;

    shadow.innerHTML = `
      <style>
        :host {
          all: initial !important;
          position: absolute !important;
          inset: 0 !important;
          top: 0 !important;
          left: 0 !important;
          width: 100% !important;
          height: 100% !important;
          min-height: 48px !important;
          z-index: 2147483641 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          box-sizing: border-box !important;
          pointer-events: auto !important;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
          user-select: none !important;
          transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1) !important;
        }

        :host(.is-peeking) {
          opacity: 0.05 !important;
          pointer-events: none !important;
        }

        *, *::before, *::after {
          box-sizing: border-box !important;
          margin: 0 !important;
          padding: 0 !important;
        }

        .mask-backdrop {
          position: absolute !important;
          inset: 0 !important;
          width: 100% !important;
          height: 100% !important;
          background: radial-gradient(circle at 50% 30%, rgba(30, 41, 59, 0.96), rgba(9, 13, 22, 0.99)) !important;
          backdrop-filter: blur(24px) !important;
          -webkit-backdrop-filter: blur(24px) !important;
          border: 1px dashed rgba(255, 255, 255, 0.2) !important;
          border-radius: inherit !important;
          cursor: pointer !important;
        }

        .mask-card {
          position: relative !important;
          z-index: 2 !important;
          background: rgba(15, 23, 42, 0.92) !important;
          border: 1px solid rgba(255, 255, 255, 0.14) !important;
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.65), 0 0 1px 1px rgba(255, 255, 255, 0.08) !important;
          border-radius: 14px !important;
          padding: 16px 20px !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          gap: 10px !important;
          text-align: center !important;
          max-width: 90% !important;
          min-width: 230px !important;
          backdrop-filter: blur(12px) !important;
          -webkit-backdrop-filter: blur(12px) !important;
          animation: cardPopIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
          pointer-events: auto !important;
        }

        @keyframes cardPopIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .card-header {
          display: flex !important;
          align-items: center !important;
          gap: 8px !important;
        }

        .shield-icon {
          font-size: 20px !important;
          filter: drop-shadow(0 2px 6px rgba(56, 189, 248, 0.4)) !important;
        }

        .card-title {
          font-size: 13px !important;
          font-weight: 700 !important;
          color: #f8fafc !important;
          letter-spacing: -0.2px !important;
        }

        .selector-badge {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
          font-size: 11px !important;
          color: #38bdf8 !important;
          background: rgba(56, 189, 248, 0.12) !important;
          border: 1px solid rgba(56, 189, 248, 0.25) !important;
          padding: 2px 8px !important;
          border-radius: 6px !important;
          max-width: 320px !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          white-space: nowrap !important;
        }

        .actions-group {
          display: flex !important;
          align-items: center !important;
          gap: 8px !important;
          margin-top: 4px !important;
          width: 100% !important;
          justify-content: center !important;
        }

        .btn {
          cursor: pointer !important;
          border: none !important;
          font-size: 11.5px !important;
          font-weight: 600 !important;
          padding: 6px 12px !important;
          border-radius: 8px !important;
          display: inline-flex !important;
          align-items: center !important;
          gap: 5px !important;
          transition: all 0.15s ease !important;
          letter-spacing: 0.1px !important;
        }

        .btn-peek {
          background: rgba(56, 189, 248, 0.16) !important;
          color: #38bdf8 !important;
          border: 1px solid rgba(56, 189, 248, 0.3) !important;
        }

        .btn-peek:hover {
          background: rgba(56, 189, 248, 0.25) !important;
          border-color: #38bdf8 !important;
          transform: translateY(-1px) !important;
        }

        .btn-unzap {
          background: rgba(244, 63, 94, 0.14) !important;
          color: #fda4af !important;
          border: 1px solid rgba(244, 63, 94, 0.28) !important;
        }

        .btn-unzap:hover {
          background: rgba(244, 63, 94, 0.24) !important;
          border-color: #f43f5e !important;
          transform: translateY(-1px) !important;
        }

        .hairline-progress {
          position: absolute !important;
          top: 0 !important;
          left: 0 !important;
          height: 3px !important;
          background: #38bdf8 !important;
          border-radius: 3px 3px 0 0 !important;
          width: 100% !important;
          opacity: 0 !important;
          transition: width 1s linear !important;
        }

        :host(.is-peeking) .hairline-progress {
          opacity: 1 !important;
        }
      </style>

      <div class="mask-backdrop" id="mask-backdrop" title="Click để hé lộ tạm thời (5s)"></div>
      <div class="hairline-progress"></div>

      <div class="mask-card">
        <div class="card-header">
          <span class="shield-icon">🛡️</span>
          <span class="card-title">Khu vực xao nhãng đã được niêm phong</span>
        </div>
        <div class="selector-badge">${selector || 'Zapper Mask'}</div>
        <div class="actions-group">
          <button class="btn btn-peek" id="btn-peek">
            <span>👁️</span> <span>Xem 5s (Peek)</span>
          </button>
          <button class="btn btn-unzap" id="btn-unzap">
            <span>🔓</span> <span>Bỏ che (Unzap)</span>
          </button>
        </div>
      </div>
    `;

    const peekBtn = shadow.querySelector('#btn-peek');
    const unzapBtn = shadow.querySelector('#btn-unzap');
    const backdrop = shadow.querySelector('#mask-backdrop');
    const progressEl = shadow.querySelector('.hairline-progress');

    function startPeek() {
      if (isPeeking) return;
      isPeeking = true;
      host.classList.add('is-peeking');
      if (mountParent) {
        mountParent.classList.add('kill-addiction-peeking');
      }

      remainingSec = 5;
      if (progressEl) progressEl.style.width = '100%';
      if (peekBtn) peekBtn.innerHTML = `<span>⏳</span> <span>Đang xem (${remainingSec}s)</span>`;

      peekTimer = setInterval(() => {
        remainingSec -= 1;
        if (progressEl) {
          progressEl.style.width = `${(remainingSec / 5) * 100}%`;
        }
        if (peekBtn) {
          peekBtn.innerHTML = `<span>⏳</span> <span>Đang xem (${remainingSec}s)</span>`;
        }
        if (remainingSec <= 0) {
          stopPeek();
        }
      }, 1000);
    }

    function stopPeek() {
      if (peekTimer) {
        clearInterval(peekTimer);
        peekTimer = null;
      }
      isPeeking = false;
      host.classList.remove('is-peeking');
      if (mountParent) {
        mountParent.classList.remove('kill-addiction-peeking');
        freezeMedia(mountParent);
      }
      if (peekBtn) {
        peekBtn.innerHTML = `<span>👁️</span> <span>Xem 5s (Peek)</span>`;
      }
      if (progressEl) {
        progressEl.style.width = '100%';
      }
    }

    function unzap() {
      const selectorToRemove = selector || (mountParent && generateSelector(mountParent));
      if (selectorToRemove) {
        chrome.storage.local.get({ zappedSelectors: [] }, (res) => {
          const list = (res.zappedSelectors || []).filter((s) => {
            const curSel = typeof s === 'object' ? s.selector : s;
            return curSel !== selectorToRemove;
          });
          chrome.storage.local.set({ zappedSelectors: list }, () => {
            if (settings && Array.isArray(settings.zappedSelectors)) {
              settings.zappedSelectors = list;
            }
            updateDynamicZappedStylesheet(list);
          });
        });
      }

      if (mountParent) {
        mountParent.classList.remove('kill-addiction-zapped');
        mountParent.classList.remove('kill-addiction-peeking');
      }
      host.remove();
    }

    if (peekBtn) {
      peekBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        startPeek();
      });
    }

    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        startPeek();
      });
    }

    if (unzapBtn) {
      unzapBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        unzap();
      });
    }

    return host;
  }

  // Safe registration fallback for custom elements
  try {
    if (typeof customElements !== 'undefined' && !customElements.get('kill-addiction-zapper-mask')) {
      class KillAddictionZapperMaskFallback extends HTMLElement {}
      customElements.define('kill-addiction-zapper-mask', KillAddictionZapperMaskFallback);
    }
  } catch (e) {}

  // Helper: Mount Next-Gen Web Component Zapper Mask onto target container
  function mountZapperMask(targetEl, selector) {
    if (!targetEl || !(targetEl instanceof Element)) return;

    const isVoidTag = ['IMG', 'VIDEO', 'IFRAME', 'CANVAS', 'INPUT', 'EMBED', 'AUDIO', 'HR', 'BR'].includes(targetEl.tagName);
    let mountParent = targetEl;

    if (isVoidTag) {
      if (targetEl.parentElement && targetEl.parentElement !== document.body && targetEl.parentElement !== document.documentElement) {
        mountParent = targetEl.parentElement;
        mountParent.classList.add('kill-addiction-zapped');
      } else {
        return;
      }
    }

    // Check if mask already mounted
    let existingMask = mountParent.querySelector ? mountParent.querySelector(':scope > .kill-addiction-zapper-mask-host, :scope > kill-addiction-zapper-mask') : null;
    if (existingMask) return;

    // Ensure mount parent has relative positioning so absolute mask covers it
    try {
      const compStyle = window.getComputedStyle(mountParent);
      if (compStyle.position === 'static') {
        mountParent.style.setProperty('position', 'relative', 'important');
      }
      mountParent.style.setProperty('isolation', 'isolate', 'important');
    } catch (e) {}

    const mask = createZapperMaskHost(mountParent, selector);
    mountParent.appendChild(mask);
    freezeMedia(mountParent);
  }

  // Helper: Apply user zapped CSS selectors without skipping chat containers
  function applyZappedSelectors(selectors) {
    if (!Array.isArray(selectors)) return;
    const sanitized = sanitizeZappedSelectors(selectors);

    // 1. Dynamic CSS rule injection for immediate render (0ms FOUC)
    updateDynamicZappedStylesheet(sanitized);

    // 2. Class tagging and Web Component mounting on matching DOM elements
    if (sanitized.length === 0) return;
    sanitized.forEach((item) => {
      const sel = typeof item === 'object' ? item.selector : item;
      const mode = (typeof item === 'object' && item.mode) ? item.mode : 'mask';
      if (!sel || typeof sel !== 'string') return;
      const trimmed = sel.trim();
      if (!trimmed) return;
      try {
        document.querySelectorAll(trimmed).forEach((el) => {
          if (!isInsideChat(el)) {
            if (mode === 'collapse') {
              el.classList.add('kill-addiction-zapped-collapsed');
              el.style.setProperty('display', 'none', 'important');
            } else {
              el.classList.add('kill-addiction-zapped');
              mountZapperMask(el, trimmed);
            }
            freezeMedia(el);
          }
        });
      } catch (e) {}
    });
  }

  // --------------------------------------------------------------------------
  // CLICK-TO-PEEK (TEMPORARY 5s REVEAL ENGINE)
  // --------------------------------------------------------------------------
  const activePeekTimers = new WeakMap();

  function triggerElementPeek(targetEl) {
    if (!targetEl || !(targetEl instanceof Element)) return;

    // Reset if already peeking
    if (activePeekTimers.has(targetEl)) {
      const active = activePeekTimers.get(targetEl);
      clearInterval(active.intervalId);
      if (active.badge && active.badge.remove) {
        active.badge.remove();
      }
      activePeekTimers.delete(targetEl);
    }

    targetEl.classList.add('kill-addiction-peeking');

    const badge = document.createElement('div');
    badge.className = 'kill-addiction-peek-badge';
    badge.innerHTML = `<span class="peek-dot"></span><span>Hé lộ: <strong id="kill-peek-sec">5s</strong></span>`;

    const isVoidTag = ['IMG', 'VIDEO', 'IFRAME', 'CANVAS', 'INPUT', 'EMBED', 'AUDIO', 'HR', 'BR'].includes(targetEl.tagName);
    if (isVoidTag) {
      const rect = targetEl.getBoundingClientRect();
      badge.style.position = 'fixed';
      badge.style.top = `${Math.max(10, rect.top + 8)}px`;
      badge.style.left = `${Math.max(10, rect.right - 95)}px`;
      (document.body || document.documentElement).appendChild(badge);
    } else {
      targetEl.appendChild(badge);
    }

    let remainingSec = 5;
    const secElem = badge.querySelector('#kill-peek-sec');

    const intervalId = setInterval(() => {
      remainingSec -= 1;
      if (remainingSec > 0) {
        if (secElem) secElem.textContent = `${remainingSec}s`;
      } else {
        clearInterval(intervalId);
        targetEl.classList.remove('kill-addiction-peeking');
        badge.remove();
        activePeekTimers.delete(targetEl);
      }
    }, 1000);

    activePeekTimers.set(targetEl, { intervalId, badge });
  }

  function findZappedTarget(element) {
    if (!element || !(element instanceof Element)) return null;

    const byClass = element.closest ? element.closest('.kill-addiction-zapped') : null;
    if (byClass) return byClass;

    if (Array.isArray(settings.zappedSelectors)) {
      for (const item of settings.zappedSelectors) {
        const sel = typeof item === 'object' ? item.selector : item;
        if (!sel || typeof sel !== 'string') continue;
        const trimmed = sel.trim();
        if (!trimmed) continue;
        try {
          if (element.matches && element.matches(trimmed)) return element;
          const matchedAncestor = element.closest ? element.closest(trimmed) : null;
          if (matchedAncestor) return matchedAncestor;
        } catch (e) {}
      }
    }
    return null;
  }

  function handleMaskPeekEvent(e) {
    if (isInspectMode) return;

    const zappedTarget = findZappedTarget(e.target);
    if (!zappedTarget) return;

    // If already in peeking state, let normal interaction proceed
    if (zappedTarget.classList.contains('kill-addiction-peeking')) {
      return;
    }

    // Intercept click on mask to prevent underlying link clicks and activate peek
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    triggerElementPeek(zappedTarget);
  }

  document.addEventListener('click', handleMaskPeekEvent, true);
  document.addEventListener('dblclick', handleMaskPeekEvent, true);

  // Helper: Extract clean Root Domain (e.g., m.facebook.com -> facebook.com)
  function extractRootDomain(host) {
    if (!host) return '';
    let cleanHost = host.toLowerCase().trim().replace(/^www\./, '').replace(/\.$/, '').split(':')[0];
    const parts = cleanHost.split('.');
    if (parts.length <= 2) return cleanHost;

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
  }

  // Helper: Is current domain or subdomain in custom blocked list?
  function checkCustomDomainBlock(host, blockedList) {
    if (!Array.isArray(blockedList) || !host) return null;
    const cleanHost = host.toLowerCase().trim().replace(/^www\./, '').replace(/\.$/, '').split(':')[0];
    const rootDom = extractRootDomain(host);

    for (const domain of blockedList) {
      if (!domain) continue;
      let cleanDomain = domain.toLowerCase().trim()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .replace(/\.$/, '')
        .split('/')[0]
        .split(':')[0];

      if (!cleanDomain) continue;

      if (cleanDomain.startsWith('*.')) {
        cleanDomain = cleanDomain.substring(2);
      }

      if (
        cleanHost === cleanDomain ||
        cleanHost.endsWith('.' + cleanDomain) ||
        rootDom === cleanDomain ||
        (rootDom && rootDom === extractRootDomain(cleanDomain))
      ) {
        return cleanDomain;
      }
    }
    return null;
  }

  // Helper: Is current host/path in active exceptions whitelist (Subdomain & Path Exception list)?
  function checkActiveSubdomain(host, path, activeList) {
    if (!Array.isArray(activeList) || !host) return false;
    const cleanHost = host.toLowerCase().trim().replace(/^www\./, '').replace(/\.$/, '').split(':')[0];
    const cleanPath = (path || '/').toLowerCase().trim();

    for (const item of activeList) {
      if (!item) continue;
      let ruleStr = item.toLowerCase().trim()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .replace(/\.$/, '');

      const slashIdx = ruleStr.indexOf('/');
      let ruleHost = slashIdx === -1 ? ruleStr : ruleStr.substring(0, slashIdx);
      let rulePath = slashIdx === -1 ? '' : ruleStr.substring(slashIdx);

      // Clean host
      ruleHost = ruleHost.split(':')[0];
      if (ruleHost.startsWith('*.')) {
        ruleHost = ruleHost.substring(2);
      }

      // 1. Host matching check
      const hostMatches = (cleanHost === ruleHost || cleanHost.endsWith('.' + ruleHost));
      if (!hostMatches) continue;

      // 2. Clean and normalize rule path
      rulePath = rulePath.split('?')[0].split('#')[0];
      if (rulePath.length > 1 && rulePath.endsWith('/')) {
        rulePath = rulePath.slice(0, -1);
      }
      if (rulePath === '/') {
        rulePath = '';
      }

      // If no path specified in rule -> match the entire domain / subdomain
      if (!rulePath) {
        return true;
      }

      // If path is specified -> verify against current URL path
      if (
        cleanPath === rulePath ||
        cleanPath.startsWith(rulePath + '/') ||
        (rulePath.endsWith('*') && cleanPath.startsWith(rulePath.slice(0, -1)))
      ) {
        return true;
      }
    }
    return false;
  }

  // Render Full Site Blocker Overlay with Random Gen Z Sarcastic Quote (Closed Shadow Root)
  function renderFullSiteBlockerOverlay(matchedDomain) {
    const overlayId = 'kill-addiction-full-site-blocker-overlay';
    let overlay = document.getElementById(overlayId);
    if (!overlay) {
      const randomQuote = GENZ_SARCASTIC_QUOTES[Math.floor(Math.random() * GENZ_SARCASTIC_QUOTES.length)];

      overlay = document.createElement('kill-addiction-overlay');
      overlay.id = overlayId;
      overlay.style.cssText = 'all: initial !important; position: fixed !important; top: 0 !important; left: 0 !important; width: 100vw !important; height: 100vh !important; z-index: 2147483647 !important; display: block !important;';

      const shadow = overlay.attachShadow({ mode: 'closed' });
      shadow.innerHTML = `
        <style>
          :host {
            all: initial !important;
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            z-index: 2147483647 !important;
            display: block !important;
          }
          *, *::before, *::after {
            box-sizing: border-box !important;
            margin: 0;
            padding: 0;
          }
          .blocker-container {
            width: 100vw;
            height: 100vh;
            background: radial-gradient(ellipse 70% 50% at 50% 25%, rgba(15, 23, 42, 0.85), #07090e);
            color: #f8fafc;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            text-align: center;
            padding: 24px;
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            animation: killAddictionFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
          @keyframes killAddictionFadeIn {
            from { opacity: 0; transform: scale(0.99); }
            to { opacity: 1; transform: scale(1); }
          }
          .blocker-card {
            max-width: 540px;
            width: 100%;
            background: rgba(15, 23, 42, 0.65);
            border: 1px solid rgba(255, 255, 255, 0.08);
            box-shadow: 0 24px 64px -16px rgba(0, 0, 0, 0.8), 0 0 1px 1px rgba(255, 255, 255, 0.05);
            border-radius: 20px;
            padding: 44px 36px;
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
          }
          .blocker-icon {
            font-size: 42px;
            line-height: 1;
            margin-bottom: 14px;
            filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.4));
          }
          .blocker-badge {
            display: inline-flex;
            align-items: center;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 1.8px;
            text-transform: uppercase;
            color: #f43f5e;
            background: rgba(244, 63, 94, 0.1);
            border: 1px solid rgba(244, 63, 94, 0.25);
            padding: 4px 14px;
            border-radius: 9999px;
            margin-bottom: 16px;
          }
          .blocker-title {
            margin: 0 0 16px 0;
            color: #f8fafc;
            font-size: 22px;
            font-weight: 700;
            letter-spacing: -0.02em;
            line-height: 1.3;
          }
          .blocker-quote {
            width: 100%;
            background: rgba(255, 255, 255, 0.03);
            border-left: 3px solid #f43f5e;
            border-radius: 0 12px 12px 0;
            padding: 16px 20px;
            margin: 10px 0 20px 0;
            text-align: left;
          }
          .blocker-quote p {
            margin: 0;
            color: #cbd5e1;
            font-size: 14.5px;
            font-weight: 500;
            line-height: 1.6;
          }
          .blocker-desc {
            margin: 0;
            color: #94a3b8;
            font-size: 13px;
            line-height: 1.6;
          }
          .blocker-desc code {
            color: #38bdf8;
            background: rgba(56, 189, 248, 0.12);
            padding: 2px 7px;
            border-radius: 6px;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 12px;
          }
          .blocker-action {
            margin-top: 24px;
          }
          .zen-btn {
            background: rgba(255, 255, 255, 0.06);
            color: #f8fafc;
            border: 1px solid rgba(255, 255, 255, 0.14);
            padding: 9px 22px;
            border-radius: 9999px;
            font-size: 12.5px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
            letter-spacing: 0.2px;
          }
          .zen-btn:hover {
            background: rgba(255, 255, 255, 0.12);
            border-color: rgba(255, 255, 255, 0.3);
            transform: translateY(-1px);
            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);
          }
          .zen-btn:active {
            transform: translateY(0);
          }
        </style>
        <div class="blocker-container">
          <div class="blocker-card">
            <div class="blocker-icon">🛑</div>
            <div class="blocker-badge">SITELIST BLOCKED</div>
            <h1 class="blocker-title">TRANG WEB ĐÃ BỊ CHẶN HOÀN TOÀN</h1>
            
            <div class="blocker-quote">
              <p>"${randomQuote}"</p>
            </div>

            <p class="blocker-desc">
              Domain <code>${matchedDomain}</code> nằm trong danh sách hạn chế truy cập. Hãy đóng tab và quay lại mục tiêu làm việc!
            </p>

            <div class="blocker-action">
              <button id="kill-addiction-close-tab-custom-btn" class="zen-btn">Đóng Tab (Ctrl + W)</button>
            </div>
          </div>
        </div>
      `;
      (document.body || document.documentElement).appendChild(overlay);

      const closeBtn = shadow.querySelector('#kill-addiction-close-tab-custom-btn');
      if (closeBtn) {
        closeBtn.onclick = () => window.close();
      }
    }
  }

  // Render Full Site Blocker Overlay when Daily Quota is Exceeded (Closed Shadow Root)
  function renderQuotaExceededOverlay(domain, quotaMins) {
    const overlayId = 'kill-addiction-full-site-blocker-overlay';
    let overlay = document.getElementById(overlayId);
    if (overlay) {
      overlay.remove();
    }

    overlay = document.createElement('kill-addiction-overlay');
    overlay.id = overlayId;
    overlay.style.cssText = 'all: initial !important; position: fixed !important; top: 0 !important; left: 0 !important; width: 100vw !important; height: 100vh !important; z-index: 2147483647 !important; display: block !important;';

    const shadow = overlay.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `
      <style>
        :host {
          all: initial !important;
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          width: 100vw !important;
          height: 100vh !important;
          z-index: 2147483647 !important;
          display: block !important;
        }
        *, *::before, *::after {
          box-sizing: border-box !important;
          margin: 0;
          padding: 0;
        }
        .blocker-container {
          width: 100vw;
          height: 100vh;
          background: radial-gradient(ellipse 70% 50% at 50% 25%, rgba(15, 23, 42, 0.85), #07090e);
          color: #f8fafc;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          text-align: center;
          padding: 24px;
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          animation: killAddictionFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes killAddictionFadeIn {
          from { opacity: 0; transform: scale(0.99); }
          to { opacity: 1; transform: scale(1); }
        }
        .blocker-card {
          max-width: 540px;
          width: 100%;
          background: rgba(15, 23, 42, 0.65);
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 24px 64px -16px rgba(0, 0, 0, 0.8), 0 0 1px 1px rgba(255, 255, 255, 0.05);
          border-radius: 20px;
          padding: 44px 36px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }
        .blocker-icon {
          font-size: 42px;
          line-height: 1;
          margin-bottom: 14px;
          filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.4));
        }
        .blocker-badge {
          display: inline-flex;
          align-items: center;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1.8px;
          text-transform: uppercase;
          color: #38bdf8;
          background: rgba(56, 189, 248, 0.1);
          border: 1px solid rgba(56, 189, 248, 0.28);
          padding: 4px 14px;
          border-radius: 9999px;
          margin-bottom: 16px;
        }
        .blocker-title {
          margin: 0 0 16px 0;
          color: #f8fafc;
          font-size: 22px;
          font-weight: 700;
          letter-spacing: -0.02em;
          line-height: 1.3;
        }
        .blocker-quote {
          width: 100%;
          background: rgba(56, 189, 248, 0.05);
          border-left: 3px solid #38bdf8;
          border-radius: 0 12px 12px 0;
          padding: 16px 20px;
          margin: 10px 0 20px 0;
          text-align: left;
        }
        .blocker-quote p {
          margin: 0;
          color: #cbd5e1;
          font-size: 14.5px;
          font-weight: 500;
          line-height: 1.6;
        }
        .blocker-desc {
          margin: 0;
          color: #94a3b8;
          font-size: 13px;
          line-height: 1.6;
        }
        .blocker-desc code {
          color: #38bdf8;
          background: rgba(56, 189, 248, 0.12);
          padding: 2px 7px;
          border-radius: 6px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 12px;
        }
        .blocker-action {
          margin-top: 24px;
        }
        .zen-btn {
          background: rgba(255, 255, 255, 0.06);
          color: #f8fafc;
          border: 1px solid rgba(255, 255, 255, 0.14);
          padding: 9px 22px;
          border-radius: 9999px;
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          letter-spacing: 0.2px;
        }
        .zen-btn:hover {
          background: rgba(255, 255, 255, 0.12);
          border-color: rgba(255, 255, 255, 0.3);
          transform: translateY(-1px);
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);
        }
        .zen-btn:active {
          transform: translateY(0);
        }
      </style>
      <div class="blocker-container">
        <div class="blocker-card">
          <div class="blocker-icon">⌛</div>
          <div class="blocker-badge">MONK MODE • DAILY QUOTA EXCEEDED</div>
          <h1 class="blocker-title">HẾT HẠN NGẠCH THỜI GIAN HÔM NAY</h1>
          
          <div class="blocker-quote">
            <p>Bạn đã dùng hết hạn ngạch ${quotaMins > 0 ? `<strong>${quotaMins}</strong>` : ''} phút cho trang web này hôm nay! Hãy dừng lại để tập trung làm việc.</p>
          </div>

          <p class="blocker-desc">
            Mục tiêu kỷ luật hôm nay của bạn trên <code>${domain}</code> đã đạt trần. Giữ vững tinh thần tập trung!
          </p>

          <div class="blocker-action">
            <button id="kill-addiction-close-tab-quota-btn" class="zen-btn">Đóng Tab Ngay (Ctrl + W)</button>
          </div>
        </div>
      </div>
    `;
    (document.body || document.documentElement).appendChild(overlay);

    const closeBtn = shadow.querySelector('#kill-addiction-close-tab-quota-btn');
    if (closeBtn) {
      closeBtn.onclick = () => window.close();
    }
  }

  // --------------------------------------------------------------------------
  // FLOATING COUNTDOWN CIRCLE CLOCK (15s FINAL TIMER) - CLOSED SHADOW DOM
  // --------------------------------------------------------------------------
  let countdownHost = null;
  let countdownShadow = null;

  function getCurrentPlatform() {
    if (hostname.includes('facebook.com')) return 'facebook';
    if (hostname.includes('youtube.com')) return 'youtube';
    if (hostname.includes('tiktok.com')) return 'tiktok';
    if (hostname.includes('instagram.com')) return 'instagram';
    if (isThreadsDomain(hostname)) return 'threads';
    return null;
  }

  function updateCountdownWidget(remainingSec) {
    const widgetId = 'kill-addiction-countdown-widget';
    let host = document.getElementById(widgetId);

    if (remainingSec <= 0) {
      if (host) host.remove();
      countdownHost = null;
      countdownShadow = null;
      window.location.reload();
      return;
    }

    if (!host || !countdownShadow) {
      if (host) host.remove();
      countdownHost = document.createElement('kill-addiction-countdown-widget');
      countdownHost.id = widgetId;
      countdownHost.style.cssText = 'all: initial !important; position: fixed !important; top: 24px !important; right: 24px !important; width: 56px !important; height: 56px !important; z-index: 2147483647 !important; display: block !important; pointer-events: none !important;';

      countdownShadow = countdownHost.attachShadow({ mode: 'closed' });
      countdownShadow.innerHTML = `
        <style>
          :host {
            all: initial !important;
            position: fixed !important;
            top: 24px !important;
            right: 24px !important;
            width: 56px !important;
            height: 56px !important;
            z-index: 2147483647 !important;
            display: block !important;
            pointer-events: none !important;
            animation: killAddictionFadeIn 0.25s ease forwards !important;
          }
          @keyframes killAddictionFadeIn {
            from { opacity: 0; transform: scale(0.9); }
            to { opacity: 1; transform: scale(1); }
          }
          *, *::before, *::after {
            box-sizing: border-box !important;
            margin: 0;
            padding: 0;
          }
          .countdown-container {
            width: 56px;
            height: 56px;
            background: rgba(15, 23, 42, 0.88);
            border-radius: 50%;
            box-shadow: 0 8px 30px rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.14);
            position: relative;
          }
          .countdown-svg {
            transform: rotate(-90deg) scaleY(-1);
          }
          .countdown-bg-circle {
            fill: none;
            stroke: rgba(255, 255, 255, 0.09);
            stroke-width: 4;
          }
          .countdown-progress-circle {
            fill: none;
            stroke: #22c55e;
            stroke-width: 4;
            stroke-linecap: round;
            stroke-dasharray: 138.23;
            stroke-dashoffset: 0;
            transition: stroke-dashoffset 0.2s linear, stroke 0.3s ease;
          }
          .countdown-text {
            position: absolute;
            font-size: 13px;
            font-weight: 800;
            letter-spacing: -0.3px;
            color: #f8fafc;
            text-align: center;
          }
        </style>
        <div class="countdown-container">
          <svg class="countdown-svg" width="56" height="56" viewBox="0 0 56 56">
            <circle class="countdown-bg-circle" cx="28" cy="28" r="22" />
            <circle id="kill-addiction-countdown-progress" class="countdown-progress-circle" cx="28" cy="28" r="22" />
          </svg>
          <div id="kill-addiction-countdown-text" class="countdown-text">15s</div>
        </div>
      `;
      (document.body || document.documentElement).appendChild(countdownHost);
      host = countdownHost;
    }

    const progressElem = countdownShadow.querySelector('#kill-addiction-countdown-progress');
    const textElem = countdownShadow.querySelector('#kill-addiction-countdown-text');

    if (progressElem && textElem) {
      const circumference = 138.23; // 2 * Math.PI * 22
      const ratio = Math.max(0, Math.min(1, remainingSec / 15));
      const strokeDashoffset = circumference * (1 - ratio);

      progressElem.style.strokeDashoffset = strokeDashoffset;

      // Color transition: Green (>10s) -> Yellow (6s-10s) -> Red (1s-5s)
      let strokeColor = '#22c55e';
      if (remainingSec <= 10 && remainingSec > 5) {
        strokeColor = '#eab308';
      } else if (remainingSec <= 5) {
        strokeColor = '#ef4444';
      }

      progressElem.style.stroke = strokeColor;
      textElem.textContent = `${remainingSec}s`;
    }
  }

  // Monitor Temporary Unblock Expiry Timer
  setInterval(() => {
    const platform = getCurrentPlatform();
    if (!platform) return;

    chrome.storage.local.get(['tempUnblocks'], (res) => {
      const tempUnblocks = res.tempUnblocks || {};
      const item = tempUnblocks[platform];

      if (item && item.expireTime) {
        const remainingSec = Math.ceil((item.expireTime - Date.now()) / 1000);
        if (remainingSec <= 15) {
          updateCountdownWidget(remainingSec);
        }
      } else {
        const widget = document.getElementById('kill-addiction-countdown-widget');
        if (widget) widget.remove();
      }
    });
  }, 1000);

  // --------------------------------------------------------------------------
  // 1. Settings & Platform State Manager
  // --------------------------------------------------------------------------
  function applySettings() {
    chrome.storage.local.get(
      [
        'facebook',
        'youtube',
        'tiktok',
        'instagram',
        'threads',
        'customBlockedDomains',
        'activeSubdomains',
        'zappedSelectors',
        'dailyQuotas',
        'workSchedule',
        'trackingData',
        'quotaExceededDomains'
      ],
      (res) => {
        const inWorkHours = isWorkHoursActive(res.workSchedule);

        // If inside work hours schedule, automatically enforce feed blocking on all platforms
        if (inWorkHours) {
          settings.facebook = true;
          settings.youtube = true;
          settings.tiktok = true;
          settings.instagram = true;
          settings.threads = true;
        } else {
          settings.facebook = res.facebook !== false;
          settings.youtube = res.youtube !== false;
          settings.tiktok = res.tiktok !== false;
          settings.instagram = res.instagram !== false;
          settings.threads = res.threads !== false;
        }

        settings.customBlockedDomains = res.customBlockedDomains || [];
        settings.activeSubdomains = res.activeSubdomains || [];
        const rawZapped = res.zappedSelectors || [];
        const sanitizedZapped = sanitizeZappedSelectors(rawZapped);
        settings.zappedSelectors = sanitizedZapped;
        if (sanitizedZapped.length !== rawZapped.length) {
          chrome.storage.local.set({ zappedSelectors: sanitizedZapped });
        }

        const html = document.documentElement;
        const currentHost = window.location.hostname;
        const currentPath = window.location.pathname;

        // 1. ACTIVE SUBDOMAIN & PATH WHITELIST CHECK (Ngoại lệ cho phép - Ưu tiên cao nhất)
        if (checkActiveSubdomain(currentHost, currentPath, settings.activeSubdomains)) {
          html.removeAttribute('data-kill-custom-blocked');
          html.removeAttribute('data-kill-facebook');
          html.removeAttribute('data-kill-youtube');
          html.removeAttribute('data-kill-tiktok');
          html.removeAttribute('data-kill-instagram');
          html.removeAttribute('data-kill-threads');

          const overlay = document.getElementById('kill-addiction-full-site-blocker-overlay');
          if (overlay) overlay.remove();

          restoreFacebookFeed();
          restoreYouTubeFeed();
          restoreTikTokFeed();
          restoreInstagramFeed();
          restoreThreadsFeed();

          // TUYỆT ĐỐI KHÔNG BỎ QUA ZAPPED SELECTORS! Áp dụng đầy đủ cho trang Whitelisted
          applyZappedSelectors(settings.zappedSelectors);
          return;
        }

        // 2. DAILY QUOTA EXCEEDED CHECK (Giới hạn hạn mức thời gian trong ngày)
        const quotaExceeded = checkDailyQuotaExceeded(
          currentHost,
          res.dailyQuotas,
          res.trackingData,
          res.quotaExceededDomains
        );
        if (quotaExceeded) {
          html.setAttribute('data-kill-custom-blocked', 'true');
          renderQuotaExceededOverlay(quotaExceeded.domain, quotaExceeded.quotaMins);
          applyZappedSelectors(settings.zappedSelectors);
          return;
        }

        // 3. Custom Domain FULL SITE BLOCKING Check (Chặn HẲN hoàn toàn)
        const matchedCustomDomain = checkCustomDomainBlock(currentHost, settings.customBlockedDomains);
        const blockerOverlay = document.getElementById('kill-addiction-full-site-blocker-overlay');
        if (matchedCustomDomain) {
          html.setAttribute('data-kill-custom-blocked', 'true');
          renderFullSiteBlockerOverlay(matchedCustomDomain);
          applyZappedSelectors(settings.zappedSelectors);
          return;
        } else if (blockerOverlay) {
          blockerOverlay.remove();
          html.removeAttribute('data-kill-custom-blocked');
        }

        // 4. Platform Cleaners
        // Facebook
        if (currentHost.includes('facebook.com')) {
          if (currentPath.startsWith('/messages')) {
            html.removeAttribute('data-kill-facebook');
            restoreFacebookFeed();
            applyZappedSelectors(settings.zappedSelectors);
            return;
          }

          if (settings.facebook) {
            html.setAttribute('data-kill-facebook', 'true');
            cleanFacebookFeed();
          } else {
            html.removeAttribute('data-kill-facebook');
            restoreFacebookFeed();
          }
        }

        // YouTube
        if (currentHost.includes('youtube.com')) {
          if (settings.youtube) {
            html.setAttribute('data-kill-youtube', 'true');
            cleanYouTubeFeed();
          } else {
            html.removeAttribute('data-kill-youtube');
            restoreYouTubeFeed();
          }
        }

        // TikTok
        if (currentHost.includes('tiktok.com')) {
          if (settings.tiktok) {
            html.setAttribute('data-kill-tiktok', 'true');
            cleanTikTokFeed();
          } else {
            html.removeAttribute('data-kill-tiktok');
            restoreTikTokFeed();
          }
        }

        // Instagram
        if (currentHost.includes('instagram.com')) {
          const isDirect = window.location.pathname.startsWith('/direct/');
          if (isDirect) {
            html.setAttribute('data-is-ig-direct', 'true');
          } else {
            html.removeAttribute('data-is-ig-direct');
          }

          if (settings.instagram && !isDirect) {
            html.setAttribute('data-kill-instagram', 'true');
            cleanInstagramFeed();
          } else {
            html.removeAttribute('data-kill-instagram');
            restoreInstagramFeed();
          }
        }

        // Threads (Strict 'threads.net' check)
        if (isThreadsDomain(currentHost)) {
          if (settings.threads) {
            html.setAttribute('data-kill-threads', 'true');
            cleanThreadsFeed();
          } else {
            html.removeAttribute('data-kill-threads');
            restoreThreadsFeed();
          }
        }

        // 5. Apply user zapped selectors
        applyZappedSelectors(settings.zappedSelectors);
      }
    );
  }

  // --------------------------------------------------------------------------
  // 2. Facebook Cleaner
  // --------------------------------------------------------------------------
  function cleanFacebookFeed() {
    const bannerId = 'kill-addiction-facebook-banner';

    document
      .querySelectorAll(
        '[role="feed"], [data-pagelet="Feed"], [data-pagelet="GroupFeed"], [data-pagelet="Stories"], [aria-label="Tin"], [aria-label="Reels"], [data-pagelet^="FeedUnit"]'
      )
      .forEach((el) => {
        if (el.id !== bannerId && !isInsideChat(el)) {
          el.style.setProperty('display', 'none', 'important');
        }
      });

    const main = document.querySelector('[role="main"]');
    if (main) {
      let centerCol = Array.from(main.querySelectorAll('div')).find((div) => {
        const isLeft = div.closest('[data-pagelet="LeftRail"]') || div.closest('[role="navigation"]');
        const isRight = div.closest('[role="complementary"]') || div.closest('[data-pagelet="ChatTab"]');
        const hasFeedContent =
          div.querySelector('[role="feed"]') ||
          div.querySelector('[data-pagelet="Stories"]') ||
          div.querySelector('div[role="article"]') ||
          div.querySelector('[aria-label="Tin"]');

        return !isLeft && !isRight && hasFeedContent;
      });

      if (!centerCol) {
        const feed = document.querySelector('[role="feed"], [data-pagelet="Feed"]');
        if (feed) centerCol = feed.parentNode;
      }

      if (centerCol) {
        Array.from(centerCol.children).forEach((child) => {
          if (child.id !== bannerId && !isInsideChat(child)) {
            child.style.setProperty('display', 'none', 'important');
          }
        });

        if (!document.getElementById(bannerId)) {
          const banner = createBannerHTML(
            'facebook',
            'News Feed Cleared!',
            'Focus on messaging & work. Messenger chat and conversations are 100% active.'
          );
          centerCol.prepend(banner);
        }
      }
    }
  }

  function restoreFacebookFeed() {
    const banner = document.getElementById('kill-addiction-facebook-banner');
    if (banner) banner.remove();
    const feed = document.querySelector('[role="feed"], [data-pagelet="Feed"], [data-pagelet="GroupFeed"]');
    if (feed) feed.style.removeProperty('display');
  }

  // --------------------------------------------------------------------------
  // 3. Threads Cleaner
  // --------------------------------------------------------------------------
  function cleanThreadsFeed() {
    const bannerId = 'kill-addiction-threads-banner';

    document.querySelectorAll('[data-pressable-container="true"]').forEach((el) => {
      if (el.id !== bannerId) {
        el.style.setProperty('display', 'none', 'important');
      }
    });

    const pressable = document.querySelector('[data-pressable-container="true"]');
    let centerCol = null;

    if (pressable) {
      centerCol = pressable.parentElement;
      while (centerCol && centerCol.children.length < 3 && centerCol.tagName !== 'MAIN') {
        centerCol = centerCol.parentElement;
      }
    }

    if (!centerCol) {
      centerCol = document.querySelector('main') || document.querySelector('[role="main"]');
    }

    if (centerCol) {
      Array.from(centerCol.children).forEach((child) => {
        if (child.id !== bannerId) {
          child.style.setProperty('display', 'none', 'important');
        }
      });

      if (!document.getElementById(bannerId)) {
        const banner = createBannerHTML(
          'threads',
          'Threads Timeline Cleared!',
          'Timeline feed and posts have been eradicated. Focus on work & learning.'
        );
        centerCol.prepend(banner);
      }
    }
  }

  function restoreThreadsFeed() {
    const banner = document.getElementById('kill-addiction-threads-banner');
    if (banner) banner.remove();
    document.querySelectorAll('[data-pressable-container="true"]').forEach((el) => {
      el.style.removeProperty('display');
    });
  }

  // --------------------------------------------------------------------------
  // 4. YouTube Cleaner
  // --------------------------------------------------------------------------
  function cleanYouTubeFeed() {
    const grid = document.querySelector('ytd-rich-grid-renderer');
    if (grid && !document.getElementById('kill-addiction-youtube-banner')) {
      grid.style.setProperty('display', 'none', 'important');
      const banner = createBannerHTML('youtube', 'YouTube Feed Eradicated!', 'Use the top search bar directly to find videos. Home recommendations are hidden.');
      grid.parentNode.insertBefore(banner, grid);
    }
  }

  function restoreYouTubeFeed() {
    const banner = document.getElementById('kill-addiction-youtube-banner');
    if (banner) banner.remove();
    const grid = document.querySelector('ytd-rich-grid-renderer');
    if (grid) grid.style.removeProperty('display');
  }

  // --------------------------------------------------------------------------
  // 5. TikTok Cleaner
  // --------------------------------------------------------------------------
  function cleanTikTokFeed() {
    const bannerId = 'kill-addiction-tiktok-banner';
    const feed =
      document.querySelector('[data-e2e="recommend-feed-container"]') ||
      document.querySelector('[data-e2e="feed-video"]') ||
      document.querySelector('div[class*="DivFeedContainer"]') ||
      document.querySelector('div[class*="DivItemContainer"]') ||
      document.querySelector('main div[class*="DivBodyContainer"] > div[class*="DivContentContainer"]');

    if (feed) {
      feed.style.setProperty('display', 'none', 'important');
      if (!document.getElementById(bannerId)) {
        const banner = createBannerHTML('tiktok', 'TikTok Stream Cleared!', 'Short videos feed blocked. Focus on your priorities.');
        feed.parentNode.insertBefore(banner, feed);
      }
    }
  }

  function restoreTikTokFeed() {
    const banner = document.getElementById('kill-addiction-tiktok-banner');
    if (banner) banner.remove();
    const feed =
      document.querySelector('[data-e2e="recommend-feed-container"]') ||
      document.querySelector('div[class*="DivFeedContainer"]');
    if (feed) feed.style.removeProperty('display');
  }

  // --------------------------------------------------------------------------
  // 6. Instagram Cleaner
  // --------------------------------------------------------------------------
  function cleanInstagramFeed() {
    const bannerId = 'kill-addiction-instagram-banner';
    const mainSection = document.querySelector('main[role="main"] section') || document.querySelector('main[role="main"]');

    if (mainSection) {
      mainSection.querySelectorAll('article, [aria-label="Stories"], [aria-label="Tin"]').forEach((el) => {
        if (el.id !== bannerId) {
          el.style.setProperty('display', 'none', 'important');
        }
      });

      let timeline = mainSection.querySelector('div > div') || mainSection;
      if (timeline && timeline.children) {
        Array.from(timeline.children).forEach((child) => {
          if (child.id !== bannerId) {
            child.style.setProperty('display', 'none', 'important');
          }
        });
      }

      if (!document.getElementById(bannerId)) {
        const banner = createBannerHTML('instagram', 'Instagram Feed Cleared!', 'Timeline feed and stories hidden. Direct Messages remain active.');
        if (timeline && timeline.prepend) {
          timeline.prepend(banner);
        } else if (mainSection.parentNode) {
          mainSection.parentNode.insertBefore(banner, mainSection);
        }
      }
    }
  }

  function restoreInstagramFeed() {
    const banner = document.getElementById('kill-addiction-instagram-banner');
    if (banner) banner.remove();
    document.querySelectorAll('main[role="main"] article').forEach((el) => {
      el.style.removeProperty('display');
    });
  }

  // Helper to build Focus Banner HTML encapsulated in closed Shadow Root
  function createBannerHTML(platform, title, subtitle) {
    const bannerHost = document.createElement('kill-addiction-banner');
    bannerHost.id = `kill-addiction-${platform}-banner`;
    bannerHost.style.cssText = 'all: initial !important; display: block !important; width: 100% !important; margin: 30px auto !important; box-sizing: border-box !important;';

    const shadow = bannerHost.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `
      <style>
        :host {
          all: initial !important;
          display: block !important;
          width: 100% !important;
          margin: 30px auto !important;
          box-sizing: border-box !important;
        }
        *, *::before, *::after {
          box-sizing: border-box !important;
          margin: 0;
          padding: 0;
        }
        .banner-card {
          padding: 40px 24px;
          margin: 0 auto;
          width: 100%;
          max-width: 520px;
          background: #0f172a;
          color: #38bdf8;
          border-radius: 16px;
          text-align: center;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
          border: 1px solid rgba(56, 189, 248, 0.3);
        }
        .banner-icon {
          font-size: 40px;
          margin-bottom: 12px;
          line-height: 1;
        }
        .banner-title {
          margin: 0 0 10px 0;
          color: #f43f5e;
          font-size: 22px;
          font-weight: 700;
          letter-spacing: -0.01em;
        }
        .banner-subtitle {
          margin: 0;
          color: #94a3b8;
          font-size: 14px;
          line-height: 1.6;
        }
      </style>
      <div class="banner-card">
        <div class="banner-icon">🛡️</div>
        <h3 class="banner-title">${title}</h3>
        <p class="banner-subtitle">${subtitle}</p>
      </div>
    `;
    return bannerHost;
  }

  // Initial Run
  applySettings();

  // Storage Listener
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local') {
      applySettings();
    }
  });

  // Dynamic MutationObserver with 200ms debounce to prevent IPC saturation and DOM thrashing
  let mutationDebounceTimer = null;
  const observer = new MutationObserver(() => {
    handleUrlChange();
    if (mutationDebounceTimer) {
      clearTimeout(mutationDebounceTimer);
    }
    mutationDebounceTimer = setTimeout(() => {
      mutationDebounceTimer = null;
      applySettings();
    }, 200);
  });

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      observer.observe(document.body, { childList: true, subtree: true });
    });
  }

  // SPA (Single Page Application) Navigation Listeners
  let lastUrl = window.location.href;
  function handleUrlChange() {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      applySettings();
    }
  }

  window.addEventListener('popstate', handleUrlChange);
  setInterval(handleUrlChange, 500);

  // --------------------------------------------------------------------------
  // 7. Interactive Zapper & Element Picker Pro HUD (Closed Shadow DOM)
  // --------------------------------------------------------------------------
  let hoveredElement = null;
  let selectionHistory = [];
  let currentZapperMode = 'mask'; // 'mask' (Frosted Mask) | 'collapse' (Hide Completely)
  let zapperToolbarHost = null;
  let zapperToolbarShadow = null;
  let selectorTooltipHost = null;
  let selectorTooltipShadow = null;
  let selectorTooltipText = null;

  function createZapperUI() {
    if (!zapperToolbarHost) {
      zapperToolbarHost = document.createElement('kill-addiction-zapper-picker');
      zapperToolbarHost.id = 'kill-addiction-zapper-picker';
      zapperToolbarHost.style.cssText = 'all: initial !important; position: fixed !important; bottom: 24px !important; left: 50% !important; transform: translateX(-50%) !important; z-index: 2147483647 !important; display: block !important; pointer-events: auto !important;';

      zapperToolbarShadow = zapperToolbarHost.attachShadow({ mode: 'closed' });
      zapperToolbarShadow.innerHTML = `
        <style>
          :host {
            all: initial !important;
            position: fixed !important;
            bottom: 24px !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            z-index: 2147483647 !important;
            display: block !important;
            pointer-events: auto !important;
            font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
            transition: opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1), transform 0.2s ease !important;
          }
          :host(.hud-fade) {
            opacity: 0.18 !important;
            pointer-events: none !important;
          }
          *, *::before, *::after {
            box-sizing: border-box !important;
            margin: 0;
            padding: 0;
          }
          .hud-wrapper {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 6px;
          }
          .hud-dock {
            display: flex;
            align-items: center;
            gap: 10px;
            background: rgba(9, 13, 22, 0.94);
            backdrop-filter: blur(20px) saturate(140%);
            -webkit-backdrop-filter: blur(20px) saturate(140%);
            border: 1px solid rgba(255, 255, 255, 0.12);
            border-radius: 9999px;
            padding: 7px 16px;
            box-shadow: 0 16px 36px -4px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.05);
            white-space: nowrap;
          }
          .hud-brand {
            display: flex;
            align-items: center;
            gap: 7px;
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 0.6px;
            color: #38bdf8;
            user-select: none;
          }
          .hud-dot {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #38bdf8;
            box-shadow: 0 0 8px #38bdf8;
            animation: pulse-dot 2s infinite ease-in-out;
          }
          @keyframes pulse-dot {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.6; transform: scale(0.85); }
          }
          .hud-divider {
            width: 1px;
            height: 18px;
            background: rgba(255, 255, 255, 0.12);
          }
          .hud-crumbs-container {
            display: flex;
            align-items: center;
            gap: 5px;
            max-width: 440px;
            overflow-x: auto;
            scrollbar-width: none;
          }
          .hud-crumbs-container::-webkit-scrollbar {
            display: none;
          }
          .hud-empty-crumb {
            font-size: 11.5px;
            color: #64748b;
            font-style: italic;
            padding: 2px 6px;
          }
          .crumb-pill {
            background: rgba(255, 255, 255, 0.05);
            color: #94a3b8;
            border: 1px solid rgba(255, 255, 255, 0.1);
            padding: 3px 8px;
            border-radius: 6px;
            font-size: 11px;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.15s ease;
            white-space: nowrap;
          }
          .crumb-pill:hover, .crumb-pill.active {
            background: rgba(56, 189, 248, 0.18);
            color: #38bdf8;
            border-color: rgba(56, 189, 248, 0.45);
          }
          .crumb-separator {
            color: #475569;
            font-size: 9px;
            user-select: none;
          }
          .hud-segmented {
            display: flex;
            background: rgba(255, 255, 255, 0.05);
            padding: 2px;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.08);
          }
          .seg-btn {
            background: transparent;
            color: #94a3b8;
            border: none;
            font-size: 11px;
            font-weight: 600;
            padding: 4px 10px;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.15s ease;
          }
          .seg-btn:hover {
            color: #f8fafc;
          }
          .seg-btn.active {
            background: rgba(56, 189, 248, 0.2);
            color: #38bdf8;
            box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
          }
          .hud-actions {
            display: flex;
            align-items: center;
            gap: 7px;
          }
          .btn-confirm {
            background: #0284c7;
            color: #ffffff;
            border: none;
            padding: 5px 13px;
            border-radius: 9999px;
            font-size: 11.5px;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.15s ease;
          }
          .btn-confirm:hover {
            background: #38bdf8;
            color: #090d16;
            transform: translateY(-1px);
          }
          .btn-cancel {
            background: transparent;
            color: #cbd5e1;
            border: 1px solid rgba(255, 255, 255, 0.15);
            padding: 4px 11px;
            border-radius: 9999px;
            font-size: 11.5px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.15s ease;
          }
          .btn-cancel:hover {
            border-color: #f43f5e;
            color: #f43f5e;
          }
          .hud-cheatsheet {
            font-size: 10.5px;
            color: #64748b;
            font-weight: 500;
            letter-spacing: 0.2px;
            user-select: none;
          }
          .hud-cheatsheet kbd {
            background: rgba(255, 255, 255, 0.08);
            color: #94a3b8;
            padding: 1px 4px;
            border-radius: 3px;
            border: 1px solid rgba(255, 255, 255, 0.12);
            font-family: ui-monospace, monospace;
          }
        </style>
        <div class="hud-wrapper">
          <div class="hud-dock">
            <div class="hud-brand">
              <span class="hud-dot"></span>
              <span>ZAPPER PRO</span>
            </div>

            <div class="hud-divider"></div>

            <div class="hud-crumbs-container" id="hud-crumbs">
              <span class="hud-empty-crumb">Di chuột để chọn phần tử...</span>
            </div>

            <div class="hud-divider"></div>

            <div class="hud-segmented">
              <button type="button" class="seg-btn active" id="mode-mask" data-mode="mask" title="Che mờ bảo toàn bố cục">🛡️ Che mờ</button>
              <button type="button" class="seg-btn" id="mode-collapse" data-mode="collapse" title="Ẩn hoàn toàn khỏi trang">🚫 Ẩn hẳn</button>
            </div>

            <div class="hud-divider"></div>

            <div class="hud-actions">
              <button type="button" class="btn-confirm" id="btn-confirm" title="Khóa phần tử (Enter)">⚡ Khóa (Enter)</button>
              <button type="button" class="btn-cancel" id="btn-cancel" title="Thoát Zapper (Esc)">✕ Thoát</button>
            </div>
          </div>

          <div class="hud-cheatsheet">
            <span><kbd>W</kbd> Ra cha</span> • 
            <span><kbd>S</kbd> Vào con</span> • 
            <span><kbd>Enter</kbd> Khóa</span> • 
            <span><kbd>Esc</kbd> Hủy</span>
          </div>
        </div>
      `;
      (document.body || document.documentElement).appendChild(zapperToolbarHost);

      const modeMaskBtn = zapperToolbarShadow.querySelector('#mode-mask');
      const modeCollapseBtn = zapperToolbarShadow.querySelector('#mode-collapse');
      if (modeMaskBtn && modeCollapseBtn) {
        modeMaskBtn.onclick = (e) => {
          e.stopPropagation();
          currentZapperMode = 'mask';
          modeMaskBtn.classList.add('active');
          modeCollapseBtn.classList.remove('active');
        };
        modeCollapseBtn.onclick = (e) => {
          e.stopPropagation();
          currentZapperMode = 'collapse';
          modeCollapseBtn.classList.add('active');
          modeMaskBtn.classList.remove('active');
        };
      }

      const confirmBtn = zapperToolbarShadow.querySelector('#btn-confirm');
      if (confirmBtn) {
        confirmBtn.onclick = (e) => {
          e.stopPropagation();
          if (hoveredElement) {
            commitZap(hoveredElement, currentZapperMode);
          }
        };
      }

      const cancelBtn = zapperToolbarShadow.querySelector('#btn-cancel');
      if (cancelBtn) {
        cancelBtn.onclick = (e) => {
          e.stopPropagation();
          disableInspectMode();
        };
      }
    }

    if (!selectorTooltipHost) {
      selectorTooltipHost = document.createElement('kill-addiction-selector-tooltip');
      selectorTooltipHost.id = 'kill-addiction-selector-tooltip';
      selectorTooltipHost.style.cssText = 'all: initial !important; position: fixed !important; z-index: 2147483647 !important; display: none; pointer-events: none !important;';

      selectorTooltipShadow = selectorTooltipHost.attachShadow({ mode: 'closed' });
      selectorTooltipShadow.innerHTML = `
        <style>
          :host {
            all: initial !important;
            position: fixed !important;
            z-index: 2147483647 !important;
            display: none;
            pointer-events: none !important;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
          }
          *, *::before, *::after {
            box-sizing: border-box !important;
            margin: 0;
            padding: 0;
          }
          .tooltip {
            background: rgba(15, 23, 42, 0.96);
            color: #38bdf8;
            padding: 5px 12px;
            border-radius: 6px;
            font-size: 11px;
            border: 1px solid rgba(56, 189, 248, 0.5);
            box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6);
            white-space: nowrap;
            max-width: 420px;
            overflow: hidden;
            text-overflow: ellipsis;
            backdrop-filter: blur(12px);
          }
        </style>
        <div id="kill-tooltip-card" class="tooltip">Target: Element</div>
      `;
      (document.body || document.documentElement).appendChild(selectorTooltipHost);
      selectorTooltipText = selectorTooltipShadow.querySelector('#kill-tooltip-card');
    }
  }

  function removeZapperUI() {
    if (zapperToolbarHost) {
      zapperToolbarHost.remove();
      zapperToolbarHost = null;
      zapperToolbarShadow = null;
    }
    if (selectorTooltipHost) {
      selectorTooltipHost.remove();
      selectorTooltipHost = null;
      selectorTooltipShadow = null;
      selectorTooltipText = null;
    }
  }

  function getAncestorsChain(el, maxDepth = 4) {
    const chain = [];
    let curr = el;
    while (curr && curr !== document.body && curr !== document.documentElement && chain.length < maxDepth) {
      if (!curr.id || (!curr.id.includes('kill-addiction') && curr.tagName !== 'KILL-ADDICTION-ZAPPER-PICKER')) {
        chain.unshift(curr);
      }
      curr = curr.parentElement;
    }
    return chain;
  }

  function getShortNodeLabel(el) {
    if (!el || !el.tagName) return 'el';
    const tag = el.tagName.toLowerCase();
    if (el.id && !/\d{4,}/.test(el.id)) {
      return `${tag}#${el.id.slice(0, 10)}`;
    }
    if (el.classList && el.classList.length > 0) {
      for (const c of el.classList) {
        if (!c.startsWith('kill-addiction')) {
          return `${tag}.${c.slice(0, 12)}`;
        }
      }
    }
    return tag;
  }

  function updatePickerBreadcrumbs(targetEl) {
    if (!zapperToolbarShadow) return;
    const container = zapperToolbarShadow.querySelector('#hud-crumbs');
    if (!container) return;

    if (!targetEl) {
      container.innerHTML = '<span class="hud-empty-crumb">Di chuột để chọn phần tử...</span>';
      return;
    }

    const chain = getAncestorsChain(targetEl, 4);
    container.innerHTML = '';

    chain.forEach((node, idx) => {
      const isTarget = node === targetEl;
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `crumb-pill ${isTarget ? 'active' : ''}`;
      pill.textContent = getShortNodeLabel(node);
      pill.title = generateSelector(node);

      pill.onmouseenter = (e) => {
        e.stopPropagation();
        if (hoveredElement) hoveredElement.classList.remove('kill-addiction-highlight');
        node.classList.add('kill-addiction-highlight');
        if (selectorTooltipHost && selectorTooltipText) {
          selectorTooltipText.textContent = `Target: ${generateSelector(node)}`;
          selectorTooltipHost.style.display = 'block';
        }
      };

      pill.onmouseleave = (e) => {
        e.stopPropagation();
        node.classList.remove('kill-addiction-highlight');
        if (hoveredElement) {
          hoveredElement.classList.add('kill-addiction-highlight');
          if (selectorTooltipHost && selectorTooltipText) {
            selectorTooltipText.textContent = `Target: ${generateSelector(hoveredElement)}`;
          }
        }
      };

      pill.onclick = (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (hoveredElement) hoveredElement.classList.remove('kill-addiction-highlight');
        hoveredElement = node;
        hoveredElement.classList.add('kill-addiction-highlight');
        updatePickerBreadcrumbs(hoveredElement);
        if (selectorTooltipHost && selectorTooltipText) {
          selectorTooltipText.textContent = `Target: ${generateSelector(hoveredElement)}`;
        }
      };

      container.appendChild(pill);

      if (idx < chain.length - 1) {
        const sep = document.createElement('span');
        sep.className = 'crumb-separator';
        sep.textContent = '❯';
        container.appendChild(sep);
      }
    });
  }

  function commitZap(targetEl, mode = currentZapperMode) {
    if (!targetEl) return;
    targetEl.classList.remove('kill-addiction-highlight');

    let targetToZap = targetEl;
    if (targetToZap.tagName === 'VIDEO' || targetToZap.tagName === 'AUDIO') {
      if (targetToZap.parentElement && targetToZap.parentElement !== document.body && targetToZap.parentElement !== document.documentElement) {
        targetToZap = targetToZap.parentElement;
      }
    } else {
      const videoWrapper = targetToZap.closest && targetToZap.closest('div:has(> video), [data-video-id], [role="region"]:has(video), div[data-pagelet*="Video"]');
      if (videoWrapper && videoWrapper !== document.body && videoWrapper !== document.documentElement) {
        targetToZap = videoWrapper;
      }
    }

    const selector = generateSelector(targetToZap);
    if (!selector) return;

    if (mode === 'collapse') {
      targetToZap.style.setProperty('display', 'none', 'important');
    } else {
      targetToZap.classList.add('kill-addiction-zapped');
      mountZapperMask(targetToZap, selector);
    }
    freezeMedia(targetToZap);

    chrome.storage.local.get({ zappedSelectors: [] }, (res) => {
      const list = res.zappedSelectors || [];
      const ruleObj = {
        selector,
        mode: mode || 'mask',
        domain: window.location.hostname,
        createdAt: Date.now()
      };

      const existingIdx = list.findIndex(item => (typeof item === 'object' ? item.selector : item) === selector);
      if (existingIdx >= 0) {
        list[existingIdx] = ruleObj;
      } else {
        list.push(ruleObj);
      }

      chrome.storage.local.set({ zappedSelectors: list }, () => {
        applyZappedSelectors(list);
      });
    });

    disableInspectMode();
    const modeLabel = mode === 'collapse' ? '🚫 Ẩn Hẳn (Collapse)' : '🛡️ Che Phủ (Mask)';
    alert(`🎉 Đã Lưu Quy Tắc Zapper Thành Công!\n\nChế độ: ${modeLabel}\nCSS Selector: ${selector}`);
  }

  function handleMouseMove(e) {
    if (!isInspectMode) return;

    if (selectorTooltipHost) {
      selectorTooltipHost.style.left = `${e.clientX + 14}px`;
      selectorTooltipHost.style.top = `${e.clientY + 14}px`;
    }

    // Proximity Auto-Fade: When mouse is near the bottom (< 80px), HUD fades to avoid blocking elements
    if (zapperToolbarHost) {
      const distFromBottom = window.innerHeight - e.clientY;
      const isNearBottom = distFromBottom < 85;
      const isHoveringDock = e.target === zapperToolbarHost || (e.target.closest && e.target.closest('#kill-addiction-zapper-picker'));

      if (isNearBottom && !isHoveringDock) {
        zapperToolbarHost.classList.add('hud-fade');
      } else {
        zapperToolbarHost.classList.remove('hud-fade');
      }
    }
  }

  function handleMouseOver(e) {
    if (!isInspectMode) return;
    e.stopPropagation();

    if (e.target === zapperToolbarHost || (e.target.closest && e.target.closest('#kill-addiction-zapper-picker'))) return;
    if (e.target.tagName === 'INPUT' && (e.target.type === 'password' || e.target.type === 'email')) return;

    if (hoveredElement) {
      hoveredElement.classList.remove('kill-addiction-highlight');
    }
    hoveredElement = e.target;
    selectionHistory = [];
    hoveredElement.classList.add('kill-addiction-highlight');

    updatePickerBreadcrumbs(hoveredElement);

    if (selectorTooltipHost && selectorTooltipText) {
      const sel = generateSelector(hoveredElement);
      selectorTooltipText.textContent = sel ? `Target: ${sel}` : 'Element';
      selectorTooltipHost.style.display = 'block';
    }
  }

  function handleMouseOut(e) {
    if (!isInspectMode) return;
    if (hoveredElement) {
      hoveredElement.classList.remove('kill-addiction-highlight');
      hoveredElement = null;
    }
    if (selectorTooltipHost) {
      selectorTooltipHost.style.display = 'none';
    }
  }

  function handleKeyDown(e) {
    if (!isInspectMode) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      disableInspectMode();
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (hoveredElement) {
        commitZap(hoveredElement, currentZapperMode);
      }
      return;
    }

    // Widen selection to parent element (Hotkeys: 'W' or 'ArrowUp')
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (hoveredElement && hoveredElement.parentElement) {
        const parent = hoveredElement.parentElement;
        if (
          parent !== document.body &&
          parent !== document.documentElement &&
          (!parent.id || (!parent.id.includes('kill-addiction') && parent.tagName !== 'KILL-ADDICTION-ZAPPER-PICKER'))
        ) {
          hoveredElement.classList.remove('kill-addiction-highlight');
          selectionHistory.push(hoveredElement);
          hoveredElement = parent;
          hoveredElement.classList.add('kill-addiction-highlight');
          updatePickerBreadcrumbs(hoveredElement);
          if (selectorTooltipHost && selectorTooltipText) {
            const sel = generateSelector(hoveredElement);
            selectorTooltipText.textContent = sel ? `Target [Widen]: ${sel}` : 'Parent Element';
            selectorTooltipHost.style.display = 'block';
          }
        }
      }
      return;
    }

    // Narrow selection from history (Hotkeys: 'S' or 'ArrowDown')
    if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (selectionHistory.length > 0) {
        hoveredElement.classList.remove('kill-addiction-highlight');
        hoveredElement = selectionHistory.pop();
        hoveredElement.classList.add('kill-addiction-highlight');
        updatePickerBreadcrumbs(hoveredElement);
        if (selectorTooltipHost && selectorTooltipText) {
          const sel = generateSelector(hoveredElement);
          selectorTooltipText.textContent = sel ? `Target [Narrow]: ${sel}` : 'Child Element';
          selectorTooltipHost.style.display = 'block';
        }
      }
      return;
    }
  }

  function handleClick(e) {
    if (!isInspectMode) return;
    if (e.target === zapperToolbarHost || (e.target.closest && e.target.closest('#kill-addiction-zapper-picker'))) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    if (hoveredElement) {
      commitZap(hoveredElement, currentZapperMode);
    }
  }

  function generateSelector(el) {
    if (!el || el.nodeType !== 1) return '';

    // 1. Clean ID Check (Ignoring dynamic numeric/hash IDs)
    if (el.id && !/\d{4,}/.test(el.id) && !/^[a-z0-9]{10,}$/i.test(el.id)) {
      return `#${CSS.escape ? CSS.escape(el.id) : el.id}`;
    }

    // 2. Data Attributes Priority (React, Vue, Angular, Next.js)
    const priorityAttrs = [
      'data-e2e',
      'data-testid',
      'data-test-id',
      'data-component',
      'data-qa',
      'data-id',
      'aria-label',
      'name',
      'placeholder'
    ];

    const dangerousAttrs = {
      role: ['main', 'feed', 'region', 'navigation', 'banner', 'dialog', 'complementary'],
      'data-pagelet': ['root', 'Feed', 'GroupFeed', 'VideoFeed', 'Stories', 'WatchFeed']
    };

    for (const attr of priorityAttrs) {
      const val = el.getAttribute(attr);
      if (val) {
        if (dangerousAttrs[attr] && dangerousAttrs[attr].includes(val)) continue;
        const escapedVal = CSS.escape ? CSS.escape(val) : val;
        const candidate = `${el.tagName.toLowerCase()}[${attr}="${escapedVal}"]`;
        try {
          const matches = document.querySelectorAll(candidate);
          if (matches.length >= 1 && matches.length <= 4) {
            return candidate;
          }
        } catch (e) {}
      }
    }

    // 3. Link Href Targeting (Shorts, Reels, Explore, Watch)
    if (el.tagName === 'A' && el.getAttribute('href')) {
      const href = el.getAttribute('href');
      if (href.includes('/shorts/') || href.includes('/reels/') || href.includes('/watch') || href.includes('/explore/')) {
        const cleanHref = href.split('?')[0];
        return `a[href*="${cleanHref}"]`;
      }
    }

    // 4. Stable Class Names (filtering out dynamic hashed classes)
    if (el.className && typeof el.className === 'string') {
      const validClasses = el.className
        .split(/\s+/)
        .filter((c) => {
          if (!c) return false;
          if (c.startsWith('css-') || c.startsWith('r-') || c.startsWith('kill-') || c.startsWith('sc-')) return false;
          if (/^[a-zA-Z0-9]{10,}$/.test(c)) return false;
          if (/^x[0-9a-zA-Z]{5,}/.test(c)) return false;
          if (/_[a-zA-Z0-9]{5,}$/.test(c)) return false;
          return true;
        });

      if (validClasses.length > 0) {
        const escapedClass = CSS.escape ? CSS.escape(validClasses[0]) : validClasses[0];
        try {
          const testMatches = document.querySelectorAll(`${el.tagName.toLowerCase()}.${escapedClass}`);
          if (testMatches.length <= 4) {
            return `${el.tagName.toLowerCase()}.${escapedClass}`;
          }
        } catch (e) {}
      }
    }

    // 5. Multi-level Specific Breadcrumb Fallback (Avoid wide/fragile selectors like div > span:nth-child(2))
    return buildBreadcrumbSelector(el);
  }

  function buildBreadcrumbSelector(el, minDepth = 2, maxDepth = 4) {
    let curr = el;
    const parts = [];
    let depth = 0;

    while (curr && curr.nodeType === 1 && curr.tagName.toLowerCase() !== 'body' && curr.tagName.toLowerCase() !== 'html' && depth < maxDepth) {
      let segment = curr.tagName.toLowerCase();

      // Check for clean ID on ancestor
      if (curr.id && !/\d{4,}/.test(curr.id) && !/^[a-z0-9]{10,}$/i.test(curr.id)) {
        segment = `#${CSS.escape ? CSS.escape(curr.id) : curr.id}`;
        parts.unshift(segment);
        break; // Reached unique ancestor anchor
      }

      // Check for semantic role or key data attribute on ancestor
      const semanticAttr = ['data-pagelet', 'data-e2e', 'data-testid', 'role'].find((a) => curr.getAttribute(a));
      if (semanticAttr) {
        const v = curr.getAttribute(semanticAttr);
        const escV = CSS.escape ? CSS.escape(v) : v;
        segment = `${curr.tagName.toLowerCase()}[${semanticAttr}="${escV}"]`;
        parts.unshift(segment);
        break; // Reached semantic anchor
      }

      // Check for valid stable class on ancestor
      let ancestorClass = null;
      if (curr.className && typeof curr.className === 'string') {
        const valid = curr.className.split(/\s+/).filter((c) => {
          if (!c) return false;
          if (c.startsWith('css-') || c.startsWith('r-') || c.startsWith('kill-') || c.startsWith('sc-')) return false;
          if (/^[a-zA-Z0-9]{10,}$/.test(c)) return false;
          if (/^x[0-9a-zA-Z]{5,}/.test(c)) return false;
          if (/_[a-zA-Z0-9]{5,}$/.test(c)) return false;
          return true;
        });
        if (valid.length > 0) {
          ancestorClass = CSS.escape ? CSS.escape(valid[0]) : valid[0];
        }
      }

      const parent = curr.parentElement;
      if (parent) {
        if (ancestorClass) {
          segment = `${curr.tagName.toLowerCase()}.${ancestorClass}`;
        } else {
          const siblingsSameTag = Array.from(parent.children).filter((c) => c.tagName === curr.tagName);
          if (siblingsSameTag.length > 1) {
            const typeIndex = siblingsSameTag.indexOf(curr) + 1;
            segment = `${curr.tagName.toLowerCase()}:nth-of-type(${typeIndex})`;
          } else {
            const childIndex = Array.from(parent.children).indexOf(curr) + 1;
            segment = `${curr.tagName.toLowerCase()}:nth-child(${childIndex})`;
          }
        }
      }

      parts.unshift(segment);
      curr = curr.parentElement;
      depth++;

      // If we already have at least minDepth and selector is unique, return early
      if (parts.length >= minDepth) {
        const currentPath = parts.join(' > ');
        try {
          if (document.querySelectorAll(currentPath).length === 1) {
            return currentPath;
          }
        } catch (e) {}
      }
    }

    if (parts.length === 0) {
      return el.tagName.toLowerCase();
    }

    return parts.join(' > ');
  }

  function enableInspectMode() {
    isInspectMode = true;
    selectionHistory = [];
    createZapperUI();
    document.addEventListener('mousemove', handleMouseMove, true);
    document.addEventListener('mouseover', handleMouseOver, true);
    document.addEventListener('mouseout', handleMouseOut, true);
    document.addEventListener('click', handleClick, true);
    document.addEventListener('keydown', handleKeyDown, true);
    document.body.style.cursor = 'crosshair';
  }

  function disableInspectMode() {
    isInspectMode = false;
    selectionHistory = [];
    document.removeEventListener('mousemove', handleMouseMove, true);
    document.removeEventListener('mouseover', handleMouseOver, true);
    document.removeEventListener('mouseout', handleMouseOut, true);
    document.removeEventListener('click', handleClick, true);
    document.removeEventListener('keydown', handleKeyDown, true);
    document.body.style.cursor = '';

    if (hoveredElement) {
      hoveredElement.classList.remove('kill-addiction-highlight');
      hoveredElement = null;
    }
    removeZapperUI();
  }

  // Runtime Messages Listener
  chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
    if (req.action === 'TOGGLE_INSPECT') {
      if (isInspectMode) {
        disableInspectMode();
        sendResponse({ status: 'INSPECT_DISABLED' });
      } else {
        enableInspectMode();
        sendResponse({ status: 'INSPECT_ENABLED' });
      }
    } else if (req.action === 'RESET_ZAPPED') {
      document.querySelectorAll('kill-addiction-zapper-mask').forEach((m) => m.remove());
      document.querySelectorAll('.kill-addiction-zapped').forEach((el) => {
        el.classList.remove('kill-addiction-zapped');
        el.classList.remove('kill-addiction-peeking');
      });
      document.querySelectorAll('.kill-addiction-peek-badge').forEach((b) => b.remove());
      updateDynamicZappedStylesheet([]);
      applySettings();
      sendResponse({ status: 'ZAPPED_RESET' });
    } else if (req.action === 'TEMP_UNBLOCK_EXPIRED') {
      window.location.reload();
    } else if (req.action === 'QUOTA_EXCEEDED') {
      const currentHost = window.location.hostname;
      const currentRoot = extractRootDomain(currentHost);
      const reqDom = req.domain ? req.domain.toLowerCase().trim().replace(/^www\./, '').split(':')[0] : '';
      const cleanHost = currentHost.toLowerCase().trim().replace(/^www\./, '').split(':')[0];

      if (!reqDom || reqDom === cleanHost || reqDom === currentRoot) {
        const html = document.documentElement;
        html.setAttribute('data-kill-custom-blocked', 'true');
        const quotaMins = req.quotaMinutes || req.mins || 0;
        renderQuotaExceededOverlay(reqDom || cleanHost, quotaMins);
        chrome.storage.local.get(['zappedSelectors'], (res) => {
          applyZappedSelectors(res.zappedSelectors);
        });
      }
      sendResponse({ status: 'QUOTA_BLOCKED_APPLIED' });
    }
  });
})();
