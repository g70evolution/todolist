/* ToDo บ้าน – เว็บแอป (ขั้นที่ 4: ส่วนหลัก) */
(function () {
  'use strict';

  const VERSION = '0.5.0';
  const DAY_START_HOUR = 2; // ข้ามวันตอนตี 2
  const TABLES = ['Users', 'Tags', 'Tasks', 'Recurring', 'Projects', 'Subtasks', 'Reviews', 'Practices', 'PracticeLogs'];
  const PC = { 1: '#d1d5db', 2: '#facc15', 3: '#fb923c', 4: '#ef4444' };
  const PL = { 1: 'ทั่วไป', 2: 'ปานกลาง', 3: 'สำคัญ', 4: 'สำคัญมาก' };
  const TH_DAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  const TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const EMOJIS = ['👨', '👩', '🧑', '👴', '👵', '👦', '👧', '🧔', '👱‍♀️', '👱', '🐶', '🐱', '🦊', '🐼', '🐰', '🐻',
    '🌸', '🌻', '⭐', '🍀', '🚀', '⚽', '🎮', '🎧'];
  const ICON = {
    gear: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    today: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    tasks: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    projects: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    training: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    plus: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
  };

  // ---------- เก็บข้อมูลในเครื่อง ----------
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('ft_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ft_' + k, JSON.stringify(v)); } catch (e) { /* เต็ม */ } },
    del(k) { try { localStorage.removeItem('ft_' + k); } catch (e) { /* ignore */ } }
  };

  // ---------- การเชื่อมต่อ ----------
  const CFG = window.APP_CONFIG || {};
  const qs = new URLSearchParams(location.search);
  if (qs.get('api')) LS.set('api', qs.get('api'));
  if (qs.get('k')) LS.set('key', qs.get('k'));
  const cfgApi = /^https:\/\//.test(CFG.API_URL || '') ? CFG.API_URL.trim() : '';
  let API = qs.get('api') || LS.get('api', '') || cfgApi;
  let KEY = qs.get('k') || LS.get('key', '');

  // ---------- สถานะ ----------
  let db = LS.get('db', null) || {};
  TABLES.forEach(t => { if (!Array.isArray(db[t])) db[t] = []; });
  let queue = LS.get('queue', []);
  let lastSync = LS.get('lastSync', '');
  let me = LS.get('me', '');
  const ui = {
    view: 'today', tag: LS.get('tag', 'all'), who: LS.get('who', null) === 'all' ? 'A' : LS.get('who', null), whoOpen: false,
    tasksTab: 'all', histFilter: 'all', sync: queue.length ? 'saving' : (lastSync ? 'ok' : 'idle'), syncErr: ''
  };
  let form = null;

  // ---------- ตัวช่วย ----------
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const rows = t => db[t].filter(r => r.deleted !== '1');
  const byId = (t, id) => db[t].find(r => r.id === id);
  const splitList = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
  const prio = t => Number(t.priority) || 1;
  const users = () => rows('Users').sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0) || (a.created_at < b.created_at ? -1 : 1));
  const tags = () => rows('Tags').sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0) || (a.name < b.name ? -1 : 1));
  const isClosed = t => t.status === 'done' || t.status === 'skip';
  const userEmoji = id => { const u = byId('Users', id); return u && u.deleted !== '1' ? (u.emoji || '🙂') : (id === 'all' || !id ? '🏠' : '❔'); };
  const whoIcon = a => (!a || a === 'all') ? '🏠' : userEmoji(a);
  const tagNames = t => splitList(t.tags).map(id => { const g = byId('Tags', id); return g && g.deleted !== '1' ? g.name : null; }).filter(Boolean);

  // ---------- วันที่ (ปฏิทินไทย พ.ศ., ข้ามวันตอนตี 2) ----------
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const logicalDate = d => ymd(new Date(d.getTime() - DAY_START_HOUR * 3600e3));
  const today = () => logicalDate(new Date());
  const parseYmd = s => { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  const diffDays = (a, b) => Math.round((parseYmd(a) - parseYmd(b)) / 864e5);
  const doneDate = t => t.done_at ? logicalDate(new Date(t.done_at)) : '';
  function thDate(s, withYear) {
    const d = parseYmd(s);
    return TH_DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + TH_MONTHS[d.getMonth()] + (withYear === false ? '' : ' ' + (d.getFullYear() + 543));
  }
  function dueText(due) {
    const n = diffDays(due, today());
    if (n < 0) return 'เลยกำหนด ' + (-n) + ' วัน';
    if (n === 0) return 'วันนี้';
    if (n === 1) return 'พรุ่งนี้';
    return 'อีก ' + n + ' วัน';
  }
  function timeText(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '-';
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' น.';
  }
  function cmpOpen(a, b) {
    const da = a.due_date || '9999', dbb = b.due_date || '9999';
    return (prio(b) - prio(a)) || (da < dbb ? -1 : da > dbb ? 1 : 0) || (a.created_at < b.created_at ? -1 : 1);
  }
  // ---------- งานประจำ ----------
  const WD_ORDER = [1, 2, 3, 4, 5, 6, 0]; // จ.-อา.
  const WD_SHORT = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
  const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
  function monthDay(y, m, x) { // วันที่ x ของเดือน m (0-11) ถ้าเดือนสั้นใช้วันสุดท้าย
    const last = new Date(y, m + 1, 0).getDate();
    return ymd(new Date(y, m, Math.min(x, last)));
  }
  function wdSet(v) { return splitList(v).map(Number).filter(n => n >= 0 && n <= 6); }
  // วันแรกของงานประจำ (นับวันนี้ด้วย)
  function firstDue(type, val, from) {
    if (type === 'monthday') {
      const d = parseYmd(from), x = Number(val) || 1;
      const c = monthDay(d.getFullYear(), d.getMonth(), x);
      return c >= from ? c : monthDay(d.getFullYear(), d.getMonth() + 1, x);
    }
    if (type === 'weekdays') {
      const set = wdSet(val);
      for (let i = 0; i < 7; i++) { const c = addDays(from, i); if (set.includes(parseYmd(c).getDay())) return c; }
    }
    return from;
  }
  // รอบถัดไปหลังกดเสร็จ/ข้าม
  function nextDue(type, val, actionDate, prevDue) {
    if (type === 'days') return addDays(actionDate, Math.max(1, Number(val) || 1));
    const base = prevDue && prevDue > actionDate ? prevDue : actionDate;
    return firstDue(type, val, addDays(base, 1));
  }
  function ruleText(type, val) {
    if (type === 'days') { const n = Number(val) || 1; return n === 1 ? 'ทุกวัน' : 'ทุก ' + n + ' วัน'; }
    if (type === 'monthday') { const x = Number(val) || 1; return 'ทุกวันที่ ' + x + (x >= 29 ? ' (หรือวันสุดท้าย)' : ''); }
    if (type === 'weekdays') {
      const set = wdSet(val);
      if (set.length === 7) return 'ทุกวัน';
      return 'ทุก ' + WD_ORDER.filter(d => set.includes(d)).map(d => WD_SHORT[d] + '.').join(' ');
    }
    return '';
  }
  const recurOf = t => { const r = t && t.recur_id ? byId('Recurring', t.recur_id) : null; return r && r.deleted !== '1' ? r : null; };
  const openInstance = rid => rows('Tasks').find(x => x.recur_id === rid && !isClosed(x));

  function passFilter(t) {
    if (ui.tag !== 'all' && !splitList(t.tags).includes(ui.tag)) return false;
    const w = ui.who || me;
    const shared = !t.assignee || t.assignee === 'all';
    if (w === 'A') return true;            // ทุกงาน
    if (w === 'shared') return shared;      // งานส่วนรวม 🏠
    return shared || t.assignee === w;      // งานของคนนั้น + งานส่วนรวม
  }
  function filterName() {
    const w = ui.who || me;
    if (w === 'A') return 'ทุกงาน';
    if (w === 'shared') return 'งานส่วนรวม 🏠';
    return 'ของ ' + userEmoji(w) + ' + ส่วนรวม';
  }

  // ---------- บันทึก + ซิงก์ ----------
  function toCells(row) {
    const o = {};
    Object.keys(row).forEach(k => {
      const v = row[k];
      o[k] = v == null ? '' : Array.isArray(v) ? v.join(',') : v === true ? '1' : v === false ? '' : String(v);
    });
    return o;
  }
  let inflight = 0;
  function save(table, row) {
    const now = new Date().toISOString();
    const cells = toCells(row);
    const i = db[table].findIndex(r => r.id === row.id);
    const merged = Object.assign({}, i >= 0 ? db[table][i] : { created_at: now }, cells, { updated_at: now });
    if (i >= 0) db[table][i] = merged; else db[table].push(merged);
    let qi = -1;
    for (let k = queue.length - 1; k >= inflight; k--) {
      if (queue[k].table === table && queue[k].row.id === row.id) { qi = k; break; }
    }
    if (qi >= 0) Object.assign(queue[qi].row, cells); else queue.push({ table, row: cells });
    LS.set('db', db); LS.set('queue', queue);
    ui.sync = 'saving';
    render();
    scheduleSync(400);
  }
  const remove = (table, id) => save(table, { id, deleted: '1' });

  async function http(url, opt) {
    const c = new AbortController();
    const timer = setTimeout(() => c.abort(), 25000);
    try {
      const r = await fetch(url, Object.assign({ signal: c.signal, redirect: 'follow' }, opt || {}));
      return await r.json();
    } finally { clearTimeout(timer); }
  }

  function merge(data, full) {
    const pend = new Set(queue.map(q => q.table + '|' + q.row.id));
    TABLES.forEach(t => {
      const inc = (data && data[t]) || [];
      if (full) {
        const keep = db[t].filter(r => pend.has(t + '|' + r.id));
        const ids = new Set(keep.map(r => r.id));
        db[t] = inc.filter(r => !ids.has(r.id)).concat(keep);
      } else {
        const idx = new Map(db[t].map((r, i) => [r.id, i]));
        inc.forEach(r => {
          if (pend.has(t + '|' + r.id)) return;
          if (idx.has(r.id)) db[t][idx.get(r.id)] = r;
          else { idx.set(r.id, db[t].length); db[t].push(r); }
        });
      }
    });
    LS.set('db', db);
  }

  let syncing = false, syncAgain = false, syncTimer = null;
  function scheduleSync(ms) { clearTimeout(syncTimer); syncTimer = setTimeout(sync, ms || 0); }
  async function sync() {
    if (!API || !KEY) return;
    if (syncing) { syncAgain = true; return; }
    syncing = true;
    if (queue.length) { ui.sync = 'saving'; render(); }
    try {
      while (queue.length) {
        const batch = queue.slice(0, 40);
        inflight = batch.length;
        const res = await http(API, {
          method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ key: KEY, ops: batch.map(q => ({ op: 'upsert', table: q.table, row: q.row })) })
        });
        if (!res || !res.ok) throw new Error((res && res.error) || 'บันทึกไม่สำเร็จ');
        (res.results || []).forEach(r => { if (r && r.ok === false) console.warn('op failed', r); });
        queue.splice(0, batch.length);
        inflight = 0;
        LS.set('queue', queue);
      }
      const since = lastSync ? new Date(Date.parse(lastSync) - 15000).toISOString() : '';
      const r = await http(API + '?key=' + encodeURIComponent(KEY) + (since ? '&since=' + encodeURIComponent(since) : ''));
      if (!r || !r.ok) throw new Error((r && r.error) || 'โหลดข้อมูลไม่สำเร็จ');
      merge(r.data, !lastSync);
      lastSync = r.serverTime; LS.set('lastSync', lastSync);
      ui.sync = queue.length ? 'saving' : 'ok'; ui.syncErr = '';
    } catch (e) {
      inflight = 0;
      ui.sync = navigator.onLine === false || e.name === 'AbortError' || e instanceof TypeError ? 'offline' : 'error';
      ui.syncErr = e.message === 'unauthorized' ? 'รหัสลับไม่ถูกต้อง' : (e.message || String(e));
      scheduleSync(20000);
    } finally {
      syncing = false;
      render();
      if (syncAgain) { syncAgain = false; scheduleSync(50); }
    }
  }

  // ---------- ส่วนประกอบหน้าจอ ----------
  function syncPill() {
    const n = queue.length;
    const m = {
      idle: ['#9aa0a6', 'กำลังเชื่อมต่อ…'], saving: ['#facc15', 'กำลังบันทึก…'], ok: ['#4ade80', '✓ บันทึกแล้ว'],
      offline: ['#fb923c', 'ออฟไลน์'], error: ['#f87171', 'ส่งไม่สำเร็จ']
    }[ui.sync] || ['#9aa0a6', ''];
    const txt = (ui.sync === 'offline' || ui.sync === 'error') && n ? m[1] + ' · รอส่ง ' + n : m[1];
    return '<button class="pill" style="color:' + m[0] + '" data-a="syncNow" title="' + esc(ui.syncErr) + '">' + txt + '</button>';
  }

  function navBar() {
    const b = (v, label) => '<button class="' + (ui.view === v ? 'on' : '') + '" data-a="nav" data-v="' + v + '">' + ICON[v] + label + '</button>';
    return '<nav class="nav">' + b('today', 'วันนี้') + b('tasks', 'งาน') + b('projects', 'โปรเจค') + b('training', 'ฝึกฝน') +
      '<button class="plus" data-a="addTask" aria-label="เพิ่มงาน">' + ICON.plus + '</button></nav>';
  }

  function filterBar() {
    const chips = [['all', 'ทั้งหมด']].concat(tags().map(t => [t.id, '#' + t.name]))
      .map(([id, l]) => '<button class="chip ' + (ui.tag === id ? 'on' : '') + '" data-a="tag" data-id="' + esc(id) + '">' + esc(l) + '</button>').join('');
    const w = ui.who || me;
    const opts = users().map(u => [u.id, esc(u.emoji || '🙂'), 'งานของ ' + u.name + ' + ส่วนรวม'])
      .concat([['shared', '🏠', 'งานส่วนรวม'], ['A', 'A', 'ทุกงาน']]);
    const cur = opts.find(o => o[0] === w) || opts[0];
    const pop = ui.whoOpen ? '<div class="whopop">' + opts.map(o =>
      '<button class="whob ' + (o[0] === w ? 'on' : '') + (o[0] === 'A' ? ' letter' : '') + '" data-a="who" data-id="' + esc(o[0]) + '" aria-label="' + esc(o[2]) + '">' + o[1] + '</button>').join('') + '</div>' : '';
    return '<div class="filter"><div class="chips">' + chips + '</div>' +
      '<button class="whob on' + (cur[0] === 'A' ? ' letter' : '') + '" data-a="whoToggle" aria-label="ตัวกรองผู้รับผิดชอบ: ' + esc(cur[2]) + '">' + cur[1] + '</button>' + pop + '</div>';
  }

  function metaHtml(t, opts) {
    const parts = [];
    const td = today();
    if (opts && opts.late && t.due_date && t.due_date < td) parts.push('<span class="badge-late">เลยกำหนด ' + diffDays(td, t.due_date) + ' วัน</span>');
    if (t.recur_id) { const r = recurOf(t); parts.push('<span>↻' + (r ? ' ' + ruleText(r.rule_type, r.rule_value) : '') + '</span>'); }
    tagNames(t).forEach(n => parts.push('<span>#' + esc(n) + '</span>'));
    if (opts && opts.who) parts.push('<span>' + whoIcon(t.assignee) + '</span>');
    if (t.detail) parts.push('<span class="detail">' + esc(String(t.detail).replace(/\s+/g, ' ')) + '</span>');
    return parts.length ? '<div class="meta clamp">' + parts.join('') + '</div>' : '';
  }

  function taskRow(t) {
    return '<div class="task">' +
      '<button class="ring-btn" data-a="done" data-id="' + t.id + '" aria-label="ทำเสร็จ"><span class="ring" style="--c:' + PC[prio(t)] + '"></span></button>' +
      '<button class="body" data-a="edit" data-id="' + t.id + '"><div class="title">' + esc(t.title) + '</div>' + metaHtml(t, { late: true }) + '</button>' +
      '<span class="who">' + whoIcon(t.assignee) + '</span>' +
      '<button class="skip" data-a="skip" data-id="' + t.id + '">ข้าม</button></div>';
  }

  function closedMark(t) {
    return '<span class="mark" style="background:' + (t.status === 'done' ? '#22c55e' : '#6b7280') + '">' + (t.status === 'done' ? '✓' : '–') + '</span>';
  }

  function doneRow(t) {
    return '<button class="done-row" data-a="reopen" data-id="' + t.id + '">' + closedMark(t) +
      '<span class="t">' + esc(t.title) + '</span><span class="l">' + (t.status === 'done' ? 'สำเร็จ' : 'ข้าม') + ' โดย ' + userEmoji(t.done_by) + '</span></button>';
  }

  function openItem(t, right) {
    return '<button class="row" data-a="edit" data-id="' + t.id + '"><span class="ring sm" style="--c:' + PC[prio(t)] + '"></span>' +
      '<div class="main"><div class="title" style="font-size:15px">' + esc(t.title) + '</div>' + metaHtml(t, { who: true }) + '</div>' +
      (right ? '<span class="r">' + right + '</span>' : '') + '</button>';
  }

  function histItem(t) {
    return '<div class="row" style="padding:6px 8px 6px 14px">' + closedMark(t) +
      '<button class="main" data-a="edit" data-id="' + t.id + '" style="padding:4px 0"><div class="title strike" style="font-size:15px;color:#b4bac3">' + esc(t.title) + '</div>' +
      '<div class="meta"><span>' + (t.status === 'done' ? 'สำเร็จ' : 'ข้าม') + ' โดย ' + userEmoji(t.done_by) + ' · ' + timeText(t.done_at) + '</span>' +
      tagNames(t).map(n => '<span>#' + esc(n) + '</span>').join('') + '</div></button>' +
      '<button class="skip" data-a="reopenHist" data-id="' + t.id + '">คืนสถานะ</button></div>';
  }

  const group = (label, inner, color) => '<section class="list"><h2 class="sec"' + (color ? ' style="color:' + color + '"' : '') + '>' + label + '</h2>' + inner + '</section>';
  const emptyBox = txt => '<div class="empty">' + txt + '</div>';

  // ---------- หน้า: วันนี้ ----------
  function viewToday() {
    const td = today();
    const all = rows('Tasks');
    const open = all.filter(t => !isClosed(t) && (!t.due_date || t.due_date <= td));
    const vis = open.filter(passFilter).sort(cmpOpen);
    const doneToday = all.filter(t => isClosed(t) && doneDate(t) === td).filter(passFilter)
      .sort((a, b) => (a.done_at < b.done_at ? 1 : -1));
    const alerts = all.filter(t => !isClosed(t) && prio(t) === 4 && t.due_date && diffDays(t.due_date, td) <= 7)
      .sort((a, b) => (a.due_date < b.due_date ? -1 : 1));

    return '<main class="page">' +
      '<header class="hdr"><div><h1>' + thDate(td) + '</h1><div class="sub">ค้าง ' + vis.length + ' · สำเร็จ ' + doneToday.filter(t => t.status === 'done').length + '</div><div class="small">แสดง: ' + filterName() + '</div></div>' +
      '<div style="display:flex;align-items:center;gap:2px">' + syncPill() + '<button class="icon-btn" data-a="nav" data-v="settings" aria-label="ตั้งค่า">' + ICON.gear + '</button></div></header>' +
      (alerts.length ? '<section class="alert"><h3>⚠ งานสำคัญ (ระดับ 4) ภายใน 7 วัน</h3>' +
        alerts.map(t => '<button class="alert-row" data-a="edit" data-id="' + t.id + '"><span>' + esc(t.title) + '</span><span>' + dueText(t.due_date) + '</span></button>').join('') + '</section>' : '') +
      group('งานที่ต้องทำ', vis.length ? vis.map(taskRow).join('') : emptyBox(open.length ? 'ไม่มีงานตามตัวกรองนี้' : 'ไม่มีงานค้าง เยี่ยมมาก!')) +
      (doneToday.length ? '<section class="list" style="gap:2px"><h2 class="sec" style="margin-bottom:6px">เสร็จแล้ววันนี้ · แตะเพื่อเปลี่ยนสถานะกลับ</h2>' + doneToday.map(doneRow).join('') + '</section>' : '') +
      '</main>';
  }

  // ---------- หน้า: งาน ----------
  function viewTasks() {
    const td = today();
    const tabs = [['all', 'ทั้งหมด'], ['recur', 'งานประจำ'], ['upcoming', 'ล่วงหน้า'], ['history', 'ประวัติ']];
    const open = rows('Tasks').filter(t => !isClosed(t)).filter(passFilter).sort(cmpOpen);
    const byDue = (a, b) => (a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : cmpOpen(a, b));
    let body = '';

    if (ui.tasksTab === 'all') {
      const g = [
        ['เลยกำหนด', open.filter(t => t.due_date && t.due_date < td), '#facc15'],
        ['วันนี้', open.filter(t => t.due_date === td)],
        ['ไม่ระบุวัน', open.filter(t => !t.due_date)],
        ['ยังไม่ถึงกำหนด', open.filter(t => t.due_date > td).sort(byDue)]
      ];
      body = g.filter(x => x[1].length).map(([l, ts, c]) => group(l, ts.map(t => openItem(t, t.due_date && t.due_date !== td ? thDate(t.due_date, false) + '\n' + dueText(t.due_date) : '')).join(''), c)).join('') ||
        emptyBox('ไม่มีงานค้าง');
    } else if (ui.tasksTab === 'upcoming') {
      const up = open.filter(t => t.due_date > td).sort(byDue);
      const days = [...new Set(up.map(t => t.due_date))];
      body = days.map(d => group(thDate(d) + ' · ' + dueText(d), up.filter(t => t.due_date === d).map(t => openItem(t, '')).join(''))).join('') ||
        emptyBox('ยังไม่มีงานที่กำหนดวันล่วงหน้า');
    } else if (ui.tasksTab === 'history') {
      const chips = [['all', 'ทั้งหมด'], ['done', 'สำเร็จ'], ['skip', 'ข้าม']]
        .map(([k, l]) => '<button class="chip ' + (ui.histFilter === k ? 'on' : '') + '" data-a="histFilter" data-id="' + k + '">' + l + '</button>').join('');
      const closed = rows('Tasks').filter(isClosed).filter(passFilter)
        .filter(t => ui.histFilter === 'all' || t.status === ui.histFilter)
        .filter(t => t.done_at && doneDate(t) < td)
        .sort((a, b) => (a.done_at < b.done_at ? 1 : -1)).slice(0, 300);
      const days = [...new Set(closed.map(doneDate))];
      body = '<div style="display:flex;gap:6px">' + chips + '</div>' +
        (days.map(d => group(thDate(d), closed.filter(t => doneDate(t) === d).map(histItem).join(''))).join('') ||
          emptyBox('ยังไม่มีประวัติ (งานที่เสร็จวันนี้จะย้ายมาที่นี่หลังตี 2)'));
    } else {
      const recs = rows('Recurring').filter(passFilter)
        .sort((a, b) => (b.active === '1') - (a.active === '1') || prio(b) - prio(a) || (a.title < b.title ? -1 : 1));
      body = recs.length ? group('แตะเพื่อแก้ไข หยุดชั่วคราว หรือลบ', recs.map(r => {
        const inst = openInstance(r.id);
        const right = r.active !== '1' ? '<span style="color:#fb923c">หยุดชั่วคราว</span>'
          : inst ? (inst.due_date ? thDate(inst.due_date, false) + '\n' + dueText(inst.due_date) : 'รอบนี้') : '';
        return '<button class="row" data-a="editRecur" data-id="' + r.id + '"' + (r.active !== '1' ? ' style="opacity:.6"' : '') + '>' +
          '<span class="ring sm" style="--c:' + PC[prio(r)] + '"></span><div class="main"><div class="title" style="font-size:15px">' + esc(r.title) + '</div>' +
          '<div class="meta"><span>↻ ' + ruleText(r.rule_type, r.rule_value) + '</span>' + tagNames(r).map(n => '<span>#' + esc(n) + '</span>').join('') +
          '<span>' + whoIcon(r.assignee) + '</span></div></div><span class="r">' + right + '</span></button>';
      }).join('')) : emptyBox('ยังไม่มีงานประจำ กด "+ งานประจำ" ด้านบนเพื่อเพิ่ม');
    }

    return '<main class="page">' +
      '<header class="hdr" style="align-items:center"><div><h1>งาน</h1><div class="small">แสดง: ' + filterName() + '</div></div><div style="display:flex;align-items:center;gap:6px">' + syncPill() +
      '<button class="btn soft" data-a="addRecur">+ งานประจำ</button></div></header>' +
      '<div class="tabs" role="tablist">' + tabs.map(([k, l]) => '<button role="tab" class="' + (ui.tasksTab === k ? 'on' : '') + '" data-a="tasksTab" data-id="' + k + '">' + l + '</button>').join('') + '</div>' +
      body + '</main>';
  }

  function viewSoon(title, step) {
    return '<main class="page nofilter"><header class="hdr" style="align-items:center"><h1>' + title + '</h1>' + syncPill() + '</header>' +
      emptyBox('ส่วนนี้จะเปิดใช้ใน' + step + ' ค่ะ') + '</main>';
  }

  // ---------- หน้า: ตั้งค่า ----------
  function viewSettings() {
    return '<main class="page nofilter">' +
      '<div class="hdr" style="align-items:center;justify-content:flex-start"><button class="icon-btn" data-a="nav" data-v="today" aria-label="กลับ" style="color:var(--acc-text);margin-left:-12px">' + ICON.back + '</button><h1>ตั้งค่า</h1></div>' +
      '<section class="field"><div class="lb">เครื่องนี้คือใคร · แตะเพื่อสลับผู้ใช้</div><div class="group">' +
      users().map(u => '<div class="item"><button style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;text-align:left;min-height:44px" data-a="switchUser" data-id="' + esc(u.id) + '">' +
        '<span class="av">' + esc(u.emoji || '🙂') + '</span><span style="flex:1;min-width:0">' + esc(u.name) + '</span>' +
        (u.id === me ? '<span class="small" style="color:var(--ok)">✓ เครื่องนี้</span>' : '') + '</button>' +
        '<button class="skip" data-a="editUser" data-id="' + esc(u.id) + '">แก้ไข</button></div>').join('') +
      '<button class="item" data-a="editUser" style="color:var(--acc-text)">+ เพิ่มผู้ใช้</button></div></section>' +
      '<section class="field"><div class="lb">แท็ก · แตะเพื่อเปลี่ยนชื่อหรือลบ</div><div style="display:flex;gap:6px;flex-wrap:wrap">' +
      tags().map(t => '<button class="chip big" style="color:var(--text)" data-a="editTag" data-id="' + esc(t.id) + '">#' + esc(t.name) + '</button>').join('') +
      '<button class="chip big" style="border-style:dashed;color:var(--acc-text)" data-a="newTag">+ แท็กใหม่</button></div></section>' +
      '<section class="field"><div class="lb">ระบบ</div><div class="group">' +
      '<div class="item"><span style="flex:1">เวลาเริ่มวันใหม่</span><span class="sub">02:00 น.</span></div>' +
      '<div class="item"><span style="flex:1">สถานะ</span>' + syncPill() + '</div>' +
      (ui.syncErr ? '<div class="item"><span class="small" style="color:var(--bad)">' + esc(ui.syncErr) + '</span></div>' : '') +
      '<div class="item"><span style="flex:1">ซิงก์ล่าสุด</span><span class="sub">' + (lastSync ? timeText(lastSync) : '-') + '</span></div>' +
      '<button class="item" data-a="syncNow" style="color:var(--acc-text)">ซิงก์ตอนนี้</button>' +
      '<button class="item" data-a="reloadAll" style="color:var(--acc-text)">ล้างข้อมูลในเครื่องแล้วโหลดใหม่</button>' +
      '<button class="item" data-a="resetConn" style="color:var(--bad)">เปลี่ยนการเชื่อมต่อ (ลิงก์ / รหัสลับ)</button>' +
      '</div></section>' +
      '<div class="small" style="text-align:center">ToDo บ้าน v' + VERSION + '</div></main>';
  }

  // ---------- หน้า: เริ่มต้น ----------
  function viewSetup() {
    return '<div class="center"><h1>เชื่อมต่อระบบ</h1><div class="sub">ใส่ลิงก์ Web app ของ Apps Script และรหัสลับ (ทำครั้งเดียวต่อเครื่อง)</div>' +
      '<div class="field"><label for="c-api">ลิงก์ Web app (ลงท้าย /exec)</label><input id="c-api" class="inp" style="font-size:15px" value="' + esc(API) + '" autocomplete="off" autocapitalize="off"></div>' +
      '<div class="field"><label for="c-key">รหัสลับ</label><input id="c-key" class="inp" style="font-size:15px" value="' + esc(KEY) + '" autocomplete="off" autocapitalize="off"></div>' +
      '<button class="btn pri" data-a="saveConn">เชื่อมต่อ</button></div>';
  }

  function viewPickUser() {
    return '<div class="center"><h1>เครื่องนี้คือใคร?</h1><div class="sub">เลือกครั้งเดียว เปลี่ยนได้ภายหลังที่หน้าตั้งค่า</div>' +
      users().map(u => '<button class="pick" data-a="pickUser" data-id="' + esc(u.id) + '"><span class="av">' + esc(u.emoji || '🙂') + '</span>' + esc(u.name) + '</button>').join('') +
      '<button class="btn soft" data-a="editUser">+ เพิ่มผู้ใช้ใหม่</button></div>';
  }

  function viewLoading() {
    const err = ui.sync === 'error' || ui.sync === 'offline';
    return '<div class="center" style="text-align:center"><div class="sub">' + (err ? 'เชื่อมต่อไม่ได้: ' + esc(ui.syncErr) : 'กำลังโหลดข้อมูล…') + '</div>' +
      (err ? '<button class="btn" data-a="syncNow">ลองใหม่</button><button class="btn danger" data-a="resetConn">เปลี่ยนการเชื่อมต่อ</button>' : '') + '</div>';
  }

  // ---------- ฟอร์ม ----------
  function captureForm() {
    if (!form) return;
    const v = id => { const el = document.getElementById(id); return el ? el.value : undefined; };
    if (form.kind === 'task') {
      if (v('f-title') !== undefined) form.title = v('f-title');
      if (v('f-detail') !== undefined) form.detail = v('f-detail');
      if (v('f-due') !== undefined) form.due = v('f-due');
      if (v('f-rtype') !== undefined) form.rtype = v('f-rtype');
      if (v('f-mday') !== undefined) form.mday = Number(v('f-mday')) || 1;
    } else if (form.kind === 'user') {
      if (v('u-name') !== undefined) form.name = v('u-name');
      if (v('u-emoji') !== undefined && v('u-emoji').trim()) form.emoji = v('u-emoji').trim();
    }
  }

  function repeatRows(f) {
    const types = [['none', 'ไม่ทำซ้ำ'], ['days', 'ทุก n วัน'], ['monthday', 'ทุกเดือน (วันที่)'], ['weekdays', 'วันในสัปดาห์']];
    let h = '<div class="frow"><span class="flabel">ทำซ้ำ</span><label class="datebtn' + (f.rtype === 'none' ? ' empty' : '') + '">' +
      (f.rtype === 'none' ? 'ไม่ทำซ้ำ' : esc(ruleText(f.rtype, f.rtype === 'days' ? f.days : f.rtype === 'monthday' ? f.mday : f.wdays.join(',')))) +
      '<select id="f-rtype" aria-label="ทำซ้ำ">' + types.map(([k, l]) => '<option value="' + k + '"' + (f.rtype === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label></div>';
    if (f.rtype === 'days') {
      h += '<div class="frow"><span class="flabel">ทุกกี่วัน</span><div class="stepper"><button data-a="fDays" data-id="-1" aria-label="ลด">−</button><strong>' + f.days +
        '</strong><button data-a="fDays" data-id="1" aria-label="เพิ่ม">+</button></div><span class="small" style="flex:1">วัน นับจากวันที่ทำ/ข้าม</span></div>';
    } else if (f.rtype === 'monthday') {
      let opts = '';
      for (let i = 1; i <= 31; i++) opts += '<option value="' + i + '"' + (f.mday === i ? ' selected' : '') + '>' + i + '</option>';
      h += '<div class="frow"><span class="flabel">วันที่</span><label class="datebtn">วันที่ ' + f.mday + ' ของทุกเดือน<select id="f-mday" aria-label="วันที่ของเดือน">' + opts + '</select></label></div>';
    } else if (f.rtype === 'weekdays') {
      h += '<div class="frow"><div class="wdays">' + WD_ORDER.map(d => '<button class="' + (f.wdays.includes(d) ? 'on' : '') + '" data-a="fWday" data-id="' + d + '">' + WD_SHORT[d] + '</button>').join('') + '</div></div>';
    }
    if (f.rtype !== 'none' && f.recurId) {
      h += '<div class="frow"><span class="flabel">สถานะ</span><button class="wopt' + (f.active ? ' on' : '') + '" style="flex:1" data-a="fActive">' +
        (f.active ? '▶ ใช้งานอยู่ (แตะเพื่อหยุด)' : '⏸ หยุดชั่วคราว (แตะเพื่อใช้ต่อ)') + '</button></div>';
    }
    return h;
  }

  function sheetTask() {
    const f = form;
    const rec = f.rtype !== 'none';
    const assignees = users().map(u => [u.id, (u.emoji || '🙂') + ' ' + u.name]).concat([['all', '🏠 ทุกคน']]);
    let statusBlock = '';
    if (f.id && (f.status === 'done' || f.status === 'skip')) {
      const t = byId('Tasks', f.id);
      statusBlock = '<div class="row" style="justify-content:space-between"><span class="sub">สถานะ: ' + (f.status === 'done' ? 'สำเร็จ' : 'ข้าม') +
        (t ? ' โดย ' + userEmoji(t.done_by) : '') + '</span><button class="btn soft" data-a="fReopen">เปลี่ยนเป็นยังไม่เสร็จ</button></div>';
    }
    return '<div class="sheet-top"><button class="btn ghost" data-a="closeSheet">ยกเลิก</button><strong>' + (f.id || f.recurId ? 'แก้ไข' : 'เพิ่ม') + (f.rtype !== 'none' ? 'งานประจำ' : 'งาน') + '</strong>' +
      '<button class="btn pri" style="height:38px" data-a="saveTask">บันทึก</button></div>' +
      '<div class="form">' + statusBlock +
      (f.templateOnly ? '<div class="small">งานประจำนี้หยุดชั่วคราวอยู่ จึงยังไม่มีรอบที่ต้องทำ</div>' : '') +
      '<div class="field"><label for="f-title">ชื่องาน</label><input id="f-title" class="inp" value="' + esc(f.title) + '" autocomplete="off" enterkeyhint="done"></div>' +
      '<div class="fbox">' +
      '<div class="frow"><span class="flabel">ความสำคัญ</span><div class="pbar" role="radiogroup" aria-label="ความสำคัญ">' +
      [1, 2, 3, 4].map(p => '<button role="radio" aria-checked="' + (f.priority === p) + '" aria-label="ระดับ ' + p + ' ' + PL[p] + '" data-a="fPrio" data-id="' + p + '" style="background:' + (p <= f.priority ? PC[p] : '#2a2e37') + '"></button>').join('') +
      '</div><span class="plevel" style="color:' + PC[f.priority] + '">' + PL[f.priority] + '</span></div>' +
      '<div class="frow"><span class="flabel">' + (rec ? 'ครั้งถัดไป' : 'วันที่กำหนด') + '</span><label class="datebtn' + (f.due ? '' : ' empty') + '">' + (f.due ? thDate(f.due) : (rec ? 'อัตโนมัติ' : 'ไม่ระบุ')) +
      '<input id="f-due" type="date" value="' + esc(f.due || '') + '" aria-label="วันที่กำหนด"></label>' +
      (f.due ? '<button class="clr" data-a="fNoDue" aria-label="ไม่ระบุวัน">✕</button>' : '') + '</div>' +
      '<div class="frow"><span class="flabel">ผู้รับผิดชอบ</span><div class="grid" style="flex:1;grid-template-columns:repeat(' + Math.min(3, assignees.length) + ',minmax(0,1fr));gap:6px">' +
      assignees.map(([id, l]) => '<button class="wopt ' + (f.assignee === id ? 'on' : '') + '" data-a="fWho" data-id="' + esc(id) + '">' + esc(l) + '</button>').join('') + '</div></div>' +
      repeatRows(f) +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
      tags().map(t => '<button class="chip big ' + (f.tags.includes(t.id) ? 'on' : '') + '" data-a="fTag" data-id="' + esc(t.id) + '">#' + esc(t.name) + '</button>').join('') +
      '<button class="chip big" style="border-style:dashed;color:var(--acc-text)" data-a="fNewTag">+ แท็กใหม่</button></div>' +
      '<div class="field"><label for="f-detail">รายละเอียดเพิ่มเติม</label><textarea id="f-detail" class="inp" rows="4">' + esc(f.detail) + '</textarea></div>' +
      (f.recurId ? '<button class="btn danger" data-a="delRecur">ลบงานประจำนี้ (ประวัติเดิมยังอยู่)</button>'
        : f.id ? '<button class="btn danger" data-a="delTask">ลบงานนี้ (ใช้เมื่อสร้างผิด)</button>' : '') +
      '</div>';
  }

  function sheetUser() {
    const f = form;
    return '<div class="sheet-top"><button class="btn ghost" data-a="closeSheet">ยกเลิก</button><strong>' + (f.id ? 'แก้ไขผู้ใช้' : 'เพิ่มผู้ใช้') + '</strong>' +
      '<button class="btn pri" style="height:38px" data-a="saveUser">บันทึก</button></div>' +
      '<div class="form"><div style="display:flex;justify-content:center"><span class="av" style="width:84px;height:84px;font-size:48px">' + esc(f.emoji) + '</span></div>' +
      '<div class="field"><label for="u-name">ชื่อ</label><input id="u-name" class="inp" value="' + esc(f.name) + '" autocomplete="off"></div>' +
      '<div class="field"><div class="lb">เลือกอีโมจิ</div><div class="emojis">' +
      EMOJIS.map(e => '<button class="' + (f.emoji === e ? 'on' : '') + '" data-a="uEmoji" data-id="' + e + '">' + e + '</button>').join('') + '</div></div>' +
      '<div class="field"><label for="u-emoji">หรือพิมพ์อีโมจิเอง</label><input id="u-emoji" class="inp" maxlength="8" placeholder="เช่น 🦄" autocomplete="off"></div></div>';
  }

  function renderSheet() {
    if (!form) return;
    const y = document.getElementById('sheet').scrollTop;
    $sheet.innerHTML = form.kind === 'task' ? sheetTask() : sheetUser();
    $sheet.scrollTop = y;
  }
  function openSheet(f) {
    form = f;
    renderSheet();
    $sheet.hidden = false; $sheet.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    if (f.kind === 'task' && !f.id) { const i = document.getElementById('f-title'); if (i) i.focus(); }
  }
  function closeSheet() {
    form = null; $sheet.hidden = true; $sheet.innerHTML = ''; document.body.style.overflow = '';
    render();
  }
  function openTaskForm(id, preset) {
    const t = id ? byId('Tasks', id) : null;
    const r = t ? recurOf(t) : (preset && preset.recurId ? byId('Recurring', preset.recurId) : null);
    const src = t || r;
    const f = {
      kind: 'task', id: t ? t.id : null, recurId: r ? r.id : null, templateOnly: !t && !!r,
      title: src ? src.title : '', detail: src ? src.detail : '',
      priority: src ? prio(src) : 1, due: t ? (t.due_date || '') : '', assignee: src ? (src.assignee || 'all') : 'all',
      tags: src ? splitList(src.tags) : (ui.tag !== 'all' ? [ui.tag] : []), status: t ? (t.status || 'open') : 'open',
      rtype: r ? r.rule_type : 'none', days: 7, mday: Number(parseYmd(today()).getDate()), wdays: [parseYmd(today()).getDay()],
      active: r ? r.active === '1' : true
    };
    if (r) {
      if (r.rule_type === 'days') f.days = Number(r.rule_value) || 1;
      if (r.rule_type === 'monthday') f.mday = Number(r.rule_value) || 1;
      if (r.rule_type === 'weekdays') f.wdays = wdSet(r.rule_value);
    }
    if (preset && preset.rtype) f.rtype = preset.rtype;
    openSheet(f);
  }
  function openUserForm(id) {
    const u = id ? byId('Users', id) : null;
    openSheet({ kind: 'user', id: u ? u.id : null, name: u ? u.name : '', emoji: u ? (u.emoji || '🙂') : '🧑' });
  }

  function addTag(after) {
    const name = (prompt('ชื่อแท็กใหม่ (ไม่ต้องใส่ #)') || '').trim().replace(/^#/, '');
    if (!name) return;
    const exist = tags().find(t => t.name === name);
    const id = exist ? exist.id : uid();
    if (!exist) save('Tags', { id, name, sort: String(tags().length + 1) });
    if (after) after(id);
  }

  function makeInstance(r, due) {
    save('Tasks', {
      id: r.id + '_' + due, title: r.title, detail: r.detail, priority: r.priority, assignee: r.assignee, tags: r.tags,
      due_date: due, recur_id: r.id, status: 'open', done_by: '', done_at: '', deleted: '', created_by: me
    });
  }
  function setStatus(id, st) {
    const t = byId('Tasks', id);
    save('Tasks', {
      id, status: st,
      done_by: st === 'open' ? '' : me,
      done_at: st === 'open' ? '' : new Date().toISOString()
    });
    const r = recurOf(t);
    if (!r) return;
    if (st === 'open') {
      // คืนสถานะ: ลบรอบถัดไปที่สร้างอัตโนมัติ
      rows('Tasks').filter(x => x.recur_id === r.id && x.id !== id && !isClosed(x)).forEach(x => remove('Tasks', x.id));
    } else if (r.active === '1' && !rows('Tasks').some(x => x.recur_id === r.id && x.id !== id && !isClosed(x))) {
      makeInstance(r, nextDue(r.rule_type, r.rule_value, today(), t.due_date));
    }
  }

  // ---------- การกดปุ่ม ----------
  const actions = {
    nav: d => { ui.view = d.v; window.scrollTo(0, 0); render(); },
    addTask: () => openTaskForm(null),
    edit: d => openTaskForm(d.id),
    done: d => setStatus(d.id, 'done'),
    skip: d => setStatus(d.id, 'skip'),
    reopen: d => setStatus(d.id, 'open'),
    reopenHist: d => { const t = byId('Tasks', d.id); if (t && confirm('คืนสถานะ "' + t.title + '" เป็นยังไม่เสร็จ?')) setStatus(d.id, 'open'); },
    tag: d => { ui.tag = d.id; LS.set('tag', ui.tag); render(); },
    who: d => { ui.who = d.id === me ? null : d.id; ui.whoOpen = false; LS.set('who', ui.who); render(); },
    whoToggle: () => { ui.whoOpen = !ui.whoOpen; render(); },
    tasksTab: d => { ui.tasksTab = d.id; render(); },
    histFilter: d => { ui.histFilter = d.id; render(); },
    syncNow: () => { ui.syncErr = ''; scheduleSync(0); },

    // ฟอร์มงาน
    closeSheet: () => closeSheet(),
    fPrio: d => { captureForm(); form.priority = Number(d.id); renderSheet(); },
    fWho: d => { captureForm(); form.assignee = d.id; renderSheet(); },
    fTag: d => { captureForm(); form.tags = form.tags.includes(d.id) ? form.tags.filter(x => x !== d.id) : form.tags.concat(d.id); renderSheet(); },
    fNewTag: () => { captureForm(); addTag(id => { if (form && !form.tags.includes(id)) form.tags.push(id); renderSheet(); }); },
    fNoDue: () => { captureForm(); form.due = ''; renderSheet(); },
    fReopen: () => { captureForm(); form.status = 'open'; setStatus(form.id, 'open'); renderSheet(); },
    saveTask: () => {
      captureForm();
      const title = (form.title || '').trim();
      if (!title) { alert('กรุณาใส่ชื่องาน'); return; }
      const f = form;
      const common = { title, detail: (f.detail || '').trim(), priority: f.priority, assignee: f.assignee, tags: f.tags };
      if (f.rtype === 'weekdays' && !f.wdays.length) { alert('กรุณาเลือกวันอย่างน้อย 1 วัน'); return; }
      closeSheet();
      if (f.rtype !== 'none') {
        const val = f.rtype === 'days' ? f.days : f.rtype === 'monthday' ? f.mday : f.wdays.slice().sort().join(',');
        const rid = f.recurId || uid();
        const tpl = Object.assign({ id: rid, rule_type: f.rtype, rule_value: val, active: f.active ? '1' : '' }, common);
        if (!f.recurId) tpl.created_by = me;
        save('Recurring', tpl);
        const r = byId('Recurring', rid);
        const due = f.due || firstDue(f.rtype, val, today());
        if (f.id) save('Tasks', Object.assign({ id: f.id, due_date: due, recur_id: rid }, common));
        else if (f.active && !openInstance(rid)) makeInstance(r, due);
      } else {
        if (f.recurId) remove('Recurring', f.recurId);
        if (f.id) save('Tasks', Object.assign({ id: f.id, due_date: f.due || '', recur_id: '' }, common));
        else if (!f.templateOnly) save('Tasks', Object.assign({ id: uid(), due_date: f.due || '', status: 'open', created_by: me }, common));
      }
    },
    fDays: d => { captureForm(); form.days = Math.min(365, Math.max(1, form.days + Number(d.id))); renderSheet(); },
    fWday: d => { captureForm(); const n = Number(d.id); form.wdays = form.wdays.includes(n) ? form.wdays.filter(x => x !== n) : form.wdays.concat(n); renderSheet(); },
    fActive: () => { captureForm(); form.active = !form.active; renderSheet(); },
    addRecur: () => openTaskForm(null, { rtype: 'days' }),
    editRecur: d => { const inst = openInstance(d.id); if (inst) openTaskForm(inst.id); else openTaskForm(null, { recurId: d.id }); },
    delRecur: () => {
      if (!confirm('ลบงานประจำนี้? จะไม่สร้างรอบใหม่อีก (ประวัติที่ทำไปแล้วยังอยู่)')) return;
      const f = form; closeSheet();
      remove('Recurring', f.recurId);
      rows('Tasks').filter(x => x.recur_id === f.recurId && !isClosed(x)).forEach(x => remove('Tasks', x.id));
    },
    delTask: () => { if (confirm('ลบงานนี้ถาวร? (ถ้าแค่ไม่ทำแล้ว ให้กด "ข้าม" แทน)')) { const id = form.id; closeSheet(); remove('Tasks', id); } },

    // ผู้ใช้
    pickUser: d => { me = d.id; LS.set('me', me); ui.who = null; LS.set('who', null); render(); },
    switchUser: d => {
      if (d.id === me) return;
      const u = byId('Users', d.id);
      if (u && confirm('สลับเครื่องนี้เป็น ' + (u.emoji || '') + ' ' + u.name + '?')) { me = d.id; LS.set('me', me); ui.who = null; LS.set('who', null); render(); }
    },
    editUser: d => openUserForm(d.id || null),
    uEmoji: d => { captureForm(); form.emoji = d.id; renderSheet(); },
    saveUser: () => {
      captureForm();
      const name = (form.name || '').trim();
      if (!name) { alert('กรุณาใส่ชื่อ'); return; }
      const row = { id: form.id || uid(), name, emoji: form.emoji };
      if (!form.id) row.sort = String(users().length + 1);
      const first = !me;
      closeSheet();
      save('Users', row);
      if (first) { me = row.id; LS.set('me', me); render(); }
    },

    // แท็ก
    newTag: () => addTag(),
    editTag: d => {
      const t = byId('Tags', d.id);
      if (!t) return;
      const name = prompt('เปลี่ยนชื่อแท็ก (ลบข้อความทั้งหมดเพื่อลบแท็ก)', t.name);
      if (name === null) return;
      const n = name.trim().replace(/^#/, '');
      if (!n) { if (confirm('ลบแท็ก #' + t.name + '? (งานเดิมจะไม่ถูกลบ)')) { remove('Tags', t.id); if (ui.tag === t.id) { ui.tag = 'all'; LS.set('tag', 'all'); } } }
      else if (n !== t.name) save('Tags', { id: t.id, name: n });
    },

    // ระบบ
    saveConn: () => {
      const a = document.getElementById('c-api').value.trim(), k = document.getElementById('c-key').value.trim();
      if (!/^https:\/\/script\.google\.com\/.+\/exec/.test(a)) { alert('ลิงก์ต้องขึ้นต้น https://script.google.com/ และลงท้าย /exec'); return; }
      if (!k) { alert('กรุณาใส่รหัสลับ'); return; }
      API = a; KEY = k; LS.set('api', a); LS.set('key', k);
      lastSync = ''; LS.set('lastSync', '');
      ui.sync = 'idle'; render(); scheduleSync(0);
    },
    resetConn: () => {
      if (!confirm('ล้างลิงก์และรหัสลับในเครื่องนี้?')) return;
      LS.del('api'); LS.del('key'); API = cfgApi; KEY = ''; render();
    },
    reloadAll: () => {
      if (queue.length && !confirm('ยังมีข้อมูลที่รอส่ง ' + queue.length + ' รายการ ถ้าล้างตอนนี้ข้อมูลนั้นจะหาย ต้องการต่อไหม?')) return;
      queue = []; LS.set('queue', queue);
      TABLES.forEach(t => { db[t] = []; }); LS.set('db', db);
      lastSync = ''; LS.set('lastSync', '');
      ui.sync = 'idle'; render(); scheduleSync(0);
    }
  };

  document.addEventListener('click', e => {
    if (ui.whoOpen && !e.target.closest('.whopop, [data-a="whoToggle"]')) {
      ui.whoOpen = false;
      if (!e.target.closest('[data-a]')) { render(); return; }
    }
    const el = e.target.closest('[data-a]');
    if (!el) return;
    const fn = actions[el.dataset.a];
    if (fn) { e.preventDefault(); fn(el.dataset, el); }
  });
  document.addEventListener('click', e => {
    if (e.target.id === 'f-due' && e.target.showPicker) { try { e.target.showPicker(); } catch (err) { /* iOS เปิดเอง */ } }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'f-due' || e.target.id === 'f-rtype' || e.target.id === 'f-mday') { captureForm(); renderSheet(); }
  });

  // ---------- วาดหน้าจอ ----------
  const $app = document.getElementById('app');
  const $sheet = document.getElementById('sheet');
  function render() {
    if (!API || !KEY) { $app.innerHTML = viewSetup(); return; }
    if (!me || !byId('Users', me) || byId('Users', me).deleted === '1') {
      $app.innerHTML = users().length ? viewPickUser() : viewLoading();
      return;
    }
    let html;
    switch (ui.view) {
      case 'tasks': html = viewTasks(); break;
      case 'projects': html = viewSoon('โปรเจค', 'ขั้นที่ 6'); break;
      case 'training': html = viewSoon('ฝึกฝน', 'ขั้นที่ 7'); break;
      case 'settings': html = viewSettings(); break;
      default: html = viewToday();
    }
    const withFilter = ui.view === 'today' || ui.view === 'tasks';
    $app.innerHTML = html + (withFilter ? filterBar() : '') + navBar();
  }

  // ---------- เริ่มทำงาน ----------
  let shownDay = today();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); scheduleSync(0); } });
  window.addEventListener('online', () => scheduleSync(0));
  setInterval(() => {
    if (document.hidden) return;
    if (today() !== shownDay) { shownDay = today(); if (!form) render(); }
  }, 30000);
  setInterval(() => { if (!document.hidden && !syncing) scheduleSync(0); }, 60000);

  window.__ft = { get db() { return db; }, get queue() { return queue; }, sync, firstDue, nextDue, ruleText, version: VERSION }; // ไว้ดูตอนแก้ปัญหา
  render();
  scheduleSync(0);
})();
