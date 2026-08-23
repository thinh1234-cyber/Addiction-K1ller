// ADDICTION K1LLER DESKTOP - Frontend Application Logic & C++ IPC Bridge
let currentLang = 'vi';
let currentStats = {};
let weekOffset = 0; // 0 = current week, -1 = last week
let currentRange = 'today'; // 'today' or 'week'

// Chart Hit-Testing State for Interactive Hover Tooltips
let weeklyHitPoints = [];
let barHitBoxes = [];
let donutHitSlices = [];

const translations = {
  vi: {
    appTitle: 'Addiction K1ller',
    appSubtitle: 'Cài đặt & Biểu đồ thống kê thời gian Desktop',
    tabAnalytics: '📊 Thống Kê Thời Gian',
    tabPerformance: '⚡ Hiệu Suất',
    tabConfig: '⚙️ Cấu Hình',
    weeklyTitle: '📅 Tổng Thời Gian Sử Dụng Cả Tuần',
    top5Title: '📈 Top 5 Webs & Apps Truy Cập Nhiều Nhất',
    donutTitle: '🍩 Tỷ Lệ Sử Dụng Tất Cả Webs & Apps',
    metric1Title: 'Tổng thời gian (Hôm nay)',
    metric2Title: 'Số phần mềm & Webs đã mở',
    metric3Title: 'Trang / App dùng nhiều nhất',
    tableTitle: '📋 Danh Sách Chi Tiết Thời Gian Theo Root Domain / App',
    thAppName: 'Tên Trang Web / Phần Mềm',
    thAppTime: 'Thời Gian Sử Dụng',
    thAppPercent: 'Tỷ Lệ Percent',
    perfTitle: '📊 Chỉ Số Phân Tích Hiệu Suất Tập Trung',
    focusScore: 'Điểm Tập Trung',
    focusSub: 'Đạt mức tập trung xuất sắc!',
    distractTime: 'Thời Gian Xao Nhãng',
    distractSub: 'Ứng dụng giải trí & game',
    heatmapTitle: '🔥 Biểu Đồ Mật Độ Sử Dụng 24 Giờ Trong Ngày',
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
    appTitle: 'Addiction K1ller',
    appSubtitle: 'Desktop Native Focus & Time Analytics',
    tabAnalytics: '📊 Time Analytics',
    tabPerformance: '⚡ Performance',
    tabConfig: '⚙️ Configuration',
    weeklyTitle: '📅 Total Weekly Device Usage',
    top5Title: '📈 Top 5 Most Used Webs & Apps',
    donutTitle: '🍩 Usage Ratio All Webs & Apps',
    metric1Title: 'Total Time (Today)',
    metric2Title: 'Monitored Apps & Webs',
    metric3Title: 'Top Active App',
    tableTitle: '📋 Detailed Root Domain / App Breakdown',
    thAppName: 'Web Domain / Application',
    thAppTime: 'Duration',
    thAppPercent: 'Percentage Ratio',
    perfTitle: '📊 Focus Performance Analytics',
    focusScore: 'Focus Score',
    focusSub: 'Excellent focus level achieved!',
    distractTime: 'Distraction Duration',
    distractSub: 'Entertainment & game apps',
    heatmapTitle: '🔥 24-Hour Usage Density Heatmap',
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

const elementMap = {
  appTitle: 'txt-app-title',
  appSubtitle: 'txt-app-subtitle',
  tabAnalytics: 'tab-btn-analytics',
  tabPerformance: 'tab-btn-performance',
  tabConfig: 'tab-btn-config',
  weeklyTitle: 'lbl-weekly-title',
  top5Title: 'lbl-top5-title',
  donutTitle: 'lbl-donut-title',
  metric1Title: 'lbl-metric1-title',
  metric2Title: 'lbl-metric2-title',
  metric3Title: 'lbl-metric3-title',
  tableTitle: 'lbl-table-title',
  thAppName: 'th-app-name',
  thAppTime: 'th-app-time',
  thAppPercent: 'th-app-percent',
  perfTitle: 'lbl-perf-title',
  focusScore: 'lbl-focus-score',
  focusSub: 'lbl-focus-sub',
  distractTime: 'lbl-distract-time',
  distractSub: 'lbl-distract-sub',
  heatmapTitle: 'lbl-heatmap-title',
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
  setupWeekNavigation();
  setupIPCListeners();
  setupChartHoverTooltips();
  updateStatsUI(currentStats);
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

      if (target === 'analytics' || target === 'performance') {
        updateStatsUI(currentStats);
      }
    });
  });
}

