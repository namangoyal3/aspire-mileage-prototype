'use strict';
/* Helpers, routing, rates, risk score and review-policy evaluation. */
const r1 = n => Math.round(n * 10) / 10, r2 = n => Math.round(n * 100) / 100;
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const money = (n, c) => CUR[c] + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const D = iso => new Date(iso + 'T12:00:00Z');
const fd = iso => D(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const fdy = iso => D(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const fdw = iso => D(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
const addDays = (iso, n) => { const d = D(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const addMonths = (iso, n) => { const d = D(iso); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };
const addBiz = (iso, n) => { let d = iso; while (n > 0) { d = addDays(d, 1); const w = D(d).getUTCDay(); if (w && w !== 6) n--; } return d; };
const dow = iso => D(iso).getUTCDay();
const nowHM = () => new Date().toTimeString().slice(0, 5);
const initials = n => n.split(' ').map(x => x[0]).join('').slice(0, 2);

function hav(a, b) {
  const R = 3958.8, t = x => x * Math.PI / 180, dp = t(b.lat - a.lat), dl = t(b.lng - a.lng);
  const h = Math.sin(dp / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/* Routing: OSRM public demo server, cached; falls back to straight line x 1.25 when offline. */
const RC = (() => { try { return JSON.parse(localStorage.getItem('am-routes') || '{}'); } catch (e) { return {}; } })();
const RP = {};
function fallbackRoute(ids) {
  let m = 0; for (let i = 1; i < ids.length; i++) m += hav(PL[ids[i - 1]], PL[ids[i]]);
  return { miles: r1(m * 1.25), coords: ids.map(i => [PL[i].lat, PL[i].lng]), approx: true };
}
function routeNow(ids) { return RC[ids.join('>')] || fallbackRoute(ids); }
function ensureRoute(ids) {
  const k = ids.join('>');
  if (RC[k]) return Promise.resolve(RC[k]);
  if (RP[k]) return RP[k];
  const q = ids.map(i => PL[i].lng + ',' + PL[i].lat).join(';');
  RP[k] = fetch(`https://router.project-osrm.org/route/v1/driving/${q}?overview=simplified&geometries=geojson`)
    .then(r => r.json()).then(j => {
      const r = j.routes[0];
      const v = { miles: r1(r.distance / 1609.344), coords: r.geometry.coordinates.map(c => [c[1], c[0]]) };
      RC[k] = v; try { localStorage.setItem('am-routes', JSON.stringify(RC)); } catch (e) { /* quota */ }
      return v;
    }).catch(() => fallbackRoute(ids));
  return RP[k];
}
const fullIds = f => { const ids = [f.from, ...(f.stops || []).filter(Boolean), f.to]; return f.roundTrip ? [...ids, f.from] : ids; };

/* Rates */
function rateFor(c, v, date) {
  return S.rates.filter(r => r.c === c && r.v === v && r.from <= date).sort((a, b) => (a.from < b.from ? 1 : -1))[0];
}
const taxYearStart = date => (date >= date.slice(0, 4) + '-04-06' ? date.slice(0, 4) : String(+date.slice(0, 4) - 1)) + '-04-06';
function ukYtd(uid, date, excludeId) {
  const start = taxYearStart(date);
  return (S.ytdBase[uid] || 0) + S.claims.filter(c => c.user === uid && c.id !== excludeId && c.vehicle === 'car' && !DEAD.includes(c.status) && c.date >= start && c.date <= date)
    .reduce((a, c) => a + c.payable, 0);
}
function commuteOneWay(u) { return routeNow([u.home, u.office]).miles; }

/* Amount: claimed miles -> commute deduction -> payable -> rate (with UK tier split). */
function calc(f, u, excludeId) {
  const ids = fullIds(f), route = routeNow(ids);
  let claimed = f.mode === 'manual' ? (parseFloat(f.manualMiles) || 0) * (f.roundTrip ? 2 : 1) : f.mode === 'gps' ? +f.gpsMiles || 0 : route.miles;
  claimed = r1(claimed);
  const homeLegs = (isHome(ids[0], u) ? 1 : 0) + (isHome(ids[ids.length - 1], u) ? 1 : 0);
  const deduction = S.policy.commute && homeLegs ? r1(Math.min(claimed, homeLegs * commuteOneWay(u))) : 0;
  const payable = r1(Math.max(0, claimed - deduction));
  const rate = rateFor(u.c, f.vehicle || 'car', f.date);
  const lines = []; let amount = 0;
  if (rate) {
    if (rate.tierAt) {
      const ytd = ukYtd(u.id, f.date, excludeId);
      const lo = r1(Math.max(0, Math.min(payable, rate.tierAt - ytd))), hi = r1(payable - lo);
      if (lo) lines.push([`${lo} mi × ${CUR[u.c]}${rate.rate.toFixed(2)}`, lo * rate.rate]);
      if (hi) lines.push([`${hi} mi × ${CUR[u.c]}${rate.tierRate.toFixed(2)} (lower rate after ${rate.tierAt.toLocaleString()} miles this tax year)`, hi * rate.tierRate]);
      amount = lo * rate.rate + hi * rate.tierRate;
      return { ids, route, claimed, deduction, payable, rate, lines, amount: r2(amount), ytd: r1(ytd), tierHit: hi > 0 };
    }
    amount = payable * rate.rate; lines.push([`${payable} mi × ${CUR[u.c]}${rate.rate.toFixed(3).replace(/0$/, '')}`, amount]);
  }
  return { ids, route, claimed, deduction, payable, rate, lines, amount: r2(amount) };
}
const calMatch = (u, f, ids) => u.calendar && S.cal.find(e => e.user === u.id && e.date === f.date && ids.includes(e.place));
const fuelTx = (u, date) => S.card.find(x => x.user === u.id && x.date === date && x.cat === 'Fuel');
const lateCutoff = () => addMonths(TODAY, -S.policy.windowMonths);
/* Places within 0.5 mi of home or office count as home or office, so starting a block away doesn't dodge the commute rule. */
const near = (a, b) => a && b && (a === b || hav(PL[a], PL[b]) < 0.5);
const isHome = (id, u) => near(id, u.home), isOffice = (id, u) => near(id, u.office);
const legsOf = ids => ids.slice(1).map((id, i) => ids[i] + '>' + id);
/* Same trip = same date and at least one identical leg (catches round trips split into one-way claims). */
const sharesLeg = (a, b) => { const B = new Set(legsOf(b)); return legsOf(a).some(l => B.has(l)); };
function duplicateOf(u, f, ids, excludeId) {
  return S.claims.find(c => c.user === u.id && c.id !== excludeId && c.date === f.date && !DEAD.includes(c.status) && sharesLeg(c.ids, ids));
}
function autoRule() { return S.policy.review.find(r => r.then === 'auto'); }

function riskOf(x) {
  const R = [], add = (t, p, emp) => R.push({ t, p, emp: emp || null });
  if (x.mode === 'manual') add('Manual distance entry', 25, 'You entered the distance manually');
  if (x.routeMiles > 0 && x.claimed > x.routeMiles * 1.15) add(`Distance ${Math.round((x.claimed / x.routeMiles - 1) * 100)}% above map route (${x.routeMiles} mi)`, 20, 'Distance is longer than the map route');
  if (x.home) add('Starts or ends at home address', 20, 'Trip starts or ends at your home');
  if ((x.weekend || x.offHours) && !x.cal) add(x.weekend ? 'Weekend trip, no calendar match' : 'Outside 7:00–20:00, no calendar match', 15, 'Weekend or out-of-hours trip with no meeting found');
  if (x.dup) add(`Possible duplicate of ${x.dup.id}`, 40, `Looks the same as ${x.dup.id}, which you already claimed`);
  if (x.mode === 'manual' && x.claimed > 20 && x.claimed % 5 === 0) add('Distance is a round number (like 100)', 5);
  if (x.fuel) add(`Fuel on company card same day (${x.fuel.merchant}, ${money(x.fuel.amt, x.c)})`, 10, 'Your company card paid for fuel the same day');
  if (x.nearThr) add('Amount is just under the automatic-approval limit', 10);
  if (x.mock) add('Phone may be faking its GPS location', 50, 'We could not verify the GPS signal');
  if (x.late) add('Outside claim window (exception requested)', 15, 'Submitted after the claim window');
  if (x.overrode) add(`Claimed as business, but it looks personal (${x.overrode})`, 20, 'The app thought this looked like a personal trip');
  if (x.carpool) add(`${uName(x.carpool.user)} claimed the same trip that day (${x.carpool.id}): shared car?`, 30, 'A colleague claimed the same trip on the same day');
  if (x.speed) add(`GPS shows impossible movement (${x.speed})`, 50, 'The GPS recording looks unrealistic');
  if (x.discarded) add('The same trip was marked Personal earlier, then claimed', 30, 'You marked this trip Personal earlier');
  if (x.planMismatch) add(`Linked trip plan doesn't match (${x.planMismatch})`, 10, 'The linked trip plan is for a different trip');
  if (!x.plan) add('Not planned in advance (no trip plan)', 10);
  if (x.mode === 'gps' && !x.mock && !x.speed && x.device === 'company') add('GPS recorded on a company device', -20);
  if (x.plan) add('Matches an approved trip plan', -15);
  if (x.cal) add(`Calendar match: “${x.cal.title}”`, -10);
  if (x.gap) add(`GPS signal lost for ${x.gap} mi, filled from the map route`, 0);
  const score = Math.max(0, Math.min(100, R.reduce((a, b) => a + b.p, 0)));
  return { score, band: score >= 50 ? 'High' : score >= 25 ? 'Medium' : 'Low', reasons: R };
}
function matchCond(cond, t) {
  if (cond.band && cond.band !== t.band) return false;
  if (cond.tier && cond.tier !== t.tier) return false;
  if (cond.maxAmount != null && (t.dayAmount ?? t.amount) > cond.maxAmount) return false;
  if (cond.minAmount != null && t.amount < cond.minAmount) return false;
  return true;
}
function stepWho(role, u) { return role === 'manager' ? u.mgr : 'u4'; }
function reviewPath(t, u) {
  const mk = (roles, rule) => {
    let steps = roles.map(r => ({ role: r, who: stepWho(r, u) })).filter(s => s.who && s.who !== u.id);
    if (!steps.length) steps = [{ role: 'finance', who: u.id === 'u4' ? 'u5' : 'u4' }]; // never leave a claim with nobody to review it
    return { auto: false, rule, steps };
  };
  if (t.late) return mk(['manager', 'finance'], 'Late claim exception');
  for (const r of S.policy.review) {
    if (!r.on || !matchCond(r.cond, t)) continue;
    if (r.then === 'auto') {
      if (t.audit) return mk(['finance'], 'Random spot check (3% of automatic approvals)');
      return { auto: true, rule: r.name, steps: [] };
    }
    return mk(r.then, r.name);
  }
  return mk(S.policy.fallback, 'Fallback');
}
function evaluate(f, u, excludeId) {
  const c = calc(f, u, excludeId), ids = c.ids;
  const cal = calMatch(u, f, ids), fuel = fuelTx(u, f.date);
  const p0 = f.planId ? S.plans.find(p => p.id === f.planId && p.status === 'Approved') : null;
  // A plan only counts if it is for this trip: same date, same start and end, and not much longer than estimated.
  const planMismatch = !p0 ? null : p0.date !== f.date ? `planned for ${fd(p0.date)}` : (p0.from !== f.from || p0.to !== f.to) ? 'different places' : c.claimed > p0.estMiles * 1.15 ? `over ${p0.estMiles} mi estimate` : null;
  const plan = p0 && !planMismatch ? p0 : null;
  const dup = duplicateOf(u, f, ids, excludeId);
  const carpool = S.claims.find(x => x.user !== u.id && x.id !== excludeId && x.date === f.date && !DEAD.includes(x.status) && sharesLeg(x.ids, ids));
  const discarded = (S.discarded || []).find(d => d.user === u.id && d.date === f.date && near(d.from, f.from) && near(d.to, f.to));
  const sg = f.suggested || classifyTrip({ date: f.date, time: f.time, from: f.from, to: f.to }, u);
  const tier = f.mode === 'gps' ? (f.mock || f.speedFlag ? 'C' : 'A') : f.mode === 'route' ? 'B' : 'C';
  const hr = f.time ? +f.time.slice(0, 2) : null, ar = autoRule();
  const dayTotal = S.claims.filter(x => x.user === u.id && x.id !== excludeId && x.date === f.date && !DEAD.includes(x.status)).reduce((a, x) => a + x.amount, 0);
  const rk = riskOf({ mode: f.mode, c: u.c, claimed: c.claimed, routeMiles: f.mode === 'route' ? 0 : c.route.miles, home: ids.some(id => isHome(id, u)), weekend: [0, 6].includes(dow(f.date)), offHours: hr != null && (hr < 7 || hr >= 20), cal, dup, fuel,
    nearThr: ar && ar.on && c.amount < ar.cond.maxAmount && c.amount >= ar.cond.maxAmount * 0.95, mock: f.mock, late: f.lateException, plan, planMismatch, device: f.device, gap: f.gapMiles, carpool, discarded,
    overrode: sg.label === 'Personal' ? sg.why : null, speed: f.speedFlag || null });
  const audit = f.auditSeed != null ? f.auditSeed < 0.03 : false;
  const path = reviewPath({ tier, band: rk.band, amount: c.amount, dayAmount: c.amount + dayTotal, late: f.lateException, audit }, u);
  return { c, cal, fuel, plan, planMismatch, dup, tier, rk, path, sg };
}

/* Claim lifecycle. Statuses follow Aspire Claims: Pending Review -> Pending Payment -> (Payment Submitted) -> Paid. */
let S; // app state, set in app.js
const uName = id => (id === 'auto' ? 'Auto-approval' : S.users[id] ? S.users[id].name : id);
function log(c, by, text, at) { const e = { at: at || TODAY, time: nowHM(), by, text, claim: c ? c.id : null }; if (c) c.log.push(e); S.audit.unshift(e); }
function submitClaim(f, u, opts = {}) {
  const at = opts.at || TODAY;
  if (f.auditSeed == null) f.auditSeed = Math.random();
  const ev = evaluate(f, u, f.editOf);
  const id = f.editOf || 'ML-' + (++S.seq);
  const c = {
    id, user: u.id, cur: u.c, date: f.date, time: f.time || null, end: f.end || null, mode: f.mode, ids: ev.c.ids, from: f.from, to: f.to, stops: (f.stops || []).filter(Boolean), roundTrip: !!f.roundTrip,
    vehicle: f.vehicle || 'car', purpose: f.purpose.trim(), budget: f.budget || '', planId: ev.plan ? ev.plan.id : null, manualReason: f.manualReason || '', manualNote: f.manualNote || '',
    gapMiles: f.gapMiles || 0, suggested: ev.sg, speedFlag: f.speedFlag || null, mock: !!f.mock, device: f.device || u.device, lateException: !!f.lateException, exceptionReason: f.exceptionReason || '',
    miles: ev.c.claimed, routeMiles: ev.c.route.miles, deduction: ev.c.deduction, payable: ev.c.payable, amount: ev.c.amount, lines: ev.c.lines, rateSrc: ev.c.rate ? ev.c.rate.src : '', rateFrom: ev.c.rate ? ev.c.rate.from : '',
    tier: ev.tier, risk: ev.rk, rule: ev.path.rule, calendar: ev.cal ? ev.cal.title : null, fuel: ev.fuel || null,
    steps: ev.path.steps.map((s, i) => ({ ...s, state: i === 0 ? 'current' : 'waiting', at: null, note: '' })),
    status: ev.path.auto ? 'Pending Payment' : 'Pending Review', submitted: at, approvedOn: ev.path.auto ? at : null, paidOn: null, batch: null, info: null, log: [],
  };
  if (f.editOf) {
    const i = S.claims.findIndex(x => x.id === f.editOf); c.log = S.claims[i].log; S.claims[i] = c; log(c, u.id, 'Edited and resubmitted', at);
  } else {
    S.claims.unshift(c); log(c, u.id, f.resubmitOf ? `Resubmitted (replaces ${f.resubmitOf})` : 'Submitted', at);
    if (f.resubmitOf) { const old = S.claims.find(x => x.id === f.resubmitOf); old.status = 'Withdrawn'; log(old, u.id, `Replaced by ${c.id}`, at); }
  }
  if (ev.path.auto) log(c, 'auto', `Approved automatically by rule “${ev.path.rule}”`, at);
  else log(c, 'auto', `Routed by rule “${ev.path.rule}” to ${c.steps.map(s => uName(s.who)).join(' then ')}`, at);
  if (f.tripId) S.trips = S.trips.filter(t => t.id !== f.tripId);
  if (ev.plan) ev.plan.used = c.id;
  repriceUK(u.id);
  return c;
}
const curStep = c => c.steps.find(s => s.state === 'current');
function approveClaim(c, by, note, at) {
  at = at || TODAY; const s = curStep(c); if (!s) return;
  s.state = 'approved'; s.at = at; s.note = note || '';
  log(c, by, `Approved${c.steps.length > 1 ? ` (step ${c.steps.indexOf(s) + 1} of ${c.steps.length})` : ''}${note ? ': ' + note : ''}`, at);
  const nx = c.steps.find(x => x.state === 'waiting');
  if (nx) nx.state = 'current'; else { c.status = 'Pending Payment'; c.approvedOn = at; }
}
function rejectClaim(c, by, reason, at) { const s = curStep(c); if (s) { s.state = 'rejected'; s.at = at || TODAY; s.note = reason; } c.status = 'Rejected'; c.rejectReason = reason; log(c, by, 'Rejected: ' + reason, at); repriceUK(c.user, 'auto'); }
function askInfo(c, by, msg, at) { c.status = 'Needs info'; c.info = { by, msg, at: at || TODAY, reply: null }; log(c, by, 'Asked for more information: ' + msg, at); }
function replyInfo(c, by, msg) { c.info.reply = msg; c.status = 'Pending Review'; log(c, by, 'Replied: ' + msg); }
const payEta = c => addBiz(c.approvedOn || TODAY, 3);
function submitPayment(ids, accId, by, at) {
  const cl = ids.map(id => S.claims.find(c => c.id === id));
  const b = { id: 'PB-' + (++S.seq), acc: accId, ids, by, at: at || TODAY, status: 'Pending approval', total: r2(cl.reduce((a, c) => a + c.amount, 0)), cur: cl[0].cur };
  S.batches.unshift(b);
  cl.forEach(c => { c.status = 'Payment Submitted'; c.batch = b.id; log(c, by, `Payment submitted from ${accName(accId)} (${b.id})`, at); });
  return b;
}
function approveBatch(b, by, at) {
  b.status = 'Approved'; b.decidedBy = by; const acc = S.accounts.find(a => a.id === b.acc); acc.bal = r2(acc.bal - b.total);
  b.ids.forEach(id => { const c = S.claims.find(x => x.id === id); c.status = 'Paid'; c.paidOn = at || TODAY; log(c, by, `Transfer approved. Paid to ${S.users[c.user].bank}`, at); });
}
function rejectBatch(b, by) { b.status = 'Rejected'; b.decidedBy = by; b.ids.forEach(id => { const c = S.claims.find(x => x.id === id); c.status = 'Pending Payment'; c.batch = null; log(c, by, 'Transfer rejected; back to Pending Payment'); }); }
const accName = id => { const a = S.accounts.find(x => x.id === id); return a ? `${a.name} ${a.num}` : id; };

/* Business or personal? Suggest from signals the company already has. The employee confirms; overriding a "Personal"
   suggestion is allowed but adds risk points so a human sees it. */
function classifyTrip(t, u) {
  const ids = [t.from, t.to], dest = PL[t.to], R = [], add = (txt, p) => R.push({ t: txt, p });
  const cal = calMatch(u, t, ids), hr = t.time ? +t.time.slice(0, 2) : 12, wk = [0, 6].includes(dow(t.date));
  if (cal) add(`Meeting “${cal.title}” in your calendar at ${PL[cal.place].short} that day`, 40);
  if (['client', 'airport'].includes(dest.type)) add(`${dest.short} is a ${dest.type === 'client' ? 'client address in the CRM' : 'airport'}`, 30);
  const fromP = PL[t.from], toOffice = isOffice(t.to, u), fromHome = isHome(t.from, u);
  if (toOffice && fromP && ['client', 'airport'].includes(fromP.type)) add(`Coming back to the office from ${fromP.short}`, 15);
  if ((toOffice && fromHome) || (isOffice(t.from, u) && isHome(t.to, u))) add('Between home and office: that is commuting', -40);
  if (dest.type === 'shop') add(`${dest.short} is a shop or gym, not a business address`, -35);
  if (isHome(t.to, u) && !isOffice(t.from, u)) add('Ends at your home', -10);
  if (wk) add('Weekend', -20); else if (hr >= 8 && hr < 19) add('During work hours', 10);
  if (!wk && (hr < 7 || hr >= 20)) add('Outside work hours', -15);
  const past = S.claims.filter(c => c.user === u.id && c.to === t.to && !DEAD.includes(c.status)).length;
  if (past >= 2) add(`You've claimed trips to ${dest.short} ${past} times before`, 15);
  const score = R.reduce((a, b) => a + b.p, 0), conf = Math.round(100 / (1 + Math.exp(-score / 18)));
  // Time of day alone is never enough: "Business" needs a place or meeting clue.
  const hasReason = R.some(r => r.p >= 15);
  const label = conf >= 60 && hasReason ? 'Business' : conf <= 40 ? 'Personal' : 'Unsure';
  const strength = label === 'Unsure' ? 'No clear signs' : (label === 'Business' ? conf : 100 - conf) >= 85 ? 'Strong signs' : 'Some signs';
  const top = R.filter(r => (label === 'Personal' ? r.p < 0 : r.p > 0)).map(r => r.t);
  return { label, strength, conf: label === 'Personal' ? 100 - conf : conf, reasons: R, why: top.slice(0, 2).join('; ') || 'not enough signals' };
}
/* GPS plausibility: average speed and point-to-point jumps. Real drives have bounded speed and continuous paths. */
function gpsCheck(t) {
  if (!t.time || !t.end) return null;
  const mins = ((+t.end.slice(0, 2) * 60 + +t.end.slice(3)) - (+t.time.slice(0, 2) * 60 + +t.time.slice(3)) + 1440) % 1440;
  const mph = mins > 0 ? t.gpsMiles / (mins / 60) : 999;
  if (mph > 95) return `average ${Math.round(mph)} mph`;
  if (t.jump) return `jumped ${t.jump} mi in one second`;
  return null;
}

/* UK: the 10,000-mile line depends on every earlier trip in the tax year. When a claim is added, rejected or withdrawn,
   re-price the person's open car claims in trip-date order. Paid or in-payment claims are never changed. */
function repriceUK(uid, by) {
  const u = S.users[uid]; if (!u || u.c !== 'UK') return [];
  const changed = [], LOCK = ['Paid', 'Payment Submitted'];
  const years = [...new Set(S.claims.filter(c => c.user === uid).map(c => taxYearStart(c.date)))];
  years.forEach(ys => {
    let ytd = ys === taxYearStart(TODAY) ? (S.ytdBase[uid] || 0) : 0;
    S.claims.filter(c => c.user === uid && c.vehicle === 'car' && !DEAD.includes(c.status) && taxYearStart(c.date) === ys)
      .sort((a, b) => (a.date + a.id < b.date + b.id ? -1 : 1)).forEach(c => {
        const rate = rateFor(u.c, 'car', c.date);
        if (!LOCK.includes(c.status) && rate && rate.tierAt) {
          const lo = r1(Math.max(0, Math.min(c.payable, rate.tierAt - ytd))), hi = r1(c.payable - lo), amt = r2(lo * rate.rate + hi * rate.tierRate);
          if (amt !== c.amount) {
            const was = c.amount; c.amount = amt;
            c.lines = [lo ? [`${lo} mi × ${CUR.UK}${rate.rate.toFixed(2)}`, lo * rate.rate] : null, hi ? [`${hi} mi × ${CUR.UK}${rate.tierRate.toFixed(2)} (lower rate after ${rate.tierAt.toLocaleString()} miles this tax year)`, hi * rate.tierRate] : null].filter(Boolean);
            log(c, by || 'auto', `Re-priced from ${money(was, 'UK')} to ${money(amt, 'UK')} because an earlier claim changed`); changed.push(c);
          }
        }
        ytd += c.payable;
      });
  });
  return changed;
}
