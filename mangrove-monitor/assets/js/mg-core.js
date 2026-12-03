/* ==========================================================================
   Mangrove Monitor — sample data layer
   A deliberately small model: sites and projects are constants, monitoring
   reports are persisted in localStorage (with an in-memory fallback) so the
   add-report flow can be tried without a server. Every value is sample data.
   ========================================================================== */
(function (global) {
  'use strict';

  var MG = (global.MG = global.MG || {});

  var DB_KEY = 'mangrove-monitor:sample-db:v1';

  /* Annual sample series runs 2019 – 2026. */
  var YEARS = [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
  var CURRENT_YEAR = 2026;
  var DATA_START = '2019-01-01';
  var DATA_END = '2026-11-30';

  /* Fixed per-year wobble so the sample curves are stable between reloads. */
  var JITTER = [0, 0.006, -0.004, 0.009, 0.003, -0.002, 0.011, 0.004];

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  var OBSERVATIONS = [
    { id: 'planting', label: 'Seedlings planted' },
    { id: 'regeneration', label: 'Natural regeneration seen' },
    { id: 'erosion', label: 'Erosion or creek widening' },
    { id: 'wildlife', label: 'Wildlife signs: birds, crabs, fish' },
    { id: 'water', label: 'Water quality sampled' },
    { id: 'debris', label: 'Debris or plastic recorded' },
    { id: 'pest', label: 'Pest or disease damage' }
  ];

  /* ---------------------------------------------------------------- sites */

  var SITES = [
    {
      id: 'pichavaram',
      name: 'Pichavaram Lagoon',
      region: 'Tamil Nadu',
      lat: 11.43,
      lon: 79.78,
      projectId: 'p1',
      areaHa: 262,
      baseCoverHa: 1180,
      coverGrowth: 0.041,
      baseSurvival: 74,
      survivalTrend: 1.15,
      labelDy: 4,
      note: 'Avicennia and Rhizophora stands threaded by tidal creeks; the sample project replants creek banks opened by earlier aquaculture.'
    },
    {
      id: 'coringa',
      name: 'Coringa Sanctuary',
      region: 'Andhra Pradesh',
      lat: 16.75,
      lon: 82.3,
      projectId: null,
      areaHa: 235,
      baseCoverHa: 1520,
      coverGrowth: 0.014,
      baseSurvival: 70,
      survivalTrend: 0.5,
      labelDy: -12,
      note: 'Monitoring only. Sample crews count propagules and record creek salinity four times a year.'
    },
    {
      id: 'bhitarkanika',
      name: 'Bhitarkanika',
      region: 'Odisha',
      lat: 20.72,
      lon: 86.87,
      projectId: 'p3',
      areaHa: 312,
      baseCoverHa: 2240,
      coverGrowth: 0.031,
      baseSurvival: 80,
      survivalTrend: 0.85,
      labelDx: 16,
      labelDy: 18,
      note: 'Nursery-fed planting on accreting mudflats, with sample survival above the programme target.'
    },
    {
      id: 'sundarbans-south',
      name: 'Sundarbans South',
      region: 'West Bengal',
      lat: 21.82,
      lon: 88.72,
      projectId: 'p2',
      areaHa: 428,
      baseCoverHa: 3180,
      coverGrowth: 0.018,
      baseSurvival: 62,
      survivalTrend: 1.0,
      labelDx: -14,
      labelDy: 2,
      labelAnchor: 'end',
      note: 'Embankment planting with mud-bund protection. Sample reports track erosion scarps after each monsoon.'
    },
    {
      id: 'sundarbans-east',
      name: 'Sundarbans East',
      region: 'West Bengal',
      lat: 22.06,
      lon: 88.96,
      projectId: null,
      areaHa: 186,
      baseCoverHa: 1640,
      coverGrowth: 0.009,
      baseSurvival: 63,
      survivalTrend: 0.55,
      labelDx: 14,
      labelDy: -22,
      note: 'Monitoring only. Salinity and creek depth are sampled with the forest department.'
    },
    {
      id: 'kutch',
      name: 'Gulf of Kutch',
      region: 'Gujarat',
      lat: 22.58,
      lon: 69.6,
      projectId: null,
      areaHa: 154,
      baseCoverHa: 980,
      coverGrowth: 0.007,
      baseSurvival: 68,
      survivalTrend: 0.6,
      labelDx: -12,
      labelAnchor: 'end',
      note: 'Arid-coast mangroves with low rainfall. Sample monitoring focuses on salinity stress.'
    },
    {
      id: 'ratnagiri',
      name: 'Ratnagiri Coast',
      region: 'Maharashtra',
      lat: 16.99,
      lon: 73.25,
      projectId: null,
      areaHa: 128,
      baseCoverHa: 640,
      coverGrowth: 0.011,
      baseSurvival: 71,
      survivalTrend: 0.7,
      labelDx: -12,
      labelAnchor: 'end',
      note: 'Monitoring only. Small estuarine patches between fishing villages and rocky headlands.'
    },
    {
      id: 'aghanashini',
      name: 'Aghanashini Estuary',
      region: 'Karnataka',
      lat: 14.53,
      lon: 74.35,
      projectId: 'p4',
      areaHa: 96,
      baseCoverHa: 420,
      coverGrowth: 0.026,
      baseSurvival: 76,
      survivalTrend: 0.75,
      labelDx: -12,
      labelAnchor: 'end',
      note: 'Community nursery supplying seedlings to estuary villages; sample planting began in late 2024.'
    },
    {
      id: 'kunhimangalam',
      name: 'Kunhimangalam',
      region: 'Kerala',
      lat: 11.95,
      lon: 75.32,
      projectId: null,
      areaHa: 72,
      baseCoverHa: 310,
      coverGrowth: 0.019,
      baseSurvival: 79,
      survivalTrend: 0.7,
      labelDx: -14,
      labelDy: 6,
      labelAnchor: 'end',
      note: 'Monitoring only. Small sacred-grove linked mangroves along the Valapattanam river.'
    },
    {
      id: 'mahanadi',
      name: 'Mahanadi Delta',
      region: 'Odisha',
      lat: 20.29,
      lon: 86.68,
      projectId: null,
      areaHa: 168,
      baseCoverHa: 1120,
      coverGrowth: 0.013,
      baseSurvival: 66,
      survivalTrend: 0.6,
      labelDx: -14,
      labelDy: 22,
      labelAnchor: 'end',
      note: 'Monitoring only. Delta islands with mixed mangrove and casuarina cover.'
    }
  ];

  /* ------------------------------------------------------------- projects */

  var PROJECTS = [
    {
      id: 'p1',
      name: 'Pichavaram Lagoon Restoration',
      region: 'Tamil Nadu',
      lead: 'Coastal Ecology Trust',
      status: 'active',
      start: '2023-06-01',
      goalHa: 260,
      achievedHa: 148,
      survivalTarget: 80,
      summary:
        'Replanting 260 hectares of degraded lagoon edge with nursery-raised Avicennia and Rhizophora, while training village monitors to survey the creeks every quarter.',
      goals: [
        { label: 'Hectares replanted', target: 260, current: 148, unit: 'ha' },
        { label: 'Seedling survival', target: 80, current: 82, unit: '%' },
        { label: 'Community monitors trained', target: 120, current: 96, unit: 'people' },
        { label: 'Quarterly monitoring visits', target: 48, current: 31, unit: 'visits' }
      ],
      updates: [
        {
          date: '2026-11-02',
          title: '42 hectares replanted along the northern creek',
          body: 'Two village nursery teams planted 38,000 seedlings after the northeast monsoon opened the mudflats.'
        },
        {
          date: '2026-09-18',
          title: 'Nursery passes 60,000 seedlings',
          body: 'Six of nine sample nurseries now meet the survival benchmark for Rhizophora propagules.'
        },
        {
          date: '2026-07-05',
          title: 'Crab burrow survey completed',
          body: 'Burrow counts in replanted plots are within 12% of the reference forest, an encouraging sample signal.'
        }
      ]
    },
    {
      id: 'p2',
      name: 'Sundarbans Embankment Planting',
      region: 'West Bengal',
      lead: 'Delta Greens Collective',
      status: 'active',
      start: '2022-11-01',
      goalHa: 480,
      achievedHa: 298,
      survivalTarget: 75,
      summary:
        'Restoring a vegetated buffer along vulnerable embankments, combining mangrove planting with brushwood fencing so young stands survive the monsoon.',
      goals: [
        { label: 'Hectares replanted', target: 480, current: 298, unit: 'ha' },
        { label: 'Seedling survival', target: 75, current: 69, unit: '%' },
        { label: 'Embankment length protected', target: 34, current: 21, unit: 'km' },
        { label: 'Households in nursery work', target: 320, current: 244, unit: 'households' }
      ],
      updates: [
        {
          date: '2026-10-24',
          title: 'Monsoon damage mapped on two embankment stretches',
          body: 'Sample survey found 1.8 km of scarp retreat; replanting is scheduled for February.'
        },
        {
          date: '2026-08-11',
          title: 'Brushwood fencing extended by 4 km',
          body: 'Fencing cut seedling washout in the sample plots from 31% to 14% between visits.'
        },
        {
          date: '2026-06-02',
          title: 'Salinity tolerant species mix trialled',
          body: 'Three new sample plots use a higher share of Avicennia marina to cope with rising creek salinity.'
        }
      ]
    },
    {
      id: 'p3',
      name: 'Bhitarkanika Nursery Programme',
      region: 'Odisha',
      lead: 'Odisha Mangrove Cell',
      status: 'active',
      start: '2021-03-01',
      goalHa: 150,
      achievedHa: 132,
      survivalTarget: 85,
      summary:
        'A nursery-led programme raising seedlings on accreting mudflats, with sample survival consistently above the regional average.',
      goals: [
        { label: 'Hectares replanted', target: 150, current: 132, unit: 'ha' },
        { label: 'Seedling survival', target: 85, current: 86, unit: '%' },
        { label: 'Nurseries supported', target: 8, current: 8, unit: 'nurseries' },
        { label: 'Monitoring visits logged', target: 60, current: 47, unit: 'visits' }
      ],
      updates: [
        {
          date: '2026-10-27',
          title: 'Eighth sample nursery commissioned',
          body: 'The new nursery at Gupti can raise 25,000 seedlings a season for the eastern mudflats.'
        },
        {
          date: '2026-07-30',
          title: 'Survival passes the 85% target',
          body: 'Weighted sample survival reached 86% after two seasons of brushwood protection.'
        },
        {
          date: '2026-04-16',
          title: 'Crab and fish counts logged',
          body: 'Sample fauna counts in four-year-old plots match nearby reference forest.'
        }
      ]
    },
    {
      id: 'p4',
      name: 'Aghanashini Estuary Recovery',
      region: 'Karnataka',
      lead: 'Estuary Watch Karnataka',
      status: 'active',
      start: '2024-09-01',
      goalHa: 120,
      achievedHa: 32,
      survivalTarget: 78,
      summary:
        'A young community-led project restoring estuary fringe mangroves, with sample monitoring tracking seedling survival through the first two monsoons.',
      goals: [
        { label: 'Hectares replanted', target: 120, current: 32, unit: 'ha' },
        { label: 'Seedling survival', target: 78, current: 81, unit: '%' },
        { label: 'Villages participating', target: 12, current: 5, unit: 'villages' },
        { label: 'Monitoring visits logged', target: 36, current: 11, unit: 'visits' }
      ],
      updates: [
        {
          date: '2026-11-05',
          title: 'Seedling trial survives its second monsoon',
          body: 'Sample survival held at 81% on the estuary fringe, above the project target.'
        },
        {
          date: '2026-08-20',
          title: 'Two more villages join the nursery network',
          body: 'Community nurseries in Kadageri and Harikeri will raise 12,000 seedlings for the 2027 season.'
        },
        {
          date: '2026-05-14',
          title: 'First crab burrow baseline recorded',
          body: 'Baseline sample burrow counts give the project a reference point for future planting plots.'
        }
      ]
    }
  ];

  /* -------------------------------------------------------------- reports */

  var SEED_REPORTS = [
    {
      id: 'mr-1001',
      siteId: 'pichavaram',
      date: '2026-11-18',
      areaHa: 42,
      survival: 82,
      observations: ['planting', 'regeneration', 'wildlife'],
      notes:
        'Saplings in quadrats 4 and 5 are closing canopy. The creek bank held through the last high tide; two small gaps need infill in December.',
      recorder: 'M. Ravi',
      photos: [
        { name: 'pichavaram-quadrat-05.jpg', alt: 'Seedlings inside a marked monitoring quadrat' },
        { name: 'pichavaram-creek-bank.jpg', alt: 'Creek bank after replanting' }
      ]
    },
    {
      id: 'mr-1002',
      siteId: 'sundarbans-south',
      date: '2026-11-06',
      areaHa: 58,
      survival: 69,
      observations: ['erosion', 'planting', 'debris'],
      notes:
        'Scarp retreat of about two metres on the western stretch. Brushwood fencing is holding elsewhere; plastic debris collected from 300 m of creek edge.',
      recorder: 'S. Mondal',
      photos: [{ name: 'sundarbans-scarp-west.jpg', alt: 'Eroded embankment edge' }]
    },
    {
      id: 'mr-1003',
      siteId: 'bhitarkanika',
      date: '2026-10-27',
      areaHa: 36,
      survival: 86,
      observations: ['planting', 'wildlife', 'water'],
      notes:
        'New nursery plot planted with 18,000 seedlings. Water samples from two creeks returned normal salinity for the season.',
      recorder: 'P. Das',
      photos: [
        { name: 'bhitarkanika-nursery.jpg', alt: 'Nursery beds with seedlings' },
        { name: 'bhitarkanika-planting-team.jpg', alt: 'Planting team on the mudflat' }
      ]
    },
    {
      id: 'mr-1004',
      siteId: 'coringa',
      date: '2026-10-12',
      areaHa: 28,
      survival: 73,
      observations: ['regeneration', 'wildlife'],
      notes:
        'Natural regeneration is dense in the northern creeks. Recorded 14 bird species in the sample transect, including three kingfisher sightings.',
      recorder: 'K. Srinivas',
      photos: []
    },
    {
      id: 'mr-1005',
      siteId: 'aghanashini',
      date: '2026-09-29',
      areaHa: 22,
      survival: 81,
      observations: ['planting', 'regeneration', 'pest'],
      notes:
        'Second-monsoon check. Survival held at 81%. Minor insect damage on about 4% of seedlings, no treatment needed so far.',
      recorder: 'L. Shetty',
      photos: [{ name: 'aghanashini-fringe.jpg', alt: 'Estuary fringe planting area' }]
    },
    {
      id: 'mr-1006',
      siteId: 'kutch',
      date: '2026-09-14',
      areaHa: 18,
      survival: 72,
      observations: ['water', 'erosion'],
      notes:
        'Salinity higher than the seasonal sample average. Two small patches show salt stress; the site team will re-check after the next tide cycle.',
      recorder: 'R. Vaghela',
      photos: []
    },
    {
      id: 'mr-1007',
      siteId: 'sundarbans-east',
      date: '2026-08-30',
      areaHa: 26,
      survival: 67,
      observations: ['wildlife', 'debris'],
      notes:
        'Creek depth sampled at three points. Debris from upstream fishing gear cleared with the forest department patrol.',
      recorder: 'A. Halder',
      photos: []
    },
    {
      id: 'mr-1008',
      siteId: 'ratnagiri',
      date: '2026-08-08',
      areaHa: 16,
      survival: 76,
      observations: ['regeneration', 'water'],
      notes:
        'Patchy natural regeneration between two villages. Water quality sampled for the first time this season.',
      recorder: 'N. Pawar',
      photos: []
    },
    {
      id: 'mr-1009',
      siteId: 'mahanadi',
      date: '2026-07-21',
      areaHa: 24,
      survival: 70,
      observations: ['erosion', 'planting'],
      notes:
        'Delta island edge is retreating in two places. Sample planting of 6,000 seedlings planned once the monsoon eases.',
      recorder: 'P. Das',
      photos: []
    },
    {
      id: 'mr-1010',
      siteId: 'kunhimangalam',
      date: '2026-06-30',
      areaHa: 12,
      survival: 84,
      observations: ['regeneration', 'wildlife'],
      notes:
        'Sacred-grove linked mangroves are healthy. Sample transect recorded otter tracks along the riverbank.',
      recorder: 'V. Nair',
      photos: []
    }
  ];

  /* ------------------------------------------------------------ utilities */

  function parseISO(value) {
    if (!value) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3]);
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function toISODate(date) {
    var d = date instanceof Date ? date : parseISO(date);
    if (!d) return '';
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function todayISO() {
    return toISODate(new Date());
  }

  function fmtDate(value) {
    var d = parseISO(value);
    if (!d) return '\u2014';
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }

  function fmtMonthYear(value) {
    var d = parseISO(value);
    if (!d) return '\u2014';
    return MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }

  function fmtNumber(n, digits) {
    var value = Number(n);
    if (!isFinite(value)) return '\u2014';
    return value.toLocaleString('en-US', {
      minimumFractionDigits: digits || 0,
      maximumFractionDigits: digits || 0
    });
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function observationLabel(id) {
    for (var i = 0; i < OBSERVATIONS.length; i++) {
      if (OBSERVATIONS[i].id === id) return OBSERVATIONS[i].label;
    }
    return id;
  }

  function isValidObservation(id) {
    return OBSERVATIONS.some(function (o) {
      return o.id === id;
    });
  }

  /* -------------------------------------------------------------- storage */

  var memory = {};
  var storageOK = true;
  var db = null;

  function readRaw(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (err) {
      storageOK = false;
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
    }
  }

  function writeRaw(key, value) {
    try {
      global.localStorage.setItem(key, value);
      return true;
    } catch (err) {
      storageOK = false;
      memory[key] = value;
      return false;
    }
  }

  function seedDB() {
    return {
      version: 1,
      createdAt: new Date().toISOString(),
      reports: SEED_REPORTS.map(function (r) {
        return JSON.parse(JSON.stringify(r));
      })
    };
  }

  function load() {
    if (db) return db;
    var raw = null;
    try {
      raw = JSON.parse(readRaw(DB_KEY) || 'null');
    } catch (err) {
      raw = null;
      MG.data.lastError = 'Saved sample reports could not be read, so the sample set was restored.';
    }
    if (raw && Array.isArray(raw.reports)) {
      db = {
        version: raw.version || 1,
        createdAt: raw.createdAt || new Date().toISOString(),
        reports: raw.reports
      };
    } else {
      db = seedDB();
      persist();
    }
    return db;
  }

  function persist() {
    if (!db) return false;
    try {
      return writeRaw(DB_KEY, JSON.stringify(db));
    } catch (err) {
      MG.data.lastError = 'Changes could not be saved in this browser.';
      return false;
    }
  }

  function resetSample() {
    db = seedDB();
    persist();
    return db;
  }

  /* --------------------------------------------------------------- lookup */

  function listSites() {
    return SITES.slice();
  }

  function getSite(id) {
    for (var i = 0; i < SITES.length; i++) {
      if (SITES[i].id === id) return SITES[i];
    }
    return null;
  }

  function listProjects() {
    return PROJECTS.slice();
  }

  function getProject(id) {
    for (var i = 0; i < PROJECTS.length; i++) {
      if (PROJECTS[i].id === id) return PROJECTS[i];
    }
    return null;
  }

  function regions() {
    var out = [];
    SITES.forEach(function (site) {
      if (out.indexOf(site.region) === -1) out.push(site.region);
    });
    return out.sort();
  }

  function reportsSorted() {
    return load()
      .reports.slice()
      .sort(function (a, b) {
        if (a.date === b.date) return a.id < b.id ? 1 : -1;
        return a.date < b.date ? 1 : -1;
      });
  }

  function latestReport(siteId) {
    var list = reportsSorted();
    for (var i = 0; i < list.length; i++) {
      if (list[i].siteId === siteId) return list[i];
    }
    return null;
  }

  /* -------------------------------------------------------------- filters */

  /* The sample series stops at DATA_END, but a report added today can be later,
     so the open-ended filter ceiling follows whichever is more recent. */
  function effectiveEnd() {
    var today = todayISO();
    return today > DATA_END ? today : DATA_END;
  }

  function defaultFilters() {
    return { location: 'all', project: 'all', from: DATA_START, to: effectiveEnd() };
  }

  function normaliseFilters(input) {
    var out = defaultFilters();
    var f = input || {};
    var validRegions = regions();
    var validProjects = PROJECTS.map(function (p) {
      return p.id;
    });

    if (f.location && (f.location === 'all' || validRegions.indexOf(f.location) !== -1)) {
      out.location = f.location;
    }
    if (f.project && (f.project === 'all' || f.project === 'none' || validProjects.indexOf(f.project) !== -1)) {
      out.project = f.project;
    }
    if (parseISO(f.from)) out.from = f.from;
    if (parseISO(f.to)) out.to = f.to;

    if (out.from > out.to) {
      var swap = out.from;
      out.from = out.to;
      out.to = swap;
    }
    return out;
  }

  function filterSites(filters) {
    var f = normaliseFilters(filters);
    return SITES.filter(function (site) {
      if (f.location !== 'all' && site.region !== f.location) return false;
      if (f.project === 'none') return !site.projectId;
      if (f.project !== 'all' && site.projectId !== f.project) return false;
      return true;
    });
  }

  function filterReports(filters) {
    var f = normaliseFilters(filters);
    var allowed = {};
    filterSites(f).forEach(function (site) {
      allowed[site.id] = true;
    });
    return reportsSorted().filter(function (report) {
      return allowed[report.siteId] && report.date >= f.from && report.date <= f.to;
    });
  }

  function projectsIn(filters) {
    var f = normaliseFilters(filters);
    var sites = filterSites(f);
    return PROJECTS.filter(function (project) {
      if (f.project !== 'all' && f.project !== project.id) return false;
      return sites.some(function (site) {
        return site.projectId === project.id;
      });
    });
  }

  /* ----------------------------------------------------------- time series */

  function seriesFor(site) {
    return YEARS.map(function (year, index) {
      return {
        year: year,
        coverHa: Math.round(site.baseCoverHa * (1 + site.coverGrowth * index + JITTER[index])),
        survival: clamp(Math.round(site.baseSurvival + site.survivalTrend * index + JITTER[index] * 8), 10, 99)
      };
    });
  }

  /** The newest sample report can override the current-year survival point. */
  function survivalFor(site, year, fallback) {
    if (year !== CURRENT_YEAR) return fallback;
    var report = latestReport(site.id);
    if (!report || String(report.date).slice(0, 4) !== String(CURRENT_YEAR)) return fallback;
    return report.survival;
  }

  function aggregateSeries(filters) {
    var f = normaliseFilters(filters);
    var sites = filterSites(f);
    var fromYear = +f.from.slice(0, 4);
    var toYear = +f.to.slice(0, 4);

    return YEARS.filter(function (year) {
      return year >= fromYear && year <= toYear;
    }).map(function (year) {
      var cover = 0;
      var weighted = 0;
      var weight = 0;

      sites.forEach(function (site) {
        var point = seriesFor(site)[year - YEARS[0]];
        cover += point.coverHa;
        var survival = survivalFor(site, year, point.survival);
        weighted += survival * site.areaHa;
        weight += site.areaHa;
      });

      return {
        year: year,
        coverHa: cover,
        survival: weight ? Math.round((weighted / weight) * 10) / 10 : 0
      };
    });
  }

  function summary(filters) {
    var f = normaliseFilters(filters);
    var sites = filterSites(f);
    var series = aggregateSeries(f);
    var reports = filterReports(f);
    var last = series[series.length - 1] || { coverHa: 0, survival: 0, year: null };
    var prev = series.length > 1 ? series[series.length - 2] : null;
    var first = series[0] || last;
    var changeHa = prev ? last.coverHa - prev.coverHa : 0;
    var changePct = prev && prev.coverHa ? (changeHa / prev.coverHa) * 100 : 0;

    return {
      siteCount: sites.length,
      totalSites: SITES.length,
      areaHa: sites.reduce(function (sum, site) {
        return sum + site.areaHa;
      }, 0),
      survival: last.survival,
      survivalDelta: Math.round((last.survival - first.survival) * 10) / 10,
      projects: projectsIn(f).length,
      changeHa: Math.round(changeHa),
      changePct: Math.round(changePct * 10) / 10,
      lastYear: last.year,
      prevYear: prev ? prev.year : null,
      reportCount: reports.length,
      latestReport: reports[0] || null,
      firstYear: first.year
    };
  }

  /* ------------------------------------------------------ report mutation */

  function validateReport(payload) {
    var p = payload || {};
    var errors = {};

    if (!parseISO(p.date)) {
      errors.date = 'Choose the date of the visit.';
    } else if (p.date > todayISO()) {
      errors.date = 'The visit date cannot be in the future.';
    } else if (p.date < DATA_START) {
      errors.date = 'Sample data starts on 1 January 2019.';
    }

    if (!p.siteId || !getSite(p.siteId)) {
      errors.siteId = 'Choose the site you visited.';
    }

    var area = Number(p.areaHa);
    if (String(p.areaHa === undefined || p.areaHa === null ? '' : p.areaHa).trim() === '') {
      errors.areaHa = 'Enter the area you surveyed in hectares.';
    } else if (!isFinite(area) || area <= 0 || area > 5000) {
      errors.areaHa = 'Use a number between 0.1 and 5,000 hectares.';
    }

    var survival = Number(p.survival);
    if (String(p.survival === undefined || p.survival === null ? '' : p.survival).trim() === '') {
      errors.survival = 'Enter the estimated survival rate.';
    } else if (!isFinite(survival) || survival < 0 || survival > 100) {
      errors.survival = 'Survival must be between 0 and 100 percent.';
    }

    var notes = String(p.notes || '').trim();
    if (notes.length < 10) errors.notes = 'Add at least a sentence of observations (10 characters or more).';
    else if (notes.length > 1200) errors.notes = 'Keep notes under 1,200 characters.';

    var recorder = String(p.recorder || '').trim();
    if (recorder.length < 2) errors.recorder = 'Enter the name of the person recording the visit.';

    var observations = Array.isArray(p.observations) ? p.observations : [];
    if (observations.some(function (id) { return typeof id !== 'string'; })) {
      errors.observations = 'One of the selected observations is not recognised.';
    }

    return errors;
  }

  function addReport(payload) {
    var errors = validateReport(payload);
    if (Object.keys(errors).length) {
      return { ok: false, errors: errors, message: 'Some details need your attention before saving.' };
    }

    var site = getSite(payload.siteId);
    var report = {
      id: 'mr-' + Date.now().toString(36),
      siteId: site.id,
      date: payload.date,
      areaHa: Math.round(Number(payload.areaHa) * 10) / 10,
      survival: Math.round(Number(payload.survival)),
      observations: (payload.observations || []).filter(isValidObservation),
      notes: String(payload.notes).trim(),
      recorder: String(payload.recorder).trim(),
      photos: (payload.photos || []).map(function (photo) {
        return { name: photo.name, alt: photo.alt || 'Monitoring photo' };
      }),
      createdAt: new Date().toISOString()
    };

    load().reports.push(report);
    var saved = persist();
    return { ok: true, report: report, site: site, persisted: saved };
  }

  /* --------------------------------------------------------------- public */

  MG.data = {
    lastError: null,
    DB_KEY: DB_KEY,
    YEARS: YEARS,
    CURRENT_YEAR: CURRENT_YEAR,
    DATA_START: DATA_START,
    DATA_END: DATA_END,
    endDate: effectiveEnd,
    OBSERVATIONS: OBSERVATIONS,

    listSites: listSites,
    getSite: getSite,
    listProjects: listProjects,
    getProject: getProject,
    regions: regions,

    reports: reportsSorted,
    latestReport: latestReport,
    addReport: addReport,
    validateReport: validateReport,
    resetSample: resetSample,
    storageAvailable: function () {
      load();
      return storageOK;
    },

    defaultFilters: defaultFilters,
    normaliseFilters: normaliseFilters,
    filterSites: filterSites,
    filterReports: filterReports,
    projectsIn: projectsIn,

    seriesFor: seriesFor,
    aggregateSeries: aggregateSeries,
    summary: summary,
    observationLabel: observationLabel,
    todayISO: todayISO
  };

  MG.fmt = {
    parseISO: parseISO,
    toISODate: toISODate,
    todayISO: todayISO,
    fmtDate: fmtDate,
    fmtMonthYear: fmtMonthYear,
    fmtNumber: fmtNumber,
    escapeHtml: escapeHtml,
    clamp: clamp,
    observationLabel: observationLabel
  };
})(window);
