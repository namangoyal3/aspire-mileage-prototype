'use strict';
/* Employee mobile app: shell, home, GPS recording. */
const myClaims = u => S.claims.filter(c => c.user === u.id && c.status !== 'Withdrawn');
const placesFor = u => Object.values(PL).filter(p => p.c === u.c && (p.type !== 'home' || p.id === u.home));
const placeOpts = (u, cur) => placesFor(u).map(p => opt(p.id, p.type === 'home' ? '🏠 ' + p.name : p.name, cur)).join('');
const mhead = (title, back, right = '') => `<div class="mh">${back ? `<button class="ib" data-a="go" data-s="${back}" aria-label="Back">${ic(I.back)}</button>` : ''}<h1>${title}</h1>${right}</div>`;
const sec = (title, body, right = '') => `<section><div class="sec-h"><h3>${title}</h3>${right}</div>${body}</section>`;

function employeeShell(u) {
  const scr = (EMP[U.s] || EMP.home)(u);
  const tabs = [['home', 'Home', I.home], ['claims', 'Claims', I.receipt], ['plans', 'Trip plans', I.cal], ['profile', 'Profile', I.user]];
  const act = myClaims(u).filter(c => ['Needs info', 'Rejected'].includes(c.status)).length;
  const root = { home: 'home', claims: 'claims', claim: 'claims', plans: 'plans', planNew: 'plans', profile: 'profile' }[U.s];
  const showTabs = u.setup && !['rec', 'recording', 'add', 'done', 'onb'].includes(U.s);
  return `<div class="stage"><div class="phone"><div class="sbar"><span>9:41</span><span class="isl"></span><span class="xs">●●● 5G ▮</span></div>
    ${U.rec && U.rec.running && U.s !== 'recording' ? `<button class="rec-banner" data-a="go" data-s="recording"><span class="dot"></span> Recording trip · tap to return</button>` : ''}
    <div class="screen" id="scr">${scr}${U.sheet ? sheetHtml(u) : ''}</div>
    ${showTabs ? `<nav class="tabbar">${tabs.map(t => `<button class="${root === t[0] ? 'on' : ''}" data-a="go" data-s="${t[0]}">${ic(t[2], 22)}${t[1]}${t[0] === 'claims' && act ? `<span class="bdg">${act}</span>` : ''}</button>`).join('')}</nav>` : ''}
  </div>${journeyGuide()}</div>`;
}
const EMP = {};

