/* ==========================================================================
   Mangrove Monitor — schematic site map
   A small hand-built SVG map. Coordinates are plotted from latitude/longitude
   onto a simplified outline, so the app needs no tile server, no network and
   no mapping library. It is explicitly a schematic, not a basemap.
   ========================================================================== */
(function (global) {
  'use strict';

  var MG = (global.MG = global.MG || {});
  var data = MG.data;
  var fmt = MG.fmt;

  var VIEW = { lonMin: 67.4, lonMax: 98.4, latMin: 6.0, latMax: 35.4, width: 620, height: 600 };

  /* Coarse outline of the mainland, sampled as longitude/latitude pairs. */
  var OUTLINE = [
    [68.4, 23.9], [69.3, 22.2], [70.4, 20.8], [71.7, 20.7], [72.6, 21.6], [72.9, 19.1],
    [73.5, 16.5], [74.9, 12.8], [76.6, 8.8], [77.6, 8.1], [79.4, 9.5], [80.3, 13.2],
    [80.2, 15.9], [82.3, 16.6], [84.6, 19.1], [86.9, 20.4], [87.1, 20.9], [88.6, 21.6],
    [89.0, 21.9], [89.1, 22.6], [88.4, 24.0], [88.7, 25.3], [88.1, 26.4], [90.0, 26.1],
    [92.2, 26.9], [94.7, 27.6], [96.6, 28.4], [97.3, 27.8], [96.2, 26.6], [94.4, 26.2],
    [92.6, 26.4], [91.0, 27.0], [89.2, 27.6], [87.6, 27.3], [85.6, 28.3], [83.2, 29.6],
    [80.9, 30.6], [78.6, 31.9], [76.4, 33.3], [75.4, 34.8], [74.2, 34.3], [73.4, 32.4],
    [71.4, 30.2], [70.2, 28.0], [69.4, 26.0], [68.6, 24.4]
  ];

  var instanceCount = 0;

  function project(lon, lat) {
    return {
      x: ((lon - VIEW.lonMin) / (VIEW.lonMax - VIEW.lonMin)) * VIEW.width,
      y: ((VIEW.latMax - lat) / (VIEW.latMax - VIEW.latMin)) * VIEW.height
    };
  }

  function outlinePath() {
    return OUTLINE.map(function (pair, index) {
      var point = project(pair[0], pair[1]);
      return (index === 0 ? 'M' : 'L') + point.x.toFixed(1) + ' ' + point.y.toFixed(1);
    }).join(' ') + ' Z';
  }

  function graticule() {
    var out = '';
    for (var lon = 70; lon <= 95; lon += 5) {
      var x = project(lon, 0).x;
      out += '<line class="graticule-line" x1="' + x.toFixed(1) + '" y1="0" x2="' + x.toFixed(1) + '" y2="' + VIEW.height + '"/>';
    }
    for (var lat = 10; lat <= 35; lat += 5) {
      var y = project(0, lat).y;
      out += '<line class="graticule-line" x1="0" y1="' + y.toFixed(1) + '" x2="' + VIEW.width + '" y2="' + y.toFixed(1) + '"/>';
      out += '<text class="graticule-label" x="8" y="' + (y - 6).toFixed(1) + '">' + lat + '\u00b0N</text>';
    }
    return out;
  }

  function markerLabel(site, snapshot) {
    var dx = site.labelDx === undefined ? 13 : site.labelDx;
    var dy = site.labelDy === undefined ? 4 : site.labelDy;
    var anchor = site.labelAnchor || 'start';
    return '<text class="marker-label" x="' + dx + '" y="' + dy + '" text-anchor="' + anchor + '" ' +
      'aria-hidden="true">' + fmt.escapeHtml(site.name) + '</text>';
  }

  function render(host, options) {
    if (!host) return null;
    var opts = options || {};
    var sites = opts.sites || [];
    var onSelect = typeof opts.onSelect === 'function' ? opts.onSelect : function () {};
    var gradId = 'mg-sea-' + ++instanceCount;

    host.innerHTML = '';

    var wrap = document.createElement('div');
    wrap.className = 'map-canvas';

    var tip = document.createElement('div');
    tip.className = 'map-tip';
    tip.setAttribute('aria-hidden', 'true');
    tip.hidden = true;

    var svgNs = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + VIEW.width + ' ' + VIEW.height);
    svg.setAttribute('class', 'map-svg');
    svg.setAttribute('role', 'group');
    svg.setAttribute('aria-label', 'Schematic map of sample mangrove monitoring sites along the Indian coast');

    var extentMarkers = '';
    var markers = '';

    sites.forEach(function (site) {
      var point = project(site.lon, site.lat);
      var snapshot = MG.ui.siteSnapshot(site);
      var extent = 16 + Math.sqrt(snapshot.coverHa) * 0.72;
      var radius = Math.max(8, Math.min(14, 7.5 + Math.sqrt(site.areaHa) / 3.2));
      var isProject = !!site.projectId;
      var projectName = isProject ? data.getProject(site.projectId).name : 'Monitoring only';

      extentMarkers += '<circle class="map-extent" cx="' + point.x.toFixed(1) + '" cy="' + point.y.toFixed(1) +
        '" r="' + extent.toFixed(1) + '"/>';

      markers +=
        '<g class="site-marker" tabindex="0" role="button" aria-pressed="false" data-site="' + fmt.escapeHtml(site.id) + '" ' +
          'transform="translate(' + point.x.toFixed(1) + ' ' + point.y.toFixed(1) + ')" ' +
          'aria-label="' + fmt.escapeHtml(
            site.name + ', ' + site.region + '. ' + projectName + '. ' +
            fmt.fmtNumber(site.areaHa) + ' hectares monitored, latest survival ' + snapshot.survival + ' percent.'
          ) + '">' +
          '<circle class="marker-halo" r="' + (radius + 7).toFixed(1) + '"/>' +
          '<circle class="marker-dot" r="' + radius.toFixed(1) + '" data-kind="' + (isProject ? 'project' : 'monitoring') + '"/>' +
          '<circle class="marker-core" r="3"/>' +
          markerLabel(site, snapshot) +
        '</g>';
    });

    svg.innerHTML =
      '<defs>' +
        '<linearGradient id="' + gradId + '" x1="0" y1="0" x2="0.4" y2="1">' +
          '<stop offset="0%" stop-color="#dff0f6"/>' +
          '<stop offset="100%" stop-color="#c3e2ee"/>' +
        '</linearGradient>' +
        '<radialGradient id="' + gradId + '-extent">' +
          '<stop offset="0%" stop-color="#1f8a71" stop-opacity="0.34"/>' +
          '<stop offset="100%" stop-color="#1f8a71" stop-opacity="0"/>' +
        '</radialGradient>' +
      '</defs>' +
      '<rect class="map-sea" width="' + VIEW.width + '" height="' + VIEW.height + '" rx="18" fill="url(#' + gradId + ')"/>' +
      graticule() +
      '<text class="map-water-label" x="118" y="400" transform="rotate(-72 118 400)">Arabian Sea</text>' +
      '<text class="map-water-label" x="512" y="470" transform="rotate(-70 512 470)">Bay of Bengal</text>' +
      '<path class="map-land" d="' + outlinePath() + '"/>' +
      '<g class="map-extents">' + extentMarkers + '</g>' +
      '<text class="map-water-label" x="250" y="570">Indian Ocean</text>' +
      '<g class="map-sites">' + markers + '</g>';

    wrap.appendChild(svg);
    wrap.appendChild(tip);
    host.appendChild(wrap);

    var markersBySite = {};
    MG.ui.$all('.site-marker', wrap).forEach(function (marker) {
      markersBySite[marker.getAttribute('data-site')] = marker;
    });

    var currentId = null;

    function showTip(marker, site) {
      var snapshot = MG.ui.siteSnapshot(site);
      var project = site.projectId ? data.getProject(site.projectId) : null;
      tip.innerHTML =
        '<strong>' + fmt.escapeHtml(site.name) + '</strong>' +
        '<span>' + fmt.escapeHtml(site.region) + '</span>' +
        '<span>' + fmt.fmtNumber(site.areaHa) + ' ha monitored · ' + snapshot.survival + '% survival</span>' +
        '<span>' + fmt.escapeHtml(project ? project.name : 'Monitoring only') + '</span>';
      tip.hidden = false;

      var wrapBox = wrap.getBoundingClientRect();
      var box = marker.getBoundingClientRect();
      var left = box.left - wrapBox.left + box.width / 2;
      var top = box.top - wrapBox.top;
      tip.style.left = Math.round(left) + 'px';
      tip.style.top = Math.round(top - 12) + 'px';
      tip.setAttribute('data-align', left > wrapBox.width * 0.66 ? 'end' : left < wrapBox.width * 0.34 ? 'start' : 'center');
    }

    function hideTip() {
      tip.hidden = true;
    }

    function select(id, options2) {
      var opts2 = options2 || {};
      if (!markersBySite[id]) return;
      MG.ui.$all('.site-marker', wrap).forEach(function (marker) {
        marker.setAttribute('aria-pressed', 'false');
        marker.classList.remove('is-selected');
      });
      var marker = markersBySite[id];
      marker.setAttribute('aria-pressed', 'true');
      marker.classList.add('is-selected');
      if (marker.parentNode) marker.parentNode.appendChild(marker);
      currentId = id;
      if (!opts2.silent) onSelect(id);
    }

    Object.keys(markersBySite).forEach(function (id) {
      var site = data.getSite(id);
      var marker = markersBySite[id];

      marker.addEventListener('click', function () {
        select(id);
      });
      marker.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
          event.preventDefault();
          select(id);
        }
      });
      marker.addEventListener('pointerenter', function () {
        showTip(marker, site);
      });
      marker.addEventListener('pointerleave', hideTip);
      marker.addEventListener('focus', function () {
        showTip(marker, site);
      });
      marker.addEventListener('blur', hideTip);
    });

    if (opts.selectedId && markersBySite[opts.selectedId]) {
      select(opts.selectedId, { silent: true });
    }

    return {
      select: select,
      selected: function () {
        return currentId;
      },
      element: wrap
    };
  }

  MG.map = { render: render, project: project };
})(window);
