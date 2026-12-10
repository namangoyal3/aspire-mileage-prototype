'use strict';
/* Guided tour: one claim's life, told in plain words. Each step sets up the screen and does the clicks. */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const highClaim = () => S.claims.find(c => c.user === 'u1' && c.risk.band === 'High' && c.status !== 'Withdrawn');
const TOUR = [
  { who: 'Maya · employee', t: 'This is Maya’s phone', d: 'Maya is a salesperson. She drives her own car to visit clients, and the company pays her back per mile. The dark card shows what the company still owes her.',
    go: () => { A.reset(); setPersona('u1'); } },
  { who: 'Maya · employee', t: 'She taps “Start trip” before driving', d: 'Her phone measures the drive, like a fitness app measures a run. Here we fast-play a drive from her office to a client in San Jose.',
    go: async () => { setPersona('u1'); U.g = { recFrom: 'o-sf', recTo: 'c-sj' }; go('rec'); await sleep(900); await A.recStart(); setTimeout(() => { if (U.rec) U.rec.fast = true; }, 2500); } },
  { who: 'Maya · employee', t: 'The app guesses: business or personal?', d: 'Look at the trip cards. Each one has a guess and the clues behind it. The drive to Acme points to business because it ends at a client’s address. The Saturday Safeway trip says “Looks personal”.',
    go: async () => { while (U.rec) await sleep(200); setPersona('u1'); go('home'); } },
  { who: 'Maya · employee', t: 'She says it was for work, and why', d: 'When the trip ends, the app asks: business or personal? Personal trips are deleted. For business she adds a short reason, which tax rules require.',
    go: async () => { while (U.rec) await sleep(200); const t = S.trips.find(x => x.fromRec) || S.trips[0]; setPersona('u1'); U.g.purpose = 'Quarterly review with Acme'; U.sheet = { type: 'classify', id: t.id }; render(); } },
  { who: 'Maya · employee', t: 'The app works out the money', d: 'Miles × the official US rate (76¢ a mile). The phone measured it on a company phone, so it’s trustworthy and was approved straight away. Maya didn’t calculate anything.',
    go: () => { const u = me(), t = S.trips.find(x => x.fromRec) || S.trips[0]; const c = submitClaim(defaultForm(u, { mode: 'gps', date: t.date, time: t.time, end: t.end, from: t.from, to: t.to, gpsMiles: t.gpsMiles, device: t.device, purpose: 'Quarterly review with Acme', tripId: t.id, suggested: classifyTrip(t, u), auditSeed: 1 }), u); save(); U.tourClaim = c.id; go('done', { id: c.id }); } },
  { who: 'Maya · employee', t: 'What if someone says a personal trip was business?', d: 'Maya taps “It was business” on the Safeway trip. The app warns her that it looked personal and asks why. She can still claim it, but her manager will see that she went against the app’s guess.',
    go: () => { setPersona('u1'); const t = S.trips.find(x => x.to === 's-safeway'); if (t) { U.g.purpose = ''; U.sheet = { type: 'classify', id: t.id }; render(); } } },
  { who: 'Maya · employee', t: 'Some claims need a closer look', d: 'Last Sunday Maya typed in 100 miles by hand, starting from her home. Nothing measured it, so it can’t be approved automatically. It goes to her manager.',
    go: () => { setPersona('u1'); go('claim', { id: highClaim().id }); } },
  { who: 'Priya · manager', t: 'Her manager sees why it was flagged', d: () => `This is the Aspire website. Priya sees the route on a map and every reason in plain words: typed by hand, ${Math.round((highClaim().miles / highClaim().routeMiles - 1) * 100)}% longer than the map route, on a Sunday, from home. She approves it, and it goes to Finance for a second check.`,
    go: () => { setPersona('u3'); go('m-queue'); U.drawer = highClaim().id; render(); } },
  { who: 'Sam · finance', t: 'Finance checks it too, then pays', d: 'Because the claim scored high, Sam from Finance also approves it. Then he pays all approved claims in one go from the company’s Aspire bank account.',
    go: () => { const c = highClaim(); if (curStep(c) && curStep(c).role === 'manager') approveClaim(c, 'u3'); save(); setPersona('u4'); go('f-review'); U.drawer = c.id; render(); } },
  { who: 'Sam · finance', t: 'One click to pay everyone', d: 'Sam picks the approved claims and the account to pay from. Nothing leaves the account yet. The admin gives the final OK, as with all Aspire payments.',
    go: () => { const c = highClaim(); if (curStep(c)) approveClaim(c, 'u4'); save(); setPersona('u4'); go('f-pay'); S.claims.filter(x => x.status === 'Pending Payment' && x.cur === 'US').forEach(x => U.sel.add(x.id)); render(); } },
  { who: 'Alex · admin', t: 'The admin gives the final OK', d: 'Alex sees exactly who gets paid and how much, then approves. The money goes to each employee’s bank account.',
    go: () => { const ids = S.claims.filter(x => x.status === 'Pending Payment' && x.cur === 'US').map(x => x.id); if (ids.length) submitPayment(ids, 'acc-usd', 'u4'); save(); setPersona('u5'); go('a-transfers'); } },
  { who: 'Maya · employee', t: 'Maya gets paid', d: 'Back on Maya’s phone, both trips show Paid. That’s the whole flow: drive, tap, approve, pay. Close the tour to try anything yourself, or switch people in the dark bar at the top.',
    go: () => { S.batches.filter(b => b.status === 'Pending approval').forEach(b => approveBatch(b, 'u5')); save(); setPersona('u1'); U.g.ctab = 'paid'; go('claims'); } },
];
Object.assign(A, {
  tourStart: () => { U.intro = false; U.exOpen = false; U.glOpen = false; U.jOpen = false; U.tour = 0; localStorage.setItem('am-intro', '1'); runTour(); },
  tourNext: () => { if (U.tour < TOUR.length - 1) { U.tour++; runTour(); } },
  tourBack: () => { if (U.tour > 0) { const to = U.tour - 1; U.tour = 0; replayTo(to); } },
  tourEnd: () => { const was = U.tour != null; U.tour = null; U.intro = false; localStorage.setItem('am-intro', '1'); if (was) { A.reset(); toast('Tour finished. Demo data is fresh, so you can try every step yourself.'); } else render(); },
});
let tourBusy = false;
async function runTour() { tourBusy = true; render(); try { await TOUR[U.tour].go(); } finally { tourBusy = false; render(); } }
async function replayTo(n) { tourBusy = true; for (let i = 0; i <= n; i++) { U.tour = i; await TOUR[i].go(); while (U.rec) { U.rec.fast = true; await sleep(150); } } tourBusy = false; render(); }