// Setup Week Navigation & Range Filters
function setupWeekNavigation() {
  const prevBtn = document.getElementById('prev-week-btn');
  const nextBtn = document.getElementById('next-week-btn');

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      weekOffset--;
      updateWeekLabel();
      updateStatsUI(currentStats);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (weekOffset < 0) {
        weekOffset++;
        updateWeekLabel();
        updateStatsUI(currentStats);
      }
    });
  }

  // Today / Week Filter Buttons
  const btnToday = document.getElementById('btn-range-today');
  const btnWeek = document.getElementById('btn-range-week');

  if (btnToday) {
    btnToday.addEventListener('click', () => {
      currentRange = 'today';
      btnToday.classList.add('active');
      if (btnWeek) btnWeek.classList.remove('active');
      updateStatsUI(currentStats);
    });
  }

  if (btnWeek) {
    btnWeek.addEventListener('click', () => {
      currentRange = 'week';
      btnWeek.classList.add('active');
      if (btnToday) btnToday.classList.remove('active');
      updateStatsUI(currentStats);
    });
  }

  updateWeekLabel();
}

function updateWeekLabel() {
  const labelEl = document.getElementById('current-week-label');
  const nextBtn = document.getElementById('next-week-btn');

  if (nextBtn) nextBtn.disabled = (weekOffset >= 0);

  if (weekOffset === 0) {
    const d = new Date();
    const day = d.getDay();
    const diffToMonday = (day === 0 ? -6 : 1 - day);
    const monday = new Date(d);
    monday.setDate(d.getDate() + diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const formatShort = (dt) => `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
    if (labelEl) labelEl.innerText = `Tuần này (${formatShort(monday)} - ${formatShort(sunday)})`;
  } else {
    if (labelEl) labelEl.innerText = `Tuần ${Math.abs(weekOffset)} trước`;
  }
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

// -----------------------------------------------------------------------------
// STANDALONE NATIVE CANVAS CHARTS WITH HIT-TESTING
// -----------------------------------------------------------------------------

// 1. Weekly Line Chart
function renderWeeklyLineChart(dailyData) {
  const canvas = document.getElementById('weekly-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const width = canvas.parentElement.clientWidth || 600;
  const height = 180;
  canvas.width = width * 2;
  canvas.height = height * 2;
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';

  ctx.scale(2, 2);
  ctx.clearRect(0, 0, width, height);

  const days = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];
  const values = dailyData && dailyData.length === 7 ? dailyData : [120, 240, 310, 180, 90, 220, 15];

  const paddingTop = 30;
  const paddingBottom = 30;
  const paddingLeft = 40;
  const paddingRight = 40;

  const chartW = width - paddingLeft - paddingRight;
  const chartH = height - paddingTop - paddingBottom;
  const maxVal = Math.max(...values, 60);

  weeklyHitPoints = values.map((val, i) => {
    const x = paddingLeft + (i / (days.length - 1)) * chartW;
    const y = height - paddingBottom - (val / maxVal) * chartH;
    return { x, y, day: days[i], val };
  });

  const accentColor = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#38bdf8';

  // Area Fill
  const grad = ctx.createLinearGradient(0, paddingTop, 0, height - paddingBottom);
  grad.addColorStop(0, accentColor + '40');
  grad.addColorStop(1, accentColor + '00');

  ctx.beginPath();
  ctx.moveTo(weeklyHitPoints[0].x, height - paddingBottom);
  weeklyHitPoints.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(weeklyHitPoints[weeklyHitPoints.length - 1].x, height - paddingBottom);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line Stroke
  ctx.beginPath();
  ctx.moveTo(weeklyHitPoints[0].x, weeklyHitPoints[0].y);
  weeklyHitPoints.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Nodes & Labels
  weeklyHitPoints.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    const h = Math.floor(p.val / 60);
    const m = p.val % 60;
    const timeStr = h > 0 ? `${h}h${m}m` : `${m}m`;

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(timeStr, p.x, p.y - 10);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i], p.x, height - 10);
  });
}

// 2. Top 5 Bar Chart
function renderNativeBarChart(labels, dataValues) {
  const canvas = document.getElementById('usage-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const width = canvas.parentElement.clientWidth || 300;
  const height = 200;
  canvas.width = width * 2;
  canvas.height = height * 2;
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';

  ctx.scale(2, 2);
  ctx.clearRect(0, 0, width, height);

  barHitBoxes = [];

  if (!labels || labels.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Đang ghi nhận dữ liệu...', width / 2, height / 2);
    return;
  }

  const paddingTop = 25;
  const paddingBottom = 35;
  const paddingLeft = 20;
  const paddingRight = 20;

  const chartW = width - paddingLeft - paddingRight;
  const chartH = height - paddingTop - paddingBottom;

  const maxVal = Math.max(...dataValues, 1);
  const barCount = labels.length;
  const gap = 12;
  const barW = Math.max(16, (chartW - (barCount - 1) * gap) / barCount);

  const colors = ['#ec4899', '#38bdf8', '#34d399', '#f59e0b', '#c084fc'];

  labels.forEach((label, i) => {
    const val = dataValues[i] || 0;
    const barH = Math.max(4, (val / maxVal) * chartH);
    const x = paddingLeft + i * (barW + gap);
    const y = height - paddingBottom - barH;

    barHitBoxes.push({ x, y, w: barW, h: barH, label, val });

    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]);
    } else {
      ctx.rect(x, y, barW, barH);
    }
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${val}m`, x + barW / 2, y - 6);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    let shortLabel = label.length > 10 ? label.substring(0, 8) + '..' : label;
    ctx.fillText(shortLabel, x + barW / 2, height - 10);
  });
}

