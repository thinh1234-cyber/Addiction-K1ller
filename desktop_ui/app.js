// ADDICTION K1LLER DESKTOP - Frontend Application Logic & C++ IPC Bridge
let currentLang = 'vi';
let currentStats = {};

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

// ID Element Mapper: Maps Translation Keys directly to valid HTML element IDs
const elementMap = {
  appTitle: 'txt-app-title',
  appSubtitle: 'txt-app-subtitle',
  tabAnalytics: 'tab-btn-analytics',
  tabBlocker: 'tab-btn-blocker',
  tabSettings: 'tab-btn-settings',
  metric1Title: 'lbl-metric1-title',
  metric2Title: 'lbl-metric2-title',
  metric3Title: 'lbl-metric3-title',
  chartTitle: 'lbl-chart-title',
  tableTitle: 'lbl-table-title',
  thAppName: 'th-app-name',
  thAppTime: 'th-app-time',
  thAppType: 'th-app-type',
  blockerTitle: 'lbl-blocker-title',
  blockerDesc: 'lbl-blocker-desc',
  thBlockName: 'th-block-name',
  thBlockAction: 'th-block-action',
  thBlockRemove: 'th-block-remove',
  btnBrowse: 'btn-browse',
  btnAddApp: 'btn-add-app',
  settingsTitle: 'lbl-settings-title',
  settingsDesc: 'lbl-settings-desc',
  autostartTitle: 'lbl-autostart-title',
  autostartSub: 'lbl-autostart-sub',
  toastTitle: 'lbl-toast-title',
  toastSub: 'lbl-toast-sub',
  strictTitle: 'lbl-strict-title',
  strictSub: 'lbl-strict-sub',
  antidoubleTitle: 'lbl-antidouble-title',
  antidoubleSub: 'lbl-antidouble-sub'
};

document.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  setupThemeAndLang();
  setupIPCListeners();
  renderNativeChart([], []);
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

      if (target === 'analytics') {
        updateStatsUI(currentStats);
      }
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
    updateStatsUI(currentStats);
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

// Safe Language Text Application
function applyLanguage(lang) {
  const t = translations[lang] || translations.vi;
  Object.keys(t).forEach(key => {
    const targetId = elementMap[key];
    if (targetId) {
      const el = document.getElementById(targetId);
      if (el) el.innerText = t[key];
    }
  });
}

// Standalone Native HTML5 Canvas Bar Chart Renderer (100% Offline & Reliable)
function renderNativeChart(labels, dataValues) {
  const canvas = document.getElementById('usage-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  const width = canvas.parentElement.clientWidth || 600;
  const height = 220;
  canvas.width = width * 2;
  canvas.height = height * 2;
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';

  ctx.scale(2, 2);
  ctx.clearRect(0, 0, width, height);

  if (!labels || labels.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Đang ghi nhận dữ liệu thống kê ứng dụng...', width / 2, height / 2);
    return;
  }

  const paddingTop = 25;
  const paddingBottom = 35;
  const paddingLeft = 30;
  const paddingRight = 30;

  const chartW = width - paddingLeft - paddingRight;
  const chartH = height - paddingTop - paddingBottom;

  const maxVal = Math.max(...dataValues, 1);
  const barCount = labels.length;
  const gap = 16;
  const barW = Math.max(20, (chartW - (barCount - 1) * gap) / barCount);

  const accentColor = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#38bdf8';

  labels.forEach((label, i) => {
    const val = dataValues[i] || 0;
    const barH = Math.max(4, (val / maxVal) * chartH);
    const x = paddingLeft + i * (barW + gap);
    const y = height - paddingBottom - barH;

    // Rounded Top Bar
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, barW, barH, [6, 6, 0, 0]);
    } else {
      ctx.rect(x, y, barW, barH);
    }
    ctx.fill();

    // Value label above bar
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${val}m`, x + barW / 2, y - 6);

    // X-Axis label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    let shortLabel = label.length > 14 ? label.substring(0, 12) + '..' : label;
    ctx.fillText(shortLabel, x + barW / 2, height - 12);
  });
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
        if (data.stats) {
          currentStats = data.stats;
          updateStatsUI(data.stats);
        }
      } else if (data.type === 'update_blocked_apps') {
        updateBlockedAppsUI(data.blocked_apps);
      } else if (data.type === 'update_stats') {
        currentStats = data.stats || {};
        updateStatsUI(currentStats);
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
  stats = stats || {};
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

  // Render Native Offline Bar Chart (Top 5 Apps)
  const top5 = sorted.slice(0, 5);
  const labels = top5.map(item => item[0]);
  const mins = top5.map(item => Math.max(1, Math.round(item[1] / 60)));
  renderNativeChart(labels, mins);
}
