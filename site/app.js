const TRANSLATIONS = {
  en: {
    'nav.features': 'Features',
    'nav.workflow': 'Workflow',
    'nav.install': 'Install',
    'nav.privacy': 'Privacy',
    'hero.version': 'Chrome Extension (Manifest V3) — v3.0.0',
    'hero.title': 'Quiet focus without the clutter.',
    'hero.subtitle': 'Block distracting sites, URL paths, and embedded iframes at the network layer while keeping work links, daily quotas, and usage insights strictly local.',
    'hero.ctaInstall': 'Install unpacked',
    'hero.ctaGithub': 'View on GitHub',
    'spec.storage': 'Storage',
    'spec.storageVal': '100% local',
    'spec.engine': 'Blocking',
    'spec.shortcut': 'Zapper',
    'mock.status': '3/3 passes left',
    'mock.selectedDefault': 'Saturday',
    'mock.blockedLabel': 'Blocked rules',
    'mock.quotaLabel': 'Daily Quota',
    'mock.hint': 'Try clicking a bar, google.com, or Hide/Show.',
    'mock.hiddenVal': 'Hidden (7)',
    'mock.shownVal': 'x.com, tiktok.com +5',
    'mock.show': 'Show',
    'mock.hide': 'Hide',
    'features.title': 'Built for real daily discipline',
    'features.subtitle': 'Every control reduces impulse switching without getting in the way of urgent work.',
    'f1.title': 'Network-level URL blocking',
    'f1.body': 'Match plain domains, wildcard subdomains (*.example.com), path patterns (youtube.com/shorts*), SPA navigation, and embedded iframes.',
    'f2.title': 'Rule profiles & Whitelist',
    'f2.body': 'Assign rules to Always, Work Schedule, or Strict Focus. Keep essential pages reachable and launch them directly from the Popup list.',
    'f3.title': 'Daily Quota with midnight lock',
    'f3.body': 'Set per-domain minute budgets with 6 quick presets. While locked until 00:00, you can add new limits or tighten them—never delete or raise.',
    'f4.title': 'Emergency Pass',
    'f4.body': 'When something urgent comes up, spend one daily pass right from the blocked screen for instant timed access. Config locks for 7 days.',
    'f5.title': 'Wellbeing & Subdomain Tree',
    'f5.body': 'Switch between chronological Week and Month bar charts, then expand root domains like google.com to inspect each subdomain separately.',
    'f6.title': 'Privacy mask & Zapper',
    'f6.body': 'Hide sensitive blocked domains with a single click when sharing your screen, and collapse noisy page sections using Alt+Z.',
    'workflow.title': 'How a focused day runs',
    's1.title': 'Set rules & quotas',
    's1.body': 'Block distracting domains or paths, add work exceptions to Whitelist, and pick daily minute budgets.',
    's2.title': 'Work from the Popup',
    's2.body': 'Start Strict Focus (25/45/60m), toggle Work Schedule, jump to Whitelist links, or zap clutter with Alt+Z.',
    's3.title': 'Review & adjust',
    's3.body': 'Settings opens directly on Statistics so you see where your time actually went before touching any rules.',
    'install.title': 'Install in under a minute',
    'install.subtitle': 'Compatible with Chrome, Brave, Edge, and other Chromium browsers supporting Manifest V3.',
    'install.copy': 'Copy',
    'install.copied': '✓ Copied',
    'i1': 'Open <code>chrome://extensions/</code> in your browser.',
    'i2': 'Toggle <strong>Developer mode</strong> in the top-right corner.',
    'i3': 'Click <strong>Load unpacked</strong> and choose the cloned repository folder.',
    'i4': 'Pin the extension and enable <strong>Allow in Incognito</strong> under Details if needed.',
    'privacy.title': 'Private by default',
    'privacy.body': 'Addiction K1ller has no backend, no accounts, and no telemetry. Every rule, quota, zapped selector, and browsing duration stays strictly inside your browser\'s local storage.',
    'p1': 'No external analytics or tracking requests',
    'p2': 'No cloud sync or remote code execution',
    'p3': 'One-click privacy mask for sensitive blocked domains',
    'p4': '15-second friction delay before deleting block rules or quotas',
    'footer.credit': 'Built by Kyle'
  },
  vi: {
    'nav.features': 'Tính năng',
    'nav.workflow': 'Quy trình',
    'nav.install': 'Cài đặt',
    'nav.privacy': 'Riêng tư',
    'hero.version': 'Chrome Extension (Manifest V3) — v3.0.0',
    'hero.title': 'Tập trung gọn gàng, không xao nhãng.',
    'hero.subtitle': 'Chặn website, đường dẫn và iframe gây mất tập trung ngay ở tầng mạng—giữ lại link công việc, hạn mức ngày và thống kê hoàn toàn local.',
    'hero.ctaInstall': 'Cài đặt nhanh',
    'hero.ctaGithub': 'Xem trên GitHub',
    'spec.storage': 'Lưu trữ',
    'spec.storageVal': '100% local',
    'spec.engine': 'Cơ chế chặn',
    'spec.shortcut': 'Zapper',
    'mock.status': 'Còn 3/3 lượt',
    'mock.selectedDefault': 'Thứ 7',
    'mock.blockedLabel': 'Domain đang chặn',
    'mock.quotaLabel': 'Daily Quota',
    'mock.hint': 'Thử bấm vào cột ngày, google.com hoặc Hiện/Ẩn.',
    'mock.hiddenVal': 'Đã ẩn (7)',
    'mock.shownVal': 'x.com, tiktok.com +5',
    'mock.show': 'Hiện',
    'mock.hide': 'Ẩn',
    'features.title': 'Thiết kế cho kỷ luật thực tế mỗi ngày',
    'features.subtitle': 'Mọi công cụ đều giảm mở tab theo thói quen mà không cản trở việc gấp.',
    'f1.title': 'Chặn URL ở tầng mạng',
    'f1.body': 'Hỗ trợ domain thường, wildcard subdomain (*.example.com), đường dẫn (youtube.com/shorts*), điều hướng SPA và iframe nhúng.',
    'f2.title': 'Phạm vi quy tắc & Whitelist',
    'f2.body': 'Áp dụng chặn theo Luôn luôn, Giờ làm việc hoặc Strict Focus. Giữ lại các trang cần thiết và mở nhanh ngay từ Popup.',
    'f3.title': 'Daily Quota khóa tới 00:00',
    'f3.body': 'Giới hạn số phút mỗi ngày với 6 nút gợi ý nhanh. Khi đang khóa, vẫn thêm mới hoặc giảm phút được—chỉ khóa xóa và tăng phút.',
    'f4.title': 'Lượt mở gấp (Emergency Pass)',
    'f4.body': 'Khi có việc gấp, dùng ngay 1 lượt trên trang bị chặn để mở tạm tức thì. Cấu hình chỉ thay đổi được mỗi tuần 1 lần.',
    'f5.title': 'Biểu đồ Tuần/Tháng & Subdomain',
    'f5.body': 'Xem thời gian theo đúng thứ tự Tuần/Tháng và xổ từng domain gốc như google.com để xem riêng từng subdomain.',
    'f6.title': 'Ẩn domain nhạy cảm & Zapper',
    'f6.body': 'Ẩn nhanh danh sách domain chặn khi chia sẻ màn hình, và ẩn gọn phần tử thừa trên trang web bằng Alt+Z.',
    'workflow.title': 'Một ngày làm việc tập trung',
    's1.title': 'Thiết lập quy tắc & hạn mức',
    's1.body': 'Thêm domain/path cần chặn, chọn ngoại lệ công việc vào Whitelist và đặt hạn mức phút mỗi ngày.',
    's2.title': 'Điều khiển ngay từ Popup',
    's2.body': 'Bật Strict Focus (25/45/60m), bật/tắt Work Schedule, mở nhanh Whitelist hoặc chạy Zapper với Alt+Z.',
    's3.title': 'Theo dõi trước khi chỉnh sửa',
    's3.body': 'Trang Cài đặt mở mặc định ở tab Thống kê để bạn nhìn rõ dữ liệu thời gian trước khi thay đổi quy tắc.',
    'install.title': 'Cài đặt chưa tới 1 phút',
    'install.subtitle': 'Tương thích Chrome, Brave, Edge và các trình duyệt Chromium hỗ trợ Manifest V3.',
    'install.copy': 'Sao chép',
    'install.copied': '✓ Đã chép',
    'i1': 'Mở <code>chrome://extensions/</code> trên trình duyệt.',
    'i2': 'Bật <strong>Developer mode</strong> ở góc trên bên phải.',
    'i3': 'Chọn <strong>Load unpacked</strong> và trỏ tới thư mục vừa clone.',
    'i4': 'Ghim extension lên thanh công cụ và bật <strong>Allow in Incognito</strong> nếu cần.',
    'privacy.title': 'Riêng tư mặc định',
    'privacy.body': 'Addiction K1ller không có backend, không cần tài khoản và không gửi dữ liệu ra ngoài. Toàn bộ quy tắc, hạn mức, selector và lịch sử sử dụng đều lưu tại trình duyệt.',
    'p1': 'Không gửi analytics hay request theo dõi bên ngoài',
    'p2': 'Không đồng bộ cloud hay thực thi mã từ xa',
    'p3': 'Nút ẩn nhanh danh sách domain nhạy cảm khi xem màn hình',
    'p4': 'Tạm dừng 15 giây trước khi xóa quy tắc chặn hoặc quota',
    'footer.credit': 'Built by Kyle'
  }
};

