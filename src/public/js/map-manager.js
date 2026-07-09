/**
 * @fileoverview Map Manager Module v2.0
 *
 * Handles the Google Maps integration for the Navigation panel.
 * Includes an interactive SVG stadium schematic map, route
 * calculation, transit options, and accessible text directions.
 *
 * ACCESSIBILITY:
 * - All map content has descriptive aria-labels
 * - Text directions provide non-visual route alternatives
 * - Map container is keyboard-focusable with tabindex="0"
 * - Transit cards are fully keyboard-navigable
 */

/* eslint-disable no-unused-vars */

/**
 * Stadium zone positions for the SVG schematic map.
 * Maps zone IDs to {x, y} coordinates on a 600x400 SVG canvas.
 */
var ZONE_POSITIONS = {
  MAIN_ENTRANCE: { x: 300, y: 380, icon: '🚪', color: '#14b8a6' },
  NORTH_STAND: { x: 300, y: 80, icon: '🏟️', color: '#3b82f6' },
  SOUTH_STAND: { x: 300, y: 320, icon: '🏟️', color: '#3b82f6' },
  EAST_STAND: { x: 500, y: 200, icon: '🏟️', color: '#3b82f6' },
  WEST_STAND: { x: 100, y: 200, icon: '🏟️', color: '#3b82f6' },
  VIP_LOUNGE: { x: 440, y: 100, icon: '⭐', color: '#f0b429' },
  MEDIA_CENTER: { x: 160, y: 300, icon: '📺', color: '#a855f7' },
  CONCOURSE_NORTH: { x: 300, y: 40, icon: '🚶', color: '#6b7aa1' },
  CONCOURSE_SOUTH: { x: 300, y: 360, icon: '🚶', color: '#6b7aa1' },
  FOOD_COURT_A: { x: 460, y: 280, icon: '🍔', color: '#f97316' },
  FOOD_COURT_B: { x: 140, y: 120, icon: '🍕', color: '#f97316' },
  FIRST_AID: { x: 80, y: 320, icon: '🏥', color: '#ef4444' },
  FAN_ZONE: { x: 500, y: 50, icon: '🎉', color: '#22c55e' },
  PARKING_LOT: { x: 540, y: 360, icon: '🅿️', color: '#6b7aa1' },
};

/**
 * Initialises the map manager module.
 *
 * Binds event listeners for the route form and transit button.
 */
function initMapManager() {
  var routeForm = document.getElementById('route-form');
  if (routeForm) {
    routeForm.addEventListener('submit', handleRouteSubmit);
  }

  var transitBtn = document.getElementById('btn-get-transit');
  if (transitBtn) {
    transitBtn.addEventListener('click', handleTransitRequest);
  }

  /* Render the SVG stadium map */
  renderStadiumSVG();
}

/**
 * Renders an interactive SVG schematic of the stadium.
 *
 * Each zone is shown as a labelled circle. The pitch area is
 * drawn in the center. This provides a visual representation
 * even without a Google Maps API key.
 */
