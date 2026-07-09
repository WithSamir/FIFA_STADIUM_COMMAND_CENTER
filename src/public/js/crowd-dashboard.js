/**
 * @fileoverview Crowd Dashboard Module v2.0
 *
 * Manages the real-time crowd density visualisation on the dashboard.
 * Renders zone density cards with colour-coded indicators, animated
 * stats counters, ring charts, and handles the "Analyze Crowd" button.
 *
 * ACCESSIBILITY:
 * - Zone cards use non-colour-only indicators (icon + text label)
 * - AI summary updates use aria-live="polite"
 * - Critical alerts use aria-live="assertive"
 * - All dynamic content is escaped before DOM insertion
 */

/* eslint-disable no-unused-vars */

/**
 * Severity icons for visual + textual indicators.
 * Uses both icon and text so colour-blind users can identify severity.
 */
var SEVERITY_ICONS = {
  INFO: '📋',
  WARNING: '⚠️',
  URGENT: '🔴',
  EMERGENCY: '🚨',
};

/**
 * Density level display configuration.
 * Each level has a colour (for the progress bar) and a label
 * (for screen readers and colour-blind users).
 */
var DENSITY_CONFIG = {
  LOW: { color: '#22c55e', label: '● Low', cssClass: 'density-low' },
  MODERATE: { color: '#3b82f6', label: '■ Moderate', cssClass: 'density-moderate' },
  HIGH: { color: '#f97316', label: '▲ High', cssClass: 'density-high' },
  CRITICAL: { color: '#ef4444', label: '✦ Critical', cssClass: 'density-critical' },
};

/**
 * Initialises the crowd dashboard module.
 *
 * Binds event listeners and renders the initial zone grid.
 */
function initCrowdDashboard() {
  var analyzeBtn = document.getElementById('btn-analyze-crowd');
  if (analyzeBtn) {
    analyzeBtn.addEventListener('click', handleAnalyzeCrowd);
  }

  /* Render initial empty zone grid */
  renderZoneGrid([]);
}

/**
 * Animates a number counting up from 0 to target value.
 *
 * @param {HTMLElement} el — The element to update.
 * @param {number} target — The target number.
 * @param {string} [suffix] — Optional suffix (e.g., '%').
 * @param {number} [duration] — Animation duration in ms.
 */
function animateCounter(el, target, suffix, duration) {
  suffix = suffix || '';
  duration = duration || 1000;
  var start = 0;
  var startTime = performance.now();

  function step(currentTime) {
    var elapsed = currentTime - startTime;
    var progress = Math.min(elapsed / duration, 1);

    /* Ease out cubic for smooth deceleration */
    var eased = 1 - Math.pow(1 - progress, 3);
    var current = Math.round(eased * target);

    el.textContent = current.toLocaleString() + suffix;

    if (progress < 1) {
      requestAnimationFrame(step);
    }
  }

  requestAnimationFrame(step);
}

/**
 * Updates the ring chart SVG to show a percentage.
 *
 * @param {number} percentage — The percentage (0-100).
 */
function updateRingChart(percentage) {
  var ringFill = document.querySelector('.ring-fill');
  if (ringFill) {
    ringFill.setAttribute('stroke-dasharray', percentage + ', 100');

    /* Change colour based on capacity threshold */
    if (percentage >= 90) {
      ringFill.style.stroke = '#ef4444';
    } else if (percentage >= 70) {
      ringFill.style.stroke = '#f97316';
    } else {
      ringFill.style.stroke = '#14b8a6';
    }
  }
}

/**
 * Updates the top stats row with data from the analysis.
 *
 * @param {object} report — The crowd analysis report.
 */
