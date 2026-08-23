// ADDICTION K1LLER DESKTOP - Frontend Application Logic & C++ IPC Bridge
let usageChart = null;
let currentLang = 'vi';

const translations = {
  vi: {
    appTitle: 'Addiction K1ller Desktop',
    appSubtitle: 'Hệ thống Quản Lý Tập Trung & Chặn Phần Mềm Native',
    tabAnalytics: '📊 Thống Kê Sử Dụng',
    tabBlocker: '🚫 Quản Lý Chặn App',
    tabSettings: '⚙️ Cài Đặt Desktop',
    metric1Title: 'Tổng thời gian thiết bị',
    metric2Title: 'Số App đã mở hôm nay',
    metric3Title: 'Phần mềm hoạt động nhiều nhất',
    chartTitle: '📈 Top 5 Phần Mềm Sử Dụng Nhiều Nhất Hôm Nay',
    tableTitle: '📋 Danh Sách Chi Tiết Thời Gian Theo Ứng Dụng',
    thAppName: 'Tên Phần Mềm / Trình Duyệt',
    thAppTime: 'Thời Gian Sử Dụng',
    thAppType: 'Phân Loại Device',
    blockerTitle: '🚫 Quản Lý Danh Sách Phần Mềm Bị Chặn',
    blockerDesc: 'Nhập tên file .exe hoặc chọn đường dẫn file phần mềm bạn muốn Tự Động Đóng & Phát Cảnh Báo ngay lập tức.',
    thBlockName: 'Tên File Khởi Chạy (.EXE)',
    thBlockAction: 'Trạng Thái Xử Lý',
    thBlockRemove: 'Thao Tác',
    btnBrowse: '📁 Browse .EXE',
    btnAddApp: '➕ Thêm Chặn App',
    settingsTitle: '⚙️ Cài Đặt Hệ Thống Ứng Dụng Desktop',
    settingsDesc: 'Cấu hình tính năng bảo vệ độc quyền cho phiên bản Addiction K1ller Native Desktop.',
    autostartTitle: 'Khởi động cùng Windows (Auto-start on Windows boot)',
    autostartSub: 'Tự động chạy ngầm hệ thống khi máy tính vừa khởi động để bảo vệ liên tục.',
    toastTitle: 'Hiển thị Thông Báo Khay Hệ Thống (Tray Toast Alerts)',
    toastSub: 'Phát thông báo Balloon Alert góc màn hình khi một ứng dụng bị tự động ngắt.',
    strictTitle: 'Chế Độ Tập Trung Cao Độ (Strict Protection Mode)',
    strictSub: 'Khóa quyền gỡ bỏ ứng dụng khỏi danh sách chặn để chống tự phá rào.',
    antidoubleTitle: 'Nhóm Trình Duyệt Chống X2 Time (Anti-Double-Counting)',
    antidoubleSub: 'Tự động nhóm Chrome, Edge, Brave thành nhóm Chrome để tránh nhân đôi thời gian lướt web.'
  },
  en: {
    appTitle: 'Addiction K1ller Desktop',
    appSubtitle: 'Native Desktop Focus & Process Blocker System',
    tabAnalytics: '📊 Analytics',
    tabBlocker: '🚫 App Blocklist',
    tabSettings: '⚙️ Desktop Settings',
    metric1Title: 'Total Device Usage Time',
    metric2Title: 'Monitored Apps Today',
    metric3Title: 'Top Active Application',
    chartTitle: '📈 Top 5 Most Used Applications Today',
    tableTitle: '📋 Detailed Application Time Breakdown',
    thAppName: 'Application / Browser Name',
    thAppTime: 'Time Duration',
    thAppType: 'Device Type',
    blockerTitle: '🚫 Blocked Applications Management',
    blockerDesc: 'Enter executable (.exe) name or browse file path to automatically close and alert on launch.',
    thBlockName: 'Executable File Name (.EXE)',
    thBlockAction: 'Protection Status',
    thBlockRemove: 'Action',
    btnBrowse: '📁 Browse .EXE',
    btnAddApp: '➕ Add Blocked App',
    settingsTitle: '⚙️ Desktop System Settings',
    settingsDesc: 'Configure exclusive protection features for Addiction K1ller Native Desktop.',
    autostartTitle: 'Auto-start on Windows boot',
    autostartSub: 'Launch system in background at Windows boot for continuous protection.',
    toastTitle: 'Show System Tray Toast Alerts',
    toastSub: 'Display balloon notification when a blocked application is auto-closed.',
    strictTitle: 'Strict Protection Mode',
    strictSub: 'Lock removal of blocked applications to prevent self-sabotage.',
    antidoubleTitle: 'Anti-Double-Counting Browser Grouping',
    antidoubleSub: 'Group Chrome, Edge, Brave as Chrome to avoid double-counting web browsing duration.'
  }
};

