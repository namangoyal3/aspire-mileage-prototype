'use strict';
/* Type-to-search place field. Saved places appear first; real addresses come from Photon (OpenStreetMap geocoder). */
const BIAS = { US: [37.7, -122.2], UK: [51.5, -0.6] };
function placeField(ctx, k, cur, u, label) {
  const p = PL[cur];
  return `<div class="pf"><input class="inp" data-place="${ctx}:${k}" value="${esc(p ? p.name : '')}" autocomplete="off" placeholder="Type an address or place name" aria-label="${esc(label || k)}">
    <span class="pf-ic">${ic(I.pin, 16)}</span><div class="sug" id="sug-${ctx}-${k}"></div></div>`;
}
function setPlace(ctx, k, id) {
  if (ctx === 'form') { if (k.startsWith('stop')) U.form.stops[+k.slice(4)] = id; else U.form[k] = id; }
  else if (ctx === 'plan') U.g.plan[k] = id;
  else U.g[k] = id;
}
function savedMatches(u, q) {
  q = q.trim().toLowerCase();
  return placesFor(u).filter(p => !q || p.name.toLowerCase().includes(q)).slice(0, 6);
}
function sugHtml(ctx, k, saved, remote, loading) {
  const row = (attrs, icon, t, sub) => `<button class="sug-i" data-a="pickPlace" data-ctx="${ctx}" data-k="${k}" ${attrs}>${ic(icon, 15)}<span class="f1"><span class="b sm" style="display:block">${esc(t)}</span>${sub ? `<span class="xs muted">${esc(sub)}</span>` : ''}</span></button>`;
  return (saved.length ? `<div class="sug-h">Saved places</div>${saved.map(p => row(`data-id="${p.id}"`, p.type === 'home' ? I.home : I.pin, p.name, p.type === 'home' ? 'Your home' : '')).join('')}` : '')
    + (loading ? `<div class="sug-h">Searching…</div>` : remote.length ? `<div class="sug-h">Addresses</div>${remote.map(r => row(`data-lat="${r.lat}" data-lng="${r.lng}" data-name="${esc(r.name)}" data-short="${esc(r.short)}"`, I.search, r.name, r.sub)).join('')}` : '')
    || `<div class="sug-h">No matches. Try a street or town.</div>`;
}
let sugT;
function showSug(input) {
  const [ctx, k] = input.dataset.place.split(':'), box = document.getElementById(`sug-${ctx}-${k}`), u = me(), q = input.value;
  if (!box) return;
  const saved = savedMatches(u, q);
  box.innerHTML = sugHtml(ctx, k, saved, [], q.trim().length >= 3); box.classList.add('on');
  clearTimeout(sugT);
  if (q.trim().length < 3) return;
  sugT = setTimeout(async () => {
    const [lat, lon] = BIAS[u.c] || BIAS.US;
    let remote = [];
    try {
      const j = await (await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=5&lat=${lat}&lon=${lon}&lang=en`)).json();
      remote = j.features.map(f => {
        const p = f.properties, street = [p.housenumber, p.street].filter(Boolean).join(' ');
        const short = p.name || street || p.city || 'Pinned place', city = [p.city || p.town || p.county, p.state, p.country].filter(Boolean).join(', ');
        return { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], short, name: [p.name, street].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ') + (city ? ', ' + (p.city || p.town || p.county || '') : ''), sub: city };
      });
    } catch (e) { remote = []; }
    if (document.activeElement === input && input.value === q) box.innerHTML = sugHtml(ctx, k, savedMatches(u, q), remote, false);
  }, 350);
}
A.pickPlace = d => {
  let id = d.id;
  if (!id) {
    const lat = +d.lat, lng = +d.lng; id = 'x' + Math.round(lat * 1e4) + '_' + Math.round(lng * 1e4);
    if (!PL[id]) { const p = { id, name: d.name.replace(/^, /, ''), short: d.short.slice(0, 28), c: me().c, lat, lng, type: 'other' }; PL[id] = p; (S.places = S.places || []).push(p); save(); }
  }
  setPlace(d.ctx, d.k, id); render();
};
document.addEventListener('focusin', e => { if (e.target.dataset && e.target.dataset.place) { e.target.select(); showSug(e.target); } });
document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.place) showSug(e.target); });
document.addEventListener('mousedown', e => { if (!e.target.closest('.pf')) document.querySelectorAll('.sug.on').forEach(s => s.classList.remove('on')); });