EMP.home = u => {
  if (!u.setup) return EMP.onb(u);
  const cl = myClaims(u), owed = cl.filter(c => OPEN.includes(c.status)).reduce((a, c) => a + c.amount, 0);
  const month = cl.filter(c => c.date.slice(0, 7) === TODAY.slice(0, 7) && !DEAD.includes(c.status));
  const drafts = S.trips.filter(t => t.user === u.id), ready = drafts.filter(t => t.status === 'Ready');
  const action = cl.filter(c => ['Needs info', 'Rejected'].includes(c.status));
  const plans = S.plans.filter(p => p.user === u.id && p.status === 'Approved' && !p.used);
  return `<div class="mh plain"><div class="f1"><div class="sm muted">${fdw(TODAY)}</div><h1 style="font-size:22px">Hi ${esc(u.first)}</h1></div>${avatar(u, 38)}</div>
  <div class="mb" style="padding-top:4px">
    <div class="hero"><div class="row" style="gap:24px;align-items:flex-end"><div><div class="sm o7">Approved, on its way</div><div class="amt">${money(cl.filter(c => ['Pending Payment', 'Payment Submitted'].includes(c.status)).reduce((a, c) => a + c.amount, 0), u.c)}</div></div>
      <div><div class="sm o7">Waiting for review</div><div class="b" style="font-size:20px;margin-bottom:4px">${money(cl.filter(c => ['Pending Review', 'Needs info'].includes(c.status)).reduce((a, c) => a + c.amount, 0), u.c)}</div></div></div>
      <div class="sm o7">${month.length} trip${month.length === 1 ? '' : 's'} · ${r1(month.reduce((a, c) => a + c.payable, 0))} mi claimed in ${D(TODAY).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })}</div></div>
    <div class="row g8"><button class="btn g lg f1" data-a="startRecord">${ic(I.play, 14)} Start trip</button><button class="btn s lg f1" data-a="newClaim">${ic(I.plus, 16)} Add past trip</button></div>
    ${action.length ? sec('Needs your action', `<div class="list">${action.map(claimLi).join('')}</div>`) : ''}
    ${drafts.length ? sec(`Unsubmitted trips<span class="cnt">${drafts.length}</span>`, `<div class="col">${drafts.map(draftCard).join('')}</div>
      ${ready.length ? `<button class="btn g block mt12" data-a="batchSubmit">Submit ${ready.length} ready trip${ready.length > 1 ? 's' : ''}</button>` : ''}`) : ''}
    ${plans.length ? sec('Approved trip plans', `<div class="col">${plans.map(planCardEmp).join('')}</div>`) : ''}
    ${sec('Recent claims', cl.length ? `<div class="list">${cl.slice(0, 3).map(claimLi).join('')}</div>` : `<div class="empty">No claims yet</div>`, `<button class="lnk" data-a="go" data-s="claims">See all</button>`)}
  </div>`;
};
function claimLi(c) {
  return `<button class="li" data-a="openClaim" data-id="${c.id}"><div class="li-ic">${ic(I.car)}</div><div class="f1"><div class="b ell">${esc(routeTxt(c))}</div>
    <div class="sm muted">${fd(c.date)} · ${c.payable} mi${c.status === 'Needs info' ? ' · reply needed' : ''}</div></div>
    <div class="ar"><div class="b">${money(c.amount, c.cur)}</div>${pill(c.status)}</div></button>`;
}
function draftCard(t) {
  const u = S.users[t.user], cal = calMatch(u, t, [t.from, t.to]);
  return `<div class="card trip"><div class="row sb"><div class="route-mini"><div class="rail"><i></i><b></b><i></i></div><div class="col" style="gap:10px">
      <div><div class="b">${esc(PL[t.from].name)}</div><div class="xs muted">${t.time}</div></div><div><div class="b">${esc(PL[t.to].name)}</div><div class="xs muted">${t.end}</div></div></div></div>
      <div class="tr"><div class="b">${t.gpsMiles} mi</div><div class="xs muted">${fd(t.date)}</div>${t.gapMiles ? `<div class="xs" style="color:var(--amber)">GPS gap filled</div>` : ''}</div></div>
    ${t.status === 'Unclassified' ? suggestBox(t, u) : ''}
    ${t.status === 'Unclassified' ? (classifyTrip(t, u).label === 'Personal'
      ? `<div class="row"><button class="btn o smb f1" data-a="business" data-id="${t.id}">It was business</button><button class="btn g smb f1" data-a="personal" data-id="${t.id}">Yes, personal</button></div>`
      : `<div class="row"><button class="btn o smb f1" data-a="personal" data-id="${t.id}">Personal</button><button class="btn g smb f1" data-a="business" data-id="${t.id}">${classifyTrip(t, u).label === 'Business' ? 'Yes, business' : 'Business'}</button></div>`)
      : `<div class="row sb"><span class="sm">${pill('Ready')} ${esc(t.purpose)}</span><button class="lnk" data-a="draftEdit" data-id="${t.id}">Review</button></div>`}
  </div>`;
}
function planCardEmp(p) {
  const u = S.users[p.user];
  return `<div class="card trip"><div class="row sb"><div><div class="b">${esc(short(p.from))} → ${esc(short(p.to))}${p.roundTrip ? ' ⇄' : ''}</div><div class="sm muted">${fdw(p.date)} · ${esc(p.purpose)}</div></div>${pill('Approved')}</div>
    <div class="row"><button class="btn o smb f1" data-a="claimPlan" data-id="${p.id}">Claim as map route</button><button class="btn g smb f1" data-a="recordPlan" data-id="${p.id}">${ic(I.play, 12)} Start trip</button></div>
    <div class="xs muted">Approved by ${esc(uName(p.decidedBy))} · estimate ${p.estMiles} mi, ${money(p.estAmount, u.c)}</div></div>`;
}