// 3. Doughnut Chart
function renderDonutChart(totalMinutes, sortedPairs) {
  const canvas = document.getElementById('donut-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const width = canvas.parentElement.clientWidth || 300;
  const height = 200;
  canvas.width = width * 2;
  canvas.height = height * 2;
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';

  ctx.scale(2, 2);
  ctx.clearRect(0, 0, width, height);

  donutHitSlices = [];

  const cx = width / 2;
  const cy = height / 2;
  const outerR = 70;
  const innerR = 48;

  const colors = ['#ec4899', '#38bdf8', '#34d399', '#f59e0b', '#c084fc', '#fb7185', '#61afef'];

  let startAngle = -Math.PI / 2;

  if (totalMinutes === 0 || sortedPairs.length === 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('0 phút', cx, cy + 5);
    return;
  }

  sortedPairs.forEach(([app, sec], i) => {
    const mins = Math.max(1, Math.round(sec / 60));
    const sliceAngle = (mins / Math.max(1, totalMinutes)) * Math.PI * 2;
    const endAngle = startAngle + sliceAngle;
    const pct = Math.round((sec / (totalMinutes * 60 || 1)) * 100);

    donutHitSlices.push({
      cx, cy, innerR, outerR, startAngle, endAngle, app, mins, pct
    });

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, startAngle, endAngle);
    ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();

    startAngle = endAngle;
  });

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${totalMinutes} phút`, cx, cy + 5);
}

// -----------------------------------------------------------------------------
// INTERACTIVE HOVER TOOLTIP HANDLERS
// -----------------------------------------------------------------------------
function setupChartHoverTooltips() {
  const tooltip = document.getElementById('chart-tooltip');

  function showTooltip(x, y, html) {
    if (!tooltip) return;
    tooltip.innerHTML = html;
    tooltip.style.display = 'block';
    tooltip.style.left = (x + 12) + 'px';
    tooltip.style.top = (y - 12) + 'px';
  }

  function hideTooltip() {
    if (tooltip) tooltip.style.display = 'none';
  }

  // 1. Weekly Line Chart Hover
  const weeklyCanvas = document.getElementById('weekly-chart');
  if (weeklyCanvas) {
    weeklyCanvas.addEventListener('mousemove', (e) => {
      const rect = weeklyCanvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      let hit = weeklyHitPoints.find(p => {
        const dx = mouseX - p.x;
        const dy = mouseY - p.y;
        return (dx * dx + dy * dy) <= 150; // 12px radius
      });

      if (hit) {
        const h = Math.floor(hit.val / 60);
        const m = hit.val % 60;
        const durationStr = h > 0 ? `${h}h ${m}m` : `${m}m`;
        showTooltip(e.clientX, e.clientY, `📅 <strong>${hit.day}</strong><br>⏱️ Thời gian: <strong>${durationStr}</strong>`);
      } else {
        hideTooltip();
      }
    });

    weeklyCanvas.addEventListener('mouseleave', hideTooltip);
  }

  // 2. Top 5 Bar Chart Hover
  const barCanvas = document.getElementById('usage-chart');
  if (barCanvas) {
    barCanvas.addEventListener('mousemove', (e) => {
      const rect = barCanvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      let hit = barHitBoxes.find(b => mouseX >= b.x && mouseX <= b.x + b.w && mouseY >= b.y && mouseY <= b.y + b.h);

      if (hit) {
        showTooltip(e.clientX, e.clientY, `💻 <strong>${hit.label}</strong><br>⏱️ Sử dụng: <strong>${hit.val} phút</strong>`);
      } else {
        hideTooltip();
      }
    });

    barCanvas.addEventListener('mouseleave', hideTooltip);
  }

  // 3. Donut Chart Hover
  const donutCanvas = document.getElementById('donut-chart');
  if (donutCanvas) {
    donutCanvas.addEventListener('mousemove', (e) => {
      const rect = donutCanvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      let hit = donutHitSlices.find(s => {
        const dx = mouseX - s.cx;
        const dy = mouseY - s.cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < s.innerR || dist > s.outerR) return false;

        let angle = Math.atan2(dy, dx);
        let start = s.startAngle;
        let end = s.endAngle;

        return angle >= start && angle <= end;
      });

      if (hit) {
        showTooltip(e.clientX, e.clientY, `🌐 <strong>${hit.app}</strong><br>⏱️ ${hit.mins} phút (<strong>${hit.pct}%</strong> tổng thời gian)`);
      } else {
        hideTooltip();
      }
    });

    donutCanvas.addEventListener('mouseleave', hideTooltip);
  }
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

// Update UI with Stats, Charts & Percentage Progress Bar Table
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
  if (elAppCount) elAppCount.innerText = `${appCount} items`;
  if (elTopApp) elTopApp.innerText = topApp;

  // 1. Render Table with Percentage Progress Bars
  const tbody = document.getElementById('app-usage-table-body');
  if (tbody) {
    if (sorted.length === 0) {
      tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; color:var(--text-muted);">Đang ghi nhận dữ liệu sử dụng...</td></tr>`;
    } else {
      tbody.innerHTML = sorted.map(([app, sec]) => {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        const duration = m > 0 ? `${m}m ${s}s` : `${s}s`;
        const pct = totalSec > 0 ? Math.round((sec / totalSec) * 100) : 0;

        return `
          <tr>
            <td><strong>${app}</strong></td>
            <td>${duration}</td>
            <td>
              <div class="percent-cell">
                <div class="percent-bar-container">
                  <div class="percent-bar-fill" style="width: ${pct}%;"></div>
                </div>
                <span class="percent-badge">${pct}%</span>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }
  }

  // 2. Render Charts
  const top5 = sorted.slice(0, 5);
  const labels = top5.map(item => item[0]);
  const mins = top5.map(item => Math.max(1, Math.round(item[1] / 60)));

  renderWeeklyLineChart([120, 240, 310, 180, 90, 220, Math.max(1, totalMins)]);
  renderNativeBarChart(labels, mins);
  renderDonutChart(totalMins, sorted);
}