const MOCK_DAYS = [
  { en: 'Monday', vi: 'Thứ 2', time: '1h 24m' },
  { en: 'Tuesday', vi: 'Thứ 3', time: '2h 18m' },
  { en: 'Wednesday', vi: 'Thứ 4', time: '1h 45m' },
  { en: 'Thursday', vi: 'Thứ 5', time: '3h 12m' },
  { en: 'Friday', vi: 'Thứ 6', time: '1h 56m' },
  { en: 'Saturday', vi: 'Thứ 7', time: '2h 40m' },
  { en: 'Sunday', vi: 'Chủ nhật', time: '52m' }
];

const html = document.documentElement;
const themeToggle = document.getElementById('theme-toggle');
const langSwitch = document.querySelector('.lang-switch');
const langButtons = document.querySelectorAll('.lang-btn');
const copyBtn = document.getElementById('copy-clone-btn');

const mockCard = document.getElementById('mock-instrument');
const mockBars = document.querySelectorAll('#mock-bars .mbar');
const mockSelectedDay = document.getElementById('mock-selected-day');
const mockSelectedTime = document.getElementById('mock-selected-time');
const mockTreeToggle = document.getElementById('mock-tree-toggle');
const mockTreeBody = document.getElementById('mock-tree-body');
const mockPrivacyToggle = document.getElementById('mock-privacy-toggle');
const mockPrivacyValue = document.getElementById('mock-privacy-value');
const mockPrivacyAction = document.getElementById('mock-privacy-action');

