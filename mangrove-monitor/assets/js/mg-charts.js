/* ==========================================================================
   Mangrove Monitor — interactive SVG charts
   No charting library: one line/area chart renderer with hover and keyboard
   readouts, plus a data table so the same values are available to everyone.
   ========================================================================== */
(function (global) {
  'use strict';

  var MG = (global.MG = global.MG || {});
  var fmt = MG.fmt;

  var counter = 0;

  function niceStep(raw) {
    if (!isFinite(raw) || raw <= 0) return 1;
    var power = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var n = raw / power;
    var m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
    return m * power;
  }

  function scaleFor(values, unit, targetValue) {
    var lo = Math.min.apply(null, values);
    var hi = Math.max.apply(null, values);
    if (lo === hi) {
      lo = lo - 1;
      hi = hi + 1;
    }

    /* Pad the data range, then keep the target line inside the plot. */
    var pad = Math.max(unit === '%' ? 1.5 : 1, (hi - lo) * 0.25);
    var low = lo - pad;
    var high = hi + pad;
    if (isFinite(targetValue)) {
      low = Math.min(low, targetValue);
      high = Math.max(high, targetValue);
    }

    var span = high - low;
    var step = unit === '%'
      ? (span > 24 ? 10 : span > 9 ? 5 : 2)
      : niceStep(span / 4);
    var min = Math.max(0, Math.floor(low / step) * step);
    var max = Math.ceil(high / step) * step;
    if (unit === '%') max = Math.min(100, max);

    /* Leave a little air above a target that sits at the very top. */
    if (isFinite(targetValue) && targetValue >= max - 0.001) {
      max = Math.min(100, max + step);
    }
    if (max <= min) max = min + step;
    return { min: min, max: max, step: step };
  }

  function valueText(value, unit) {
    return unit === '%' ? fmt.fmtNumber(value, 1) + '%' : fmt.fmtNumber(value);
  }

  /* Axis labels stay whole numbers so long percentage scales stay readable. */
  function axisText(value, unit) {
    return unit === '%' ? fmt.fmtNumber(value) + '%' : fmt.fmtNumber(value);
  }

  function render(host, options) {
    if (!host) return null;
    var opts = options || {};
    var points = (opts.points || []).filter(function (point) {
      return isFinite(point.value);
    });

    host.innerHTML = '';
    host.classList.add('chart-host');

    if (!points.length) {
      host.innerHTML = '<p class="chart-empty">No sample data matches these filters. Widen the date range or clear a filter.</p>';
      return null;
    }

    var unit = opts.unit || '';
    var targetValue = opts.target && isFinite(opts.target.value) ? opts.target.value : null;

    /* Match the viewBox to the rendered width so labels keep their CSS size
       instead of shrinking with the plot on phones. */
    var W = Math.max(300, Math.round(host.clientWidth || 720));
    var compact = W < 520;
    var H = compact
      ? Math.round(Math.max(210, Math.min(272, W * 0.66)))
      : Math.round(Math.max(248, Math.min(340, W * 0.42)));
    var PAD = compact
      ? { top: 16, right: 12, bottom: 38, left: 52 }
      : { top: 22, right: 26, bottom: 46, left: 68 };

    var scale = scaleFor(points.map(function (p) { return p.value; }), unit, targetValue);
    var plotW = W - PAD.left - PAD.right;
    var plotH = H - PAD.top - PAD.bottom;
    var baseY = PAD.top + plotH;
    var chartId = 'chart-' + ++counter;
    var gradientId = chartId + '-fill';

    var stepX = points.length > 1 ? plotW / (points.length - 1) : 0;
    var coords = points.map(function (point, index) {
      var x = points.length > 1 ? PAD.left + index * stepX : PAD.left + plotW / 2;
      var y = baseY - ((point.value - scale.min) / (scale.max - scale.min)) * plotH;
      return { x: x, y: y, point: point, index: index };
    });

    var linePath = coords.map(function (c, i) {
      return (i === 0 ? 'M' : 'L') + c.x.toFixed(1) + ' ' + c.y.toFixed(1);
    }).join(' ');

    var areaPath = '';
    if (opts.area !== false && coords.length > 1) {
      areaPath = linePath +
        ' L' + coords[coords.length - 1].x.toFixed(1) + ' ' + baseY +
        ' L' + coords[0].x.toFixed(1) + ' ' + baseY + ' Z';
    }

    /* Grid + y axis labels */
    var grid = '';
    var ticks = [];
    for (var value = scale.min; value <= scale.max + 0.001; value += scale.step) {
      ticks.push(Math.round(value * 100) / 100);
    }
    ticks.forEach(function (tick) {
      var y = baseY - ((tick - scale.min) / (scale.max - scale.min)) * plotH;
      grid += '<line class="chart-gridline" x1="' + PAD.left + '" y1="' + y.toFixed(1) + '" x2="' +
        (W - PAD.right) + '" y2="' + y.toFixed(1) + '"/>';
      grid += '<text class="chart-tick" x="' + (PAD.left - 12) + '" y="' + (y + 4).toFixed(1) +
        '" text-anchor="end">' + fmt.escapeHtml(axisText(tick, unit)) + '</text>';
    });

    /* X axis labels */
    var xLabels = coords.map(function (c) {
      return '<text class="chart-tick" x="' + c.x.toFixed(1) + '" y="' + (baseY + 26) +
        '" text-anchor="middle">' + fmt.escapeHtml(c.point.label) + '</text>';
    }).join('');

    /* Target reference line */
    var target = '';
    if (opts.target && isFinite(opts.target.value)) {
      var ty = baseY - ((opts.target.value - scale.min) / (scale.max - scale.min)) * plotH;
      if (ty > PAD.top && ty < baseY) {
        target =
          '<line class="chart-target" x1="' + PAD.left + '" y1="' + ty.toFixed(1) + '" x2="' +
            (W - PAD.right) + '" y2="' + ty.toFixed(1) + '"/>' +
          '<text class="chart-target-label" x="' + (W - PAD.right) + '" y="' + (ty - 8).toFixed(1) +
            '" text-anchor="end">' + fmt.escapeHtml(opts.target.label || 'Target') + '</text>';
      }
    }

    /* Markers */
    var markers = coords.map(function (c) {
      var readout = c.point.label + ': ' + valueText(c.point.value, unit) + (opts.suffix ? ' ' + opts.suffix : '');
      return '<g class="chart-point" data-index="' + c.index + '">' +
        '<circle class="chart-hit" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="18"/>' +
        '<circle class="chart-dot" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="5" ' +
          'tabindex="0" role="img" aria-label="' + fmt.escapeHtml(readout) + '"/>' +
      '</g>';
    }).join('');

    var summaryLabel = opts.summary || (opts.label || 'Chart') + ' from sample data';

    var svgNs = 'http://www.w3.org/2000/svg';
    var holder = document.createElement('div');
    holder.className = 'chart-figure';

    var svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('class', 'chart-svg');
    svg.setAttribute('role', 'group');
    svg.setAttribute('aria-label', summaryLabel);
    svg.innerHTML =
      '<defs>' +
        '<linearGradient id="' + gradientId + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + opts.color + '" stop-opacity="0.28"/>' +
          '<stop offset="100%" stop-color="' + opts.color + '" stop-opacity="0.02"/>' +
        '</linearGradient>' +
      '</defs>' +
      grid +
      target +
      '<line class="chart-axis" x1="' + PAD.left + '" y1="' + baseY + '" x2="' + (W - PAD.right) + '" y2="' + baseY + '"/>' +
      xLabels +
      (areaPath ? '<path class="chart-area" d="' + areaPath + '" fill="url(#' + gradientId + ')"/>' : '') +
      '<path class="chart-line" d="' + linePath + '" stroke="' + opts.color + '"/>' +
      '<line class="chart-crosshair" y1="' + PAD.top + '" y2="' + baseY + '" x1="0" x2="0" hidden/>' +
      markers;

    var tip = document.createElement('div');
    tip.className = 'chart-tip';
    tip.hidden = true;
    tip.setAttribute('aria-hidden', 'true');

    holder.appendChild(svg);
    holder.appendChild(tip);
    host.appendChild(holder);

    var crosshair = svg.querySelector('.chart-crosshair');
    var hostBox = null;

    function showTip(index) {
      var c = coords[index];
      if (!c) return;
      tip.innerHTML =
        '<strong>' + fmt.escapeHtml(c.point.label) + '</strong>' +
        '<span>' + fmt.escapeHtml(valueText(c.point.value, unit)) +
          (opts.suffix ? ' ' + fmt.escapeHtml(opts.suffix) : '') + '</span>' +
        (c.point.note ? '<span>' + fmt.escapeHtml(c.point.note) + '</span>' : '');
      tip.hidden = false;

      hostBox = holder.getBoundingClientRect();
      var svgBox = svg.getBoundingClientRect();
      var xPx = svgBox.left - hostBox.left + (c.x / W) * svgBox.width;
      var yPx = svgBox.top - hostBox.top + (c.y / H) * svgBox.height;
      tip.style.left = Math.round(xPx) + 'px';
      tip.style.top = Math.round(yPx - 10) + 'px';
      tip.setAttribute('data-align', xPx > hostBox.width * 0.66 ? 'end' : xPx < hostBox.width * 0.34 ? 'start' : 'center');

      crosshair.setAttribute('x1', c.x.toFixed(1));
      crosshair.setAttribute('x2', c.x.toFixed(1));
      crosshair.removeAttribute('hidden');

      MG.ui.$all('.chart-point', svg).forEach(function (group) {
        group.classList.toggle('is-active', Number(group.getAttribute('data-index')) === index);
      });
    }

    function hideTip() {
      tip.hidden = true;
      crosshair.setAttribute('hidden', '');
      MG.ui.$all('.chart-point', svg).forEach(function (group) {
        group.classList.remove('is-active');
      });
    }

    MG.ui.$all('.chart-point', svg).forEach(function (group) {
      var index = Number(group.getAttribute('data-index'));
      var dot = group.querySelector('.chart-dot');

      group.addEventListener('pointerenter', function () {
        showTip(index);
      });
      group.addEventListener('pointerleave', hideTip);
      dot.addEventListener('focus', function () {
        showTip(index);
      });
      dot.addEventListener('blur', hideTip);
      dot.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index + 1;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index - 1;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = coords.length - 1;
        if (next === null) return;
        next = Math.max(0, Math.min(coords.length - 1, next));
        event.preventDefault();
        var target = svg.querySelector('.chart-point[data-index="' + next + '"] .chart-dot');
        if (target) target.focus();
      });
    });

    /* Data table — the accessible equivalent of the chart. */
    var rows = coords.map(function (c) {
      return '<tr><th scope="row">' + fmt.escapeHtml(c.point.label) + '</th><td>' +
        fmt.escapeHtml(valueText(c.point.value, unit)) + (opts.suffix ? ' ' + fmt.escapeHtml(opts.suffix) : '') +
        '</td></tr>';
    }).join('');

    var table = document.createElement('details');
    table.className = 'chart-data';
    table.innerHTML =
      '<summary>View data table</summary>' +
      '<div class="chart-table-wrap">' +
        '<table>' +
          '<caption>' + fmt.escapeHtml(opts.label || 'Sample values') + ' (sample data)</caption>' +
          '<thead><tr><th scope="col">Year</th><th scope="col">' +
            fmt.escapeHtml(opts.columnLabel || 'Value') + '</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
      '</div>';
    host.appendChild(table);

    return { showTip: showTip, hideTip: hideTip };
  }

  MG.charts = { render: render };
})(window);