function updateStatsRow(report) {
  var totalFans = 0;
  var totalCapacity = 0;

  if (report.zoneDensities) {
    report.zoneDensities.forEach(function (d) {
      totalFans += d.currentCount;
      totalCapacity += d.maxCapacity;
    });
  }

  var capacityPct = totalCapacity > 0 ? Math.round((totalFans / totalCapacity) * 100) : 0;
  var alertCount = report.alerts ? report.alerts.length : 0;

  /* Animate counters */
  var fansEl = document.getElementById('stat-value-fans');
  var capEl = document.getElementById('stat-value-capacity');
  var alertsEl = document.getElementById('stat-value-alerts');
  var aiEl = document.getElementById('stat-value-ai');

  if (fansEl) animateCounter(fansEl, totalFans, '', 1200);
  if (capEl) animateCounter(capEl, capacityPct, '%', 1000);
  if (alertsEl) alertsEl.textContent = alertCount;
  if (aiEl) {
    aiEl.textContent = 'Active';
    aiEl.style.color = '#14b8a6';
  }

  /* Update ring chart */
  updateRingChart(capacityPct);

  /* Update alert count badge */
  var alertBadge = document.getElementById('alert-count-badge');
  if (alertBadge) {
    alertBadge.textContent = alertCount;
    alertBadge.style.background = alertCount > 0 ? '#ef4444' : '#22c55e';
  }

  /* Update AI pulse colour */
  var aiPulse = document.getElementById('ai-pulse');
  if (aiPulse) {
    aiPulse.style.background = '#14b8a6';
  }

  /* Update ticker */
  var tickerFans = document.getElementById('ticker-fans');
  var tickerInsights = document.getElementById('ticker-insights');
  if (tickerFans) tickerFans.textContent = totalFans.toLocaleString();
  if (tickerInsights) tickerInsights.textContent = 'Analysis Complete';
}

/**
 * Handles the "Analyze Crowd" button click.
 *
 * Calls the backend crowd analysis API with the selected stadium,
 * then renders the AI summary, alerts, zone densities, and
 * redistribution recommendations.
 */
async function handleAnalyzeCrowd() {
  var btn = document.getElementById('btn-analyze-crowd');
  var summaryContent = document.getElementById('ai-summary-content');
  var stadiumSelect = document.getElementById('stadium-select');
  var stadiumId = stadiumSelect ? stadiumSelect.value : 'metlife';

  /* Disable button during request to prevent double-clicks */
  btn.disabled = true;
  btn.innerHTML = '<span class="loading-spinner" aria-hidden="true"></span> <span>Analyzing...</span>';

  /* Update aria-live region with loading state */
  summaryContent.innerHTML = '<div class="empty-state empty-state--small"><p>🔄 Analyzing crowd conditions via Gemini AI... Please wait.</p></div>';

  /* Dim the old data to show it's stale */
  var zoneGrid = document.getElementById('zone-grid');
  var alertsContent = document.getElementById('alerts-content');
  if (zoneGrid) zoneGrid.classList.add('loading-overlay');
  if (alertsContent) alertsContent.classList.add('loading-overlay');

  try {
    var data = await apiRequest('/api/crowd/analyze', {
      method: 'POST',
      body: JSON.stringify({
        stadiumId: stadiumId,
        matchId: 'FWC2026-GS-A1',
        stadiumName: stadiumSelect.options[stadiumSelect.selectedIndex].text,
      }),
    });

    var report = data.data;

    /* Render AI Summary — updates aria-live="polite" region */
    summaryContent.innerHTML =
      '<p class="ai-summary-text">' + escapeHtml(report.aiSummary) + '</p>' +
      '<p class="zone-stats" style="margin-top: 0.5rem; font-family: var(--font-mono); font-size: 0.75rem; color: var(--color-text-muted);">' +
      '🕐 Generated at: ' + new Date(report.generatedAt).toLocaleTimeString() + '</p>';

    /* Render alerts — updates aria-live="assertive" region */
    renderAlerts(report.alerts);

    /* Render zone density grid */
    renderZoneGrid(report.zoneDensities);

    /* Render redistribution recommendations */
    renderRedistributions(report.redistributions);

    /* Update top stats row */
    updateStatsRow(report);
  } catch (error) {
    summaryContent.innerHTML =
      '<div class="alert-item severity-WARNING">' +
      '<div class="alert-title">⚠️ Analysis Unavailable</div>' +
      '<div class="alert-description">' + escapeHtml(error.message) + '</div></div>';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon" aria-hidden="true">📊</span> <span>Analyze Crowd</span> <span class="btn-shimmer" aria-hidden="true"></span>';
    
    /* Remove dimming */
    if (zoneGrid) zoneGrid.classList.remove('loading-overlay');
    if (alertsContent) alertsContent.classList.remove('loading-overlay');
  }
}

/**
 * Renders the zone density grid with visual indicators.
 *
 * Each zone card includes:
 * - Zone name with emoji icon
 * - Occupancy count and percentage
 * - Animated colour-coded progress bar
 * - Text label with shape indicator (non-colour-only)
 *
 * @param {Array} densities — Array of zone density objects.
 */
