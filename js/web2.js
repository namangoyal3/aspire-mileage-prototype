'use strict';
/* Web screens: manager, finance, admin. */
function queueScreen(u, finance) {
  const all = reviewQueue(u.id), f = U.g.qf || 'All', list = f === 'All' ? all : all.filter(c => c.risk.band === f);
  const selList = all.filter(c => U.sel.has(c.id)), hasHigh = selList.some(c => c.risk.band === 'High');
  const auto = S.claims.filter(c => c.rule && !c.steps.length && c.submitted >= TODAY.slice(0, 8) + '01').length;
  return ph('Review pending claims', finance ? 'Second review for high-risk, large and late mileage claims.' : 'Mileage claims from your team, highest risk first.')
    + `<div class="stats">${statTile('Waiting for you', all.length)}${statTile('Total amount', sumBy(all))}${statTile('High risk', all.filter(c => c.risk.band === 'High').length, 'Need a second reviewer')}${statTile('Auto-approved this month', auto, 'GPS-verified, low risk')}</div>
    <div class="row sb" style="margin-bottom:12px"><div class="chips">${['All', 'High', 'Medium', 'Low'].map(b => `<button class="chip ${f === b ? 'on' : ''}" data-a="gset" data-k="qf" data-v="${b}" data-rr="1">${b}${b !== 'All' ? ` · ${all.filter(c => c.risk.band === b).length}` : ''}</button>`).join('')}</div><span class="xs muted">Click a row to see evidence and reasons</span></div>
    ${claimTable(list, { select: true, stepCol: true, empty: 'All caught up. No claims waiting for you.' })}
    ${selList.length ? `<div class="bulk"><span class="b">${selList.length} selected · ${sumBy(selList)}</span><span class="f1 sm" style="opacity:.8">${hasHigh ? 'High-risk claims must be reviewed one by one.' : ''}</span>
      <button class="btn o smb" data-a="clearSel">Clear</button><button class="btn g smb ${hasHigh ? 'dis' : ''}" data-a="bulkApprove" ${hasHigh ? 'disabled' : ''}>${ic(I.check, 14)} Approve ${selList.length}</button></div>` : ''}`;
}
WEB['m-queue'] = u => queueScreen(u, false);
WEB['f-review'] = u => queueScreen(u, true);
WEB['m-plans'] = u => {
  const team = teamOf(u.id), pend = S.plans.filter(p => p.status === 'Pending' && team.includes(p.user)), done = S.plans.filter(p => p.status !== 'Pending' && team.includes(p.user));
  const row = (p, act) => { const e = S.users[p.user]; return `<tr><td><div class="row">${avatar(e, 30)}<div class="b">${esc(e.name)}</div></div></td><td><div class="b">${esc(short(p.from))} → ${esc(short(p.to))}${p.roundTrip ? ' ⇄' : ''}</div><div class="xs muted">${esc(p.purpose)}</div></td>
    <td>${fdw(p.date)}</td><td>${p.estMiles} mi</td><td class="tr b">${money(p.estAmount, e.c)}</td><td>${act ? `<div class="row"><button class="btn d smb" data-a="planDecide" data-id="${p.id}" data-v="Rejected">Reject</button><button class="btn g smb" data-a="planDecide" data-id="${p.id}" data-v="Approved">Approve</button></div>` : pill(p.status) + (p.used ? ` <span class="xs muted">claimed ${p.used}</span>` : '')}</td></tr>`; };
  const tbl = (l, act) => l.length ? `<div class="tw"><table class="tbl"><thead><tr><th>Employee</th><th>Planned trip</th><th>Date</th><th>Estimate</th><th class="tr">Est. amount</th><th></th></tr></thead><tbody>${l.map(p => row(p, act)).join('')}</tbody></table></div>` : '<div class="empty">No trip plans waiting</div>';
  return ph('Trip plans', 'Approve long or costly trips before they happen. Claims linked to an approved plan score lower risk.') + tbl(pend, true) + `<h3 class="mt24" style="margin-bottom:10px">Decided</h3>` + tbl(done, false);
};
WEB['m-waiting'] = u => {
  const l = S.claims.filter(c => c.status === 'Needs info' && c.info && c.info.by === u.id);
  return ph('Waiting on employee', 'Claims where you asked for more information.') + (l.length ? `<div class="tw"><table class="tbl"><thead><tr><th>Employee</th><th>Trip</th><th>Your question</th><th>Asked</th><th class="tr">Amount</th></tr></thead><tbody>${l.map(c => `<tr class="click" data-a="openDrawer" data-id="${c.id}"><td class="b">${esc(uName(c.user))}</td><td>${esc(routeTxt(c))}<div class="xs muted">${fd(c.date)}</div></td><td class="sm">${esc(c.info.msg)}</td><td>${fd(c.info.at)}</td><td class="tr b">${money(c.amount, c.cur)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nothing waiting</div>');
};
WEB['m-team'] = u => { const team = teamOf(u.id); return ph('Team claims', 'All mileage claims from people you manage.') + statusFiltered(S.claims.filter(c => team.includes(c.user) && c.status !== 'Withdrawn')); };
function statusFiltered(list) {
  const f = U.g.sf || 'All', sts = ['All', ...new Set(list.map(c => c.status))];
  return `<div class="chips" style="margin-bottom:12px">${sts.map(s => `<button class="chip ${f === s ? 'on' : ''}" data-a="gset" data-k="sf" data-v="${s}" data-rr="1">${s}</button>`).join('')}</div>${claimTable(f === 'All' ? list : list.filter(c => c.status === f))}`;
}
WEB['f-all'] = u => ph('All claims', 'Every mileage claim across the company.', `<button class="btn o" data-a="exportCsv">${ic(I.download, 15)} Export CSV</button>`) + statusFiltered(S.claims.filter(c => c.status !== 'Withdrawn'));

WEB['f-pay'] = u => {
  const cur = U.g.payCur || 'US', all = S.claims.filter(c => c.status === 'Pending Payment'), list = all.filter(c => c.cur === cur);
  const sel = list.filter(c => U.sel.has(c.id)), accs = S.accounts.filter(a => a.cur === cur), acc = U.g.payAcc && accs.find(a => a.id === U.g.payAcc) ? U.g.payAcc : accs[0].id;
  const total = sel.reduce((a, c) => a + c.amount, 0), a = S.accounts.find(x => x.id === acc);
  return ph('Pay approved claims', 'Send approved claims for payment. An admin then gives the final OK before money leaves the account.')
    + `<div class="stats">${statTile('Approved, unpaid', all.length)}${statTile('USD to pay', money(all.filter(c => c.cur === 'US').reduce((s, c) => s + c.amount, 0), 'US'))}${statTile('GBP to pay', money(all.filter(c => c.cur === 'UK').reduce((s, c) => s + c.amount, 0), 'UK'))}${statTile('Awaiting transfer approval', S.batches.filter(b => b.status === 'Pending approval').length, 'Batches with Admin')}</div>
    <div class="tabs">${[['US', 'USD claims'], ['UK', 'GBP claims']].map(([k, l]) => `<button class="${cur === k ? 'on' : ''}" data-a="payCur" data-v="${k}">${l} <span class="cnt">${all.filter(c => c.cur === k).length}</span></button>`).join('')}</div>
    ${claimTable(list, { select: true, empty: 'No approved claims to pay' })}
    ${sel.length ? `<div class="bulk"><span class="b">${sel.length} claim${sel.length > 1 ? 's' : ''} · ${money(total, cur)}</span><span class="f1"></span><span class="sm" style="opacity:.8">Pay from</span>
      <select class="inp" style="width:auto;padding:6px 10px" data-g="payAcc" data-rr="1">${accs.map(x => opt(x.id, `${x.name} ${x.num} · ${money(x.bal, x.cur)}`, acc)).join('')}</select>
      <button class="btn g smb ${total > a.bal ? 'dis' : ''}" data-a="paySubmit" data-acc="${acc}" ${total > a.bal ? 'disabled' : ''}>Submit payment</button></div>` : ''}`;
};
function reportRows() {
  return Object.values(S.users).filter(u => u.role === 'employee').map(u => {
    const cl = S.claims.filter(c => c.user === u.id && !DEAD.includes(c.status));
    return { u, n: cl.length, mi: r1(cl.reduce((a, c) => a + c.payable, 0)), paid: cl.filter(c => c.status === 'Paid').reduce((a, c) => a + c.amount, 0), open: cl.filter(c => OPEN.includes(c.status)).reduce((a, c) => a + c.amount, 0),
      risk: cl.length ? Math.round(cl.reduce((a, c) => a + c.risk.score, 0) / cl.length) : 0, tierA: cl.length ? Math.round(cl.filter(c => c.tier === 'A').length / cl.length * 100) : 0, ytd: u.c === 'UK' ? r1(ukYtd(u.id, TODAY)) : null };
  });
}
WEB['f-report'] = u => {
  const rows = reportRows(), cl = S.claims.filter(c => !DEAD.includes(c.status));
  const tierA = cl.length ? Math.round(cl.filter(c => c.tier === 'A').length / cl.length * 100) : 0, autoN = cl.filter(c => c.rule && !c.steps.length).length;
  const paidC = cl.filter(c => c.status === 'Paid' && c.approvedOn), days = paidC.length ? r1(paidC.reduce((a, c) => a + (D(c.paidOn) - D(c.submitted)) / 864e5, 0) / paidC.length) : 0;
  return ph('Mileage report', 'Company-wide mileage, payouts and evidence quality. Targets come from the PRD.', `<button class="btn o" data-a="exportCsv">${ic(I.download, 15)} Export CSV</button>`)
    + `<div class="stats">${statTile('Submit to paid (avg)', days + ' days', 'Target under 3')}${statTile('GPS-verified share', tierA + '%', 'Target over 60%')}${statTile('Auto-approved', (cl.length ? Math.round(autoN / cl.length * 100) : 0) + '%', 'Target 40% by month 3')}${statTile('Rejected', cl.length ? Math.round(S.claims.filter(c => c.status === 'Rejected').length / S.claims.length * 100) + '%' : '0%', 'Target under 8%')}</div>
    <div class="tw"><table class="tbl"><thead><tr><th>Employee</th><th>Claims</th><th>Miles</th><th class="tr">Paid</th><th class="tr">In progress</th><th>GPS share</th><th>Avg risk</th><th style="width:220px">UK miles since 6 April</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td><div class="row">${avatar(r.u, 28)}<div><div class="b">${esc(r.u.name)}</div><div class="xs muted">${r.u.c}</div></div></div></td><td>${r.n}</td><td>${r.mi}</td><td class="tr">${money(r.paid, r.u.c)}</td><td class="tr">${money(r.open, r.u.c)}</td><td>${r.tierA}%</td><td>${r.risk}</td>
      <td>${r.ytd != null ? `<div class="row sb xs"><span>${r.ytd.toLocaleString()} mi</span><span class="${r.ytd > 10000 ? 'red' : 'muted'}">${r.ytd > 10000 ? 'Past 10,000: now 25p a mile' : 'of 10,000 at 55p a mile'}</span></div><div class="prog mt8"><i class="${r.ytd > 10000 ? 'over' : ''}" style="width:${Math.min(100, r.ytd / 100)}%"></i></div>` : '<span class="xs muted">US: one flat rate</span>'}</td></tr>`).join('')}</tbody></table></div>
    <div class="xs muted mt12">UK: if a company pays more than the government rate, the extra is taxed as the employee's income. Handling that is out of scope for now.</div>`;
};
WEB['a-transfers'] = u => {
  const pend = S.batches.filter(b => b.status === 'Pending approval'), done = S.batches.filter(b => b.status !== 'Pending approval');
  const card = (b, act) => `<div class="card" style="margin-bottom:12px"><div class="row sb"><div><div class="row"><h3>${b.id}</h3>${pill(b.status === 'Pending approval' ? 'Pending' : b.status)}</div><div class="sm muted">Claim payouts · submitted by ${esc(uName(b.by))} on ${fd(b.at)} · from ${esc(accName(b.acc))}</div></div>
      <div class="row"><div class="tr" style="margin-right:12px"><div style="font-size:20px;font-weight:700">${money(b.total, b.cur)}</div><div class="xs muted">${b.ids.length} claim${b.ids.length > 1 ? 's' : ''}</div></div>
      ${act ? `<button class="btn d smb" data-a="batchReject" data-id="${b.id}">Reject</button><button class="btn g smb" data-a="batchApprove" data-id="${b.id}">Approve transfer</button>` : ''}</div></div>
    <div class="mt12">${b.ids.map(id => { const c = S.claims.find(x => x.id === id), e = S.users[c.user]; return `<div class="rsn"><span class="f1"><b>${esc(e.name)}</b> → ${esc(e.bank)} · ${esc(routeTxt(c))} · ${fd(c.date)}</span>${riskPill(c.risk)}<span class="b" style="width:90px;text-align:right">${money(c.amount, c.cur)}</span></div>`; }).join('')}</div></div>`;
  return ph('Transfer approvals', 'Payments that Finance has prepared. Approving sends the money to each employee’s bank account.') + (pend.length ? pend.map(b => card(b, true)).join('') : '<div class="empty">No transfers waiting</div>')
    + (done.length ? `<h3 class="mt24" style="margin-bottom:10px">History</h3>${done.map(b => card(b, false)).join('')}` : '');
};
WEB['a-audit'] = u => ph('Audit log', 'Every submission, decision, policy change and payout.') + `<div class="tw"><table class="tbl"><thead><tr><th>Date</th><th>Who</th><th>Claim</th><th>Event</th></tr></thead><tbody>${S.audit.slice(0, 80).map(e => `<tr><td class="nowrap">${fd(e.at)} ${e.time}</td><td class="b nowrap">${esc(uName(e.by))}</td><td>${e.claim ? `<button class="lnk" data-a="openDrawer" data-id="${e.claim}">${e.claim}</button>` : '–'}</td><td class="sm">${esc(e.text)}</td></tr>`).join('')}</tbody></table></div>`;

