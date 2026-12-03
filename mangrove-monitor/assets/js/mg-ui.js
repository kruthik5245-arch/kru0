/* ==========================================================================
   Mangrove Monitor — shared UI layer
   Icons, page chrome, toasts, storage warning and the site/report fragments
   that both the dashboard and the project page reuse.
   ========================================================================== */
(function (global) {
  'use strict';

  var MG = (global.MG = global.MG || {});
  var data = MG.data;
  var fmt = MG.fmt;

  /* ---------------------------------------------------------------- icons */

  var PATHS = {
    leaf: '<path d="M4 20c0-8 5-13 16-13 0 10-6 14-11 14a5 5 0 0 1-5-5Z"/><path d="M9 15c2-3 4.5-5 8-6.5"/>',
    wave: '<path d="M3 9c2.2 0 2.2-2 4.4-2S9.6 9 11.8 9s2.2-2 4.4-2 2.2 2 4.4 2"/><path d="M3 14c2.2 0 2.2-2 4.4-2s2.2 2 4.4 2 2.2-2 4.4-2 2.2 2 4.4 2"/><path d="M3 19c2.2 0 2.2-2 4.4-2s2.2 2 4.4 2 2.2-2 4.4-2 2.2 2 4.4 2"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16.5 9 5 9-5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    check: '<path d="m4 12.5 5 5L20 6.5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.5 2.5L16 9.5"/>',
    alert: '<path d="M10.3 4.3 2.6 17.6A1.6 1.6 0 0 0 4 20h16a1.6 1.6 0 0 0 1.4-2.4L13.7 4.3a1.6 1.6 0 0 0-2.8 0Z"/><path d="M12 9v4M12 16.5v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.6"/>',
    camera: '<path d="M3 8h3l1.8-2.5h8.4L18 8h3v11H3Z"/><circle cx="12" cy="13" r="3.4"/>',
    chart: '<path d="M4 20V6M4 20h16"/><path d="M8 17v-5M12.5 17V8M17 17v-7"/>',
    users: '<path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="7" r="3.5"/><path d="M21 20v-1.5a4 4 0 0 0-3-3.85"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    pulse: '<path d="M3 12h4l2.5-6 4 13 2.5-7h5"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8Z"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4h-4"/>'
  };

  function icon(name, className) {
    var body = PATHS[name] || PATHS.info;
    return (
      '<svg class="' + (className || '') + '" width="1em" height="1em" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true" focusable="false">' + body + '</svg>'
    );
  }

  var LOGO_SVG =
    '<svg viewBox="0 0 44 44" width="38" height="38" aria-hidden="true" focusable="false">' +
    '<rect width="44" height="44" rx="12" fill="#0c3a33"/>' +
    '<path d="M7 30c3 0 3-2.6 6-2.6S16 30 19 30s3-2.6 6-2.6S28 30 31 30s3-2.6 6-2.6" fill="none" stroke="#8fd3c1" stroke-width="2" stroke-linecap="round" opacity="0.9"/>' +
    '<path d="M22 30V15" stroke="#dff3ea" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M22 18c-4 0-7-2.4-8-6 4 0 7 2 8 6Z" fill="#4fae7f"/>' +
    '<path d="M22 22c4 0 7-2.4 8-6-4 0-7 2-8 6Z" fill="#7fce9c"/>' +
    '<circle cx="22" cy="12.5" r="2.4" fill="#e9b949"/>' +
    '</svg>';

  /* --------------------------------------------------------------- helpers */

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  /* ---------------------------------------------------------------- toasts */

  function toastRegion() {
    var region = $('.toast-region');
    if (!region) {
      region = document.createElement('div');
      region.className = 'toast-region';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      region.setAttribute('aria-atomic', 'false');
      document.body.appendChild(region);
    }
    return region;
  }

  function toast(message, tone) {
    var el = document.createElement('div');
    el.className = 'toast toast--' + (tone || 'info');
    el.innerHTML = icon(tone === 'error' ? 'alert' : tone === 'success' ? 'checkCircle' : 'info') +
      '<span>' + fmt.escapeHtml(message) + '</span>';
    toastRegion().appendChild(el);
    var timer = setTimeout(remove, 5200);
    function remove() {
      clearTimeout(timer);
      el.setAttribute('data-leaving', 'true');
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 200);
    }
    el.addEventListener('click', remove);
    return el;
  }

  /* ------------------------------------------------------------ fragments */

  function meter(percent, label) {
    var value = Math.max(0, Math.min(100, Math.round(percent)));
    return (
      '<div class="meter" role="img" aria-label="' + fmt.escapeHtml(label || value + ' percent complete') + '">' +
        '<span class="meter-fill" style="width:' + value + '%"></span>' +
      '</div>'
    );
  }

  /** Newest sample or user-entered report for the site. */
  function siteSnapshot(site) {
    var series = data.seriesFor(site);
    var latestPoint = series[series.length - 1];
    var report = data.latestReport(site.id);
    return {
      site: site,
      project: site.projectId ? data.getProject(site.projectId) : null,
      coverHa: latestPoint.coverHa,
      survival: report ? report.survival : latestPoint.survival,
      report: report
    };
  }

  function siteDetailMarkup(site) {
    if (!site) {
      return (
        '<div class="detail-empty">' +
          '<p class="detail-kicker">No site selected</p>' +
          '<p>Choose a marker on the map or a site from the list to see its monitoring snapshot.</p>' +
        '</div>'
      );
    }
    var snap = siteSnapshot(site);
    var projectLine = snap.project
      ? '<span class="badge badge--project">' + icon('leaf') + ' ' + fmt.escapeHtml(snap.project.name) + '</span>'
      : '<span class="badge badge--plain">Monitoring only</span>';

    return (
      '<div class="detail-card">' +
        '<p class="detail-kicker">' + fmt.escapeHtml(site.region) + ' · sample site</p>' +
        '<h3>' + fmt.escapeHtml(site.name) + '</h3>' +
        '<p class="detail-badges">' + projectLine + '</p>' +
        '<dl class="detail-grid">' +
          '<div><dt>Area monitored</dt><dd>' + fmt.fmtNumber(site.areaHa) + ' ha</dd></div>' +
          '<div><dt>Latest survival</dt><dd>' + snap.survival + '%</dd></div>' +
          '<div><dt>Mangrove cover ' + data.CURRENT_YEAR + '</dt><dd>' + fmt.fmtNumber(snap.coverHa) + ' ha</dd></div>' +
          '<div><dt>Last visit</dt><dd>' + (snap.report ? fmt.fmtDate(snap.report.date) : 'No report yet') + '</dd></div>' +
        '</dl>' +
        '<p class="detail-note">' + fmt.escapeHtml(site.note) + '</p>' +
        '<div class="detail-actions">' +
          (snap.project
            ? '<a class="btn btn--secondary btn--sm" href="project.html?id=' + encodeURIComponent(snap.project.id) + '">Open project</a>'
            : '<a class="btn btn--secondary btn--sm" href="index.html?project=none">Monitoring sites</a>') +
          '<a class="btn btn--primary btn--sm" href="report.html?site=' + encodeURIComponent(site.id) + '">' +
            icon('plus') + ' Log a visit</a>' +
        '</div>' +
      '</div>'
    );
  }

  function reportMarkup(report) {
    var site = data.getSite(report.siteId);
    var title = site ? site.name : 'Unknown site';
    var place = site ? site.region : '';
    var chips = (report.observations || []).map(function (id) {
      return '<li class="chip">' + fmt.escapeHtml(data.observationLabel(id)) + '</li>';
    }).join('');

    return (
      '<article class="report">' +
        '<div class="report-top">' +
          '<div class="report-heading">' +
            '<h3>' +
              (site && site.projectId
                ? '<a href="project.html?id=' + encodeURIComponent(site.projectId) + '">' + fmt.escapeHtml(title) + '</a>'
                : fmt.escapeHtml(title)) +
            '</h3>' +
            '<p class="report-sub">' + fmt.escapeHtml(place) + ' · ' + fmt.fmtNumber(report.areaHa) + ' ha surveyed · ' +
              report.survival + '% survival</p>' +
          '</div>' +
          '<time class="report-date" datetime="' + fmt.escapeHtml(report.date) + '">' +
            fmt.fmtDate(report.date) + '</time>' +
        '</div>' +
        '<p class="report-notes">' + fmt.escapeHtml(report.notes) + '</p>' +
        (chips ? '<ul class="chip-list" aria-label="Observations">' + chips + '</ul>' : '') +
        '<p class="report-foot">Recorded by ' + fmt.escapeHtml(report.recorder || 'sample team') +
          ((report.photos || []).length
            ? ' · ' + report.photos.length + ' photo' + (report.photos.length === 1 ? '' : 's') + ' attached'
            : ' · no photos') +
        '</p>' +
      '</article>'
    );
  }

  function emptyMarkup(options) {
    var opts = options || {};
    return (
      '<div class="empty">' +
        '<span class="empty-icon">' + icon(opts.icon || 'leaf') + '</span>' +
        '<h3>' + fmt.escapeHtml(opts.title || 'Nothing to show') + '</h3>' +
        '<p>' + fmt.escapeHtml(opts.message || '') + '</p>' +
        (opts.action || '') +
      '</div>'
    );
  }

  /* ----------------------------------------------------------------- chrome */

  function initChrome() {
    $all('[data-brand-mark]').forEach(function (el) {
      el.innerHTML = LOGO_SVG;
    });
    $all('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });

    var nav = $('.site-nav');
    var toggle = $('.nav-toggle');
    if (nav) {
      var page = (global.location.pathname.split('/').pop() || 'index.html').split('?')[0];
      $all('a', nav).forEach(function (link) {
        if (link.getAttribute('href') === page) link.setAttribute('aria-current', 'page');
      });
      if (toggle) {
        toggle.addEventListener('click', function () {
          var open = nav.getAttribute('data-open') === 'true';
          nav.setAttribute('data-open', open ? 'false' : 'true');
          toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
        });
      }
    }

    if (!data.storageAvailable()) {
      var bar = document.createElement('div');
      bar.className = 'storage-banner';
      bar.setAttribute('role', 'alert');
      bar.innerHTML = '<div class="wrap">' + icon('alert') +
        '<p>This browser is blocking local storage. Reports you add will last until you close the tab — ' +
        'try a normal, non-private window to keep them.</p></div>';
      var header = $('.site-header');
      if (header && header.parentNode) header.parentNode.insertBefore(bar, header.nextSibling);
    }
  }

  MG.ui = {
    icon: icon,
    LOGO_SVG: LOGO_SVG,
    $: $,
    $all: $all,
    toast: toast,
    meter: meter,
    siteSnapshot: siteSnapshot,
    siteDetailMarkup: siteDetailMarkup,
    reportMarkup: reportMarkup,
    emptyMarkup: emptyMarkup,
    initChrome: initChrome
  };
})(window);