/* Bottom sheets */
function sheetHtml(u) {
  const sh = U.sheet; let body = '';
  if (sh.type === 'consent') {
    body = `<div class="big-ic" style="background:var(--green-50);color:var(--green)">${ic(I.shield, 30)}</div>
      <h2 style="text-align:center;font-size:18px;margin-top:12px">Location only while you record</h2>
      <div class="col g12 mt16 sm">
        <div class="row" style="align-items:flex-start">${ic(I.check, 16)}<span>Aspire uses GPS <b>only between Start and Stop</b>. Nothing runs in the background.</span></div>
        <div class="row" style="align-items:flex-start">${ic(I.check, 16)}<span>${COMPANY} sees the route and distance <b>only for trips you submit</b>. Trips you mark Personal are deleted.</span></div>
        <div class="row" style="align-items:flex-start">${ic(I.check, 16)}<span>Raw GPS points are deleted after approval. The route summary is kept for tax records.</span></div>
      </div>
      <button class="btn g block lg mt24" data-a="consent" data-v="1">Allow while recording</button>
      <button class="btn o block mt8" data-a="consent" data-v="0">Not now, I'll add trips from the map</button>`;
  } else if (sh.type === 'classify') {
    const t = S.trips.find(x => x.id === sh.id), cal = calMatch(u, t, [t.from, t.to]);
    const sg = classifyTrip(t, u);
    body = `<h2 style="font-size:18px">Business trip</h2><div class="sm muted mt8">${esc(PL[t.from].name)} → ${esc(PL[t.to].name)} · ${t.gpsMiles} mi · ${fd(t.date)}</div>
      ${sg.label === 'Personal' ? `<div class="alert warn mt12">${ic(I.alert, 16)}<span>This looked like a personal trip (${esc(sg.why)}). You can still claim it. Explain why it was for work: your manager will see that you changed it.</span></div>` : ''}
      <div class="fld mt16"><label>Business purpose</label><input class="inp" data-g="purpose" value="${esc(U.g.purpose || '')}" placeholder="e.g. Product demo with Northwind"></div>
      ${cal && U.g.purpose !== cal.title ? `<div class="chips mt8"><button class="chip" data-a="gset" data-k="purpose" data-v="${esc(cal.title)}">${ic(I.cal, 13)} Use “${esc(cal.title)}”</button></div>` : ''}
      <div class="fld mt12"><label>Budget (optional)</label><select class="inp" data-g="budget">${opt('', 'No budget', U.g.budget || '')}${BUDGETS.map(b => opt(b, b, U.g.budget)).join('')}</select></div>
      <div id="sheetErr"></div>
      <button class="btn g block lg mt16" data-a="classifySave" data-id="${t.id}">Mark as ready</button>
      <button class="btn o block mt8" data-a="draftEdit" data-id="${t.id}">Review all details</button>`;
  }
  if (sh.type === 'os') return osPrompt(sh);
  return `<div class="sheet-bg" data-a="closeSheet"><div class="sheet" data-stop="1"><div class="grab"></div>${body}</div></div>`;
}