WEB['a-mileage'] = u => {
  const P = S.policy, nr = U.g.nr || (U.g.nr = { c: 'US', v: 'car', from: '2027-01-01', rate: '' });
  const set = (k, t, d) => `<div class="setrow"><div class="f1"><div class="b">${t}</div><div class="sm muted">${d}</div></div>${tgl(P[k], 'polToggle', `data-k="${k}"`)}</div>`;
  const rates = S.rates.slice().sort((a, b) => (a.c + a.v + a.from < b.c + b.v + b.from ? -1 : 1));
  const active = r => rateFor(r.c, r.v, TODAY) === r;
  const weights = [['Manual entry', 25], ['Distance >15% above map route', 20], ['Starts/ends at home', 20], ['Weekend or out of hours, no calendar match', 15], ['Possible duplicate', 40], ['Round-number manual distance', 5], ['Fuel on company card same day', 10], ['Amount just under auto-approve limit', 10], ['Mock-location signal', 50], ['Outside claim window', 15], ['Marked Business when it looked personal', 20], ['Colleague claimed the same trip (shared car)', 30], ['GPS shows impossible speed or jumps', 50], ['No linked trip plan', 10], ['GPS on company device', -20], ['Matches approved plan', -15], ['Calendar match', -10]];
  return ph('Mileage policy', 'Applies to every mileage claim. Changes take effect for new claims and are logged.')
    + `<div class="split"><div class="col g16"><div class="card"><h3>Rules</h3>
      ${set('commute', 'Deduct normal commute', 'Trips that start or end at home lose the home-to-office distance, because the employee would have driven that distance anyway. This is a company choice: US rules allow some home-to-client trips.')}
      ${set('gpsOrMapOnly', 'GPS or map route only', 'Turn off manual distance entry. The strongest fraud control, but it blocks people when GPS fails.')}
      ${set('deleteRaw', 'Delete raw GPS points after approval', 'Keep only the route summary. Keeps less personal location data, which privacy laws favour.')}
      <div class="setrow"><div class="f1"><div class="b">Claim window</div><div class="sm muted">Trips older than this need a Finance exception.</div></div><div class="cond"><input type="number" min="1" max="12" data-pol="windowMonths" value="${P.windowMonths}"> months</div></div>
      <div class="setrow"><div class="f1"><div class="b">Auto-approve trusted trips</div><div class="sm muted">Set in the claim review policy (rule “${esc(autoRule().name)}”).</div></div><button class="lnk" data-a="go" data-s="a-review">Edit rule</button></div></div>
      <div class="card"><h3>Risk score weights</h3><div class="sm muted mt8">Starting values from research, to be tuned with real data. 0–24 Low, 25–49 Medium, 50+ High.</div>
      <div class="mt12">${weights.map(([t, p]) => `<div class="rsn"><span class="pt ${p > 0 ? 'red' : 'grn'}">${p > 0 ? '+' : ''}${p}</span><span>${t}</span></div>`).join('')}</div></div></div>
    <div class="col g16"><div class="card"><div class="row sb"><h3>Rates</h3><span class="xs muted">The rate in force on the trip date is used · sources: <a class="lnk" target="_blank" rel="noopener" href="https://www.irs.gov/tax-professionals/standard-mileage-rates">IRS</a>, <a class="lnk" target="_blank" rel="noopener" href="https://www.gov.uk/expenses-and-benefits-business-travel-mileage/rules-for-tax">GOV.UK</a></span></div>
      <table class="tbl mt12" style="border-radius:12px"><thead><tr><th>Country</th><th>Vehicle</th><th>From</th><th>Rate</th><th>Source</th></tr></thead><tbody>
      ${rates.map(r => `<tr><td>${r.c}</td><td>${VEH[r.v]}</td><td class="nowrap">${fdy(r.from)}</td><td class="b nowrap">${CUR[r.c]}${r.rate}${r.tierAt ? `<div class="xs muted">${CUR[r.c]}${r.tierRate} after ${r.tierAt.toLocaleString()} mi</div>` : ''}</td><td>${active(r) ? pill('In use', 'green') : r.from > TODAY ? pill('Starts later', 'blue') : pill('Old', 'grey')} <span class="xs muted">${esc(SRC[r.src] || r.src)}</span></td></tr>`).join('')}</tbody></table>
      <div class="demo mt16 col g12" style="border-style:solid"><div class="b">Schedule a new rate</div>
        <div class="row g8"><select class="inp" data-gn="c" data-rr="1">${opt('US', 'US', nr.c)}${opt('UK', 'UK', nr.c)}</select><select class="inp" data-gn="v">${Object.entries(VEH).filter(([k]) => nr.c === 'UK' || k === 'car').map(([k, v]) => opt(k, v, nr.v)).join('')}</select></div>
        <div class="row g8"><input class="inp" type="date" data-gn="from" min="${addDays(TODAY, 1)}" value="${nr.from}"><input class="inp" type="number" step="0.001" min="0" data-gn="rate" value="${esc(nr.rate)}" placeholder="Rate per mile"></div>
        <div id="rateErr"></div><div class="row sb"><span class="xs muted">If you pay more than the government rate, the extra is taxed as income.</span><button class="btn n smb" data-a="addRate">Schedule rate</button></div></div></div></div></div>`;
};
WEB['a-review'] = u => {
  const P = S.policy, condTxt = r => {
    const c = r.cond, parts = [];
    if (c.band) parts.push(`<span class="cond">Risk band is <b>${c.band}</b></span>`);
    if (c.tier) parts.push(`<span class="cond">Evidence is <b>${TIER[c.tier][0]}</b></span>`);
    if (c.maxAmount != null) parts.push(`<span class="cond">Amount ≤ <input type="number" min="0" data-rule="${r.id}" data-rk="maxAmount" value="${c.maxAmount}"></span>`);
    if (c.minAmount != null) parts.push(`<span class="cond">Amount ≥ <input type="number" min="0" data-rule="${r.id}" data-rk="minAmount" value="${c.minAmount}"></span>`);
    return parts.join(' <span class="xs b muted">AND</span> ');
  };
  const thenTxt = t => t === 'auto' ? `<span class="pill green">Approve automatically</span>` : t.map((x, i) => `<span class="cond">Step ${i + 1}: <b>${x === 'manager' ? "Employee's manager" : 'Finance'}</b></span>`).join(' → ');
  return ph('Claim review policy', 'Same model as Aspire claim review policy: rules run in order and the first match applies. Mileage adds risk band and evidence conditions.')
    + `<div class="col g12">${P.review.map((r, i) => `<div class="rule" style="${r.on ? '' : 'opacity:.55'}"><div class="rh"><span class="pill navy">Priority ${i + 1}</span><b class="f1">${esc(r.name)}</b>
      <button class="ib" data-a="moveRule" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Move up">${ic(I.up, 16)}</button><button class="ib" data-a="moveRule" data-i="${i}" data-d="1" ${i < P.review.length - 1 ? '' : 'disabled'} aria-label="Move down">${ic(I.down, 16)}</button>${tgl(r.on, 'ruleToggle', `data-i="${i}"`)}</div>
      <div class="rb"><span class="kw">IF</span><div class="row" style="flex-wrap:wrap">Mileage claim <span class="xs b muted">AND</span> ${condTxt(r)}</div><span class="kw">THEN</span><div class="row" style="flex-wrap:wrap">${thenTxt(r.then)}</div></div></div>`).join('')}
    <div class="rule"><div class="rh"><span class="pill grey">Default</span><b class="f1">Everything else</b></div><div class="rb"><span class="kw">THEN</span><div>${thenTxt(P.fallback)}</div></div></div>
    <div class="alert info">${ic(I.info, 16)}<span>Nobody can approve their own claim. If a submitter is also a reviewer on the path, their step is skipped and the next reviewer decides. Late claims always go to manager then Finance.</span></div></div>`;
};