let currentLang = localStorage.getItem('ak_lang') || 'en';
let currentTheme = localStorage.getItem('ak_theme') || 'dark';
let selectedMockIdx = 5;
let mockDomainsHidden = true;

function applyTheme(theme) {
  currentTheme = theme === 'light' ? 'light' : 'dark';
  html.setAttribute('data-theme', currentTheme);
  localStorage.setItem('ak_theme', currentTheme);
}

function toggleThemeWithTransition(event) {
  const next = currentTheme === 'dark' ? 'light' : 'dark';
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || prefersReduced) {
    applyTheme(next);
    return;
  }

  const rect = themeToggle.getBoundingClientRect();
  const x = event.clientX || rect.left + rect.width / 2;
  const y = event.clientY || rect.top + rect.height / 2;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const transition = document.startViewTransition(() => applyTheme(next));
  transition.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`
        ]
      },
      {
        duration: 420,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        pseudoElement: '::view-transition-new(root)'
      }
    );
  });
}

function updateMockPrivacyUI() {
  if (!mockPrivacyToggle || !mockPrivacyValue || !mockPrivacyAction) return;
  const dict = TRANSLATIONS[currentLang];
  mockPrivacyToggle.setAttribute('aria-pressed', String(mockDomainsHidden));
  mockPrivacyValue.textContent = mockDomainsHidden ? dict['mock.hiddenVal'] : dict['mock.shownVal'];
  mockPrivacyAction.textContent = mockDomainsHidden ? dict['mock.show'] : dict['mock.hide'];
}

function updateMockDayUI() {
  const day = MOCK_DAYS[selectedMockIdx] || MOCK_DAYS[5];
  if (mockSelectedDay) mockSelectedDay.textContent = day[currentLang];
  if (mockSelectedTime) mockSelectedTime.textContent = day.time;
  mockBars.forEach((btn, idx) => {
    const active = idx === selectedMockIdx;
    btn.classList.toggle('is-selected', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function applyLang(lang) {
  currentLang = lang === 'vi' ? 'vi' : 'en';
  html.setAttribute('lang', currentLang);
  localStorage.setItem('ak_lang', currentLang);

  if (langSwitch) langSwitch.dataset.active = currentLang;

  const dict = TRANSLATIONS[currentLang];
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) {
      if (key.startsWith('i')) {
        el.innerHTML = dict[key];
      } else {
        el.textContent = dict[key];
      }
    }
  });

  langButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });

  updateMockDayUI();
  updateMockPrivacyUI();
}

if (themeToggle) {
  themeToggle.addEventListener('click', toggleThemeWithTransition);
}

langButtons.forEach((btn) => {
  btn.addEventListener('click', () => applyLang(btn.dataset.lang));
});

// Interactive Hero Instrument handlers
mockBars.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedMockIdx = parseInt(btn.dataset.idx, 10) || 0;
    updateMockDayUI();
  });
});

if (mockTreeToggle && mockTreeBody) {
  mockTreeToggle.addEventListener('click', () => {
    const willOpen = !mockTreeBody.classList.contains('is-open');
    mockTreeBody.classList.toggle('is-open', willOpen);
    mockTreeToggle.setAttribute('aria-expanded', String(willOpen));
  });
}

if (mockPrivacyToggle) {
  mockPrivacyToggle.addEventListener('click', () => {
    mockDomainsHidden = !mockDomainsHidden;
    updateMockPrivacyUI();
  });
}

if (mockCard) {
  mockCard.addEventListener('pointermove', (e) => {
    const rect = mockCard.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    mockCard.style.setProperty('--mx', `${x.toFixed(1)}%`);
    mockCard.style.setProperty('--my', `${y.toFixed(1)}%`);
  }, { passive: true });
}

if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    const cmd = 'git clone https://github.com/thinh1234-cyber/Addiction-K1ller.git';
    try {
      await navigator.clipboard.writeText(cmd);
      copyBtn.textContent = TRANSLATIONS[currentLang]['install.copied'];
      copyBtn.classList.add('is-copied');
      setTimeout(() => {
        copyBtn.textContent = TRANSLATIONS[currentLang]['install.copy'];
        copyBtn.classList.remove('is-copied');
      }, 1500);
    } catch (e) {
      copyBtn.textContent = TRANSLATIONS[currentLang]['install.copy'];
    }
  });
}

// Scroll progress hairline
const scrollProgress = document.querySelector('.scroll-progress');
if (scrollProgress) {
  let ticking = false;
  const updateProgress = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    scrollProgress.style.transform = `scaleX(${pct})`;
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateProgress);
    }
  }, { passive: true });
  updateProgress();
}

applyTheme(currentTheme);
applyLang(currentLang);
