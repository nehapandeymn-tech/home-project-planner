(() => {
  const KEY = 'hpp.v2';
  const $ = (s, r = document) => r.querySelector(s);
  const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  const num = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));
  const STATUS = { todo: 'Not started', doing: 'In progress', done: 'Done' };

  // ---------- state
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { state = null; }
  if (!state || !state.projects) {
    state = { current: 'kitchen', projects: {}, tab: 'category', client: false, open: {} };
    for (const k of ['kitchen', 'painting', 'bathroom']) state.projects[k] = Object.assign(clone(TEMPLATES[k]), { tpl: k });
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private window: carry on unsaved */ } };
  const proj = () => state.projects[state.current];

  // ---------- maths
  const pCost = p => (+p.count || 0) * (+p.rate || 0) * (+p.days || 0);
  const mCost = m => (+m.qty || 0) * (+m.rate || 0);
  const stepLabour = s => s.people.reduce((a, p) => a + pCost(p), 0);
  const stepMat = s => s.materials.reduce((a, m) => a + mCost(m), 0);
  const stepTotal = s => stepLabour(s) + stepMat(s);
  function totals(p) {
    const labour = p.steps.reduce((a, s) => a + stepLabour(s), 0);
    const material = p.steps.reduce((a, s) => a + stepMat(s), 0);
    const base = labour + material;
    const buffer = Math.round(base * (+p.contingency || 0) / 100);
    const paid = p.steps.reduce((a, s) => a + (+s.paid || 0), 0);
    const days = p.steps.reduce((a, s) => a + (+s.days || 0), 0);
    return { labour, material, base, buffer, total: base + buffer, paid, days };
  }
  function groups(p, tab) {
    const map = new Map();
    const add = (k, v, sub) => { if (!v) return; const e = map.get(k) || { name: k, value: 0, sub: new Set() }; e.value += v; if (sub) e.sub.add(sub); map.set(k, e); };
    p.steps.forEach((s, i) => {
      if (tab === 'step') { add(`${i + 1}. ${s.name}`, stepTotal(s)); return; }
      s.people.forEach(q => {
        if (tab === 'category') add('Workers', pCost(q), q.role);
        if (tab === 'person') add(q.name ? `${q.role} · ${q.name}` : q.role, pCost(q), `${(+q.count || 0) * (+q.days || 0)} person-days`);
      });
      s.materials.forEach(m => {
        if (tab === 'category') add(m.cat || 'Other', mCost(m), m.brand);
        if (tab === 'brand') add(m.brand || 'Unbranded', mCost(m), m.cat);
      });
    });
    const arr = [...map.values()];
    if (tab !== 'step') arr.sort((a, b) => b.value - a.value);
    return arr;
  }

  // ---------- render helpers
  const E = () => !state.client;
  const inp = (path, val, cls, extra = '') => E()
    ? `<input class="${cls}" data-path="${path}" value="${esc(val)}" ${extra}>`
    : `<span class="${cls === 'n' || cls === 's' ? 'num' : ''}">${cls === 'n' ? inr.format(+val || 0) : esc(val) || '—'}</span>`;

  function render() {
    const p = proj(), t = totals(p);
    document.body.classList.toggle('client', state.client);
    $('#viewBtn').textContent = state.client ? 'Back to editing' : 'Client view';
    $('#projectPick').innerHTML = Object.entries(state.projects).map(([k, v]) => `<option value="${k}" ${k === state.current ? 'selected' : ''}>${esc(v.name)}</option>`).join('');
    document.title = `${p.name} · Home project planner`;

    const pct = v => t.total ? Math.round(v / t.total * 100) : 0;
    const tabs = [['category', 'By type of spend'], ['brand', 'By brand'], ['person', 'By person'], ['step', 'By step']];
    const gs = groups(p, state.tab); const gmax = Math.max(1, ...gs.map(g => g.value));
    const gbase = state.tab === 'brand' ? t.material : state.tab === 'person' ? t.labour : t.base;
    const tabNote = { category: 'Workers, and every kind of material, as a share of the cost before buffer.', brand: 'Materials only, grouped by brand, as a share of all material cost.', person: 'Labour only, as a share of all labour cost.', step: 'Labour and materials together for each step.' }[state.tab];

    let dayCursor = 0;
    const tl = p.steps.map((s, i) => { const left = t.days ? dayCursor / t.days * 100 : 0, w = t.days ? (+s.days || 0) / t.days * 100 : 0; const from = dayCursor + 1; dayCursor += (+s.days || 0);
      return `<div class="tl"><div>${i + 1}. ${esc(s.name)}</div><div class="lane"><div class="seg ${s.status}" style="left:${left}%;width:${w}%"></div></div><div class="d">${+s.days ? `Day ${from}${dayCursor > from ? '–' + dayCursor : ''}` : '—'}</div></div>`; }).join('');

    const html = `
    <section class="hero">
      ${E() ? `<input class="title" data-path="name" value="${esc(p.name)}" aria-label="Project name">` : `<h1>${esc(p.name)}</h1>`}
      <div class="metas">
        ${E() ? `<input class="meta" data-path="client" value="${esc(p.client)}" placeholder="Client name" aria-label="Client">
                 <input class="meta wide" data-path="note" value="${esc(p.note)}" placeholder="Short description" aria-label="Description">`
              : `<span>${esc(p.client)}</span>${p.note ? `<span>· ${esc(p.note)}</span>` : ''}`}
      </div>
    </section>

    <section class="kpis">
      <div class="kpi main"><div class="l">Total budget</div><div class="v">${inr.format(t.total)}</div><div class="d">including ${+p.contingency || 0}% buffer</div></div>
      <div class="kpi"><div class="l">Workers</div><div class="v">${inr.format(t.labour)}</div><div class="d">${pct(t.labour)}% of the budget</div></div>
      <div class="kpi"><div class="l">Materials</div><div class="v">${inr.format(t.material)}</div><div class="d">${pct(t.material)}% of the budget</div></div>
      <div class="kpi"><div class="l">Buffer</div><div class="v">${inr.format(t.buffer)}</div><div class="d">${E() ? `<input class="s" data-path="contingency" value="${+p.contingency || 0}" aria-label="Buffer percent"> % kept aside` : `${+p.contingency || 0}% kept aside`}</div></div>
      <div class="kpi"><div class="l">Paid so far</div><div class="v">${inr.format(t.paid)}</div><div class="d">${inr.format(Math.max(0, t.total - t.paid))} still to pay</div></div>
      <div class="kpi"><div class="l">Duration</div><div class="v">${num.format(t.days)} days</div><div class="d">${p.steps.length} steps, one after another</div></div>
    </section>
    <!--split-->
    <section class="card">
      <h2>Where the money goes</h2>
      <p class="muted">Every rupee in the budget, split three ways.</p>
      <div class="split" role="img" aria-label="Workers ${pct(t.labour)} percent, materials ${pct(t.material)} percent, buffer ${pct(t.buffer)} percent">
        <i style="width:${pct(t.labour)}%;background:var(--labour)"></i><i style="width:${pct(t.material)}%;background:var(--material)"></i><i style="flex:1;background:var(--buffer)"></i>
      </div>
      <div class="legend">
        <span><i class="dot" style="background:var(--labour)"></i>Workers <b>${inr.format(t.labour)}</b></span>
        <span><i class="dot" style="background:var(--material)"></i>Materials <b>${inr.format(t.material)}</b></span>
        <span><i class="dot" style="background:var(--buffer)"></i>Buffer <b>${inr.format(t.buffer)}</b></span>
      </div>
    </section>

    <section class="card">
      <h2>Exactly where it is allocated</h2>
      <p class="muted">${tabNote}</p>
      <div class="tabs">${tabs.map(([k, l]) => `<button data-tab="${k}" aria-pressed="${state.tab === k}">${l}</button>`).join('')}</div>
      <div class="bars">${gs.length ? gs.map(g => `
        <div class="bar"><div class="name" title="${esc(g.name)}">${esc(g.name)}${g.sub.size && state.tab !== 'person' ? `<small>${esc([...g.sub].slice(0, 3).join(', '))}</small>` : ''}</div>
        <div class="track"><div class="fill" style="width:${g.value / gmax * 100}%"></div></div>
        <div class="amt">${inr.format(g.value)}<small>${gbase ? Math.round(g.value / gbase * 100) : 0}%</small></div></div>`).join('') : '<div class="empty">Nothing to show yet.</div>'}
      </div>
    </section>

    <section class="card">
      <h2>The work, step by step</h2>
      <p class="muted">Open a step to see who does it, what is bought for it, and what each costs.</p>
      <div class="steps">${p.steps.map((s, i) => stepHtml(s, i)).join('')}</div>
      <div class="row end edit-only"><button data-act="addStep">Add a step</button></div>
    </section>

    <section class="card">
      <h2>Timeline</h2>
      <p class="muted">Steps run one after another. ${num.format(t.days)} working days in all.</p>
      <div class="timeline">${tl}</div>
    </section>`;
    const [top, rest] = html.split('<!--split-->');
    $('#appTop').innerHTML = top; $('#appRest').innerHTML = rest;
    save();
    document.dispatchEvent(new CustomEvent('hpp:project'));
  }
  window.HPP = {
    current: () => Object.assign({ id: state.current }, proj()),
    saveViz: v => { proj().viz = JSON.parse(JSON.stringify(v)); save(); }
  };

  function stepHtml(s, i) {
    const who = s.people.map(q => `${+q.count > 1 ? q.count + ' × ' : ''}${q.role}`).join(', ') || 'No one assigned';
    const pe = s.people.map((q, j) => `<tr>
      <td>${inp(`steps.${i}.people.${j}.role`, q.role, 't')}</td><td>${inp(`steps.${i}.people.${j}.name`, q.name, 't', 'placeholder="Name"')}</td>
      <td class="r">${inp(`steps.${i}.people.${j}.count`, q.count, 's')}</td><td class="r">${inp(`steps.${i}.people.${j}.rate`, q.rate, 'n')}</td><td class="r">${inp(`steps.${i}.people.${j}.days`, q.days, 's')}</td>
      <td class="r cost">${inr.format(pCost(q))}</td><td class="edit-only"><button class="icon" data-act="delP" data-i="${i}" data-j="${j}" aria-label="Remove ${esc(q.role)}">×</button></td></tr>`).join('');
    const ma = s.materials.map((m, j) => `<tr>
      <td>${inp(`steps.${i}.materials.${j}.item`, m.item, 't')}</td><td>${inp(`steps.${i}.materials.${j}.brand`, m.brand, 't')}</td><td>${inp(`steps.${i}.materials.${j}.cat`, m.cat, 't')}</td>
      <td class="r">${inp(`steps.${i}.materials.${j}.qty`, m.qty, 's')}</td><td>${inp(`steps.${i}.materials.${j}.unit`, m.unit, 's" style="text-align:left')}</td><td class="r">${inp(`steps.${i}.materials.${j}.rate`, m.rate, 'n')}</td>
      <td class="r cost">${inr.format(mCost(m))}</td><td class="edit-only"><button class="icon" data-act="delM" data-i="${i}" data-j="${j}" aria-label="Remove ${esc(m.item)}">×</button></td></tr>`).join('');
    return `<details class="step" data-step="${i}" ${state.open[state.current + ':' + i] ? 'open' : ''}>
      <summary><span class="no">${i + 1}</span><span class="sname">${esc(s.name)}<small>${esc(who)}</small></span>
        <span class="pill ${s.status}">${STATUS[s.status]}</span><span class="days muted">${num.format(+s.days || 0)} d</span><span class="total">${inr.format(stepTotal(s))}</span><span class="chev">›</span></summary>
      <div class="sbody">
        <div class="srow edit-only">
          <label class="grow">Step <input class="t" data-path="steps.${i}.name" value="${esc(s.name)}"></label>
          <label>Days <input class="s" data-path="steps.${i}.days" value="${+s.days || 0}"></label>
          <label>Status <select data-path="steps.${i}.status">${Object.entries(STATUS).map(([k, l]) => `<option value="${k}" ${s.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label>Paid <input class="n" data-path="steps.${i}.paid" value="${+s.paid || 0}"></label>
          <span class="right"><button class="ghost" data-act="up" data-i="${i}" ${i === 0 ? 'disabled' : ''}>Move up</button><button class="ghost" data-act="down" data-i="${i}">Move down</button><button class="ghost" data-act="delS" data-i="${i}">Remove step</button></span>
        </div>
        ${state.client ? `<div class="srow"><span>${num.format(+s.days || 0)} days</span><span>Paid ${inr.format(+s.paid || 0)} of ${inr.format(stepTotal(s))}</span></div>` : ''}
        <div class="tbl-wrap"><table>
          <caption>People <small>${inr.format(stepLabour(s))}</small></caption>
          <thead><tr><th>Role</th><th>Name</th><th class="r">People</th><th class="r">Rate per day</th><th class="r">Days</th><th class="r">Cost</th><th class="edit-only"></th></tr></thead>
          <tbody>${pe || `<tr><td colspan="7" class="empty">No one assigned to this step.</td></tr>`}</tbody>
        </table></div>
        <div class="edit-only"><button class="link" data-act="addP" data-i="${i}">+ Add a person</button></div>
        <div class="tbl-wrap"><table>
          <caption>Materials and services <small>${inr.format(stepMat(s))}</small></caption>
          <thead><tr><th>Item</th><th>Brand</th><th>Type</th><th class="r">Qty</th><th>Unit</th><th class="r">Rate</th><th class="r">Cost</th><th class="edit-only"></th></tr></thead>
          <tbody>${ma || `<tr><td colspan="8" class="empty">Nothing to buy for this step.</td></tr>`}</tbody>
        </table></div>
        <div class="edit-only"><button class="link" data-act="addM" data-i="${i}">+ Add a material</button></div>
      </div></details>`;
  }

  // ---------- events
  const NUMERIC = /\.(count|rate|days|qty|paid)$|^contingency$/;
  function setPath(path, value) {
    const keys = path.split('.'); let o = proj();
    for (let k = 0; k < keys.length - 1; k++) o = o[keys[k]];
    o[keys[keys.length - 1]] = NUMERIC.test(path) ? Math.max(0, parseFloat(String(value).replace(/[, ₹]/g, '')) || 0) : value;
  }
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'projectPick') { state.current = t.value; render(); return; }
    if (t.dataset.path) { setPath(t.dataset.path, t.value); render(); }
  });
  document.addEventListener('toggle', e => {
    const d = e.target; if (d.classList && d.classList.contains('step')) { state.open[state.current + ':' + d.dataset.step] = d.open; save(); }
  }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const p = proj(), i = +b.dataset.i, j = +b.dataset.j;
    if (b.dataset.tab) { state.tab = b.dataset.tab; render(); return; }
    switch (b.dataset.act) {
      case 'addStep': p.steps.push({ name: 'New step', days: 1, status: 'todo', paid: 0, people: [], materials: [] }); state.open[state.current + ':' + (p.steps.length - 1)] = true; break;
      case 'delS': if (!confirmSafe(`Remove “${p.steps[i].name}” and everything in it?`)) return; p.steps.splice(i, 1); state.open = {}; break;
      case 'up': if (i > 0) { [p.steps[i - 1], p.steps[i]] = [p.steps[i], p.steps[i - 1]]; state.open = {}; state.open[state.current + ':' + (i - 1)] = true; } break;
      case 'down': if (i < p.steps.length - 1) { [p.steps[i + 1], p.steps[i]] = [p.steps[i], p.steps[i + 1]]; state.open = {}; state.open[state.current + ':' + (i + 1)] = true; } break;
      case 'addP': p.steps[i].people.push({ role: 'Worker', name: '', count: 1, rate: 800, days: +p.steps[i].days || 1 }); break;
      case 'delP': p.steps[i].people.splice(j, 1); break;
      case 'addM': p.steps[i].materials.push({ item: 'New item', brand: '', cat: 'Other', qty: 1, unit: 'pc', rate: 0 }); break;
      case 'delM': p.steps[i].materials.splice(j, 1); break;
      default: return;
    }
    render();
  });
  function confirmSafe(msg) { try { return window.confirm(msg); } catch (e) { return true; } }

  $('#viewBtn').onclick = () => { state.client = !state.client; render(); };
  $('#printBtn').onclick = () => window.print();
  $('#resetBtn').onclick = () => {
    const p = proj(); const src = TEMPLATES[p.tpl || 'blank'];
    if (!confirmSafe(`Put “${p.name}” back to the sample numbers? Your changes to it will be lost.`)) return;
    state.projects[state.current] = Object.assign(clone(src), { tpl: p.tpl || 'blank' }); state.open = {}; render();
  };
  $('#newBtn').onclick = () => {
    const names = { kitchen: 'Kitchen renovation', painting: 'House painting', bathroom: 'Bathroom renovation', blank: 'Blank project' };
    $('#tplList').innerHTML = Object.keys(names).map(k => `<button type="button" data-new="${k}">${names[k]}<small>${k === 'blank' ? 'One empty step to build on' : TEMPLATES[k].steps.length + ' steps · ' + esc(TEMPLATES[k].note)}</small></button>`).join('');
    $('#tplDialog').showModal();
  };
  $('#tplList').onclick = e => {
    const b = e.target.closest('[data-new]'); if (!b) return;
    const id = 'p' + Date.now(); const t = clone(TEMPLATES[b.dataset.new]);
    if (b.dataset.new !== 'blank') { t.name += ' (copy)'; t.steps.forEach(s => { s.status = 'todo'; s.paid = 0; }); }
    t.client = proj().client || t.client;
    state.projects[id] = Object.assign(t, { tpl: b.dataset.new }); state.current = id; state.open = {};
    $('#tplDialog').close(); render();
  };
  $('#csvBtn').onclick = () => {
    const p = proj(), t = totals(p); const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['Step', 'Kind', 'Item or role', 'Brand or name', 'Type', 'Qty or people', 'Unit', 'Rate', 'Days', 'Cost']];
    p.steps.forEach((s, i) => {
      s.people.forEach(x => rows.push([`${i + 1}. ${s.name}`, 'Worker', x.role, x.name, 'Workers', x.count, 'people', x.rate, x.days, pCost(x)]));
      s.materials.forEach(m => rows.push([`${i + 1}. ${s.name}`, 'Material', m.item, m.brand, m.cat, m.qty, m.unit, m.rate, '', mCost(m)]));
    });
    rows.push([], ['', '', '', '', '', '', '', '', 'Workers', t.labour], ['', '', '', '', '', '', '', '', 'Materials', t.material], ['', '', '', '', '', '', '', '', `Buffer ${p.contingency}%`, t.buffer], ['', '', '', '', '', '', '', '', 'Total budget', t.total]);
    const blob = new Blob(['﻿' + rows.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = p.name.replace(/[^\w]+/g, '-').toLowerCase() + '-budget.csv'; a.click(); URL.revokeObjectURL(a.href);
  };

  if (new URLSearchParams(location.search).get('view') === 'client') state.client = true;
  render();
})();
