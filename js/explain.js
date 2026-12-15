'use strict';
/* One-page diagram: how the app tells business from personal. Opens as an overlay from the top bar or a trip card. */
const EX_TRIPS = {
  biz: { title: 'Wed 9:12am · Office → Northwind', clues: [['Where', 'Northwind is a client', +30], ['Calendar', '“Demo with Northwind” at 10:00', +40], ['When', 'Weekday, work hours', +10], ['History', 'Claimed Northwind before', +15]] },
  per: { title: 'Sat 10:40am · Home → Safeway', clues: [['Where', 'Safeway is a supermarket', -35], ['Calendar', 'No meeting that day', 0], ['When', 'Saturday', -20], ['History', 'Never claimed Safeway', 0]] },
};
const FRAUD = [
  ['Says a personal trip was for work', 'The app’s guess. Going against it needs a reason', 'Manager sees the guess and the reason', 20],
  ['Marks a trip Personal, then claims it later', 'The date and start/end of deleted trips are kept', 'Flagged as re-claimed', 30],
  ['Types in more miles than driven', 'Compared with the map route; typed entries need a reason', 'Shown as “+22% vs map”', 25],
  ['Claims the same trip twice', 'Same day and same stretch of road', 'Warned before sending; flagged', 40],
  ['Two colleagues claim one car trip', 'Another person claimed the same road that day', 'Flagged as “shared car?”', 30],
  ['Fakes the GPS', 'Faking apps detected; impossible speed or jumps', 'Loses GPS trust; needs two approvals', 50],
  ['Claims the drive to work', 'Home and office spotted even a block away', 'Commute taken off automatically', 20],
  ['Fuel on company card and mileage', 'Card spend the same day', 'Flagged to the reviewer', 10],
  ['Splits a long drive into small claims', 'Automatic approval limit counts the whole day', 'Goes to a person instead', 0],
  ['Learns what slips through', 'Random spot checks on 3% of automatic approvals', 'Finance reviews it', 0],
  ['Small, repeated padding', 'Compared with colleagues over 90 days', 'Red when well above the team', 0],
];
function fraudHtml() {
  return `<p class="muted" style="margin:0 0 14px">No single check is enough, so they stack. Each one adds points. Low scores can be approved automatically, medium scores go to the manager, and high scores (50+) need the manager <b>and</b> Finance.</p>
  <div class="tw"><table class="tbl"><thead><tr><th>The trick</th><th>How the app notices</th><th>What happens</th><th class="tr">Points</th></tr></thead><tbody>
  ${FRAUD.map(([a, b, c, p]) => `<tr><td class="b">${a}</td><td class="sm">${b}</td><td class="sm">${c}</td><td class="tr b ${p ? 'red' : 'muted'}">${p ? '+' + p : '–'}</td></tr>`).join('')}</tbody></table></div>
  <div class="ex-src"><b class="sm">What it can't do</b><div class="sm muted" style="margin-top:4px">It can't prove why someone drove somewhere. A real client visit made for personal reasons looks normal. The aim is to make cheating easy to notice and not worth the effort, while honest trips stay quick.</div></div>`;
}
function explainHtml() {
  const ex = EX_TRIPS[U.exK || 'biz'], score = ex.clues.reduce((a, c) => a + c[2], 0), conf = Math.round(100 / (1 + Math.exp(-score / 18)));
  const label = conf >= 60 ? 'Looks business' : conf <= 40 ? 'Looks personal' : 'Not sure', strength = (conf >= 60 ? conf : 100 - conf) >= 85 ? 'strong signs' : 'some signs', pos = Math.max(3, Math.min(97, conf));
  const step = (n, t, d, extra = '') => `<div class="ex-step"><div class="ex-n">${n}</div><div class="f1"><div class="b">${t}</div><div class="sm muted">${d}</div>${extra}</div></div>`;
  return `<div class="scrim" style="z-index:160" data-a="closeExplain"></div><div class="ex-modal" role="dialog" aria-label="How the app decides">
  <div class="row sb"><h2>${U.exTab === 'fraud' ? 'How cheating is caught' : 'How the app tells business from personal'}</h2><button class="ib" data-a="closeExplain" aria-label="Close">${ic(I.x)}</button></div>
  <div class="tabs" style="margin:12px 0 14px">${[['class', 'Business or personal?'], ['fraud', 'How cheating is caught']].map(([k, l]) => `<button class="${(U.exTab || 'class') === k ? 'on' : ''}" data-a="exTab" data-v="${k}">${l}</button>`).join('')}</div>
  ${U.exTab === 'fraud' ? fraudHtml() + '<div class="row mt16" style="justify-content:flex-end"><button class="btn g" data-a="closeExplain">Got it</button></div></div>' : `
  <div class="seg" style="max-width:420px;margin:0 0 18px">${[['biz', 'Example: client visit'], ['per', 'Example: supermarket']].map(([k, l]) => `<button class="${(U.exK || 'biz') === k ? 'on' : ''}" data-a="exK" data-v="${k}">${l}</button>`).join('')}</div>
  <div class="ex-flow">
    ${step(1, 'A trip is recorded', 'The phone records from Start to Stop. Nothing is shared yet.', `<div class="ex-trip">${ic(I.car, 16)} ${ex.title}</div>`)}
    ${step(2, 'The app checks four clues', 'Each clue adds points for business (green) or personal (orange).', `<div class="ex-clues">${ex.clues.map(([h, t, p]) => `<div class="ex-clue ${p > 0 ? 'pos' : p < 0 ? 'neg' : ''}"><div class="xs muted">${h}</div><div class="sm b">${t}</div><div class="ex-pts">${p > 0 ? '+' + p + ' business' : p < 0 ? p + ' personal' : 'no effect'}</div></div>`).join('')}</div>`)}
    ${step(3, 'Points become a guess', 'Lots of business points means strong signs it was for work. Time of day alone is never enough: it needs a place or meeting clue.', `<div class="ex-scale"><span>Personal</span><div class="ex-track"><i style="left:${pos}%"></i></div><span>Business</span></div>
      <div class="ex-verdict ${conf >= 60 ? 'ok' : conf <= 40 ? 'warn' : ''}">${label} · ${strength}</div>`)}
    ${step(4, 'The employee confirms with one tap', 'The app only suggests. A person always decides.', `<div class="ex-outs">
      <div class="ex-out"><div class="b sm grn">Agrees: Business</div><div class="xs muted">Claim goes through the normal checks.</div></div>
      <div class="ex-out"><div class="b sm grn">Agrees: Personal</div><div class="xs muted">Trip is deleted. The company never sees it.</div></div>
      <div class="ex-out alert-out"><div class="b sm red">Disagrees: says Business when it looked personal</div><div class="xs muted">Must write why. The claim is marked for a closer look.</div></div></div>`)}
    ${step(5, 'The manager sees the disagreement', 'Only when the employee went against the guess.', `<div class="ex-mgr">${ic(I.alert, 15)}<span class="sm">“The app thought this was personal (supermarket, Saturday). Maya says: <i>picked up catering for a client lunch</i>.” Priya approves or rejects.</span></div>`)}
  </div>
  <div class="ex-src"><b class="sm">Where the clues come from</b><div class="ex-srcs">
    <span>${ic(I.pin, 14)} Place type: map service</span><span>${ic(I.user, 14)} Client addresses: company's customer list</span><span>${ic(I.cal, 14)} Meetings: work calendar (with permission)</span><span>${ic(I.receipt, 14)} History: past claims</span></div></div>
  <div class="row sb mt16"><span class="xs muted">Points are starting values. They get tuned once real claims and decisions exist.</span><button class="btn g" data-a="closeExplain">Got it</button></div></div>`}`;
}
Object.assign(A, {
  openExplain: () => { U.exOpen = true; U.glOpen = false; render(); },
  closeExplain: () => { U.exOpen = false; render(); },
  exK: d => { U.exK = d.v; render(); },
  exTab: d => { U.exTab = d.v; render(); },
});
const _render3 = render;
render = function (top) {
  _render3(top);
  let x = document.getElementById('explainbox'); if (!x) { x = document.createElement('div'); x.id = 'explainbox'; document.body.appendChild(x); }
  x.innerHTML = U.exOpen ? explainHtml() : '';
  const scr = document.getElementById('scr');
  if (scr && U.s === 'home' && !scr.querySelector('.ex-link')) {
    const h = [...scr.querySelectorAll('.sec-h h3')].find(e => e.textContent.startsWith('Unsubmitted trips'));
    if (h) h.parentElement.insertAdjacentHTML('beforeend', `<button class="lnk ex-link" data-a="openExplain">How does the app decide?</button>`);
  }
};
const _protoBar3 = protoBar;
protoBar = function () { return _protoBar3().replace('<button class="pbtn" data-a="toggleG">', '<button class="pbtn" data-a="openExplain">How it decides</button><button class="pbtn" data-a="toggleG">'); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && U.exOpen) A.closeExplain(); });
render(true);
