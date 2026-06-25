/*
 * app.js — Spark Estimator UI + logic
 * Vanilla JS. Renders the active view into #app and uses event delegation.
 */
(function () {
  const { ROOM_TYPES, REQUIRED_GROUP_LABELS } = window.SparkData;
  const { Catalog, Projects, Photos, newProject, makeRoom, instanceLabel } = window.SparkStore;

  // ---------------- state ----------------
  const S = {
    view: 'rooms', // rooms | photos | deal | summary
    project: null,
    activeRoomId: null,
    expanded: new Set(),
    photoCache: {}, // photoId -> dataUrl (for current project)
    busy: false,
  };

  // ---------------- helpers ----------------
  const $ = (sel, root = document) => root.querySelector(sel);
  const money = (n) => '$' + Math.round(n || 0).toLocaleString('en-US');
  const fmtSqft = (n) => Math.round(n || 0).toLocaleString('en-US') + ' sq ft';
  const isAreaUnit = (u) => u === 'sf' || /^sqft/.test(u);
  const money2 = (n) => '$' + (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const selKey = (roomId, itemId) => `${roomId}::${itemId}`;
  const grpKey = (roomId, groupKey) => `${roomId}::${groupKey}`;

  const ICONS = {
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    chevron: '<polyline points="6 9 12 15 18 9"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    back: '<polyline points="15 18 9 12 15 6"/>',
    rooms: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    photos: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    deal: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    summary: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/>',
    add: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/>',
    find: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  };
  function svg(name, cls = '', stroke = 2) {
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
  }

  // ---------------- calculations ----------------
  function effCost(roomId, item) {
    const sel = S.project.sel[selKey(roomId, item.id)];
    if (sel && sel.cost !== undefined && sel.cost !== '' && sel.cost !== null) return Number(sel.cost);
    return item.cost;
  }
  function lineTotal(roomId, item) {
    const sel = S.project.sel[selKey(roomId, item.id)];
    if (!sel || !sel.checked) return 0;
    const q = parseFloat(sel.qty);
    if (!q || q <= 0) return 0;
    return q * effCost(roomId, item);
  }
  function groupItems(room, group) {
    return Catalog.groupItems(room.type, group.key);
  }
  function groupTotal(room, group) {
    return groupItems(room, group).reduce((t, it) => t + lineTotal(room.instanceId, it), 0);
  }
  function roomTotal(room) {
    return (ROOM_TYPES[room.type]?.groups || []).reduce((t, g) => t + groupTotal(room, g), 0);
  }
  function grandTotal() {
    return S.project.rooms.reduce((t, r) => t + roomTotal(r), 0);
  }
  function roomSqft(room) {
    return (room.areas || []).reduce((t, a) => {
      const l = parseFloat(a.l), w = parseFloat(a.w);
      return t + (l > 0 && w > 0 ? l * w : 0);
    }, 0);
  }
  function groupComplete(room, group) {
    if (S.project.noAction[grpKey(room.instanceId, group.key)]) return true;
    return groupItems(room, group).some((it) => S.project.sel[selKey(room.instanceId, it.id)]?.checked);
  }
  function progress() {
    let total = 0, done = 0;
    for (const room of S.project.rooms) {
      for (const g of ROOM_TYPES[room.type]?.groups || []) {
        total++;
        if (groupComplete(room, g)) done++;
      }
    }
    return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
  }
  function checkedItemsForExport() {
    const rows = [];
    for (const room of S.project.rooms) {
      for (const g of ROOM_TYPES[room.type]?.groups || []) {
        for (const it of groupItems(room, g)) {
          const sel = S.project.sel[selKey(room.instanceId, it.id)];
          if (sel?.checked && parseFloat(sel.qty) > 0) {
            rows.push({ room, group: g, item: it, qty: parseFloat(sel.qty), cost: effCost(room.instanceId, it), total: lineTotal(room.instanceId, it) });
          }
        }
      }
    }
    return rows;
  }

  // ---------------- persistence ----------------
  let saveTimer;
  function save(immediate) {
    if (!S.project) return;
    const doSave = () => Projects.upsert(S.project);
    if (immediate) {
      clearTimeout(saveTimer);
      doSave();
    } else {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(doSave, 500);
    }
  }

  // ---------------- render: shell ----------------
  function render() {
    const root = $('#app');
    let body = '';
    if (S.view === 'rooms') body = renderRooms();
    else if (S.view === 'photos') body = renderPhotos();
    else if (S.view === 'deal') body = renderDeal();
    else if (S.view === 'summary') body = renderSummary();
    root.innerHTML = `${renderHeader()}<main id="content" class="content">${body}</main>${renderTabbar()}`;
  }

  function renderHeader() {
    const t = grandTotal();
    const p = progress();
    return `
      <header class="appbar">
        <div class="appbar-row">
          <button class="icon-btn" data-act="open-panel" aria-label="Projects">${svg('menu', 'ic')}</button>
          <div class="brand">
            <img src="assets/mark.png" alt="" class="brand-mark" />
            <div class="brand-text"><span class="brand-name">SPARK</span><span class="brand-sub">ESTIMATOR</span></div>
          </div>
          <div class="appbar-actions">
            <button class="icon-btn" data-act="open-search" aria-label="Search items">${svg('find', 'ic')}</button>
            <button class="icon-btn" data-act="open-settings" aria-label="Pricing settings">${svg('gear', 'ic')}</button>
            <button class="icon-btn" data-act="export" aria-label="Export">${svg('download', 'ic')}</button>
          </div>
        </div>
        <div class="totalbar">
          <div class="total-left">
            <span class="total-label">RUNNING TOTAL</span>
            <span class="total-val" id="runningTotal">${money(t)}</span>
            <button class="proj-name" data-act="rename-project">${esc(S.project.name)} ${svg('edit', 'ic-xs')}</button>
          </div>
        </div>
        <div class="progress">
          <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${p.done}" aria-label="Groups reviewed"><div class="progress-fill" id="progressFill" style="width:${p.pct}%"></div></div>
          <span class="progress-label" id="progressLabel">${p.done}/${p.total} groups · ${p.pct}%</span>
        </div>
      </header>`;
  }

  function renderTabbar() {
    const tab = (id, label, icon) =>
      `<button class="tab ${S.view === id ? 'active' : ''}" data-act="view" data-view="${id}">${svg(icon, 'tab-ic')}<span>${label}</span></button>`;
    return `<nav class="tabbar">
      ${tab('rooms', 'Rooms', 'rooms')}
      ${tab('photos', 'Photos', 'photos')}
      ${tab('deal', 'Deal', 'deal')}
      ${tab('summary', 'Summary', 'summary')}
    </nav>`;
  }

  // ---------------- render: rooms view ----------------
  function renderRooms() {
    if (!S.activeRoomId || !S.project.rooms.find((r) => r.instanceId === S.activeRoomId)) {
      S.activeRoomId = S.project.rooms[0]?.instanceId || null;
    }
    const chips = S.project.rooms
      .map((r) => {
        const active = r.instanceId === S.activeRoomId;
        const rt = roomTotal(r);
        return `<button class="room-chip ${active ? 'active' : ''}" data-act="room" data-room="${r.instanceId}">
          <span class="room-chip-label">${esc(r.label)}</span>
          ${rt > 0 ? `<span class="room-chip-total">${money(rt)}</span>` : ''}
        </button>`;
      })
      .join('');
    const room = S.project.rooms.find((r) => r.instanceId === S.activeRoomId);
    return `
      <div class="room-strip-wrap">
        <div class="room-strip">${chips}<button class="room-chip add" data-act="add-room">${svg('plus', 'ic-sm')} Room</button></div>
      </div>
      <div class="room-body">${room ? renderRoom(room) : '<p class="empty">No rooms yet. Add one to begin.</p>'}</div>`;
  }

  function renderRoom(room) {
    const def = ROOM_TYPES[room.type];
    const groups = def.groups.map((g) => renderGroup(room, g)).join('');
    return `
      <div class="room-head">
        <div>
          <h2 class="room-title">${esc(room.label)}</h2>
          ${def.hint ? `<p class="room-hint">${esc(def.hint)}</p>` : ''}
        </div>
        <div class="room-head-actions">
          <button class="ghost-btn" data-act="rename-room" data-room="${room.instanceId}" aria-label="Rename room">${svg('edit', 'ic-sm')}</button>
          <button class="ghost-btn danger" data-act="remove-room" data-room="${room.instanceId}" aria-label="Remove room">${svg('trash', 'ic-sm')}</button>
        </div>
      </div>
      ${renderMeasure(room)}
      ${groups}`;
  }

  function renderMeasure(room) {
    const open = S.expanded.has(grpKey(room.instanceId, '__measure'));
    const areas = room.areas || [];
    const total = roomSqft(room);
    const areaRow = (a) => {
      const l = parseFloat(a.l), w = parseFloat(a.w), ar = l > 0 && w > 0 ? l * w : 0;
      return `<div class="area-row">
        <input class="num area" type="number" inputmode="decimal" step="any" min="0" placeholder="Length" value="${a.l != null ? esc(a.l) : ''}" data-act="area-l" data-room="${room.instanceId}" data-area="${a.id}"/>
        <span class="area-x">×</span>
        <input class="num area" type="number" inputmode="decimal" step="any" min="0" placeholder="Width" value="${a.w != null ? esc(a.w) : ''}" data-act="area-w" data-room="${room.instanceId}" data-area="${a.id}"/>
        <span class="area-eq" data-areaval="${a.id}">${ar > 0 ? fmtSqft(ar) : ''}</span>
        <button class="area-del" data-act="del-area" data-room="${room.instanceId}" data-area="${a.id}" aria-label="Delete area">${svg('trash', 'ic-xs')}</button>
      </div>`;
    };
    return `
      <section class="measure ${total > 0 ? 'has' : ''}">
        <button class="measure-head" data-act="toggle-measure" data-room="${room.instanceId}">
          <span class="chev ${open ? 'open' : ''}">${svg('chevron', 'ic-sm')}</span>
          <span class="measure-icon">${svg('scan', 'ic-sm')}</span>
          <span class="measure-title">Quick Measure</span>
          <span class="measure-total" data-mtotal="${room.instanceId}">${total > 0 ? fmtSqft(total) : ''}</span>
        </button>
        ${open ? `<div class="measure-body">
          <p class="measure-hint">Enter areas in feet to auto-fill square-foot quantities in this room.</p>
          ${areas.map(areaRow).join('')}
          <button class="add-area" data-act="add-area" data-room="${room.instanceId}">${svg('plus', 'ic-sm')} Add area</button>
          <div class="measure-foot">
            <span class="measure-sum">Total <b data-mtotal2="${room.instanceId}">${fmtSqft(total)}</b></span>
            <button class="primary-btn sm" data-act="apply-sqft" data-room="${room.instanceId}">Fill sq-ft items</button>
          </div>
        </div>` : ''}
      </section>`;
  }

  function renderGroup(room, group) {
    const id = grpKey(room.instanceId, group.key);
    const items = groupItems(room, group);
    const open = S.expanded.has(id);
    const noAction = !!S.project.noAction[id];
    const complete = groupComplete(room, group);
    const checkedN = items.filter((it) => S.project.sel[selKey(room.instanceId, it.id)]?.checked).length;
    const gt = groupTotal(room, group);
    return `
      <section class="group ${complete ? 'complete' : ''}" data-group="${id}">
        <button class="group-head" data-act="toggle-group" data-group="${id}">
          <span class="chev ${open ? 'open' : ''}">${svg('chevron', 'ic-sm')}</span>
          <span class="group-label">${esc(group.label)}</span>
          ${complete ? `<span class="group-badge">${svg('check', 'ic-xs', 3)}</span>` : ''}
          ${checkedN > 0 ? `<span class="group-count">${checkedN}</span>` : ''}
          <span class="group-total ${gt > 0 ? 'has' : ''}" data-grouptotal="${id}">${gt > 0 ? money(gt) : ''}</span>
        </button>
        ${open ? `<div class="group-body">
          <label class="noaction">
            <input type="checkbox" data-act="noaction" data-group="${id}" ${noAction ? 'checked' : ''}/>
            <span>No action needed</span>
          </label>
          ${items.map((it) => renderItem(room, it)).join('')}
          <button class="add-item" data-act="add-item" data-room="${room.instanceId}" data-gkey="${group.key}">${svg('plus', 'ic-sm')} Add line item</button>
        </div>` : ''}
      </section>`;
  }

  function renderItem(room, item) {
    const key = selKey(room.instanceId, item.id);
    const sel = S.project.sel[key] || {};
    const checked = !!sel.checked;
    const lt = lineTotal(room.instanceId, item);
    const overridden = sel.cost !== undefined && sel.cost !== '' && sel.cost !== null;
    return `
      <div class="item ${checked ? 'on' : ''}" data-item="${key}">
        <button class="check" data-act="toggle-item" data-key="${key}" role="checkbox" aria-checked="${checked ? 'true' : 'false'}" aria-label="Select ${esc(item.name)}">${checked ? svg('check', 'ic-sm', 3) : ''}</button>
        <div class="item-main">
          <div class="item-row1">
            <span class="item-name">${esc(item.name)}${item.equip ? ' <span class="equip-tag">serial</span>' : ''}</span>
            <span class="item-total ${lt > 0 ? 'has' : ''}" data-linetotal="${key}">${lt > 0 ? money(lt) : '—'}</span>
          </div>
          <div class="item-row2">
            <span class="item-unitcost">${money2(effCost(room.instanceId, item))} / ${esc(item.unit)}${overridden ? ' <span class="ov">edited</span>' : ''}</span>
            <button class="item-del" data-act="del-item" data-id="${item.id}" data-key="${key}" title="Delete item" aria-label="Delete ${esc(item.name)}">${svg('trash', 'ic-xs')}</button>
          </div>
          ${checked ? `<div class="item-controls">
            <label class="ctl"><span>Qty</span>
              <input class="num" type="number" inputmode="decimal" step="any" min="0" placeholder="0"
                data-act="qty" data-key="${key}" value="${sel.qty != null ? esc(sel.qty) : ''}"/>
              <em>${esc(item.unit)}</em>
            </label>
            <label class="ctl"><span>Unit $</span>
              <input class="num cost" type="number" inputmode="decimal" step="any" min="0" placeholder="${item.cost}"
                data-act="cost" data-key="${key}" value="${overridden ? esc(sel.cost) : ''}"/>
            </label>
            ${isAreaUnit(item.unit) && roomSqft(room) > 0 ? `<button class="use-chip" data-act="use-sqft" data-key="${key}">Use ${fmtSqft(roomSqft(room))}</button>` : ''}
          </div>` : ''}
        </div>
      </div>`;
  }

  // ---------------- render: photos ----------------
  function renderPhotos() {
    const photos = S.project.photos || [];
    const grid = photos.length
      ? photos
          .map((ph) => {
            const url = S.photoCache[ph.id];
            return `<div class="photo-card" data-photo="${ph.id}">
              <div class="photo-thumb">${url ? `<img src="${url}" alt="${esc(ph.name || '')}"/>` : '<div class="ph-loading">…</div>'}</div>
              <div class="photo-meta">
                ${ph.serial ? `<div class="serial">S/N: <b>${esc(ph.serial)}</b></div>` : ''}
                <input class="photo-label" type="text" placeholder="Label (e.g. Furnace)" value="${esc(ph.label || '')}" data-act="photo-label" data-photo="${ph.id}"/>
                <div class="photo-actions">
                  <button class="mini-btn" data-act="ocr" data-photo="${ph.id}">${svg('scan', 'ic-xs')} Read serial</button>
                  <button class="mini-btn danger" data-act="del-photo" data-photo="${ph.id}">${svg('trash', 'ic-xs')}</button>
                </div>
              </div>
            </div>`;
          })
          .join('')
      : `<div class="empty"><p>No photos yet.</p><p class="sub">Capture serial plates on HVAC, water heaters and appliances.</p></div>`;
    return `
      <div class="photos-head">
        <h2 class="section-title">Photos</h2>
        <button class="primary-btn" data-act="add-photo">${svg('camera', 'ic-sm')} Add photo</button>
      </div>
      <div class="photo-grid">${grid}</div>`;
  }

  // ---------------- render: deal ----------------
  function dealResultsHTML() {
    const d = S.project.deal || {};
    const repair = grandTotal();
    const num = (v) => (v === '' || v == null ? NaN : Number(v));
    const purchase = num(d.purchase), arv = num(d.arv), holding = num(d.holding) || 0, other = num(d.other) || 0;
    const haveCore = !isNaN(purchase) && !isNaN(arv);
    const invested = (isNaN(purchase) ? 0 : purchase) + repair + holding + other;
    const profit = haveCore ? arv - invested : NaN;
    const roi = haveCore && invested > 0 ? (profit / invested) * 100 : NaN;
    const margin = haveCore && arv > 0 ? (profit / arv) * 100 : NaN;
    const mao = !isNaN(arv) ? 0.7 * arv - repair : NaN;
    const maoDelta = !isNaN(mao) && !isNaN(purchase) ? mao - purchase : NaN;

    let verdict = { cls: 'neutral', label: 'Enter ARV & purchase', note: 'The 70% rule caps your offer at 70% of ARV minus repairs.' };
    if (haveCore) {
      if (profit <= 0) verdict = { cls: 'bad', label: 'No-Go', note: 'Projected profit is zero or negative.' };
      else if (margin >= 15 && purchase <= mao) verdict = { cls: 'good', label: 'Go', note: 'Healthy margin and the offer is within the 70% rule.' };
      else verdict = { cls: 'warn', label: 'Caution', note: 'Margin is thin or offer exceeds the 70% rule. Re-check the numbers.' };
    }
    const stat = (label, value, cls = '') => `<div class="stat ${cls}"><span class="stat-label">${label}</span><span class="stat-value">${value}</span></div>`;
    return `
      <div class="verdict ${verdict.cls}">
        <div class="verdict-badge">${verdict.label}</div>
        <p class="verdict-note">${verdict.note}</p>
      </div>
      <div class="deal-stats">
        ${stat('Repair Estimate', money(repair))}
        ${stat('Total Cost Basis', haveCore ? money(invested) : '—')}
        ${stat('Projected Profit', isNaN(profit) ? '—' : money(profit), profit > 0 ? 'pos' : profit < 0 ? 'neg' : '')}
        ${stat('ROI', isNaN(roi) ? '—' : roi.toFixed(1) + '%', roi > 0 ? 'pos' : roi < 0 ? 'neg' : '')}
        ${stat('Profit Margin', isNaN(margin) ? '—' : margin.toFixed(1) + '%')}
        ${stat('Max Offer (70% rule)', isNaN(mao) ? '—' : money(mao))}
      </div>
      ${!isNaN(maoDelta) ? `<p class="mao-note ${maoDelta >= 0 ? 'pos' : 'neg'}">Your offer is ${money(Math.abs(maoDelta))} ${maoDelta >= 0 ? 'below' : 'above'} the 70% rule max.</p>` : ''}`;
  }

  function renderDeal() {
    const d = S.project.deal || {};
    const field = (k, label, val, ph) =>
      `<label class="deal-field"><span>${label}</span><div class="deal-input"><i>$</i><input type="number" inputmode="decimal" step="any" min="0" data-act="deal" data-k="${k}" value="${val == null ? '' : esc(val)}" placeholder="${ph}"/></div></label>`;
    return `
      <div class="deal">
        <h2 class="section-title">Deal Analyzer</h2>
        <div class="deal-fields">
          ${field('arv', 'After Repair Value (ARV)', d.arv, '0')}
          ${field('purchase', 'Purchase Price', d.purchase, '0')}
          ${field('holding', 'Holding / Financing', d.holding, '0')}
          ${field('other', 'Closing / Other', d.other, '0')}
        </div>
        <div id="dealResults">${dealResultsHTML()}</div>
      </div>`;
  }

  // ---------------- render: summary ----------------
  function renderSummary() {
    const rows = checkedItemsForExport();
    const byRoom = {};
    for (const r of rows) {
      (byRoom[r.room.instanceId] = byRoom[r.room.instanceId] || { room: r.room, list: [], total: 0 });
      byRoom[r.room.instanceId].list.push(r);
      byRoom[r.room.instanceId].total += r.total;
    }
    const sections = Object.values(byRoom);
    const total = grandTotal();
    const body = sections.length
      ? sections
          .map(
            (s) => `<div class="sum-card">
        <div class="sum-card-head"><span>${esc(s.room.label)}</span><span>${money(s.total)}</span></div>
        ${s.list
          .map(
            (r) => `<div class="sum-row">
            <div class="sum-row-main"><span class="sum-name">${esc(r.item.name)}</span><span class="sum-sub">${esc(String(r.qty))} ${esc(r.item.unit)} × ${money2(r.cost)}</span></div>
            <span class="sum-total">${money(r.total)}</span>
          </div>`
          )
          .join('')}
      </div>`
          )
          .join('')
      : '<div class="empty"><p>No items selected yet.</p></div>';
    return `
      <div class="summary">
        <div class="grand"><span>Total Estimate</span><b>${money(total)}</b></div>
        ${body}
        <button class="primary-btn block" data-act="export">${svg('download', 'ic-sm')} Export ZIP (Excel + Photos)</button>
        <button class="ghost-btn block" data-act="print-pdf">${svg('printer', 'ic-sm')} Save as PDF / Print</button>
      </div>`;
  }

  // ---------------- in-place totals (no full re-render on number input) ----------------
  function refreshTotals(room, group) {
    $('#runningTotal').textContent = money(grandTotal());
    if (room && group) {
      const gt = groupTotal(room, group);
      const el = document.querySelector(`[data-grouptotal="${grpKey(room.instanceId, group.key)}"]`);
      if (el) {
        el.textContent = gt > 0 ? money(gt) : '';
        el.classList.toggle('has', gt > 0);
      }
    }
    // room chip total
    if (room) {
      const chip = document.querySelector(`.room-chip[data-room="${room.instanceId}"] .room-chip-total`);
      const rt = roomTotal(room);
      if (chip) chip.textContent = rt > 0 ? money(rt) : '';
    }
  }
  function findItemContext(key) {
    const [roomId, itemId] = key.split('::');
    const room = S.project.rooms.find((r) => r.instanceId === roomId);
    if (!room) return {};
    for (const g of ROOM_TYPES[room.type].groups) {
      const it = groupItems(room, g).find((x) => x.id === itemId);
      if (it) return { room, group: g, item: it };
    }
    return { room };
  }

  // ---------------- events ----------------
  function onClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    switch (act) {
      case 'open-panel': return openPanel();
      case 'open-search': return openSearch();
      case 'open-settings': return openSettings();
      case 'export': return doExport();
      case 'print-pdf': return doPrintSummary();
      case 'view':
        S.view = el.dataset.view; render(); $('#content')?.scrollTo(0, 0); return;
      case 'room':
        S.activeRoomId = el.dataset.room; render(); return;
      case 'toggle-group': {
        const id = el.dataset.group;
        if (S.expanded.has(id)) S.expanded.delete(id); else S.expanded.add(id);
        const sc = $('#content')?.scrollTop || 0;
        render();
        if ($('#content')) $('#content').scrollTop = sc;
        return;
      }
      case 'noaction': {
        const id = el.dataset.group;
        if (el.checked) S.project.noAction[id] = true; else delete S.project.noAction[id];
        save(); updateProgress();
        // update group completion styling
        const { room, group } = groupCtxFromId(id);
        const sec = document.querySelector(`.group[data-group="${id}"]`);
        if (sec) sec.classList.toggle('complete', groupComplete(room, group));
        return;
      }
      case 'toggle-item': return toggleItem(el.dataset.key);
      case 'toggle-measure': {
        const id = grpKey(el.dataset.room, '__measure');
        if (S.expanded.has(id)) S.expanded.delete(id); else S.expanded.add(id);
        const sc = $('#content')?.scrollTop || 0;
        render();
        if ($('#content')) $('#content').scrollTop = sc;
        return;
      }
      case 'add-area': {
        const room = S.project.rooms.find((r) => r.instanceId === el.dataset.room);
        if (!room) return;
        room.areas = room.areas || [];
        room.areas.push({ id: 'a-' + Math.random().toString(36).slice(2, 7), l: '', w: '' });
        S.expanded.add(grpKey(room.instanceId, '__measure'));
        save();
        const sc = $('#content')?.scrollTop || 0;
        render();
        if ($('#content')) $('#content').scrollTop = sc;
        return;
      }
      case 'del-area': {
        const room = S.project.rooms.find((r) => r.instanceId === el.dataset.room);
        if (!room) return;
        room.areas = (room.areas || []).filter((a) => a.id !== el.dataset.area);
        save();
        const sc = $('#content')?.scrollTop || 0;
        render();
        if ($('#content')) $('#content').scrollTop = sc;
        return;
      }
      case 'apply-sqft': return applySqft(el.dataset.room);
      case 'use-sqft': {
        const { room } = findItemContext(el.dataset.key);
        const sel = S.project.sel[el.dataset.key];
        if (room && sel) sel.qty = String(Math.round(roomSqft(room)));
        save();
        const sc = $('#content')?.scrollTop || 0;
        render();
        if ($('#content')) $('#content').scrollTop = sc;
        return;
      }
      case 'del-item': return delItem(el.dataset.id, el.dataset.key);
      case 'add-item': return addItemSheet(el.dataset.room, el.dataset.gkey);
      case 'add-room': return addRoomSheet();
      case 'rename-room': return renameRoom(el.dataset.room);
      case 'remove-room': return removeRoom(el.dataset.room);
      case 'rename-project': return renameProject();
      case 'add-photo': return addPhoto();
      case 'del-photo': return delPhoto(el.dataset.photo);
      case 'ocr': return runOCR(el.dataset.photo);
    }
  }

  function groupCtxFromId(id) {
    const [roomId, groupKey] = id.split('::');
    const room = S.project.rooms.find((r) => r.instanceId === roomId);
    const group = room ? ROOM_TYPES[room.type].groups.find((g) => g.key === groupKey) : null;
    return { room, group };
  }

  function updateProgress() {
    const p = progress();
    const fill = $('#progressFill'), label = $('#progressLabel');
    if (fill) fill.style.width = p.pct + '%';
    if (label) label.textContent = `${p.done}/${p.total} groups · ${p.pct}%`;
  }

  function applySqft(roomId) {
    const room = S.project.rooms.find((r) => r.instanceId === roomId);
    if (!room) return;
    const sq = roomSqft(room);
    if (!sq) { toast('Add a measurement first'); return; }
    let n = 0;
    for (const g of ROOM_TYPES[room.type].groups) {
      for (const it of groupItems(room, g)) {
        if (!isAreaUnit(it.unit)) continue;
        const k = selKey(room.instanceId, it.id);
        const sel = S.project.sel[k];
        if (sel && sel.checked) { sel.qty = String(Math.round(sq)); n++; }
      }
    }
    toast(n ? `Filled ${n} item${n > 1 ? 's' : ''} with ${fmtSqft(sq)}` : 'Check the sq-ft items you want, then tap again');
    save();
    const sc = $('#content')?.scrollTop || 0;
    render();
    if ($('#content')) $('#content').scrollTop = sc;
  }

  function toggleItem(key) {
    const sel = (S.project.sel[key] = S.project.sel[key] || { checked: false, qty: '' });
    sel.checked = !sel.checked;
    if (!sel.checked) sel.qty = '';
    save();
    const sc = $('#content')?.scrollTop || 0;
    render();
    if ($('#content')) $('#content').scrollTop = sc;
    if (sel.checked) {
      const inp = document.querySelector(`input[data-act="qty"][data-key="${key}"]`);
      inp?.focus({ preventScroll: true });
    }
  }

  function onInput(e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'qty' || act === 'cost') {
      const key = el.dataset.key;
      const sel = (S.project.sel[key] = S.project.sel[key] || { checked: true, qty: '' });
      if (act === 'qty') sel.qty = el.value;
      else sel.cost = el.value;
      const { room, group, item } = findItemContext(key);
      // update line total + edited tag
      const ltEl = document.querySelector(`[data-linetotal="${key}"]`);
      if (ltEl && item) {
        const lt = lineTotal(room.instanceId, item);
        ltEl.textContent = lt > 0 ? money(lt) : '—';
        ltEl.classList.toggle('has', lt > 0);
      }
      refreshTotals(room, group);
      save();
      return;
    }
    if (act === 'deal') {
      S.project.deal[el.dataset.k] = el.value;
      const res = $('#dealResults');
      if (res) res.innerHTML = dealResultsHTML();
      save();
      return;
    }
    if (act === 'photo-label') {
      const ph = S.project.photos.find((p) => p.id === el.dataset.photo);
      if (ph) { ph.label = el.value; save(); }
      return;
    }
    if (act === 'area-l' || act === 'area-w') {
      const room = S.project.rooms.find((r) => r.instanceId === el.dataset.room);
      if (!room) return;
      room.areas = room.areas || [];
      const a = room.areas.find((x) => x.id === el.dataset.area);
      if (!a) return;
      a[act === 'area-l' ? 'l' : 'w'] = el.value;
      const l = parseFloat(a.l), w = parseFloat(a.w), ar = l > 0 && w > 0 ? l * w : 0;
      const av = document.querySelector(`[data-areaval="${a.id}"]`);
      if (av) av.textContent = ar > 0 ? fmtSqft(ar) : '';
      const tot = roomSqft(room);
      const head = document.querySelector(`[data-mtotal="${room.instanceId}"]`);
      if (head) head.textContent = tot > 0 ? fmtSqft(tot) : '';
      const foot = document.querySelector(`[data-mtotal2="${room.instanceId}"]`);
      if (foot) foot.textContent = fmtSqft(tot);
      save();
      return;
    }
  }

  // ---------------- items: add / delete ----------------
  function delItem(id, key) {
    const def = Catalog.get(id);
    const isCustom = def?.custom;
    const msg = isCustom
      ? 'Delete this custom item?'
      : 'Delete this standard item for ALL projects? You can re-add it later from Settings.';
    confirmSheet('Delete item', msg, () => {
      Catalog.deleteItem(id);
      // remove any selection state referencing it
      Object.keys(S.project.sel).forEach((k) => { if (k.endsWith('::' + id)) delete S.project.sel[k]; });
      save();
      render();
    });
  }

  function addItemSheet(roomId, groupKey) {
    formSheet('Add line item', [
      { k: 'name', label: 'Item name', type: 'text', placeholder: 'e.g. Skylight install' },
      { k: 'cost', label: 'Unit cost ($)', type: 'number', placeholder: '0' },
      { k: 'unit', label: 'Unit', type: 'text', placeholder: 'ea.' },
    ], (vals) => {
      if (!vals.name) return;
      const room = S.project.rooms.find((r) => r.instanceId === roomId);
      Catalog.addItem(room.type, groupKey, { name: vals.name, cost: vals.cost, unit: vals.unit || 'ea.' });
      S.expanded.add(grpKey(roomId, groupKey));
      render();
    });
  }

  // ---------------- rooms: add / rename / remove ----------------
  function addRoomSheet() {
    const opts = Object.entries(ROOM_TYPES)
      .map(([type, def]) => `<button class="room-opt" data-type="${type}">${esc(def.label)}<small>${esc((def.groups || []).map((g) => g.label).join(' · '))}</small></button>`)
      .join('');
    openSheet(`<h3 class="sheet-title">Add a room</h3><div class="room-opts">${opts}</div>`);
    $('#sheet').querySelectorAll('.room-opt').forEach((b) => {
      b.addEventListener('click', () => {
        const type = b.dataset.type;
        const label = instanceLabel(type, S.project.rooms);
        const room = makeRoom(type, label);
        S.project.rooms.push(room);
        S.activeRoomId = room.instanceId;
        save(); closeSheet(); render();
      });
    });
  }
  function renameRoom(roomId) {
    const room = S.project.rooms.find((r) => r.instanceId === roomId);
    if (!room) return;
    promptSheet('Rename room', room.label, (v) => { room.label = v; save(); render(); });
  }
  function removeRoom(roomId) {
    const room = S.project.rooms.find((r) => r.instanceId === roomId);
    if (!room) return;
    confirmSheet('Remove room', `Remove "${room.label}" and its entries?`, () => {
      S.project.rooms = S.project.rooms.filter((r) => r.instanceId !== roomId);
      Object.keys(S.project.sel).forEach((k) => { if (k.startsWith(roomId + '::')) delete S.project.sel[k]; });
      Object.keys(S.project.noAction).forEach((k) => { if (k.startsWith(roomId + '::')) delete S.project.noAction[k]; });
      if (S.activeRoomId === roomId) S.activeRoomId = S.project.rooms[0]?.instanceId || null;
      save(); render();
    });
  }
  function renameProject() {
    promptSheet('Project name', S.project.name, (v) => { S.project.name = v; save(); render(); });
  }

  // ---------------- photos ----------------
  function compress(file, maxDim = 1400, quality = 0.8) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * ratio);
          c.height = Math.round(img.height * ratio);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => resolve(null);
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function addPhoto() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment';
    input.multiple = true;
    input.style.cssText = 'position:fixed;left:-9999px;opacity:0';
    document.body.appendChild(input);
    input.onchange = async () => {
      const files = Array.from(input.files || []);
      document.body.removeChild(input);
      if (!files.length) return;
      for (const file of files) {
        const dataUrl = await compress(file);
        if (!dataUrl) continue;
        const id = 'ph-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        S.photoCache[id] = dataUrl;
        S.project.photos.push({ id, name: file.name, label: '', serial: '' });
        try { await Photos.put({ id, projectId: S.project.id, dataUrl, name: file.name }); }
        catch (e) { console.warn('photo save failed', e); toast('Photo saved in memory only (storage blocked)'); }
      }
      save(true);
      render();
    };
    input.click();
  }

  function delPhoto(id) {
    confirmSheet('Delete photo', 'Remove this photo?', async () => {
      await Photos.remove(id);
      delete S.photoCache[id];
      S.project.photos = S.project.photos.filter((p) => p.id !== id);
      save(true); render();
    });
  }

  // ---------- serial OCR (lazy-loaded Tesseract.js) ----------
  let tesseractLoading = null;
  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tesseractLoading) return tesseractLoading;
    tesseractLoading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      s.onload = () => resolve(window.Tesseract);
      s.onerror = () => reject(new Error('offline'));
      document.head.appendChild(s);
    });
    return tesseractLoading;
  }
  function guessSerial(text) {
    const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
    // 1) explicit serial/model labels
    for (const l of lines) {
      const m = l.match(/(?:serial|s\/?n|ser\.?|model)\s*[:#]?\s*([A-Z0-9][A-Z0-9\-]{4,})/i);
      if (m) return m[1].toUpperCase();
    }
    // 2) best alphanumeric token (mix of letters + digits)
    const tokens = text.toUpperCase().match(/[A-Z0-9\-]{6,}/g) || [];
    const mixed = tokens.filter((t) => /[A-Z]/.test(t) && /[0-9]/.test(t));
    mixed.sort((a, b) => b.length - a.length);
    return (mixed[0] || tokens.sort((a, b) => b.length - a.length)[0] || '').slice(0, 24);
  }
  async function runOCR(id) {
    const ph = S.project.photos.find((p) => p.id === id);
    const url = S.photoCache[id];
    if (!ph || !url) return;
    const btn = document.querySelector(`[data-act="ocr"][data-photo="${id}"]`);
    if (btn) { btn.disabled = true; btn.innerHTML = 'Reading…'; }
    try {
      const T = await loadTesseract();
      const { data } = await T.recognize(url, 'eng');
      const serial = guessSerial(data.text || '');
      ph.serial = serial || '(none found)';
      save(true); render();
    } catch (err) {
      if (btn) { btn.disabled = false; btn.innerHTML = svg('scan', 'ic-xs') + ' Read serial'; }
      toast(navigator.onLine ? 'Could not read serial' : 'Serial reader needs a connection (one-time download)');
    }
  }

  // ---------------- export (Excel + photos ZIP) ----------------
  async function doExport() {
    if (S.busy) return;
    if (typeof XLSX === 'undefined' || typeof JSZip === 'undefined') {
      toast('Export libraries still loading — try again in a moment'); return;
    }
    S.busy = true;
    try {
      const rows = checkedItemsForExport();
      const wb = buildWorkbook(rows);
      const base = 'Spark-Estimate-' + (S.project.name || 'Project').replace(/[^a-z0-9]+/gi, '_') + '-' + new Date().toISOString().slice(0, 10);
      const photos = await Photos.byProject(S.project.id);
      const zip = new JSZip();
      zip.file(base + '.xlsx', XLSX.write(wb, { bookType: 'xlsx', type: 'array' }));
      if (photos.length) {
        const folder = zip.folder('photos');
        photos.forEach((p, i) => {
          const meta = S.project.photos.find((m) => m.id === p.id) || {};
          const label = (meta.label || meta.serial || p.name || 'photo').replace(/[^a-z0-9]+/gi, '_').slice(0, 40);
          folder.file(`${String(i + 1).padStart(2, '0')}_${label}.jpg`, p.dataUrl.split(',')[1], { base64: true });
        });
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(blob, base + '.zip');
      toast('Exported ' + base + '.zip');
    } catch (err) {
      console.error(err);
      toast('Export failed');
    } finally {
      S.busy = false;
    }
  }

  function downloadBlob(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------------- one-page PDF / print summary ----------------
  function buildPrintHTML() {
    const rows = checkedItemsForExport();
    const byRoom = {};
    for (const r of rows) {
      (byRoom[r.room.instanceId] = byRoom[r.room.instanceId] || { room: r.room, list: [], total: 0 });
      byRoom[r.room.instanceId].list.push(r);
      byRoom[r.room.instanceId].total += r.total;
    }
    const sections = Object.values(byRoom);
    const total = grandTotal();
    const date = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

    const roomsHTML = sections.length
      ? sections
          .map(
            (s) => `<table class="pt">
              <thead><tr><th class="room" colspan="4">${esc(s.room.label)}</th></tr>
              <tr><th>Repair item</th><th class="r">Unit cost</th><th class="r">Qty</th><th class="r">Line total</th></tr></thead>
              <tbody>
              ${s.list
                .map(
                  (r) => `<tr><td>${esc(r.item.name)}</td><td class="r">${money2(r.cost)}</td><td class="r">${esc(String(r.qty))} ${esc(r.item.unit)}</td><td class="r">${money(r.total)}</td></tr>`
                )
                .join('')}
              <tr class="sub"><td colspan="3">${esc(s.room.label)} subtotal</td><td class="r">${money(s.total)}</td></tr>
              </tbody></table>`
          )
          .join('')
      : '<p class="muted">No repair items selected yet.</p>';

    // Optional deal snapshot
    const d = S.project.deal || {};
    const num = (v) => (v === '' || v == null ? NaN : Number(v));
    const purchase = num(d.purchase), arv = num(d.arv), holding = num(d.holding) || 0, other = num(d.other) || 0;
    let dealHTML = '';
    if (!isNaN(purchase) && !isNaN(arv)) {
      const invested = purchase + total + holding + other;
      const profit = arv - invested;
      const roi = invested > 0 ? (profit / invested) * 100 : 0;
      const mao = 0.7 * arv - total;
      dealHTML = `<h2>Deal analysis</h2>
        <table class="pt deal"><tbody>
          <tr><td>After-repair value (ARV)</td><td class="r">${money(arv)}</td></tr>
          <tr><td>Purchase price</td><td class="r">${money(purchase)}</td></tr>
          <tr><td>Repair estimate</td><td class="r">${money(total)}</td></tr>
          <tr><td>Holding + other costs</td><td class="r">${money(holding + other)}</td></tr>
          <tr><td>Total cost basis</td><td class="r">${money(invested)}</td></tr>
          <tr class="sub"><td>Projected profit</td><td class="r">${money(profit)}</td></tr>
          <tr><td>ROI</td><td class="r">${roi.toFixed(1)}%</td></tr>
          <tr><td>Max offer (70% rule)</td><td class="r">${money(mao)}</td></tr>
        </tbody></table>`;
    }

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Spark Estimate — ${esc(S.project.name)}</title>
      <style>
        * { box-sizing: border-box; }
        body { font-family: -apple-system, Segoe UI, Roboto, Arial, sans-serif; color: #111827; margin: 0; padding: 24px; }
        .head { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #EA580C; padding-bottom: 10px; margin-bottom: 14px; }
        .head h1 { font-size: 18px; margin: 0; letter-spacing: .04em; }
        .head .brand { color: #EA580C; font-weight: 800; letter-spacing: .12em; font-size: 13px; }
        .meta { color: #6B7280; font-size: 12px; margin-bottom: 16px; }
        .grand { display: flex; justify-content: space-between; align-items: center; background: #111827; color: #fff; padding: 12px 16px; border-radius: 8px; font-size: 16px; margin-bottom: 18px; }
        .grand b { font-size: 20px; }
        h2 { font-size: 14px; margin: 18px 0 8px; color: #111827; }
        table.pt { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 12px; page-break-inside: avoid; }
        table.pt th, table.pt td { padding: 6px 8px; border-bottom: 1px solid #E5E7EB; text-align: left; }
        table.pt th.room { background: #EA580C; color: #fff; font-size: 12px; letter-spacing: .04em; border: none; }
        table.pt thead tr:nth-child(2) th { background: #FFF7ED; color: #374151; }
        table.pt .r { text-align: right; }
        table.pt tr.sub td { font-weight: 700; color: #C2410C; background: #FFF7ED; }
        table.deal tr.sub td { color: #065F46; background: #ECFDF5; }
        .muted { color: #6B7280; }
        .foot { margin-top: 24px; color: #9CA3AF; font-size: 11px; text-align: center; }
        @media print { body { padding: 0; } @page { margin: 14mm; } }
      </style></head>
      <body onload="window.focus();window.print();">
        <div class="head"><h1>REPAIR ESTIMATE</h1><span class="brand">⚡ SPARK ESTIMATOR</span></div>
        <div class="meta"><strong>${esc(S.project.name)}</strong> &nbsp;·&nbsp; ${date}</div>
        <div class="grand"><span>Total Estimate</span><b>${money(total)}</b></div>
        ${roomsHTML}
        ${dealHTML}
        <div class="foot">Generated by Spark Estimator</div>
      </body></html>`;
  }

  function doPrintSummary() {
    const html = buildPrintHTML();
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      try { document.body.removeChild(iframe); } catch {}
    }, 60000);
  }

  function buildWorkbook(rows) {
    const NAVY = '111827', ORANGE = 'EA580C', LIGHT = 'FFF7ED', GREY = '6B7280', LINE = 'E5E7EB';
    const wb = XLSX.utils.book_new();
    const ws = {};
    let r = 0;
    const merges = [];
    const cell = (row, col, v, s, z) => {
      const addr = XLSX.utils.encode_cell({ r: row, c: col });
      ws[addr] = { v, t: typeof v === 'number' ? 'n' : 's' };
      if (s) ws[addr].s = s;
      if (z) ws[addr].z = z;
    };
    const merge = (row, c1, c2) => merges.push({ s: { r: row, c: c1 }, e: { r: row, c: c2 } });
    const border = (rgb) => ({ top: { style: 'thin', color: { rgb } }, bottom: { style: 'thin', color: { rgb } }, left: { style: 'thin', color: { rgb } }, right: { style: 'thin', color: { rgb } } });
    const base = (o) => ({ font: { name: 'Calibri', sz: 10, ...(o.font || {}) }, fill: o.fill ? { patternType: 'solid', fgColor: { rgb: o.fill } } : undefined, alignment: o.align, border: o.border });

    cell(r, 0, 'SPARK HOMES — REPAIR ESTIMATE', base({ font: { bold: true, sz: 14, color: { rgb: 'FFFFFF' } }, fill: NAVY, align: { horizontal: 'center', vertical: 'center' } }));
    for (let c = 1; c < 5; c++) cell(r, c, '', base({ fill: NAVY }));
    merge(r, 0, 4); r++;
    cell(r, 0, `Property: ${S.project.name}    Date: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`, base({ font: { color: { rgb: GREY } }, fill: 'F9FAFB', align: { horizontal: 'center' } }));
    for (let c = 1; c < 5; c++) cell(r, c, '', base({ fill: 'F9FAFB' }));
    merge(r, 0, 4); r++;
    r++;

    const byRoom = {};
    rows.forEach((row) => { (byRoom[row.room.instanceId] = byRoom[row.room.instanceId] || { room: row.room, list: [] }).list.push(row); });

    Object.values(byRoom).forEach(({ room, list }) => {
      cell(r, 0, room.label.toUpperCase(), base({ font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: ORANGE }));
      for (let c = 1; c < 5; c++) cell(r, c, '', base({ fill: ORANGE }));
      merge(r, 0, 4); r++;
      ['Repair Item', 'Unit', 'Unit Cost', 'Qty', 'Line Total'].forEach((h, c) =>
        cell(r, c, h, base({ font: { bold: true, color: { rgb: '374151' } }, fill: LIGHT, align: { horizontal: c >= 2 ? 'right' : 'left' }, border: border('FDBA74') })));
      r++;
      let sub = 0;
      list.forEach((row) => {
        cell(r, 0, row.item.name, base({ border: border(LINE) }));
        cell(r, 1, row.item.unit, base({ border: border(LINE) }));
        cell(r, 2, row.cost, base({ align: { horizontal: 'right' }, border: border(LINE) }), '"$"#,##0.00');
        cell(r, 3, row.qty, base({ align: { horizontal: 'right' }, border: border(LINE) }));
        cell(r, 4, row.total, base({ align: { horizontal: 'right' }, border: border(LINE) }), '"$"#,##0');
        sub += row.total; r++;
      });
      cell(r, 0, `${room.label} Subtotal`, base({ font: { bold: true, color: { rgb: 'C2410C' } }, fill: LIGHT, border: border('FDBA74') }));
      for (let c = 1; c < 4; c++) cell(r, c, '', base({ fill: LIGHT, border: border('FDBA74') }));
      merge(r, 0, 3);
      cell(r, 4, sub, base({ font: { bold: true, color: { rgb: 'C2410C' } }, fill: LIGHT, align: { horizontal: 'right' }, border: border('FDBA74') }), '"$"#,##0');
      r++; r++;
    });

    cell(r, 0, 'TOTAL ESTIMATE', base({ font: { bold: true, sz: 13, color: { rgb: 'FFFFFF' } }, fill: NAVY, align: { horizontal: 'center', vertical: 'center' } }));
    for (let c = 1; c < 4; c++) cell(r, c, '', base({ fill: NAVY }));
    merge(r, 0, 3);
    cell(r, 4, grandTotal(), base({ font: { bold: true, sz: 13, color: { rgb: 'FFFFFF' } }, fill: NAVY, align: { horizontal: 'right', vertical: 'center' } }), '"$"#,##0');
    r++;

    ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r, c: 4 } });
    ws['!cols'] = [{ wch: 42 }, { wch: 16 }, { wch: 12 }, { wch: 8 }, { wch: 14 }];
    ws['!merges'] = merges;
    XLSX.utils.book_append_sheet(wb, ws, 'Estimate');
    return wb;
  }

  // ---------------- panel (projects) ----------------
  function openPanel() {
    const list = Projects.all();
    const items = list.length
      ? list
          .map((p) => {
            const active = p.id === S.project.id;
            return `<div class="panel-proj ${active ? 'active' : ''}">
              <button class="panel-proj-main" data-pid="${p.id}">
                <span class="pp-name">${esc(p.name)}</span>
                <span class="pp-date">${new Date(p.updatedAt || p.createdAt).toLocaleDateString()}</span>
                ${active ? '<span class="pp-active">Active</span>' : ''}
              </button>
              <button class="pp-del" data-del="${p.id}" ${active ? 'disabled' : ''} aria-label="Delete project ${esc(p.name)}">${svg('trash', 'ic-sm')}</button>
            </div>`;
          })
          .join('')
      : '<p class="empty">No projects</p>';
    openSheet(`<div class="panel">
      <h3 class="sheet-title">Projects</h3>
      <div class="panel-list">${items}</div>
      <button class="primary-btn block" data-newproj>${svg('plus', 'ic-sm')} New Project</button>
      <div class="panel-data">
        <p class="panel-data-title">Data &amp; backup</p>
        <button class="ghost-btn block" data-backup>${svg('download', 'ic-sm')} Backup all data (.json)</button>
        <button class="ghost-btn block" data-restore>${svg('upload', 'ic-sm')} Restore from backup</button>
      </div>
    </div>`, 'left');
    const sheet = $('#sheet');
    sheet.querySelectorAll('.panel-proj-main').forEach((b) =>
      b.addEventListener('click', () => switchProject(b.dataset.pid)));
    sheet.querySelectorAll('.pp-del').forEach((b) =>
      b.addEventListener('click', () => {
        const id = b.dataset.del;
        confirmSheet('Delete project', 'Delete this project and its photos?', async () => {
          await Photos.removeByProject(id);
          Projects.remove(id);
          openPanel();
        });
      }));
    sheet.querySelector('[data-newproj]')?.addEventListener('click', () => {
      promptSheet('New project', '', (name) => createProject(name || 'New Estimate'));
    });
    sheet.querySelector('[data-backup]')?.addEventListener('click', doBackup);
    sheet.querySelector('[data-restore]')?.addEventListener('click', pickRestore);
  }

  // ---------------- backup / restore ----------------
  async function doBackup() {
    try {
      save(true);
      const data = {
        app: 'spark-estimator',
        version: 1,
        exportedAt: new Date().toISOString(),
        active: Projects.getActiveId(),
        projects: Projects.all(),
        catalog: Catalog.raw,
        photos: await Photos.all(),
      };
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      downloadBlob(blob, 'Spark-Backup-' + new Date().toISOString().slice(0, 10) + '.json');
      toast('Backup downloaded');
    } catch (err) {
      console.error(err);
      toast('Backup failed');
    }
  }

  function pickRestore() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'application/json,.json';
    inp.addEventListener('change', () => {
      const f = inp.files && inp.files[0];
      if (f) readRestore(f);
    });
    inp.click();
  }

  async function readRestore(file) {
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      toast('Restore failed: not a valid file');
      return;
    }
    if (!data || data.app !== 'spark-estimator' || !Array.isArray(data.projects)) {
      toast('Not a Spark backup file');
      return;
    }
    const n = data.projects.length;
    const ph = Array.isArray(data.photos) ? data.photos.length : 0;
    confirmSheet('Restore backup', `Replace ALL current data with this backup (${n} project(s), ${ph} photo(s))? This cannot be undone.`, async () => {
      try {
        Projects.saveAll(data.projects);
        if (data.catalog) Catalog.import(data.catalog);
        if (data.active) Projects.setActiveId(data.active);
        await Photos.clear();
        if (Array.isArray(data.photos)) {
          for (const p of data.photos) {
            if (p && p.id) await Photos.put(p);
          }
        }
        toast('Restored — reloading…');
        setTimeout(() => location.reload(), 700);
      } catch (err) {
        console.error(err);
        toast('Restore failed');
      }
    });
  }

  function switchProject(id) {
    if (id === S.project.id) return closeSheet();
    save(true);
    const proj = Projects.get(id);
    if (!proj) return;
    loadProjectCore(proj);
    closeSheet();
    render();
    hydratePhotos();
  }
  function createProject(name) {
    save(true);
    const p = newProject(name);
    Projects.upsert(p);
    loadProjectCore(p);
    S.view = 'rooms';
    closeSheet();
    render();
  }

  // ---------------- settings (global pricing editor) ----------------
  function openSettings() {
    const SECTION_LABELS = { ig: 'Interior / General', kt: 'Kitchen', ba: 'Bathroom', as: 'Systems & Structure', ex: 'Exterior', cust: 'Custom' };
    const items = Catalog.allEffective();
    const groups = {};
    items.forEach((it) => {
      const pre = it.custom ? 'cust' : it.id.split('-')[0];
      (groups[pre] = groups[pre] || []).push(it);
    });
    const sections = Object.keys(SECTION_LABELS)
      .filter((k) => groups[k])
      .map((k) => `<details class="price-sec"><summary>${SECTION_LABELS[k]} <span>${groups[k].length}</span></summary>
        ${groups[k]
          .map(
            (it) => `<div class="price-row">
            <span class="price-name">${esc(it.name)}<small>/ ${esc(it.unit)}</small></span>
            <div class="price-edit"><i>$</i><input type="number" step="any" min="0" value="${it.cost}" data-price="${it.id}"/></div>
            ${Catalog.isOverridden(it.id) ? `<button class="price-reset" data-reset="${it.id}">reset</button>` : ''}
          </div>`
          )
          .join('')}
      </details>`)
      .join('');
    openSheet(`<div class="settings">
      <h3 class="sheet-title">Standard Pricing</h3>
      <p class="sheet-sub">Edit a price to update it globally across all projects. ${Catalog.overrideCount()} custom price(s) active.</p>
      ${sections}
      <button class="ghost-btn block danger" data-resetall>Reset all prices to default</button>
    </div>`);
    const sheet = $('#sheet');
    sheet.querySelectorAll('input[data-price]').forEach((inp) =>
      inp.addEventListener('change', () => {
        const v = parseFloat(inp.value);
        if (!isNaN(v) && v >= 0) { Catalog.setCost(inp.dataset.price, v); render(); toast('Standard price updated'); }
      }));
    sheet.querySelectorAll('[data-reset]').forEach((b) =>
      b.addEventListener('click', () => { Catalog.resetCost(b.dataset.reset); openSettings(); render(); }));
    sheet.querySelector('[data-resetall]')?.addEventListener('click', () =>
      confirmSheet('Reset pricing', 'Reset every price to the default list? Custom items are kept.', () => { Catalog.resetAll(); render(); openSettings(); }));
  }

  // ---------------- instant item search / quick-add ----------------
  function openSearch() {
    let ov = $('#searchOverlay');
    if (!ov) { ov = document.createElement('div'); ov.id = 'searchOverlay'; document.body.appendChild(ov); }
    ov.className = 'search-ov show';
    ov.innerHTML = `
      <div class="search-bar">
        <button class="icon-btn dark" data-searchback aria-label="Close search">${svg('back', 'ic')}</button>
        <input id="searchInput" class="search-input" type="search" enterkeyhint="search" autocomplete="off" placeholder="Search 108 repair items…" />
      </div>
      <div id="searchResults" class="search-results"></div>`;
    const input = ov.querySelector('#searchInput');
    ov.querySelector('[data-searchback]').addEventListener('click', closeSearch);
    input.addEventListener('input', () => renderSearchResults(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { const first = ov.querySelector('.search-res'); if (first) first.click(); }
      if (e.key === 'Escape') closeSearch();
    });
    renderSearchResults('');
    setTimeout(() => input.focus(), 80);
  }
  function closeSearch() {
    const ov = $('#searchOverlay');
    if (ov) ov.className = 'search-ov';
  }
  function searchMatches(query) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const terms = q.split(/\s+/);
    const res = [];
    for (const room of S.project.rooms) {
      for (const g of ROOM_TYPES[room.type].groups) {
        for (const it of groupItems(room, g)) {
          const hay = (it.name + ' ' + g.label + ' ' + room.label).toLowerCase();
          if (terms.every((t) => hay.includes(t))) {
            res.push({ room, group: g, item: it });
            if (res.length >= 80) return res;
          }
        }
      }
    }
    return res;
  }
  function renderSearchResults(query) {
    const box = $('#searchResults');
    if (!box) return;
    if (!query.trim()) {
      box.innerHTML = `<p class="search-hint">Type to find any repair item across every room, then tap to add it to your estimate.</p>`;
      return;
    }
    const res = searchMatches(query);
    if (!res.length) {
      box.innerHTML = `<p class="search-hint">No items match “${esc(query)}”.</p>`;
      return;
    }
    box.innerHTML = res
      .map((r, i) => {
        const key = selKey(r.room.instanceId, r.item.id);
        const on = S.project.sel[key]?.checked;
        return `<button class="search-res" data-i="${i}">
          <div class="sr-main">
            <span class="sr-name">${esc(r.item.name)}</span>
            <span class="sr-sub">${esc(r.room.label)} · ${esc(r.group.label)} · ${money2(r.item.cost)}/${esc(r.item.unit)}</span>
          </div>
          <span class="${on ? 'sr-on' : 'sr-add'}">${on ? svg('check', 'ic-sm', 3) : svg('plus', 'ic-sm')}</span>
        </button>`;
      })
      .join('');
    box.querySelectorAll('.search-res').forEach((b) => b.addEventListener('click', () => selectSearchResult(res[+b.dataset.i])));
  }
  function selectSearchResult(r) {
    S.activeRoomId = r.room.instanceId;
    S.expanded.add(grpKey(r.room.instanceId, r.group.key));
    const key = selKey(r.room.instanceId, r.item.id);
    const sel = (S.project.sel[key] = S.project.sel[key] || { checked: false, qty: '' });
    sel.checked = true;
    S.view = 'rooms';
    save();
    closeSearch();
    render();
    requestAnimationFrame(() => {
      const el = document.querySelector(`.item[data-item="${key}"]`);
      if (el) el.scrollIntoView({ block: 'center' });
      document.querySelector(`input[data-act="qty"][data-key="${key}"]`)?.focus({ preventScroll: true });
    });
  }

  // ---------------- sheets / modals / toast ----------------
  function openSheet(html, side) {
    const ov = $('#overlay');
    ov.className = 'overlay show' + (side === 'left' ? ' left' : '');
    $('#sheet').className = 'sheet' + (side === 'left' ? ' side' : '');
    $('#sheet').innerHTML = `<button class="sheet-close" data-act-close>${svg('close', 'ic')}</button>${html}`;
    $('#sheet').querySelector('[data-act-close]')?.addEventListener('click', closeSheet);
  }
  function closeSheet() {
    $('#overlay').className = 'overlay';
    $('#sheet').innerHTML = '';
  }
  function promptSheet(title, value, onOk) {
    openSheet(`<h3 class="sheet-title">${esc(title)}</h3>
      <input id="sheetInput" class="sheet-text" type="text" value="${esc(value)}"/>
      <div class="sheet-btns"><button class="ghost-btn" data-cancel>Cancel</button><button class="primary-btn" data-ok>Save</button></div>`);
    const inp = $('#sheetInput');
    setTimeout(() => { inp.focus(); inp.select(); }, 60);
    const ok = () => { const v = inp.value.trim(); closeSheet(); if (v) onOk(v); };
    $('#sheet').querySelector('[data-ok]').addEventListener('click', ok);
    $('#sheet').querySelector('[data-cancel]').addEventListener('click', closeSheet);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
  }
  function confirmSheet(title, msg, onOk) {
    openSheet(`<h3 class="sheet-title">${esc(title)}</h3><p class="sheet-sub">${esc(msg)}</p>
      <div class="sheet-btns"><button class="ghost-btn" data-cancel>Cancel</button><button class="primary-btn danger-btn" data-ok>Confirm</button></div>`);
    $('#sheet').querySelector('[data-ok]').addEventListener('click', () => { closeSheet(); onOk(); });
    $('#sheet').querySelector('[data-cancel]').addEventListener('click', closeSheet);
  }
  function formSheet(title, fields, onOk) {
    const body = fields
      .map((f) => `<label class="sheet-field"><span>${esc(f.label)}</span><input data-f="${f.k}" type="${f.type}" placeholder="${esc(f.placeholder || '')}" ${f.type === 'number' ? 'inputmode="decimal" step="any" min="0"' : ''}/></label>`)
      .join('');
    openSheet(`<h3 class="sheet-title">${esc(title)}</h3>${body}
      <div class="sheet-btns"><button class="ghost-btn" data-cancel>Cancel</button><button class="primary-btn" data-ok>Add</button></div>`);
    const sheet = $('#sheet');
    setTimeout(() => sheet.querySelector('input')?.focus(), 60);
    sheet.querySelector('[data-ok]').addEventListener('click', () => {
      const vals = {};
      sheet.querySelectorAll('[data-f]').forEach((i) => (vals[i.dataset.f] = i.value.trim()));
      closeSheet();
      onOk(vals);
    });
    sheet.querySelector('[data-cancel]').addEventListener('click', closeSheet);
  }
  let toastTimer;
  function toast(msg) {
    let el = $('#toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
    el.textContent = msg;
    el.className = 'show';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.className = ''), 2600);
  }

  // ---------------- boot ----------------
  // Synchronously set core project state so first paint never blocks on IndexedDB.
  function loadProjectCore(proj) {
    proj.sel = proj.sel || {};
    proj.noAction = proj.noAction || {};
    proj.deal = proj.deal || { purchase: '', arv: '', holding: '', other: '' };
    proj.photos = proj.photos || [];
    S.project = proj;
    S.activeRoomId = proj.rooms[0]?.instanceId || null;
    S.photoCache = {};
    Projects.setActiveId(proj.id);
  }

  // Load photo thumbnails in the background; refresh the photos view when ready.
  async function hydratePhotos() {
    const pid = S.project.id;
    try {
      const photos = await Photos.byProject(pid);
      if (S.project.id !== pid) return;
      photos.forEach((p) => (S.photoCache[p.id] = p.dataUrl));
      if (S.view === 'photos') render();
    } catch (e) {
      console.warn('photo hydrate failed', e);
    }
  }

  function boot() {
    Catalog.reload();
    const list = Projects.all();
    let proj = null;
    const activeId = Projects.getActiveId();
    if (activeId) proj = list.find((p) => p.id === activeId);
    if (!proj) proj = list[0];
    if (!proj) {
      proj = newProject('Sample Property');
      Projects.upsert(proj);
    }
    loadProjectCore(proj);
    render();
    hydratePhotos();

    document.body.addEventListener('click', onClick);
    document.body.addEventListener('input', onInput);
    $('#overlay').addEventListener('click', (e) => { if (e.target.id === 'overlay') closeSheet(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
    window.addEventListener('pagehide', () => save(true));
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