function renderStadiumSVG() {
  var container = document.getElementById('stadium-svg-container');
  if (!container) return;

  var svg = '<svg viewBox="0 0 600 420" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;" role="img" aria-label="Stadium schematic map">';

  /* Background gradient */
  svg += '<defs>';
  svg += '<radialGradient id="pitchGlow" cx="50%" cy="50%" r="50%">';
  svg += '<stop offset="0%" stop-color="rgba(20,184,166,0.08)" />';
  svg += '<stop offset="100%" stop-color="transparent" />';
  svg += '</radialGradient>';
  svg += '<filter id="glow"><feGaussianBlur stdDeviation="3" result="coloredBlur"/>';
  svg += '<feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
  svg += '</defs>';

  /* Ambient glow */
  svg += '<rect width="600" height="420" fill="url(#pitchGlow)" />';

  /* Stadium outline (ellipse) */
  svg += '<ellipse cx="300" cy="200" rx="240" ry="160" fill="none" stroke="rgba(168,180,212,0.15)" stroke-width="2" stroke-dasharray="6,4" />';
  svg += '<ellipse cx="300" cy="200" rx="200" ry="130" fill="none" stroke="rgba(168,180,212,0.08)" stroke-width="1" />';

  /* Pitch rectangle */
  svg += '<rect x="200" y="140" width="200" height="120" rx="8" fill="rgba(20,184,166,0.05)" stroke="rgba(20,184,166,0.2)" stroke-width="1" />';
  svg += '<line x1="300" y1="140" x2="300" y2="260" stroke="rgba(20,184,166,0.15)" stroke-width="1" />';
  svg += '<circle cx="300" cy="200" r="25" fill="none" stroke="rgba(20,184,166,0.15)" stroke-width="1" />';
  svg += '<circle cx="300" cy="200" r="2" fill="rgba(20,184,166,0.3)" />';

  /* "FIFA 2026" label */
  svg += '<text x="300" y="205" text-anchor="middle" font-size="9" fill="rgba(20,184,166,0.25)" font-family="Inter, sans-serif" font-weight="700">FIFA 2026</text>';

  /* Zone markers */
  Object.keys(ZONE_POSITIONS).forEach(function (zoneId) {
    var zone = ZONE_POSITIONS[zoneId];
    var label = zoneId.replace(/_/g, ' ');

    /* Glow circle */
    svg += '<circle cx="' + zone.x + '" cy="' + zone.y + '" r="18" fill="' + zone.color + '" opacity="0.08" />';

    /* Main circle */
    svg += '<circle id="map-zone-' + zoneId + '" cx="' + zone.x + '" cy="' + zone.y + '" r="12" ' +
      'fill="rgba(6,9,24,0.8)" stroke="' + zone.color + '" stroke-width="2" ' +
      'style="cursor:pointer;transition:all 0.2s" ' +
      'onmouseenter="this.setAttribute(\'r\',\'15\');this.setAttribute(\'stroke-width\',\'3\')" ' +
      'onmouseleave="this.setAttribute(\'r\',\'12\');this.setAttribute(\'stroke-width\',\'2\')" />';

    /* Icon text */
    svg += '<text x="' + zone.x + '" y="' + (zone.y + 4) + '" text-anchor="middle" font-size="10" fill="white" pointer-events="none">' + zone.icon + '</text>';

    /* Label below */
    var labelY = zone.y + 28;
    svg += '<text x="' + zone.x + '" y="' + labelY + '" text-anchor="middle" font-size="7" fill="rgba(168,180,212,0.7)" font-family="Inter, sans-serif" pointer-events="none">' +
      label.substring(0, 14) + '</text>';
  });

  svg += '</svg>';
  container.innerHTML = svg;
}

/**
 * Draws an animated route line between two zones on the SVG map.
 *
 * @param {string} originZone — Origin zone ID.
 * @param {string} destZone — Destination zone ID.
 */
