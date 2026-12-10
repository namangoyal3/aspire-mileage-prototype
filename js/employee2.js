'use strict';
/* Employee: claim form with live estimate and review path. */
function defaultForm(u, extra = {}) {
  const client = placesFor(u).find(p => p.type === 'client').id;
  return { mode: 'route', date: addDays(TODAY, -1), from: u.office, to: client, stops: [], roundTrip: false, manualMiles: '', manualReason: '', manualNote: '', vehicle: u.vehicle, purpose: '', budget: '', planId: '', device: u.device, lateException: false, exceptionReason: '', ...extra };
}
function frequentRoutes(u) {
  const m = {}; myClaims(u).filter(c => !c.stops.length).forEach(c => { const k = c.from + '>' + c.to; m[k] = (m[k] || 0) + 1; });
  return Object.entries(m).filter(([, n]) => n >= 2).map(([k]) => k.split('>'));
}
EMP.add = u => {
  const f = U.form; if (!f) return EMP.home(u);
  const gps = f.mode === 'gps', locked = S.policy.gpsOrMapOnly;
  const title = f.editOf ? 'Edit claim' : f.resubmitOf ? 'Fix and resubmit' : gps ? 'Review recorded trip' : 'Add a past trip';
  const plans = S.plans.filter(p => p.user === u.id && p.status === 'Approved' && (!p.used || p.id === f.planId));
  const fr = gps ? [] : frequentRoutes(u);
  const sel = (k, list) => `<select class="inp" data-f="${k}" data-rr="1">${list}</select>`;
  return `${mhead(title, U.p.back || 'home')}<div class="mb">
    ${f.resubmitOf ? `<div class="alert err">${ic(I.alert, 16)}<span><b>Rejected:</b> ${esc(S.claims.find(c => c.id === f.resubmitOf).rejectReason)}</span></div>` : ''}
    ${gps ? `<div class="card col g12"><div class="row sb"><span class="b">${tierPill(f.mock || f.speedFlag ? 'C' : 'A')}</span><span class="sm muted">${fd(f.date)} · ${f.time}–${f.end}</span></div>
        <div class="map" data-map="${fullIds(f).join(',')}"></div><dl class="kv"><dt>From</dt><dd>${esc(PL[f.from].name)}</dd><dt>To</dt><dd>${esc(PL[f.to].name)}</dd><dt>Recorded</dt><dd>${f.gpsMiles} mi</dd></dl>
        ${f.gapMiles ? `<div class="alert warn">${ic(I.info, 16)}<span>${f.gapMiles} mi had no GPS signal and was filled from the map route. This does not count against you.</span></div>` : ''}</div>`
    : `<div class="seg"><button class="${f.mode === 'route' ? 'on' : ''}" data-a="setMode" data-v="route">${ic(I.route, 14)} Map route</button>
        <button class="${f.mode === 'manual' ? 'on' : ''} ${locked ? 'lock' : ''}" data-a="setMode" data-v="manual">${locked ? ic(I.lock, 13) : ic(I.edit, 14)} Enter distance</button></div>
      ${locked ? `<div class="hint">${COMPANY} only allows GPS or map-route claims.</div>` : ''}
      ${fr.length ? `<div><div class="lbl" style="margin-bottom:6px">Frequent routes</div><div class="chips">${fr.map(r => `<button class="chip ${f.from === r[0] && f.to === r[1] && !f.stops.length ? 'on' : ''}" data-a="useRoute" data-r="${r.join('>')}">${ic(I.swap, 12)} ${esc(short(r[0]))} → ${esc(short(r[1]))}</button>`).join('')}</div></div>` : ''}
      <div class="card col g12">
        <div class="fld"><label>Trip date</label><input class="inp" type="date" data-f="date" data-rr="1" value="${f.date}" max="${TODAY}"></div>
        <div class="fld"><label>From</label>${placeField('form', 'from', f.from, u, 'From')}</div>
        ${f.stops.map((s, i) => `<div class="fld"><label>Stop ${i + 1}</label><div class="stop-row"><div class="f1">${placeField('form', 'stop' + i, s, u, 'Stop')}</div><button class="ib" data-a="rmStop" data-i="${i}" aria-label="Remove stop">${ic(I.x, 16)}</button></div></div>`).join('')}
        <div class="fld"><label>To</label>${placeField('form', 'to', f.to, u, 'To')}</div>
        <div class="row sb"><button class="lnk" data-a="addStop">${ic(I.plus, 13)} Add a stop</button><label class="row sm">Round trip ${tgl(f.roundTrip, 'fToggle', 'data-k="roundTrip"')}</label></div>
        <div class="map" ${f.mode === 'manual' ? 'data-dash="1"' : ''} data-map="${fullIds(f).join(',')}"></div>
        ${f.mode === 'manual' ? `<div class="fld"><label>Distance driven (miles${f.roundTrip ? ', one way' : ''})</label><input class="inp" type="number" min="0" step="0.1" inputmode="decimal" data-f="manualMiles" value="${esc(f.manualMiles)}" placeholder="0.0"></div>
          <div class="fld"><label>Why are you entering it manually?</label><select class="inp" data-f="manualReason">${opt('', 'Choose a reason', f.manualReason)}${['Forgot to start recording', 'Phone battery died', 'Took a detour (roadworks / closure)', 'Route not on the map', 'Other'].map(x => opt(x, x, f.manualReason)).join('')}</select></div>
          <div class="fld"><label>Note for your approver</label><textarea class="inp" data-f="manualNote" placeholder="Optional">${esc(f.manualNote)}</textarea></div>` : ''}
      </div>`}
    <div class="card col g12">
      <div class="fld"><label>Business purpose</label><input class="inp" data-f="purpose" value="${esc(f.purpose)}" placeholder="Who did you meet and why?"></div>
      <div id="calSug">${calSuggest(u)}</div>
      ${u.c === 'UK' ? `<div class="fld"><label>Vehicle</label><select class="inp" data-f="vehicle" data-rr="1">${Object.entries(VEH).map(([k, v]) => opt(k, v, f.vehicle)).join('')}</select></div>` : ''}
      <div class="fld"><label>Budget</label><select class="inp" data-f="budget">${opt('', 'No budget', f.budget)}${BUDGETS.map(b => opt(b, b, f.budget)).join('')}</select></div>
      <div class="fld"><label>Trip plan</label><select class="inp" data-f="planId" data-rr="1">${opt('', plans.length ? 'Not linked' : 'No approved plans', f.planId)}${plans.map(p => opt(p.id, `${fd(p.date)} · ${short(p.from)} → ${short(p.to)}`, f.planId)).join('')}</select></div>
    </div>
    <div id="preview">${previewHtml(u)}</div>
    <div class="card col" style="gap:6px"><div class="row b sm">${ic(I.lock, 15)} Who will see this trip</div>
      <div class="sm"><b>${esc(uName(u.mgr))}</b> (your manager)${S.users.u4 ? ', <b>Finance</b>' : ''} and your company’s admins will see: ${f.mode === 'gps' ? 'the recorded route on a map' : 'the start, stops and end'}, the distance, ${f.mode === 'gps' ? 'start and end times, ' : ''}the date and your purpose.</div>
      <div class="xs muted">Not shared: any other trip, or your location before Start and after Stop.${f.mode === 'gps' && S.policy.deleteRaw ? ' Detailed GPS points are deleted after approval.' : ''}</div></div>
    <div id="formErr"></div>
  </div><div class="sticky-foot"><button class="btn g block lg" data-a="submitForm">${f.editOf ? 'Save changes' : 'Submit claim'}</button></div>`;
};
function calSuggest(u) {
  const f = U.form, cal = calMatch(u, f, fullIds(f));
  return cal && f.purpose !== cal.title ? `<div class="chips"><button class="chip" data-a="fset" data-k="purpose" data-v="${esc(cal.title)}">${ic(I.cal, 13)} From your calendar: “${esc(cal.title)}”</button></div>` : '';
}

