'use strict';
/* State seeding, render loop, journeys and actions. */
const KEY = 'aspire-mileage-v2';
function seed() {
  S = { ver: DATA_VER, users: JSON.parse(JSON.stringify(USERS0)), rates: RATES0.map(r => ({ ...r })), seq: 1000, claims: [], trips: [], plans: [], batches: [], audit: [], places: [], discarded: [], done: {}, ytdBase: { u2: 9600 },
    policy: { commute: true, gpsOrMapOnly: false, deleteRaw: true, windowMonths: 3, fallback: ['manager'], review: [
      { id: 'r1', on: true, name: 'High-risk mileage', cond: { band: 'High' }, then: ['manager', 'finance'] },
      { id: 'r2', on: true, name: 'Trusted GPS trips', cond: { tier: 'A', band: 'Low', maxAmount: 150 }, then: 'auto' },
      { id: 'r3', on: true, name: 'Large mileage claims', cond: { minAmount: 300 }, then: ['manager', 'finance'] }] },
    accounts: [{ id: 'acc-usd', name: 'USD Operating', num: '••4821', cur: 'US', bal: 84210.55 }, { id: 'acc-gbp', name: 'GBP Operating', num: '••1190', cur: 'UK', bal: 22400 }],
    cal: [['u1', '2026-12-09', 'c-pa', 'Demo with Northwind'], ['u1', '2026-12-10', 'c-sac', 'Delta Foods workshop'], ['u1', '2026-11-24', 'c-sj', 'QBR with Acme'], ['u1', '2026-12-08', 'c-wc', 'Globex discovery call'], ['u1', '2026-11-30', 'c-pa', 'Northwind demo'],
      ['u2', '2026-12-09', 'c-bri', 'Initech quarterly review'], ['u2', '2026-11-26', 'c-oxf', 'Umbrella onboarding workshop'], ['u2', '2026-11-20', 'c-bhm', 'Hooli QBR']].map(([user, date, place, title]) => ({ user, date, place, title })),
    card: [{ user: 'u1', date: '2026-12-06', cat: 'Fuel', merchant: 'Chevron', amt: 52.1 }, { user: 'u2', date: '2026-12-02', cat: 'Fuel', merchant: 'Shell', amt: 61.4 }],
  };
  const u1 = S.users.u1, u2 = S.users.u2, F = (u, x) => defaultForm(u, x);
  const mk = (u, x, at) => submitClaim(F(u, { auditSeed: 1, ...x }), u, { at: at || x.date });
  // Maya (US)
  let c = mk(u1, { date: '2026-11-17', to: 'c-sj', purpose: 'Acme renewal meeting', budget: 'Sales travel' }); approveClaim(c, 'u3', '', '2026-11-18');
  const paid1 = [c.id];
  c = mk(u1, { date: '2026-11-24', mode: 'gps', to: 'c-sj', gpsMiles: r1(routeNow(['o-sf', 'c-sj']).miles * 1.01), time: '10:05', end: '11:02', device: 'company', purpose: 'QBR with Acme', budget: 'Sales travel' }); paid1.push(c.id);
  const b1 = submitPayment(paid1, 'acc-usd', 'u4', '2026-11-25'); approveBatch(b1, 'u5', '2026-11-26');
  c = mk(u1, { date: '2026-11-30', to: 'c-pa', roundTrip: true, purpose: 'Northwind demo', budget: 'Sales travel' }); approveClaim(c, 'u3', '', '2026-12-02');
  submitPayment([c.id], 'acc-usd', 'u4', '2026-12-07');
  c = mk(u1, { date: '2026-12-01', to: 'c-pa', purpose: 'Meeting' }); rejectClaim(c, 'u3', 'Which client and meeting? Add the account name. If this was the Nov 30 Northwind demo, it is already claimed.', '2026-12-02');
  c = mk(u1, { date: '2026-12-03', to: 'a-sfo', purpose: 'Airport drop-off' }); askInfo(c, 'u3', 'Was this for the Denver conference? Please add the event name.', '2026-12-04');
  mk(u1, { date: '2026-12-06', mode: 'manual', from: 'h-maya', to: 'c-sac', manualMiles: '100', manualReason: 'Forgot to start recording', manualNote: 'Drove up for the Delta Foods site visit.', purpose: 'Delta Foods site visit' }, '2026-12-07');
  mk(u1, { date: '2026-12-08', mode: 'gps', to: 'c-wc', gpsMiles: r1(routeNow(['o-sf', 'c-wc']).miles * 1.02), time: '13:40', end: '14:22', device: 'company', purpose: 'Globex discovery call', budget: 'Sales travel' });
  // Tom (UK)
  c = mk(u2, { date: '2026-11-20', to: 'c-bhm', roundTrip: true, purpose: 'Hooli QBR', budget: 'Customer success' }); approveClaim(c, 'u3', '', '2026-11-23');
  mk(u2, { date: '2026-11-26', to: 'c-oxf', purpose: 'Umbrella onboarding workshop', budget: 'Customer success' }, '2026-12-08');
  // Leo (new joiner): one routine claim so the manager has a low-risk item to bulk-approve
  mk(S.users.u6, { date: '2026-12-08', to: 'c-wc', purpose: 'Shadowing Maya at Globex', budget: 'Sales travel' }, '2026-12-09');
  // Unsubmitted GPS trips for Maya
  S.trips = [
    { id: 'T-1', user: 'u1', date: '2026-12-09', time: '09:12', end: '09:58', from: 'o-sf', to: 'c-pa', gpsMiles: r1(routeNow(['o-sf', 'c-pa']).miles * 1.02), gapMiles: 0, mock: false, device: 'company', status: 'Unclassified' },
    { id: 'T-2', user: 'u1', date: '2026-12-09', time: '15:30', end: '16:21', from: 'c-pa', to: 'o-sf', gpsMiles: r1(routeNow(['c-pa', 'o-sf']).miles * 1.03), gapMiles: 0, mock: false, device: 'company', status: 'Unclassified' },
    { id: 'T-3', user: 'u1', date: '2026-12-05', time: '10:40', end: '10:52', from: 'h-maya', to: 's-safeway', gpsMiles: r1(routeNow(['h-maya', 's-safeway']).miles * 1.02), gapMiles: 0, mock: false, device: 'company', status: 'Unclassified' }];
  // Trip plans
  const pl = (id, user, date, from, to, roundTrip, purpose, status, decidedBy) => { const u = S.users[user], r = routeNow(fullIds({ from, to, roundTrip })), rate = rateFor(u.c, 'car', date);
    return { id, user, date, from, to, roundTrip, purpose, status, decidedBy, estMiles: r.miles, estAmount: r2(r.miles * rate.rate), used: null }; };
  S.plans = [pl('TP-1', 'u1', '2026-12-10', 'o-sf', 'c-sac', true, 'Delta Foods workshop', 'Approved', 'u3'), pl('TP-2', 'u1', '2026-12-15', 'o-sf', 'c-sj', true, 'Acme exec briefing', 'Pending'), pl('TP-3', 'u2', '2026-12-14', 'o-ldn', 'c-bri', true, 'Initech quarterly review', 'Pending')];
  S.audit.forEach(e => { e.time = '09:00'; });
  save();
}