function tourHtml() {
  if (U.intro) return `<div class="scrim" style="z-index:140"></div><div class="tour-intro"><img src="${LOGO}" alt="Aspire" style="height:24px" onerror="this.remove()">
    <h2>Getting paid back for driving to work</h2>
    <p>Employees use their own car for business trips. This prototype shows how Aspire could measure those trips, check them and pay people back.</p>
    <div class="cast">${[['u1', 'drives to clients'], ['u3', 'her manager, approves'], ['u4', 'Finance, pays'], ['u5', 'admin, final OK']].map(([id, r]) => `<div class="row">${avatar(S.users[id], 34)}<div><div class="b">${S.users[id].first}</div><div class="xs muted">${r}</div></div></div>`).join('')}</div>
    <button class="btn g lg block" data-a="tourStart">Show me how it works · ${TOUR.length} steps</button>
    <button class="btn o block mt8" data-a="tourEnd">Skip, I’ll explore on my own</button></div>`;
  if (U.tour == null) return '';
  const s = TOUR[U.tour], last = U.tour === TOUR.length - 1;
  return `<div class="tour"><div class="row sb"><span class="tour-who">${s.who}</span><span class="xs" style="opacity:.7">Step ${U.tour + 1} of ${TOUR.length}</span></div>
    <div class="tour-bar"><i style="width:${(U.tour + 1) / TOUR.length * 100}%"></i></div>
    <h3>${s.t}</h3><p>${typeof s.d === 'function' ? s.d() : s.d}</p>
    <div class="row sb"><button class="tlink" data-a="tourEnd">Close tour</button><div class="row">
      ${U.tour ? `<button class="btn o smb" data-a="tourBack" ${tourBusy ? 'disabled' : ''}>Back</button>` : ''}
      ${last ? `<button class="btn g smb" data-a="tourEnd">Explore on my own</button>` : `<button class="btn g smb" data-a="tourNext" ${tourBusy ? 'disabled' : ''}>${tourBusy ? 'Working…' : 'Next'}</button>`}</div></div></div>`;
}
const _render2 = render;
render = function (top) {
  _render2(top);
  let t = document.getElementById('tourbox'); if (!t) { t = document.createElement('div'); t.id = 'tourbox'; document.body.appendChild(t); }
  t.innerHTML = tourHtml();
  if (U.tour != null || U.intro) document.querySelectorAll('.guide:not(.jpanel)').forEach(g => { g.style.display = 'none'; });
};
const _protoBar2 = protoBar;
protoBar = function () { return _protoBar2().replace('<div class="personas">', '<button class="pbtn" style="background:var(--green);border-color:var(--green)" data-a="tourStart">▶ Guided tour</button><div class="personas">'); };
U.intro = !localStorage.getItem('am-intro');
render(true);
