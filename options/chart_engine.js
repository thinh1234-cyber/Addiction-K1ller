/* ==========================================================================
   ADDICTION K1LLER - Interactive Canvas Chart Engine
   High-DPI / Retina Crisp Rendering & Dynamic Theme Color Synchronization
   ========================================================================== */

const ChartEngine = {
  donutSliceRegistry: [],

  getLang() {
    return window.currentLang || 'vi';
  },

  // Format minutes into XXhXXm or XXm
  formatMinutesShort(mins) {
    if (!mins || mins <= 0) return '0m';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0) return `${h}h${m > 0 ? m + 'm' : ''}`;
    return `${m}m`;
  },

  // Helper to read design tokens directly from CSS variables on document.body
  getThemeTokens() {
    const cs = typeof window !== 'undefined' && window.getComputedStyle ? getComputedStyle(document.body) : null;
    const theme = (typeof document !== 'undefined' && document.body && document.body.getAttribute('data-theme')) || 'dark';
    const isLight = theme === 'light-white' || theme === 'cappuccino' || theme === 'pink';

    const defaultGrid = isLight ? 'rgba(71, 85, 105, 0.12)' : 'rgba(148, 163, 184, 0.15)';
    const defaultLabel = isLight ? '#475569' : '#94a3b8';
    const defaultText = isLight ? '#0f172a' : '#f8fafc';
    const defaultTooltipBg = isLight ? '#0f172a' : '#0b1120';
    const defaultTooltipText = '#ffffff';
    const defaultAccent = isLight ? (theme === 'cappuccino' ? '#8c5a3c' : (theme === 'pink' ? '#db2777' : '#4f46e5')) : '#38bdf8';

    const rawGrid = cs ? cs.getPropertyValue('--chart-grid').trim() : '';
    const rawLabel = cs ? cs.getPropertyValue('--chart-label').trim() : '';
    const rawText = cs ? cs.getPropertyValue('--chart-text').trim() : '';
    const rawTooltipBg = cs ? cs.getPropertyValue('--tooltip-bg').trim() : '';
    const rawTooltipText = cs ? cs.getPropertyValue('--tooltip-text').trim() : '';
    const rawAccent = cs ? cs.getPropertyValue('--accent').trim() : '';
    const rawCardBg = cs ? cs.getPropertyValue('--card-bg').trim() : '';

    return {
      isLight,
      grid: rawGrid || defaultGrid,
      label: rawLabel || defaultLabel,
      text: rawText || defaultText,
      tooltipBg: rawTooltipBg || defaultTooltipBg,
      tooltipText: rawTooltipText || defaultTooltipText,
      accent: rawAccent || defaultAccent,
      cardBg: rawCardBg || (isLight ? '#ffffff' : '#1e293b'),
      highlightRing: isLight ? '#0f172a' : '#ffffff',
      hoverBarOutline: isLight ? 'rgba(15, 23, 42, 0.4)' : 'rgba(255, 255, 255, 0.85)'
    };
  },

  // Setup HiDPI / Retina Canvas: scales by window.devicePixelRatio and applies ctx.setTransform
  setupCanvas(canvas, targetHeight = 240) {
    const parent = canvas.parentElement;
    let width = parent ? parent.clientWidth : (canvas.clientWidth || 600);
    if (!width || width < 100) width = 600;
    const height = targetHeight;
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    return { ctx, width, height, dpr };
  },

  // Helper to draw polished rounded floating tooltip badge
  drawTooltip(ctx, text, x, y, canvasWidth, canvasHeight, accentColor, tokens) {
    ctx.save();
    ctx.font = 'bold 11.5px system-ui, -apple-system, sans-serif';
    const textMetrics = ctx.measureText(text);
    const textWidth = textMetrics.width;
    const ttW = textWidth + 18;
    const ttH = 26;
    const ttX = Math.max(8, Math.min(canvasWidth - ttW - 8, x - ttW / 2));
    let ttY = y - ttH - 8;
    if (ttY < 6) {
      ttY = y + 12; // Flip below if too close to top edge
    }

    // Shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;

    // Background & border
    ctx.fillStyle = tokens.tooltipBg;
    ctx.strokeStyle = accentColor || tokens.accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(ttX, ttY, ttW, ttH, 6);
    ctx.fill();
    ctx.stroke();

    // Reset shadow before text rendering
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = tokens.tooltipText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, ttX + ttW / 2, ttY + ttH / 2 + 0.5);
    ctx.restore();
  },

  // --------------------------------------------------------------------------
  // 1. Bar Chart with Sleek Hover Glow & Accurate Time Tooltip (HiDPI Retina)
  // --------------------------------------------------------------------------
  renderBarChart(canvasId, labels, data, colors) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const { ctx, width, height, dpr } = this.setupCanvas(canvas, 240);

    let hoverIdx = -1;
    const lang = this.getLang();
    const minUnit = lang === 'en' ? ' mins' : ' phút';

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const tokens = this.getThemeTokens();

      if (!data || data.length === 0) {
        ctx.fillStyle = tokens.label;
        ctx.font = '13px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lang === 'en' ? 'No tracking data recorded' : 'Chưa có dữ liệu theo dõi thời gian', width / 2, height / 2);
        return;
      }

      const maxVal = Math.max(...data, 60);
      const paddingLeft = 60;
      const paddingBottom = 42;
      const chartW = width - paddingLeft - 20;
      const chartH = height - paddingBottom - 24;
      const barWidth = Math.min(36, Math.max(16, (chartW / (data.length || 1)) * 0.45));
      const stepX = chartW / (data.length || 1);

      // Draw Grid Lines & Y-axis labels
      ctx.strokeStyle = tokens.grid;
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = 20 + (chartH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(paddingLeft, y);
        ctx.lineTo(width - 20, y);
        ctx.stroke();

        const valLabel = Math.round((maxVal - (maxVal / 4) * i) / 60) + minUnit;
        ctx.fillStyle = tokens.label;
        ctx.font = '11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(valLabel, paddingLeft - 8, y);
      }

      // Draw Bars
      let hoveredBarInfo = null;

      data.forEach((valSec, i) => {
        const barH = Math.max(2, (valSec / maxVal) * chartH);
        const x = paddingLeft + i * stepX + (stepX - barWidth) / 2;
        const y = height - paddingBottom - barH;
        const isHovered = i === hoverIdx;

        const barColor = Array.isArray(colors) ? colors[i] || tokens.accent : colors || tokens.accent;

        ctx.save();
        if (isHovered) {
          ctx.shadowColor = barColor;
          ctx.shadowBlur = 10;
        }

        const grad = ctx.createLinearGradient(0, y, 0, height - paddingBottom);
        grad.addColorStop(0, barColor);
        grad.addColorStop(1, barColor + '40');

        ctx.fillStyle = grad;
        ctx.beginPath();
        const currentBarW = isHovered ? barWidth + 2 : barWidth;
        const currentX = isHovered ? x - 1 : x;
        const currentY = isHovered ? y - 2 : y;
        const currentBarH = isHovered ? barH + 2 : barH;

        ctx.roundRect(currentX, currentY, currentBarW, currentBarH, [6, 6, 0, 0]);
        ctx.fill();

        if (isHovered) {
          ctx.strokeStyle = tokens.hoverBarOutline;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          hoveredBarInfo = {
            label: labels[i] || '',
            valSec,
            x: currentX + currentBarW / 2,
            y: currentY,
            color: barColor
          };
        }

        ctx.restore();

        // X-axis label below bar
        ctx.fillStyle = isHovered ? tokens.accent : tokens.text;
        ctx.font = isHovered ? 'bold 11.5px system-ui, -apple-system, sans-serif' : '11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        const labelText = labels[i] || '';
        const shortLabel = labelText.length > 10 ? labelText.substring(0, 8) + '..' : labelText;
        ctx.fillText(shortLabel, x + barWidth / 2, height - paddingBottom + 18);
      });

      // Render Floating Tooltip on top of all bars to prevent overlapping
      if (hoveredBarInfo) {
        const formattedMins = ChartEngine.formatMinutesShort(Math.round(hoveredBarInfo.valSec / 60));
        const tooltipText = `${hoveredBarInfo.label}: ${formattedMins}`;
        ChartEngine.drawTooltip(ctx, tooltipText, hoveredBarInfo.x, hoveredBarInfo.y, width, height, hoveredBarInfo.color, tokens);
      }
    };

    draw();

    const paddingLeft = 60;
    const paddingBottom = 42;
    const chartW = width - paddingLeft - 20;
    const stepX = chartW / (data.length || 1);
    const barWidth = Math.min(36, Math.max(16, (chartW / (data.length || 1)) * 0.45));

    canvas.onmousemove = (evt) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = (evt.clientX - rect.left) * (width / (rect.width || width));
      const mouseY = (evt.clientY - rect.top) * (height / (rect.height || height));

      let foundIdx = -1;
      const chartH = height - paddingBottom - 24;
      const maxVal = Math.max(...data, 60);

      data.forEach((val, i) => {
        const barH = (val / maxVal) * chartH;
        const x = paddingLeft + i * stepX + (stepX - barWidth) / 2;
        const y = height - paddingBottom - barH;

        if (mouseX >= x - 4 && mouseX <= x + barWidth + 4 && mouseY >= y - 6 && mouseY <= height - paddingBottom + 6) {
          foundIdx = i;
        }
      });

      if (foundIdx !== hoverIdx) {
        hoverIdx = foundIdx;
        canvas.style.cursor = hoverIdx !== -1 ? 'pointer' : 'default';
        draw();
      }
    };

    canvas.onmouseleave = () => {
      if (hoverIdx !== -1) {
        hoverIdx = -1;
        canvas.style.cursor = 'default';
        draw();
      }
    };
  },

  // --------------------------------------------------------------------------
  // 2. Weekly Trend Chart with HiDPI Crisp Lines & Contrast Point Markers
  // --------------------------------------------------------------------------
  renderWeeklyTrendChart(canvasId, dayLabels, totalMinutesData, accentColor, maxDayIndex = 6, selectedDayIndex = null, onDayClickCallback = null) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const { ctx, width, height, dpr } = this.setupCanvas(canvas, 240);

    let hoverIdx = -1;

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const tokens = this.getThemeTokens();
      const resolvedAccent = accentColor || tokens.accent;

      if (!totalMinutesData || totalMinutesData.length === 0) return;

      const maxVal = Math.max(...totalMinutesData, 30);
      const paddingLeft = 52;
      const paddingTop = 36;
      const paddingBottom = 42;
      const chartW = width - paddingLeft - 24;
      const chartH = height - paddingBottom - paddingTop;
      const stepX = chartW / 6;

      // Grid Lines & Y-axis labels
      ctx.strokeStyle = tokens.grid;
      ctx.lineWidth = 1;
      for (let i = 0; i <= 3; i++) {
        const y = paddingTop + (chartH / 3) * i;
        ctx.beginPath();
        ctx.moveTo(paddingLeft, y);
        ctx.lineTo(width - 24, y);
        ctx.stroke();

        const valLabel = Math.round(maxVal - (maxVal / 3) * i) + 'm';
        ctx.fillStyle = tokens.label;
        ctx.font = '11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(valLabel, paddingLeft - 8, y);
      }

      const activeMaxIdx = Math.min(maxDayIndex, totalMinutesData.length - 1);

      // Trend Line
      ctx.beginPath();
      for (let i = 0; i <= activeMaxIdx; i++) {
        const val = totalMinutesData[i];
        const x = paddingLeft + i * stepX;
        const y = height - paddingBottom - (val / maxVal) * chartH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.strokeStyle = resolvedAccent;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Area Fill
      ctx.lineTo(paddingLeft + activeMaxIdx * stepX, height - paddingBottom);
      ctx.lineTo(paddingLeft, height - paddingBottom);
      ctx.closePath();
      const areaGrad = ctx.createLinearGradient(0, paddingTop, 0, height - paddingBottom);
      areaGrad.addColorStop(0, resolvedAccent ? resolvedAccent + '30' : 'rgba(56, 189, 248, 0.2)');
      areaGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = areaGrad;
      ctx.fill();

      let hoveredPointInfo = null;

      // Points & Dashed Guide Line
      dayLabels.forEach((label, i) => {
        const x = paddingLeft + i * stepX;
        const val = i <= activeMaxIdx ? totalMinutesData[i] : 0;
        const y = height - paddingBottom - (val / maxVal) * chartH;
        const isSelected = i === selectedDayIndex;
        const isHovered = i === hoverIdx;

        // Dashed Guide Line matched to exact Point Height (y)
        if ((isSelected || isHovered) && i <= activeMaxIdx) {
          ctx.beginPath();
          ctx.moveTo(x, height - paddingBottom);
          ctx.lineTo(x, y);
          ctx.strokeStyle = isHovered ? resolvedAccent : tokens.label;
          ctx.lineWidth = isHovered ? 1.8 : 1.2;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Day Label below chart
        ctx.fillStyle = (isSelected || isHovered) ? resolvedAccent : tokens.text;
        ctx.font = (isSelected || isHovered) ? 'bold 12px system-ui, -apple-system, sans-serif' : '11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(label, x, height - paddingBottom + 18);

        // Point rendering
        if (i <= activeMaxIdx) {
          ctx.save();
          if (isHovered || isSelected) {
            ctx.shadowColor = resolvedAccent;
            ctx.shadowBlur = 10;
          }

          if (isHovered) {
            // Outer ring
            ctx.beginPath();
            ctx.arc(x, y, 7.5, 0, Math.PI * 2);
            ctx.fillStyle = tokens.cardBg;
            ctx.fill();
            ctx.strokeStyle = resolvedAccent;
            ctx.lineWidth = 2;
            ctx.stroke();
            // Inner core
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fillStyle = resolvedAccent;
            ctx.fill();

            hoveredPointInfo = { label, val, x, y };
          } else if (isSelected) {
            ctx.beginPath();
            ctx.arc(x, y, 6.5, 0, Math.PI * 2);
            ctx.fillStyle = tokens.cardBg;
            ctx.fill();
            ctx.strokeStyle = resolvedAccent;
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x, y, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = resolvedAccent;
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fillStyle = resolvedAccent;
            ctx.fill();
          }
          ctx.restore();

          // Time text above point (sharp, high contrast in light-white)
          const timeText = ChartEngine.formatMinutesShort(val);
          ctx.fillStyle = (isSelected || isHovered) ? resolvedAccent : tokens.text;
          ctx.font = (isSelected || isHovered) ? 'bold 12px system-ui, -apple-system, sans-serif' : 'bold 11px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(timeText, x, y - 10);
        }
      });

      // Sleek Floating Tooltip when hovering a point
      if (hoveredPointInfo) {
        const ttText = `${hoveredPointInfo.label}: ${ChartEngine.formatMinutesShort(hoveredPointInfo.val)}`;
        ChartEngine.drawTooltip(ctx, ttText, hoveredPointInfo.x, hoveredPointInfo.y - 12, width, height, resolvedAccent, tokens);
      }
    };

    draw();

    const paddingLeft = 52;
    const chartW = width - paddingLeft - 24;
    const stepX = chartW / 6;
    const activeMaxIdx = Math.min(maxDayIndex, totalMinutesData.length - 1);

    canvas.onmousemove = (evt) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = (evt.clientX - rect.left) * (width / (rect.width || width));

      let foundIdx = -1;
      for (let i = 0; i <= activeMaxIdx; i++) {
        const ptX = paddingLeft + i * stepX;
        if (Math.abs(mouseX - ptX) < stepX / 2) {
          foundIdx = i;
          break;
        }
      }

      if (foundIdx !== hoverIdx) {
        hoverIdx = foundIdx;
        canvas.style.cursor = hoverIdx !== -1 ? 'pointer' : 'default';
        draw();
      }
    };

    canvas.onmouseleave = () => {
      if (hoverIdx !== -1) {
        hoverIdx = -1;
        canvas.style.cursor = 'default';
        draw();
      }
    };

    canvas.onclick = (evt) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = (evt.clientX - rect.left) * (width / (rect.width || width));

      let closestIdx = -1;
      let minDiff = Infinity;

      for (let i = 0; i <= activeMaxIdx; i++) {
        const ptX = paddingLeft + i * stepX;
        const diff = Math.abs(mouseX - ptX);
        if (diff < stepX / 2 && diff < minDiff) {
          minDiff = diff;
          closestIdx = i;
        }
      }

      if (closestIdx !== -1 && onDayClickCallback) {
        onDayClickCallback(closestIdx);
      }
    };
  },

  // --------------------------------------------------------------------------
  // 3. Donut Chart with HiDPI Rendering & High-Contrast Center Stats
  // --------------------------------------------------------------------------
  renderDonutChart(canvasId, labels, data, colors, onSliceClickCallback) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const { ctx, width, height, dpr } = this.setupCanvas(canvas, 240);

    let hoverIdx = -1;
    const lang = this.getLang();
    const minUnit = lang === 'en' ? ' mins' : ' phút';

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const tokens = this.getThemeTokens();

      this.donutSliceRegistry = [];
      const totalSec = data.reduce((a, b) => a + b, 0);

      if (totalSec <= 0) {
        ctx.fillStyle = tokens.label;
        ctx.font = '13px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lang === 'en' ? 'No Data' : 'Chưa có dữ liệu', width / 2, height / 2);
        return;
      }

      const cx = width / 2;
      const cy = height / 2;
      const baseRadius = Math.min(width, height) / 2 - 24;
      const innerRadius = baseRadius * 0.65;

      let startAngle = -Math.PI / 2;

      data.forEach((valSec, i) => {
        const sliceAngle = (valSec / totalSec) * (2 * Math.PI);
        const endAngle = startAngle + sliceAngle;
        const isHovered = i === hoverIdx;
        const currentRadius = isHovered ? baseRadius + 4 : baseRadius;

        const sliceColor = Array.isArray(colors) ? colors[i % colors.length] : tokens.accent;

        ctx.save();
        if (isHovered) {
          ctx.shadowColor = sliceColor;
          ctx.shadowBlur = 10;
        }

        ctx.beginPath();
        ctx.arc(cx, cy, currentRadius, startAngle, endAngle);
        ctx.arc(cx, cy, innerRadius, endAngle, startAngle, true);
        ctx.closePath();

        ctx.fillStyle = sliceColor;
        ctx.fill();

        if (isHovered) {
          ctx.strokeStyle = tokens.isLight ? '#ffffff' : 'rgba(255, 255, 255, 0.9)';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }

        ctx.restore();

        this.donutSliceRegistry.push({
          label: labels[i],
          valSec: valSec,
          formattedTime: ChartEngine.formatMinutesShort(Math.round(valSec / 60)),
          percent: Math.round((valSec / totalSec) * 100),
          startAngle,
          endAngle,
          color: sliceColor
        });

        startAngle = endAngle;
      });

      // Center Total Text with Subtitle (Sharp contrast in light-white)
      const totalMins = Math.round(totalSec / 60);
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = tokens.text;
      ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
      ctx.fillText(totalMins + minUnit, cx, cy - 3);

      ctx.fillStyle = tokens.label;
      ctx.font = '10.5px system-ui, -apple-system, sans-serif';
      ctx.fillText(lang === 'en' ? 'Total Time' : 'Tổng thời gian', cx, cy + 14);
      ctx.restore();

      // Tooltip for hovered slice
      if (hoverIdx !== -1 && this.donutSliceRegistry[hoverIdx]) {
        const hit = this.donutSliceRegistry[hoverIdx];
        const ttText = `${hit.label}: ${hit.formattedTime} (${hit.percent}%)`;
        ChartEngine.drawTooltip(ctx, ttText, cx, cy - baseRadius - 4, width, height, hit.color, tokens);
      }
    };

    draw();

    const cx = width / 2;
    const cy = height / 2;
    const baseRadius = Math.min(width, height) / 2 - 24;
    const innerRadius = baseRadius * 0.65;

    canvas.onmousemove = (evt) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = (evt.clientX - rect.left) * (width / (rect.width || width));
      const mouseY = (evt.clientY - rect.top) * (height / (rect.height || height));

      const dx = mouseX - cx;
      const dy = mouseY - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let foundIdx = -1;
      if (dist >= innerRadius && dist <= baseRadius + 6) {
        let angle = Math.atan2(dy, dx);
        if (angle < -Math.PI / 2) angle += 2 * Math.PI;

        foundIdx = this.donutSliceRegistry.findIndex(
          (slice) => angle >= slice.startAngle && angle <= slice.endAngle
        );
      }

      if (foundIdx !== hoverIdx) {
        hoverIdx = foundIdx;
        canvas.style.cursor = hoverIdx !== -1 ? 'pointer' : 'default';
        draw();
      }
    };

    canvas.onmouseleave = () => {
      if (hoverIdx !== -1) {
        hoverIdx = -1;
        canvas.style.cursor = 'default';
        draw();
      }
    };

    canvas.onclick = (evt) => {
      if (hoverIdx !== -1 && this.donutSliceRegistry[hoverIdx] && onSliceClickCallback) {
        onSliceClickCallback(this.donutSliceRegistry[hoverIdx]);
      }
    };
  },

  // --------------------------------------------------------------------------
  // 4. 24-Hour Usage Heatmap Chart (HiDPI Retina Bar Density)
  // --------------------------------------------------------------------------
  renderHourlyHeatmapChart(canvasId, hourlyMinutesData, accentColor) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const { ctx, width, height, dpr } = this.setupCanvas(canvas, 180);

    let hoverIdx = -1;
    const lang = this.getLang();
    const slotWord = lang === 'en' ? 'Slot' : 'Khung';

    const data = hourlyMinutesData || [0,0,0,0,0,0, 5,12,25,30,15,40, 20,35,45,28,10,18, 42,50,38,20,10,2];
    const maxMins = Math.max(...data, 15);
    const paddingLeft = 36;
    const paddingTop = 20;
    const paddingBottom = 35;
    const chartW = width - paddingLeft - 18;
    const chartH = height - paddingTop - paddingBottom;
    const colWidth = chartW / 24;

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const tokens = this.getThemeTokens();
      const resolvedAccent = accentColor || tokens.accent;

      let hoveredBarInfo = null;

      data.forEach((mins, h) => {
        const x = paddingLeft + h * colWidth + 2;
        const barW = Math.max(3, colWidth - 4);
        const intensity = mins / maxMins;
        const isHovered = h === hoverIdx;

        const barH = Math.max(4, intensity * chartH);
        const y = height - paddingBottom - barH;

        ctx.save();
        if (isHovered) {
          ctx.shadowColor = resolvedAccent;
          ctx.shadowBlur = 8;
        }

        ctx.fillStyle = mins > 0 ? resolvedAccent : tokens.grid;
        ctx.globalAlpha = isHovered ? 1.0 : (mins > 0 ? 0.35 + intensity * 0.65 : 0.25);
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]);
        ctx.fill();

        if (isHovered) {
          ctx.strokeStyle = tokens.hoverBarOutline;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          hoveredBarInfo = { h, mins, x: x + barW / 2, y };
        }

        ctx.restore();

        // Hour label every 3 hours
        if (h % 3 === 0) {
          ctx.fillStyle = isHovered ? resolvedAccent : tokens.label;
          ctx.font = isHovered ? 'bold 10.5px system-ui, -apple-system, sans-serif' : '10px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'alphabetic';
          ctx.fillText(`${h}h`, x + barW / 2, height - paddingBottom + 16);
        }
      });

      // Tooltip for hovered column
      if (hoveredBarInfo) {
        const ttText = `${slotWord} ${hoveredBarInfo.h}:00 - ${hoveredBarInfo.mins}m`;
        ChartEngine.drawTooltip(ctx, ttText, hoveredBarInfo.x, hoveredBarInfo.y, width, height, resolvedAccent, tokens);
      }
    };

    draw();

    canvas.onmousemove = (evt) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = (evt.clientX - rect.left) * (width / (rect.width || width));
      let foundIdx = -1;

      for (let h = 0; h < 24; h++) {
        const x = paddingLeft + h * colWidth;
        if (mouseX >= x && mouseX <= x + colWidth) {
          foundIdx = h;
          break;
        }
      }

      if (foundIdx !== hoverIdx) {
        hoverIdx = foundIdx;
        canvas.style.cursor = hoverIdx !== -1 ? 'pointer' : 'default';
        draw();
      }
    };

    canvas.onmouseleave = () => {
      if (hoverIdx !== -1) {
        hoverIdx = -1;
        canvas.style.cursor = 'default';
        draw();
      }
    };
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChartEngine;
}