/* Journeys: every user journey in the prototype, with a shortcut to start it. */
const openClaimAs = (pid, st) => () => { setPersona(pid); const c = S.claims.find(x => x.user === pid && x.status === st); if (c) go('claim', { id: c.id, back: 'home' }); else { go('claims'); toast('No claim in that state right now. Reset the demo to replay.'); } };
const J = [
  ['Employee', [
    ['E1', 'u6', 'First-time setup', 'Bank, vehicle, home, location consent', () => setPersona('u6')],
    ['E2', 'u1', 'Record a GPS trip, then classify it', 'Start → drive → Stop → Business/Personal', () => { setPersona('u1'); A.startRecord(); }],
    ['E7', 'u1', 'Submit unsubmitted trips in a batch', 'Two GPS trips from yesterday', () => { setPersona('u1'); go('home'); }],
    ['E3', 'u1', 'Add a past trip from the map', 'Stops, round trip, frequent routes', () => { setPersona('u1'); A.newClaim(); }],
    ['E4', 'u1', 'Enter distance manually', 'Reason required, extra review', () => { setPersona('u1'); A.newClaim(); U.form.mode = 'manual'; render(); }],
    ['E5', 'u1', 'Request a trip plan', 'Pre-approval before driving', () => { setPersona('u1'); U.g.plan = null; go('planNew'); }],
    ['E6', 'u1', 'Claim against an approved plan', 'Lower risk, faster review', () => { setPersona('u1'); go('plans'); }],
    ['E8', 'u1', 'Reply to an info request', 'Manager asked a question', openClaimAs('u1', 'Needs info')],
    ['E9', 'u1', 'Fix and resubmit a rejected claim', '', openClaimAs('u1', 'Rejected')],
    ['E10', 'u1', 'Late claim: request an exception', 'Older than 3 months', () => { setPersona('u1'); A.newClaim(); U.form.date = '2026-08-20'; render(); }],
    ['E11', 'u2', 'UK claim crossing 10,000 miles', 'Rate drops from 55p to 25p a mile', () => { setPersona('u2'); A.newClaim(); U.form.to = 'c-bri'; U.form.purpose = 'Initech quarterly review'; U.form.date = '2026-12-09'; render(); }],
    ['E12', 'u1', 'Track payout status', 'Pending Payment → Paid', () => { setPersona('u1'); U.g.ctab = 'all'; go('claims'); }]]],
  ['Manager', [
    ['M1', 'u3', 'Review a high-risk claim', 'Evidence, reasons, map vs claimed', () => { setPersona('u3'); go('m-queue'); const h = reviewQueue('u3').find(c => c.risk.band === 'High'); if (h) { U.drawer = h.id; render(); } }],
    ['M2', 'u3', 'Ask the employee for more info', '', () => { setPersona('u3'); go('m-queue'); }],
    ['M3', 'u3', 'Bulk-approve low-risk claims', 'Disabled if any are High risk', () => { setPersona('u3'); go('m-queue'); }],
    ['M4', 'u3', 'Approve or reject a trip plan', '', () => { setPersona('u3'); go('m-plans'); }]]],
  ['Finance', [
    ['F1', 'u4', 'Second review of a high-risk claim', 'After the manager approves', () => { setPersona('u4'); go('f-review'); }],
    ['F2', 'u4', 'Pay approved claims', 'Pick the source account', () => { setPersona('u4'); go('f-pay'); }],
    ['F3', 'u4', 'Mileage report and spreadsheet export', 'Totals per person, goals', () => { setPersona('u4'); go('f-report'); }]]],
  ['Admin', [
    ['A1', 'u5', 'Approve a payout transfer', 'Final OK before money is sent', () => { setPersona('u5'); go('a-transfers'); }],
    ['A2', 'u5', 'Schedule a new mileage rate', 'Takes effect from a future date', () => { setPersona('u5'); go('a-mileage'); }],
    ['A3', 'u5', 'Change mileage policy', 'Commute, GPS-only, claim window', () => { setPersona('u5'); go('a-mileage'); }],
    ['A4', 'u5', 'Edit claim review rules', 'IF/THEN, priority order', () => { setPersona('u5'); go('a-review'); }]]],
];
const JALL = J.flatMap(g => g[1]);
function journeyInner() {
  const n = JALL.filter(j => S.done[j[0]]).length;
  return `<div class="row sb"><h3>User journeys</h3><span class="pill ${n === JALL.length ? 'green' : 'grey'}">${n}/${JALL.length} done</span></div>
  <div class="sm muted mt8">Each journey starts in the right persona. Ticks appear when you complete it.</div>
  ${J.map(([g, list]) => `<div class="jg"><h4>${g}</h4>${list.map(j => `<button class="ji ${S.users[j[1]] && U.persona === j[1] ? '' : ''}" data-a="journey" data-k="${j[0]}"><span class="ck ${S.done[j[0]] ? 'on' : ''}">${S.done[j[0]] ? ic(I.check, 12) : ''}</span>
    <span class="f1"><span class="sm b" style="display:block">${j[2]}</span>${j[3] ? `<span class="xs muted">${j[3]}</span>` : ''}</span><span class="xs muted">${S.users[j[1]].first}</span></button>`).join('')}</div>`).join('')}`;
}
const journeyGuide = () => `<aside class="guide">${journeyInner()}</aside>`;
function setPersona(id) {
  if (U.rec) { clearInterval(U.rec.timer); U.rec = null; }
  U.persona = id; U.drawer = null; U.sheet = null; U.sel.clear(); U.form = null; U.g = {}; U.jOpen = false; U.menu = false; U.navOpen = false;
  const u = S.users[id]; U.s = u.role === 'employee' ? 'home' : { manager: 'm-queue', finance: 'f-review', admin: 'a-transfers' }[u.role]; U.p = {};
  render(true);
}
function protoBar() {
  const n = JALL.filter(j => S.done[j[0]]).length, u = S.users[U.persona], role = (PERSONAS.find(p => p[0] === U.persona) || [0, ''])[1];
  return `<span class="brand">Aspire · Mileage claims</span><span class="tag">Prototype · demo data · ${BUILD}</span>
    <button class="pwho" data-a="toggleMenu" aria-expanded="${U.menu}" aria-controls="pnav"><span class="av" style="background:${u.color}">${initials(u.name)}</span><span class="pwho-t">${esc(u.first)}<i>${role}</i></span>${ic(I.down, 14)}</button>
    <nav class="pnav ${U.menu ? 'open' : ''}" id="pnav"><div class="personas">${PERSONAS.map(([id, l]) => `<button class="pchip ${U.persona === id ? 'on' : ''}" data-a="persona" data-id="${id}">${esc(S.users[id].first)} <i>${l}</i></button>`).join('')}</div>
    ${me().role !== 'employee' ? `<button class="pbtn" data-a="toggleJ">User journeys ${n}/${JALL.length}</button>` : ''}<a class="pbtn" href="prd.html">PRD</a><button class="pbtn" data-a="reset">Reset demo</button></nav>
    <button class="pmenu" data-a="toggleMenu" aria-label="Menu" aria-expanded="${U.menu}" aria-controls="pnav">${ic(I.menu, 20)}</button>`;
}
function render(top) {
  const scr = document.getElementById('scr'), ct = document.querySelector('.db'), keep = !top && scr ? scr.scrollTop : 0, keepD = ct ? ct.scrollTop : 0, keepW = top ? 0 : window.scrollY;
  destroyMaps();
  document.getElementById('proto').innerHTML = protoBar();
  const u = me();
  document.getElementById('root').innerHTML = u.role === 'employee' ? employeeShell(u) : webShell(u);
  mountMaps(); if (U.s === 'recording') mountRec();
  const s2 = document.getElementById('scr'); if (s2) s2.scrollTop = keep;
  const d2 = document.querySelector('.db'); if (d2) d2.scrollTop = keepD;
  window.scrollTo(0, keepW);
}