function pathSteps(u, ev, c) {
  const bank = u.bank || 'your bank account';
  if (ev.path.auto) return [['done', 'Approved automatically', `GPS-verified, low-risk trip (rule “${ev.path.rule}”)`], ['wait', `Paid to ${bank}`, `Expected by ${fd(addBiz(TODAY, 3))}`]];
  return [...ev.path.steps.map(s => ['wait', `${uName(s.who)} reviews`, s.role === 'manager' ? 'Your manager' : 'Finance team']), ['wait', `Paid to ${bank}`, 'About 3 business days after approval']];
}
function previewHtml(u) {
  const f = U.form; if (!f) return '';
  const ev = evaluate(f, u, f.editOf), c = ev.c, cur = u.c;
  const late = f.date < lateCutoff();
  const extra = ev.rk.reasons.filter(r => r.p > 0 && r.emp);
  const pending = c.route.approx && f.mode !== 'gps';
  if (pending) ensureRoute(c.ids).then(() => { if (U.form === f) { const p = document.getElementById('preview'); if (p) p.innerHTML = previewHtml(u); } });
  return `<div class="card col g12">
    <div class="row sb"><div><div class="xs muted">You'll be reimbursed</div><div style="font-size:28px;font-weight:700;letter-spacing:-.02em">${money(c.amount, cur)}</div></div>${tierPill(ev.tier)}</div>
    <div class="brk">
      ${f.mode === 'manual' ? `<div><span class="muted">Map route for comparison</span><span>${pending ? 'calculating…' : c.route.miles + ' mi'}</span></div>` : ''}
      <div><span class="muted">${f.mode === 'gps' ? 'Recorded distance' : f.mode === 'manual' ? 'Distance you entered' : 'Map route distance'}</span><span>${pending && f.mode === 'route' ? '≈ ' : ''}${c.claimed} mi</span></div>
      ${c.deduction ? `<div><span class="muted">Minus your usual commute</span><span class="red">− ${c.deduction} mi</span></div>` : ''}
      ${c.lines.map(l => `<div><span class="muted">${esc(l[0])}</span><span>${money(l[1], cur)}</span></div>`).join('')}
      <div class="tot"><span>Total</span><span>${money(c.amount, cur)}</span></div>
    </div>
    <div class="xs muted">${c.rate ? `${SRC[c.rate.src] || c.rate.src}, in force from ${fdy(c.rate.from)}${c.ytd != null ? ` · You've claimed ${c.ytd.toLocaleString()} business miles since 6 April (UK tax year)` : ''}` : 'No rate configured for this date'}${c.deduction ? ` · Your usual drive between home and office (${commuteOneWay(u)} mi each way) isn't claimable` : ''}</div>
  </div>
  ${ev.dup ? `<div class="alert err">${ic(I.alert, 16)}<span>You already claimed this route on ${fd(ev.dup.date)} (${ev.dup.id}). Submit only if this was a separate trip.</span></div>` : ''}
  ${late ? `<div class="alert err col" style="align-items:stretch">${ic(I.alert, 16)}<span>This trip is older than ${S.policy.windowMonths} months (before ${fd(lateCutoff())}). Claims outside the window need an exception from Finance.</span>
      <label class="row sm"><input type="checkbox" data-f="lateException" data-rr="1" ${f.lateException ? 'checked' : ''}> Request an exception</label>
      ${f.lateException ? `<input class="inp" data-f="exceptionReason" value="${esc(f.exceptionReason)}" placeholder="Why is this late?">` : ''}</div>` : ''}
  <div class="card"><div class="b sm">What happens next</div><div class="tl mt12">
    ${pathSteps(u, ev).map(([st, t, d]) => `<div class="tl-i"><div class="tl-d ${st === 'done' ? 'done' : ''}">${st === 'done' ? ic(I.check, 12) : ''}</div><div><div class="sm b">${esc(t)}</div><div class="xs muted">${esc(d)}</div></div></div>`).join('')}</div>
    ${extra.length && !ev.path.auto ? `<div class="alert warn mt12">${ic(I.info, 16)}<div><b>Extra checks on this claim</b><div class="xs">${extra.map(r => '• ' + esc(r.emp)).join('<br>')}</div></div></div>` : ''}
  </div>`;
}
function validateForm(u) {
  const f = U.form, e = [], ev = evaluate(f, u, f.editOf);
  if (!f.purpose.trim()) e.push(['purpose', 'Add a business purpose. Tax rules need one for every trip.']);
  if (f.mode !== 'gps' && fullIds(f).some((id, i, a) => i && id === a[i - 1])) e.push(['to', 'Each stop must be a different place.']);
  if (f.date > TODAY) e.push(['date', 'The trip date can’t be in the future.']);
  if (f.mode === 'manual') {
    if (S.policy.gpsOrMapOnly) e.push(['', 'Manual distance is turned off by your company.']);
    if (!(parseFloat(f.manualMiles) > 0)) e.push(['manualMiles', 'Enter the distance you drove.']);
    if (!f.manualReason) e.push(['manualReason', 'Tell us why you’re entering the distance manually.']);
  }
  if (ev.c.payable <= 0) e.push(['', 'Nothing to claim after the commute deduction.']);
  if (f.date < lateCutoff() && !f.lateException) e.push(['', `Trips older than ${S.policy.windowMonths} months need an exception.`]);
  if (f.lateException && !f.exceptionReason.trim()) e.push(['exceptionReason', 'Say why the claim is late.']);
  return e;
}
EMP.done = u => {
  const c = S.claims.find(x => x.id === U.p.id); if (!c) return EMP.home(u);
  const auto = c.status === 'Pending Payment';
  return `<div class="mb" style="padding-top:60px;text-align:center"><div class="big-ic" style="background:var(--green-50);color:var(--green)">${ic(I.check, 32)}</div>
    <h2 style="font-size:22px">${auto ? 'Approved automatically' : 'Claim submitted'}</h2>
    <div style="font-size:34px;font-weight:700;letter-spacing:-.02em">${money(c.amount, c.cur)}</div>
    <div class="muted">${esc(routeTxt(c))} · ${c.payable} mi · ${fd(c.date)}</div>
    <div class="card" style="text-align:left">${auto ? `Paid to <b>${esc(u.bank)}</b> by <b>${fd(payEta(c))}</b>.` : `<b>${esc(uName(c.steps[0].who))}</b> will review it${c.steps.length > 1 ? `, then <b>${esc(uName(c.steps[1].who))}</b>` : ''}. You'll be notified at each step.`}</div>
    <button class="btn g block lg" data-a="openClaim" data-id="${c.id}">View claim</button><button class="btn o block" data-a="go" data-s="home">Back to home</button></div>`;
};

/* Claims list and detail */
EMP.claims = u => {
  const t = U.g.ctab || 'active', cl = myClaims(u);
  const list = t === 'active' ? cl.filter(c => OPEN.includes(c.status) || c.status === 'Rejected') : t === 'paid' ? cl.filter(c => c.status === 'Paid') : cl;
  const paid = cl.filter(c => c.status === 'Paid').reduce((a, c) => a + c.amount, 0);
  return `${mhead('Mileage claims', '', `<button class="ib" data-a="newClaim" aria-label="New claim">${ic(I.plus)}</button>`)}<div class="mb">
    <div class="row g8"><div class="card f1"><div class="xs muted">In progress</div><div class="b" style="font-size:18px">${money(cl.filter(c => OPEN.includes(c.status)).reduce((a, c) => a + c.amount, 0), u.c)}</div></div>
      <div class="card f1"><div class="xs muted">Paid this year</div><div class="b" style="font-size:18px">${money(paid, u.c)}</div></div></div>
    <div class="seg">${[['active', 'Active'], ['paid', 'Paid'], ['all', 'All']].map(([k, l]) => `<button class="${t === k ? 'on' : ''}" data-a="gset" data-k="ctab" data-v="${k}" data-rr="1">${l}</button>`).join('')}</div>
    ${list.length ? `<div class="list">${list.map(claimLi).join('')}</div>` : '<div class="empty">Nothing here</div>'}</div>`;
};
function timelineHtml(c) {
  const items = [['done', 'Submitted', fd(c.submitted)]];
  if (c.rule && !c.steps.length && c.approvedOn) items.push(['done', 'Approved automatically', `Rule “${c.rule}”`]);
  c.steps.forEach(s => items.push([s.state === 'approved' ? 'done' : s.state === 'rejected' ? 'bad' : s.state === 'current' ? 'cur' : '', `${uName(s.who)} · ${s.role === 'manager' ? 'Manager' : 'Finance'}`,
    s.state === 'approved' ? 'Approved ' + fd(s.at) : s.state === 'rejected' ? 'Rejected ' + fd(s.at) : s.state === 'current' ? (c.status === 'Needs info' ? 'Waiting for your reply' : 'Reviewing now') : 'Next']));
  if (c.status !== 'Rejected') {
    const u = S.users[c.user];
    items.push([c.status === 'Paid' ? 'done' : c.status === 'Payment Submitted' ? 'cur' : '', c.status === 'Paid' ? `Paid to ${u.bank}` : 'Payment',
      c.status === 'Paid' ? fd(c.paidOn) : c.status === 'Payment Submitted' ? `Payment being released · expected by ${fd(payEta(c))}` : c.status === 'Pending Payment' ? `Approved · expected by ${fd(payEta(c))}` : 'After approval']);
  }
  return `<div class="tl">${items.map(([st, t, d]) => `<div class="tl-i"><div class="tl-d ${st}">${st === 'done' ? ic(I.check, 12) : st === 'bad' ? ic(I.x, 12) : ''}</div><div><div class="sm b">${esc(t)}</div><div class="xs muted">${esc(d)}</div></div></div>`).join('')}</div>`;
}
EMP.claim = u => {
  const c = S.claims.find(x => x.id === U.p.id); if (!c) return EMP.claims(u);
  if (['Pending Payment', 'Paid', 'Payment Submitted'].includes(c.status)) markDone('E12');
  const editable = c.status === 'Pending Review' && c.steps.every(s => s.state !== 'approved');
  return `${mhead(c.id, 'claims')}<div class="mb">
    <div class="card col g12"><div class="row sb"><div><div style="font-size:26px;font-weight:700">${money(c.amount, c.cur)}</div><div class="sm muted">${esc(routeTxt(c))}</div></div>${pill(c.status)}</div>
      <div class="map" data-map="${c.ids.join(',')}" ${c.mode === 'manual' ? 'data-dash="1"' : ''}></div>
      <dl class="kv"><dt>Date</dt><dd>${fdw(c.date)}${c.time ? ' · ' + c.time : ''}</dd><dt>Evidence</dt><dd>${tierPill(c.tier)}</dd><dt>Distance</dt><dd>${c.miles} mi${c.deduction ? ` − ${c.deduction} commute = ${c.payable} mi` : ''}</dd>
      <dt>Purpose</dt><dd>${esc(c.purpose)}</dd>${c.budget ? `<dt>Budget</dt><dd>${esc(c.budget)}</dd>` : ''}${c.planId ? `<dt>Trip plan</dt><dd>${c.planId}</dd>` : ''}</dl></div>
    ${c.status === 'Needs info' ? `<div class="card col g12" style="border-color:#D9D6FE"><div class="row">${avatar(S.users[c.info.by], 28)}<div><div class="sm b">${esc(uName(c.info.by))} asked</div><div class="xs muted">${fd(c.info.at)}</div></div></div>
      <div style="background:var(--purple-50);padding:10px 12px;border-radius:12px">${esc(c.info.msg)}</div>
      <textarea class="inp" data-g="reply" placeholder="Your reply">${esc(U.g.reply || '')}</textarea><div id="replyErr"></div>
      <button class="btn g block" data-a="reply" data-id="${c.id}">${ic(I.send, 14)} Send reply</button></div>` : ''}
    ${c.status === 'Rejected' ? `<div class="alert err col" style="align-items:stretch"><b>Rejected by ${esc(uName(c.steps.find(s => s.state === 'rejected')?.who))}</b><span>${esc(c.rejectReason)}</span>
      <button class="btn g block" data-a="resubmit" data-id="${c.id}">Fix and resubmit</button></div>` : ''}
    <div class="card"><div class="b sm" style="margin-bottom:12px">Progress</div>${timelineHtml(c)}</div>
    ${editable ? `<div class="row"><button class="btn o f1" data-a="editClaim" data-id="${c.id}">${ic(I.edit, 14)} Edit</button><button class="btn d f1" data-a="withdraw" data-id="${c.id}">${ic(I.trash, 14)} Withdraw</button></div>` : ''}
  </div>`;
};

/* Trip plans (pre-approval) */
EMP.plans = u => {
  const ps = S.plans.filter(p => p.user === u.id);
  return `${mhead('Trip plans', '', `<button class="ib" data-a="go" data-s="planNew" aria-label="New plan">${ic(I.plus)}</button>`)}<div class="mb">
    <div class="alert info">${ic(I.info, 16)}<span>Planning a long drive? Get it approved first. Claims linked to an approved plan are reviewed faster.</span></div>
    <button class="btn s block" data-a="go" data-s="planNew">${ic(I.plus, 14)} Request a trip plan</button>
    ${ps.length ? `<div class="list">${ps.map(p => `<div class="li"><div class="li-ic">${ic(I.cal)}</div><div class="f1"><div class="b">${esc(short(p.from))} → ${esc(short(p.to))}${p.roundTrip ? ' ⇄' : ''}</div>
      <div class="sm muted">${fdw(p.date)} · ${p.estMiles} mi · ${esc(p.purpose)}</div>${p.used ? `<div class="xs grn">Claimed as ${p.used}</div>` : ''}${p.status === 'Rejected' ? `<div class="xs red">${esc(p.note || '')}</div>` : ''}</div>
      <div class="ar"><div class="b">${money(p.estAmount, u.c)}</div>${pill(p.status)}${p.status === 'Approved' && !p.used ? `<button class="lnk" data-a="claimPlan" data-id="${p.id}">Claim</button>` : ''}</div></div>`).join('')}</div>` : '<div class="empty">No trip plans yet</div>'}</div>`;
};
EMP.planNew = u => {
  if (!U.g.plan) U.g.plan = { date: addDays(TODAY, 3), from: u.office, to: placesFor(u).filter(p => p.type === 'client')[1].id, roundTrip: true, purpose: '' };
  const p = U.g.plan, ids = fullIds(p), r = routeNow(ids), rate = rateFor(u.c, u.vehicle, p.date);
  ensureRoute(ids).then(() => { const el = document.getElementById('planEst'); if (el && U.g.plan === p) el.innerHTML = planEst(u, p); });
  const sel = k => placeField('plan', k, p[k], u, k);
  return `${mhead('Request a trip plan', 'plans')}<div class="mb"><div class="card col g12">
    <div class="fld"><label>Date of trip</label><input class="inp" type="date" data-gp="date" data-rr="1" min="${TODAY}" value="${p.date}"></div>
    <div class="fld"><label>From</label>${sel('from')}</div><div class="fld"><label>To</label>${sel('to')}</div>
    <label class="row sm sb">Round trip ${tgl(p.roundTrip, 'planToggle')}</label>
    <div class="map" data-map="${ids.join(',')}"></div>
    <div class="fld"><label>Purpose</label><input class="inp" data-gp="purpose" value="${esc(p.purpose)}" placeholder="e.g. Quarterly review with Delta Foods"></div></div>
    <div class="card" id="planEst">${planEst(u, p)}</div><div id="planErr"></div>
    <div class="hint">Your manager approves the plan. It's an estimate: you claim the real distance after the trip.</div>
  </div><div class="sticky-foot"><button class="btn g block lg" data-a="planSubmit">Send for approval</button></div>`;
};
function planEst(u, p) {
  const r = routeNow(fullIds(p)), rate = rateFor(u.c, u.vehicle, p.date), amt = rate ? r.miles * rate.rate : 0;
  return `<div class="row sb"><div><div class="xs muted">Estimated reimbursement</div><div style="font-size:24px;font-weight:700">${money(amt, u.c)}</div></div><div class="tr"><div class="b">${r.approx ? '≈ ' : ''}${r.miles} mi</div><div class="xs muted">${rate ? CUR[u.c] + rate.rate + ' per mile' : ''}</div></div></div>`;
}

/* Profile and settings */
EMP.profile = u => `${mhead('Profile', '')}<div class="mb">
  <div class="card row g12">${avatar(u, 48)}<div><div class="b">${esc(u.name)}</div><div class="sm muted">${esc(u.title)} · ${COMPANY}</div></div></div>
  <div class="list">
    <div class="li"><div class="li-ic">${ic(I.bank)}</div><div class="f1"><div class="b">Payout account</div><div class="sm muted">${esc(u.bank || 'Not set')}</div></div></div>
    <div class="li"><div class="li-ic">${ic(I.car)}</div><div class="f1"><div class="b">Vehicle</div><div class="sm muted">${VEH[u.vehicle]}</div></div>${u.c === 'UK' ? `<select class="inp" style="width:auto" data-a2="vehicle">${Object.entries(VEH).map(([k, v]) => opt(k, v, u.vehicle)).join('')}</select>` : ''}</div>
    <div class="li"><div class="li-ic">${ic(I.home)}</div><div class="f1"><div class="b">Home address</div><div class="sm muted">${esc(PL[u.home].name)} · commute ${commuteOneWay(u)} mi each way</div></div></div>
    <div class="li"><div class="li-ic">${ic(I.gps)}</div><div class="f1"><div class="b">Location while recording</div><div class="sm muted">${u.consent ? 'Allowed, only between Start and Stop' + (u.osLoc === 'once' ? ' · phone asks every time' : u.osLoc === 'deny' ? ' · blocked in phone settings' : '') : 'Off: you can still add trips from the map'}</div></div>${tgl(u.consent, 'toggleConsent')}</div>
    <div class="li"><div class="li-ic">${ic(I.cal)}</div><div class="f1"><div class="b">Work calendar</div><div class="sm muted">${u.calendar ? 'Connected: meeting time and place only' : 'Not connected: you classify trips yourself'}</div></div>${tgl(!!u.calendar, 'toggleCal')}</div>
    <div class="li"><div class="li-ic">${ic(I.shield)}</div><div class="f1"><div class="b">Device</div><div class="sm muted">${u.device === 'company' ? 'Company iPhone (enrolled)' : 'Personal phone'}</div></div></div>
  </div>
  <div class="alert info">${ic(I.lock, 16)}<span>Your company sees route and distance for trips you submit. Raw GPS points are deleted after approval${S.policy.deleteRaw ? '' : ' (turned off by your admin)'}.</span></div></div>`;

/* First-time setup (new joiner) */
EMP.onb = u => {
  const st = U.g.onb || 0, b = U.g.bank || (U.g.bank = { holder: u.name, routing: '', acct: '' });
  const dots = `<div class="row" style="justify-content:center;gap:6px">${[0, 1, 2, 3, 4].map(i => `<span style="width:${i === st ? 18 : 6}px;height:6px;border-radius:9px;background:${i <= st ? 'var(--green)' : '#D0D5DD'}"></span>`).join('')}</div>`;
  const pages = [
    `<div class="big-ic" style="background:var(--green-50);color:var(--green);width:84px;height:84px">${ic(I.car, 40)}</div><h2 style="text-align:center;font-size:22px">Get paid for business driving</h2>
     <div class="col g12">${[[I.gps, 'Record a trip or pick it on the map', 'No odometer maths.'], [I.receipt, 'We apply the right rate', 'The official government rate per mile, US or UK.'], [I.wallet, 'Paid to your bank', 'Usually within 3 working days of approval.']].map(([i, t, d]) => `<div class="card row g12"><div class="li-ic">${ic(i)}</div><div><div class="b">${t}</div><div class="sm muted">${d}</div></div></div>`).join('')}</div>`,
    `<h2 style="font-size:20px">Where should we send your money?</h2><div class="sm muted">Claims are paid straight into your own bank account. You only do this once.</div>
     <div class="card col g12"><div class="fld"><label>Name on the account</label><input class="inp" data-gb="holder" value="${esc(b.holder)}"></div>
     <div class="fld"><label>Bank number</label><input class="inp" data-gb="routing" inputmode="numeric" maxlength="9" value="${esc(b.routing)}" placeholder="9 digits">
       <div class="hint">The 9-digit number that identifies your bank (in the US it's called a <b>routing number</b>). Find it in your banking app under account details, or bottom-left on a cheque.</div></div>
     <div class="fld"><label>Your account number</label><input class="inp" data-gb="acct" inputmode="numeric" maxlength="17" value="${esc(b.acct)}" placeholder="Usually 8 to 12 digits">
       <div class="hint">Your own account number, shown in your banking app.</div></div>
     <button class="lnk" style="align-self:flex-start" data-a="demoBank">Fill in demo details</button></div>`,
    `<h2 style="font-size:20px">Your vehicle and home</h2><div class="sm muted">We use your home address to take out normal commuting miles, which aren't reimbursable.</div>
     <div class="card col g12"><div class="fld"><label>Vehicle</label><select class="inp"><option>Car / van</option></select></div>
     <div class="fld"><label>Home address</label><input class="inp" value="2420 Bancroft Way, Berkeley, CA" readonly></div>
     <div class="fld"><label>Usual office</label><input class="inp" value="${esc(PL[u.office].name)}" readonly></div>
     <div class="alert info">${ic(I.info, 16)}<span>Commute: ${commuteOneWay(u)} mi each way. Trips from home have this deducted.</span></div></div>`,
    `<div class="big-ic" style="background:var(--green-50);color:var(--green);width:84px;height:84px">${ic(I.shield, 40)}</div><h2 style="text-align:center;font-size:20px">Location only while you record</h2>
     <div class="card col g12 sm"><div>• GPS runs only between Start and Stop.</div><div>• Trips you mark Personal are deleted.</div><div>• Raw GPS points are deleted after approval.</div></div>
     <div class="hint" style="text-align:center">Next, your phone will ask for permission. Choose “Allow While Using App”.</div>`,
    `<div class="big-ic" style="background:var(--blue-50);color:var(--blue);width:84px;height:84px">${ic(I.cal, 40)}</div><h2 style="text-align:center;font-size:20px">Connect your work calendar?</h2>
     <div class="sm muted" style="text-align:center">It helps the app tell business trips from personal ones, so you tap less.</div>
     <div class="card col g12 sm"><div class="b">What Aspire reads</div><div>• Only the time and place of meetings on days you drove</div><div class="b mt8">What it never reads</div><div>• Meeting notes, attendees or emails</div><div>• Your personal calendars</div></div>
     <div class="hint" style="text-align:center">You can disconnect it any time in Profile.</div>`,
  ];
  const btn = st === 3 ? `<button class="btn g block lg" data-a="onbLoc" data-v="1">Allow while recording</button><button class="btn o block mt8" data-a="onbLoc" data-v="0">Not now</button>`
    : st === 4 ? `<button class="btn g block lg" data-a="onbDone" data-v="1">Connect work calendar</button><button class="btn o block mt8" data-a="onbDone" data-v="0">Skip for now</button>`
    : `<button class="btn g block lg" data-a="onbNext">${st === 0 ? 'Set up · 2 minutes' : 'Continue'}</button>`;
  return `<div class="mh plain">${st ? `<button class="ib" data-a="onbBack">${ic(I.back)}</button>` : ''}<h1></h1></div><div class="mb" style="min-height:640px;display:flex;flex-direction:column">${dots}<div class="col g16 mt16">${pages[st]}</div><div id="onbErr"></div><div style="margin-top:auto">${btn}</div></div>`;
};