/* GPS recording (simulated movement along a real route) */
EMP.rec = u => {
  const r = U.g; r.recFrom = r.recFrom || u.office; r.recTo = r.recTo || placesFor(u).find(p => p.type === 'client').id;
  return `${mhead('Record a trip', 'home')}<div class="mb">
    <div class="map" style="height:220px" data-map="${r.recFrom}"></div>
    <div class="card col g12"><div class="row">${ic(I.gps, 18)}<div class="f1"><div class="xs muted">Starting from (detected)</div><div style="margin-top:4px">${placeField('rec', 'recFrom', r.recFrom, u, 'Starting from')}</div></div></div>
      <div class="alert info">${ic(I.shield, 16)}<span>Location is used only until you tap Stop. ${u.device === 'company' ? 'Recording on your company device.' : 'Recording on your personal phone.'}</span></div></div>
    <div class="demo col g12"><div class="xs">Prototype controls</div>
      <div class="fld"><label>Simulate driving to</label>${placeField('rec', 'recTo', r.recTo, u, 'Drive to')}</div>
      <label class="row sm"><input type="checkbox" data-g="recGap" ${r.recGap ? 'checked' : ''}> Lose GPS signal part-way (tunnel)</label>
      <label class="row sm"><input type="checkbox" data-g="recMock" ${r.recMock ? 'checked' : ''}> Mock-location app is running</label>
      <label class="row sm"><input type="checkbox" data-g="recFake" ${r.recFake ? 'checked' : ''}> Replay a fake route (impossible speed)</label></div>
  </div><div class="sticky-foot"><button class="btn g block lg" data-a="recStart">${ic(I.play, 14)} Start recording</button></div>`;
};
EMP.recording = u => {
  const r = U.rec; if (!r) return EMP.home(u);
  return `<div class="rec-banner"><span class="dot"></span> Recording · location shared for this trip only</div>
    <div class="map" id="recmap" style="height:330px;border-radius:0"></div>
    <div class="mb"><div class="card"><div class="row sb"><div><div class="xs muted">Distance</div><div class="meter"><span id="recMi">0.0</span><span style="font-size:20px"> mi</span></div></div>
      <div class="tr"><div class="xs muted">Time</div><div class="b" style="font-size:20px" id="recT">00:00</div></div></div>
      <div id="recGapNote" class="mt12"></div>
      <div class="sm muted mt8">Started ${r.time} · ${esc(PL[r.from].name)}</div></div>
      <div class="row"><button class="btn o lg f1" data-a="recPause" id="recPauseBtn">${r.paused ? ic(I.play, 14) + ' Resume' : ic(I.pause, 16) + ' Pause'}</button>
      <button class="btn lg f1" style="background:var(--red);color:#fff" data-a="recStop">${ic(I.stop, 14)} Stop</button></div>
      <div class="xs muted" style="text-align:center">Prototype: the drive is simulated along the real route. Stop fast-forwards to arrival.</div></div>`;
};
function mountRec() {
  const r = U.rec, el = document.getElementById('recmap'); if (!r || !el || !window.L) return;
  const m = baseMap(el, false); dotM(m, PL[r.from], '#08A554'); dotM(m, PL[r.to], '#0C365A');
  r.m = m; r.line = L.polyline([], { color: '#08A554', weight: 5 }).addTo(m); r.ghost = L.polyline(r.coords, { color: '#0C365A', weight: 3, opacity: .25, dashArray: '4 8' }).addTo(m);
  r.car = L.circleMarker(r.coords[0], { radius: 9, color: '#fff', weight: 3, fillColor: '#0C365A', fillOpacity: 1 }).addTo(m);
  m.fitBounds(r.ghost.getBounds(), { padding: [30, 30] }); recPaint();
}
function recPaint() {
  const r = U.rec; if (!r) return;
  const n = Math.max(1, Math.round(r.p * (r.coords.length - 1))), pts = r.coords.slice(0, n + 1);
  if (r.line) { r.line.setLatLngs(pts); r.car.setLatLng(pts[pts.length - 1]); r.car.setStyle({ fillColor: r.inGap ? '#98A2B3' : '#0C365A' }); }
  const mi = document.getElementById('recMi'), t = document.getElementById('recT'), g = document.getElementById('recGapNote');
  if (mi) mi.textContent = (r.p * r.miles).toFixed(1);
  if (t) { const s = Math.round(r.p * r.dur); t.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  if (g) g.innerHTML = r.inGap ? `<div class="alert warn">${ic(I.alert, 16)}<span>GPS signal lost. We'll fill this part from the map route and label it.</span></div>` : '';
}
function recTick() {
  const r = U.rec; if (!r || r.paused) return;
  r.p = Math.min(1, r.p + (r.fast ? 0.05 : 0.0065)); r.inGap = r.gap && r.p > 0.35 && r.p < 0.55;
  if (U.s === 'recording') recPaint();
  if (r.p >= 1) recFinish();
}
function recFinish() {
  const r = U.rec; clearInterval(r.timer); const u = me();
  const end = r.fake ? new Date(Date.now() + 120000).toTimeString().slice(0, 5) : new Date(Date.now() + r.dur * 1000).toTimeString().slice(0, 5);
  const t = { id: 'T-' + (++S.seq), user: u.id, date: TODAY, time: r.time, end, from: r.from, to: r.to, gpsMiles: r1(r.miles), gapMiles: r.gap ? r1(r.miles * 0.2) : 0, mock: r.mock, device: u.device, status: 'Unclassified', fromRec: true, planId: r.planId || null }; t.speedFlag = gpsCheck(t);
  S.trips.unshift(t); U.rec = null; save();
  U.s = 'home'; U.sheet = null; render(true); toast(`Trip saved: ${t.gpsMiles} mi. Mark it Business or Personal.`);
}

/* Suggested classification shown on each unsubmitted trip */
function suggestBox(t, u) {
  const sg = classifyTrip(t, u), cls = sg.label === 'Business' ? 'ok' : sg.label === 'Personal' ? 'warn' : 'info';
  const txt = sg.label === 'Unsure' ? 'Not sure if this was business or personal: you decide' : `${sg.strength} of ${sg.label.toLowerCase()}`;
  return `<div class="alert ${cls}" style="padding:8px 10px;flex-direction:column;gap:4px"><b class="sm">${txt}</b>
    <span class="xs">${sg.reasons.filter(r => sg.label === 'Personal' ? r.p < 0 : r.p > 0).slice(0, 3).map(r => '• ' + esc(r.t)).join('<br>') || '• No calendar meeting or client address found'}</span>
    ${t.speedFlag ? `<span class="xs red">• GPS looks unrealistic: ${esc(t.speedFlag)}</span>` : ''}</div>`;
}

/* Imitation of the phone's own permission dialog (iOS style). A real app triggers it right after Aspire's explanation. */
function osPrompt(sh) {
  return `<div class="sheet-bg" style="align-items:center;justify-content:center" data-stop="1"><div class="ios-alert" data-stop="1">
    <div class="ios-body"><div class="xs muted" style="margin-bottom:6px">Your phone asks</div><div class="b">Allow “Aspire” to use your location?</div>
    <div class="sm" style="margin-top:6px">Aspire records your route only while a trip is running, so your mileage claims are measured, not typed.</div>
    <div class="ios-map">${ic(I.pin, 22)}</div></div>
    <button class="ios-btn" data-a="osAnswer" data-v="once">Allow Once</button>
    <button class="ios-btn b" data-a="osAnswer" data-v="while">Allow While Using App</button>
    <button class="ios-btn" data-a="osAnswer" data-v="deny">Don’t Allow</button></div></div>`;
}