/* ===== Actions: global and employee ===== */
Object.assign(A, {
  persona: d => setPersona(d.id),
  reset: () => { if (U.rec) clearInterval(U.rec.timer); localStorage.removeItem(KEY); seed(); setPersona(U.persona); toast('Demo data reset'); },
  toggleJ: () => { U.jOpen = !U.jOpen; U.menu = false; render(); },
  toggleMenu: () => { U.menu = !U.menu; U.jOpen = false; U.glOpen = false; render(); },
  toggleNav: () => { U.navOpen = !U.navOpen; render(); },
  journey: d => { const j = JALL.find(x => x[0] === d.k); j[4](); },
  go: d => { U.drawer = null; U.navOpen = false; U.menu = false; if (d.s === 'planNew') U.g.plan = null; go(d.s, d.s === 'add' ? U.p : {}); },
  gset: d => { U.g[d.k] = d.v; if (d.rr) render(); else render(); },
  fset: d => { U.form[d.k] = d.v; render(); },
  closeSheet: () => { U.sheet = null; render(); },
  startRecord: () => { const u = me(); if (U.rec) return go('recording'); U.g.recFrom = null; U.g.recTo = null; go('rec'); if (!u.consent) { U.sheet = { type: 'consent' }; render(); } else if (!u.osLoc || u.osLoc === 'deny' || u.osLoc === 'once') { U.sheet = { type: 'os', next: 'rec' }; render(); } },
  recordPlan: d => { const p = S.plans.find(x => x.id === d.id); A.startRecord(); U.g.recFrom = p.from; U.g.recTo = p.to; U.g.recPlan = p.id; render(); },
  consent: d => { const u = me(); u.consent = d.v === '1'; save(); U.sheet = null; if (!u.consent) { toast('No problem. Add trips from the map instead.'); A.newClaim(); } else if (!u.osLoc || u.osLoc === 'deny') { U.sheet = { type: 'os', next: 'rec' }; render(); } else render(); },
  osAnswer: d => {
    const u = me(), next = U.sheet && U.sheet.next; u.osLoc = d.v; if (d.v === 'deny') u.consent = false; save(); U.sheet = null;
    if (next === 'onb') { U.g.onb = 4; render(true); if (d.v === 'deny') toast('Location is off. You can still add trips from the map, or turn it on later in phone Settings.'); return; }
    if (d.v === 'deny') { toast('Location is blocked, so recording can’t start. Add the trip from the map instead.'); A.newClaim(); return; }
    render(); toast(d.v === 'once' ? 'Allowed for this trip. Your phone will ask again next time.' : 'Location allowed while you use Aspire.');
  },
  onbLoc: d => { const u = me(); if (d.v === '1') { u.consent = true; U.sheet = { type: 'os', next: 'onb' }; render(); } else { u.consent = false; U.g.onb = 4; render(true); } },
  toggleCal: () => { const u = me(); u.calendar = !u.calendar; save(); render(); toast(u.calendar ? 'Calendar connected' : 'Calendar disconnected. Aspire no longer reads it.'); },
  recStart: async () => {
    const u = me(), g = U.g; if (g.recFrom === g.recTo) return toast('Pick a different destination for the simulated drive.');
    const ids = [g.recFrom, g.recTo], r = await ensureRoute(ids);
    U.rec = { fake: !!g.recFake, from: g.recFrom, to: g.recTo, coords: r.coords.length > 2 ? r.coords : interp(r.coords), miles: r.miles * 1.015, dur: Math.round(r.miles * 75), p: 0, time: nowHM(), gap: !!g.recGap, mock: !!g.recMock, planId: g.recPlan || null, running: true };
    U.rec.timer = setInterval(recTick, 100); go('recording');
  },
  recPause: () => { U.rec.paused = !U.rec.paused; const b = document.getElementById('recPauseBtn'); if (b) b.innerHTML = U.rec.paused ? ic(I.play, 14) + ' Resume' : ic(I.pause, 16) + ' Pause'; },
  recStop: () => { U.rec.paused = false; U.rec.fast = true; },
  personal: d => { const tp = S.trips.find(t => t.id === d.id); if (tp) (S.discarded = S.discarded || []).push({ user: tp.user, date: tp.date, from: tp.from, to: tp.to }); S.trips = S.trips.filter(t => t.id !== d.id); save(); markDone('E2'); render(); toast('Marked Personal. The trip is deleted. Only its date and start/end are kept, so it can’t be claimed later by mistake.'); },
  business: d => { const t = S.trips.find(x => x.id === d.id), cal = calMatch(me(), t, [t.from, t.to]); U.g.purpose = t.purpose || (cal ? cal.title : ''); U.g.budget = t.budget || ''; U.sheet = { type: 'classify', id: d.id }; render(); },
  classifySave: d => {
    const t = S.trips.find(x => x.id === d.id); if (!(U.g.purpose || '').trim()) { document.getElementById('sheetErr').innerHTML = `<div class="alert err mt12">Add a business purpose.</div>`; return; }
    t.purpose = U.g.purpose.trim(); t.budget = U.g.budget || ''; t.status = 'Ready'; U.sheet = null; save(); markDone('E2'); render(); toast('Trip ready to submit');
  },
  draftEdit: d => { const t = S.trips.find(x => x.id === d.id), u = me(); U.form = defaultForm(u, { mode: 'gps', date: t.date, time: t.time, end: t.end, from: t.from, to: t.to, gpsMiles: t.gpsMiles, gapMiles: t.gapMiles, mock: t.mock, device: t.device, purpose: U.sheet ? U.g.purpose || t.purpose || '' : t.purpose || '', budget: t.budget || '', tripId: t.id, planId: t.planId || '', suggested: classifyTrip(t, u), speedFlag: t.speedFlag || null }); go('add', { back: 'home' }); },
  batchSubmit: () => {
    const u = me(), ready = S.trips.filter(t => t.user === u.id && t.status === 'Ready'); let auto = 0;
    ready.forEach(t => { const c = submitClaim(defaultForm(u, { mode: 'gps', date: t.date, time: t.time, end: t.end, from: t.from, to: t.to, gpsMiles: t.gpsMiles, gapMiles: t.gapMiles, mock: t.mock, device: t.device, purpose: t.purpose, budget: t.budget, tripId: t.id, planId: t.planId || '', suggested: classifyTrip(t, u), speedFlag: t.speedFlag || null }), u); if (c.status === 'Pending Payment') auto++; });
    save(); markDone('E7'); go('claims'); toast(`${ready.length} claim${ready.length > 1 ? 's' : ''} submitted${auto ? `, ${auto} approved automatically` : ''}`);
  },
  newClaim: () => { U.form = defaultForm(me()); go('add', { back: U.s === 'claims' ? 'claims' : 'home' }); },
  claimPlan: d => { const p = S.plans.find(x => x.id === d.id); if (p.date > TODAY) return toast(`You can claim this after the trip on ${fd(p.date)}.`); U.form = defaultForm(me(), { date: p.date, from: p.from, to: p.to, roundTrip: p.roundTrip, purpose: p.purpose, planId: p.id }); go('add', { back: 'plans' }); },
  setMode: d => { if (d.v === 'manual' && S.policy.gpsOrMapOnly) return toast('Manual entry is turned off by your company'); U.form.mode = d.v; render(); },
  useRoute: d => { const [a, b] = d.r.split('>'); Object.assign(U.form, { from: a, to: b, stops: [] }); render(); },
  addStop: () => { const u = me(), f = U.form; f.stops.push(placesFor(u).find(p => p.id !== f.from && p.id !== f.to).id); render(); },
  rmStop: d => { U.form.stops.splice(+d.i, 1); render(); },
  fToggle: d => { U.form[d.k] = !U.form[d.k]; render(); },
  submitForm: async () => {
    const u = me(), f = U.form; if (f.mode !== 'gps') await ensureRoute(fullIds(f));
    const errs = validateForm(u);
    if (errs.length) { document.getElementById('formErr').innerHTML = errs.map(e => `<div class="alert err" style="margin-bottom:8px">${ic(I.alert, 16)}<span>${esc(e[1])}</span></div>`).join(''); document.getElementById('formErr').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const c = submitClaim(f, u);
    if (f.mode === 'route') markDone('E3'); if (f.mode === 'manual') markDone('E4'); if (c.planId) markDone('E6'); if (f.resubmitOf) markDone('E9'); if (f.lateException) markDone('E10');
    if (u.c === 'UK' && c.lines.length > 1) markDone('E11');
    U.form = null; save(); go('done', { id: c.id });
  },
  openClaim: d => go('claim', { id: d.id }),
  reply: d => { const c = S.claims.find(x => x.id === d.id), t = (U.g.reply || '').trim(); if (!t) { document.getElementById('replyErr').innerHTML = '<div class="alert err">Write a reply first.</div>'; return; } replyInfo(c, me().id, t); U.g.reply = ''; save(); markDone('E8'); render(); toast(`Reply sent to ${uName(c.info.by)}`); },
  resubmit: d => { const c = S.claims.find(x => x.id === d.id); U.form = formFromClaim(c, { resubmitOf: c.id }); go('add', { back: 'claims' }); },
  editClaim: d => { const c = S.claims.find(x => x.id === d.id); U.form = formFromClaim(c, { editOf: c.id }); go('add', { back: 'claims' }); },
  withdraw: d => { const c = S.claims.find(x => x.id === d.id); c.status = 'Withdrawn'; log(c, me().id, 'Withdrawn by employee'); repriceUK(c.user); save(); go('claims'); toast(`${c.id} withdrawn`); },
  planToggle: () => { U.g.plan.roundTrip = !U.g.plan.roundTrip; render(); },
  planSubmit: () => {
    const u = me(), p = U.g.plan, e = [];
    if (!p.purpose.trim()) e.push('Add a purpose.'); if (p.from === p.to) e.push('From and To must differ.'); if (p.date < TODAY) e.push('Plans are for future trips.');
    if (e.length) { document.getElementById('planErr').innerHTML = e.map(x => `<div class="alert err" style="margin-bottom:8px">${x}</div>`).join(''); return; }
    const r = routeNow(fullIds(p)), rate = rateFor(u.c, u.vehicle, p.date);
    S.plans.unshift({ id: 'TP-' + (++S.seq), user: u.id, date: p.date, from: p.from, to: p.to, roundTrip: p.roundTrip, purpose: p.purpose.trim(), status: 'Pending', estMiles: r.miles, estAmount: r2(r.miles * rate.rate), used: null });
    log(null, u.id, `Requested trip plan ${short(p.from)} → ${short(p.to)} for ${fd(p.date)}`); U.g.plan = null; save(); markDone('E5'); go('plans'); toast(`Sent to ${uName(u.mgr)} for approval`);
  },
  toggleConsent: () => { const u = me(); u.consent = !u.consent; save(); if (u.consent && (!u.osLoc || u.osLoc === 'deny')) { U.sheet = { type: 'os' }; } render(); },
  onbNext: () => {
    const st = U.g.onb || 0, b = U.g.bank;
    if (st === 1) { const er = []; if (!b.holder.trim()) er.push('Enter the name on the account.'); if (!/^\d{9}$/.test(b.routing)) er.push('The bank number should be exactly 9 digits.'); if (!/^\d{4,17}$/.test(b.acct)) er.push('The account number should be 4 to 17 digits, numbers only.');
      if (er.length) { document.getElementById('onbErr').innerHTML = er.map(x => `<div class="alert err mt8">${x}</div>`).join(''); return; } }
    U.g.onb = st + 1; render(true);
  },
  onbBack: () => { U.g.onb = Math.max(0, (U.g.onb || 0) - 1); render(true); },
  onbDone: d => { const u = me(); u.setup = true; u.calendar = d.v === '1'; u.bank = 'Bank ••' + U.g.bank.acct.slice(-4); log(null, u.id, 'Completed mileage setup'); save(); markDone('E1'); U.g = {}; go('home'); toast('You’re set up. Record your first trip.'); },
});
function formFromClaim(c, extra) {
  return { ...defaultForm(S.users[c.user]), mode: c.mode, date: c.date, time: c.time, end: c.end, from: c.from, to: c.to, stops: [...c.stops], roundTrip: c.roundTrip, manualMiles: c.mode === 'manual' ? String(r1(c.miles / (c.roundTrip ? 2 : 1))) : '', manualReason: c.manualReason, manualNote: c.manualNote,
    gpsMiles: c.mode === 'gps' ? c.miles : '', gapMiles: c.gapMiles, mock: c.mock, device: c.device, vehicle: c.vehicle, purpose: c.purpose, budget: c.budget, planId: c.planId || '', ...extra };
}
function interp(c) { const [a, b] = [c[0], c[c.length - 1]], o = []; for (let i = 0; i <= 40; i++) o.push([a[0] + (b[0] - a[0]) * i / 40, a[1] + (b[1] - a[1]) * i / 40]); return o; }

/* ===== Actions: manager, finance, admin ===== */
Object.assign(A, {
  openDrawer: d => { U.drawer = d.id; U.g.act = null; U.g.actText = ''; render(); },
  closeDrawer: () => { U.drawer = null; render(); },
  actOpen: d => { U.g.act = d.v; U.g.actText = ''; render(); setTimeout(() => { const t = document.querySelector('[data-g="actText"]'); if (t) t.focus(); }, 0); },
  actCancel: () => { U.g.act = null; render(); },
  actConfirm: d => {
    const c = S.claims.find(x => x.id === d.id), t = (U.g.actText || '').trim(), who = me();
    if (!t) { document.getElementById('actErr').innerHTML = `<div class="alert err">${U.g.act === 'reject' ? 'A reason is required. The employee sees it.' : 'Write your question.'}</div>`; return; }
    const step = curStep(c);
    if (U.g.act === 'reject') { rejectClaim(c, who.id, t); toast(`${c.id} rejected. ${S.users[c.user].first} can fix and resubmit.`); }
    else { askInfo(c, who.id, t); markDone('M2'); toast(`Question sent to ${S.users[c.user].first}`); }
    if (step && step.role === 'finance') markDone('F1');
    U.g.act = null; U.drawer = null; save(); render();
  },
  approve: d => {
    const c = S.claims.find(x => x.id === d.id), step = curStep(c); approveClaim(c, me().id); if (step.role === 'finance') markDone('F1');
    const nx = curStep(c); save(); U.drawer = null; render();
    toast(nx ? `Approved. Sent to ${uName(nx.who)} for the next review.` : `${c.id} approved. Now in Pending Payment.`);
  },
  clearSel: () => { U.sel.clear(); render(); },
  bulkApprove: () => {
    const l = reviewQueue(me().id).filter(c => U.sel.has(c.id)); if (l.some(c => c.risk.band === 'High')) return;
    l.forEach(c => approveClaim(c, me().id, 'Bulk approved')); U.sel.clear(); save(); markDone('M3'); render(); toast(`${l.length} claim${l.length > 1 ? 's' : ''} approved`);
  },
  planDecide: d => { const p = S.plans.find(x => x.id === d.id); p.status = d.v; p.decidedBy = me().id; log(null, me().id, `${d.v} trip plan ${p.id} for ${uName(p.user)}`); save(); markDone('M4'); render(); toast(`Trip plan ${d.v.toLowerCase()}. ${S.users[p.user].first} is notified.`); },
  payCur: d => { U.g.payCur = d.v; U.g.payAcc = null; U.sel.clear(); render(); },
  paySubmit: d => {
    const cur = U.g.payCur || 'US', ids = S.claims.filter(c => c.status === 'Pending Payment' && c.cur === cur && U.sel.has(c.id)).map(c => c.id); if (!ids.length) return;
    const b = submitPayment(ids, d.acc, me().id); U.sel.clear(); save(); markDone('F2'); render(); toast(`${b.id}: ${money(b.total, b.cur)} sent to Alex Kim for transfer approval`);
  },
  batchApprove: d => { const b = S.batches.find(x => x.id === d.id); approveBatch(b, me().id); save(); markDone('A1'); render(); toast(`${b.id} released. ${b.ids.length} employee${b.ids.length > 1 ? 's' : ''} paid.`); },
  batchReject: d => { const b = S.batches.find(x => x.id === d.id); rejectBatch(b, me().id); save(); render(); toast(`${b.id} rejected. Claims are back in Pending Payment.`); },
  polToggle: d => { S.policy[d.k] = !S.policy[d.k]; log(null, me().id, `Mileage policy: ${d.k} turned ${S.policy[d.k] ? 'on' : 'off'}`); save(); markDone('A3'); render(); },
  ruleToggle: d => { const r = S.policy.review[+d.i]; r.on = !r.on; log(null, me().id, `Review rule “${r.name}” turned ${r.on ? 'on' : 'off'}`); save(); markDone('A4'); render(); },
  moveRule: d => { const i = +d.i, j = i + +d.d, R = S.policy.review; if (j < 0 || j >= R.length) return; [R[i], R[j]] = [R[j], R[i]]; log(null, me().id, `Moved review rule “${R[j].name}” to priority ${j + 1}`); save(); markDone('A4'); render(); },
  addRate: () => {
    const n = U.g.nr, rate = parseFloat(n.rate), el = document.getElementById('rateErr');
    const er = !(rate > 0 && rate < 5) ? 'Enter a rate per mile between 0 and 5.' : !(n.from > TODAY) ? 'New rates must start after today. Past claims keep the rate that applied on their trip date.' : S.rates.some(r => r.c === n.c && r.v === n.v && r.from === n.from) ? 'A rate already starts on that date.' : '';
    if (er) { el.innerHTML = `<div class="alert err">${er}</div>`; return; }
    const prev = rateFor(n.c, n.v, n.from), r = { c: n.c, v: n.v, from: n.from, rate, src: 'Custom' };
    if (prev && prev.tierAt) Object.assign(r, { tierAt: prev.tierAt, tierRate: prev.tierRate });
    S.rates.push(r); log(null, me().id, `Scheduled ${n.c} ${VEH[n.v]} rate ${CUR[n.c]}${rate}/mi from ${fd(n.from)}`); U.g.nr = null; save(); markDone('A2'); render(); toast('Rate scheduled. It applies to trips on or after that date.');
  },
  exportCsv: () => {
    const rows = [['claim_id', 'employee', 'country', 'trip_date', 'from', 'to', 'purpose', 'evidence', 'claimed_mi', 'commute_mi', 'payable_mi', 'amount', 'currency', 'risk_score', 'risk_band', 'status', 'submitted', 'paid_on']]
      .concat(S.claims.map(c => [c.id, uName(c.user), c.cur, c.date, PL[c.from].name, PL[c.to].name, c.purpose, TIER[c.tier][0], c.miles, c.deduction, c.payable, c.amount, c.cur === 'US' ? 'USD' : 'GBP', c.risk.score, c.risk.band, c.status, c.submitted, c.paidOn || '']));
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `mileage-claims-${TODAY}.csv`; a.click(); markDone('F3'); render(); toast('CSV exported');
  },
});

/* ===== Event wiring ===== */
document.addEventListener('click', e => {
  /* Dismiss the persona menu and the nav drawer from the target as it is right now.
     An action below can re-render the bar, which detaches the target, and a detached
     node no longer answers closest('#proto'), so this has to be decided up front. */
  const a = e.target.closest('[data-a]');
  const act = a && !a.disabled ? a.dataset.a : null;
  const inProto = !!e.target.closest('#proto'), inSide = !!e.target.closest('.side');
  let shut = false;
  if (U.menu && !inProto && act !== 'toggleMenu') { U.menu = false; shut = true; }
  if (U.navOpen && !inSide && act !== 'toggleNav') { U.navOpen = false; shut = true; }
  if (!a || a.disabled) { if (shut) render(); return; }
  const stop = e.target.closest('[data-stop]'); if (stop && a.contains(stop) && a !== stop) return; // clicks inside a sheet/checkbox cell don't trigger the parent
  if (a.tagName === 'A') e.preventDefault();
  const f = A[a.dataset.a]; if (f) f(a.dataset, a, e); else if (shut) render();
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset, val = t.type === 'checkbox' ? t.checked : t.value;
  let rr = !!d.rr;
  if (d.f) { U.form[d.f] = val; if (!rr) { const p = document.getElementById('preview'); if (p) p.innerHTML = previewHtml(me()); const cs = document.getElementById('calSug'); if (cs && d.f === 'purpose') cs.innerHTML = calSuggest(me()); } }
  else if (d.stopi != null) { U.form.stops[+d.stopi] = val; rr = true; }
  else if (d.g) U.g[d.g] = val;
  else if (d.gp) U.g.plan[d.gp] = val;
  else if (d.gb) U.g.bank[d.gb] = val;
  else if (d.gn) { U.g.nr[d.gn] = val; if (d.gn === 'c') U.g.nr.v = 'car'; }
  else if (d.a2 === 'vehicle') { me().vehicle = val; save(); rr = true; }
  else if (d.pol) { const n = parseInt(val, 10); if (n >= 1 && n <= 12) { S.policy[d.pol] = n; save(); markDone('A3'); } }
  else if (d.rule) { const r = S.policy.review.find(x => x.id === d.rule), n = parseFloat(val); if (n >= 0) { r.cond[d.rk] = n; save(); markDone('A4'); } }
  else if (d.sel) { if (val) U.sel.add(d.sel); else U.sel.delete(d.sel); rr = true; }
  else if (d.selall) { d.selall.split(',').forEach(id => (val ? U.sel.add(id) : U.sel.delete(id))); rr = true; }
  if (rr && t.tagName !== 'TEXTAREA' && t.type !== 'text' && t.type !== 'number') render();
  if (d.gp) { const el = document.getElementById('planEst'); if (el) el.innerHTML = planEst(me(), U.g.plan); }
});
document.addEventListener('change', e => { const d = e.target.dataset; if ((d.pol || d.rule) && S) { log(null, me().id, d.pol ? `Claim window set to ${S.policy.windowMonths} months` : `Review rule amount changed to ${e.target.value}`); save(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (U.drawer) A.closeDrawer(); else if (U.sheet) A.closeSheet(); else if (U.jOpen) A.toggleJ(); else if (U.menu) A.toggleMenu(); else if (U.navOpen) A.toggleNav(); } });

/* Boot */
(function boot() {
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  if (!S || !S.users || S.ver !== DATA_VER) seed();
  (S.places || []).forEach(p => { PL[p.id] = p; });
  setPersona('u1');
  // Warm the route cache so first maps and distances are real road distances.
  const warm = new Set(); S.claims.forEach(c => warm.add(c.ids.join('>'))); Object.values(S.users).filter(u => u.home).forEach(u => warm.add([u.home, u.office].join('>')));
  [...warm].forEach(k => ensureRoute(k.split('>')));
})();

/* Plain-English glossary, opened from the top bar on every screen. */
const GLOSSARY = [
  ['Bank number (routing number)', 'A 9-digit code that tells us which US bank you use. Your banking app shows it next to your account number. UK banks use a 6-digit sort code instead.'],
  ['Government mileage rate', 'The amount per mile the tax office says is fair for business driving: 76¢ a mile in the US (IRS) and 55p a mile in the UK (HMRC). Paying this rate is tax-free for the employee.'],
  ['UK 10,000-mile rule', 'In the UK the rate is 55p a mile for the first 10,000 business miles in a tax year (6 April to 5 April), then 25p a mile after that.'],
  ['Commute deduction', 'Your company policy takes off your normal home-to-office distance when a trip starts or ends at home, because you would have driven that anyway. (US tax rules allow some home-to-client trips, so this is a company choice.)'],
  ['GPS-verified / Map route / Manual', 'How the distance was measured: recorded live by your phone, worked out from a map, or typed in by you. We trust them in that order.'],
  ['Risk score', 'A 0–100 score that tells the reviewer how closely to check a claim. Each reason adds or removes points, and the reviewer sees all of them. Low (0–24), Medium (25–49), High (50+).'],
  ['Trip plan', 'Optional approval before a long or costly drive. A claim linked to an approved plan is reviewed faster.'],
  ['Pending Review', 'Waiting for your manager (and, for some claims, Finance) to check it.'],
  ['Needs info', 'A reviewer asked you a question. Reply from the claim.'],
  ['Pending Payment', 'Approved, waiting for Finance to send the money.'],
  ['Payment Submitted', 'Finance has prepared the payment, and an admin is giving the final OK.'],
  ['Paid', 'The money has been sent to your bank account.'],
  ['Claim window', 'How long after a trip you can still claim it (3 months here). Older trips need an exception from Finance.'],
];
Object.assign(A, {
  toggleG: () => { U.glOpen = !U.glOpen; U.jOpen = false; render(); },
  demoBank: () => { Object.assign(U.g.bank, { routing: '021000021', acct: '12345678' }); render(); },
});
const _protoBar = protoBar;
protoBar = function () { return _protoBar().replace('<button class="pbtn" data-a="reset">', '<button class="pbtn" data-a="toggleG">What do these terms mean?</button><button class="pbtn" data-a="reset">'); };
const _render = render;
render = function (top) {
  _render(top);
  let g = document.getElementById('gloss');
  if (!g) { g = document.createElement('div'); g.id = 'gloss'; document.body.appendChild(g); }
  g.innerHTML = U.glOpen ? `<div class="guide jpanel" style="width:400px"><div class="row sb"><h3>Plain-English glossary</h3><button class="ib" data-a="toggleG" aria-label="Close">${ic(I.x)}</button></div>
    ${GLOSSARY.map(([t, d]) => `<div class="rsn" style="display:block;padding:10px 0"><div class="b sm">${t}</div><div class="sm muted" style="margin-top:2px">${d}</div></div>`).join('')}</div>` : '';
};
render(true);
