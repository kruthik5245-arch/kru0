/* ==========================================================================
   Mangrove Monitor — add monitoring report
   Client-side validation, local photo previews and local-only persistence.
   ========================================================================== */
(function (global) {
  'use strict';

  var MG = global.MG;
  var data = MG.data;
  var fmt = MG.fmt;
  var ui = MG.ui;
  var $ = ui.$;
  var $all = ui.$all;

  var FIELD_IDS = {
    date: 'r-date',
    siteId: 'r-site',
    areaHa: 'r-area',
    survival: 'r-survival',
    notes: 'r-notes',
    recorder: 'r-recorder'
  };

  var photos = [];
  var survivalTouched = false;

  /* --------------------------------------------------------------- photos */

  function renderPhotos() {
    var host = $('#photo-preview');
    if (!photos.length) {
      host.innerHTML = '<li class="photo-empty">No photos selected yet. Photos stay in this tab and are not uploaded.</li>';
      return;
    }

    host.innerHTML = photos.map(function (photo, index) {
      return (
        '<li class="photo">' +
          '<img src="' + photo.url + '" alt="Preview of ' + fmt.escapeHtml(photo.name) + '">' +
          '<div class="photo-meta">' +
            '<span class="photo-name">' + fmt.escapeHtml(photo.name) + '</span>' +
            '<span class="photo-size">' + fmt.fmtNumber(photo.sizeKb) + ' KB · sample only</span>' +
          '</div>' +
          '<button type="button" class="photo-remove" data-remove="' + index + '" aria-label="Remove ' +
            fmt.escapeHtml(photo.name) + '">' + ui.icon('x') + '</button>' +
        '</li>'
      );
    }).join('');

    $all('[data-remove]', host).forEach(function (button) {
      button.addEventListener('click', function () {
        var index = Number(button.getAttribute('data-remove'));
        if (photos[index]) {
          URL.revokeObjectURL(photos[index].url);
          photos.splice(index, 1);
        }
        renderPhotos();
        $('#r-photos').focus();
      });
    });
  }

  function addPhotos(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;

    files.forEach(function (file) {
      if (!/^image\//.test(file.type)) {
        ui.toast(file.name + ' is not an image, so it was skipped.', 'error');
        return;
      }
      if (photos.length >= 4) {
        ui.toast('You can attach up to four photos in this sample app.', 'error');
        return;
      }
      photos.push({
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        url: URL.createObjectURL(file)
      });
    });
    renderPhotos();
  }

  /* ------------------------------------------------------------ site hints */

  function siteHint(site) {
    if (!site) return 'Pick a site to see its sample project and latest survival rate.';
    var project = site.projectId ? data.getProject(site.projectId) : null;
    var latest = data.latestReport(site.id);
    var parts = [
      project ? 'Project: ' + project.name : 'Monitoring only — no restoration project linked',
      fmt.fmtNumber(site.areaHa) + ' ha monitored overall',
      latest ? 'Last visit ' + fmt.fmtDate(latest.date) + ' at ' + latest.survival + '% survival' : 'No sample visits yet'
    ];
    return parts.join(' · ');
  }

  function syncSite() {
    var site = data.getSite($('#r-site').value);
    $('#r-site-hint').textContent = siteHint(site);

    if (site) {
      $('#r-area').placeholder = 'e.g. ' + Math.max(5, Math.round(site.areaHa / 6));
      var latest = data.latestReport(site.id);
      if (!survivalTouched && latest) {
        $('#r-survival').value = latest.survival;
      }
    }
  }

  /* --------------------------------------------------------------- errors */

  function clearErrors() {
    var summary = $('#form-errors');
    summary.hidden = true;
    summary.innerHTML = '';

    $all('[data-error-for]').forEach(function (el) {
      el.textContent = '';
    });
    $all('.control', $('#report-form')).forEach(function (control) {
      control.removeAttribute('aria-invalid');
    });
    $('#r-observations').removeAttribute('aria-invalid');
  }

  function showErrors(errors) {
    var list = Object.keys(errors).map(function (key) {
      var target = FIELD_IDS[key] || (key === 'observations' ? 'r-observations' : 'report-form');
      return '<li><a href="#' + target + '">' + fmt.escapeHtml(errors[key]) + '</a></li>';
    }).join('');

    var summary = $('#form-errors');
    summary.innerHTML =
      '<h2>Check ' + (Object.keys(errors).length === 1 ? 'one detail' : Object.keys(errors).length + ' details') + '</h2>' +
      '<ul>' + list + '</ul>';
    summary.hidden = false;
    summary.focus();

    Object.keys(errors).forEach(function (key) {
      var el = document.querySelector('[data-error-for="' + key + '"]');
      if (el) el.textContent = errors[key];
      var control = document.getElementById(FIELD_IDS[key]);
      if (control) control.setAttribute('aria-invalid', 'true');
    });

    if (errors.observations) {
      $('#r-observations').setAttribute('aria-invalid', 'true');
    }
  }

  /* -------------------------------------------------------------- success */

  function showSuccess(result) {
    var site = result.site;
    var report = result.report;
    var card = $('#report-card');

    photos.forEach(function (photo) {
      URL.revokeObjectURL(photo.url);
    });
    photos = [];

    card.innerHTML =
      '<div class="success-card" role="status">' +
        '<span class="success-icon">' + ui.icon('checkCircle') + '</span>' +
        '<h1>Report saved in this browser</h1>' +
        '<p>Sample report for <strong>' + fmt.escapeHtml(site.name) + '</strong> on ' +
          fmt.fmtDate(report.date) + '. It now appears on the dashboard for the same filters.</p>' +
        '<dl class="success-list">' +
          '<div><dt>Site</dt><dd>' + fmt.escapeHtml(site.name) + ' · ' + fmt.escapeHtml(site.region) + '</dd></div>' +
          '<div><dt>Area surveyed</dt><dd>' + fmt.fmtNumber(report.areaHa) + ' ha</dd></div>' +
          '<div><dt>Survival</dt><dd>' + report.survival + '%</dd></div>' +
          '<div><dt>Observations</dt><dd>' +
            (report.observations.length
              ? fmt.escapeHtml(report.observations.map(data.observationLabel).join(', '))
              : 'None recorded') + '</dd></div>' +
          '<div><dt>Photos</dt><dd>' + (report.photos.length ? report.photos.length + ' attached (preview only)' : 'None') + '</dd></div>' +
          '<div><dt>Recorded by</dt><dd>' + fmt.escapeHtml(report.recorder) + '</dd></div>' +
        '</dl>' +
        '<div class="notice notice--info">' +
          '<p><strong>Stored locally.</strong> This sample app keeps reports in your browser’s local storage. ' +
          'A real deployment would send the same fields to an API and upload photos to object storage.</p>' +
        '</div>' +
        '<div class="btn-row">' +
          '<a class="btn btn--primary" href="index.html?site=' + encodeURIComponent(site.id) + '">Back to the dashboard</a>' +
          '<a class="btn btn--secondary" href="report.html?site=' + encodeURIComponent(site.id) + '">Add another report</a>' +
        '</div>' +
      '</div>';

    card.focus();
    ui.toast('Report saved for ' + site.name + '. Sample data updated.', result.persisted === false ? 'info' : 'success');
  }

  /* ------------------------------------------------------------- handlers */

  function collect() {
    var observations = $all('input[name="observation"]:checked').map(function (input) {
      return input.value;
    });
    return {
      date: $('#r-date').value,
      siteId: $('#r-site').value,
      areaHa: $('#r-area').value,
      survival: $('#r-survival').value,
      notes: $('#r-notes').value,
      recorder: $('#r-recorder').value,
      observations: observations,
      photos: photos
    };
  }

  function onSubmit(event) {
    event.preventDefault();
    clearErrors();

    var payload = collect();
    var errors = data.validateReport(payload);
    if (Object.keys(errors).length) {
      showErrors(errors);
      ui.toast('Some details need your attention.', 'error');
      return;
    }

    var result = data.addReport(payload);
    if (!result.ok) {
      showErrors(result.errors);
      return;
    }
    showSuccess(result);
  }

  function init() {
    ui.initChrome();

    var siteSelect = $('#r-site');
    var groups = {};
    data.listSites().forEach(function (site) {
      if (!groups[site.region]) groups[site.region] = [];
      groups[site.region].push(site);
    });

    siteSelect.innerHTML = '<option value="">Choose a site</option>' +
      Object.keys(groups).sort().map(function (region) {
        return '<optgroup label="' + fmt.escapeHtml(region) + '">' +
          groups[region].map(function (site) {
            return '<option value="' + fmt.escapeHtml(site.id) + '">' + fmt.escapeHtml(site.name) +
              (site.projectId ? '' : ' (monitoring only)') + '</option>';
          }).join('') +
        '</optgroup>';
      }).join('');

    $('#r-observation-list').innerHTML = data.OBSERVATIONS.map(function (observation) {
      return '<label class="check">' +
        '<input type="checkbox" name="observation" value="' + fmt.escapeHtml(observation.id) + '">' +
        '<span>' + fmt.escapeHtml(observation.label) + '</span>' +
      '</label>';
    }).join('');

    var today = data.todayISO();
    $('#r-date').value = today;
    $('#r-date').max = today;
    $('#r-date').min = data.DATA_START;

    var params = new URLSearchParams(global.location.search);
    var requestedSite = params.get('site');
    if (requestedSite && data.getSite(requestedSite)) {
      siteSelect.value = requestedSite;
    }

    siteSelect.addEventListener('change', syncSite);
    $('#r-survival').addEventListener('input', function () {
      survivalTouched = true;
    });

    $('#r-notes').addEventListener('input', function () {
      $('#r-notes-count').textContent = $('#r-notes').value.length + ' / 1200';
    });

    $('#r-photos').addEventListener('change', function (event) {
      addPhotos(event.target.files);
      event.target.value = '';
    });

    $('#report-form').addEventListener('submit', onSubmit);

    $all('[data-reset-sample]').forEach(function (button) {
      button.addEventListener('click', function () {
        data.resetSample();
        ui.toast('Sample reports restored to their original state.', 'info');
        setTimeout(function () {
          global.location.href = 'index.html';
        }, 600);
      });
    });

    syncSite();
    renderPhotos();
    $('#r-notes-count').textContent = $('#r-notes').value.length + ' / 1200';
    if (!requestedSite) $('#r-site').focus();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
