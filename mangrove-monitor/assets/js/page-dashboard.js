/* ==========================================================================
   Mangrove Monitor — dashboard page
   Wires the filter bar to the summary cards, schematic map, both charts and
   the recent-report feed. All values are sample data.
   ========================================================================== */
(function (global) {
  'use strict';

  var MG = global.MG;
  var data = MG.data;
  var fmt = MG.fmt;
  var ui = MG.ui;
  var $ = ui.$;
  var $all = ui.$all;

  var state = {
    filters: data.defaultFilters(),
    selectedSiteId: null
  };

  var mapController = null;

  /* ------------------------------------------------------------- filters */

  function buildFilterOptions() {
    var location = $('#f-location');
    var project = $('#f-project');

    location.innerHTML = '<option value="all">All locations</option>' +
      data.regions().map(function (region) {
        return '<option value="' + fmt.escapeHtml(region) + '">' + fmt.escapeHtml(region) + '</option>';
      }).join('');

    project.innerHTML = '<option value="all">All projects</option>' +
      data.listProjects().map(function (p) {
        return '<option value="' + fmt.escapeHtml(p.id) + '">' + fmt.escapeHtml(p.name) + '</option>';
      }).join('') +
      '<option value="none">Monitoring only (no project)</option>';

    $('#f-from').min = data.DATA_START;
    $('#f-from').max = data.endDate();
    $('#f-to').min = data.DATA_START;
    $('#f-to').max = data.endDate();

    var params = new URLSearchParams(global.location.search);
    var initial = data.normaliseFilters({
      location: params.get('location') || 'all',
      project: params.get('project') || 'all',
      from: params.get('from') || data.DATA_START,
      /* Default to today so a report saved with today's date is not hidden
         behind the last day of the sample series. */
      to: params.get('to') || data.endDate()
    });
    writeFilterInputs(initial);
  }

  function writeFilterInputs(filters) {
    $('#f-location').value = filters.location;
    $('#f-project').value = filters.project;
    $('#f-from').value = filters.from;
    $('#f-to').value = filters.to;
  }

  function readFilterInputs() {
    return data.normaliseFilters({
      location: $('#f-location').value,
      project: $('#f-project').value,
      from: $('#f-from').value,
      to: $('#f-to').value
    });
  }

  function applyFilters(options) {
    var opts = options || {};
    state.filters = readFilterInputs();
    writeFilterInputs(state.filters);

    var sites = data.filterSites(state.filters);
    var keepSelection = sites.some(function (site) {
      return site.id === state.selectedSiteId;
    });
    if (!keepSelection) {
      state.selectedSiteId = sites.length ? sites[0].id : null;
    }

    renderSummary();
    renderMap();
    renderCharts();
    renderReports();
    renderStatus();

    if (opts.announce) {
      ui.toast('Filters updated: ' + sites.length + ' of ' + data.listSites().length + ' sites in view.', 'info');
    }
  }

  /* ------------------------------------------------------------- summary */

  function renderSummary() {
    var stats = data.summary(state.filters);
    var host = $('#summary-cards');
    var empty = stats.siteCount === 0;
    var trendArrow = stats.changeHa >= 0 ? 'up' : 'down';
    var survivalTrend = stats.survivalDelta >= 0 ? 'up' : 'down';

    host.innerHTML =
      card({
        icon: 'layers',
        label: 'Area monitored',
        value: empty ? '0' : fmt.fmtNumber(stats.areaHa),
        unit: 'ha',
        foot: empty
          ? 'No sites match these filters'
          : stats.siteCount + ' of ' + stats.totalSites + ' sample sites in view'
      }) +
      card({
        icon: 'target',
        label: 'Tree survival rate',
        value: empty ? '\u2014' : fmt.fmtNumber(stats.survival, 1),
        unit: empty ? '' : '%',
        foot: empty
          ? 'No survival data in range'
          : '<span class="delta delta--' + survivalTrend + '">' + (stats.survivalDelta >= 0 ? '+' : '') +
            fmt.fmtNumber(stats.survivalDelta, 1) + ' pts</span> since ' + stats.firstYear
      }) +
      card({
        icon: 'leaf',
        label: 'Projects underway',
        value: String(stats.projects),
        unit: '',
        foot: stats.projects
          ? 'Active restoration work in this view'
          : 'No restoration projects for these filters'
      }) +
      card({
        icon: 'pulse',
        label: 'Recent change in cover',
        value: empty || !stats.prevYear ? '\u2014' : (stats.changeHa >= 0 ? '+' : '') + fmt.fmtNumber(stats.changeHa),
        unit: empty || !stats.prevYear ? '' : 'ha',
        foot: empty || !stats.prevYear
          ? 'Widen the date range for a year-on-year change'
          : '<span class="delta delta--' + trendArrow + '">' + (stats.changePct >= 0 ? '+' : '') +
            fmt.fmtNumber(stats.changePct, 1) + '%</span> vs ' + stats.prevYear
      });

    $all('[data-updated]').forEach(function (el) {
      el.textContent = stats.latestReport ? fmt.fmtDate(stats.latestReport.date) : 'no reports in range';
    });
    var latestFact = $('#fact-latest');
    if (latestFact) {
      latestFact.textContent = stats.latestReport ? fmt.fmtDate(stats.latestReport.date) : '\u2014';
    }
    var sitesFact = $('#fact-sites');
    if (sitesFact) sitesFact.textContent = String(data.listSites().length);
  }

  function card(parts) {
    return (
      '<article class="stat">' +
        '<p class="stat-label"><span class="stat-icon">' + ui.icon(parts.icon) + '</span>' +
          fmt.escapeHtml(parts.label) + '</p>' +
        '<p class="stat-value">' + parts.value +
          (parts.unit ? '<span class="stat-unit">' + fmt.escapeHtml(parts.unit) + '</span>' : '') + '</p>' +
        '<p class="stat-foot">' + parts.foot + '</p>' +
      '</article>'
    );
  }

  /* ----------------------------------------------------------------- map */

  function renderMap() {
    var sites = data.filterSites(state.filters);
    var mapHost = $('#map-canvas');
    var detailHost = $('#map-detail');
    var listHost = $('#map-site-list');

    if (!sites.length) {
      mapHost.innerHTML = ui.emptyMarkup({
        icon: 'filter',
        title: 'No sites in view',
        message: 'No sample sites match this location, project and date combination. Reset the filters to see all ten sites.'
      });
      detailHost.innerHTML = ui.siteDetailMarkup(null);
      listHost.innerHTML = '';
      mapController = null;
      return;
    }

    mapController = MG.map.render(mapHost, {
      sites: sites,
      selectedId: state.selectedSiteId,
      onSelect: selectSite
    });

    listHost.innerHTML = sites.map(function (site) {
      var snapshot = ui.siteSnapshot(site);
      return (
        '<li>' +
          '<button type="button" class="site-btn" data-site="' + fmt.escapeHtml(site.id) + '" ' +
            'aria-pressed="' + (site.id === state.selectedSiteId ? 'true' : 'false') + '">' +
            '<span class="site-dot" data-kind="' + (site.projectId ? 'project' : 'monitoring') + '" aria-hidden="true"></span>' +
            '<span class="site-text">' +
              '<span class="site-name">' + fmt.escapeHtml(site.name) + '</span>' +
              '<span class="site-region">' + fmt.escapeHtml(site.region) + ' · ' + snapshot.survival + '% survival</span>' +
            '</span>' +
            '<span class="site-area">' + fmt.fmtNumber(site.areaHa) + ' ha</span>' +
          '</button>' +
        '</li>'
      );
    }).join('');

    $all('.site-btn', listHost).forEach(function (button) {
      button.addEventListener('click', function () {
        selectSite(button.getAttribute('data-site'));
      });
    });

    detailHost.innerHTML = ui.siteDetailMarkup(data.getSite(state.selectedSiteId));
  }

  function selectSite(id) {
    if (!id || !data.getSite(id)) return;
    state.selectedSiteId = id;
    if (mapController) mapController.select(id, { silent: true });
    $('#map-detail').innerHTML = ui.siteDetailMarkup(data.getSite(id));
    $all('.site-btn', $('#map-site-list')).forEach(function (button) {
      button.setAttribute('aria-pressed', button.getAttribute('data-site') === id ? 'true' : 'false');
    });
  }

  /* --------------------------------------------------------------- charts */

  function renderCharts() {
    var series = data.aggregateSeries(state.filters);
    var stats = data.summary(state.filters);
    var sites = data.filterSites(state.filters);
    var projects = data.projectsIn(state.filters);
    var target = 80;
    if (projects.length) {
      target = Math.round(projects.reduce(function (sum, p) {
        return sum + p.survivalTarget;
      }, 0) / projects.length);
    }

    var last = series[series.length - 1];
    var first = series[0];

    if (!series.length) {
      $('#chart-cover').innerHTML = ui.emptyMarkup({
        icon: 'chart',
        title: 'No years in range',
        message: 'Choose a date range between 2019 and 2026 to see the sample series.'
      });
      $('#chart-survival').innerHTML = ui.emptyMarkup({
        icon: 'chart',
        title: 'No years in range',
        message: 'Choose a date range between 2019 and 2026 to see the sample series.'
      });
      return;
    }

    MG.charts.render($('#chart-cover'), {
      points: series.map(function (point) {
        return { label: String(point.year), value: point.coverHa };
      }),
      unit: 'ha',
      suffix: 'hectares',
      color: '#17705d',
      columnLabel: 'Mangrove cover',
      label: 'Mangrove cover by year',
      summary: 'Mangrove cover across ' + sites.length + ' sample sites went from ' +
        fmt.fmtNumber(first.coverHa) + ' hectares in ' + first.year + ' to ' +
        fmt.fmtNumber(last.coverHa) + ' hectares in ' + last.year + '.'
    });

    MG.charts.render($('#chart-survival'), {
      points: series.map(function (point) {
        return { label: String(point.year), value: point.survival };
      }),
      unit: '%',
      suffix: 'survival',
      color: '#1b6f92',
      area: false,
      target: { value: target, label: 'Target ' + target + '%' },
      columnLabel: 'Survival rate',
      label: 'Seedling survival by year',
      summary: 'Seedling survival across ' + sites.length + ' sample sites moved from ' +
        fmt.fmtNumber(first.survival, 1) + ' percent in ' + first.year + ' to ' +
        fmt.fmtNumber(last.survival, 1) + ' percent in ' + last.year + '.'
    });

    var note = $('#chart-note');
    if (note) {
      note.textContent = 'Hover, tap or focus a point for exact values. ' +
        (stats.siteCount ? 'Sample series for ' + stats.siteCount + ' sites.' : '');
    }
  }

  /* -------------------------------------------------------------- reports */

  function renderReports() {
    var reports = data.filterReports(state.filters);
    var host = $('#report-list');

    if (!reports.length) {
      host.innerHTML = ui.emptyMarkup({
        icon: 'calendar',
        title: 'No reports in this view',
        message: 'No sample reports were recorded for these sites and dates. Clear the filters or add a new report.',
        action: '<a class="btn btn--primary" href="report.html">Add a monitoring report</a>'
      });
      return;
    }

    host.innerHTML = reports.slice(0, 8).map(ui.reportMarkup).join('') +
      (reports.length > 8
        ? '<p class="report-more">Showing the 8 most recent of ' + reports.length + ' reports in this view.</p>'
        : '');
  }

  function renderStatus() {
    var stats = data.summary(state.filters);
    var text = 'Showing ' + stats.siteCount + ' of ' + stats.totalSites + ' sample sites. ' +
      'Years ' + state.filters.from.slice(0, 4) + ' to ' + state.filters.to.slice(0, 4) + '. ' +
      stats.reportCount + ' report' + (stats.reportCount === 1 ? '' : 's') + ' in range.';
    $('#filter-status').textContent = text;
  }

  /* ----------------------------------------------------------------- init */

  function init() {
    ui.initChrome();
    buildFilterOptions();

    $all('[data-filter]').forEach(function (control) {
      control.addEventListener('change', function () {
        applyFilters();
      });
    });

    $('[data-filter-reset]').addEventListener('click', function () {
      writeFilterInputs(data.defaultFilters());
      var sites = data.filterSites(data.defaultFilters());
      state.selectedSiteId = sites.length ? sites[0].id : null;
      applyFilters({ announce: true });
      $('[data-filter-reset]').blur();
    });

    var params = new URLSearchParams(global.location.search);
    if (params.get('site')) {
      state.selectedSiteId = params.get('site');
    }

    var sites = data.filterSites(state.filters);
    if (!state.selectedSiteId || !data.getSite(state.selectedSiteId)) {
      state.selectedSiteId = sites.length ? sites[0].id : null;
    }

    applyFilters();

    /* Charts size their viewBox to the container, so re-render on resize. */
    var resizeTimer = null;
    global.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(renderCharts, 180);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
