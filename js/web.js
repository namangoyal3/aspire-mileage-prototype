'use strict';
/* Web dashboard for manager, finance and admin, styled on the Aspire web app layout. */
const WEB = {};
const reviewQueue = uid => S.claims.filter(c => c.status === 'Pending Review' && curStep(c) && curStep(c).who === uid && c.user !== uid).sort((a, b) => b.risk.score - a.risk.score);
const teamOf = uid => Object.values(S.users).filter(u => u.mgr === uid).map(u => u.id);
function navFor(u) {
  const q = reviewQueue(u.id).length, pp = S.plans.filter(p => p.status === 'Pending' && S.users[p.user].mgr === u.id).length;
  const pay = S.claims.filter(c => c.status === 'Pending Payment').length, tr = S.batches.filter(b => b.status === 'Pending approval').length;
  const dis = l => ({ l, dis: true });
  const groups = {
    manager: [dis(['Home', I.home]), dis(['Accounts', I.bank]), dis(['Cards', I.card]), { l: ['Claims', I.receipt], kids: [['m-queue', 'Review pending claims', q], ['m-plans', 'Trip plans', pp], ['m-waiting', 'Waiting on employee'], ['m-team', 'Team claims']] }, dis(['Bills', I.doc]), dis(['Policies', I.shield])],
    finance: [dis(['Home', I.home]), dis(['Accounts', I.bank]), dis(['Cards', I.card]), { l: ['Claims', I.receipt], kids: [['f-review', 'Review pending claims', q], ['f-pay', 'Pay approved claims', pay], ['f-all', 'All claims']] }, { l: ['Reports', I.chart], kids: [['f-report', 'Mileage report']] }, dis(['Bills', I.doc])],
    admin: [dis(['Home', I.home]), dis(['Accounts', I.bank]), { l: ['Payments', I.send], kids: [['a-transfers', 'Transfer approvals', tr]] }, { l: ['Claims', I.receipt], kids: [['f-all', 'All claims']] }, { l: ['Reports', I.chart], kids: [['f-report', 'Mileage report'], ['a-audit', 'Audit log']] }, { l: ['Policies', I.shield], kids: [['a-mileage', 'Mileage policy'], ['a-review', 'Claim review policy']] }],
  }[u.role];
  return groups.map(g => g.dis ? `<div class="nv dis">${ic(g.l[1])}${g.l[0]}</div>`
    : `<div class="nv ${g.kids.some(k => k[0] === U.s) ? 'on' : ''}">${ic(g.l[1])}${g.l[0]}</div>${g.kids.map(k => `<button class="nv sub ${U.s === k[0] ? 'on' : ''}" data-a="go" data-s="${k[0]}">${k[1]}${k[2] ? `<span class="n">${k[2]}</span>` : ''}</button>`).join('')}`).join('');
}
function webShell(u) {
  const scr = (WEB[U.s] || WEB[{ manager: 'm-queue', finance: 'f-review', admin: 'a-transfers' }[u.role]])(u);
  const c = U.drawer && S.claims.find(x => x.id === U.drawer);
  return `<div class="app"><aside class="side ${U.navOpen ? 'open' : ''}"><div class="logo"><img src="${LOGO}" alt="Aspire" onerror="this.outerHTML='<span class=wm>aspire</span>'"></div>
      <div class="ent"><span class="sq">B</span><div class="f1"><div class="b sm">${COMPANY}</div><div class="xs muted">US · UK entities</div></div></div><nav class="nav">${navFor(u)}</nav>
      <div style="margin-top:auto;padding:14px" class="xs muted">Mileage is a new claim type inside Claims. Greyed items are existing Aspire areas, out of scope here.</div></aside>
    <main class="main"><div class="topbar"><button class="ib navbtn" data-a="toggleNav" aria-label="Menu">${ic(I.menu, 20)}</button><div class="srch">${ic(I.search, 16)} Search claims, people</div><div class="f1"></div>${ic(I.bell)}<div class="row">${avatar(u)}<div><div class="sm b">${esc(u.name)}</div><div class="xs muted">${esc(u.title)}</div></div></div></div>
      <div class="content">${scr}</div></main></div>
    ${U.navOpen ? '<div class="scrim" data-a="toggleNav"></div>' : ''}${c ? claimDrawer(c, u) : ''}${U.jOpen ? `<div class="guide jpanel">${journeyInner()}</div>` : ''}`;
}
const ph = (t, p, right = '') => `<div class="ph"><div><h1>${t}</h1>${p ? `<p>${p}</p>` : ''}</div><div class="row">${right}</div></div>`;
const statTile = (l, v, sub = '') => `<div class="stat"><div class="sm muted">${l}</div><div class="v">${v}</div>${sub ? `<div class="xs muted">${sub}</div>` : ''}</div>`;
const sumBy = list => { const t = {}; list.forEach(c => { t[c.cur] = (t[c.cur] || 0) + c.amount; }); return Object.entries(t).map(([k, v]) => money(v, k)).join(' + ') || money(0, 'US'); };
function distCell(c) {
  const over = c.mode !== 'route' && c.routeMiles && c.miles > c.routeMiles * 1.15;
  return `<div class="b">${c.payable} mi</div>${over ? `<div class="xs red">+${Math.round((c.miles / c.routeMiles - 1) * 100)}% vs map</div>` : c.deduction ? `<div class="xs muted">−${c.deduction} commute</div>` : ''}`;
}
function claimTable(list, o = {}) {
  if (!list.length) return `<div class="empty">${o.empty || 'Nothing to show'}</div>`;
  const allSel = list.every(c => U.sel.has(c.id));
  return `<div class="tw"><table class="tbl"><thead><tr>${o.select ? `<th style="width:36px"><input type="checkbox" data-selall="${list.map(c => c.id).join(',')}" ${allSel ? 'checked' : ''}></th>` : ''}<th>Employee</th><th>Trip</th><th>Evidence</th><th>Distance</th><th class="tr">Amount</th><th>Risk</th><th>${o.stepCol ? 'Step' : 'Status'}</th></tr></thead><tbody>
  ${list.map(c => { const u = S.users[c.user], s = curStep(c); return `<tr class="click ${U.sel.has(c.id) ? 'sel' : ''}" data-a="openDrawer" data-id="${c.id}">
    ${o.select ? `<td data-stop="1"><input type="checkbox" data-sel="${c.id}" ${U.sel.has(c.id) ? 'checked' : ''}></td>` : ''}
    <td><div class="row">${avatar(u, 30)}<div><div class="b">${esc(u.name)}</div><div class="xs muted">${esc(u.title)}</div></div></div></td>
    <td><div class="b">${esc(routeTxt(c))}</div><div class="xs muted">${fdw(c.date)} · ${esc(c.purpose)}</div></td>
    <td>${tierPill(c.tier)}</td><td>${distCell(c)}</td><td class="tr b">${money(c.amount, c.cur)}</td><td>${riskPill(c.risk)}</td>
    <td>${o.stepCol && s ? `<span class="sm">Step ${c.steps.indexOf(s) + 1} of ${c.steps.length}</span>${c.lateException ? '<div class="xs red">Late exception</div>' : ''}` : pill(c.status)}</td></tr>`; }).join('')}</tbody></table></div>`;
}

