/* ==========================================================================
   Mangrove Monitor — project page
   Goals, progress, updates and linked monitoring sites for one project.
   ========================================================================== */
(function (global) {
  'use strict';

  var MG = global.MG;
  var data = MG.data;
  var fmt = MG.fmt;
  var ui = MG.ui;
  var $ = ui.$;
  var $all = ui.$all;

  var state = { projectId: null, selectedSiteId: null };
  var mapController = null;

  function projectSites(projectId) {
    return data.listSites().filter(function (site) {
      return site.projectId === projectId;
    });
  }

  function projectReports(projectId) {
    var ids = {};
    projectSites(projectId).forEach(function (site) {
      ids[site.id] = true;
    });
    return data.reports().filter(function (report) {
      return ids[report.siteId];
    });
  }

  function render(projectId) {
    var project = data.getProject(projectId) || data.listProjects()[0];
    state.projectId = project.id;

    var sites = projectSites(project.id);
    var reports = projectReports(project.id);
    var latest = reports.length ? reports[0] : null;
    var percent = Math.min(100, Math.round((project.achievedHa / project.goalHa) * 100));

    document.title = project.name + ' — Mangrove Monitor';
    $('#crumb-current').textContent = project.name;
    $('#project-region').textContent = project.region + ' · sample project';
    $('#project-title').textContent = project.name;
    $('#project-summary').textContent = project.summary;

    $('#project-meta').innerHTML =
      meta('Project lead', project.lead) +
      meta('Started', fmt.fmtMonthYear(project.start)) +
      meta('Replanting goal', fmt.fmtNumber(project.goalHa) + ' ha') +
      meta('Survival target', project.survivalTarget + '%') +
      meta('Monitoring sites', String(sites.length)) +
      meta('Latest field report', latest ? fmt.fmtDate(latest.date) : 'None yet');

    $('#project-progress').innerHTML =
      '<p class="progress-kicker">Replanting goal</p>' +
      '<p class="progress-value">' + fmt.fmtNumber(project.achievedHa) +
        ' <span>/ ' + fmt.fmtNumber(project.goalHa) + ' ha</span></p>' +
      ui.meter(percent, project.name + ': ' + percent + ' percent of the replanting goal') +
      '<p class="progress-foot">' + percent + '% of the sample goal reached · ' +
        fmt.fmtNumber(Math.max(0, project.goalHa - project.achievedHa)) + ' ha to go.</p>';

    $('#project-cta').href = sites.length
      ? 'report.html?site=' + encodeURIComponent(sites[0].id)
      : 'report.html';

    $('#goal-list').innerHTML = project.goals.map(goalMarkup).join('');
    $('#update-list').innerHTML = project.updates.map(updateMarkup).join('');

    renderSites(project, sites);
    renderReports(project, reports);
    $('#project-select').value = project.id;
  }

  function meta(label, value) {
    return '<li><span class="meta-k">' + fmt.escapeHtml(label) + '</span>' +
      '<span class="meta-v">' + fmt.escapeHtml(value) + '</span></li>';
  }

  function goalMarkup(goal) {
    var ratio = goal.target > 0 ? (goal.current / goal.target) * 100 : 0;
    var percent = Math.round(ratio);
    var capped = Math.max(0, Math.min(100, percent));
    var foot;

    if (goal.unit === '%') {
      foot = percent >= 100
        ? 'Target met — ' + fmt.fmtNumber(goal.current - goal.target, 1) + ' points above target.'
        : fmt.fmtNumber(goal.target - goal.current, 1) + ' points below target.';
    } else if (percent >= 100) {
      foot = 'Target met — ' + fmt.fmtNumber(goal.current - goal.target) + ' ' + goal.unit + ' above target.';
    } else {
      foot = fmt.fmtNumber(goal.target - goal.current) + ' ' + goal.unit + ' still to go.';
    }

    return (
      '<article class="goal">' +
        '<div class="goal-top">' +
          '<h3>' + fmt.escapeHtml(goal.label) + '</h3>' +
          '<p class="goal-values"><strong>' + fmt.fmtNumber(goal.current, goal.unit === '%' ? 1 : 0) + '</strong>' +
            ' / ' + fmt.fmtNumber(goal.target) + ' ' + fmt.escapeHtml(goal.unit) + '</p>' +
        '</div>' +
        ui.meter(capped, goal.label + ': ' + percent + ' percent of target') +
        '<p class="goal-foot">' + fmt.escapeHtml(foot) + '</p>' +
      '</article>'
    );
  }

  function updateMarkup(update) {
    return (
      '<li class="update">' +
        '<time datetime="' + fmt.escapeHtml(update.date) + '">' + fmt.fmtDate(update.date) + '</time>' +
        '<h3>' + fmt.escapeHtml(update.title) + '</h3>' +
        '<p>' + fmt.escapeHtml(update.body) + '</p>' +
      '</li>'
    );
  }

  function renderSites(project, sites) {
    var detailHost = $('#project-site-detail');
    var listHost = $('#project-sites');
    var mapHost = $('#project-map');

    if (!sites.length) {
      mapHost.innerHTML = ui.emptyMarkup({
        icon: 'pin',
        title: 'No sites linked',
        message: 'This sample project has no monitoring sites yet.'
      });
      detailHost.innerHTML = '';
      listHost.innerHTML = '';
      return;
    }

    state.selectedSiteId = sites[0].id;

    mapController = MG.map.render(mapHost, {
      sites: sites,
      selectedId: state.selectedSiteId,
      onSelect: selectSite
    });

    detailHost.innerHTML = ui.siteDetailMarkup(data.getSite(state.selectedSiteId));

    listHost.innerHTML = sites.map(function (site) {
      return (
        '<li><button type="button" class="site-btn" data-site="' + fmt.escapeHtml(site.id) + '" ' +
          'aria-pressed="' + (site.id === state.selectedSiteId ? 'true' : 'false') + '">' +
          '<span class="site-dot" data-kind="project" aria-hidden="true"></span>' +
          '<span class="site-text">' +
            '<span class="site-name">' + fmt.escapeHtml(site.name) + '</span>' +
            '<span class="site-region">' + fmt.escapeHtml(site.region) + ' · ' +
              fmt.fmtNumber(site.areaHa) + ' ha monitored</span>' +
          '</span>' +
          '<span class="site-area">' + ui.icon('chevronRight') + '</span>' +
        '</button></li>'
      );
    }).join('');

    $all('.site-btn', listHost).forEach(function (button) {
      button.addEventListener('click', function () {
        selectSite(button.getAttribute('data-site'));
      });
    });
  }

  function selectSite(id) {
    if (!id || !data.getSite(id)) return;
    state.selectedSiteId = id;
    if (mapController) mapController.select(id, { silent: true });
    $('#project-site-detail').innerHTML = ui.siteDetailMarkup(data.getSite(id));
    $all('.site-btn', $('#project-sites')).forEach(function (button) {
      button.setAttribute('aria-pressed', button.getAttribute('data-site') === id ? 'true' : 'false');
    });
  }

  function renderReports(project, reports) {
    var host = $('#project-reports');
    if (!reports.length) {
      host.innerHTML = ui.emptyMarkup({
        icon: 'calendar',
        title: 'No field reports yet',
        message: 'No sample monitoring reports have been logged for this project’s sites.',
        action: '<a class="btn btn--primary" href="' + $('#project-cta').getAttribute('href') + '">Add the first report</a>'
      });
      return;
    }
    host.innerHTML = reports.slice(0, 6).map(ui.reportMarkup).join('');
  }

  function setProject(projectId, updateUrl) {
    render(projectId);
    if (updateUrl) {
      try {
        global.history.replaceState({}, '', 'project.html?id=' + encodeURIComponent(projectId));
      } catch (err) {
        /* file:// in some browsers refuses history updates; the page still works. */
      }
    }
  }

  function init() {
    ui.initChrome();

    var projectSelect = $('#project-select');
    projectSelect.innerHTML = data.listProjects().map(function (project) {
      return '<option value="' + fmt.escapeHtml(project.id) + '">' + fmt.escapeHtml(project.name) + '</option>';
    }).join('');

    projectSelect.addEventListener('change', function () {
      setProject(projectSelect.value, true);
    });

    var params = new URLSearchParams(global.location.search);
    var requested = params.get('id');
    setProject(data.getProject(requested) ? requested : data.listProjects()[0].id, false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
