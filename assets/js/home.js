/* Klarock: portada (es / en / zh). Buscador, inventario con filtros y mapa, menú y formulario.
   Datos en assets/data/propiedades.js; textos en <script type="application/json" id="kl-i18n">. */
(function () {
  'use strict';
  var T = JSON.parse(document.getElementById('kl-i18n').textContent);
  var L = T.lang;
  var P = window.KLAROCK_PROPERTIES || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var AREAS = { a1: [0, 1000], a2: [1000, 5000], a3: [5000, 20000], a4: [20000, Infinity] };
  var KEYS = { op: 'op', clase: 'type', edo: 'state', m2: 'area' };   // URL parameter -> filter
  var state = { op: '', type: '', state: '', area: '', sort: 'rank' };

  /* ---------- menu ---------- */
  var menuBtn = $('#menu-btn'), menu = $('#mobile-menu');
  function toggleMenu(open) {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  menuBtn.addEventListener('click', function () { toggleMenu(menu.hidden); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { toggleMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggleMenu(false); });

  /* ---------- inventory ---------- */
  function matches(p) {
    if (state.op && p.op !== state.op && p.op !== 'consultar') return false;
    if (state.type && p.type !== state.type) return false;
    if (state.state && p.state !== state.state) return false;
    if (state.area) { var r = AREAS[state.area]; if (r && !(p.max >= r[0] && p.min < r[1])) return false; }
    return true;
  }
  function sorter(a, b) {
    if (state.sort === 'big') return b.max - a.max;
    if (state.sort === 'small') return a.min - b.min;
    return a.rank - b.rank;
  }
  function card(p) {
    var img = p.img
      ? '<img src="' + p.img.s + '" srcset="' + p.img.s + ' 640w, ' + p.img.l + ' ' + p.img.w + 'w" sizes="(min-width: 960px) 260px, (min-width: 640px) 45vw, 92vw" alt="' + esc(p.name[L]) + '" loading="lazy" decoding="async">'
      : '';
    var status = p.available ? '' : '<span class="tag tag-alt">' + esc(p.status[L]) + '</span>';
    return '<article class="card" data-id="' + p.id + '">' +
      '<a class="card-media" href="' + p.url[L] + '" tabindex="-1" aria-hidden="true">' + img + '</a>' +
      '<div class="card-body">' +
      '<p class="tags"><span class="tag">' + esc(T.op[p.op]) + '</span>' + status + '</p>' +
      '<h3><a href="' + p.url[L] + '">' + esc(p.name[L]) + '</a></h3>' +
      '<p class="card-city">' + esc(p.city[L]) + '</p>' +
      '<dl class="card-facts"><div><dt>' + esc(T.area) + '</dt><dd>' + esc(p.size[L]) + '</dd></div>' +
      '<div><dt>' + esc(T.kind) + '</dt><dd>' + esc(T.types[p.type]) + '</dd></div></dl>' +
      '</div></article>';
  }
  function parkCard(units) {
    var lo = Math.min.apply(null, units.map(function (u) { return u.min; }));
    var hi = Math.max.apply(null, units.map(function (u) { return u.max; }));
    var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
    var rows = units.map(function (u) {
      return '<tr><td><a href="' + u.url[L] + '">' + esc(u.unit.name) + '</a></td><td>' + esc(u.unit.park) + '</td><td class="town">' + esc(u.unit.town) + '</td><td class="num">' + esc(u.unit.built) + '</td></tr>';
    }).join('');
    return '<article class="park" data-id="park">' +
      '<div class="park-media" aria-hidden="true"><strong>' + units.length + '</strong><span>' + esc(T.park_media) + '</span></div>' +
      '<div class="park-body"><p class="tags"><span class="tag">' + esc(T.op.renta) + '</span></p>' +
      '<h3>' + esc(T.park_title.replace('{n}', units.length)) + '</h3>' +
      '<p class="card-city">' + esc(T.park_where) + ' · ' + fmt(lo) + ' – ' + fmt(hi) + ' m²</p>' +
      '<details' + (state.state === 'jal' ? ' open' : '') + '><summary>' + esc(T.park_open) + '</summary>' +
      '<table><thead><tr><th scope="col">' + esc(T.unit) + '</th><th scope="col">' + esc(T.park) + '</th><th scope="col" class="town">' + esc(T.town) + '</th><th scope="col" class="num">' + esc(T.built) + '</th></tr></thead><tbody>' + rows + '</tbody></table></details></div></article>';
  }
  var list = $('#propiedades-grid'), count = $('#propiedades-count'), empty = $('#propiedades-empty');
  function render() {
    var found = P.filter(matches);
    var singles = found.filter(function (p) { return !p.unit; }).sort(sorter);
    var units = found.filter(function (p) { return p.unit; }).sort(sorter);
    list.innerHTML = singles.map(card).join('') + (units.length ? parkCard(units) : '');
    empty.hidden = found.length > 0;
    count.textContent = (found.length === P.length ? T.count_all : T.count_some).replace('{n}', found.length).replace('{t}', P.length);
    drawMarkers(found);
  }
  function syncControls() {
    $$('[data-filter]').forEach(function (el) { el.value = state[el.getAttribute('data-filter')]; });
    $$('[data-op]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-op') === state.op)); });
  }
  function syncUrl() {
    var q = new URLSearchParams(location.search);
    Object.keys(KEYS).forEach(function (k) { if (state[KEYS[k]]) q.set(k, state[KEYS[k]]); else q.delete(k); });
    var s = q.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
  }
  function apply() { syncControls(); syncUrl(); render(); }

  var initial = new URLSearchParams(location.search);
  Object.keys(KEYS).forEach(function (k) { if (initial.get(k)) state[KEYS[k]] = initial.get(k); });
  $$('[data-filter]').forEach(function (el) {
    el.addEventListener('change', function () { state[el.getAttribute('data-filter')] = el.value; apply(); });
  });
  $$('[data-op]').forEach(function (b) {
    b.addEventListener('click', function () { state.op = b.getAttribute('data-op'); apply(); });
  });
  $('#filtros-limpiar').addEventListener('click', function () { state.op = state.type = state.state = state.area = ''; state.sort = 'rank'; apply(); });

  var hero = $('#hero-search');
  hero.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = new FormData(hero);
    state.op = f.get('op') || ''; state.type = f.get('clase') || ''; state.state = f.get('edo') || ''; state.area = f.get('m2') || '';
    apply();
    try { if (typeof window.gtag === 'function') window.gtag('event', 'search_properties', { operation: state.op || 'all', property_type: state.type || 'all', region: state.state || 'all', size: state.area || 'all' }); } catch (err) {}
    $('#propiedades').scrollIntoView();
  });
  $$('[data-city]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); state.op = state.type = state.area = ''; state.state = a.getAttribute('data-city'); apply(); $('#propiedades').scrollIntoView(); });
  });

  /* ---------- map ---------- */
  var map, layer, markers = {};
  var mapEl = $('#properties-map');
  function initMap() {
    if (!mapEl || typeof window.L === 'undefined') return;
    map = window.L.map(mapEl, { scrollWheelZoom: false }).setView([23.6, -102.5], 5);
    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors', maxZoom: 19 }).addTo(map);
    layer = window.L.layerGroup().addTo(map);
  }
  function drawMarkers(found) {
    if (!map) return;
    layer.clearLayers(); markers = {};
    var points = {};
    found.forEach(function (p) {
      if (!p.lat || !p.lng) return;
      var k = p.lat + ',' + p.lng;
      (points[k] = points[k] || []).push(p);
    });
    var bounds = [];
    Object.keys(points).forEach(function (k) {
      var group = points[k], p = group[0];
      var icon = window.L.divIcon({ className: 'pin', html: '<span>' + (group.length > 1 ? group.length : '') + '</span>', iconSize: [28, 28], iconAnchor: [14, 14] });
      var html = '<div class="pop">' + group.slice(0, 8).map(function (g) { return '<a href="' + g.url[L] + '">' + esc(g.name[L]) + '</a>'; }).join('') + '<p>' + esc(p.city[L]) + '</p></div>';
      var m = window.L.marker([p.lat, p.lng], { icon: icon, title: p.name[L] }).bindPopup(html).addTo(layer);
      group.forEach(function (g) { markers[g.unit ? 'park' : g.id] = m; });
      bounds.push([p.lat, p.lng]);
    });
    if (bounds.length > 1) map.fitBounds(bounds, { padding: [32, 32], maxZoom: 8 });
    else if (bounds.length === 1) map.setView(bounds[0], 9);
  }
  function highlight(id, on) {
    var m = markers[id];
    if (m && m.getElement()) m.getElement().classList.toggle('pin-on', on);
  }
  ['mouseover', 'focusin'].forEach(function (ev) { list.addEventListener(ev, function (e) { var c = e.target.closest('[data-id]'); if (c) highlight(c.getAttribute('data-id'), true); }); });
  ['mouseout', 'focusout'].forEach(function (ev) { list.addEventListener(ev, function (e) { var c = e.target.closest('[data-id]'); if (c) highlight(c.getAttribute('data-id'), false); }); });
  var mapBtn = $('#ver-mapa');
  mapBtn.addEventListener('click', function () {
    var open = !document.body.classList.contains('map-open');
    document.body.classList.toggle('map-open', open);
    mapBtn.setAttribute('aria-pressed', String(open));
    mapBtn.textContent = open ? T.map_hide : T.map_show;
    if (open && map) { map.invalidateSize(); drawMarkers(P.filter(matches)); }
  });

  initMap();
  apply();
  if (initial.get('op') || initial.get('clase') || initial.get('edo') || initial.get('m2')) $('#propiedades').scrollIntoView();

  /* ---------- contact form (Formspree), with prefill from property pages ---------- */
  var form = $('#contact-form'), submit = $('#contact-submit'), error = $('#contact-error'), success = $('#contact-success');
  (function prefill() {
    var q = new URLSearchParams(location.search);
    var id = q.get('propiedad_id');
    if (!id) return;
    var name = q.get('propiedad') || '', where = q.get('ubicacion') || '', operation = q.get('operacion') || '', origin = q.get('origen') || '';
    $('#field-property-id').value = id;
    $('#field-property-name').value = name;
    $('#field-property-url').value = origin ? new URL(origin, location.href).href : '';
    var msg = form.elements.mensaje;
    if (msg && !msg.value) msg.value = T.prefill.replace('{name}', name).replace('{id}', id).replace('{where}', where);
    var need = form.elements.necesidad;
    if (need) need.selectedIndex = operation === 'Venta' ? 2 : 3;
  })();
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    error.hidden = true;
    submit.disabled = true;
    submit.textContent = T.sending;
    fetch('https://formspree.io/f/mgogjlkw', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error('submit failed');
      form.hidden = true;
      success.hidden = false;
      try {
        var lead = { property_id: form.elements.property_id.value || undefined, property_name: form.elements.property_name.value || undefined, necesidad: form.elements.necesidad.value || undefined };
        if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead_property', lead);
        if (typeof window.fbq === 'function') {
          window.fbq('trackCustom', 'generate_lead_property', lead);
          var meta = {};
          if (lead.property_name) meta.content_name = lead.property_name;
          if (lead.necesidad) meta.content_category = lead.necesidad;
          window.fbq('track', 'Lead', meta);
        }
      } catch (err) { /* tracking must never break the confirmation */ }
    }).catch(function () {
      error.hidden = false;
      submit.disabled = false;
      submit.textContent = T.send;
    });
  });
})();