function drawRouteOnSVG(originZone, destZone) {
  var svgEl = document.querySelector('#stadium-svg-container svg');
  if (!svgEl) return;

  /* Remove any previous route line */
  var existing = document.getElementById('route-line');
  if (existing) existing.remove();
  var existingDot = document.getElementById('route-dot');
  if (existingDot) existingDot.remove();

  var origin = ZONE_POSITIONS[originZone];
  var dest = ZONE_POSITIONS[destZone];
  if (!origin || !dest) return;

  /* Create animated dashed line */
  var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.id = 'route-line';
  line.setAttribute('x1', origin.x);
  line.setAttribute('y1', origin.y);
  line.setAttribute('x2', dest.x);
  line.setAttribute('y2', dest.y);
  line.setAttribute('stroke', '#14b8a6');
  line.setAttribute('stroke-width', '2.5');
  line.setAttribute('stroke-dasharray', '8,6');
  line.setAttribute('stroke-linecap', 'round');
  line.setAttribute('filter', 'url(#glow)');

  /* Animate the dash offset */
  var animate = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
  animate.setAttribute('attributeName', 'stroke-dashoffset');
  animate.setAttribute('values', '0;-28');
  animate.setAttribute('dur', '1s');
  animate.setAttribute('repeatCount', 'indefinite');
  line.appendChild(animate);
  svgEl.appendChild(line);

  /* Animate a dot along the path */
  var dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  dot.id = 'route-dot';
  dot.setAttribute('r', '4');
  dot.setAttribute('fill', '#14b8a6');
  dot.setAttribute('filter', 'url(#glow)');

  var animX = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
  animX.setAttribute('attributeName', 'cx');
  animX.setAttribute('values', origin.x + ';' + dest.x);
  animX.setAttribute('dur', '2s');
  animX.setAttribute('repeatCount', 'indefinite');
  dot.appendChild(animX);

  var animY = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
  animY.setAttribute('attributeName', 'cy');
  animY.setAttribute('values', origin.y + ';' + dest.y);
  animY.setAttribute('dur', '2s');
  animY.setAttribute('repeatCount', 'indefinite');
  dot.appendChild(animY);

  svgEl.appendChild(dot);

  /* Highlight origin and destination circles */
  highlightZone(originZone, '#22c55e');
  highlightZone(destZone, '#ef4444');
}

/**
 * Highlights a zone on the SVG map by changing its stroke colour.
 *
 * @param {string} zoneId — Zone ID.
 * @param {string} color — Highlight colour.
 */
function highlightZone(zoneId, color) {
  var circle = document.getElementById('map-zone-' + zoneId);
  if (circle) {
    circle.setAttribute('stroke', color);
    circle.setAttribute('stroke-width', '3');
    circle.setAttribute('r', '14');
  }
}

/**
 * Resets all zone highlights on the SVG map.
 */
function resetZoneHighlights() {
  Object.keys(ZONE_POSITIONS).forEach(function (zoneId) {
    var circle = document.getElementById('map-zone-' + zoneId);
    if (circle) {
      circle.setAttribute('stroke', ZONE_POSITIONS[zoneId].color);
      circle.setAttribute('stroke-width', '2');
      circle.setAttribute('r', '12');
    }
  });
}

/**
 * Handles the route form submission.
 *
 * @param {Event} event — The form submit event.
 */
async function handleRouteSubmit(event) {
  event.preventDefault();

  var stadiumSelect = document.getElementById('stadium-select');
  var originSelect = document.getElementById('route-origin');
  var destinationSelect = document.getElementById('route-destination');
  var preferenceSelect = document.getElementById('route-preference');
  var directionsEl = document.getElementById('route-directions');
  var submitBtn = document.getElementById('btn-calculate-route');

  var stadiumId = stadiumSelect ? stadiumSelect.value : 'metlife';
  var origin = originSelect ? originSelect.value : '';
  var destination = destinationSelect ? destinationSelect.value : '';
  var preference = preferenceSelect ? preferenceSelect.value : 'FASTEST';

  if (!origin || !destination) {
    directionsEl.innerHTML =
      '<div class="alert-item severity-WARNING">⚠️ Please select both origin and destination zones.</div>';
    return;
  }

  if (origin === destination) {
    directionsEl.innerHTML =
      '<div class="alert-item severity-INFO">📋 Origin and destination are the same zone.</div>';
    return;
  }

  /* Disable button during request */
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="loading-spinner" aria-hidden="true"></span> <span>Calculating...</span>';
  directionsEl.innerHTML = '<div class="empty-state empty-state--small"><p>🔄 Calculating route...</p></div>';

  /* Reset highlights and draw preview line immediately */
  resetZoneHighlights();
  drawRouteOnSVG(origin, destination);

  try {
    var data = await apiRequest('/api/navigate/route', {
      method: 'POST',
      body: JSON.stringify({
        stadiumId: stadiumId,
        origin: origin,
        destination: destination,
        preference: preference,
      }),
    });

    var route = data.data;
    renderRouteDirections(route);
  } catch (error) {
    directionsEl.innerHTML =
      '<div class="alert-item severity-WARNING">⚠️ ' + escapeHtml(error.message) + '</div>';
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<span class="btn-icon" aria-hidden="true">🧭</span> <span>Calculate Route</span> <span class="btn-shimmer" aria-hidden="true"></span>';
  }
}