/* Claim detail drawer: evidence, risk reasons, context, review path, actions. */
function claimDrawer(c, viewer) {
  const u = S.users[c.user], s = curStep(c), canAct = c.status === 'Pending Review' && s && s.who === viewer.id && c.user !== viewer.id;
  if (c.risk.band === 'High') markDone('M1');
  const hist = S.claims.filter(x => x.user === c.user && x.id !== c.id && x.date >= addDays(TODAY, -90));
  const plan = c.planId && S.plans.find(p => p.id === c.planId), act = U.g.act;
  const pos = c.risk.score;
  return `<div class="scrim" data-a="closeDrawer"></div><aside class="drawer" role="dialog" aria-label="Claim ${c.id}">
  <div class="dh"><div class="f1"><div class="row"><h3>${c.id}</h3>${pill(c.status)}${tierPill(c.tier)}</div><div class="xs muted">Mileage claim · submitted ${fd(c.submitted)} · rule “${esc(c.rule)}”</div></div><button class="ib" data-a="closeDrawer" aria-label="Close">${ic(I.x)}</button></div>
  <div class="db">
    <div class="row sb"><div class="row">${avatar(u, 40)}<div><div class="b">${esc(u.name)}</div><div class="sm muted">${esc(u.title)} · ${u.c === 'US' ? 'United States' : 'United Kingdom'}</div></div></div>
      <div class="tr"><div style="font-size:26px;font-weight:700">${money(c.amount, c.cur)}</div><div class="xs muted">${c.lines.map(l => esc(l[0])).join(' + ')}</div></div></div>
    <div class="map" style="height:200px" data-map="${c.ids.join(',')}" ${c.mode === 'manual' ? 'data-dash="1"' : ''} data-interactive="1"></div>
    <div class="mgrid">
      <div><div class="xs muted">Claimed</div><div class="v">${c.miles} mi</div></div>
      <div><div class="xs muted">Map route</div><div class="v">${c.routeMiles} mi</div></div>
      <div><div class="xs muted">Difference</div><div class="v ${c.miles > c.routeMiles * 1.15 ? 'red' : ''}">${c.routeMiles ? (c.miles >= c.routeMiles ? '+' : '') + Math.round((c.miles / c.routeMiles - 1) * 100) + '%' : '–'}</div></div>
      <div><div class="xs muted">Commute deducted</div><div class="v">${c.deduction ? c.deduction + ' mi' : 'None'}</div></div>
      <div><div class="xs muted">Date</div><div class="v">${fdw(c.date)}${c.time ? ' ' + c.time : ''}</div></div>
      <div><div class="xs muted">Purpose</div><div class="v ell" title="${esc(c.purpose)}">${esc(c.purpose)}</div></div></div>
    <div class="card"><div class="row sb"><div class="b">Risk score</div>${riskPill(c.risk)}</div>
      <div class="riskbar"><i style="left:${Math.max(1, Math.min(99, pos))}%"></i></div><div class="row sb xs muted"><span>Low 0–24</span><span>Medium 25–49</span><span>High 50+</span></div>
      <div class="mt12">${c.risk.reasons.map(r => `<div class="rsn"><span class="pt ${r.p > 0 ? 'red' : r.p < 0 ? 'grn' : 'muted'}">${r.p > 0 ? '+' : ''}${r.p}</span><span>${esc(r.t)}</span></div>`).join('')}</div>
      <div class="xs muted mt8">Rule-based and explainable. Weights are starting values, set in Mileage policy.</div></div>
    <div class="ctx">
      <div><div class="xs muted">Calendar</div><div class="b">${c.calendar ? esc(c.calendar) : 'No matching event'}</div></div>
      <div><div class="xs muted">Card spend same day</div><div class="b">${c.fuel ? `Fuel · ${esc(c.fuel.merchant)} ${money(c.fuel.amt, c.cur)}` : 'None'}</div></div>
      <div><div class="xs muted">Trip plan</div><div class="b">${plan ? `${plan.id} · approved by ${esc(uName(plan.decidedBy))}` : 'Not linked'}</div></div>
      <div><div class="xs muted">Last 90 days</div><div class="b">${hist.length} claims · ${r1(hist.reduce((a, x) => a + x.payable, 0))} mi · ${hist.filter(x => x.status === 'Rejected').length} rejected</div></div>
      ${c.suggested ? `<div style="grid-column:1/-1"><div class="xs muted">App's business/personal guess</div><div class="b ${c.suggested.label === 'Personal' ? 'red' : ''}">Looked ${c.suggested.label.toLowerCase()} (${c.suggested.conf}%): ${esc(c.suggested.why)}</div>${c.suggested.label === 'Personal' ? `<div class="sm">Employee marked it Business with purpose “${esc(c.purpose)}”.</div>` : ''}</div>` : ''}
      ${patternBox(c)}
      ${c.mode === 'manual' ? `<div style="grid-column:1/-1"><div class="xs muted">Manual entry reason</div><div class="b">${esc(c.manualReason)}</div>${c.manualNote ? `<div class="sm">“${esc(c.manualNote)}”</div>` : ''}</div>` : ''}
      ${c.lateException ? `<div style="grid-column:1/-1"><div class="xs muted">Late claim exception</div><div class="b">${esc(c.exceptionReason)}</div></div>` : ''}
      ${c.info && c.info.reply ? `<div style="grid-column:1/-1"><div class="xs muted">Info request</div><div class="sm"><b>${esc(uName(c.info.by))}:</b> ${esc(c.info.msg)}</div><div class="sm"><b>${esc(u.first)}:</b> ${esc(c.info.reply)}</div></div>` : ''}
    </div>
    <div class="card"><div class="b" style="margin-bottom:12px">Review path</div>${timelineHtml(c)}</div>
    <div class="card"><div class="b" style="margin-bottom:8px">Activity</div>${c.log.slice().reverse().map(e => `<div class="rsn"><span class="xs muted nowrap" style="width:60px">${fd(e.at)}</span><span class="sm"><b>${esc(uName(e.by))}</b> · ${esc(e.text)}</span></div>`).join('')}</div>
  </div>
  ${canAct ? `<div class="df" style="flex-direction:column;align-items:stretch">
    ${act ? `<textarea class="inp" data-g="actText" placeholder="${act === 'reject' ? 'Reason for rejection (the employee sees this)' : 'What do you need from ' + esc(u.first) + '?'}">${esc(U.g.actText || '')}</textarea><div id="actErr"></div>
      <div class="row" style="justify-content:flex-end"><button class="btn o" data-a="actCancel">Cancel</button><button class="btn ${act === 'reject' ? 'd' : 'n'}" data-a="actConfirm" data-id="${c.id}">${act === 'reject' ? 'Reject claim' : 'Send request'}</button></div>`
    : `<div class="col" style="gap:8px"><span class="xs muted">${s.role === 'finance' ? 'Finance review' : 'Manager review'} · step ${c.steps.indexOf(s) + 1} of ${c.steps.length}</span>
      <div class="row" style="justify-content:flex-end"><button class="btn o" data-a="actOpen" data-v="info">${ic(I.msg, 14)} Request info</button><button class="btn d" data-a="actOpen" data-v="reject">Reject</button><button class="btn g" data-a="approve" data-id="${c.id}">${ic(I.check, 14)} Approve${c.steps.length > 1 && c.steps.indexOf(s) < c.steps.length - 1 ? ' & send to ' + esc(S.users[c.steps[c.steps.indexOf(s) + 1].who].first) : ''}</button></div></div>`}
  </div>` : c.user === viewer.id ? `<div class="df"><span class="sm muted">You can't review your own claim.</span></div>` : ''}
  </aside>`;
}

/* Patterns over time: compare this person with colleagues, because one claim rarely proves fraud. */
function patternBox(c) {
  const mine = S.claims.filter(x => x.user === c.user && !DEAD.includes(x.status) && x.date >= addDays(TODAY, -90));
  const others = S.claims.filter(x => x.user !== c.user && S.users[x.user].role === 'employee' && !DEAD.includes(x.status) && x.date >= addDays(TODAY, -90));
  const share = (l, f) => (l.length ? Math.round(l.filter(f).length / l.length * 100) : 0);
  const rows = [['Typed in by hand', share(mine, x => x.mode === 'manual'), share(others, x => x.mode === 'manual'), '%'],
    ['Weekend trips', share(mine, x => [0, 6].includes(dow(x.date))), share(others, x => [0, 6].includes(dow(x.date))), '%'],
    ['Typed distance vs map (avg)', (() => { const m = mine.filter(x => x.mode === 'manual' && x.routeMiles); return m.length ? Math.round(m.reduce((a, x) => a + (x.miles / x.routeMiles - 1) * 100, 0) / m.length) : 0; })(), (() => { const m = others.filter(x => x.mode === 'manual' && x.routeMiles); return m.length ? Math.round(m.reduce((a, x) => a + (x.miles / x.routeMiles - 1) * 100, 0) / m.length) : 0; })(), '% over'],
    ['Average miles per trip', mine.length ? Math.round(mine.reduce((a, x) => a + x.payable, 0) / mine.length) : 0, others.length ? Math.round(others.reduce((a, x) => a + x.payable, 0) / others.length) : 0, ' mi']];
  return `<div style="grid-column:1/-1"><div class="xs muted">Last 90 days: ${esc(S.users[c.user].first)} vs colleagues</div>
    ${rows.map(([l, a, b, u]) => `<div class="row sb sm" style="margin-top:4px"><span>${l}</span><span><b class="${a > b * 1.5 && a > 10 ? 'red' : ''}">${a}${u}</b> <span class="muted">vs ${b}${u}</span></span></div>`).join('')}</div>`;
}