function renderZoneGrid(densities) {
  var grid = document.getElementById('zone-grid');
  if (!grid) return;

  if (!densities || densities.length === 0) {
    grid.innerHTML =
      '<div class="empty-state empty-state--small" role="listitem"><p>Run a crowd analysis to view zone densities.</p></div>';
    return;
  }

  var ZONE_ICONS = {
    'MAIN_ENTRANCE': '🚪',
    'NORTH_STAND': '🏟️',
    'SOUTH_STAND': '🏟️',
    'EAST_STAND': '🏟️',
    'WEST_STAND': '🏟️',
    'VIP_LOUNGE': '⭐',
    'FOOD_COURT_A': '🍔',
    'FOOD_COURT_B': '🍕',
    'FIRST_AID': '🏥',
    'FAN_ZONE': '🎉',
    'PARKING_LOT': '🅿️',
    'CONCOURSE_NORTH': '🚶',
    'CONCOURSE_SOUTH': '🚶',
    'CONCOURSE_EAST': '🚶',
    'CONCOURSE_WEST': '🚶',
    'MEDIA_CENTER': '📺',
  };

  grid.innerHTML = densities
    .map(function (d, index) {
      var config = DENSITY_CONFIG[d.level] || DENSITY_CONFIG.LOW;
      var zoneName = d.zone.replace(/_/g, ' ');
      var icon = ZONE_ICONS[d.zone] || '📍';
      /* Stagger animation delay for visual cascade effect */
      var delay = index * 60;

      return (
        '<div class="zone-card" data-density="' + escapeHtml(d.level) + '" role="listitem" ' +
        'aria-label="' + escapeHtml(zoneName) + ': ' + d.occupancyPercentage + '% occupied, ' + escapeHtml(d.level) + ' density" ' +
        'style="animation-delay: ' + delay + 'ms;">' +
        '<div class="zone-name">' + icon + ' ' + escapeHtml(zoneName) + '</div>' +
        '<div class="zone-stats">' + d.currentCount.toLocaleString() + ' / ' + d.maxCapacity.toLocaleString() + ' (' + d.occupancyPercentage + '%)</div>' +
        '<div class="zone-bar" role="progressbar" aria-valuenow="' + d.occupancyPercentage + '" aria-valuemin="0" aria-valuemax="100" aria-label="Occupancy">' +
        '<div class="zone-bar-fill" style="width: ' + d.occupancyPercentage + '%; background: ' + config.color + ';"></div>' +
        '</div>' +
        '<div class="zone-density-label ' + config.cssClass + '">' +
        '<span class="zone-density-icon" aria-hidden="true"></span>' +
        escapeHtml(config.label) +
        '</div>' +
        '</div>'
      );
    })
    .join('');
}

/**
 * Renders crowd alerts in the aria-live="assertive" region.
 *
 * @param {Array} alerts — Array of alert objects from the API.
 */
function renderAlerts(alerts) {
  var container = document.getElementById('alerts-content');
  if (!container) return;

  if (!alerts || alerts.length === 0) {
    container.innerHTML =
      '<div class="empty-state empty-state--small"><p>✅ No active alerts. Stadium operations are running smoothly.</p></div>';
    return;
  }

  container.innerHTML = alerts
    .map(function (alert) {
      var icon = SEVERITY_ICONS[alert.severity] || '📋';
      return (
        '<div class="alert-item severity-' + escapeHtml(alert.severity) + '" role="alert">' +
        '<div class="alert-title">' + icon + ' ' + escapeHtml(alert.title) + '</div>' +
        '<div class="alert-description">' + escapeHtml(alert.description) + '</div>' +
        '<div class="alert-recommendation">💡 ' + escapeHtml(alert.recommendation) + '</div>' +
        '</div>'
      );
    })
    .join('');
}

/**
 * Renders gate redistribution recommendation cards.
 *
 * @param {Array} redistributions — Array of redistribution objects.
 */
function renderRedistributions(redistributions) {
  var container = document.getElementById('redistribute-content');
  if (!container) return;

  if (!redistributions || redistributions.length === 0) {
    container.innerHTML =
      '<div class="empty-state empty-state--small"><p>No gate redistribution needed at this time.</p></div>';
    return;
  }

  container.innerHTML = redistributions
    .map(function (r) {
      return (
        '<div class="redistribute-card">' +
        '<div class="redistribute-arrow" aria-hidden="true">➡️</div>' +
        '<div class="redistribute-info">' +
        '<div class="redistribute-gates">Gate ' + escapeHtml(r.fromGateId) + ' → Gate ' + escapeHtml(r.toGateId) + '</div>' +
        '<div class="redistribute-rationale">' + escapeHtml(r.rationale) + '</div>' +
        '</div>' +
        '<div class="redistribute-shift">~' + r.estimatedShift + '/min</div>' +
        '</div>'
      );
    })
    .join('');
}