document.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  setupThemeAndLang();
  setupIPCListeners();
  initChart();
  notifyCPPReady();
});

// Setup Navigation Tabs
function setupTabs() {
  const buttons = document.querySelectorAll('.tab-btn');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      const target = btn.getAttribute('data-tab');
      const targetEl = document.getElementById(`tab-${target}`);
      if (targetEl) targetEl.classList.add('active');
    });
  });
}

// Setup Theme & Language Selectors
function setupThemeAndLang() {
  const themeSelect = document.getElementById('theme-select');
  const langSelect = document.getElementById('lang-select');

  themeSelect.addEventListener('change', (e) => {
    const theme = e.target.value;
    document.body.setAttribute('data-theme', theme);
    sendToCPP({ action: 'set_theme', value: theme });
    updateChartTheme();
  });

  langSelect.addEventListener('change', (e) => {
    currentLang = e.target.value;
    applyLanguage(currentLang);
    sendToCPP({ action: 'set_lang', value: currentLang });
  });

  // Action Buttons & Form Controls
  document.getElementById('btn-add-app').addEventListener('click', () => {
    const input = document.getElementById('app-input');
    const val = input.value.trim();
    if (val) {
      sendToCPP({ action: 'add_app', exe_name: val });
      input.value = '';
    }
  });

  document.getElementById('btn-browse').addEventListener('click', () => {
    sendToCPP({ action: 'browse_exe' });
  });

  // Settings Checkboxes
  ['autostart', 'toast', 'strict', 'antidouble'].forEach(key => {
    const chk = document.getElementById(`cfg-${key}`);
    if (chk) {
      chk.addEventListener('change', (e) => {
        sendToCPP({ action: 'set_config', key: key, value: e.target.checked });
      });
    }
  });
}

// Apply Language Texts with Multi-ID Fallback Parsing
function applyLanguage(lang) {
  const t = translations[lang] || translations.vi;
  Object.keys(t).forEach(key => {
    const kebab = key.replace(/[A-Z]/g, l => '-' + l.toLowerCase());
    const el = document.getElementById(key) ||
               document.getElementById(kebab) ||
               document.getElementById(`lbl-${kebab}`) ||
               document.getElementById(`txt-${kebab}`) ||
               document.getElementById(`th-${kebab}`) ||
               document.getElementById(`tab-btn-${kebab}`);
    if (el) el.innerText = t[key];
  });
}

// Initialize Canvas Chart
function initChart() {
  const canvas = document.getElementById('usage-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  usageChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: [],
      datasets: [{
        label: 'Thời gian (phút)',
        data: [],
        backgroundColor: '#38bdf8',
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
        y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } }
      }
    }
  });
}

function updateChartTheme() {
  if (!usageChart) return;
  const computedAccent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#38bdf8';
  usageChart.data.datasets[0].backgroundColor = computedAccent;
  usageChart.update();
}

// IPC Communication with Native C++
function sendToCPP(msg) {
  if (window.chrome && window.chrome.webview) {
    window.chrome.webview.postMessage(msg);
  } else {
    console.log('Sending message to C++:', msg);
  }
}

function notifyCPPReady() {
  sendToCPP({ action: 'ui_ready' });
}

