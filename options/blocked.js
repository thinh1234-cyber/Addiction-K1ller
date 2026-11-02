/* ==========================================================================
   ADDICTION K1LLER - Obsidian Zen / Monk Mode Blocked Screen Controller
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // --------------------------------------------------------------------------
  // 30 GEN Z SARCASTIC & REALITY-CHECK QUOTES
  // --------------------------------------------------------------------------
  const GENZ_SARCASTIC_QUOTES = [
    // 1 - 10
    "Bớt lướt web vô bổ lại đi bạn ơi. Tương lai sáng lạn không nằm ở cái sự lười biếng này đâu!",
    "Ủa rồi định lướt tới mấy giờ? KPI chưa xong mà tâm trí cứ đòi sang chảnh giải trí 'xíu' à?",
    "Vào đây làm gì nữa? Tính trốn việc à? Thôi quay lại làm việc đi cho đời bớt nợ!",
    "Tầm này người ta đang cày tiền cày tri thức, còn bạn thì đang cố vào cái trang này. Thấy sai sai chưa?",
    "Nghèo thì phải bôn ba, lười biếng thì chỉ có ăn cám thôi! Đóng tab ngay còn kịp!",
    "Ủa alo? Não bảo làm việc mà tay lại bấm linh tinh gì đấy? Tỉnh táo lại giùm cái!",
    "Định vô đây kiếm tý dopamine bẩn đúng không? Mơ đi, mở công việc lên mà cày!",
    "Sống có trách nhiệm với bản thân chút đi bạn ơi. Trang này đâu có trả lương cho bạn đâu?",
    "Chán bạn thật sự luôn á! Mới tập trung được 5 phút đã mò vào đây rồi. Yếu đuối vậy?",
    "Muốn giàu sang thành công hay muốn thất nghiệp ăn bám? Chọn đi rồi tắt tab này ngay!",
    // 11 - 20
    "Mở tab này lên tính giải trí hay tính giải tán luôn sự nghiệp?",
    "Nhìn lại cái To-Do List đi bạn ơi, nó đang khóc thét kìa chứ ngồi đó mà lướt!",
    "Tuổi trẻ này ngắn lắm, đừng lãng phí nó vào mấy cái click chuột vô nghĩa này nữa!",
    "Ủa rồi ai làm công việc giùm bạn? Cả thế giới đang tiến lên mà bạn lại đứng đây lướt web?",
    "Nuôi hoài chưa thấy lớn, mới gặp tý áp lực đã mò vào trang web này tìm cảm giác an toàn à?",
    "Trang này không giúp bạn trả tiền nhà, tiền điện hay tiền cà phê đâu. Tắt đi cày tiếp!",
    "Đừng biến sự lười biếng thành thói quen. Đóng tab lại và làm điều có ích hơn đi!",
    "Muốn có kết quả hơn người thì phải chịu được cảm giác làm việc khi người khác đang chơi!",
    "Thôi đừng tự lừa dối bản thân nữa. Bạn thừa biết vào đây chỉ tốn thời gian thôi mà?",
    "Bật chế độ nghiêm túc lên đi! Trẻ không bôn ba, già hối hận không kịp đâu!",
    // 21 - 30
    "Ủa tưởng hôm nay quyết tâm cày cuốc/học tập dữ lắm mà? Sao lại xuất hiện ở đây?",
    "Mặt hồ gợn sóng vì gió, còn tương lai bạn chao đảo vì mấy cái trang web vô bổ này đó!",
    "Tắt tab này ngay trước khi sự trì hoãn nuốt chửng nấc thang sự nghiệp của bạn!",
    "Bạn có 24h mỗi ngày giống như mọi người thành công. Khác biệt là họ không lướt trang web này!",
    "Hành động nhỏ tạo nên số phận lớn. Việc đóng tab này chính là bước kỷ luật đầu tiên đó!",
    "Đừng để sự nuông chiều bản thân hôm nay trở thành nước mắt của ngày mai!",
    "Tính lướt 'nốt 5 phút' nữa đúng không? 5 phút của bạn kéo dài từ sáng tới chiều rồi đó!",
    "Thời gian là tài sản duy nhất mất đi không lấy lại được. Đừng ném nó qua cửa sổ!",
    "Vắng bạn trang này vẫn hoạt động bình thường, nhưng thiếu kỷ luật thì tương lai bạn bế tắc đó!",
    "Đủ rồi đấy! Quay lại làm việc ngay và luôn, chiến binh không được gục ngã trước cám dỗ!"
  ];

  // DOM Elements
  const statusBadge = document.getElementById('status-badge');
  const badgeLabel = document.getElementById('badge-label');
  const blockedTitle = document.getElementById('blocked-title');
  const blockedSubtitle = document.getElementById('blocked-subtitle');
  const blockedDomainElem = document.getElementById('blocked-domain');
  const reasonTag = document.getElementById('reason-tag');
  const quoteText = document.getElementById('quote-text');
  const refreshQuoteBtn = document.getElementById('refresh-quote-btn');
  const btnBackWork = document.getElementById('btn-back-work');
  const btnOpenSettings = document.getElementById('btn-open-settings');
  const btnZenBreath = document.getElementById('btn-zen-breath');
  const zenBreathText = document.getElementById('zen-breath-text');
  const shieldOuterPath = document.getElementById('shield-outer-path');
  const shieldCoreDiamond = document.getElementById('shield-core-diamond');

  // 1. Sync User Theme Preference
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(['theme'], (res) => {
      if (res && res.theme) {
        document.body.setAttribute('data-theme', res.theme);
      }
    });
  }

  // 2. Parse Query Parameters from URL
  const params = new URLSearchParams(window.location.search);
  let domainParam = params.get('domain');
  const reasonParam = (params.get('reason') || '').toLowerCase().trim();

  // Fallback domain extraction
  if (!domainParam) {
    if (document.referrer) {
      try {
        domainParam = new URL(document.referrer).hostname;
      } catch (e) {
        domainParam = 'Nền tảng gây xao nhãng';
      }
    } else {
      domainParam = 'Mạng xã hội / Giải trí';
    }
  }

  // Sanitize domain
  const cleanDomain = domainParam.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim();
  if (blockedDomainElem) {
    blockedDomainElem.textContent = cleanDomain;
  }

  // 3. Adapt UI based on Reason (Quota Exceeded vs Custom Site Block)
  if (reasonParam === 'quota') {
    document.body.classList.add('mode-quota');
    if (blockedTitle) blockedTitle.textContent = 'HẾT HẠN NGẠCH TRONG NGÀY';
    if (blockedSubtitle) blockedSubtitle.textContent = 'Bạn đã sử dụng hết thời gian cho phép hôm nay (Daily Quota Reached)';
    if (badgeLabel) badgeLabel.textContent = 'DAILY QUOTA REACHED';
    if (reasonTag) {
      reasonTag.textContent = 'Đạt Hạn Ngạch Thời Gian';
      reasonTag.style.color = '#fbbf24';
      reasonTag.style.borderColor = 'rgba(251, 191, 36, 0.3)';
    }
    if (shieldOuterPath) {
      shieldOuterPath.setAttribute('stroke', 'url(#shieldGradAmber)');
      shieldOuterPath.setAttribute('fill', 'rgba(251, 191, 36, 0.08)');
    }
    if (shieldCoreDiamond) {
      shieldCoreDiamond.setAttribute('fill', 'url(#shieldGradAmber)');
    }
  } else {
    if (blockedTitle) blockedTitle.textContent = 'TRANG WEB ĐÃ BỊ CHẶN HOÀN TOÀN';
    if (blockedSubtitle) blockedSubtitle.textContent = 'Monk Mode đang bảo vệ không gian làm việc của bạn';
    if (badgeLabel) badgeLabel.textContent = 'MONK MODE ENFORCED';
    if (reasonTag) {
      reasonTag.textContent = 'Danh Sách Hạn Chế';
    }
  }

  // 4. Random Quote Handler
  let currentQuoteIndex = Math.floor(Math.random() * GENZ_SARCASTIC_QUOTES.length);
  function renderQuote(index) {
    if (!quoteText) return;
    quoteText.style.opacity = '0';
    setTimeout(() => {
      quoteText.textContent = GENZ_SARCASTIC_QUOTES[index];
      quoteText.style.opacity = '1';
    }, 150);
  }

  renderQuote(currentQuoteIndex);

  if (refreshQuoteBtn) {
    refreshQuoteBtn.addEventListener('click', () => {
      let nextIndex;
      do {
        nextIndex = Math.floor(Math.random() * GENZ_SARCASTIC_QUOTES.length);
      } while (nextIndex === currentQuoteIndex && GENZ_SARCASTIC_QUOTES.length > 1);
      
      currentQuoteIndex = nextIndex;
      renderQuote(currentQuoteIndex);
    });
  }

  // 5. CTA Actions
  // [ Quay Lại Làm Việc Ngay ]
  if (btnBackWork) {
    btnBackWork.addEventListener('click', handleBackOrClose);
  }

  function handleBackOrClose() {
    // 1. Try window.close()
    window.close();

    // 2. Fallback to history.back() after 120ms if tab remains open
    setTimeout(() => {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        // 3. Fallback to browser start page
        window.location.href = 'https://www.google.com';
      }
    }, 120);
  }

  // [ Mở Bảng Thống Kê & Cấu Hình ]
  if (btnOpenSettings) {
    btnOpenSettings.addEventListener('click', () => {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.openOptionsPage) {
        chrome.runtime.openOptionsPage();
      } else {
        window.location.href = 'settings.html';
      }
    });
  }

  // Global Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    // Escape or Alt + ArrowLeft to return / close
    if (e.key === 'Escape' || (e.altKey && e.key === 'ArrowLeft')) {
      e.preventDefault();
      handleBackOrClose();
    }
  });

  // 6. Zen Box Breathing Exercise (4s Inhale - 4s Hold - 4s Exhale)
  let breathingInterval = null;
  if (btnZenBreath) {
    btnZenBreath.addEventListener('click', () => {
      if (breathingInterval) {
        clearInterval(breathingInterval);
        breathingInterval = null;
        btnZenBreath.classList.remove('breathing-active');
        zenBreathText.textContent = 'Hít sâu 4 giây · Giữ 4 giây · Thở chậm 4 giây';
        return;
      }

      btnZenBreath.classList.add('breathing-active');
      const phases = [
        { text: '🌬️ Hít vào từ từ bằng mũi... (4s)', duration: 4 },
        { text: '🧘 Giữ hơi thở, định tâm tĩnh lặng... (4s)', duration: 4 },
        { text: '🌊 Thở ra chậm rãi qua miệng... (4s)', duration: 4 }
      ];

      let currentPhase = 0;
      let countdown = phases[0].duration;

      zenBreathText.textContent = phases[0].text;

      breathingInterval = setInterval(() => {
        countdown--;
        if (countdown <= 0) {
          currentPhase = (currentPhase + 1) % phases.length;
          countdown = phases[currentPhase].duration;
        }
        zenBreathText.textContent = phases[currentPhase].text;
      }, 1000);
    });
  }
});
