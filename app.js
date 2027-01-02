/* ToDo บ้าน – เว็บแอป (ขั้นที่ 4: ส่วนหลัก) */
(function () {
  'use strict';

  const VERSION = '1.0.0';
  const DAY_START_HOUR = 2; // ข้ามวันตอนตี 2
  const TABLES = ['Users', 'Tags', 'Tasks', 'Recurring', 'Projects', 'Subtasks', 'Reviews', 'Practices', 'PracticeLogs', 'Exercises', 'WkPrograms', 'WkLogs', 'WkSessions'];
  const PC = { 1: '#e5d8d1', 2: '#facc15', 3: '#fb923c', 4: '#ef4444' };
  const PL = { 1: 'ทั่วไป', 2: 'ปานกลาง', 3: 'สำคัญ', 4: 'สำคัญมาก' };
  const TH_DAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  const TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const EMOJIS = ['👨', '👩', '🧑', '👴', '👵', '👦', '👧', '🧔', '👱‍♀️', '👱', '🐶', '🐱', '🦊', '🐼', '🐰', '🐻',
    '🌸', '🌻', '⭐', '🍀', '🚀', '⚽', '🎮', '🎧'];
  const ICON = {
    gear: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    reset: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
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
    tasksTab: 'all', histFilter: 'all', trainTab: LS.get('trainTab', 'prac'), wkAdj: {}, wkWeight: {}, rest: 0, wkTimer: LS.get('wkTimer', null), sync: queue.length ? 'saving' : (lastSync ? 'ok' : 'idle'), syncErr: ''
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
        // รายการที่สคริปต์บันทึกไม่ได้ เก็บไว้ในเครื่องก่อน ไม่ทิ้ง (ลองใหม่ได้ 20 ครั้ง)
        const keepOps = [];
        let firstErr = '';
        (res.results || []).forEach((r, i) => {
          if (r && r.ok === false && batch[i]) {
            console.warn('op failed', r);
            firstErr = firstErr || (r.error || '');
            batch[i].fails = (batch[i].fails || 0) + 1;
            if (batch[i].fails < 20) keepOps.push(batch[i]);
          }
        });
        ui.serverVersion = res.version || 'เก่ากว่า 0.9.3';
        queue.splice(0, batch.length);
        if (keepOps.length) {
          queue.push(...keepOps); inflight = 0; LS.set('queue', queue);
          throw new Error(/unknown table/.test(firstErr)
            ? 'ต้องอัปเดต Apps Script (Code.gs) ก่อน · ข้อมูลยังเก็บรอไว้ในเครื่อง'
            : 'สคริปต์บันทึกไม่ได้: ' + firstErr + ' · ข้อมูลยังเก็บรอไว้ในเครื่อง');
        }
        inflight = 0;
        LS.set('queue', queue);
      }
      const since = lastSync ? new Date(Date.parse(lastSync) - 15000).toISOString() : '';
      const r = await http(API + '?key=' + encodeURIComponent(KEY) + (since ? '&since=' + encodeURIComponent(since) : ''));
      if (!r || !r.ok) throw new Error((r && r.error) || 'โหลดข้อมูลไม่สำเร็จ');
      ui.serverVersion = r.version || 'เก่ากว่า 0.9.3';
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
      idle: ['#b2a59d', 'กำลังเชื่อมต่อ…'], saving: ['#facc15', 'กำลังบันทึก…'], ok: ['#4ade80', '✓ บันทึกแล้ว'],
      offline: ['#fb923c', 'ออฟไลน์'], error: ['#f87171', 'ส่งไม่สำเร็จ']
    }[ui.sync] || ['#b2a59d', ''];
    const txt = (ui.sync === 'offline' || ui.sync === 'error') && n ? m[1] + ' · รอส่ง ' + n : m[1];
    return '<button class="pill" style="color:' + m[0] + '" data-a="syncNow" title="' + esc(ui.syncErr) + '">' + txt + '</button>';
  }

  // ปุ่ม + เพิ่มสิ่งของหน้าที่อยู่
  function plusTarget() {
    const v = ui.view;
    if (v === 'projects') return ['addProject', 'เพิ่มโปรเจค'];
    if (v === 'project') return ['plusSub', 'เพิ่มงานย่อย'];
    if (v === 'training') return ui.trainTab === 'wk' ? ['wkAddProg', 'เพิ่มโปรแกรมออกกำลัง'] : ['addPrac', 'เพิ่มฝึกฝน'];
    if (/^wk/.test(v)) return ['wkAddProg', 'เพิ่มโปรแกรมออกกำลัง'];
    return ['addTask', 'เพิ่มงาน'];
  }
  const plusLabel = () => plusTarget()[1];

  function navBar() {
    const b = (v, label) => '<button class="' + (ui.view === v || (v === 'projects' && ui.view === 'project') || (v === 'training' && /^wk/.test(ui.view)) ? 'on' : '') + '" data-a="nav" data-v="' + v + '">' + ICON[v] + label + '</button>';
    return '<nav class="nav">' + b('today', 'วันนี้') + b('tasks', 'งาน') + b('projects', 'โปรเจค') + b('training', 'ฝึกฝน') +
      '<button class="plus" data-a="plus" aria-label="' + plusLabel() + '">' + ICON.plus + '</button></nav>';
  }

  function filterBar(noTags) {
    const chips = noTags ? '' : [['all', 'ทั้งหมด']].concat(tags().map(t => [t.id, '#' + t.name]))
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
    return t.status === 'done' ? '<span class="ring sm fill" style="--c:' + PC[prio(t)] + '"></span>' : '<span class="ring sm skipmark" style="--c:#7a6b60"></span>';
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
      '<button class="main" data-a="edit" data-id="' + t.id + '" style="padding:4px 0"><div class="title strike" style="font-size:15px;color:#c9bbb3">' + esc(t.title) + '</div>' +
      '<div class="meta"><span>' + (t.status === 'done' ? 'สำเร็จ' : 'ข้าม') + ' โดย ' + userEmoji(t.done_by) + ' · ' + timeText(t.done_at) + '</span>' +
      tagNames(t).map(n => '<span>#' + esc(n) + '</span>').join('') + '</div></button>' +
      '<button class="skip" data-a="reopenHist" data-id="' + t.id + '">คืนสถานะ</button></div>';
  }

  const group = (label, inner, color) => '<section class="list"><h2 class="sec"' + (color ? ' style="color:' + color + '"' : '') + '>' + label + '</h2>' + inner + '</section>';
  const emptyBox = txt => '<div class="empty">' + txt + '</div>';

  // ---------- หน้า: วันนี้ ----------
  // ---------- หัวหน้าวันนี้ + น้องแมว ----------
  const CAT_W = [124, 122, 104, 92];
  function todayWorkUnits() {
    // การ์ดออกกำลังแต่ละโปรแกรมนับเป็น 1 งาน (ครบทุกเซ็ต = เสร็จ)
    const w = ui.who || me;
    if (!(w === me || w === 'A') || !wkPrograms().length) return { total: 0, done: 0 };
    const td = today(), st = dayStats(td);
    const pids = [...new Set(st.plan.map(it => it.pid))];
    let done = 0;
    pids.forEach(pid => { const ps = progStats(st.plan, pid, td); if (st.ended || ps.done >= ps.total) done++; });
    return { total: pids.length, done };
  }
  function catHeader(td, openN, doneN) {
    const wk = todayWorkUnits();
    const total = openN + doneN + wk.total, done = doneN + wk.done;
    const pct = total ? Math.round(done / total * 100) : 0;
    const stage = !total ? 0 : done >= total ? 3 : pct >= 50 ? 2 : done > 0 ? 1 : 0;
    const changed = ui.catStage !== undefined && ui.catStage !== stage;
    const up = changed && stage > ui.catStage;
    ui.catStage = stage;
    const sync = ui.sync === 'ok' ? '<button class="syncok" data-a="syncNow" aria-label="บันทึกแล้ว">✓</button>' : syncPill();
    return '<header class="cathead">' +
      '<div class="ttl"><div class="logo">ToDoToday</div><div class="date">' + thDate(td) + '</div></div>' +
      '<button class="catbtn s' + stage + (changed ? (up && stage === 3 ? ' yay' : ' pop') : '') + '" data-a="catTap" style="width:' + CAT_W[stage] + 'px" aria-label="น้องแมว">' +
      '<img src="cat/' + stage + '.png" alt="" draggable="false"></button>' +
      '<div class="tools">' + sync + '<button class="icon-btn" data-a="nav" data-v="settings" aria-label="ตั้งค่า">' + ICON.gear + '</button></div></header>' +
      '<div class="prog">' + (total
        ? '<span class="pnum"><b>' + done + '</b>/' + total + '</span><div class="pbar"><i style="width:' + pct + '%"></i></div><span class="ppaw' + (stage === 3 ? ' full' : '') + '"></span>'
        : '<span class="pfree">วันนี้ว่าง พักผ่อนได้เลย</span><span class="ppaw"></span>') + '</div>';
  }
  function viewToday() {
    const td = today();
    const all = rows('Tasks');
    const open = all.filter(t => !isClosed(t) && (!t.due_date || t.due_date <= td));
    const vis = open.filter(passFilter).sort(cmpOpen);
    const doneToday = all.filter(t => isClosed(t) && doneDate(t) === td).filter(passFilter)
      .sort((a, b) => (a.done_at < b.done_at ? 1 : -1));
    const alerts = all.filter(t => !isClosed(t) && prio(t) === 4 && t.due_date && diffDays(t.due_date, td) <= 7)
      .sort((a, b) => (a.due_date < b.due_date ? -1 : 1));
    const palerts = projAlerts().sort((a, b) => (a.deadline < b.deadline ? -1 : 1));

    return '<main class="page">' +
      catHeader(td, vis.length, doneToday.filter(t => t.status === 'done').length) +
      (alerts.length || palerts.length ? '<section class="alert"><h3>⚠ งานสำคัญ (ระดับ 4) ภายใน 7 วัน</h3>' +
        alerts.map(t => '<button class="alert-row" data-a="edit" data-id="' + t.id + '"><span>' + esc(t.title) + '</span><span>' + dueText(t.due_date) + '</span></button>').join('') +
        palerts.map(p => '<button class="alert-row" data-a="openProject" data-id="' + p.id + '"><span>โปรเจค · ' + esc(p.name) + '</span><span>' + cdText(diffDays(p.deadline, td)) + '</span></button>').join('') + '</section>' : '') +
      group('งานที่ต้องทำ', vis.length ? vis.map(taskRow).join('') : emptyBox(open.length ? 'ไม่มีงานตามตัวกรองนี้' : 'ไม่มีงานค้าง เยี่ยมมาก!')) +
      todayPracticeSection() +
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

  // ---------- โปรเจค ----------
  const GRIP = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="18" r="1.8"/><circle cx="15" cy="18" r="1.8"/></svg>';
  const isActiveProj = p => !p.status || p.status === 'active';
  const subsOf = pid => rows('Subtasks').filter(s => s.project_id === pid)
    .sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0) || (a.created_at < b.created_at ? -1 : 1));
  function projStats(pid) {
    const s = subsOf(pid);
    const total = s.filter(x => x.status !== 'skip').length;
    const done = s.filter(x => x.status === 'done').length;
    return { done, total, pct: total ? Math.round(done / total * 100) : 0 };
  }
  function cdText(n) { return n < 0 ? 'เลยกำหนด ' + (-n) + ' วัน' : n === 0 ? 'วันนี้' : 'อีก ' + n + ' วัน'; }
  function projAlerts() {
    const td = today();
    return rows('Projects').filter(p => isActiveProj(p) && prio(p) === 4 && p.deadline && diffDays(p.deadline, td) <= 7);
  }

  function viewProjects() {
    const all = rows('Projects');
    const dl = p => p.deadline || '9999';
    const active = all.filter(isActiveProj).sort((a, b) => prio(b) - prio(a) || (dl(a) < dl(b) ? -1 : dl(a) > dl(b) ? 1 : 0));
    const closed = all.filter(p => !isActiveProj(p)).sort((a, b) => ((a.status_at || '') < (b.status_at || '') ? 1 : -1));
    const many = active.length > 2; // ค้างมากกว่า 2 โปรเจค → แสดงงานย่อยค้างไม่เกิน 3 รายการ
    const card = p => {
      const st = projStats(p.id);
      const n = p.deadline ? diffDays(p.deadline, today()) : null;
      const pending = subsOf(p.id).filter(x => x.status !== 'done' && x.status !== 'skip');
      const shown = many ? pending.slice(0, 3) : pending;
      const subsHtml = shown.map(x => {
        const meta = x.due_date ? thDate(x.due_date, false) : (x.assignee ? whoIcon(x.assignee) : '');
        return '<div class="psub"><button class="ring-btn" style="width:36px;height:40px;margin-left:-8px" data-a="subDone" data-id="' + x.id + '" aria-label="ทำเสร็จ">' +
          '<span class="ring sm" style="--c:' + PC[prio(x)] + '"></span></button>' +
          '<button class="psub-t" data-a="openProject" data-id="' + p.id + '">' + esc(x.title) + '</button>' +
          (meta ? '<span class="small" style="flex:none">' + meta + '</span>' : '') + '</div>';
      }).join('');
      const more = pending.length > shown.length
        ? '<button class="small" style="color:var(--acc-text);padding:4px 0 6px 28px;text-align:left" data-a="openProject" data-id="' + p.id + '">+ อีก ' + (pending.length - shown.length) + ' งานย่อย · แตะเพื่อดูทั้งหมด</button>' : '';
      const allDone = !pending.length && st.done > 0;
      const finish = allDone ? '<div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:8px 0 6px">' +
        '<button class="btn" style="height:42px;background:#166534;color:#dcfce7" data-a="cardDone" data-id="' + p.id + '">สำเร็จ</button>' +
        '<button class="btn soft" style="height:42px;font-size:15px" data-a="cardReview" data-id="' + p.id + '">รีวิว</button></div>' : '';
      return '<div class="pcard">' +
        '<button style="display:flex;flex-direction:column;gap:10px;width:100%;text-align:left" data-a="openProject" data-id="' + p.id + '">' +
        '<div style="display:flex;align-items:flex-start;gap:10px;width:100%">' +
        '<span class="dot" style="width:12px;height:12px;margin-top:6px;background:' + PC[prio(p)] + '"></span>' +
        '<div style="flex:1;min-width:0"><div class="title" style="font-weight:600">' + esc(p.name) + '</div>' +
        '<div class="small">งานย่อย ' + st.done + '/' + st.total + ' · ' + whoIcon(p.assignee) + '</div></div>' +
        '<div style="text-align:right;flex:none"><div class="pdays" style="color:' + (n !== null && n <= 7 ? '#f87171' : 'var(--text)') + '">' +
        (n === null ? '–' : n < 0 ? '-' + (-n) : n) + '</div><div class="small" style="font-size:11px">' +
        (n === null ? 'ไม่กำหนดวัน' : n < 0 ? 'เลยกำหนด (วัน)' : 'วันที่เหลือ') + '</div></div></div>' +
        '<div style="display:flex;align-items:center;gap:10px;width:100%"><div class="pbar-bg"><div style="width:' + st.pct + '%"></div></div>' +
        '<span style="font-size:13px;font-weight:600;width:40px;text-align:right">' + st.pct + '%</span></div></button>' +
        (subsHtml || more || finish ? '<div class="psubs">' + subsHtml + more + finish + '</div>' : '') +
        '</div>';
    };
    return '<main class="page nofilter">' +
      '<header class="hdr" style="align-items:center"><div style="flex:1;min-width:0"><h1>โปรเจค</h1><div class="small">เรียงตามความสำคัญ › เวลาที่เหลือ</div></div>' +
      '<div style="display:flex;align-items:center;gap:6px;flex:none">' + syncPill() + '<button class="btn soft" data-a="addProject">+ โปรเจค</button></div></header>' +
      group('กำลังทำ', active.length ? active.map(card).join('') : emptyBox('ยังไม่มีโปรเจค กด "+ โปรเจค" เพื่อเริ่ม')) +
      (closed.length ? group('จบแล้ว · แตะเพื่อดูหรือเปลี่ยนสถานะกลับ', closed.map(p => {
        const st = projStats(p.id);
        const done = p.status === 'done';
        return '<button class="row" data-a="openProject" data-id="' + p.id + '" style="background:#1d1713;color:var(--mute)">' +
          '<span class="pbadge" style="background:' + (done ? '#14532d' : '#42352d') + ';color:' + (done ? '#86efac' : '#e9d9d0') + '">' + (done ? 'สำเร็จ' : 'ยกเลิก') + '</span>' +
          '<span class="main' + (done ? '' : ' strike') + '" style="font-size:15px">' + esc(p.name) + '</span><span class="r">' + st.pct + '%</span></button>';
      }).join('')) : '') +
      '</main>';
  }

  function subRow(s) {
    const c = PC[prio(s)];
    const done = s.status === 'done', skip = s.status === 'skip';
    const meta = [];
    if (s.due_date) meta.push('<span>' + thDate(s.due_date, false) + ' · ' + dueText(s.due_date) + '</span>');
    if (s.assignee) meta.push('<span>' + whoIcon(s.assignee) + '</span>');
    if (s.detail) meta.push('<span class="detail">' + esc(String(s.detail).replace(/\s+/g, ' ')) + '</span>');
    return '<div class="subrow" data-sid="' + s.id + '">' +
      '<span class="grip" data-grip="' + s.id + '" aria-label="ลากเพื่อย้ายลำดับ">' + GRIP + '</span>' +
      '<button class="ring-btn" data-a="subDone" data-id="' + s.id + '" aria-label="ทำเสร็จ"><span class="ring' + (done ? ' fill' : '') + '" style="--c:' + c + '"></span></button>' +
      '<button class="body" data-a="editSub" data-id="' + s.id + '" style="opacity:' + (done || skip ? '.55' : '1') + '">' +
      '<div class="title' + (skip ? ' strike' : '') + '" style="font-size:15px">' + esc(s.title) + '</div>' +
      (meta.length ? '<div class="meta clamp">' + meta.join('') + '</div>' : '') + '</button>' +
      '<button class="skip" data-a="subSkip" data-id="' + s.id + '">' + (skip ? 'คืน' : 'ข้าม') + '</button></div>';
  }

  function viewProject() {
    const p = byId('Projects', ui.projectId);
    if (!p || p.deleted === '1') { ui.view = 'projects'; return viewProjects(); }
    const st = projStats(p.id);
    const n = p.deadline ? diffDays(p.deadline, today()) : null;
    const subs = subsOf(p.id);
    const reviews = rows('Reviews').filter(r => r.project_id === p.id).sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    const status = p.status || 'active';
    const statusText = { active: 'กำลังทำ', done: 'สำเร็จแล้ว', cancel: 'ยกเลิกแล้ว' }[status];
    return '<main class="page nofilter">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin:-6px 0 -8px">' +
      '<button class="icon-btn" data-a="nav" data-v="projects" style="color:var(--acc-text);width:auto;gap:2px;margin-left:-6px">' + ICON.back + 'โปรเจค</button>' +
      '<div style="display:flex;align-items:center;gap:6px">' + syncPill() + '<button class="skip" data-a="editProject" data-id="' + p.id + '">แก้ไข</button></div></div>' +
      '<header style="display:flex;flex-direction:column;gap:8px">' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="pbadge" style="background:#2f2520;color:' + PC[prio(p)] + '">' + PL[prio(p)] + ' · ' + prio(p) + '</span>' +
      '<span class="small">' + statusText + ' · ' + whoIcon(p.assignee) + '</span></div>' +
      '<h1 style="margin:0;font-size:24px;line-height:1.3' + (status === 'cancel' ? ';text-decoration:line-through;color:var(--mute)' : '') + '">' + esc(p.name) + '</h1>' +
      (p.detail ? '<p style="margin:0;font-size:14px;color:#c9bbb3;line-height:1.55;white-space:pre-wrap">' + esc(p.detail) + '</p>' : '') + '</header>' +
      '<div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">' +
      '<div class="stat"><div class="small">ความคืบหน้า</div><div class="big">' + st.pct + '%</div><div class="small">เสร็จ ' + st.done + '/' + st.total + ' (ไม่นับที่ข้าม)</div></div>' +
      '<div class="stat"><div class="small">' + (p.deadline ? 'ต้องเสร็จ ' + thDate(p.deadline) : 'ไม่กำหนดวันเสร็จ') + '</div>' +
      '<div class="big" style="color:' + (n !== null && n <= 7 && status === 'active' ? '#f87171' : 'var(--text)') + '">' + (n === null ? '–' : cdText(n)) + '</div></div></div>' +
      '<div class="pbar-bg" style="height:8px"><div style="width:' + st.pct + '%"></div></div>' +
      '<section class="list" style="gap:6px"><div style="display:flex;justify-content:space-between;align-items:baseline"><h2 class="sec" style="font-size:15px;color:var(--text)">งานย่อย</h2>' +
      '<span class="small">กดค้างที่ ⠿ แล้วลากเพื่อย้าย</span></div>' +
      '<div class="sublist" id="sublist">' + subs.map(subRow).join('') + '</div>' +
      '<input id="sub-add" class="inp" style="border-style:dashed;background:transparent;font-size:16px" placeholder="+ เพิ่มงานย่อย แล้วกด Enter" enterkeyhint="done" autocomplete="off"></section>' +
      '<div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">' +
      (status === 'active'
        ? '<button class="btn" style="background:#166534;color:#dcfce7" data-a="projStatus" data-id="done">สำเร็จ</button><button class="btn" style="background:none;border:1px solid var(--line);color:#e9d9d0" data-a="projStatus" data-id="cancel">ยกเลิกโปรเจค</button>'
        : '<button class="btn soft" style="grid-column:1 / -1;height:46px" data-a="projStatus" data-id="active">' + (status === 'done' ? 'เปิดกลับมาทำต่อ' : 'กลับมาทำโปรเจคนี้ต่อ') + '</button>') + '</div>' +
      '<section class="list" style="gap:10px"><div style="display:flex;justify-content:space-between;align-items:center"><h2 class="sec" style="font-size:15px;color:var(--text)">รีวิวโปรเจค</h2>' +
      '<button class="btn soft" data-a="addReview">+ เขียนรีวิว</button></div>' +
      (reviews.length ? reviews.map(r => {
        const imgs = splitList(r.images);
        return '<article class="review"><div style="display:flex;justify-content:space-between;align-items:center" class="small"><span>' + userEmoji(r.user_id) + ' · ' +
          (r.created_at ? thDate(logicalDate(new Date(r.created_at))) : '') + '</span><button class="small" style="color:var(--acc-text);padding:6px 0 6px 12px" data-a="editReview" data-id="' + r.id + '">แก้ไข</button></div>' +
          (r.text ? '<p style="margin:0;font-size:14px;line-height:1.55;white-space:pre-wrap">' + esc(r.text) + '</p>' : '') +
          (imgs.length ? '<div class="imgs">' + imgs.map(u => '<button data-a="imgView" data-src="' + esc(u.replace(/sz=w\d+/, 'sz=w2000')) + '"><img src="' + esc(u) + '" loading="lazy" alt="รูปรีวิว"></button>').join('') + '</div>' : '') +
          '</article>';
      }).join('') : emptyBox('ยังไม่มีรีวิว')) + '</section>' +
      '</main>';
  }

  // ----- ฟอร์มโปรเจค / งานย่อย / รีวิว -----
  function prioRow(f) {
    return '<div class="frow"><span class="flabel">ความสำคัญ</span><div class="pbar" role="radiogroup" aria-label="ความสำคัญ">' +
      [1, 2, 3, 4].map(p => '<button role="radio" aria-checked="' + (f.priority === p) + '" aria-label="ระดับ ' + p + ' ' + PL[p] + '" data-a="fPrio" data-id="' + p + '" style="background:' + (p <= f.priority ? PC[p] : '#362c26') + '"></button>').join('') +
      '</div><span class="plevel" style="color:' + PC[f.priority] + '">' + PL[f.priority] + '</span></div>';
  }
  function dueRow(f, label) {
    return '<div class="frow"><span class="flabel">' + label + '</span><label class="datebtn' + (f.due ? '' : ' empty') + '">' + (f.due ? thDate(f.due) : 'ไม่ระบุ') +
      '<input id="f-due" type="date" value="' + esc(f.due || '') + '" aria-label="' + label + '"></label>' +
      (f.due ? '<button class="clr" data-a="fNoDue" aria-label="ไม่ระบุวัน">✕</button>' : '') + '</div>';
  }
  function whoRow(f, opts) {
    return '<div class="frow"><span class="flabel">ผู้รับผิดชอบ</span><div class="grid" style="flex:1;grid-template-columns:repeat(' + Math.min(3, opts.length) + ',minmax(0,1fr));gap:6px;padding:6px 0">' +
      opts.map(([id, l]) => '<button class="wopt ' + (f.assignee === id ? 'on' : '') + '" data-a="fWho" data-id="' + esc(id) + '">' + esc(l) + '</button>').join('') + '</div></div>';
  }
  const userOpts = () => users().map(u => [u.id, (u.emoji || '🙂') + ' ' + u.name]);
  function sheetTop(title, saveAction) {
    return '<div class="sheet-top"><button class="btn ghost" data-a="closeSheet">ยกเลิก</button><strong>' + title + '</strong>' +
      '<button class="btn pri" style="height:38px" data-a="' + saveAction + '"' + (form.busy ? ' disabled' : '') + '>' + (form.busy ? form.busy : 'บันทึก') + '</button></div>';
  }
  function sheetProject() {
    const f = form;
    return sheetTop(f.id ? 'แก้ไขโปรเจค' : 'โปรเจคใหม่', 'saveProject') + '<div class="form">' +
      '<div class="field"><label for="f-title">ชื่อโปรเจค</label><input id="f-title" class="inp" value="' + esc(f.title) + '" autocomplete="off"></div>' +
      '<div class="fbox">' + prioRow(f) + dueRow(f, 'ต้องเสร็จ') + whoRow(f, userOpts().concat([['all', '🏠 ทุกคน']])) + '</div>' +
      '<div class="field"><label for="f-detail">รายละเอียดโปรเจค</label><textarea id="f-detail" class="inp" rows="4">' + esc(f.detail) + '</textarea></div>' +
      (f.id ? '<button class="btn danger" data-a="delProject">ลบโปรเจคนี้ (ใช้เมื่อสร้างผิด)</button>' : '') + '</div>';
  }
  function sheetSub() {
    const f = form;
    return sheetTop(f.id ? 'แก้ไขงานย่อย' : 'งานย่อยใหม่', 'saveSub') + '<div class="form">' +
      '<div class="field"><label for="f-title">ชื่องานย่อย</label><input id="f-title" class="inp" value="' + esc(f.title) + '" autocomplete="off"></div>' +
      '<div class="fbox">' + prioRow(f) + dueRow(f, 'วันที่กำหนด') + whoRow(f, userOpts().concat([['all', '🏠 ทุกคน'], ['', 'ไม่ระบุ']])) + '</div>' +
      '<div class="field"><label for="f-detail">รายละเอียด</label><textarea id="f-detail" class="inp" rows="3">' + esc(f.detail) + '</textarea></div>' +
      (f.id ? '<button class="btn danger" data-a="delSub">ลบงานย่อยนี้</button>' : '') + '</div>';
  }
  function sheetReview() {
    const f = form;
    const tiles = f.imgs.map((u, i) => '<div class="thumb"><img src="' + esc(u) + '" alt=""><button data-a="rmImg" data-id="o' + i + '" aria-label="ลบรูป">✕</button></div>')
      .concat(f.newImgs.map((u, i) => '<div class="thumb"><img src="' + u + '" alt=""><button data-a="rmImg" data-id="n' + i + '" aria-label="ลบรูป">✕</button></div>'));
    return sheetTop(f.id ? 'แก้ไขรีวิว' : 'เขียนรีวิว', 'saveReview') + '<div class="form">' +
      '<div class="field"><label for="f-detail">รีวิว / บันทึกงานตัวเอง</label><textarea id="f-detail" class="inp" rows="6" placeholder="ทำอะไรไปบ้าง ได้เรียนรู้อะไร ครั้งหน้าจะทำอะไรต่างไป">' + esc(f.detail) + '</textarea></div>' +
      '<div class="field"><div class="lb">รูปภาพ</div><div class="imgs">' + tiles.join('') +
      '<label class="thumb add">+ เพิ่มรูป<input id="r-files" type="file" accept="image/*" multiple></label></div>' +
      (f.processing ? '<div class="small">กำลังเตรียมรูป…</div>' : '') + '</div>' +
      (f.id ? '<button class="btn danger" data-a="delReview">ลบรีวิวนี้</button>' : '') + '</div>';
  }

  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const max = 1600, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('อ่านรูปไม่ได้')); };
      img.src = url;
    });
  }
  async function uploadImage(dataUrl, name) {
    const res = await http(API, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ key: KEY, ops: [{ op: 'upload', name, mime: 'image/jpeg', data: dataUrl }] })
    });
    const r = res && res.ok && res.results && res.results[0];
    if (!r || !r.ok) throw new Error((r && r.error) || (res && res.error) || 'อัปโหลดไม่สำเร็จ');
    return r.url;
  }

  function addSubFromInput() {
    const el = document.getElementById('sub-add');
    const title = el ? el.value.trim() : '';
    if (!title || !ui.projectId) return;
    const subs = subsOf(ui.projectId);
    const maxSort = subs.reduce((m, s) => Math.max(m, Number(s.sort) || 0), 0);
    el.value = '';
    ui.refocus = 'sub-add';
    save('Subtasks', { id: uid(), project_id: ui.projectId, title, priority: 1, status: 'open', sort: maxSort + 1 });
  }
  function setSubStatus(id, st) {
    save('Subtasks', { id, status: st, done_by: st === 'open' ? '' : me, done_at: st === 'open' ? '' : new Date().toISOString() });
  }

  const projectActions = {
    openProject: d => { ui.view = 'project'; ui.projectId = d.id; ui.resetScroll = true; render(); },
    addProject: () => openSheet({ kind: 'project', id: null, title: '', detail: '', priority: 1, due: '', assignee: 'all' }),
    editProject: d => {
      const p = byId('Projects', d.id);
      openSheet({ kind: 'project', id: p.id, title: p.name, detail: p.detail, priority: prio(p), due: p.deadline || '', assignee: p.assignee || 'all' });
    },
    saveProject: () => {
      captureForm();
      const name = (form.title || '').trim();
      if (!name) { alert('กรุณาใส่ชื่อโปรเจค'); return; }
      const f = form, id = f.id || uid();
      const row = { id, name, detail: (f.detail || '').trim(), priority: f.priority, deadline: f.due || '', assignee: f.assignee };
      if (!f.id) { row.status = 'active'; row.created_by = me; }
      closeSheet();
      save('Projects', row);
      if (!f.id) { ui.view = 'project'; ui.projectId = id; render(); }
    },
    delProject: () => {
      if (!confirm('ลบโปรเจคนี้ถาวร? (ถ้าแค่ไม่ทำแล้ว ให้กด "ยกเลิกโปรเจค" แทน)')) return;
      const id = form.id; closeSheet(); ui.view = 'projects'; remove('Projects', id);
    },
    projStatus: d => {
      const p = byId('Projects', ui.projectId);
      if (d.id === 'cancel' && !confirm('ยกเลิกโปรเจค "' + p.name + '"? (ยังเก็บไว้ และกลับมาทำต่อได้)')) return;
      save('Projects', { id: p.id, status: d.id, status_at: d.id === 'active' ? '' : new Date().toISOString() });
    },
    cardDone: d => { const p = byId('Projects', d.id); if (p) save('Projects', { id: p.id, status: 'done', status_at: new Date().toISOString() }); },
    cardReview: d => { ui.projectId = d.id; openSheet({ kind: 'review', id: null, detail: '', imgs: [], newImgs: [] }); },
    subDone: (d, el) => { const s = byId('Subtasks', d.id); if (s.status === 'done') setSubStatus(d.id, 'open'); else tickThen(el, () => setSubStatus(d.id, 'done')); },
    subSkip: d => { const s = byId('Subtasks', d.id); setSubStatus(d.id, s.status === 'skip' ? 'open' : 'skip'); },
    editSub: d => {
      const s = byId('Subtasks', d.id);
      openSheet({ kind: 'sub', id: s.id, title: s.title, detail: s.detail, priority: prio(s), due: s.due_date || '', assignee: s.assignee || '' });
    },
    saveSub: () => {
      captureForm();
      const title = (form.title || '').trim();
      if (!title) { alert('กรุณาใส่ชื่องานย่อย'); return; }
      const f = form;
      closeSheet();
      save('Subtasks', { id: f.id, title, detail: (f.detail || '').trim(), priority: f.priority, due_date: f.due || '', assignee: f.assignee });
    },
    delSub: () => { if (confirm('ลบงานย่อยนี้?')) { const id = form.id; closeSheet(); remove('Subtasks', id); } },
    addReview: () => openSheet({ kind: 'review', id: null, detail: '', imgs: [], newImgs: [] }),
    editReview: d => {
      const r = byId('Reviews', d.id);
      openSheet({ kind: 'review', id: r.id, detail: r.text, imgs: splitList(r.images), newImgs: [] });
    },
    rmImg: d => {
      captureForm();
      const i = Number(d.id.slice(1));
      if (d.id[0] === 'o') form.imgs.splice(i, 1); else form.newImgs.splice(i, 1);
      renderSheet();
    },
    saveReview: async () => {
      captureForm();
      const f = form;
      if (!(f.detail || '').trim() && !f.imgs.length && !f.newImgs.length) { alert('กรุณาเขียนรีวิวหรือเพิ่มรูป'); return; }
      if (f.busy || f.processing) return;
      const urls = f.imgs.slice();
      try {
        for (let i = 0; i < f.newImgs.length; i++) {
          f.busy = 'อัปโหลด ' + (i + 1) + '/' + f.newImgs.length; renderSheet();
          urls.push(await uploadImage(f.newImgs[i], 'review-' + Date.now() + '-' + i + '.jpg'));
        }
      } catch (e) {
        f.busy = ''; f.newImgs = f.newImgs.slice(urls.length - f.imgs.length); f.imgs = urls; renderSheet();
        alert('อัปโหลดรูปไม่สำเร็จ (ต้องต่อเน็ตอยู่): ' + e.message);
        return;
      }
      if (form !== f) return;
      closeSheet();
      const row = { id: f.id || uid(), text: (f.detail || '').trim(), images: urls };
      if (!f.id) { row.project_id = ui.projectId; row.user_id = me; }
      save('Reviews', row);
    },
    delReview: () => { if (confirm('ลบรีวิวนี้?')) { const id = form.id; closeSheet(); remove('Reviews', id); } }
  };

  // ลากเรียงงานย่อย
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const g = e.target.closest('[data-grip]');
    if (!g) return;
    const row = g.closest('[data-sid]'), list = row && row.parentElement;
    if (!list) return;
    e.preventDefault();
    const items = Array.from(list.children).filter(el => el.dataset && el.dataset.sid);
    const rects = items.map(el => el.getBoundingClientRect());
    const step = items.length > 1 ? rects[1].top - rects[0].top : rects[0].height;
    drag = { row, items, rects, step, from: items.indexOf(row), to: items.indexOf(row), startY: e.clientY, table: g.dataset.table || 'Subtasks' };
    row.classList.add('dragging');
    try { g.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    e.preventDefault();
    const dy = e.clientY - drag.startY;
    drag.row.style.transform = 'translateY(' + dy + 'px)';
    const r = drag.rects[drag.from];
    const center = r.top + r.height / 2 + dy;
    let to = drag.from;
    drag.rects.forEach((rc, i) => {
      const mid = rc.top + rc.height / 2;
      if (i < drag.from && center < mid) to = Math.min(to, i);
      if (i > drag.from && center > mid) to = Math.max(to, i);
    });
    drag.to = to;
    drag.items.forEach((el, i) => {
      if (el === drag.row) return;
      let shift = 0;
      if (drag.from < to && i > drag.from && i <= to) shift = -drag.step;
      if (to < drag.from && i >= to && i < drag.from) shift = drag.step;
      el.style.transform = shift ? 'translateY(' + shift + 'px)' : '';
    });
  }, { passive: false });
  function endDrag() {
    if (!drag) return;
    const d = drag; drag = null;
    d.items.forEach(el => { el.style.transform = ''; el.classList.remove('dragging'); });
    if (d.to !== d.from) {
      const ids = d.items.map(el => el.dataset.sid);
      const [moved] = ids.splice(d.from, 1);
      ids.splice(d.to, 0, moved);
      if (d.table === 'Practices') {
        // ลำดับใหม่ของรายการที่เห็น แทรกกลับเข้าไปในลำดับของทุกรายการ (รวมของคนอื่นที่ซ่อนอยู่)
        const all = rows('Practices').sort(pracOrder).map(x => x.id);
        const visible = new Set(ids);
        let k = 0;
        const merged = all.map(id => visible.has(id) ? ids[k++] : id);
        merged.forEach((id, i) => { const x = byId('Practices', id); if (x && Number(x.sort) !== i + 1) save('Practices', { id, sort: i + 1 }); });
      } else {
        ids.forEach((id, i) => { const x = byId(d.table, id); if (x && Number(x.sort) !== i + 1) save(d.table, { id, sort: i + 1 }); });
      }
    }
    render();
  }
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'f-title' && form) {
      const a = { task: 'saveTask', project: 'saveProject', sub: 'saveSub', prac: 'savePrac' }[form.kind];
      if (a) { e.preventDefault(); actions[a](); return; }
    }
    if (e.target.id === 'sub-add' && e.key === 'Enter') { e.preventDefault(); addSubFromInput(); }
  });
  document.addEventListener('change', async e => {
    if (e.target.id !== 'r-files' || !form || (form.kind !== 'review' && form.kind !== 'wkitem')) return;
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    captureForm();
    const f = form;
    f.processing = true; renderSheet();
    for (const file of files) {
      try { f.newImgs.push(await compressImage(file)); } catch (err) { alert(err.message); }
    }
    f.processing = false;
    if (form === f) renderSheet();
  });

  // ---------- ฝึกฝน ----------
  const PERIOD_LABEL = { day: 'วัน', week: 'สัปดาห์', month: 'เดือน' };
  const PRAC_EMOJIS = ['💪', '🏃', '🚴', '🏊', '🧘', '🤸', '🏋️', '🚶', '📖', '✍️', '🎸', '🎹', '🗣️', '🧠', '💧', '🥗', '😴', '🧹', '💰', '⭐'];
  const UNITS = ['ครั้ง', 'นาที', 'กม.', 'หน้า', 'แก้ว', 'ชั่วโมง'];
  const num = n => { const r = Math.round(Number(n) * 100) / 100; return isNaN(r) ? '0' : String(r); };
  const mondayOf = s => addDays(s, -((parseYmd(s).getDay() + 6) % 7));
  function periodKey(s, period) {
    if (period === 'week') return mondayOf(s);
    if (period === 'month') return s.slice(0, 7);
    return s;
  }
  function nextKey(k, period) {
    if (period === 'week') return addDays(k, 7);
    if (period === 'month') { const y = Number(k.slice(0, 4)), m = Number(k.slice(5, 7)); return m === 12 ? (y + 1) + '-01' : y + '-' + pad(m + 1); }
    return addDays(k, 1);
  }
  function prevKey(k, period) {
    if (period === 'week') return addDays(k, -7);
    if (period === 'month') { const y = Number(k.slice(0, 4)), m = Number(k.slice(5, 7)); return m === 1 ? (y - 1) + '-12' : y + '-' + pad(m - 1); }
    return addDays(k, -1);
  }
  const logsOf = id => rows('PracticeLogs').filter(l => l.practice_id === id);
  function pracStats(p) {
    const period = p.period || 'day', goal = Number(p.goal) || 1;
    const sums = {};
    logsOf(p.id).forEach(l => { const k = periodKey(l.log_date, period); sums[k] = (sums[k] || 0) + (Number(l.value) || 0); });
    const ok = k => (sums[k] || 0) >= goal;
    const cur = periodKey(today(), period);
    const curVal = sums[cur] || 0;
    const firstOk = Object.keys(sums).filter(k => ok(k) && k <= cur).sort()[0];
    let done = 0, total = 0;
    if (firstOk) {
      for (let k = firstOk; k <= cur; k = nextKey(k, period)) {
        if (k === cur && !ok(k)) break; // รอบปัจจุบันยังไม่จบ ไม่นับเป็นรอบที่พลาด
        total++; if (ok(k)) done++;
        if (total > 5000) break;
      }
    }
    let streak = 0;
    for (let k = ok(cur) ? cur : prevKey(cur, period); ok(k); k = prevKey(k, period)) { streak++; if (streak > 5000) break; }
    const n = period === 'day' ? 14 : period === 'week' ? 8 : 6;
    const dots = [];
    let k = cur;
    for (let i = 0; i < n; i++) { dots.unshift({ k, v: sums[k] || 0, ok: ok(k), cur: k === cur }); k = prevKey(k, period); }
    return { goal, curVal, done: curVal >= goal, pct: Math.min(100, Math.round(curVal / goal * 100)), rate: total ? Math.round(done / total * 100) : null, okCount: done, total, streak, dots };
  }
  function quickValues(p) {
    const vals = [];
    logsOf(p.id).sort((a, b) => (a.logged_at < b.logged_at ? 1 : -1)).forEach(l => {
      const v = num(l.value);
      if (Number(v) > 0 && !vals.includes(v) && vals.length < 3) vals.push(v);
    });
    const g = Number(p.goal) || 1;
    [g / 4, g / 2, g].map(x => num(x >= 1 ? Math.round(x) : x)).forEach(v => { if (vals.length < 3 && Number(v) > 0 && !vals.includes(v)) vals.push(v); });
    return vals.sort((a, b) => Number(a) - Number(b));
  }
  const curLabel = p => p.period === 'week' ? 'สัปดาห์นี้' : p.period === 'month' ? 'เดือนนี้' : 'วันนี้';
  const streakText = (n, period) => n + ' ' + PERIOD_LABEL[period || 'day'];
  function passPrac(p) {
    const w = ui.who || me;
    if (w === 'A') return true;
    if (w === 'shared') return false;
    return p.owner === w;
  }
  function pracOrder(a, b) {
    const sa = Number(a.sort) || 1e9, sb = Number(b.sort) || 1e9;
    return sa - sb || (a.created_at < b.created_at ? -1 : 1);
  }
  const practices = () => rows('Practices').filter(p => p.active !== '0').filter(passPrac).sort(pracOrder);

  function pracCard(p) {
    const s = pracStats(p);
    const mine = p.owner === me;
    const c = s.done ? 'rgba(34,197,94,.26)' : 'rgba(255,154,60,.30)';
    const per = p.period === 'week' ? ' · สัปดาห์นี้' : p.period === 'month' ? ' · เดือนนี้' : '';
    return '<div class="pracA' + (s.done ? ' ok' : '') + '" style="background:linear-gradient(to right,' + c + ' ' + s.pct + '%,var(--card) ' + s.pct + '%)">' +
      '<span class="pe" aria-hidden="true">' + esc(p.emoji || '⭐') + '</span>' +
      '<div class="pt"><div class="pn">' + esc(p.name) + (p.owner !== me ? ' ' + userEmoji(p.owner) : '') +
      (s.streak ? ' <span class="fire">🔥' + s.streak + '</span>' : '') + '</div>' +
      '<div class="pv" style="color:' + (s.done ? '#4ade80' : '#d6c9c2') + '">' + num(s.curVal) + '/' + num(s.goal) + ' ' + esc(p.unit || '') + per + '</div></div>' +
      (mine ? quickValues(p).map(v => '<button class="qa" data-a="pracAdd" data-id="' + p.id + '" data-v="' + v + '">+' + v + '</button>').join('') +
        '<button class="qa more" data-a="pracCustom" data-id="' + p.id + '" aria-label="ใส่จำนวนเอง">⋯</button>' : '') +
      '</div>';
  }
  function todayPracticeSection() {
    const list = practices();
    const wk = wkTodayRows();
    if (!list.length && !wk) return '';
    const withS = list.map(p => ({ p, d: pracStats(p).done }));
    const ordered = withS.filter(x => !x.d).concat(withS.filter(x => x.d)).map(x => x.p);
    return '<section class="list" style="gap:6px"><h2 class="sec">ฝึกฝน</h2>' + wk + ordered.map(pracCard).join('') + '</section>';
  }

  function viewTraining() {
    const seg = '<div class="tabs" style="grid-template-columns:repeat(2,1fr)">' +
      '<button class="' + (ui.trainTab !== 'wk' ? 'on' : '') + '" data-a="wkTab" data-id="prac">ฝึกฝน</button>' +
      '<button class="' + (ui.trainTab === 'wk' ? 'on' : '') + '" data-a="wkTab" data-id="wk">🏋️ ออกกำลัง</button></div>';
    if (ui.trainTab === 'wk') {
      return '<main class="page"><header class="hdr" style="align-items:center"><div style="flex:1;min-width:0"><h1>ฝึกฝน</h1><div class="small">ออกกำลังกายของ ' + userEmoji(me) + ' (โปรแกรมของใครของมัน)</div></div>' +
        syncPill() + '</header>' + seg + wkHomeBody() + '</main>';
    }
    const list = practices();
    const w = ui.who || me;
    const body = list.map(p => {
      const s = pracStats(p);
      const open = ui.pracOpen === p.id;
      const logs = open ? logsOf(p.id).sort((a, b) => (a.logged_at < b.logged_at ? 1 : -1)).slice(0, 15) : [];
      return '<div class="tcard" data-sid="' + p.id + '"><div style="display:flex;align-items:stretch">' +
        '<span class="grip tgrip" data-grip="' + p.id + '" data-table="Practices" aria-label="ลากเพื่อย้ายลำดับ">' + GRIP + '</span>' +
        '<button class="tcard-h" style="padding-left:2px" data-a="pracToggle" data-id="' + p.id + '" aria-expanded="' + open + '">' +
        '<div style="display:flex;align-items:center;gap:10px;width:100%"><span style="font-size:26px" aria-hidden="true">' + esc(p.emoji || '⭐') + '</span>' +
        '<div style="flex:1;min-width:0"><div style="font-size:16px;font-weight:600">' + esc(p.name) + (p.owner !== me ? ' <span class="small">' + userEmoji(p.owner) + '</span>' : '') + '</div>' +
        '<div class="small">เป้า ' + num(p.goal) + ' ' + esc(p.unit || '') + ' / ' + PERIOD_LABEL[p.period || 'day'] + '</div></div>' +
        '<div style="text-align:right;flex:none"><div style="font-size:22px;font-weight:700;line-height:1.1;color:#4ade80">' + (s.rate === null ? '–' : s.rate + '%') + '</div>' +
        '<div class="small" style="font-size:11px">' + (s.rate === null ? 'ยังไม่เคยครบเป้า' : 'สำเร็จ ' + s.okCount + ' จาก ' + s.total + ' ' + PERIOD_LABEL[p.period || 'day']) + '</div></div></div>' +
        '<div class="dots">' + s.dots.map(d => '<span title="' + d.k + ': ' + num(d.v) + '" style="background:' + (d.ok ? '#22c55e' : d.v > 0 ? '#8a5a3d' : '#362c26') + (d.cur ? ';outline:2px solid #ffa552;outline-offset:1px' : '') + '"></span>').join('') + '</div>' +
        '<div style="display:flex;justify-content:space-between;width:100%" class="small"><span>' + s.dots.length + ' ' + PERIOD_LABEL[p.period || 'day'] + 'ล่าสุด · ' + curLabel(p) + ' ' + num(s.curVal) + '/' + num(s.goal) + '</span>' +
        '<span style="color:#fdba74">ต่อเนื่อง ' + streakText(s.streak, p.period) + '</span></div></button></div>' +
        (open ? '<div class="tcard-b">' + (p.detail ? '<div class="small" style="white-space:pre-wrap">' + esc(p.detail) + '</div>' : '') +
          '<div class="small">บันทึกล่าสุด · แตะ "แก้" หรือ "ลบ" ถ้าบันทึกผิด</div>' +
          (logs.length ? logs.map(l => '<div class="logrow"><span class="small" style="width:118px;flex:none">' + thDate(l.log_date, false) + ' ' + timeText(l.logged_at || l.created_at) + '</span>' +
            '<strong style="flex:1">+' + num(l.value) + ' ' + esc(p.unit || '') + '</strong>' +
            '<button class="skip" style="height:32px" data-a="logEdit" data-id="' + l.id + '">แก้</button>' +
            '<button class="skip" style="height:32px;color:#fca5a5;border-color:#5c1d22" data-a="logDel" data-id="' + l.id + '">ลบ</button></div>').join('') : '<div class="small">ยังไม่มีบันทึก</div>') +
          (p.owner === me ? '<div style="display:flex;gap:8px;margin-top:4px">' + quickValues(p).map(v => '<button class="qbtn" data-a="pracAdd" data-id="' + p.id + '" data-v="' + v + '">+' + v + '</button>').join('') +
            '<button class="qbtn" style="flex:0 0 46px;color:var(--mute)" data-a="pracCustom" data-id="' + p.id + '" aria-label="ใส่จำนวนเอง">⋯</button></div>' : '') +
          '<button class="btn soft" style="align-self:flex-start;margin-top:4px" data-a="editPrac" data-id="' + p.id + '">แก้ไขรายการนี้</button></div>' : '') +
        '</div>';
    }).join('');
    return '<main class="page">' +
      '<header class="hdr" style="align-items:center"><div style="flex:1;min-width:0"><h1>ฝึกฝน</h1><div class="small">กดค้างที่ ⠿ แล้วลากเพื่อย้ายลำดับ · แสดง: ' + (w === 'A' ? 'ทุกคน' : w === 'shared' ? 'งานส่วนรวม (ฝึกฝนเป็นของแต่ละคน)' : 'ของ ' + userEmoji(w)) + '</div></div>' +
      '<div style="display:flex;align-items:center;gap:6px;flex:none">' + syncPill() + '<button class="btn soft" data-a="addPrac">+ ฝึกฝน</button></div></header>' + seg +
      (body || emptyBox(w === 'shared' ? 'ฝึกฝนเป็นของแต่ละคน เลือกไอคอนคนด้านล่างเพื่อดู' : 'ยังไม่มีรายการฝึกฝน กด "+ ฝึกฝน" เพื่อเพิ่ม')) +
      '</main>';
  }

  function sheetPrac() {
    const f = form;
    const seg = (a, opts, cur) => '<div class="grid" style="flex:1;grid-template-columns:repeat(' + opts.length + ',minmax(0,1fr));gap:6px;padding:6px 0">' +
      opts.map(([k, l]) => '<button class="wopt ' + (cur === k ? 'on' : '') + '" data-a="' + a + '" data-id="' + esc(k) + '">' + esc(l) + '</button>').join('') + '</div>';
    return sheetTop(f.id ? 'แก้ไขฝึกฝน' : 'ฝึกฝนใหม่', 'savePrac') + '<div class="form">' +
      '<div style="display:flex;gap:10px;align-items:flex-end"><span class="av" style="width:56px;height:56px;font-size:32px">' + esc(f.emoji) + '</span>' +
      '<div class="field" style="flex:1"><label for="f-title">ชื่อรายการ</label><input id="f-title" class="inp" value="' + esc(f.title) + '" placeholder="เช่น วิดพื้น" autocomplete="off"></div></div>' +
      '<div class="emojis" style="grid-template-columns:repeat(10,1fr)">' + PRAC_EMOJIS.map(e => '<button class="' + (f.emoji === e ? 'on' : '') + '" style="font-size:20px" data-a="pEmoji" data-id="' + e + '">' + e + '</button>').join('') + '</div>' +
      '<div class="fbox">' +
      '<div class="frow"><span class="flabel">รอบ</span>' + seg('pPeriod', [['day', 'รายวัน'], ['week', 'รายสัปดาห์'], ['month', 'รายเดือน']], f.period) + '</div>' +
      '<div class="frow"><span class="flabel">เป้าหมาย</span><input id="p-goal" class="inp" style="height:40px;flex:1;font-size:16px" type="number" inputmode="decimal" min="0" step="any" value="' + esc(f.goal) + '">' +
      '<input id="p-unit" class="inp" style="height:40px;width:96px;font-size:16px" value="' + esc(f.unit) + '" placeholder="หน่วย"></div>' +
      '<div class="frow" style="min-height:48px"><span class="flabel"></span><div style="display:flex;gap:6px;flex-wrap:wrap;flex:1;padding:4px 0">' +
      UNITS.map(u => '<button class="chip ' + (f.unit === u ? 'on' : '') + '" data-a="pUnit" data-id="' + u + '">' + u + '</button>').join('') + '</div></div>' +
      '<div class="frow"><span class="flabel">เจ้าของ</span>' + seg('pOwner', users().map(u => [u.id, (u.emoji || '🙂') + ' ' + u.name]), f.owner) + '</div>' +
      '</div>' +
      '<div class="field"><label for="f-detail">รายละเอียด</label><textarea id="f-detail" class="inp" rows="3">' + esc(f.detail) + '</textarea></div>' +
      (f.id ? '<button class="btn danger" data-a="delPrac">ลบรายการนี้ (บันทึกเดิมจะไม่แสดงอีก)</button>' : '') + '</div>';
  }

  function addLog(pid, v) {
    const p = byId('Practices', pid);
    const n = Number(v);
    if (!p || !(n > 0)) return;
    const id = uid();
    save('PracticeLogs', { id, practice_id: pid, user_id: p.owner || me, value: num(n), log_date: today(), logged_at: new Date().toISOString() });
    toast((p.emoji || '') + ' ' + p.name + ' +' + num(n) + ' ' + (p.unit || ''), () => remove('PracticeLogs', id));
  }

  const trainingActions = {
    pracAdd: d => addLog(d.id, d.v),
    pracCustom: d => {
      const p = byId('Practices', d.id);
      const v = prompt('บันทึก ' + p.name + ' เพิ่มกี่ ' + (p.unit || '') + '?');
      if (v === null) return;
      const n = Number(String(v).replace(',', '.'));
      if (!(n > 0)) { alert('กรุณาใส่ตัวเลขมากกว่า 0'); return; }
      addLog(d.id, n);
    },
    pracToggle: d => { ui.pracOpen = ui.pracOpen === d.id ? null : d.id; render(); },
    logEdit: d => {
      const l = byId('PracticeLogs', d.id);
      const v = prompt('แก้จำนวน (ใส่ 0 เพื่อลบ)', num(l.value));
      if (v === null) return;
      const n = Number(String(v).replace(',', '.'));
      if (isNaN(n) || n < 0) { alert('กรุณาใส่ตัวเลข'); return; }
      if (n === 0) remove('PracticeLogs', l.id); else save('PracticeLogs', { id: l.id, value: num(n) });
    },
    logDel: d => { const l = byId('PracticeLogs', d.id); if (l && confirm('ลบบันทึก +' + num(l.value) + ' ?')) remove('PracticeLogs', l.id); },
    addPrac: () => openSheet({ kind: 'prac', id: null, title: '', emoji: '💪', detail: '', period: 'day', goal: '', unit: 'ครั้ง', owner: me }),
    editPrac: d => {
      const p = byId('Practices', d.id);
      openSheet({ kind: 'prac', id: p.id, title: p.name, emoji: p.emoji || '⭐', detail: p.detail, period: p.period || 'day', goal: p.goal, unit: p.unit, owner: p.owner || me });
    },
    pEmoji: d => { captureForm(); form.emoji = d.id; renderSheet(); },
    pPeriod: d => { captureForm(); form.period = d.id; renderSheet(); },
    pUnit: d => { captureForm(); form.unit = d.id; renderSheet(); },
    pOwner: d => { captureForm(); form.owner = d.id; renderSheet(); },
    savePrac: () => {
      captureForm();
      const f = form, name = (f.title || '').trim(), goal = Number(String(f.goal).replace(',', '.'));
      if (!name) { alert('กรุณาใส่ชื่อรายการ'); return; }
      if (!(goal > 0)) { alert('กรุณาใส่เป้าหมายเป็นตัวเลขมากกว่า 0'); return; }
      closeSheet();
      save('Practices', Object.assign(f.id ? {} : { sort: rows('Practices').length + 1 }, { id: f.id || uid(), name, emoji: f.emoji, detail: (f.detail || '').trim(), period: f.period, goal: num(goal), unit: (f.unit || '').trim(), owner: f.owner, active: '1' }));
    },
    delPrac: () => { if (confirm('ลบรายการฝึกฝนนี้?')) { const id = form.id; closeSheet(); remove('Practices', id); } }
  };

  // ---------- ภาพเคลื่อนไหว + คำแนะนำท่า ----------
  // m = กล้ามเนื้อที่ใช้ · b = จังหวะหายใจ · f = รู้สึกตึงตรงไหน (ท่ายืด) · c = จุดสังเกต
  const COACH = {
    'goblet-squat': { m: 'ต้นขาหน้า (Quadriceps) · ก้น (Glutes) · แกนกลางลำตัว', b: 'หายใจเข้าตอนย่อลง · หายใจออกตอนดันตัวขึ้น', c: 'ถือดัมเบลชิดอก อกตั้ง เข่าไปทางเดียวกับปลายเท้า ส้นเท้าไม่ลอย' },
    'push-up': { m: 'อก · หลังแขน (Triceps) · ไหล่ด้านหน้า · แกนกลางลำตัว', b: 'หายใจเข้าตอนลดตัวลง · หายใจออกตอนดันขึ้น', c: 'ลำตัวตรงตั้งแต่หัวถึงส้นเท้า ไม่แอ่นหรือโก่งสะโพก · ทำไม่ไหววางเข่าได้' },
    'pull-up': { m: 'หลังปีก (Lats) · หลังส่วนบน · ต้นแขนหน้า (Biceps)', b: 'หายใจออกตอนดึงขึ้น · หายใจเข้าตอนลดตัวลงช้าๆ', c: 'เริ่มจากดึงสะบักลงก่อน ไม่เหวี่ยงตัว ลงจนแขนเกือบตึง' },
    'rdl': { m: 'หลังต้นขา (Hamstrings) · ก้น · หลังส่วนล่าง', b: 'หายใจเข้าตอนก้มลง · หายใจออกตอนดันสะโพกกลับมายืน', c: 'หลังตรงตลอด ดันสะโพกไปด้านหลัง ดัมเบลเลื่อนชิดขา เข่างอเล็กน้อย ลงจนตึงหลังขา' },
    'dead-bug': { m: 'กล้ามท้องชั้นลึก (แกนกลางลำตัว)', b: 'หายใจออกตอนเหยียดแขน-ขา · หายใจเข้าตอนดึงกลับ', c: 'หลังส่วนล่างแนบพื้นตลอด เหยียดแขนกับขาฝั่งตรงข้ามช้าๆ' },
    'reverse-lunge': { m: 'ต้นขาหน้า · ก้น · กล้ามเนื้อทรงตัว', b: 'หายใจเข้าตอนก้าวถอยลง · หายใจออกตอนดันกลับมายืน', c: 'ลำตัวตั้งตรง เข่าหน้าอยู่เหนือข้อเท้า เข่าหลังลงใกล้พื้น' },
    'one-arm-row': { m: 'หลังปีก · หลังส่วนบน · ต้นแขนหน้า', b: 'หายใจออกตอนดึงดัมเบลขึ้น · หายใจเข้าตอนลดลง', c: 'หลังขนานพื้น ดึงศอกชิดลำตัวไปทางสะโพก ไม่บิดลำตัว' },
    'floor-press': { m: 'อก · หลังแขน (Triceps) · ไหล่ด้านหน้า', b: 'หายใจออกตอนดันขึ้น · หายใจเข้าตอนลดลงจนศอกแตะพื้น', c: 'ศอกกางประมาณ 45° จากลำตัว ดันขึ้นตรงเหนืออก' },
    'glute-bridge': { m: 'ก้น (Glutes) · หลังต้นขา', b: 'หายใจออกตอนยกสะโพก · หายใจเข้าตอนลดลง', c: 'ดันส้นเท้า บีบก้นค้างด้านบน 1–2 วินาที ไม่แอ่นหลัง' },
    'side-plank': { m: 'กล้ามท้องด้านข้าง (Obliques) · สะโพกด้านข้าง', b: 'หายใจสม่ำเสมอ ไม่กลั้นหายใจ', c: 'ศอกอยู่ใต้ไหล่ ลำตัวตรงเป็นเส้นเดียว ไม่ปล่อยสะโพกตก' },
    'marching': { m: 'ขา · สะโพก · หัวใจและปอด', b: 'หายใจทางจมูกสม่ำเสมอ ยังพูดเป็นประโยคได้ (หนัก 2–3/10)', c: 'ยกเข่าขึ้นใกล้ระดับสะโพก แกว่งแขนสลับ' },
    'side-step': { m: 'ขา · ก้นด้านข้าง · หัวใจและปอด', b: 'หายใจสม่ำเสมอ ไม่ต้องเหนื่อยหอบ', c: 'ย่อเข่าเล็กน้อย ก้าวออกข้างแล้วชิดเท้า แกว่งแขนตาม' },
    'heel-dig': { m: 'หน้าแข้ง · น่อง · ต้นขา', b: 'หายใจสม่ำเสมอ', c: 'แตะส้นเท้าไปข้างหน้า ปลายเท้าชี้ขึ้น สลับซ้าย-ขวา' },
    'low-knee': { m: 'ขา · แกนกลางลำตัว · หัวใจและปอด', b: 'หายใจสม่ำเสมอตามจังหวะ', c: 'ยกเข่าต่ำๆ จังหวะเร็ว ลงเท้าเบาๆ' },
    'shadow-boxing': { m: 'ไหล่ · แขน · แกนกลางลำตัว', b: 'หายใจออกสั้นๆ ทุกครั้งที่ต่อย', c: 'การ์ดไว้ที่หน้า ต่อยไม่สุดแขน (ไม่ล็อกศอก) บิดสะโพกตามเล็กน้อย' },
    'cat-cow': { f: 'ตอนโก่งหลัง (แมว): ตึงหลังส่วนบนและระหว่างสะบัก · ตอนแอ่นหลัง (วัว): ยืดหน้าท้องและอก', b: 'หายใจเข้าตอนแอ่นหลัง เงยหน้า · หายใจออกตอนโก่งหลัง ก้มหน้า', c: 'มืออยู่ใต้ไหล่ เข่าอยู่ใต้สะโพก ขยับช้าๆ ทีละข้อกระดูก' },
    'hip-9090': { f: 'ขาหน้า: ตึงสะโพกด้านนอก/ก้น · ขาหลัง: ตึงขาหนีบและสะโพกด้านใน', b: 'หายใจเข้าลึก หายใจออกช้าๆ ตอนโน้มตัวไปหาขาหน้า', c: 'นั่งพื้น เข่าทั้งสองงอ 90° แล้วล้มเข่าสลับซ้าย-ขวาช้าๆ' },
    'hip-flexor': { f: 'ตึงด้านหน้าสะโพกของขาที่คุกเข่า (ขาหลัง)', b: 'หายใจเข้าลึก หายใจออกตอนดันสะโพกไปข้างหน้า', c: 'บีบก้นข้างที่คุกเข่า ลำตัวตั้งตรง ไม่แอ่นหลัง' },
    'hamstring': { f: 'ตึงหลังต้นขาจนถึงหลังเข่า', b: 'หายใจออกช้าๆ ตอนก้มตัวลง ค้างไว้แล้วหายใจปกติ', c: 'ก้มจากสะโพก หลังยาว ไม่ต้องแตะปลายเท้าถ้ายังไม่ถึง ไม่เด้งตัว' },
    'shoulder-ankle': { f: 'รอบหัวไหล่ และข้อเท้า/น่อง', b: 'หายใจสบายๆ ตามจังหวะ', c: 'หมุนแขนเป็นวงกว้างช้าๆ ทั้งไปหน้าและหลัง เขย่งปลายเท้าขึ้น-ลง' }
  };
  const DEMO_ALIAS = {
    'วิดพื้น': 'push-up', 'ดึงข้อ': 'pull-up', 'สควอท': 'goblet-squat', 'squat': 'goblet-squat', 'ลันจ์': 'reverse-lunge', 'lunge': 'reverse-lunge',
    'สะพานสะโพก': 'glute-bridge', 'goblet squat': 'goblet-squat', 'push up': 'push-up', 'pull up': 'pull-up', 'romanian deadlift': 'rdl',
    'dead bug': 'dead-bug', 'reverse lunge': 'reverse-lunge', 'one-arm row': 'one-arm-row', 'dumbbell row': 'one-arm-row', 'floor press': 'floor-press',
    'glute bridge': 'glute-bridge', 'side plank': 'side-plank', 'marching': 'marching', 'side step': 'side-step', 'heel dig': 'heel-dig', 'low knee': 'low-knee',
    'shadow boxing': 'shadow-boxing', 'cat-cow': 'cat-cow', '90/90 hip': 'hip-9090', 'hip flexor': 'hip-flexor', 'hamstring': 'hamstring',
    'shoulder & ankle mobility': 'shoulder-ankle'
  };
  function demoKey(x) {
    if (!x) return '';
    const img = splitList(x.images).find(u => /^wk\/[a-z0-9-]+\.jpg$/.test(u));
    if (img) { const k = img.slice(3, -4); if (COACH[k]) return k; }
    const n = String(x.name || '').replace(/\(.*?\)/g, '').trim().toLowerCase();
    return DEMO_ALIAS[n] || (COACH[n] ? n : '');
  }
  function coachHtml(k) {
    const c = COACH[k];
    if (!c) return '';
    return '<div class="coach">' +
      (c.m ? '<div><b>💪 กล้ามเนื้อ</b> ' + esc(c.m) + '</div>' : '') +
      (c.f ? '<div><b>🎯 รู้สึกตึงที่</b> ' + esc(c.f) + '</div>' : '') +
      (c.b ? '<div><b>🌬️ หายใจ</b> ' + esc(c.b) + '</div>' : '') +
      (c.c ? '<div><b>✅ จุดสังเกต</b> ' + esc(c.c) + '</div>' : '') + '</div>';
  }
  const demoGif = k => 'wk/anim/' + k + '.gif?v=1';

  // จับเวลา: ใช้ได้เฉพาะวันเดียวกับที่เริ่ม (ค้างจากวันก่อนจะไม่โผล่)
  function timerFor(idx) {
    const t = ui.wkTimer;
    if (!t || t.idx !== idx) return null;
    if (t.date && t.date !== sessDate()) return null;
    return t;
  }
  // ================= ออกกำลังกาย =================
  const WDS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
  const WK_EMOJIS = ['💪', '🧗', '🪑', '🧱', '🦾', '🦵', '🚶', '🍑', '🦶', '🏃', '🚴', '🏊', '🧘', '🤸', '🏋️', '🥊'];
  const KIND_UNIT = { reps: 'ครั้ง', secs: 'วินาที', cardio: 'นาที', mins: 'นาที' };
  const isTimed = k => k === 'cardio' || k === 'mins'; // นับเป็นนาที 1 รอบ
  const wkPrograms = () => rows('WkPrograms').filter(p => p.owner === me && p.active !== '0').sort(pracOrder);
  const myExercises = () => rows('Exercises').filter(x => x.owner === me).sort((a, b) => (a.name < b.name ? -1 : 1));
  const progItems = p => { try { const a = JSON.parse(p.items || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const progBadge = p => (p.letter || '').trim() || ((p.name || '').match(/([A-Za-z0-9]+)\s*$/) || [])[1] || (p.name || '?').slice(0, 1);
  const exThumb = (x, size) => {
    const img = x && splitList(x.images)[0];
    return '<span class="wthumb" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.45) + 'px">' +
      (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : esc((x && x.emoji) || '🏋️')) + '</span>';
  };

  // แผนของวัน: ถ้าเริ่มบันทึกวันนั้นไปแล้วใช้แผนที่เก็บไว้ (แก้โปรแกรมภายหลังไม่กระทบย้อนหลัง)
  function planFor(date) {
    const snap = byId('WkSessions', me + '_' + date);
    if (snap && snap.deleted !== '1' && snap.plan) { try { const a = JSON.parse(snap.plan); if (Array.isArray(a)) return a; } catch (e) { /* ใช้แผนปัจจุบัน */ } }
    const dow = parseYmd(date).getDay(), out = [];
    wkPrograms().forEach(p => {
      if (!splitList(p.days).map(Number).includes(dow)) return;
      if (p.created_at && logicalDate(new Date(p.created_at)) > date) return; // ไม่นับวันก่อนสร้างโปรแกรม
      progItems(p).forEach(it => {
        const x = byId('Exercises', it.ex);
        if (!x || x.deleted === '1') return;
        const cardio = isTimed(x.kind);
        out.push({ pid: p.id, ex: it.ex, sets: cardio ? 1 : Math.max(1, Number(it.sets) || 1), target: Math.max(1, Number(it.target) || 1), rest: cardio ? 0 : (Number(it.rest) || 0) });
      });
    });
    return out;
  }
  const planNames = date => {
    const ids = [...new Set(planFor(date).map(it => it.pid))];
    return ids.map(id => { const p = byId('WkPrograms', id); return p ? p.name : ''; }).filter(Boolean).join(' + ');
  };
  const planBadges = date => [...new Set(planFor(date).map(it => it.pid))].map(id => { const p = byId('WkPrograms', id); return p ? progBadge(p) : ''; }).join('+');
  const wkLogsOf = () => rows('WkLogs').filter(l => l.owner === me);
  function itemLogs(it, date) {
    return wkLogsOf().filter(l => l.date === date && l.repair !== '1' && l.ex_id === it.ex && (l.program_id || '') === (it.pid || ''))
      .sort((a, b) => (Number(a.set_no) || 0) - (Number(b.set_no) || 0) || (a.logged_at < b.logged_at ? -1 : 1));
  }
  function dayStats(date) {
    const plan = planFor(date);
    let total = 0, done = 0, left = 0;
    plan.forEach(it => { const n = Math.min(it.sets, itemLogs(it, date).length); total += it.sets; done += n; if (n < it.sets) left++; });
    const s = byId('WkSessions', me + '_' + date);
    return { plan, total, done, left, ended: !!(s && s.deleted !== '1' && s.ended_at) };
  }
  function progStats(plan, pid, date) {
    let total = 0, done = 0, left = 0;
    plan.forEach(it => { if (it.pid !== pid) return; const n = Math.min(it.sets, itemLogs(it, date).length); total += it.sets; done += n; if (n < it.sets) left++; });
    return { total, done, left };
  }
  function ensureSnapshot(date) {
    const id = me + '_' + date, s = byId('WkSessions', id);
    if (!s || s.deleted === '1' || !s.plan) save('WkSessions', { id, owner: me, date, kind: 'normal', plan: JSON.stringify(planFor(date)), deleted: '' });
  }
  // คะแนนสัปดาห์ = เฉลี่ย % ของทุกท่า (ทำได้ ÷ เป้าทั้งสัปดาห์ ไม่เกิน 100% ต่อท่า)
  function weekScore(monday) {
    const targets = {}, doneBy = {}, doneNoRepair = {};
    for (let i = 0; i < 7; i++) planFor(addDays(monday, i)).forEach(it => { targets[it.ex] = (targets[it.ex] || 0) + it.sets * it.target; });
    const sun = addDays(monday, 6);
    wkLogsOf().forEach(l => {
      if (l.date < monday || l.date > sun || !(l.ex_id in targets)) return;
      const v = Number(l.value) || 0;
      doneBy[l.ex_id] = (doneBy[l.ex_id] || 0) + v;
      if (l.repair !== '1') doneNoRepair[l.ex_id] = (doneNoRepair[l.ex_id] || 0) + v;
    });
    const ids = Object.keys(targets);
    const score = ids.length ? ids.reduce((a, id) => a + Math.min(1, (doneBy[id] || 0) / targets[id]), 0) / ids.length * 100 : 0;
    return { has: ids.length > 0, score: Math.round(score * 10) / 10, targets, doneBy, doneNoRepair };
  }
  function wkStreak() {
    let n = 0, m = mondayOf(today());
    const cur = weekScore(m);
    if (cur.has && cur.score >= 80) n++;
    for (let i = 0; i < 104; i++) {
      m = addDays(m, -7);
      const w = weekScore(m);
      if (!w.has || w.score < 80) break;
      n++;
    }
    return n;
  }
  function needRepair() {
    const td = today();
    if (parseYmd(td).getDay() !== 0) return null;
    const w = weekScore(mondayOf(td));
    if (!w.has) return null;
    const rs = byId('WkSessions', me + '_' + td + '_repair');
    const started = rs && rs.deleted !== '1';
    const ended = started && rs.ended_at;
    if (ended) return null;
    if (w.score >= 80 && !started) return null;
    return w;
  }
  function lastResult(exId, beforeDate) {
    const logs = wkLogsOf().filter(l => l.ex_id === exId && l.repair !== '1' && l.date < beforeDate);
    if (!logs.length) return null;
    const d = logs.reduce((m, l) => (l.date > m ? l.date : m), '');
    const ls = logs.filter(l => l.date === d).sort((a, b) => (Number(a.set_no) || 0) - (Number(b.set_no) || 0));
    return { date: d, logs: ls };
  }
  const fmtLogs = (x, ls) => {
    if (!ls || !ls.length) return '';
    if (x && isTimed(x.kind)) { const l = ls[ls.length - 1]; return num(l.value) + ' นาที' + (l.distance ? ' · ' + num(l.distance) + ' กม.' : ''); }
    const w = ls.map(l => l.weight).filter(Boolean);
    return ls.map(l => num(l.value)).join(' · ') + (x && x.kind === 'secs' ? ' วิ' : '') + (w.length ? ' · ' + num(w[w.length - 1]) + ' กก.' : '');
  };

  // ----- แถวในหน้าวันนี้ -----
  function wkTodayRows() {
    const w = ui.who || me;
    if (!(w === me || w === 'A') || !wkPrograms().length) return '';
    const td = today();
    let h = '';
    const rep = needRepair();
    if (rep) {
      h += '<button class="wkrow repair" data-a="wkOpenRepair"><span class="pe">🔧</span><span class="pt"><span class="pn">ออกกำลังกาย · โปรแกรมซ่อม</span></span>' +
        '<span class="wkgo">เริ่มซ่อม ›</span></button>';
    }
    const st = dayStats(td);
    if (st.total) {
      if (st.ended) {
        h += '<button class="wkrow ok" data-a="wkOpen"><span class="pe">🏋️</span><span class="pt"><span class="pn" style="color:#4ade80">' +
          (st.done >= st.total ? 'ออกกำลังวันนี้ครบแล้ว' : 'จบการออกกำลังวันนี้แล้ว') + '</span><span class="pv">' + st.done + '/' + st.total + ' เซ็ต · ' + esc(planNames(td)) + '</span></span></button>';
      } else {
        const streak = wkStreak();
        const pids = [...new Set(st.plan.map(it => it.pid))];
        pids.forEach((pid, n) => {
          const p = byId('WkPrograms', pid) || {}, ps = progStats(st.plan, pid, td);
          const pct = Math.round(ps.done / Math.max(1, ps.total) * 100);
          const fire = n === 0 && streak ? ' <span class="fire">🔥' + streak + '</span>' : '';
          if (ps.done >= ps.total) {
            h += '<button class="wkrow ok" data-a="wkOpen" data-id="' + esc(pid) + '"><span class="pe">' + esc(progBadge(p) || '🏋️') + '</span><span class="pt"><span class="pn" style="color:#4ade80">' +
              esc(p.name || 'ออกกำลัง') + ' ✓' + fire + '</span><span class="pv">ครบแล้ว · ' + ps.total + ' เซ็ต</span></span></button>';
          } else {
            h += '<button class="wkrow" data-a="wkOpen" data-id="' + esc(pid) + '" style="background:linear-gradient(to right,rgba(249,115,22,.30) ' + pct + '%,var(--card) ' + pct + '%)">' +
              '<span class="pe">' + esc(progBadge(p) || '🏋️') + '</span><span class="pt"><span class="pn">' + esc(p.name || 'ออกกำลัง') + fire + '</span>' +
              '<span class="pv">' + ps.done + '/' + ps.total + ' เซ็ต · เหลือ ' + ps.left + ' ท่า</span></span>' +
              '<span class="wkgo">' + (ps.done ? 'ทำต่อ ›' : 'เริ่ม ›') + '</span></button>';
          }
        });
      }
    } else if (!rep) {
      let next = '';
      for (let i = 1; i <= 7 && !next; i++) { const d = addDays(td, i); if (planFor(d).length) next = (i === 1 ? 'พรุ่งนี้ ' : WDS[parseYmd(d).getDay()] + '. ') + planNames(d); }
      h += '<button class="wkrow rest" data-a="wkHome"><span class="pe">😴</span><span class="pt"><span class="pn" style="font-size:14px;color:var(--mute)">วันพัก' + (next ? ' · ' + esc(next) : '') + '</span></span></button>';
    }
    return h;
  }

  // ----- หน้ารวม (แท็บออกกำลังในเมนูฝึกฝน) -----
  function wkHomeBody() {
    const td = today(), mon = mondayOf(td);
    const ws = weekScore(mon), streak = wkStreak();
    const progs = wkPrograms();
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(mon, i), st = dayStats(d), isToday = d === td;
      let badge = planBadges(d), state = '';
      if (parseYmd(d).getDay() === 0 && d <= td && ws.has && (ws.score < 80 || byId('WkSessions', me + '_' + d + '_repair'))) { badge = badge ? badge + '+🔧' : '🔧'; }
      if (!st.total && badge.indexOf('🔧') < 0) state = 'พัก';
      else if (st.total && (st.done >= st.total)) state = '✓';
      else if (st.ended) state = st.done + '/' + st.total;
      else if (isToday) state = 'วันนี้';
      else if (d < td && st.total) state = st.done ? st.done + '/' + st.total : 'พลาด';
      days.push('<button class="wkday' + (isToday ? ' today' : '') + '" data-a="wkOpenDay" data-id="' + d + '"><span class="small">' + WDS[parseYmd(d).getDay()] + '</span>' +
        '<span class="b" style="color:' + (badge.indexOf('🔧') >= 0 ? '#fca5a5' : badge ? '#fdba74' : '#615148') + '">' + (esc(badge) || '–') + '</span>' +
        '<span class="small" style="font-size:11px;color:' + (state === '✓' ? '#4ade80' : state === 'พลาด' ? '#f87171' : 'var(--mute)') + '">' + state + '</span></button>');
    }
    const st = dayStats(td);
    const rep = needRepair();
    const repairs = rows('WkSessions').filter(s => s.owner === me && s.kind === 'repair');
    const repPassed = repairs.filter(s => weekScore(mondayOf(s.date)).score >= 80).length;
    const exs = myExercises();
    return '<section class="wkweek"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">' +
      '<span style="font-size:15px;font-weight:600">สัปดาห์นี้ · ' + thDate(mon, false).replace(/^\S+ /, '') + '–' + thDate(addDays(mon, 6), false).replace(/^\S+ /, '') + '</span>' +
      '<span style="font-size:13px;color:#fdba74;font-weight:600">🔥 ต่อเนื่อง ' + streak + ' สัปดาห์</span></div>' +
      '<div class="wkdays">' + days.join('') + '</div><div class="small" style="margin-top:-4px">แตะวันเพื่อดูหรือทำย้อนหลัง</div>' +
      (ws.has ? '<div style="display:flex;align-items:center;gap:10px">' + scoreBar(ws.score, 8) + '<span style="font-size:13px;font-weight:700;flex:none">คะแนน ' + num(ws.score) + '%</span></div>' +
        '<div class="small" style="line-height:1.5">คะแนน = เฉลี่ย % ของทุกท่า (ทำได้ ÷ เป้าทั้งสัปดาห์) · ถึง 80% = ผ่าน ได้ 🔥 · ถ้าเช้าวันอาทิตย์ยังไม่ถึงจะมีโปรแกรมซ่อม</div>' : '') +
      (rep ? '<button class="btn" style="background:#7f1d1d;color:#fecaca;width:100%" data-a="wkOpenRepair">🔧 เริ่มโปรแกรมซ่อม ›</button>'
        : st.total ? '<button class="btn" style="background:#f97316;color:#111;width:100%" data-a="wkOpen">' + (st.done >= st.total || st.ended ? 'ดูการออกกำลังวันนี้' : (st.done ? 'ทำต่อ: ' : 'เริ่ม: ') + esc(planNames(td)) + ' ›') + '</button>' : '') +
      '</section>' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><h2 class="sec" style="font-size:15px;color:var(--text)">โปรแกรมของฉัน ' + userEmoji(me) + '</h2>' +
      '<button class="btn soft" data-a="wkAddProg">+ โปรแกรม</button></div>' +
      (progs.length ? progs.map(p => {
        const its = progItems(p);
        const sets = its.reduce((a, it) => { const x = byId('Exercises', it.ex); return a + (x && isTimed(x.kind) ? 1 : Number(it.sets) || 1); }, 0);
        return '<button class="row" data-a="wkEditProg" data-id="' + p.id + '"><span class="wbadge">' + esc(progBadge(p)) + '</span>' +
          '<div class="main"><div class="title" style="font-size:15px;font-weight:600">' + esc(p.name) + '</div><div class="small">' + its.length + ' ท่า · ' + sets + ' เซ็ต</div></div>' +
          '<span class="r">' + (splitList(p.days).map(Number).sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => WDS[d] + '.').join(' ') || 'ยังไม่เลือกวัน') + '</span></button>';
      }).join('') : emptyBox('ยังไม่มีโปรแกรม กด "+ โปรแกรม" เพื่อสร้าง เช่น โปรแกรม A วันจันทร์ พุธ')) +
      '<button class="btn" style="background:none;border:1px dashed var(--line);color:var(--acc-text);font-size:14px;height:42px" data-a="openImport">นำเข้าแผนออกกำลัง 30 + 30 นาที</button>' +
      (repairs.length ? '<div class="row"><span class="wbadge" style="background:#fca5a5">🔧</span><div class="main"><div class="title" style="font-size:15px;font-weight:600">โปรแกรมซ่อม</div>' +
        '<div class="small">ซ่อมไป ' + repairs.length + ' ครั้ง · ผ่านหลังซ่อม ' + repPassed + '/' + repairs.length + '</div></div><span class="r">อา. (เมื่อไม่ถึง 80%)</span></div>' : '') +
      (exs.length ? '<h2 class="sec" style="font-size:15px;color:var(--text);margin-top:4px">ท่าทั้งหมด · แตะดูพัฒนาการ</h2>' + exs.map(x => {
        const tot = exTotals(x.id).slice(-6);
        const max = Math.max(1, ...tot.map(t => t.v));
        const tr = exTrend(x.id);
        const lr = lastResult(x.id, '9999');
        return '<button class="row" style="padding:8px 12px" data-a="wkEx" data-id="' + x.id + '">' + exThumb(x, 44) +
          '<div class="main"><div style="font-size:15px">' + esc(x.name) + '</div><div class="small">' + (lr ? 'ครั้งก่อน ' + fmtLogs(x, lr.logs) : 'ยังไม่มีบันทึก') + '</div></div>' +
          '<span class="spark">' + tot.map((t, i) => '<span style="height:' + Math.round(6 + t.v / max * 20) + 'px;background:' + (i === tot.length - 1 ? '#4ade80' : '#8a5a3d') + '"></span>').join('') + '</span>' +
          '<span style="font-size:12px;font-weight:600;width:42px;text-align:right;flex:none;color:' + (tr > 0 ? '#4ade80' : tr < 0 ? '#f87171' : 'var(--mute)') + '">' + (tr === null ? '' : (tr > 0 ? '+' : '') + tr + '%') + '</span></button>';
      }).join('') : '');
  }
  function scoreBar(score, h) {
    const ok = score >= 80;
    return '<div class="sbar" style="height:' + h + 'px"><div style="width:' + Math.min(100, score) + '%;background:' + (ok ? '#22c55e' : '#f97316') + '"></div><i></i></div>';
  }
  // ยอดรวมต่อวันของท่า (ไม่รวมการซ่อม) ใช้ทำกราฟ
  function exTotals(exId) {
    const by = {};
    wkLogsOf().forEach(l => { if (l.ex_id === exId && l.repair !== '1') by[l.date] = (by[l.date] || 0) + (Number(l.value) || 0); });
    return Object.keys(by).sort().map(d => ({ d, v: by[d] }));
  }
  function exTrend(exId) {
    const t = exTotals(exId);
    if (t.length < 2) return null;
    const recent = t.slice(-3), older = t.slice(-7, -3);
    if (!older.length) return Math.round((t[t.length - 1].v - t[0].v) / Math.max(1, t[0].v) * 100);
    const a = recent.reduce((s, x) => s + x.v, 0) / recent.length, b = older.reduce((s, x) => s + x.v, 0) / older.length;
    return Math.round((a - b) / Math.max(1, b) * 100);
  }

  // ----- หน้าพัฒนาการรายท่า -----
  function viewWkEx() {
    const x = byId('Exercises', ui.exId);
    if (!x) { ui.view = 'training'; return viewTraining(); }
    const tot = exTotals(x.id), last14 = tot.slice(-14);
    const max = Math.max(1, ...last14.map(t => t.v));
    const logs = wkLogsOf().filter(l => l.ex_id === x.id && l.repair !== '1');
    const best = logs.reduce((m, l) => Math.max(m, Number(l.value) || 0), 0);
    const bestLog = logs.find(l => Number(l.value) === best);
    const tr = exTrend(x.id);
    const dates = [...new Set(logs.map(l => l.date))].sort().reverse().slice(0, 20);
    const unit = KIND_UNIT[x.kind || 'reps'];
    const imgs = splitList(x.images);
    return '<main class="page nofilter">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin:-6px 0 -8px">' +
      '<button class="icon-btn" data-a="wkExBack" style="color:var(--acc-text);width:auto;gap:2px;margin-left:-6px">' + ICON.back + (ui.exFrom === 'wksession' ? 'กลับไปออกกำลัง' : 'ออกกำลัง') + '</button>' +
      '<button class="skip" data-a="wkEditEx" data-id="' + x.id + '">แก้ไขท่า</button></div>' +
      '<h1 style="margin:0;font-size:24px">' + esc(x.emoji || '') + ' ' + esc(x.name) + '</h1>' +
      (demoKey(x) ? '<button class="demo big" data-a="exDemo">' + (ui.exDemo ? '<img src="' + demoGif(demoKey(x)) + '" alt="ท่าแบบขยับ"><span class="small">แตะเพื่อหยุด</span>'
        : '<img src="wk/anim/' + demoKey(x) + '.gif?v=1" alt="" style="display:none"><span class="demo-play">▶</span><span class="small">แตะเพื่อดูท่าขยับ</span>') + '</button>' + coachHtml(demoKey(x)) : '') +
      (imgs.length ? '<div class="imgs">' + imgs.map(u => '<button data-a="imgView" data-src="' + esc(u.replace(/sz=w\d+/, 'sz=w2000')) + '"><img src="' + esc(u) + '" alt="รูปท่า" loading="lazy"></button>').join('') + '</div>' : '') +
      (x.detail ? '<p style="margin:0;font-size:14px;color:#c9bbb3;line-height:1.55;white-space:pre-wrap">' + esc(x.detail) + '</p>' : '') +
      '<div class="grid" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' +
      '<div class="stat"><div class="small">ดีที่สุด/เซ็ต</div><div class="big" style="font-size:22px">' + (best ? num(best) : '–') + '</div><div class="small" style="font-size:11px">' + (bestLog ? thDate(bestLog.date, false) : unit) + '</div></div>' +
      '<div class="stat"><div class="small">รวมครั้งล่าสุด</div><div class="big" style="font-size:22px">' + (tot.length ? num(tot[tot.length - 1].v) : '–') + '</div><div class="small" style="font-size:11px;color:' + (tr > 0 ? '#4ade80' : 'var(--mute)') + '">' + (tr === null ? unit : (tr > 0 ? '↑ ' : '') + tr + '%') + '</div></div>' +
      '<div class="stat"><div class="small">ทำมาแล้ว</div><div class="big" style="font-size:22px">' + tot.length + '</div><div class="small" style="font-size:11px">วัน</div></div></div>' +
      (last14.length ? '<section class="wkweek"><div style="display:flex;justify-content:space-between"><span style="font-size:15px;font-weight:600">แนวโน้ม · ' + unit + 'รวมต่อวัน</span><span class="small">' + last14.length + ' ครั้งล่าสุด</span></div>' +
        '<div class="chart">' + last14.map((t, i) => '<div><span>' + num(t.v) + '</span><i style="height:' + Math.round(t.v / max * 100) + '%;background:' + (i === last14.length - 1 ? '#4ade80' : '#b8764f') + '"></i></div>').join('') + '</div>' +
        '<div style="display:flex;justify-content:space-between" class="small"><span>' + thDate(last14[0].d, false) + '</span><span>' + thDate(last14[last14.length - 1].d, false) + '</span></div></section>' : emptyBox('ยังไม่มีบันทึกของท่านี้')) +
      (dates.length ? group('ประวัติ (ไม่รวมการซ่อม)', dates.map(d => {
        const ls = logs.filter(l => l.date === d).sort((a, b) => (Number(a.set_no) || 0) - (Number(b.set_no) || 0));
        return '<div class="row" style="font-size:14px"><span style="width:96px;color:var(--mute);flex:none">' + thDate(d, false) + '</span><span style="flex:1">' + fmtLogs(x, ls) + '</span>' +
          '<strong>' + num(ls.reduce((a, l) => a + (Number(l.value) || 0), 0)) + '</strong></div>';
      }).join('')) : '') +
      (ui.exFrom === 'wksession' ? '<button class="btn" style="height:50px;background:#f97316;color:#111" data-a="wkExBack">‹ กลับไปการออกกำลังของ' + (sessDate() === today() ? 'วันนี้' : ' ' + thDate(sessDate())) + '</button>' : '') +
      '</main>';
  }

  // ----- หน้าระหว่างออกกำลัง -----
  const sessDate = () => ui.wkDate || today();
  function viewWkSession() {
    const td = sessDate(), st = dayStats(td), back = ui.wkDate ? 'wkHome' : 'wkBackToday';
    if (!st.plan.length) {
      return '<main class="page nofilter"><div class="hdr" style="align-items:center;justify-content:flex-start"><button class="icon-btn" data-a="' + back + '" style="color:var(--acc-text);margin-left:-12px">' + ICON.back + '</button><h1>ออกกำลัง</h1></div>' +
        emptyBox((td === today() ? 'วันนี้' : thDate(td)) + ' ไม่มีโปรแกรม เป็นวันพัก 😴') + '</main>';
    }
    const fp = ui.wkPid && st.plan.some(it => it.pid === ui.wkPid) ? ui.wkPid : null, fprog = fp ? byId('WkPrograms', fp) : null;
    const items = st.plan.map((it, idx) => ({ it, idx, logs: itemLogs(it, td), x: byId('Exercises', it.ex) || { name: '(ท่าที่ถูกลบ)', kind: 'reps' } })).filter(o => !fp || o.it.pid === fp);
    const shown = fp ? progStats(st.plan, fp, td) : st;
    items.sort((a, b) => (a.logs.length >= a.it.sets) - (b.logs.length >= b.it.sets) || a.idx - b.idx);
    const first = wkLogsOf().filter(l => l.date === td && l.repair !== '1').reduce((m, l) => (!m || l.logged_at < m ? l.logged_at : m), '');
    const pct = Math.round(shown.done / Math.max(1, shown.total) * 100);
    const card = ({ it, idx, logs, x }) => {
      const complete = logs.length >= it.sets;
      const dk = demoKey(x), demoOpen = dk && ui.wkDemo === idx;
      const lr = lastResult(it.ex, td);
      const unit = KIND_UNIT[x.kind || 'reps'];
      let body = '';
      if (x.kind === 'cardio') {
        const l = logs[0];
        if (l) body = '<button class="wkset done" style="width:100%" data-a="wkEditSet" data-id="' + l.id + '">✓ ' + num(l.value) + ' นาที' + (l.distance ? ' · ' + num(l.distance) + ' กม.' : '') + ' · แตะเพื่อแก้</button>';
        else {
          const t = timerFor(idx);
          const sec = t ? Math.floor((t.acc + (t.start ? Date.now() - t.start : 0)) / 1000) : 0;
          body = '<div style="display:flex;align-items:center;gap:10px"><span class="wktimer" id="wk-timer-' + idx + '">' + pad(Math.floor(sec / 60)) + ':' + pad(sec % 60) + '</span>' +
            '<button class="btn" style="background:' + (t && t.start ? '#fca5a5' : '#86efac') + ';color:#111" data-a="wkTimer" data-id="' + idx + '">' + (t && t.start ? 'หยุด' : t ? 'ต่อ' : 'เริ่มจับเวลา') + '</button>' + (t ? '<button class="icon-btn wkreset" data-a="wkTimerReset" data-id="' + idx + '" aria-label="รีเซ็ตเวลา">' + ICON.reset + '</button>' : '') + '</div>' +
            '<div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:8px"><label class="small" style="display:flex;flex-direction:column;gap:4px">เวลา (นาที)<input id="cm-' + idx + '" class="inp" style="height:40px;font-size:16px" type="number" inputmode="decimal" value="' + (t ? Math.max(1, Math.round(sec / 60)) : it.target) + '"></label>' +
            '<label class="small" style="display:flex;flex-direction:column;gap:4px">ระยะทาง (กม.) ไม่ใส่ก็ได้<input id="cd-' + idx + '" class="inp" style="height:40px;font-size:16px" type="number" inputmode="decimal" step="any" placeholder="เช่น 3.5"></label></div>' +
            '<button class="btn" style="background:#166534;color:#dcfce7" data-a="wkSaveCardio" data-id="' + idx + '">บันทึกคาร์ดิโอ</button>';
        }
      } else {
        const lastW = (logs.length ? logs[logs.length - 1].weight : '') || (lr ? (lr.logs.map(l => l.weight).filter(Boolean).pop() || '') : '');
        const adj = ui.wkAdj[idx] !== undefined ? ui.wkAdj[idx] : (logs.length ? Number(logs[logs.length - 1].value) || it.target : it.target);
        const tm = timerFor(idx);
        const tsec = tm ? Math.floor((tm.acc + (tm.start ? Date.now() - tm.start : 0)) / 1000) : 0;
        body = (x.kind === 'mins' && logs.length < it.sets ? '<div style="display:flex;align-items:center;gap:10px"><span class="wktimer" style="font-size:26px" id="wk-timer-' + idx + '">' + pad(Math.floor(tsec / 60)) + ':' + pad(tsec % 60) + '</span>' +
          '<button class="btn" style="height:40px;background:' + (tm && tm.start ? '#fca5a5' : '#86efac') + ';color:#111" data-a="wkTimer" data-id="' + idx + '">' + (tm && tm.start ? 'หยุด' : tm ? 'ต่อ' : 'จับเวลา') + '</button>' + (tm ? '<button class="icon-btn wkreset" data-a="wkTimerReset" data-id="' + idx + '" aria-label="รีเซ็ตเวลา">' + ICON.reset + '</button>' : '') + '</div>' : '') +
          (x.weight === '1' ? '<label class="small" style="display:flex;align-items:center;gap:8px">น้ำหนัก (กก.)<input id="wt-' + idx + '" class="inp" style="height:38px;width:90px;font-size:16px" type="number" inputmode="decimal" step="any" value="' + esc(ui.wkWeight[idx] !== undefined ? ui.wkWeight[idx] : lastW) + '"></label>' : '') +
          '<div class="wksets">' + Array.from({ length: it.sets }, (_, i) => {
            const l = logs[i];
            if (l) return '<button class="wkset ' + (Number(l.value) >= it.target ? 'done' : 'under') + '" data-a="wkEditSet" data-id="' + l.id + '">' + num(l.value) + '</button>';
            if (i === logs.length) return '<div class="wkstep"><button data-a="wkAdj" data-id="' + idx + '" data-v="-1" aria-label="ลด">−</button>' +
              '<button class="go" data-a="wkSaveSet" data-id="' + idx + '" data-v="' + adj + '" aria-label="บันทึกเซ็ตนี้">' + num(adj) + '</button>' +
              '<button data-a="wkAdj" data-id="' + idx + '" data-v="1" aria-label="เพิ่ม">+</button></div>';
            return '<span class="wkset todo">' + num(it.target) + '</span>';
          }).join('') + '</div>';
      }
      return '<div class="wkcard' + (complete ? ' complete' : '') + '"><div style="display:flex;gap:12px;align-items:center">' +
        (dk ? '<button class="demo-thumb" data-a="wkDemo" data-id="' + idx + '" aria-label="ดูท่าขยับ">' + exThumb(x, 56) + '<i>' + (demoOpen ? '■' : '▶') + '</i></button>'
          : '<button data-a="wkEx" data-id="' + it.ex + '" aria-label="ดูรูปและพัฒนาการ">' + exThumb(x, 56) + '</button>') +
        '<div style="flex:1;min-width:0"><button data-a="wkEx" data-id="' + it.ex + '" style="font-size:16px;font-weight:600;text-align:left">' + esc(x.name) + ' <span class="small" style="color:var(--acc-text)">›</span></button>' + (complete ? ' <span class="small" style="color:#4ade80">✓ ครบ</span>' : '') +
        '<div class="small">' + (isTimed(x.kind) ? 'เป้า ' + num(it.target) + ' นาที' : it.sets + ' เซ็ต × ' + num(it.target) + ' ' + unit + (it.rest ? ' · พัก ' + it.rest + ' วิ' : '')) + '</div>' +
        (lr ? '<div class="small" style="color:#99877d">ครั้งก่อน: ' + fmtLogs(x, lr.logs) + '</div>' : '') + '</div></div>' +
        (demoOpen ? '<button class="demo" data-a="wkDemo" data-id="' + idx + '"><img src="' + demoGif(dk) + '" alt="ท่า ' + esc(x.name) + ' แบบขยับ"><span class="small">แตะเพื่อหยุด</span></button>' + coachHtml(dk) : '') +
        body + '</div>';
    };
    return '<main class="page nofilter">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin:-6px 0 -10px">' +
      '<button class="icon-btn" data-a="' + back + '" style="color:var(--acc-text);width:auto;gap:2px;margin-left:-6px">' + ICON.back + 'กลับ</button>' +
      '<span class="small">' + (first ? '⏱ เริ่ม ' + timeText(first) : '') + '</span></div>' +
      '<header><h1 style="margin:0;font-size:22px">' + esc(fprog ? fprog.name : planNames(td)) + '</h1>' +
      (fp ? '<button class="small" data-a="wkOpen" style="color:var(--acc-text);text-align:left">ดูทั้งวัน (' + esc(planNames(td)) + ') › ' + st.done + '/' + st.total + ' เซ็ต</button>' : '') +
      (td !== today() ? '<div class="wkdone" style="background:#2a1f12;color:#fdba74">ทำย้อนหลังของ ' + thDate(td) + ' · บันทึกจะนับเป็นของวันนั้น</div>' : '') +
      '<div class="small">' + thDate(td) + ' · ปรับ − / + ให้ตรงกับที่ทำได้ แล้วแตะตัวเลขสีส้มเพื่อบันทึก · แตะเลขที่บันทึกแล้วเพื่อแก้</div></header>' +
      '<div style="display:flex;align-items:center;gap:10px"><div class="pbar-bg" style="height:10px"><div style="width:' + pct + '%;background:#f97316"></div></div>' +
      '<span style="font-size:14px;font-weight:700;flex:none">' + shown.done + '/' + shown.total + ' เซ็ต</span></div>' +
      (fp && shown.done >= shown.total ? '<div class="wkdone">✓ ' + esc(fprog.name) + ' ครบแล้ว</div>' : '') +
      (st.ended ? '<div class="wkdone">✓ จบการออกกำลังวันนี้แล้ว · ยังบันทึกเพิ่มได้</div>' : '') +
      items.map(card).join('') +
      (fp ? '<button class="btn" style="height:50px;background:#166534;color:#dcfce7" data-a="' + back + '">' + (shown.done >= shown.total ? 'เสร็จ · กลับ' : 'พักไว้ก่อน · กลับ') + '</button>'
        : '<div style="display:flex;gap:8px"><button class="btn" style="flex:1;height:50px;background:#166534;color:#dcfce7" data-a="wkEnd">จบการออกกำลังวันนี้</button>' +
      '<button class="btn" style="width:96px;height:50px;background:none;border:1px solid var(--line)" data-a="' + back + '">กลับ</button></div>') +
      '</main>' + restBar();
  }
  function restBar() {
    if (!ui.rest || ui.rest <= Date.now()) return '';
    const s = Math.ceil((ui.rest - Date.now()) / 1000);
    return '<div class="restbar"><span class="small">พักก่อนเซ็ตถัดไป</span><strong id="rest-left">' + Math.floor(s / 60) + ':' + pad(s % 60) + '</strong>' +
      '<button class="btn soft" style="height:36px" data-a="wkSkipRest">ข้าม</button></div>';
  }

  // ----- หน้าโปรแกรมซ่อม -----
  function viewWkRepair() {
    const td = today(), mon = mondayOf(td), w = weekScore(mon);
    const rs = byId('WkSessions', me + '_' + td + '_repair');
    // ท่าที่ไม่ครบตอนเริ่มซ่อม (ไม่นับที่ซ่อมไปแล้ววันนี้) ยังแสดงอยู่แม้ซ่อมครบแล้ว
    const repToday = {};
    wkLogsOf().forEach(l => { if (l.repair === '1' && l.date === td) repToday[l.ex_id] = (repToday[l.ex_id] || 0) + (Number(l.value) || 0); });
    const list = Object.keys(w.targets).map(ex => {
      const target = w.targets[ex], all = w.doneBy[ex] || 0;
      return { ex, target, before: target - (all - (repToday[ex] || 0)), left: Math.max(0, target - all), fixed: repToday[ex] || 0, x: byId('Exercises', ex) };
    }).filter(r => r.before > 0 && r.x);
    list.sort((a, b) => (a.left === 0) - (b.left === 0) || b.left / b.target - a.left / a.target);
    const passed = w.score >= 80;
    return '<main class="page nofilter">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin:-6px 0 -10px">' +
      '<button class="icon-btn" data-a="nav" data-v="today" style="color:var(--acc-text);width:auto;gap:2px;margin-left:-6px">' + ICON.back + 'กลับ</button>' +
      '<span class="small">สัปดาห์ ' + thDate(mon, false) + ' – ' + thDate(addDays(mon, 6), false) + '</span></div>' +
      '<header style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><h1 style="margin:0;font-size:22px">🔧 โปรแกรมซ่อม</h1>' +
      (passed ? '<span class="passtag">✓ ผ่านแล้ว</span>' : '') + '</header>' +
      '<div class="small">มีเฉพาะท่าที่ยังไม่ครบเป้าสัปดาห์ เรียงจากท่าที่ขาดมากสุด · ปรับ − / + แล้วแตะตัวเลขเพื่อบันทึก' + (passed ? ' · ผ่านแล้ว จะทำต่อให้ครบก็ได้' : '') + '</div>' +
      '<section class="wkweek"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="sub">คะแนนรวมสัปดาห์นี้</span>' +
      '<span style="font-size:22px;font-weight:700;color:' + (passed ? '#4ade80' : '#fca5a5') + '">' + num(w.score) + '%</span></div>' + scoreBar(w.score, 14) +
      '<div class="sbar-l"><span>0</span><span style="left:80%;transform:translateX(-50%);color:#fff">80 ผ่าน</span><span style="right:0;left:auto">100</span></div></section>' +
      (list.length ? list.map(r => {
        const unit = isTimed(r.x.kind) ? ' นาที' : r.x.kind === 'secs' ? ' วิ' : '';
        const key = 'r' + r.ex;
        const val = ui.wkAdj[key] !== undefined ? ui.wkAdj[key] : r.left;
        return '<div class="row" style="padding:8px 8px 8px 12px;opacity:' + (r.left ? 1 : 0.6) + '">' + exThumb(r.x, 36) +
          '<div class="main"><div style="font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(r.x.name) + '</div>' +
          '<div class="small" style="color:' + (r.left ? 'var(--mute)' : '#4ade80') + '">' + (r.left ? 'ขาดอีก ' + num(r.left) + unit + (r.fixed ? ' · ซ่อมไปแล้ว ' + num(r.fixed) : '') + ' · ' + Math.round(r.left / r.target * 100) + '% ของเป้า' : 'ซ่อมครบแล้ว (+' + num(r.fixed) + unit + ')') + '</div></div>' +
          (r.left ? '<div class="wkstep"><button data-a="wkRAdj" data-id="' + r.ex + '" data-v="-1" aria-label="ลด">−</button><button class="go" data-a="wkRSave" data-id="' + r.ex + '" data-v="' + val + '">' + num(val) + '</button>' +
            '<button data-a="wkRAdj" data-id="' + r.ex + '" data-v="1" aria-label="เพิ่ม">+</button></div>' : '<span class="wkset done" style="padding:0 12px">✓ ครบ</span>') + '</div>';
      }).join('') : emptyBox('ทุกท่าครบเป้าแล้ว')) +
      '<div class="small" style="line-height:1.5">จำนวนที่ซ่อมนับเข้าคะแนนสัปดาห์ แต่ไม่นำไปคิดในสถิติ/กราฟพัฒนาการของท่า</div>' +
      '<div style="display:flex;gap:8px"><button class="btn" style="flex:1;height:50px;background:#166534;color:#dcfce7" data-a="wkEndRepair">จบการซ่อม</button>' +
      '<button class="btn" style="width:96px;height:50px;background:none;border:1px solid var(--line)" data-a="nav" data-v="today">กลับ</button></div>' +
      (rs && rs.ended_at ? '<div class="wkdone">จบการซ่อมแล้ว</div>' : '') + '</main>';
  }

  // ----- ฟอร์มโปรแกรม / ท่า / แก้เซ็ต -----
  function sheetWkProg() {
    const f = form;
    return sheetTop(f.id ? 'แก้ไขโปรแกรม' : 'โปรแกรมใหม่', 'wkSaveProg') + '<div class="form">' +
      '<div style="display:flex;gap:10px"><div class="field" style="flex:1"><label for="f-title">ชื่อโปรแกรม</label><input id="f-title" class="inp" value="' + esc(f.title) + '" placeholder="เช่น โปรแกรม A · ช่วงบน" autocomplete="off"></div>' +
      '<div class="field" style="width:84px"><label for="p-letter">ตัวย่อ</label><input id="p-letter" class="inp" maxlength="4" value="' + esc(f.letter) + '" placeholder="A"></div></div>' +
      '<div class="field"><div class="lb">วันที่ทำโปรแกรมนี้</div><div class="wdays" style="padding:0">' +
      [1, 2, 3, 4, 5, 6, 0].map(d => '<button class="' + (f.days.includes(d) ? 'on' : '') + '" style="' + (f.days.includes(d) ? 'background:#f97316;border-color:#f97316;color:#111' : '') + '" data-a="wkDay" data-id="' + d + '">' + WDS[d] + '</button>').join('') + '</div></div>' +
      '<div class="field"><div class="lb">ท่าในโปรแกรม (ใช้ ↑ ↓ สลับลำดับ)</div>' +
      (f.items.length ? f.items.map((it, i) => {
        const x = byId('Exercises', it.ex) || {};
        const unit = KIND_UNIT[x.kind || 'reps'];
        return '<div class="row" style="padding:6px 6px 6px 10px">' + exThumb(x, 40) +
          '<div class="main"><div style="font-size:15px">' + esc(x.name || '?') + '</div><div class="small">' + (isTimed(x.kind) ? 'เป้า ' + it.target + ' นาที' : it.sets + ' × ' + it.target + ' ' + unit + (it.rest ? ' · พัก ' + it.rest + ' วิ' : '')) + (x.weight === '1' ? ' · มีน้ำหนัก' : '') + '</div></div>' +
          '<button class="mini" data-a="wkItemMove" data-id="' + i + '" data-v="-1" aria-label="เลื่อนขึ้น"' + (i ? '' : ' disabled') + '>↑</button>' +
          '<button class="mini" data-a="wkItemMove" data-id="' + i + '" data-v="1" aria-label="เลื่อนลง"' + (i < f.items.length - 1 ? '' : ' disabled') + '>↓</button>' +
          '<button class="mini" style="color:var(--acc-text);width:40px" data-a="wkItemEdit" data-id="' + i + '">แก้</button>' +
          '<button class="mini" style="color:#fca5a5" data-a="wkItemDel" data-id="' + i + '" aria-label="เอาออก">✕</button></div>';
      }).join('') : '<div class="small">ยังไม่มีท่า</div>') +
      '<button class="btn soft" style="height:44px" data-a="wkItemEdit" data-id="-1">+ เพิ่มท่า (ท่าใหม่ หรือเลือกจากท่าที่มี)</button></div>' +
      '<div class="small">เอาท่าออกจากโปรแกรมได้ ประวัติกับกราฟของท่ายังอยู่ ใส่กลับเมื่อไรก็ต่อจากเดิม</div>' +
      (f.id ? '<button class="btn danger" data-a="wkDelProg">ลบโปรแกรมนี้</button>' : '') + '</div>';
  }
  function sheetWkItem() {
    const f = form;
    const exs = myExercises();
    const isNew = !f.exId;
    const stepper = (id, label, v, unit) => '<div class="frow"><span class="flabel">' + label + '</span><div class="stepper"><button data-a="wkNum" data-id="' + id + '" data-v="-1" aria-label="ลด">−</button>' +
      '<strong>' + v + '</strong><button data-a="wkNum" data-id="' + id + '" data-v="1" aria-label="เพิ่ม">+</button></div><span class="small" style="flex:1">' + unit + '</span></div>';
    const tiles = f.imgs.map((u, i) => '<div class="thumb"><img src="' + esc(u) + '" alt=""><button data-a="rmImg" data-id="o' + i + '" aria-label="ลบรูป">✕</button></div>')
      .concat(f.newImgs.map((u, i) => '<div class="thumb"><img src="' + u + '" alt=""><button data-a="rmImg" data-id="n' + i + '" aria-label="ลบรูป">✕</button></div>'));
    return sheetTop(f.exOnly ? 'แก้ไขท่า' : (f.itemIdx >= 0 ? 'แก้ไขท่าในโปรแกรม' : 'เพิ่มท่า'), 'wkSaveItem') + '<div class="form">' +
      (!f.exOnly && exs.length ? '<div class="field"><label for="f-exsel">ท่า</label><label class="datebtn" style="height:46px">' + (isNew ? '＋ ท่าใหม่' : esc((byId('Exercises', f.exId) || {}).name || '')) +
        '<select id="f-exsel"><option value="">＋ ท่าใหม่</option>' + exs.map(x => '<option value="' + x.id + '"' + (x.id === f.exId ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label></div>' : '') +
      '<div style="display:flex;gap:10px;align-items:flex-end"><span class="av" style="width:52px;height:52px;font-size:28px">' + esc(f.emoji) + '</span>' +
      '<div class="field" style="flex:1"><label for="f-title">ชื่อท่า</label><input id="f-title" class="inp" value="' + esc(f.title) + '" placeholder="เช่น วิดพื้น" autocomplete="off"></div></div>' +
      '<div class="emojis" style="grid-template-columns:repeat(8,1fr)">' + WK_EMOJIS.map(e => '<button class="' + (f.emoji === e ? 'on' : '') + '" style="font-size:20px" data-a="wkEmoji" data-id="' + e + '">' + e + '</button>').join('') + '</div>' +
      '<div class="fbox"><div class="frow"><span class="flabel">นับแบบ</span><div class="grid" style="flex:1;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:6px 0">' +
      [['reps', 'ครั้ง'], ['secs', 'วินาที'], ['mins', 'นาที (จับเวลา)'], ['cardio', 'คาร์ดิโอ + ระยะทาง']].map(([k, l]) => '<button class="wopt ' + (f.xkind === k ? 'on' : '') + '" data-a="wkKind" data-id="' + k + '">' + l + '</button>').join('') + '</div></div>' +
      (f.exOnly ? '' : (isTimed(f.xkind) ? stepper('target', 'เป้าเวลา', f.target, 'นาที') :
        stepper('sets', 'จำนวนเซ็ต', f.sets, 'เซ็ต') + stepper('target', 'เป้าต่อเซ็ต', f.target, KIND_UNIT[f.xkind]) + stepper('rest', 'พักระหว่างเซ็ต', f.rest, 'วินาที'))) +
      (!isTimed(f.xkind) ? '<div class="frow"><span class="flabel">น้ำหนัก</span><button class="wopt' + (f.weight ? ' on' : '') + '" style="flex:1" data-a="wkWeightToggle">' + (f.weight ? '✓ ถามน้ำหนักทุกเซ็ต' : 'ไม่ใช้น้ำหนัก (แตะเพื่อเปิด)') + '</button></div>' : '') +
      '</div>' +
      '<div class="field"><div class="lb">รูปท่า</div><div class="imgs">' + tiles.join('') +
      '<label class="thumb add">+ เพิ่มรูป<input id="r-files" type="file" accept="image/*" multiple></label></div>' + (f.processing ? '<div class="small">กำลังเตรียมรูป…</div>' : '') + '</div>' +
      '<div class="field"><label for="f-detail">วิธีทำ / ข้อควรระวัง</label><textarea id="f-detail" class="inp" rows="3">' + esc(f.detail) + '</textarea></div>' +
      (!f.exOnly && f.itemIdx >= 0 ? '<button class="btn danger" data-a="wkItemDelHere">เอาท่านี้ออกจากโปรแกรม</button>' : '') +
      (f.exOnly ? '<button class="btn danger" data-a="wkDelEx">ลบท่านี้ (ประวัติจะไม่แสดง)</button>' : '') + '</div>';
  }
  function sheetWkSet() {
    const f = form;
    return sheetTop('แก้ไข ' + esc(f.name) + (f.cardio ? '' : ' · เซ็ต ' + f.setNo), 'wkSaveEditSet') + '<div class="form">' +
      '<div style="display:flex;align-items:center;justify-content:center;gap:18px;padding:12px 0">' +
      '<button class="bigstep" data-a="wkSetAdj" data-v="-1" aria-label="ลด">−</button><span style="font-size:48px;font-weight:700;min-width:100px;text-align:center">' + num(f.value) + '</span>' +
      '<button class="bigstep" data-a="wkSetAdj" data-v="1" aria-label="เพิ่ม">+</button></div><div class="small" style="text-align:center;margin-top:-10px">' + f.unit + '</div>' +
      (f.cardio ? '<div class="field"><label for="ws-dist">ระยะทาง (กม.)</label><input id="ws-dist" class="inp" type="number" inputmode="decimal" step="any" value="' + esc(f.distance) + '"></div>'
        : f.hasWeight ? '<div class="field"><label for="ws-weight">น้ำหนัก (กก.)</label><input id="ws-weight" class="inp" type="number" inputmode="decimal" step="any" value="' + esc(f.weightVal) + '"></div>' : '') +
      '<button class="btn danger" data-a="wkDelSet">ลบบันทึกนี้</button></div>';
  }

  function wkOpenProg(p) {
    openSheet({
      kind: 'wkprog', id: p ? p.id : null, title: p ? p.name : '', letter: p ? (p.letter || '') : '',
      days: p ? splitList(p.days).map(Number) : [], items: p ? progItems(p).map(it => Object.assign({}, it)) : []
    });
  }
  function wkOpenItem(parent, idx) {
    const it = idx >= 0 ? parent.items[idx] : null;
    const x = it ? byId('Exercises', it.ex) : null;
    openSheet({
      kind: 'wkitem', parent, itemIdx: idx, exId: x ? x.id : '', exOnly: false,
      title: x ? x.name : '', emoji: x ? (x.emoji || '🏋️') : '💪', xkind: x ? (x.kind || 'reps') : 'reps', weight: x ? x.weight === '1' : false,
      detail: x ? x.detail : '', imgs: x ? splitList(x.images) : [], newImgs: [],
      sets: it ? Number(it.sets) || 3 : 3, target: it ? Number(it.target) || 10 : 10, rest: it ? Number(it.rest) || 0 : 60
    });
  }
  function loadExIntoForm(exId) {
    const x = exId ? byId('Exercises', exId) : null;
    Object.assign(form, { exId: x ? x.id : '', title: x ? x.name : '', emoji: x ? (x.emoji || '🏋️') : '💪', xkind: x ? (x.kind || 'reps') : 'reps',
      weight: x ? x.weight === '1' : false, detail: x ? x.detail : '', imgs: x ? splitList(x.images) : [], newImgs: [] });
  }
  function wkSaveLog(row) {
    ensureSnapshot(row.date);
    save('WkLogs', Object.assign({ id: uid(), owner: me, logged_at: new Date().toISOString() }, row));
  }

  const workoutActions = {
    plus: (d, el) => { const a = plusTarget()[0]; actions[a](d, el); },
    plusSub: () => { const el = document.getElementById('sub-add'); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); } },
    wkTab: d => { ui.trainTab = d.id; LS.set('trainTab', ui.trainTab); ui.resetScroll = true; render(); },
    wkHome: () => { ui.view = 'training'; ui.trainTab = 'wk'; LS.set('trainTab', 'wk'); ui.resetScroll = true; render(); },
    wkOpen: d => { ui.wkPid = d.id || null; ui.wkDate = null; ui.wkAdj = {}; ui.view = 'wksession'; ui.resetScroll = true; render(); },
    wkOpenDay: d => {
      if (d.id > today()) { toast('ยังไม่ถึงวัน ' + thDate(d.id, false)); return; }
      if (!planFor(d.id).length) { toast(thDate(d.id, false) + ' เป็นวันพัก'); return; }
      ui.wkDate = d.id === today() ? null : d.id; ui.wkAdj = {}; ui.wkWeight = {}; ui.rest = 0;
      ui.wkPid = null; ui.view = 'wksession'; ui.resetScroll = true; render();
    },
    wkBackToday: () => { ui.view = 'today'; ui.resetScroll = true; render(); },
    imgView: d => showImage(d.src),
    catTap: (d, el) => {
      const b = el || document.querySelector('.catbtn'); if (!b) return;
      const h = document.createElement('span'); h.className = 'heart'; h.textContent = ['💕', '💗', '✨', '🧡'][Math.floor(Math.random() * 4)];
      h.style.left = (30 + Math.random() * 40) + '%'; b.appendChild(h); setTimeout(() => h.remove(), 1100);
      b.classList.remove('pet'); void b.offsetWidth; b.classList.add('pet');
    },
    wkDemo: d => { const i = Number(d.id); ui.wkDemo = ui.wkDemo === i ? null : i; render(); },
    exDemo: () => { ui.exDemo = !ui.exDemo; render(); },
    wkOpenRepair: () => { ui.view = 'wkrepair'; ui.resetScroll = true; render(); },
    wkEx: d => { ui.exDemo = false; ui.exFrom = ui.view === 'wksession' ? 'wksession' : 'training'; ui.view = 'wkex'; ui.exId = d.id; ui.resetScroll = true; render(); },
    wkExBack: () => { ui.view = ui.exFrom === 'wksession' ? 'wksession' : 'training'; if (ui.view === 'training') { ui.trainTab = 'wk'; } ui.resetScroll = true; render(); },
    wkAdj: d => {
      const btn = document.querySelector('[data-a="wkSaveSet"][data-id="' + d.id + '"]');
      const cur = ui.wkAdj[d.id] !== undefined ? ui.wkAdj[d.id] : Number(btn ? btn.dataset.v : 0);
      ui.wkAdj[d.id] = Math.max(0, cur + Number(d.v));
      render();
    },
    wkSaveSet: d => {
      const idx = Number(d.id), td = sessDate(), it = planFor(td)[idx];
      if (!it) return;
      const logs = itemLogs(it, td);
      const wEl = document.getElementById('wt-' + idx);
      if (wEl) ui.wkWeight[idx] = wEl.value;
      delete ui.wkAdj[idx];
      ui.rest = it.rest && logs.length + 1 < it.sets ? Date.now() + it.rest * 1000 : 0;
      wkSaveLog({ ex_id: it.ex, program_id: it.pid, date: td, set_no: logs.length + 1, value: num(Number(d.v)), weight: wEl && wEl.value ? num(wEl.value) : '' });
    },
    wkTimerReset: () => {
      if (!ui.wkTimer) return;
      const t = ui.wkTimer, sec = Math.floor((t.acc + (t.start ? Date.now() - t.start : 0)) / 1000);
      if (sec >= 5 && !confirm('รีเซ็ตเวลาเป็น 00:00 ?')) return;
      delete ui.wkAdj[t.idx]; ui.wkTimer = null; LS.set('wkTimer', null); render();
    },
    wkSkipRest: () => { ui.rest = 0; render(); },
    wkTimer: d => {
      const idx = Number(d.id), t = ui.wkTimer;
      if (!timerFor(idx)) ui.wkTimer = { idx, date: sessDate(), start: Date.now(), acc: 0 };
      else if (t.start) {
        t.acc += Date.now() - t.start; t.start = 0;
        const it = planFor(sessDate())[idx], x = it && byId('Exercises', it.ex);
        if (x && x.kind === 'mins') ui.wkAdj[idx] = Math.max(1, Math.round(t.acc / 60000));
      }
      else t.start = Date.now();
      LS.set('wkTimer', ui.wkTimer); render();
    },
    wkSaveCardio: d => {
      const idx = Number(d.id), td = sessDate(), it = planFor(td)[idx];
      const m = Number(String(document.getElementById('cm-' + idx).value).replace(',', '.'));
      const dist = String(document.getElementById('cd-' + idx).value || '').replace(',', '.');
      if (!(m > 0)) { alert('กรุณาใส่เวลาเป็นนาที'); return; }
      ui.wkTimer = null; LS.set('wkTimer', null);
      wkSaveLog({ ex_id: it.ex, program_id: it.pid, date: td, set_no: 1, value: num(m), distance: dist && Number(dist) > 0 ? num(dist) : '' });
    },
    wkEditSet: d => {
      const l = byId('WkLogs', d.id), x = byId('Exercises', l.ex_id) || {};
      openSheet({ kind: 'wkset', id: l.id, name: x.name || '', setNo: l.set_no, value: Number(l.value) || 0, unit: KIND_UNIT[x.kind || 'reps'],
        cardio: x.kind === 'cardio', hasWeight: x.weight === '1', weightVal: l.weight || '', distance: l.distance || '' });
    },
    wkSetAdj: d => { captureForm(); form.value = Math.max(0, form.value + Number(d.v)); renderSheet(); },
    wkSaveEditSet: () => {
      captureForm(); const f = form; closeSheet();
      const row = { id: f.id, value: num(f.value) };
      if (f.hasWeight) row.weight = f.weightVal ? num(f.weightVal) : '';
      if (f.cardio) row.distance = f.distance ? num(f.distance) : '';
      save('WkLogs', row);
    },
    wkDelSet: () => { if (confirm('ลบบันทึกนี้?')) { const id = form.id; closeSheet(); remove('WkLogs', id); } },
    wkEnd: () => {
      const td = sessDate(), st = dayStats(td);
      if (st.done < st.total && !confirm((td === today() ? 'วันนี้' : thDate(td)) + ' ต้องการจบการออกกำลังกายแล้วใช่ไหม?\n(ทำไป ' + st.done + '/' + st.total + ' เซ็ต)')) return;
      ensureSnapshot(td);
      save('WkSessions', { id: me + '_' + td, ended_at: new Date().toISOString() });
      ui.rest = 0; ui.view = ui.wkDate ? 'training' : 'today'; ui.wkDate = null; ui.resetScroll = true; render();
      toast('บันทึกการออกกำลังวันนี้แล้ว ' + st.done + '/' + st.total + ' เซ็ต');
    },
    wkRAdj: d => {
      const key = 'r' + d.id, btn = document.querySelector('[data-a="wkRSave"][data-id="' + d.id + '"]');
      const cur = ui.wkAdj[key] !== undefined ? ui.wkAdj[key] : Number(btn ? btn.dataset.v : 1);
      ui.wkAdj[key] = Math.max(1, cur + Number(d.v)); render();
    },
    wkRSave: d => {
      const td = today(), id = me + '_' + td + '_repair';
      if (!byId('WkSessions', id)) save('WkSessions', { id, owner: me, date: td, kind: 'repair' });
      delete ui.wkAdj['r' + d.id];
      wkSaveLog({ ex_id: d.id, program_id: '', date: td, set_no: '', value: num(Number(d.v)), repair: '1' });
    },
    wkEndRepair: () => {
      const td = today(), id = me + '_' + td + '_repair', w = weekScore(mondayOf(td));
      save('WkSessions', { id, owner: me, date: td, kind: 'repair', plan: JSON.stringify({ score: w.score }), ended_at: new Date().toISOString() });
      ui.view = 'today'; ui.resetScroll = true; render();
      toast(w.score >= 80 ? '✓ ซ่อมผ่านแล้ว ' + num(w.score) + '%' : 'จบการซ่อม · คะแนน ' + num(w.score) + '%');
    },
    // โปรแกรม
    wkAddProg: () => wkOpenProg(null),
    wkEditProg: d => wkOpenProg(byId('WkPrograms', d.id)),
    wkDay: d => { captureForm(); const n = Number(d.id); form.days = form.days.includes(n) ? form.days.filter(x => x !== n) : form.days.concat(n); renderSheet(); },
    wkItemMove: d => {
      captureForm(); const i = Number(d.id), j = i + Number(d.v);
      if (j < 0 || j >= form.items.length) return;
      const a = form.items; [a[i], a[j]] = [a[j], a[i]]; renderSheet();
    },
    wkItemDel: d => { captureForm(); form.items.splice(Number(d.id), 1); renderSheet(); },
    wkItemEdit: d => { captureForm(); wkOpenItem(form, Number(d.id)); },
    wkSaveProg: () => {
      captureForm();
      const f = form, name = (f.title || '').trim();
      if (!name) { alert('กรุณาใส่ชื่อโปรแกรม'); return; }
      const row = { id: f.id || uid(), name, letter: (f.letter || '').trim(), days: f.days.slice().sort(), items: JSON.stringify(f.items) };
      if (!f.id) { row.owner = me; row.active = '1'; row.sort = wkPrograms().length + 1; }
      closeSheet(); save('WkPrograms', row);
    },
    wkDelProg: () => { if (confirm('ลบโปรแกรมนี้? (ประวัติการออกกำลังยังอยู่)')) { const id = form.id; closeSheet(); remove('WkPrograms', id); } },
    // ท่า
    wkEmoji: d => { captureForm(); form.emoji = d.id; renderSheet(); },
    wkKind: d => { captureForm(); form.xkind = d.id; if (d.id === 'cardio' && (form.target < 5 || form.target === 10)) form.target = 20; if (d.id === 'mins' && form.target === 10) form.target = 2; renderSheet(); },
    wkWeightToggle: () => { captureForm(); form.weight = !form.weight; renderSheet(); },
    wkNum: d => {
      captureForm();
      const step = d.id === 'rest' ? 15 : d.id === 'target' && form.xkind === 'secs' ? 5 : 1;
      form[d.id] = Math.max(d.id === 'rest' ? 0 : 1, (Number(form[d.id]) || 0) + Number(d.v) * step); renderSheet();
    },
    wkItemDelHere: () => { const f = form, p = f.parent; p.items.splice(f.itemIdx, 1); form = p; renderSheet(); },
    wkEditEx: d => {
      const x = byId('Exercises', d.id);
      openSheet({ kind: 'wkitem', parent: null, itemIdx: -1, exId: x.id, exOnly: true, title: x.name, emoji: x.emoji || '🏋️', xkind: x.kind || 'reps',
        weight: x.weight === '1', detail: x.detail, imgs: splitList(x.images), newImgs: [], sets: 3, target: 10, rest: 60 });
    },
    wkDelEx: () => { if (confirm('ลบท่านี้? ท่าจะหายจากทุกโปรแกรม')) { const id = form.exId; closeSheet(); remove('Exercises', id); ui.view = 'training'; render(); } },
    wkSaveItem: async () => {
      captureForm();
      const f = form, name = (f.title || '').trim();
      if (!name) { alert('กรุณาใส่ชื่อท่า'); return; }
      if (f.busy || f.processing) return;
      const urls = f.imgs.slice();
      try {
        for (let i = 0; i < f.newImgs.length; i++) {
          f.busy = 'อัปโหลด ' + (i + 1) + '/' + f.newImgs.length; renderSheet();
          urls.push(await uploadImage(f.newImgs[i], 'exercise-' + Date.now() + '-' + i + '.jpg'));
        }
      } catch (e) {
        f.busy = ''; f.newImgs = f.newImgs.slice(urls.length - f.imgs.length); f.imgs = urls; renderSheet();
        alert('อัปโหลดรูปไม่สำเร็จ (ต้องต่อเน็ตอยู่): ' + e.message); return;
      }
      if (form !== f) return;
      const exId = f.exId || uid();
      save('Exercises', Object.assign(f.exId ? {} : { owner: me }, { id: exId, name, emoji: f.emoji, kind: f.xkind, weight: f.weight ? '1' : '', detail: (f.detail || '').trim(), images: urls }));
      if (f.exOnly || !f.parent) { closeSheet(); return; }
      const item = { ex: exId, sets: isTimed(f.xkind) ? 1 : f.sets, target: f.target, rest: isTimed(f.xkind) ? 0 : f.rest };
      const p = f.parent;
      if (f.itemIdx >= 0) p.items[f.itemIdx] = item; else p.items.push(item);
      form = p; renderSheet(); $sheet.scrollTop = 0;
    }
  };

  // ตัวจับเวลา (พักระหว่างเซ็ต / คาร์ดิโอ) อัปเดตเฉพาะตัวเลข ไม่วาดทั้งหน้า
  setInterval(() => {
    if (ui.view !== 'wksession' || document.hidden) return;
    if (ui.rest) {
      const left = Math.ceil((ui.rest - Date.now()) / 1000);
      const el = document.getElementById('rest-left');
      if (left <= 0) { ui.rest = 0; if (navigator.vibrate) navigator.vibrate(200); render(); }
      else if (el) el.textContent = Math.floor(left / 60) + ':' + pad(left % 60);
    }
    const t = ui.wkTimer, te = t && timerFor(t.idx) ? document.getElementById('wk-timer-' + t.idx) : null;
    if (t && t.start && te) { const s = Math.floor((t.acc + Date.now() - t.start) / 1000); te.textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60); }
  }, 500);

  // ---------- แผนออกกำลังสำเร็จรูป: 30 + 30 นาที (จากรูปแผนของพี่) ----------
  const PLAN_3030 = {
    title: 'โปรแกรมออกกำลังกาย 30 + 30 นาที',
    exercises: {
      gs: ['Goblet Squat', '🦵', 'reps', 1, 'goblet-squat', 'ถือดัมเบลชิดอก ย่อลงหลังตรง'],
      pu: ['Push-up', '💪', 'reps', 0, 'push-up', 'เป้า 10–15 ครั้ง/เซ็ต'],
      pl: ['Pull-up', '🧗', 'reps', 0, 'pull-up', 'เป้า 5–8 ครั้ง/เซ็ต'],
      rdl: ['RDL', '🏋️', 'reps', 1, 'rdl', 'Romanian Deadlift · ดันสะโพกไปหลัง หลังตรง'],
      db: ['Dead Bug (นับข้างละ)', '🪲', 'reps', 0, 'dead-bug', 'นับข้างละ 10 ครั้ง'],
      rl: ['Reverse Lunge (นับข้างละ)', '🚶', 'reps', 0, 'reverse-lunge', 'ก้าวถอยหลัง นับข้างละ 10 ครั้ง'],
      row: ['One-arm Row (นับข้างละ)', '🦾', 'reps', 1, 'one-arm-row', 'นับข้างละ 12 ครั้ง'],
      fp: ['Floor Press', '🛏️', 'reps', 1, 'floor-press', 'นอนราบ ดันดัมเบลขึ้น'],
      gb: ['Glute Bridge', '🍑', 'reps', 0, 'glute-bridge', ''],
      sp: ['Side Plank (นับข้างละ)', '🧱', 'secs', 0, 'side-plank', 'ข้างละ 30 วินาที'],
      c1: ['Marching', '🚶', 'mins', 0, 'marching', 'เดินยกเข่าอยู่กับที่ · Cardio ไม่กระแทก'],
      c2: ['Side Step', '↔️', 'mins', 0, 'side-step', 'ก้าวซ้ายขวาสลับกัน'],
      c3: ['Heel Dig', '🦶', 'mins', 0, 'heel-dig', 'แตะส้นเท้าไปข้างหน้า'],
      c4: ['Low Knee', '🦵', 'mins', 0, 'low-knee', 'ยกเข่าระดับต่ำ'],
      c5: ['Shadow Boxing', '🥊', 'mins', 0, 'shadow-boxing', 'ชกอากาศเบาๆ'],
      m1: ['Cat-Cow', '🐈', 'mins', 0, 'cat-cow', 'ยืดหลัง'],
      m2: ['90/90 Hip', '🧘', 'mins', 0, 'hip-9090', 'ยืดสะโพก'],
      m3: ['Hip Flexor', '🧎', 'mins', 0, 'hip-flexor', 'ยืดหน้าสะโพก'],
      m4: ['Hamstring', '🦵', 'mins', 0, 'hamstring', 'ยืดหลังต้นขา'],
      m5: ['Shoulder & Ankle Mobility', '🙆', 'mins', 0, 'shoulder-ankle', 'ขยับหัวไหล่และข้อเท้า']
    },
    // [ชื่อ, ตัวย่อ, วัน (0=อา), รายการ [ท่า, เซ็ต, เป้า, พัก]]
    programs: [
      ['Strength A (เช้า 30 นาที)', 'A', [1, 5], [['gs', 3, 12, 60], ['pu', 3, 12, 60], ['pl', 3, 6, 90], ['rdl', 3, 12, 60], ['db', 2, 10, 45]]],
      ['Strength B (เช้า 30 นาที) · วันเสาร์ลดเซ็ตได้', 'B', [3, 6], [['rl', 3, 10, 60], ['row', 3, 12, 60], ['fp', 3, 12, 60], ['gb', 3, 15, 45], ['sp', 2, 30, 30]]],
      ['Cardio ไม่กระแทก 20 นาที (กลางคืน)', '🏃', [1, 2, 3, 4, 5, 6], [['c1', 1, 4, 0], ['c2', 1, 4, 0], ['c3', 1, 4, 0], ['c4', 1, 4, 0], ['c5', 1, 4, 0]]],
      ['Mobility & Stretching 10 นาที', '🧘', [1, 2, 3, 4, 5], [['m1', 1, 2, 0], ['m2', 1, 2, 0], ['m3', 1, 2, 0], ['m4', 1, 2, 0], ['m5', 1, 2, 0]]]
    ]
  };

  function sheetImport() {
    const f = form;
    const pr = rows('Practices').filter(p => p.owner === me);
    const pg = wkPrograms();
    const chk = (group, id, label, on) => '<button class="item" style="min-height:46px" data-a="impToggle" data-g="' + group + '" data-id="' + id + '">' +
      '<span style="width:24px;height:24px;border-radius:6px;border:2px solid ' + (on ? '#ef4444' : 'var(--line)') + ';background:' + (on ? '#ef4444' : 'transparent') + ';color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px;flex:none">' + (on ? '✓' : '') + '</span>' +
      '<span style="flex:1;min-width:0">' + label + '</span></button>';
    return sheetTop('นำเข้าแผนออกกำลัง', 'impRun') + '<div class="form">' +
      '<section class="wkweek"><strong style="font-size:16px">' + esc(PLAN_3030.title) + '</strong>' +
      '<div class="small" style="line-height:1.6">จะเพิ่มให้ ' + userEmoji(me) + ' (โปรแกรมของใครของมัน)<br>' +
      PLAN_3030.programs.map(p => '• <b style="color:var(--text)">' + esc(p[1]) + '</b> ' + esc(p[0]) + ' · ' + p[2].map(d => WDS[d] + '.').join(' ') + ' · ' + p[3].length + ' ท่า').join('<br>') +
      '<br>• อาทิตย์ พัก<br>มีรูปท่าทั้ง 20 ท่า · ท่าที่ชื่อซ้ำกับของเดิมจะใช้ของเดิม (ประวัติไม่หาย)</div></section>' +
      '<div class="field"><div class="lb">ลบรายการเดิม (แตะเพื่อเลือก/ไม่เลือก · ช่องสีแดง = จะลบ)</div>' +
      (pr.length || pg.length ? '<div class="group">' +
        pr.map(p => chk('p', p.id, esc((p.emoji || '') + ' ' + p.name) + ' <span class="small">· ฝึกฝน</span>', f.delP.includes(p.id))).join('') +
        pg.map(p => chk('w', p.id, esc(p.name) + ' <span class="small">· โปรแกรมออกกำลัง</span>', f.delW.includes(p.id))).join('') + '</div>'
        : '<div class="small">ไม่มีรายการเดิมให้ลบ</div>') + '</div>' +
      '<div class="small" style="line-height:1.6">การลบจะซ่อนรายการจากแอป ข้อมูลยังอยู่ในชีต (คอลัมน์ deleted = 1) ถ้าลบผิดแก้กลับในชีตได้</div>' +
      '<button class="btn" style="height:50px;background:#f97316;color:#111" data-a="impRun">นำเข้าแผน' + (f.delP.length + f.delW.length ? ' และลบ ' + (f.delP.length + f.delW.length) + ' รายการ' : '') + '</button></div>';
  }

  const importActions = {
    openImport: () => openSheet({ kind: 'wkimport', delP: rows('Practices').filter(p => p.owner === me).map(p => p.id), delW: [] }),
    impToggle: d => {
      const k = d.g === 'p' ? 'delP' : 'delW';
      form[k] = form[k].includes(d.id) ? form[k].filter(x => x !== d.id) : form[k].concat(d.id);
      renderSheet();
    },
    impRun: () => {
      const f = form, n = f.delP.length + f.delW.length;
      if (!confirm('นำเข้า "' + PLAN_3030.title + '"' + (n ? ' และลบรายการเดิม ' + n + ' รายการ' : '') + '?')) return;
      f.delP.forEach(id => remove('Practices', id));
      f.delW.forEach(id => remove('WkPrograms', id));
      const byName = {};
      myExercises().forEach(x => { byName[x.name.trim().toLowerCase()] = x.id; });
      const exId = {};
      Object.keys(PLAN_3030.exercises).forEach(k => {
        const [name, emoji, kind, weight, img, detail] = PLAN_3030.exercises[k];
        const found = byName[name.toLowerCase()];
        exId[k] = found || uid();
        const row = { id: exId[k], name, emoji, kind, weight: weight ? '1' : '', detail };
        const cur = found && byId('Exercises', found);
        if (!cur || !splitList(cur.images).length) row.images = 'wk/' + img + '.jpg';
        if (!found) row.owner = me;
        save('Exercises', row);
      });
      const base = wkPrograms().length;
      PLAN_3030.programs.forEach(([name, letter, days, items], i) => {
        save('WkPrograms', { id: uid(), owner: me, name, letter, days: days.slice().sort(), active: '1', sort: base + i + 1,
          items: JSON.stringify(items.map(([k, sets, target, rest]) => ({ ex: exId[k], sets, target, rest }))) });
      });
      closeSheet();
      ui.view = 'training'; ui.trainTab = 'wk'; LS.set('trainTab', 'wk'); ui.resetScroll = true; render();
      toast('นำเข้าแผนแล้ว ' + PLAN_3030.programs.length + ' โปรแกรม · ' + Object.keys(PLAN_3030.exercises).length + ' ท่า');
    }
  };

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
      '<section class="field"><div class="lb">ออกกำลังกาย</div><div class="group">' +
      '<button class="item" data-a="openImport" style="color:var(--acc-text)">นำเข้าแผนออกกำลัง 30 + 30 นาที</button></div></section>' +
      '<section class="field"><div class="lb">หน้าจอไม่ดับ (เหมือนเปิดยูทูปทิ้งไว้)</div><div class="tabs" style="grid-template-columns:repeat(3,1fr)">' +
      [['always', 'ตลอดที่เปิดแอป'], ['workout', 'ตอนออกกำลัง'], ['off', 'ปิด']].map(([k, l]) => '<button class="' + (wakeMode() === k ? 'on' : '') + '" data-a="wakeMode" data-id="' + k + '">' + l + '</button>').join('') + '</div>' +
      ('wakeLock' in navigator ? '<div class="small">' + (wakeLock ? '● ตอนนี้จอจะไม่ดับเอง' : 'จอดับตามการตั้งค่าของเครื่อง') + ' · ใช้แบตมากขึ้นเล็กน้อย</div>'
        : '<div class="small" style="color:#fb923c">เครื่อง/เบราว์เซอร์นี้ยังไม่รองรับ (ต้องเป็น iOS 16.4 ขึ้นไป)</div>') + '</section>' +
      '<section class="field"><div class="lb">ระบบ</div><div class="group">' +
      '<div class="item"><span style="flex:1">เวลาเริ่มวันใหม่</span><span class="sub">02:00 น.</span></div>' +
      '<div class="item"><span style="flex:1">สถานะ</span>' + syncPill() + '</div>' +
      (ui.syncErr ? '<div class="item"><span class="small" style="color:var(--bad)">' + esc(ui.syncErr) + '</span></div>' : '') +
      '<div class="item"><span style="flex:1">ขนาดจอ (ไว้ตรวจเมนูล่าง)</span><span class="sub" style="font-size:12px">' + screenInfo() + '</span></div>' +
      '<div class="item"><span style="flex:1">เวอร์ชัน Apps Script</span><span class="sub" style="color:' + (ui.serverVersion && /^0\.9\.[3-9]|^[1-9]/.test(ui.serverVersion) ? 'var(--ok)' : '#fb923c') + '">' + esc(ui.serverVersion || '-') + '</span></div>' +
      (queue.length ? '<div class="item"><span style="flex:1">รอส่งเข้าชีต</span><span class="sub" style="color:#fb923c">' + queue.length + ' รายการ</span></div>' : '') +
      '<div class="item"><span style="flex:1">ซิงก์ล่าสุด</span><span class="sub">' + (lastSync ? timeText(lastSync) : '-') + '</span></div>' +
      '<button class="item" data-a="syncNow" style="color:var(--acc-text)">ซิงก์ตอนนี้</button>' +
      '<button class="item" data-a="reloadAll" style="color:var(--acc-text)">ล้างข้อมูลในเครื่องแล้วโหลดใหม่</button>' +
      '<button class="item" data-a="resetConn" style="color:var(--bad)">เปลี่ยนการเชื่อมต่อ (ลิงก์ / รหัสลับ)</button>' +
      '</div></section>' +
      '<div class="small" style="text-align:center">ToDoToday v' + VERSION + '<br><span style="font-size:11px;opacity:.6">จอ ' + innerHeight + ' / ' + screen.height + ' · แอป ' + (document.documentElement.style.getPropertyValue('--app-h') || '100%') + '</span></div></main>';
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
    if (form.kind !== 'user') {
      if (v('f-title') !== undefined) form.title = v('f-title');
      if (v('f-detail') !== undefined) form.detail = v('f-detail');
      if (v('f-due') !== undefined) form.due = v('f-due');
      if (v('f-rtype') !== undefined) form.rtype = v('f-rtype');
      if (v('f-mday') !== undefined) form.mday = Number(v('f-mday')) || 1;
      if (v('p-goal') !== undefined) form.goal = v('p-goal');
      if (v('p-unit') !== undefined) form.unit = v('p-unit');
      if (v('p-letter') !== undefined) form.letter = v('p-letter');
      if (v('ws-weight') !== undefined) form.weightVal = v('ws-weight');
      if (v('ws-dist') !== undefined) form.distance = v('ws-dist');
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
      [1, 2, 3, 4].map(p => '<button role="radio" aria-checked="' + (f.priority === p) + '" aria-label="ระดับ ' + p + ' ' + PL[p] + '" data-a="fPrio" data-id="' + p + '" style="background:' + (p <= f.priority ? PC[p] : '#362c26') + '"></button>').join('') +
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
    $sheet.innerHTML = ({ task: sheetTask, user: sheetUser, project: sheetProject, sub: sheetSub, review: sheetReview, prac: sheetPrac, wkprog: sheetWkProg, wkitem: sheetWkItem, wkset: sheetWkSet, wkimport: sheetImport })[form.kind]();
    $sheet.scrollTop = y;
  }
  function openSheet(f) {
    form = f;
    renderSheet();
    $sheet.hidden = false; $sheet.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    if ((f.kind === 'task' || f.kind === 'project') && !f.id) { const i = document.getElementById('f-title'); if (i) i.focus(); }
  }
  function closeSheet() {
    if (form && form.kind === 'wkitem' && form.parent) { form = form.parent; renderSheet(); $sheet.scrollTop = 0; return; }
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

  // ---------- แถบแจ้งเตือนสั้นๆ พร้อมปุ่มเลิกทำ ----------
  let toastTimer = null, toastUndo = null;
  function toast(text, undo) {
    let el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
    toastUndo = undo || null;
    el.innerHTML = '<span>' + esc(text) + '</span>' + (undo ? '<button data-a="toastUndo">เลิกทำ</button>' : '');
    el.className = 'show' + (ui.view === 'today' || ui.view === 'tasks' || ui.view === 'training' ? '' : ' low');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = ''; toastUndo = null; }, 4000);
  }
  function showImage(src) {
    let el = document.getElementById('lightbox');
    if (!el) { el = document.createElement('div'); el.id = 'lightbox'; document.body.appendChild(el); el.addEventListener('click', () => { el.hidden = true; el.innerHTML = ''; }); }
    el.innerHTML = '<img src="' + esc(src) + '" alt=""><button aria-label="ปิด">✕ ปิด</button>';
    el.hidden = false;
  }
  function tickThen(el, fn) {
    const ring = el && el.querySelector('.ring');
    if (ring) { ring.classList.add('ticking'); setTimeout(fn, 230); } else fn();
  }

  // ---------- หน้าจอไม่ดับ (Screen Wake Lock) ----------
  let wakeLock = null, wakeBusy = false;
  const wakeMode = () => LS.get('wake', 'always');
  async function updateWakeLock() {
    if (!('wakeLock' in navigator) || wakeBusy) return;
    const m = wakeMode();
    const want = !document.hidden && (m === 'always' || (m === 'workout' && (ui.view === 'wksession' || ui.view === 'wkrepair')));
    wakeBusy = true;
    try {
      if (want && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!want && wakeLock) {
        const w = wakeLock; wakeLock = null; await w.release();
      }
    } catch (e) { wakeLock = null; }
    wakeBusy = false;
  }

  // ---------- การกดปุ่ม ----------
  const actions = {
    nav: d => { ui.view = d.v; ui.resetScroll = true; render(); },
    addTask: () => openTaskForm(null),
    edit: d => openTaskForm(d.id),
    done: (d, el) => tickThen(el, () => {
      const t = byId('Tasks', d.id); if (!t || isClosed(t)) return;
      setStatus(d.id, 'done'); toast('✓ ' + t.title, () => setStatus(d.id, 'open'));
    }),
    skip: d => {
      const t = byId('Tasks', d.id); if (!t || isClosed(t)) return;
      setStatus(d.id, 'skip'); toast('ข้าม: ' + t.title, () => setStatus(d.id, 'open'));
    },
    toastUndo: () => {
      const fn = toastUndo; toastUndo = null;
      const el = document.getElementById('toast'); if (el) el.className = '';
      if (fn) fn();
    },
    reopen: d => setStatus(d.id, 'open'),
    reopenHist: d => { const t = byId('Tasks', d.id); if (t && confirm('คืนสถานะ "' + t.title + '" เป็นยังไม่เสร็จ?')) setStatus(d.id, 'open'); },
    tag: d => { ui.tag = d.id; LS.set('tag', ui.tag); render(); },
    who: d => { ui.who = d.id === me ? null : d.id; ui.whoOpen = false; LS.set('who', ui.who); render(); },
    whoToggle: () => { ui.whoOpen = !ui.whoOpen; render(); },
    tasksTab: d => { ui.tasksTab = d.id; render(); },
    histFilter: d => { ui.histFilter = d.id; render(); },
    wakeMode: d => { LS.set('wake', d.id); updateWakeLock().then(render); },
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

  Object.assign(actions, projectActions, trainingActions, workoutActions, importActions);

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
    if (e.target.id === 'f-exsel' && form) { captureForm(); loadExIntoForm(e.target.value); renderSheet(); }
  });

  // ---------- วาดหน้าจอ ----------
  const $app = document.getElementById('app');
  const $sheet = document.getElementById('sheet');
  function render() {
    if (drag) return; // กำลังลากอยู่ อย่าวาดทับ
    if (!API || !KEY) { $app.innerHTML = viewSetup(); return; }
    if (!me || !byId('Users', me) || byId('Users', me).deleted === '1') {
      $app.innerHTML = users().length ? viewPickUser() : viewLoading();
      return;
    }
    let html;
    switch (ui.view) {
      case 'tasks': html = viewTasks(); break;
      case 'projects': html = viewProjects(); break;
      case 'project': html = viewProject(); break;
      case 'training': html = viewTraining(); break;
      case 'wksession': html = viewWkSession(); break;
      case 'wkrepair': html = viewWkRepair(); break;
      case 'wkex': html = viewWkEx(); break;
      case 'settings': html = viewSettings(); break;
      default: html = viewToday();
    }
    const withFilter = ui.view === 'today' || ui.view === 'tasks' || ui.view === 'training';
    // เก็บข้อความที่กำลังพิมพ์ไว้ ไม่ให้หายตอนวาดหน้าใหม่
    const oldPage = $app.querySelector('.page');
    const scrollY = oldPage && !ui.resetScroll ? oldPage.scrollTop : 0;
    ui.resetScroll = false;
    const keep = {};
    $app.querySelectorAll('input[id]').forEach(el => { if (el.type !== 'file') keep[el.id] = el.value; });
    const ae = document.activeElement;
    const focusId = ui.refocus || (ae && ae.id && $app.contains(ae) ? ae.id : null);
    ui.refocus = null;
    $app.innerHTML = html + (withFilter ? filterBar(ui.view === 'training') : '') + navBar();
    const newPage = $app.querySelector('.page');
    if (newPage) newPage.scrollTop = scrollY;
    Object.keys(keep).forEach(id => { const el = document.getElementById(id); if (el && !el.value && id !== 'sub-add-x') el.value = keep[id]; });
    if (focusId) { const el = document.getElementById(focusId); if (el) el.focus({ preventScroll: true }); }
    updateWakeLock();
  }

  // ---------- เริ่มทำงาน ----------
  let shownDay = today();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); scheduleSync(0); } updateWakeLock(); });
  document.addEventListener('click', () => updateWakeLock(), true); // บางเครื่องต้องมีการแตะก่อนถึงจะยอมให้จอไม่ดับ
  window.addEventListener('online', () => scheduleSync(0));
  setInterval(() => {
    if (document.hidden) return;
    if (today() !== shownDay) { shownDay = today(); if (!form) render(); }
  }, 30000);
  setInterval(() => { if (!document.hidden && !syncing) scheduleSync(0); }, 60000);

  window.__ft = { get db() { return db; }, get queue() { return queue; }, sync, firstDue, nextDue, ruleText, weekScore: m => weekScore(m), planFor: d => planFor(d), wkStreak: () => wkStreak(), version: VERSION }; // ไว้ดูตอนแก้ปัญหา
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
  // แก้บั๊กไอโฟน iOS 26: เว็บแอปที่เปิดจากหน้าโฮมได้ความสูงจอสั้นกว่าจริง ทำให้แถบเมนูล่างลอย
  function screenInfo() {
    const pr = document.createElement('div'); pr.style.cssText = 'position:fixed;bottom:0;height:env(safe-area-inset-bottom,0px);visibility:hidden';
    document.body.appendChild(pr); const sb = pr.offsetHeight; pr.remove();
    const vv = window.visualViewport ? Math.round(visualViewport.height) : '-';
    return 'จอ ' + screen.height + ' · ใน ' + innerHeight + ' · vv ' + vv + ' · แอป ' + document.documentElement.clientHeight + ' · ล่าง ' + sb + (navigator.standalone ? ' · S' : '');
  }
  function fixAppHeight() {
    const standalone = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    let h = '';
    if (standalone && screen && screen.height) {
      const portrait = innerHeight >= innerWidth;
      const full = portrait ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width);
      // โหมดแอปบนหน้าจอโฮม: ใช้ความสูงเต็มจอเสมอ (iOS 26 ให้ค่า 100% สั้นกว่าจอจริง ทำให้เมนูล่างลอย)
      if (full >= innerHeight) h = full + 'px';
    }
    if (h) document.documentElement.style.setProperty('--app-h', h);
    else document.documentElement.style.removeProperty('--app-h');
  }
  fixAppHeight();
  window.addEventListener('resize', () => { fixAppHeight(); });
  window.addEventListener('orientationchange', () => setTimeout(fixAppHeight, 300));
  render();
  scheduleSync(0);
})();
