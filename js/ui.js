'use strict';
/* Shared UI primitives: icons, pills, maps, toast. */
const ic = (p, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>', receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M15 18l-6-6 6-6"/>', chev: '<path d="M9 18l6-6-6-6"/>', check: '<path d="M5 12l5 5L20 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>', pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  car: '<path d="M5 16v-5l2-5h10l2 5v5"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="16" r="1.5"/><circle cx="16.5" cy="16" r="1.5"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  bank: '<path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>', card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17h.01"/>', route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3 3 0 000-6H8a3 3 0 010-6h8"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  bell: '<path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 004 0"/>', swap: '<path d="M7 4l-4 4 4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  up: '<path d="M18 15l-6-6-6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>', gps: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  msg: '<path d="M21 12a8 8 0 01-11.6 7.1L3 21l1.9-6.4A8 8 0 1121 12z"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
};
const pill = (s, cls) => `<span class="pill ${cls || STATUS_PILL[s] || 'grey'}">${esc(s)}</span>`;
const TIER = { A: ['GPS-verified', 'green'], B: ['Map route', 'blue'], C: ['Manual', 'amber'] };
const tierPill = t => `<span class="pill ${TIER[t][1]}">${ic(t === 'A' ? I.gps : t === 'B' ? I.route : I.edit, 12)} ${TIER[t][0]}</span>`;
const riskPill = r => `<span class="pill ${r.band === 'High' ? 'red' : r.band === 'Medium' ? 'amber' : 'green'}"><span class="dot"></span>${r.band} · ${r.score}</span>`;
const avatar = (u, s = 32) => `<span class="av" style="background:${u.color};width:${s}px;height:${s}px;font-size:${Math.round(s * .38)}px">${initials(u.name)}</span>`;
const short = id => PL[id].short;
const routeTxt = c => `${short(c.ids[0])} → ${c.stops && c.stops.length ? c.stops.map(short).join(' → ') + ' → ' : ''}${short(c.to || c.ids[c.ids.length - 1])}${c.roundTrip ? ' ⇄' : ''}`;
const opt = (v, label, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`;
const tgl = (on, a, extra = '') => `<button class="tgl ${on ? 'on' : ''}" data-a="${a}" ${extra} aria-pressed="${on}"></button>`;
let toastT;
function toast(m) { const t = document.getElementById('toast'); t.innerHTML = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }

/* Maps: <div class="map" data-map="id,id,id"> rendered with Leaflet after each render. */
let MAPS = [];
function destroyMaps() { MAPS.forEach(m => { try { m.remove(); } catch (e) { /* gone */ } }); MAPS = []; }
function baseMap(el, interactive) {
  const m = L.map(el, { zoomControl: false, attributionControl: true, scrollWheelZoom: false, dragging: interactive, doubleClickZoom: interactive, touchZoom: interactive, boxZoom: false, keyboard: false });
  m.attributionControl.setPrefix(false); let errs = 0; const tl = L.tileLayer(TILE, { maxZoom: 18, attribution: 'Tiles © Esri' }).addTo(m);
  tl.on('tileerror', () => { if (++errs === 3) { tl.setUrl(TILE_BACKUP); m.attributionControl.removeAttribution('Tiles © Esri').addAttribution('© OpenStreetMap'); } }); MAPS.push(m); return m;
}
const dotM = (m, p, color, r = 7) => L.circleMarker([p.lat, p.lng], { radius: r, color: '#fff', weight: 2.5, fillColor: color, fillOpacity: 1 }).addTo(m);
function mountMaps() {
  if (!window.L) return;
  document.querySelectorAll('[data-map]').forEach(el => {
    const ids = el.dataset.map.split(',').filter(Boolean); if (!ids.length) return;
    const m = baseMap(el, !!el.dataset.interactive);
    if (ids.length === 1) { m.setView([PL[ids[0]].lat, PL[ids[0]].lng], 13); dotM(m, PL[ids[0]], '#08A554', 9); return; }
    let line;
    const draw = r => { if (line) line.remove(); line = L.polyline(r.coords, { color: '#0C365A', weight: 4, opacity: .85, dashArray: el.dataset.dash ? '2 8' : null }).addTo(m); m.fitBounds(line.getBounds(), { padding: [26, 26] }); };
    draw(routeNow(ids));
    ids.forEach((id, i) => dotM(m, PL[id], i === 0 ? '#08A554' : i === ids.length - 1 ? '#0C365A' : '#98A2B3'));
    ensureRoute(ids).then(r => { if (MAPS.includes(m)) draw(r); });
  });
}

/* UI state (not persisted) and action registry. */
const A = {};
const U = { persona: 'u1', s: 'home', p: {}, form: null, sheet: null, g: {}, drawer: null, sel: new Set(), jOpen: false, rec: null, menu: false, navOpen: false };
const me = () => S.users[U.persona];
function go(s, p = {}) { U.s = s; U.p = p; U.sheet = null; U.g.act = null; render(true); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* quota */ } }
function markDone(k) { if (!S.done[k]) { S.done[k] = true; save(); } }