function setupIPCListeners() {
  if (window.chrome && window.chrome.webview) {
    window.chrome.webview.addEventListener('message', event => {
      let data = event.data;
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch(e) {}
      }
      if (!data) return;

      if (data.type === 'init') {
        if (data.theme) {
          document.body.setAttribute('data-theme', data.theme);
          document.getElementById('theme-select').value = data.theme;
        }
        if (data.lang) {
          currentLang = data.lang;
          document.getElementById('lang-select').value = data.lang;
          applyLanguage(data.lang);
        }
        if (data.settings) {
          document.getElementById('cfg-autostart').checked = !!data.settings.autostart;
          document.getElementById('cfg-toast').checked = !!data.settings.toast;
          document.getElementById('cfg-strict').checked = !!data.settings.strict;
          document.getElementById('cfg-antidouble').checked = !!data.settings.antidouble;
        }
        if (data.blocked_apps) updateBlockedAppsUI(data.blocked_apps);
        if (data.stats) updateStatsUI(data.stats);
      } else if (data.type === 'update_blocked_apps') {
        updateBlockedAppsUI(data.blocked_apps);
      } else if (data.type === 'update_stats') {
        updateStatsUI(data.stats);
      } else if (data.type === 'set_input_path') {
        document.getElementById('app-input').value = data.path;
      }
    });
  }
}

// Update UI with Blocked Apps List
function updateBlockedAppsUI(apps) {
  const tbody = document.getElementById('blocked-apps-table-body');
  if (!tbody) return;
  if (!apps || apps.length === 0) {
    tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; color:var(--text-muted);">Chưa có phần mềm nào trong danh sách chặn.</td></tr>`;
    return;
  }

  tbody.innerHTML = apps.map(app => `
    <tr>
      <td><strong>${app}</strong></td>
      <td><span class="tag-badge auto-kill">🚫 AUTO-KILL</span></td>
      <td><button class="btn-danger-sm" onclick="removeApp('${app}')">❌ Bỏ Chặn</button></td>
    </tr>
  `).join('');
}

function removeApp(exe_name) {
  sendToCPP({ action: 'remove_app', exe_name: exe_name });
}

// Update UI with Stats & Chart Data
function updateStatsUI(stats) {
  let totalSec = 0;
  let appCount = Object.keys(stats).length;
  let topApp = '--';
  let topSec = 0;

  const sorted = Object.entries(stats).sort((a, b) => b[1] - a[1]);

  sorted.forEach(([app, sec]) => {
    totalSec += sec;
    if (sec > topSec) {
      topSec = sec;
      topApp = app;
    }
  });

  const totalMins = Math.floor(totalSec / 60);
  const totalStr = totalMins > 0 ? `${totalMins}m ${totalSec % 60}s` : `${totalSec}s`;

  const elTotalTime = document.getElementById('metric-total-time');
  const elAppCount = document.getElementById('metric-app-count');
  const elTopApp = document.getElementById('metric-top-app');

  if (elTotalTime) elTotalTime.innerText = totalStr;
  if (elAppCount) elAppCount.innerText = `${appCount} apps`;
  if (elTopApp) elTopApp.innerText = topApp;

  // Render Table
  const tbody = document.getElementById('app-usage-table-body');
  if (tbody) {
    if (sorted.length === 0) {
      tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; color:var(--text-muted);">Đang ghi nhận dữ liệu sử dụng...</td></tr>`;
    } else {
      tbody.innerHTML = sorted.map(([app, sec]) => {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        const duration = m > 0 ? `${m}m ${s}s` : `${s}s`;
        const isWeb = app.includes('chrome.exe') || app.includes('Chrome') || app.includes('Browser');
        const badgeClass = isWeb ? 'web' : 'device';
        const badgeLabel = isWeb ? '🌐 WEB BROWSING (CHROME.EXE)' : '💻 DEVICE APP';

        return `
          <tr>
            <td><strong>${app}</strong></td>
            <td>${duration}</td>
            <td><span class="tag-badge ${badgeClass}">${badgeLabel}</span></td>
          </tr>
        `;
      }).join('');
    }
  }

  // Update Chart (Top 5 Apps)
  if (usageChart) {
    const top5 = sorted.slice(0, 5);
    usageChart.data.labels = top5.map(item => item[0]);
    usageChart.data.datasets[0].data = top5.map(item => (item[1] / 60).toFixed(1));
    usageChart.update();
  }
}