/**
 * Renders step-by-step text directions for accessibility.
 *
 * @param {object} route — The route object from the API.
 */
function renderRouteDirections(route) {
  var directionsEl = document.getElementById('route-directions');
  if (!directionsEl) return;

  var minutes = Math.ceil(route.estimatedDurationSeconds / 60);
  var accessible = route.isAccessible ? ' ♿ Wheelchair Accessible' : '';

  var html =
    '<div class="route-summary" role="status">' +
    '<strong>📍 ' + escapeHtml(route.origin.replace(/_/g, ' ')) +
    ' → ' + escapeHtml(route.destination.replace(/_/g, ' ')) + '</strong>' +
    '<br>⏱ ' + minutes + ' min' + (minutes !== 1 ? 's' : '') +
    ' · 📏 ' + route.distanceMeters + 'm' + accessible +
    '</div>';

  html += '<div class="direction-steps" aria-label="Step-by-step directions">';

  route.textDirections.forEach(function (step, index) {
    html +=
      '<div class="direction-step">' +
      '<span class="direction-step-number" aria-hidden="true">' + (index + 1) + '</span>' +
      '<span>' + escapeHtml(step) + '</span>' +
      '</div>';
  });

  html += '</div>';
  directionsEl.innerHTML = html;
}

/**
 * Handles the "Show Transit Options" button click.
 */
async function handleTransitRequest() {
  var btn = document.getElementById('btn-get-transit');
  var container = document.getElementById('transit-content');
  var stadiumSelect = document.getElementById('stadium-select');
  var stadiumId = stadiumSelect ? stadiumSelect.value : 'metlife';

  btn.disabled = true;
  btn.innerHTML = '<span class="loading-spinner" aria-hidden="true"></span> <span>Loading...</span>';

  try {
    var data = await apiRequest('/api/navigate/transit/' + stadiumId);
    var options = data.data;

    var modeIcons = {
      Train: '🚆',
      Bus: '🚌',
      Metro: '🚇',
      Ferry: '⛴️',
      Tram: '🚊',
    };

    container.innerHTML = options
      .map(function (opt) {
        var icon = modeIcons[opt.mode] || '🚌';
        var arrivalTime = new Date(opt.arrivalTime).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });

        return (
          '<div class="transit-card" role="article" aria-label="' +
          escapeHtml(opt.mode) + ': ' + escapeHtml(opt.lineName) + ', arriving at ' + arrivalTime + '">' +
          '<div class="transit-icon" aria-hidden="true">' + icon + '</div>' +
          '<div class="transit-info">' +
          '<div class="transit-line">' + escapeHtml(opt.lineName) + '</div>' +
          '<div class="transit-details">' +
          '📍 ' + escapeHtml(opt.nearestStop) + ' → Gate ' + escapeHtml(opt.recommendedGate) +
          '<br>🚶 ' + opt.walkingTimeToGateMinutes + ' min walk to gate' +
          '</div>' +
          '</div>' +
          '<div class="transit-time">' + opt.estimatedDurationMinutes + '<span style="font-size:0.65rem;color:var(--color-text-muted);font-weight:400;display:block;">min</span></div>' +
          '</div>'
        );
      })
      .join('');
  } catch (error) {
    container.innerHTML =
      '<div class="alert-item severity-WARNING">⚠️ ' + escapeHtml(error.message) + '</div>';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon" aria-hidden="true">🔍</span> <span>Show Transit Options</span>';
  }
}
