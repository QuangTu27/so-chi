/* Sổ Chi — app ghi chi tiêu. Không cần mạng, dữ liệu nằm trên máy (localStorage + IndexedDB cho ảnh). */
(function () {
  'use strict';

  var P = window.SoChiParse;
  var KEY = 'sochi:data:v1';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function cap(s) { s = String(s || ''); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  var IC = {
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    warn: '<svg viewBox="0 0 24 24"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><path d="M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5l1.5 2h2a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    clip: '<svg viewBox="0 0 24 24" aria-label="Có ảnh hoá đơn"><path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.2-8.2a3.3 3.3 0 0 1 4.7 4.7l-8.2 8.2a1.7 1.7 0 0 1-2.4-2.4l7.5-7.5"/></svg>',
    note: '<svg viewBox="0 0 24 24"><path d="M6 3.5h9l4 4v13H6z"/><path d="M14.5 3.5v4.5H19M9 12h7M9 16h5"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    open: '<svg viewBox="0 0 24 24"><path d="M12 20V9M7 14l5-5 5 5M5 4h14"/></svg>',
    table: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M10 10v9"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/></svg>'
  };

  var CAT_COLORS = {
    amber: '#F59E0B', sky: '#0EA5E9', orange: '#F97316', teal: '#14B8A6', slate: '#64748B', pink: '#EC4899',
    green: '#22C55E', violet: '#8B5CF6', indigo: '#6366F1', red: '#EF4444', blue: '#3B82F6', gray: '#9CA3AF'
  };
  function tint(color) {
    var h = (CAT_COLORS[color] || CAT_COLORS.gray).slice(1);
    return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',.2)';
  }

  /* ================= ngày tháng ================= */
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseYmd(s) { var a = s.split('-').map(Number); return new Date(a[0], a[1] - 1, a[2]); }
  function todayStr() { return ymd(new Date()); }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function daysBetween(a, b) { return Math.round((parseYmd(b) - parseYmd(a)) / 864e5); }
  function mondayOf(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
  var DOW_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  var DOW_LONG = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  function ddmm(s) { var d = parseYmd(s); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1); }
  function dayName(s) {
    if (s === todayStr()) return 'Hôm nay';
    if (s === ymd(addDays(new Date(), -1))) return 'Hôm qua';
    return DOW_LONG[parseYmd(s).getDay()];
  }
  function chipDate(s) {
    if (s === todayStr()) return 'Hôm nay';
    if (s === ymd(addDays(new Date(), -1))) return 'Hôm qua';
    return DOW_SHORT[parseYmd(s).getDay()] + ', ' + ddmm(s);
  }

  /* ================= tiền ================= */
  function moneyParts(v) {
    v = Math.round(v || 0);
    var neg = v < 0; v = Math.abs(v);
    var n, u;
    if (S.data.settings.moneyStyle === 'full') { n = v.toLocaleString('vi-VN'); u = 'đ'; }
    else if (v >= 1e7) { n = (v / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 }); u = 'tr'; }
    else if (v >= 1000 || v === 0) { n = (v / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }); u = 'k'; }
    else { n = String(v); u = 'đ'; }
    return [(neg ? '−' : '') + n, u];
  }
  function fmt(v) { return moneyParts(v).join(''); }
  function money(v) { var p = moneyParts(v); return '<span class="money">' + p[0] + '<span class="u">' + p[1] + '</span></span>'; }
  function axisMoney(v) {
    if (!v) return '0';
    if (v >= 1e6) return (v / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + 'tr';
    return (v / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 0 }) + 'k';
  }
  function amountStr(v) { return v % 1000 === 0 ? (v / 1000) + 'k' : String(v); }
  function roundK(v) { return Math.floor(v / 1000) * 1000; }

  /* ================= dữ liệu ================= */
  function defaultData() {
    return {
      v: 1,
      expenses: [],
      categories: P.DEFAULT_CATEGORIES.map(function (c) { return Object.assign({}, c, { keywords: c.keywords.slice() }); }),
      learned: {},
      settings: { budget: 0, catBudgets: {}, monthStart: 1, theme: 'auto', method: 'cash', moneyStyle: 'k', hintSeen: false }
    };
  }
  function migrate(d) {
    var def = defaultData();
    d = d || {};
    d.v = 1;
    d.settings = Object.assign({}, def.settings, d.settings || {});
    d.settings.catBudgets = d.settings.catBudgets || {};
    d.categories = Array.isArray(d.categories) && d.categories.length ? d.categories : def.categories;
    if (!d.categories.some(function (c) { return c.id === 'khac'; })) d.categories.push(def.categories[def.categories.length - 1]);
    d.expenses = (Array.isArray(d.expenses) ? d.expenses : []).filter(function (x) {
      return x && typeof x.amount === 'number' && x.amount > 0 && /^\d{4}-\d{2}-\d{2}$/.test(x.date);
    }).map(function (x) {
      return { id: x.id || uid(), amount: Math.round(x.amount), cat: x.cat || 'khac', note: x.note || '', date: x.date,
        method: x.method === 'bank' ? 'bank' : 'cash', photo: x.photo || null, createdAt: x.createdAt || 0, updatedAt: x.updatedAt || 0 };
    });
    d.learned = d.learned || {};
    return d;
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return migrate(JSON.parse(raw));
    } catch (e) { console.warn('Không đọc được dữ liệu', e); }
    return defaultData();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S.data)); }
    catch (e) { toast('Không lưu được: bộ nhớ của trình duyệt đã đầy. Hãy tải bản sao lưu.'); }
  }

  var S = {
    data: null,
    view: 'ledger',
    offset: 0,
    search: '',
    filterCat: null,
    qMethod: 'cash',
    qDateManual: false,
    qOverrides: {},
    preview: { items: [] },
    flash: {}
  };
  S.data = load();

  function cats() { return S.data.categories; }
  function catById(id) {
    var list = cats();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    for (var j = 0; j < list.length; j++) if (list[j].id === 'khac') return list[j];
    return { id: 'khac', name: 'Khác', icon: '📦', color: 'gray' };
  }
  function catDot(c) { return '<span class="cat-dot" style="--tint:' + tint(c.color) + '" aria-hidden="true">' + esc(c.icon) + '</span>'; }
  function parseCtx() { return { categories: cats(), learned: S.data.learned, today: new Date() }; }
  function learn(note, cat) {
    var key = P.normKey(note);
    if (!key) return;
    var byKeyword = P.detectCategory(note, cats(), null);
    if (byKeyword === cat) delete S.data.learned[key];
    else S.data.learned[key] = cat;
    var keys = Object.keys(S.data.learned);
    if (keys.length > 400) delete S.data.learned[keys[0]];
  }

  /* ================= ảnh hoá đơn (IndexedDB) ================= */
  var Photos = (function () {
    var dbp = null;
    function db() {
      if (!dbp) dbp = new Promise(function (res, rej) {
        var r = indexedDB.open('sochi-photos', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('photos'); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error); };
      });
      return dbp;
    }
    function run(mode, fn) {
      return db().then(function (d) {
        return new Promise(function (res, rej) {
          var t = d.transaction('photos', mode);
          var req = fn(t.objectStore('photos'));
          t.oncomplete = function () { res(req ? req.result : undefined); };
          t.onerror = function () { rej(t.error); };
        });
      });
    }
    return {
      put: function (id, blob) { return run('readwrite', function (s) { return s.put(blob, id); }); },
      get: function (id) { return run('readonly', function (s) { return s.get(id); }); },
      del: function (id) { return run('readwrite', function (s) { return s.delete(id); }); },
      keys: function () { return run('readonly', function (s) { return s.getAllKeys(); }); },
      clear: function () { return run('readwrite', function (s) { return s.clear(); }); }
    };
  })();

  function compressImage(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var max = 1400;
        var k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k);
        c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('toBlob')); }, 'image/jpeg', 0.8);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('image')); };
      img.src = url;
    });
  }
  function blobToDataURL(b) {
    return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.readAsDataURL(b); });
  }
  function dataURLtoBlob(u) {
    var parts = u.split(','), mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/jpeg';
    var bin = atob(parts[1]), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  function gcPhotos() {
    var used = {};
    S.data.expenses.forEach(function (x) { if (x.photo) used[x.photo] = true; });
    Photos.keys().then(function (keys) { keys.forEach(function (k) { if (!used[k]) Photos.del(k); }); }).catch(function () {});
  }

  /* ================= kỳ (tháng) ================= */
  function getPeriod(offset) {
    var ms = Number(S.data.settings.monthStart) || 1;
    var now = new Date();
    var y = now.getFullYear(), m = now.getMonth();
    if (now.getDate() < ms) m -= 1;
    m += offset;
    var start = new Date(y, m, ms);
    var end = new Date(y, m + 1, ms - 1);
    var p = { start: start, end: end, s: ymd(start), e: ymd(end), ms: ms, days: daysBetween(ymd(start), ymd(end)) + 1 };
    if (ms === 1) {
      p.label = 'Tháng ' + (start.getMonth() + 1) + '/' + start.getFullYear();
      p.name = 'tháng ' + (start.getMonth() + 1);
      p.tick = 'Th' + (start.getMonth() + 1);
    } else {
      p.label = ddmm(p.s) + ' – ' + ddmm(p.e);
      p.name = 'kỳ ' + ddmm(p.s) + ' – ' + ddmm(p.e);
      p.tick = ddmm(p.s);
    }
    return p;
  }
  function offsetFor(dateStr) {
    for (var o = 0; o >= -240; o--) {
      var p = getPeriod(o);
      if (dateStr >= p.s && dateStr <= p.e) return o;
    }
    for (var f = 1; f <= 24; f++) {
      var q = getPeriod(f);
      if (dateStr >= q.s && dateStr <= q.e) return f;
    }
    return 0;
  }
  function maxOffset() {
    var latest = '';
    S.data.expenses.forEach(function (x) { if (x.date > latest) latest = x.date; });
    return latest && latest > getPeriod(0).e ? offsetFor(latest) : 0;
  }
  function inRange(s, e) { return S.data.expenses.filter(function (x) { return x.date >= s && x.date <= e; }); }
  function total(arr) { return arr.reduce(function (a, x) { return a + x.amount; }, 0); }
  function sortDesc(arr) {
    return arr.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }
  function groupBy(arr, fn) {
    var m = new Map();
    arr.forEach(function (x) { var k = fn(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); });
    return m;
  }

  /* ================= thanh trên ================= */
  function renderPeriod() {
    var p = getPeriod(S.offset);
    var lbl = $('#pLabel');
    lbl.textContent = p.label;
    lbl.title = S.offset === 0 ? '' : 'Về tháng này';
    $('#pNext').disabled = S.offset >= maxOffset();
  }

  /* ================= SỔ CHI ================= */
  function renderSummary() {
    var p = getPeriod(S.offset);
    var items = inRange(p.s, p.e);
    var spent = total(items);
    var t = todayStr();
    var isCurrent = t >= p.s && t <= p.e;
    var budget = Number(S.data.settings.budget) || 0;
    var h = '<div class="sum-label">Đã chi trong ' + esc(p.name) + (isCurrent || p.ms !== 1 ? '' : '/' + p.start.getFullYear()) + '</div>';
    h += '<div class="sum-total">' + money(spent) + '</div>';
    if (budget > 0) {
      var ratio = spent / budget;
      var state = ratio > 1 ? 'over' : ratio >= 0.8 ? 'warn' : '';
      var remain = budget - spent;
      h += '<div class="meter ' + state + '" role="meter" aria-valuemin="0" aria-valuemax="' + budget + '" aria-valuenow="' + spent + '" aria-label="Đã dùng ' + Math.round(ratio * 100) + '% ngân sách"><span style="width:' + Math.min(100, ratio * 100).toFixed(1) + '%"></span></div>';
      var left = remain >= 0
        ? '<span>Còn <b>' + fmt(remain) + '</b> / ' + fmt(budget) + '</span>'
        : '<span class="status over">' + IC.warn + 'Vượt ' + fmt(-remain) + '</span>';
      var right;
      if (state === 'over') right = '<span>Ngân sách ' + fmt(budget) + '</span>';
      else if (isCurrent) {
        var daysLeft = daysBetween(t, p.e) + 1;
        right = state === 'warn'
          ? '<span class="status warn">' + IC.warn + 'Còn ' + fmt(roundK(remain / daysLeft)) + '/ngày</span>'
          : '<span><b>' + fmt(roundK(remain / daysLeft)) + '</b>/ngày, ' + daysLeft + ' ngày nữa</span>';
      } else right = '<span>' + Math.round(ratio * 100) + '% ngân sách</span>';
      h += '<div class="sum-meta">' + left + right + '</div>';
    } else {
      h += '<button class="set-budget" data-action="budget">Đặt ngân sách tháng</button>';
    }
    var mini;
    if (isCurrent) {
      var mon = ymd(mondayOf(new Date())), sun = ymd(addDays(mondayOf(new Date()), 6));
      mini = [['Hôm nay', fmt(total(inRange(t, t)))], ['Tuần này', fmt(total(inRange(mon, sun)))], ['Số khoản', items.length]];
    } else {
      var byDay = {};
      items.forEach(function (x) { byDay[x.date] = (byDay[x.date] || 0) + x.amount; });
      var maxDay = Math.max.apply(null, [0].concat(Object.keys(byDay).map(function (k) { return byDay[k]; })));
      mini = [['TB mỗi ngày', fmt(spent / p.days)], ['Ngày nhiều nhất', fmt(maxDay)], ['Số khoản', items.length]];
    }
    h += '<div class="sum-mini">' + mini.map(function (m) { return '<div><span>' + m[0] + '</span><b>' + m[1] + '</b></div>'; }).join('') + '</div>';
    $('#summary').innerHTML = h;
  }

  function renderQDate() {
    var v = $('#qDate').value || todayStr();
    $('#qDateLabel').textContent = chipDate(v);
    $('#qDateChip').classList.toggle('past', v !== todayStr());
  }
  function renderQMethod() {
    $$('#qMethod button').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.m === S.qMethod)); });
  }
  function renderPreview() {
    var input = $('#qInput');
    var res = P.parseQuick(input.value, parseCtx());
    S.preview = res;
    var box = $('#qPreview');
    var qd = $('#qDate').value || todayStr();
    var okCount = 0;
    if (!input.value.trim()) {
      box.innerHTML = S.data.settings.hintSeen ? ''
        : '<div class="q-hint">Gõ như trong Ghi chú, ví dụ <b>50k xăng; 20k phà</b>. App tự tách số tiền và chọn danh mục.</div>';
    } else {
      box.innerHTML = res.items.map(function (it, i) {
        if (!it.ok) return '<span class="pchip bad">“' + esc(it.note) + '” chưa có số tiền</span>';
        okCount++;
        var c = catById(S.qOverrides[i + ':' + it.note] || it.cat);
        return '<button type="button" class="pchip" data-pi="' + i + '" aria-label="' + esc(fmt(it.amount) + ' ' + (it.note || c.name)) + ', danh mục ' + esc(c.name) + '. Bấm để đổi danh mục">' +
          '<span class="e">' + esc(c.icon) + '</span><span class="n">' + esc(cap(it.note) || c.name) + '</span><b>' + fmt(it.amount) + '</b>' +
          (it.date && it.date !== qd ? '<span class="d">' + ddmm(it.date) + '</span>' : '') + '</button>';
      }).join('');
    }
    $('#composer').classList.toggle('has-text', !!input.value.trim());
    var btn = $('#qAdd');
    btn.disabled = !okCount;
    btn.textContent = okCount > 1 ? 'Thêm ' + okCount : 'Thêm';
  }

  function frequent() {
    var cutoff = ymd(addDays(new Date(), -120));
    var map = new Map();
    S.data.expenses.forEach(function (x) {
      if (x.date < cutoff || !x.note) return;
      var key = x.amount + '|' + P.normKey(x.note) + '|' + x.cat;
      var m = map.get(key) || { n: 0, last: '', x: x };
      m.n++;
      if (x.date >= m.last) { m.last = x.date; m.x = x; }
      map.set(key, m);
    });
    return Array.from(map.values()).filter(function (m) { return m.n >= 2; })
      .sort(function (a, b) { return b.n - a.n || (a.last < b.last ? 1 : -1); })
      .slice(0, 8).map(function (m) { return m.x; });
  }
  function renderQuick() {
    var list = frequent();
    var box = $('#quickChips');
    if (!list.length || S.search) { box.innerHTML = ''; return; }
    box.innerHTML = '<span class="quick-label">Bấm để thêm</span>' + list.map(function (x) {
      return '<button class="qchip" data-tpl="' + x.id + '"><span aria-hidden="true">' + esc(catById(x.cat).icon) + '</span><b>' + fmt(x.amount) + '</b> ' + esc(x.note) + '</button>';
    }).join('');
  }

  function rowHtml(x) {
    var c = catById(x.cat);
    var title = x.note ? cap(x.note) : c.name;
    var sub = [];
    if (x.note) sub.push(esc(c.name));
    if (x.method === 'bank') sub.push('<span class="badge" title="Chuyển khoản">CK</span>');
    if (x.photo) sub.push(IC.clip);
    var fl = S.flash[x.id] ? ' flash' : '';
    return '<div class="row-wrap" data-id="' + x.id + '"><button class="row-del" data-del="' + x.id + '" tabindex="-1" aria-hidden="true">Xoá</button>' +
      '<button class="row' + fl + '" data-edit="' + x.id + '">' + catDot(c) +
      '<span class="row-main"><span class="row-title">' + esc(title) + '</span>' + (sub.length ? '<span class="row-sub">' + sub.join(' ') + '</span>' : '') + '</span>' +
      '<span class="row-amt">' + money(x.amount) + '</span></button></div>';
  }
  function daysHtml(arr, withYear) {
    var out = '';
    groupBy(arr, function (x) { return x.date; }).forEach(function (list, d) {
      var lbl = ddmm(d) + (withYear ? '/' + d.slice(0, 4) : '');
      out += '<div class="day"><div class="day-head"><span class="day-date">' + lbl + '</span><span class="day-name">' + dayName(d) + '</span>' + money(total(list)) + '</div>' +
        list.map(rowHtml).join('') + '</div>';
    });
    return out;
  }
  // Tuần tính từ thứ Hai. Tuần lẻ đầu/cuối kỳ có dưới 4 ngày thì gộp vào tuần bên cạnh.
  function weekKeyFor(dateStr, p) {
    var mon = mondayOf(parseYmd(dateStr)), sun = addDays(mon, 6);
    if (mon < p.start) {
      if (daysBetween(p.s, ymd(sun)) + 1 < 4 && addDays(mon, 7) <= p.end) mon = addDays(mon, 7);
    } else if (sun > p.end) {
      if (daysBetween(ymd(mon), p.e) + 1 < 4 && addDays(mon, -7) >= p.start) mon = addDays(mon, -7);
    }
    return ymd(mon);
  }
  function weekHtml(mon, arr, p) {
    var first = weekKeyFor(p.s, p), last = weekKeyFor(p.e, p);
    var m = parseYmd(mon);
    var a = mon === first ? p.start : m, b = mon === last ? p.end : addDays(m, 6);
    var n = Math.round((m - parseYmd(first)) / (7 * 864e5)) + 1;
    var range;
    if (ymd(a) === ymd(b)) range = ddmm(ymd(a));
    else if (a.getMonth() === b.getMonth()) range = pad(a.getDate()) + '–' + ddmm(ymd(b));
    else range = ddmm(ymd(a)) + '–' + ddmm(ymd(b));
    return '<section class="week"><div class="week-head"><h3>Tuần ' + n + '</h3><span class="range">' + range + '</span>' + money(total(arr)) + '</div>' +
      '<div class="week-body">' + daysHtml(arr) + '</div></section>';
  }
  function searchItems(q) {
    var bare = P.stripMarks(q.toLowerCase()).trim();
    var amt = /^\d/.test(q.trim()) ? P.parseAmount(q) : null;
    return S.data.expenses.filter(function (x) {
      if (amt && x.amount === amt) return true;
      var hay = P.stripMarks((x.note + ' ' + catById(x.cat).name).toLowerCase());
      return hay.indexOf(bare) !== -1;
    });
  }
  function renderList() {
    var box = $('#ledgerList');
    var p = getPeriod(S.offset);
    var q = S.search.trim();
    var items = q ? searchItems(q) : inRange(p.s, p.e);
    if (S.filterCat) items = items.filter(function (x) { return x.cat === S.filterCat; });
    items = sortDesc(items);

    var fb = '';
    if (S.filterCat) {
      var c = catById(S.filterCat);
      fb += '<button class="fchip" data-action="clear-filter" aria-label="Bỏ lọc ' + esc(c.name) + '">' + esc(c.icon) + ' ' + esc(c.name) + IC.x + '</button>';
    }
    if (q || S.filterCat) fb += '<span class="total">' + items.length + ' khoản, tổng ' + fmt(total(items)) + '</span>';
    $('#filterBar').innerHTML = fb;

    if (!items.length) {
      if (q) box.innerHTML = '<div class="empty"><h3>Không thấy khoản nào</h3><p>Không có khoản chi nào khớp “' + esc(q) + '”. Thử gõ ít chữ hơn, hoặc gõ số tiền như 50k.</p></div>';
      else if (S.filterCat) box.innerHTML = '<div class="empty"><h3>Chưa có khoản nào</h3><p>' + esc(p.label) + ' chưa có khoản chi nào thuộc ' + esc(catById(S.filterCat).name) + '.</p></div>';
      else if (S.offset === 0) box.innerHTML = '<div class="empty"><h3>Sổ tháng này còn trống</h3><p>Gõ <span class="example">50k xăng</span> vào ô phía trên rồi bấm Thêm. Đã có sổ trong Ghi chú thì dán vào để nhập một lần.</p><button class="btn ghost" data-action="import">' + 'Nhập từ Ghi chú</button></div>';
      else box.innerHTML = '<div class="empty"><h3>Không có khoản chi nào</h3><p>' + esc(p.label) + ' chưa ghi khoản chi nào.</p></div>';
      return;
    }
    if (q) box.innerHTML = '<div class="week"><div class="week-body">' + daysHtml(items, true) + '</div></div>';
    else {
      var html = '';
      groupBy(items, function (x) { return weekKeyFor(x.date, p); }).forEach(function (arr, mon) { html += weekHtml(mon, arr, p); });
      box.innerHTML = html;
    }
    S.flash = {};
  }

  /* ================= thêm / xoá ================= */
  function addExpenses(list, msg) {
    var now = Date.now();
    var created = list.map(function (x, k) {
      return { id: uid(), amount: x.amount, cat: x.cat, note: x.note || '', date: x.date || todayStr(), method: x.method || S.qMethod,
        photo: x.photo || null, createdAt: now + (list.length - k), updatedAt: now };
    });
    Array.prototype.push.apply(S.data.expenses, created);
    S.data.settings.hintSeen = true;
    save();
    created.forEach(function (x) { S.flash[x.id] = true; });
    var o = offsetFor(created[0].date);
    if (S.view === 'ledger' && !S.search && o !== S.offset) S.offset = o;
    refresh();
    var sum = total(created);
    toast(msg || (created.length === 1
      ? 'Đã thêm ' + fmt(sum) + ' ' + (created[0].note || catById(created[0].cat).name)
      : 'Đã thêm ' + created.length + ' khoản, tổng ' + fmt(sum)), {
      label: 'Hoàn tác',
      fn: function () {
        var ids = {}; created.forEach(function (x) { ids[x.id] = true; });
        S.data.expenses = S.data.expenses.filter(function (x) { return !ids[x.id]; });
        save(); refresh(); toast('Đã bỏ ' + (created.length === 1 ? 'khoản vừa thêm' : created.length + ' khoản vừa thêm'));
      }
    });
    return created;
  }
  function deleteExpenses(ids) {
    var set = {}; ids.forEach(function (i) { set[i] = true; });
    var removed = S.data.expenses.filter(function (x) { return set[x.id]; });
    if (!removed.length) return;
    S.data.expenses = S.data.expenses.filter(function (x) { return !set[x.id]; });
    save(); refresh();
    var r = removed[0];
    toast(removed.length === 1 ? 'Đã xoá ' + fmt(r.amount) + ' ' + (r.note || catById(r.cat).name) : 'Đã xoá ' + removed.length + ' khoản', {
      label: 'Hoàn tác',
      fn: function () { Array.prototype.push.apply(S.data.expenses, removed); removed.forEach(function (x) { S.flash[x.id] = true; }); save(); refresh(); }
    });
  }
  function submitComposer(e) {
    if (e) e.preventDefault();
    renderPreview();
    var base = $('#qDate').value || todayStr();
    var list = [], left = [];
    S.preview.items.forEach(function (it, i) {
      if (!it.ok) { left.push(it.note); return; }
      var ov = S.qOverrides[i + ':' + it.note];
      if (ov) learn(it.note, ov);
      list.push({ amount: it.amount, cat: ov || it.cat, note: it.note, date: it.date || base, method: S.qMethod });
    });
    if (!list.length) { $('#qInput').focus(); return; }
    $('#qInput').value = left.join('; ');
    S.qOverrides = {};
    if (!left.length) $('#qInput').blur();
    addExpenses(list);
    renderPreview();
  }

  /* ================= THỐNG KÊ ================= */
  function niceTicks(max) {
    if (max <= 0) max = 100000;
    var raw = max / 3, mag = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / mag;
    var step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
    var top = Math.ceil(max / step - 1e-9) * step, out = [];
    for (var v = 0; v <= top + 1e-6; v += step) out.push(Math.round(v));
    return out;
  }
  function barPath(x, y, w, h, r) {
    r = Math.min(r, w / 2, h);
    return 'M' + x + ',' + (y + h) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (y + h) + 'Z';
  }
  var charts = {};
  function columnChart(id, o) {
    var W = o.width, H = o.height || 190;
    var padL = 40, padR = 6, padT = o.caps ? 22 : 14, padB = 24;
    var iw = W - padL - padR, ih = H - padT - padB;
    var n = o.values.length;
    var maxV = Math.max.apply(null, o.values.concat([o.ref ? o.ref.value * 1.15 : 0, 1]));
    var ticks = niceTicks(maxV), top = ticks[ticks.length - 1];
    var band = iw / n, bw = Math.max(2, Math.min(24, band * (o.barRatio || 0.62)));
    var y = function (v) { return padT + ih - (v / top) * ih; };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.aria) + '">';
    ticks.forEach(function (tv) {
      if (tv) s += '<line class="gridline" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(tv) + '" y2="' + y(tv) + '"/>';
      s += '<text x="' + (padL - 7) + '" y="' + (y(tv) + 3.5) + '" text-anchor="end">' + axisMoney(tv) + '</text>';
    });
    o.values.forEach(function (v, i) {
      if (!v) return;
      var cx = padL + band * (i + 0.5), h = Math.max(2, (v / top) * ih);
      s += '<path class="bar' + (o.dim && o.dim(i) ? ' dim' : '') + '" data-i="' + i + '" d="' + barPath(cx - bw / 2, padT + ih - h, bw, h, 4) + '"/>';
      var capTxt = o.caps && o.caps(i);
      if (capTxt) s += '<text class="cap" x="' + cx + '" y="' + (padT + ih - h - 6) + '" text-anchor="middle">' + capTxt + '</text>';
    });
    s += '<line class="baseline" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + (padT + ih + 0.5) + '" y2="' + (padT + ih + 0.5) + '"/>';
    if (o.ref && o.ref.value > 0) {
      var ry = y(o.ref.value);
      s += '<line class="ref" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + ry + '" y2="' + ry + '"/>';
      s += '<text class="ref-label" x="' + (W - padR) + '" y="' + (ry - 6) + '" text-anchor="end">' + esc(o.ref.label) + '</text>';
    }
    o.xLabels.forEach(function (l, i) {
      if (l) s += '<text x="' + (padL + band * (i + 0.5)) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(l) + '</text>';
    });
    s += '<rect class="hit" x="' + padL + '" y="0" width="' + iw + '" height="' + (padT + ih) + '"/>';
    s += '</svg>';
    charts[id] = { W: W, padL: padL, band: band, n: n, values: o.values, tip: o.tip, y: y, ih: ih, padT: padT };
    return '<div class="chart" data-chart="' + id + '">' + s + '<div class="tip"></div></div>';
  }
  function chartPointer(e) {
    var el = e.target.closest('.chart');
    if (!el) return;
    var c = charts[el.dataset.chart];
    var svg = $('svg', el);
    if (!c || !svg) return;
    var r = svg.getBoundingClientRect();
    var x = (e.clientX - r.left) * (c.W / r.width);
    var i = Math.floor((x - c.padL) / c.band);
    var tip = $('.tip', el);
    if (i < 0 || i >= c.n) { tip.classList.remove('show'); return; }
    $$('.bar', el).forEach(function (b) { b.classList.toggle('sel', Number(b.dataset.i) === i); });
    var v = c.values[i];
    var cx = (c.padL + c.band * (i + 0.5)) * (r.width / c.W);
    var cy = (v ? c.y(v) : c.padT + c.ih) * (r.height / svg.viewBox.baseVal.height);
    tip.innerHTML = c.tip(i);
    var half = 70;
    tip.style.left = Math.max(half, Math.min(r.width - half, cx)) + 'px';
    tip.style.top = cy + 'px';
    tip.classList.add('show');
  }
  function hideTips() {
    $$('.chart .tip.show').forEach(function (t) { t.classList.remove('show'); });
    $$('.chart .bar.sel').forEach(function (b) { b.classList.remove('sel'); });
  }
  function chartWidth() {
    var w = $('#view-stats').clientWidth || 340;
    return Math.max(260, Math.round(w - 34));
  }

  function renderStats() {
    var v = $('#view-stats');
    var p = getPeriod(S.offset);
    var items = inRange(p.s, p.e);
    var spent = total(items);
    var t = todayStr();
    var isCurrent = t >= p.s && t <= p.e;
    var elapsed = isCurrent ? daysBetween(p.s, t) + 1 : p.days;
    var pp = getPeriod(S.offset - 1);
    var ppEnd = isCurrent ? ymd(addDays(pp.start, elapsed - 1)) : pp.e;
    if (ppEnd > pp.e) ppEnd = pp.e;
    var prev = total(inRange(pp.s, ppEnd));
    var budget = Number(S.data.settings.budget) || 0;

    var h = '<h1 class="page-title">Thống kê</h1>';
    var delta = '';
    if (prev > 0) {
      var pct = Math.round((spent - prev) / prev * 100);
      var cmp = isCurrent ? 'so với ' + elapsed + ' ngày đầu ' + pp.name : 'so với ' + pp.name;
      delta = pct === 0 ? '<div class="d">Bằng ' + cmp.replace('so với ', '') + '</div>'
        : '<div class="d ' + (pct > 0 ? 'up' : 'down') + '">' + (pct > 0 ? IC.up : IC.down) + (pct > 0 ? 'Chi nhiều hơn ' : 'Chi ít hơn ') + Math.abs(pct) + '% ' + esc(cmp) + '</div>';
    } else delta = '<div class="d">' + cap(pp.name) + ' chưa có số liệu để so sánh</div>';

    var byDay = {};
    items.forEach(function (x) { byDay[x.date] = (byDay[x.date] || 0) + x.amount; });
    var topDay = Object.keys(byDay).sort(function (a, b) { return byDay[b] - byDay[a]; })[0];
    var byCat = {};
    items.forEach(function (x) { byCat[x.cat] = (byCat[x.cat] || 0) + x.amount; });
    var catIds = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
    var topCat = catIds[0] ? catById(catIds[0]) : null;

    h += '<div class="tiles">' +
      '<div class="tile hero"><div class="l">Tổng chi ' + esc(p.name) + '</div><div class="v">' + money(spent) + '</div>' + delta + '</div>' +
      '<div class="tile"><div class="l">Trung bình mỗi ngày</div><div class="v">' + money(elapsed ? spent / elapsed : 0) + '</div><div class="d">tính trên ' + elapsed + ' ngày</div></div>' +
      '<div class="tile"><div class="l">Số khoản</div><div class="v">' + items.length + '</div><div class="d">' + Object.keys(byDay).length + ' ngày có chi</div></div>' +
      '<div class="tile"><div class="l">Ngày chi nhiều nhất</div><div class="v">' + (topDay ? money(byDay[topDay]) : '–') + '</div><div class="d">' + (topDay ? DOW_LONG[parseYmd(topDay).getDay()] + ', ' + ddmm(topDay) : 'chưa có') + '</div></div>' +
      '<div class="tile"><div class="l">Chi nhiều nhất cho</div><div class="v">' + (topCat ? esc(topCat.icon) + ' ' + money(byCat[topCat.id]) : '–') + '</div><div class="d">' + (topCat ? esc(topCat.name) + ', ' + Math.round(byCat[topCat.id] / spent * 100) + '% tổng chi' : 'chưa có') + '</div></div>' +
      '</div>';

    var W = chartWidth();
    if (items.length) {
      // theo ngày
      var vals = [], labels = [], counts = [];
      for (var i = 0; i < p.days; i++) { vals.push(0); counts.push(0); }
      items.forEach(function (x) { var k = daysBetween(p.s, x.date); if (k >= 0 && k < p.days) { vals[k] += x.amount; counts[k]++; } });
      var marks = [0, 4, 9, 14, 19, 24, p.days - 1];
      for (var j = 0; j < p.days; j++) labels.push(marks.indexOf(j) !== -1 && !(j === 24 && p.days - 1 - 24 < 3) ? String(addDays(p.start, j).getDate()) : '');
      var daily = budget > 0 ? budget / p.days : 0;
      h += '<div class="section"><h2>Chi theo ngày</h2>' +
        (daily ? '<p class="sub">Đường nét đứt là mức chi mỗi ngày để vừa ngân sách ' + fmt(budget) + '.</p>' : '<p class="sub">Chạm vào cột để xem số tiền từng ngày.</p>') +
        '<div class="panel">' + columnChart('daily', {
          width: W, values: vals, xLabels: labels,
          aria: 'Biểu đồ chi theo ngày, ' + p.label,
          ref: daily ? { value: daily, label: 'Mức/ngày ' + fmt(roundK(daily)) } : null,
          tip: function (k) {
            var d = ymd(addDays(p.start, k));
            return '<b>' + DOW_LONG[parseYmd(d).getDay()] + ', ' + ddmm(d) + '</b><br>' + (vals[k] ? fmt(vals[k]) + ' (' + counts[k] + ' khoản)' : 'Không chi');
          }
        }) + '</div></div>';

      // theo danh mục
      var maxC = byCat[catIds[0]];
      h += '<div class="section"><h2>Theo danh mục</h2><p class="sub">Chạm vào một danh mục để xem các khoản trong sổ.</p><div class="panel flush cat-list">' +
        catIds.map(function (id) {
          var c = catById(id), val = byCat[id];
          return '<button class="cat-row" data-filter-cat="' + esc(id) + '">' + catDot(c) + '<span class="name">' + esc(c.name) + '</span>' +
            '<span class="amt">' + fmt(val) + '<small>' + Math.round(val / spent * 100) + '%</small></span>' +
            '<span class="track"><span style="width:' + (val / maxC * 100).toFixed(1) + '%"></span></span></button>';
        }).join('') + '</div></div>';

      // tiền mặt / chuyển khoản
      var cash = total(items.filter(function (x) { return x.method !== 'bank'; }));
      var bank = spent - cash;
      h += '<div class="section"><h2>Tiền mặt và chuyển khoản</h2><div class="panel">' +
        '<div class="split" role="img" aria-label="Tiền mặt ' + fmt(cash) + ', chuyển khoản ' + fmt(bank) + '">' +
        (cash ? '<span style="flex:' + cash + ';background:var(--accent)"></span>' : '') +
        (bank ? '<span style="flex:' + bank + ';background:var(--series-2)"></span>' : '') + '</div>' +
        '<div class="legend">' +
        '<div><i style="background:var(--accent)"></i>Tiền mặt<span class="v">' + fmt(cash) + '<small>' + Math.round(cash / spent * 100) + '%</small></span></div>' +
        '<div><i style="background:var(--series-2)"></i>Chuyển khoản<span class="v">' + fmt(bank) + '<small>' + Math.round(bank / spent * 100) + '%</small></span></div>' +
        '</div></div></div>';
    } else {
      h += '<div class="section"><div class="empty"><h3>Chưa có số liệu</h3><p>' + esc(p.label) + ' chưa có khoản chi nào để thống kê.</p></div></div>';
    }

    // 6 kỳ gần đây
    var tv = [], tl = [], tp = [];
    for (var o = S.offset - 5; o <= S.offset; o++) {
      var q = getPeriod(o);
      tp.push(q); tv.push(total(inRange(q.s, q.e))); tl.push(q.tick);
    }
    if (tv.some(function (x) { return x > 0; })) {
      var prevVals = tv.slice(0, 5).filter(function (x) { return x > 0; });
      var avg = prevVals.length ? prevVals.reduce(function (a, b) { return a + b; }, 0) / prevVals.length : 0;
      h += '<div class="section"><h2>6 tháng gần đây</h2><p class="sub">' + (avg ? 'Đường nét đứt là mức trung bình của các tháng trước.' : 'Cột đậm là ' + esc(p.name) + '.') + '</p><div class="panel">' +
        columnChart('trend', {
          width: W, height: 200, values: tv, xLabels: tl, barRatio: 0.5,
          aria: 'Tổng chi 6 tháng gần đây',
          dim: function (k) { return k !== 5; },
          caps: function (k) { return k === 5 && tv[k] ? fmt(tv[k]) : null; },
          ref: avg ? { value: avg, label: 'TB ' + fmt(roundK(avg)) } : null,
          tip: function (k) { return '<b>' + esc(tp[k].label) + '</b><br>' + (tv[k] ? fmt(tv[k]) : 'Không chi'); }
        }) + '</div></div>';
    }

    if (items.length) {
      var big = items.slice().sort(function (a, b) { return b.amount - a.amount; }).slice(0, 5);
      h += '<div class="section"><h2>Khoản lớn nhất</h2><div class="panel flush top-list">' + big.map(rowHtml).join('') + '</div></div>';
    }
    v.innerHTML = h;
  }

  /* ================= NGÂN SÁCH ================= */
  function renderBudget() {
    var v = $('#view-budget');
    var p = getPeriod(S.offset);
    var items = inRange(p.s, p.e);
    var spent = total(items);
    var t = todayStr();
    var isCurrent = t >= p.s && t <= p.e;
    var budget = Number(S.data.settings.budget) || 0;
    var h = '<h1 class="page-title">Ngân sách</h1>';

    if (budget > 0) {
      var ratio = spent / budget, state = ratio > 1 ? 'over' : ratio >= 0.8 ? 'warn' : '';
      var remain = budget - spent;
      var elapsed = isCurrent ? daysBetween(p.s, t) + 1 : p.days;
      var daysLeft = isCurrent ? daysBetween(t, p.e) + 1 : 0;
      var forecast = elapsed >= 3 ? spent / elapsed * p.days : 0;
      var status = state === 'over' ? '<span class="status over">' + IC.warn + 'Đã vượt ngân sách ' + fmt(-remain) + '</span>'
        : state === 'warn' ? '<span class="status warn">' + IC.warn + 'Đã dùng ' + Math.round(ratio * 100) + '%, sắp chạm ngân sách</span>'
        : 'Đã dùng ' + Math.round(ratio * 100) + '% ngân sách ' + esc(p.name);
      h += '<div class="panel budget-hero"><div class="big">' + money(spent) + '</div>' +
        '<div class="of">đã chi trên ' + fmt(budget) + '</div>' +
        '<div class="meter ' + state + '"><span style="width:' + Math.min(100, ratio * 100).toFixed(1) + '%"></span></div>' +
        '<div class="sum-meta"><span>' + status + '</span></div>' +
        '<div class="budget-facts">' +
        '<div><span>' + (remain >= 0 ? 'Còn lại' : 'Vượt') + '</span><b>' + fmt(Math.abs(remain)) + '</b></div>' +
        (isCurrent ? '<div><span>Mỗi ngày còn được tiêu</span><b>' + (remain > 0 ? fmt(roundK(remain / daysLeft)) : '0k') + '</b></div>' : '<div><span>Trung bình mỗi ngày</span><b>' + fmt(spent / p.days) + '</b></div>') +
        (forecast && isCurrent ? '<div><span>Dự kiến cả tháng</span><b>' + fmt(roundK(forecast)) + '</b></div>' : '') +
        '<div><span>' + (isCurrent ? 'Đã qua' : 'Số ngày') + '</span><b>' + (isCurrent ? elapsed + '/' + p.days + ' ngày' : p.days + ' ngày') + '</b></div>' +
        '</div>' +
        '<div style="margin-top:14px"><button class="btn ghost block" data-action="budget">Sửa ngân sách tháng</button></div></div>';
    } else {
      h += '<div class="panel"><p style="margin:0 0 12px;color:var(--ink-2)">Đặt số tiền tối đa muốn tiêu mỗi tháng. App sẽ báo còn bao nhiêu, mỗi ngày nên tiêu bao nhiêu, và nhắc khi sắp chạm mức.</p>' +
        '<button class="btn primary block" data-action="budget">Đặt ngân sách tháng</button></div>';
    }

    var byCat = {};
    items.forEach(function (x) { byCat[x.cat] = (byCat[x.cat] || 0) + x.amount; });
    var cb = S.data.settings.catBudgets || {};
    var list = cats().slice().sort(function (a, b) {
      var ca = Number(cb[a.id]) || 0, cbv = Number(cb[b.id]) || 0;
      if (!!ca !== !!cbv) return ca ? -1 : 1;
      return (byCat[b.id] || 0) - (byCat[a.id] || 0);
    });
    h += '<div class="section"><h2>Hạn mức theo danh mục</h2><p class="sub">Không bắt buộc. Đặt cho những khoản dễ tiêu lố như ăn uống, mua sắm.</p><div class="panel flush cat-list">' +
      list.map(function (c) {
        var val = byCat[c.id] || 0, capV = Number(cb[c.id]) || 0;
        var inner = catDot(c) + '<span class="name">' + esc(c.name) + '</span>';
        if (capV) {
          var r = val / capV, st = r > 1 ? 'over' : r >= 0.8 ? 'warn' : '';
          inner += '<span class="amt">' + fmt(val) + '<small>/ ' + fmt(capV) + '</small></span>' +
            '<span class="track ' + st + '"><span style="width:' + Math.min(100, r * 100).toFixed(1) + '%"></span></span>' +
            '<span class="meta">' + (st === 'over' ? '<span class="status over">' + IC.warn + 'Vượt ' + fmt(val - capV) + '</span>'
              : st === 'warn' ? '<span class="status warn">' + IC.warn + 'Còn ' + fmt(capV - val) + '</span>'
              : '<span>Còn ' + fmt(capV - val) + '</span>') + '<span class="cap-btn">Sửa</span></span>';
        } else {
          inner += '<span class="amt">' + (val ? fmt(val) : '') + ' <span class="cap-btn">Đặt mức</span></span>';
        }
        return '<button class="cat-row" data-cap="' + esc(c.id) + '">' + inner + '</button>';
      }).join('') + '</div></div>';
    v.innerHTML = h;
  }

  function openBudgetSheet() {
    var cur = Number(S.data.settings.budget) || 0;
    openSheet(function (body) {
      body.innerHTML = '<div class="sheet-head"><h2>Ngân sách mỗi tháng</h2><button class="icon-btn" data-close aria-label="Đóng">' + IC.x + '</button></div>' +
        '<label class="amount-field" id="bWrap"><span class="sr-only">Số tiền</span><input id="bAmt" inputmode="decimal" autocomplete="off" placeholder="3tr" value="' + (cur ? amountStr(cur) : '') + '"><span class="amount-hint" id="bHint"></span></label>' +
        '<div class="quick-amt">' + ['2tr', '3tr', '4tr', '5tr', '7tr'].map(function (a) { return '<button type="button" data-amt="' + a + '">' + a + '</button>'; }).join('') + '</div>' +
        '<p>Gõ như 3tr, 2tr5 hoặc 3000k.</p>' +
        '<div class="sheet-actions">' + (cur ? '<button class="btn danger-ghost" id="bDel">Bỏ ngân sách</button>' : '') + '<button class="btn primary" id="bSave">Lưu</button></div>';
      var inp = $('#bAmt', body), hint = $('#bHint', body);
      function upd() { var a = P.parseAmount(inp.value); hint.textContent = a ? '= ' + a.toLocaleString('vi-VN') + 'đ' : ''; }
      inp.addEventListener('input', upd); upd();
      $$('[data-amt]', body).forEach(function (b) { b.addEventListener('click', function () { inp.value = b.dataset.amt; upd(); }); });
      function doSave() {
        var a = P.parseAmount(inp.value);
        if (!a) { $('#bWrap', body).classList.remove('err'); void body.offsetWidth; $('#bWrap', body).classList.add('err'); hint.textContent = 'Nhập số tiền, ví dụ 3tr'; return; }
        S.data.settings.budget = a; save(); closeSheet(); refresh(); toast('Đã đặt ngân sách ' + fmt(a) + ' mỗi tháng');
      }
      $('#bSave', body).addEventListener('click', doSave);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') doSave(); });
      var del = $('#bDel', body);
      if (del) del.addEventListener('click', function () { S.data.settings.budget = 0; save(); closeSheet(); refresh(); toast('Đã bỏ ngân sách tháng'); });
      inp.focus({ preventScroll: true });
    });
  }
  function openCapSheet(catId) {
    var c = catById(catId);
    var cur = Number((S.data.settings.catBudgets || {})[catId]) || 0;
    openSheet(function (body) {
      body.innerHTML = '<div class="sheet-head"><h2>' + esc(c.icon) + ' Hạn mức ' + esc(c.name) + '</h2><button class="icon-btn" data-close aria-label="Đóng">' + IC.x + '</button></div>' +
        '<label class="amount-field" id="cWrap"><span class="sr-only">Hạn mức mỗi tháng</span><input id="cAmt" inputmode="decimal" autocomplete="off" placeholder="500k" value="' + (cur ? amountStr(cur) : '') + '"><span class="amount-hint" id="cHint"></span></label>' +
        '<p>Số tiền tối đa cho ' + esc(c.name.toLowerCase()) + ' mỗi tháng.</p>' +
        '<div class="sheet-actions">' + (cur ? '<button class="btn danger-ghost" id="cDel">Bỏ hạn mức</button>' : '') + '<button class="btn primary" id="cSave">Lưu</button></div>';
      var inp = $('#cAmt', body), hint = $('#cHint', body);
      function upd() { var a = P.parseAmount(inp.value); hint.textContent = a ? '= ' + a.toLocaleString('vi-VN') + 'đ' : ''; }
      inp.addEventListener('input', upd); upd();
      function doSave() {
        var a = P.parseAmount(inp.value);
        if (!a) { $('#cWrap', body).classList.add('err'); hint.textContent = 'Nhập số tiền, ví dụ 500k'; return; }
        S.data.settings.catBudgets[catId] = a; save(); closeSheet(); refresh(); toast('Đã đặt hạn mức ' + c.name + ' ' + fmt(a));
      }
      $('#cSave', body).addEventListener('click', doSave);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') doSave(); });
      var del = $('#cDel', body);
      if (del) del.addEventListener('click', function () { delete S.data.settings.catBudgets[catId]; save(); closeSheet(); refresh(); toast('Đã bỏ hạn mức ' + c.name); });
      inp.focus({ preventScroll: true });
    });
  }

  /* ================= CÀI ĐẶT ================= */
  var installEvt = null;
  function isStandalone() { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }
  function segHtml(name, opts, val) {
    return '<div class="seg" role="radiogroup" data-set="' + name + '">' + opts.map(function (o) {
      return '<button type="button" role="radio" data-v="' + o[0] + '" aria-checked="' + (String(val) === String(o[0])) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function renderSettings() {
    var v = $('#view-settings');
    var st = S.data.settings;
    var counts = {};
    S.data.expenses.forEach(function (x) { counts[x.cat] = (counts[x.cat] || 0) + 1; });
    var h = '<h1 class="page-title">Cài đặt</h1>';

    h += '<div class="section"><h2>Danh mục</h2><p class="sub">Từ khoá của danh mục giúp app tự đoán khi bạn gõ nhanh.</p><div class="list">' +
      cats().map(function (c) {
        return '<button class="item" data-cat-edit="' + esc(c.id) + '">' + catDot(c) + '<span class="t">' + esc(c.name) + '<small>' + (counts[c.id] || 0) + ' khoản</small></span>' + IC.chev + '</button>';
      }).join('') +
      '<button class="item" data-action="cat-new"><span class="ico">' + IC.plus + '</span><span class="t" style="color:var(--accent);font-weight:600">Thêm danh mục</span></button>' +
      '</div></div>';

    var days = '';
    for (var d = 1; d <= 28; d++) days += '<option value="' + d + '"' + (Number(st.monthStart) === d ? ' selected' : '') + '>Ngày ' + d + '</option>';
    h += '<div class="section"><h2>Hiển thị</h2><div class="list">' +
      '<div class="item" style="flex-wrap:wrap"><span class="t">Giao diện</span>' + segHtml('theme', [['auto', 'Theo máy'], ['light', 'Sáng'], ['dark', 'Tối']], st.theme) + '</div>' +
      '<div class="item" style="flex-wrap:wrap"><span class="t">Cách ghi số tiền</span>' + segHtml('moneyStyle', [['k', '50k'], ['full', '50.000đ']], st.moneyStyle) + '</div>' +
      '<div class="item" style="flex-wrap:wrap"><span class="t">Cách trả mặc định</span>' + segHtml('method', [['cash', 'Tiền mặt'], ['bank', 'Chuyển khoản']], st.method) + '</div>' +
      '<label class="item"><span class="t">Tháng bắt đầu từ<small>Đổi nếu bạn tính theo ngày nhận lương</small></span><select id="setMonthStart">' + days + '</select></label>' +
      '</div></div>';

    h += '<div class="section"><h2>Dữ liệu</h2><p class="sub">Dữ liệu chỉ nằm trên máy này. Nên tải bản sao lưu mỗi tháng một lần.</p><div class="list">' +
      '<button class="item" data-action="import"><span class="ico">' + IC.note + '</span><span class="t">Nhập từ Ghi chú<small>Dán sổ cũ dạng “01/11: 50k xăng; 20k phà”</small></span>' + IC.chev + '</button>' +
      '<button class="item" data-action="backup"><span class="ico">' + IC.save + '</span><span class="t">Tải bản sao lưu<small>File .json, có cả ảnh hoá đơn</small></span></button>' +
      '<label class="item" style="cursor:pointer"><span class="ico">' + IC.open + '</span><span class="t">Khôi phục từ bản sao lưu<small>Chọn file .json đã tải trước đây</small></span><input type="file" id="restoreFile" accept=".json,application/json" hidden></label>' +
      '<button class="item" data-action="csv"><span class="ico">' + IC.table + '</span><span class="t">Xuất bảng tính<small>File .csv mở bằng Excel, Google Sheets, Numbers</small></span></button>' +
      '<button class="item danger" data-action="wipe"><span class="ico">' + IC.trash + '</span><span class="t">Xoá toàn bộ dữ liệu</span></button>' +
      '</div></div>';

    if (!isStandalone()) {
      h += '<div class="section"><h2>Cài lên màn hình chính</h2><div class="panel">' +
        (installEvt ? '<button class="btn primary block" data-action="install" style="margin-bottom:12px">' + IC.phone + 'Cài Sổ Chi</button>' : '') +
        '<ol class="steps"><li>iPhone: mở trang này bằng Safari, bấm nút Chia sẻ, chọn <b>Thêm vào MH chính</b>.</li>' +
        '<li>Android: mở bằng Chrome, bấm menu ⋮, chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>.</li></ol>' +
        '<p class="chart-note" style="margin:6px 0 0">Mở từ màn hình chính thì app chạy toàn màn hình, không cần mạng, và iPhone không tự xoá dữ liệu.</p>' +
        '</div></div>';
    }
    h += '<p class="foot-note">Sổ Chi đang lưu ' + S.data.expenses.length + ' khoản chi trên máy này.</p>';
    v.innerHTML = h;
  }

  var EMOJIS = ['🍜', '☕', '🧋', '🍺', '🛒', '⛽', '🛵', '🚌', '⛴️', '🏠', '💡', '📱', '🛍️', '👕', '💪', '💊', '💈', '🎬', '🎮', '🎁', '📚', '🐶', '👶', '💼', '✈️', '🧾', '💸', '❤️', '📦'];
  function openCategorySheet(catId) {
    var isNew = !catId;
    var c = isNew ? { id: 'c' + uid(), name: '', icon: '🏷️', color: 'violet', keywords: [] } : Object.assign({}, catById(catId));
    openSheet(function (body) {
      body.innerHTML = '<div class="sheet-head"><h2>' + (isNew ? 'Thêm danh mục' : 'Sửa danh mục') + '</h2><button class="icon-btn" data-close aria-label="Đóng">' + IC.x + '</button></div>' +
        '<div class="row2" style="grid-template-columns:76px 1fr"><label class="field"><span>Biểu tượng</span><input id="kIcon" value="' + esc(c.icon) + '" maxlength="8" style="text-align:center;font-size:22px;padding:7px"></label>' +
        '<label class="field"><span>Tên</span><input id="kName" value="' + esc(c.name) + '" placeholder="VD: Cà phê" maxlength="30"></label></div>' +
        '<div class="quick-amt" style="margin-top:-6px">' + EMOJIS.map(function (e) { return '<button type="button" data-emoji="' + e + '" aria-label="Chọn ' + e + '">' + e + '</button>'; }).join('') + '</div>' +
        '<div class="field"><span class="field-label">Màu</span><div class="swatches" role="radiogroup">' + Object.keys(CAT_COLORS).map(function (k) {
          return '<button type="button" role="radio" aria-label="Màu ' + k + '" data-color="' + k + '" aria-checked="' + (k === c.color) + '" style="background:' + CAT_COLORS[k] + '"></button>';
        }).join('') + '</div></div>' +
        '<label class="field"><span>Từ khoá (cách nhau bằng dấu phẩy)</span><textarea id="kKw" rows="3" placeholder="VD: cafe, cà phê, trà sữa">' + esc((c.keywords || []).join(', ')) + '</textarea></label>' +
        '<div class="sheet-actions">' + (!isNew && c.id !== 'khac' ? '<button class="btn danger-ghost" id="kDel">Xoá</button>' : '') + '<button class="btn primary" id="kSave">Lưu</button></div>';
      $$('[data-emoji]', body).forEach(function (b) { b.addEventListener('click', function () { $('#kIcon', body).value = b.dataset.emoji; }); });
      $$('[data-color]', body).forEach(function (b) {
        b.addEventListener('click', function () {
          c.color = b.dataset.color;
          $$('[data-color]', body).forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
        });
      });
      $('#kSave', body).addEventListener('click', function () {
        var name = $('#kName', body).value.trim();
        if (!name) { $('#kName', body).focus(); toast('Đặt tên cho danh mục'); return; }
        c.name = name;
        c.icon = $('#kIcon', body).value.trim() || '🏷️';
        c.keywords = $('#kKw', body).value.split(/[,;\n]/).map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
        if (isNew) {
          var list = S.data.categories, ki = list.findIndex(function (x) { return x.id === 'khac'; });
          list.splice(ki === -1 ? list.length : ki, 0, c);
        } else {
          S.data.categories = S.data.categories.map(function (x) { return x.id === c.id ? c : x; });
        }
        save(); closeSheet(); refresh(); renderPreview();
        toast(isNew ? 'Đã thêm danh mục ' + c.name : 'Đã lưu danh mục ' + c.name);
      });
      var del = $('#kDel', body);
      if (del) del.addEventListener('click', function () {
        var n = S.data.expenses.filter(function (x) { return x.cat === c.id; }).length;
        choose('Xoá danh mục ' + c.name + '?', n ? n + ' khoản chi của danh mục này sẽ chuyển sang <b>Khác</b>.' : 'Danh mục này chưa có khoản chi nào.', [
          { key: 'del', label: 'Xoá danh mục', cls: 'danger' }, { key: 'no', label: 'Giữ lại', cls: 'ghost' }
        ]).then(function (k) {
          if (k !== 'del') return;
          S.data.expenses.forEach(function (x) { if (x.cat === c.id) x.cat = 'khac'; });
          S.data.categories = S.data.categories.filter(function (x) { return x.id !== c.id; });
          delete S.data.settings.catBudgets[c.id];
          Object.keys(S.data.learned).forEach(function (k2) { if (S.data.learned[k2] === c.id) delete S.data.learned[k2]; });
          if (S.filterCat === c.id) S.filterCat = null;
          save(); closeSheet(); refresh(); renderPreview();
          toast('Đã xoá danh mục ' + c.name);
        });
      });
      if (isNew) $('#kName', body).focus({ preventScroll: true });
    });
  }

  /* ================= thêm / sửa chi tiết ================= */
  function openExpense(exp, preset) {
    preset = preset || {};
    var isNew = !exp;
    var d = exp ? Object.assign({}, exp) : {
      id: uid(), amount: preset.amount || 0, cat: preset.cat || 'khac', note: preset.note || '',
      date: preset.date || $('#qDate').value || todayStr(), method: preset.method || S.qMethod, photo: null
    };
    var catTouched = !isNew || !!preset.cat;
    var photo; // undefined: giữ nguyên, Blob: ảnh mới, null: bỏ ảnh
    var thumbUrl = null;
    openSheet(function (body) {
      body.innerHTML = '<div class="sheet-head"><h2>' + (isNew ? 'Thêm khoản chi' : 'Sửa khoản chi') + '</h2><button class="icon-btn" data-close aria-label="Đóng">' + IC.x + '</button></div>' +
        '<label class="amount-field" id="fWrap"><span class="sr-only">Số tiền</span><input id="fAmount" inputmode="decimal" autocomplete="off" placeholder="0k" value="' + (d.amount ? amountStr(d.amount) : '') + '"><span class="amount-hint" id="fHint"></span></label>' +
        '<div class="quick-amt">' + ['10k', '20k', '50k', '100k', '200k', '500k'].map(function (a) { return '<button type="button" data-amt="' + a + '">' + a + '</button>'; }).join('') + '</div>' +
        '<label class="field"><span>Ghi chú</span><input id="fNote" value="' + esc(d.note) + '" placeholder="VD: xăng, phà, lẩu" autocomplete="off" maxlength="120"></label>' +
        '<div class="field"><span class="field-label" id="fCatLbl">Danh mục</span><div class="cat-grid" role="radiogroup" aria-labelledby="fCatLbl">' +
        cats().map(function (c) { return '<button type="button" class="cat-opt" role="radio" aria-checked="' + (c.id === d.cat) + '" data-cat="' + esc(c.id) + '">' + catDot(c) + '<span>' + esc(c.name) + '</span></button>'; }).join('') +
        '</div></div>' +
        '<label class="field"><span>Ngày</span><input type="date" id="fDate" value="' + d.date + '"></label>' +
        '<div class="field"><span class="field-label">Cách trả</span><div class="seg wide" role="radiogroup" id="fMethod">' +
        '<button type="button" role="radio" data-m="cash" aria-checked="' + (d.method !== 'bank') + '">Tiền mặt</button>' +
        '<button type="button" role="radio" data-m="bank" aria-checked="' + (d.method === 'bank') + '">Chuyển khoản</button></div></div>' +
        '<div class="field"><span class="field-label">Ảnh hoá đơn</span><div class="photo-row" id="fPhoto"></div><input type="file" id="fFile" accept="image/*" hidden></div>' +
        '<div class="sheet-actions sticky">' + (isNew ? '' : '<button type="button" class="btn danger-ghost" id="fDel">Xoá</button>') +
        '<button type="button" class="btn primary" id="fSave">' + (isNew ? 'Thêm' : 'Lưu') + '</button></div>';

      var amt = $('#fAmount', body), hint = $('#fHint', body), wrap = $('#fWrap', body);
      function updAmt() {
        var a = P.parseAmount(amt.value);
        wrap.classList.remove('err');
        hint.textContent = a ? '= ' + a.toLocaleString('vi-VN') + 'đ' : (amt.value.trim() ? 'Chưa hiểu số tiền' : '');
      }
      amt.addEventListener('input', updAmt); updAmt();
      $$('[data-amt]', body).forEach(function (b) { b.addEventListener('click', function () { amt.value = b.dataset.amt; updAmt(); }); });

      function setCat(id) {
        d.cat = id;
        $$('.cat-opt', body).forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.cat === id)); });
      }
      $$('.cat-opt', body).forEach(function (b) { b.addEventListener('click', function () { catTouched = true; setCat(b.dataset.cat); }); });
      $('#fNote', body).addEventListener('input', function (e) {
        if (!catTouched) setCat(P.detectCategory(e.target.value, cats(), S.data.learned));
      });
      $$('#fMethod button', body).forEach(function (b) {
        b.addEventListener('click', function () {
          d.method = b.dataset.m;
          $$('#fMethod button', body).forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
        });
      });

      var file = $('#fFile', body), box = $('#fPhoto', body);
      function renderPhoto() {
        box.innerHTML = '';
        var has = photo instanceof Blob || (photo === undefined && d.photo);
        if (!has) {
          var add = document.createElement('button');
          add.type = 'button'; add.className = 'btn ghost';
          add.innerHTML = IC.cam + 'Chụp hoặc chọn ảnh';
          add.addEventListener('click', function () { file.click(); });
          box.appendChild(add);
          return;
        }
        var img = document.createElement('img');
        img.className = 'thumb'; img.alt = 'Ảnh hoá đơn'; img.style.cursor = 'zoom-in';
        var setSrc = function (blob) {
          if (!blob) return;
          if (thumbUrl) URL.revokeObjectURL(thumbUrl);
          thumbUrl = URL.createObjectURL(blob);
          img.src = thumbUrl;
        };
        if (photo instanceof Blob) setSrc(photo); else Photos.get(d.photo).then(setSrc).catch(function () {});
        img.addEventListener('click', function () { if (img.src) openViewer(img.src); });
        var ch = document.createElement('button'); ch.type = 'button'; ch.className = 'text-btn'; ch.textContent = 'Đổi ảnh';
        ch.addEventListener('click', function () { file.click(); });
        var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'text-btn'; rm.style.color = 'var(--bad)'; rm.textContent = 'Bỏ ảnh';
        rm.addEventListener('click', function () { photo = null; renderPhoto(); });
        box.appendChild(img); box.appendChild(ch); box.appendChild(rm);
      }
      file.addEventListener('change', function () {
        var f = file.files && file.files[0];
        if (!f) return;
        compressImage(f).then(function (b) { photo = b; renderPhoto(); }).catch(function () { toast('Không đọc được ảnh này. Thử ảnh khác.'); });
        file.value = '';
      });
      renderPhoto();

      function doSave() {
        var a = P.parseAmount(amt.value);
        if (!a) {
          wrap.classList.remove('err'); void wrap.offsetWidth; wrap.classList.add('err');
          hint.textContent = 'Nhập số tiền, ví dụ 50k';
          amt.focus();
          return;
        }
        d.amount = a;
        d.note = $('#fNote', body).value.trim();
        d.date = $('#fDate', body).value || todayStr();
        var step = Promise.resolve();
        if (photo instanceof Blob) {
          var pid = 'p' + uid();
          step = Photos.put(pid, photo).then(function () { d.photo = pid; }).catch(function () { toast('Không lưu được ảnh, khoản chi vẫn được lưu'); });
        } else if (photo === null) d.photo = null;
        step.then(function () {
          if (d.note) learn(d.note, d.cat);
          closeSheet();
          if (isNew) {
            addExpenses([d]);
          } else {
            d.updatedAt = Date.now();
            S.data.expenses = S.data.expenses.map(function (x) { return x.id === d.id ? d : x; });
            save();
            S.flash[d.id] = true;
            refresh();
            toast('Đã lưu ' + fmt(d.amount) + ' ' + (d.note || catById(d.cat).name));
          }
        });
      }
      $('#fSave', body).addEventListener('click', doSave);
      amt.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('#fNote', body).focus(); } });
      $('#fNote', body).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doSave(); } });
      var del = $('#fDel', body);
      if (del) del.addEventListener('click', function () { closeSheet(); deleteExpenses([d.id]); });
      if (isNew && !d.amount) amt.focus({ preventScroll: true });
    }, { onClose: function () { if (thumbUrl) setTimeout(function () { URL.revokeObjectURL(thumbUrl); }, 400); } });
  }

  function pickCategory(current, title) {
    return new Promise(function (resolve) {
      openSheet(function (body) {
        body.innerHTML = '<div class="sheet-head"><h2>' + esc(title) + '</h2><button class="icon-btn" data-close aria-label="Đóng">' + IC.x + '</button></div>' +
          '<div class="cat-grid" role="radiogroup">' + cats().map(function (c) {
            return '<button type="button" class="cat-opt" role="radio" aria-checked="' + (c.id === current) + '" data-cat="' + esc(c.id) + '">' + catDot(c) + '<span>' + esc(c.name) + '</span></button>';
          }).join('') + '</div>' +
          '<p style="margin-top:14px">Lần sau gõ đúng ghi chú này, app sẽ nhớ danh mục bạn chọn.</p>';
        $$('.cat-opt', body).forEach(function (b) { b.addEventListener('click', function () { resolve(b.dataset.cat); closeSheet(); }); });
      }, { onClose: function () { resolve(null); } });
    });
  }

  /* ================= nhập từ Ghi chú ================= */
  function openImport() {
    var rows = [];
    openSheet(function (body) {
      var y = new Date().getFullYear();
      body.innerHTML = '<div class="sheet-head"><h2>Nhập từ Ghi chú</h2><button class="icon-btn" data-close aria-label="Đóng">' + IC.x + '</button></div>' +
        '<p>Trong app Ghi chú, giữ ngón tay lên chữ, chọn <b>Chọn tất cả</b>, sao chép rồi dán vào đây. App đọc những dòng bắt đầu bằng ngày như <span class="example">01/11: 50k xăng; 20k phà</span>, bỏ qua dòng tổng tuần, tổng tháng.</p>' +
        '<label class="field"><span class="sr-only">Nội dung ghi chú</span><textarea id="iText" rows="7" placeholder="01/11: 55k nước cả bình; 327k đồ dùng; 50k xăng&#10;02/11: 145k áo polo; 600k gym/3 tháng"></textarea></label>' +
        '<label class="field"><span>Năm của các dòng không ghi năm</span><select id="iYear"><option value="">Tự đoán theo tháng</option><option value="' + y + '">' + y + '</option><option value="' + (y - 1) + '">' + (y - 1) + '</option></select></label>' +
        '<button class="btn ghost block" id="iRead">Đọc ghi chú</button>' +
        '<div id="iOut"></div>';
      var out = $('#iOut', body);
      $('#iRead', body).addEventListener('click', function () {
        var res = P.parseNotes($('#iText', body).value, { categories: cats(), learned: S.data.learned, year: $('#iYear', body).value || null, today: new Date() });
        var have = {};
        S.data.expenses.forEach(function (x) { have[x.date + '|' + x.amount + '|' + P.normKey(x.note)] = true; });
        rows = res.items.map(function (it) {
          var dup = !!have[it.date + '|' + it.amount + '|' + P.normKey(it.note)];
          return { date: it.date, amount: it.amount, note: it.note, cat: it.cat, on: !dup, dup: dup };
        });
        if (!rows.length) {
          out.innerHTML = '<div class="notice" style="margin-top:14px">Không tìm thấy dòng nào bắt đầu bằng ngày. Mỗi dòng cần có dạng <b>01/11: 50k xăng</b>.</div>';
          return;
        }
        var catOpts = function (sel) { return cats().map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.icon + ' ' + c.name) + '</option>'; }).join(''); };
        out.innerHTML = '<div class="imp-sum"><span id="iSum"></span><button class="text-btn" id="iAll">Bỏ chọn hết</button></div>' +
          '<div class="imp-scroll"><table class="imp-table"><tbody>' + rows.map(function (r, i) {
            return '<tr data-r="' + i + '"' + (r.on ? '' : ' class="dim"') + '><td><input type="checkbox" aria-label="Nhập khoản này"' + (r.on ? ' checked' : '') + '></td>' +
              '<td class="dt">' + ddmm(r.date) + '</td><td class="nt">' + esc(r.note || '—') + (r.dup ? '<span class="dup">đã có trong sổ</span>' : '') + '</td>' +
              '<td><select aria-label="Danh mục">' + catOpts(r.cat) + '</select></td><td class="amt">' + fmt(r.amount) + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          (res.skipped ? '<p class="chart-note">Có ' + res.skipped + ' dòng không bắt đầu bằng ngày nên được bỏ qua.</p>' : '') +
          '<div class="sheet-actions sticky"><button class="btn primary" id="iGo"></button></div>';
        function sum() {
          var on = rows.filter(function (r) { return r.on; });
          $('#iSum', body).textContent = 'Chọn ' + on.length + '/' + rows.length + ' khoản, tổng ' + fmt(total(on));
          var go = $('#iGo', body);
          go.textContent = on.length ? 'Nhập ' + on.length + ' khoản' : 'Chọn ít nhất một khoản';
          go.disabled = !on.length;
          $('#iAll', body).textContent = on.length ? 'Bỏ chọn hết' : 'Chọn hết';
        }
        $$('tr[data-r]', body).forEach(function (tr) {
          var r = rows[Number(tr.dataset.r)];
          $('input', tr).addEventListener('change', function (e) { r.on = e.target.checked; tr.classList.toggle('dim', !r.on); sum(); });
          $('select', tr).addEventListener('change', function (e) { r.cat = e.target.value; });
        });
        $('#iAll', body).addEventListener('click', function () {
          var anyOn = rows.some(function (r) { return r.on; });
          rows.forEach(function (r) { r.on = !anyOn; });
          $$('tr[data-r]', body).forEach(function (tr) { var r = rows[Number(tr.dataset.r)]; $('input', tr).checked = r.on; tr.classList.toggle('dim', !r.on); });
          sum();
        });
        $('#iGo', body).addEventListener('click', function () {
          var on = rows.filter(function (r) { return r.on; });
          if (!on.length) return;
          on.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
          closeSheet();
          var prevOffset = S.offset;
          addExpenses(on.map(function (r) { return { amount: r.amount, cat: r.cat, note: r.note, date: r.date, method: S.data.settings.method }; }),
            'Đã nhập ' + on.length + ' khoản, tổng ' + fmt(total(on)));
          S.offset = prevOffset; refresh();
        });
        sum();
        out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  /* ================= sao lưu ================= */
  function downloadFile(name, blob) {
    var mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    try {
      var f = new File([blob], name, { type: blob.type });
      if (mobile && navigator.canShare && navigator.canShare({ files: [f] })) {
        return navigator.share({ files: [f], title: name }).catch(function (e) { if (e && e.name !== 'AbortError') fallback(); });
      }
    } catch (e) { /* dùng cách tải thường */ }
    fallback();
    function fallback() {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    }
  }
  function exportBackup() {
    var photos = {};
    var ids = S.data.expenses.filter(function (x) { return x.photo; }).map(function (x) { return x.photo; });
    return ids.reduce(function (pr, id) {
      return pr.then(function () { return Photos.get(id).then(function (b) { if (b) return blobToDataURL(b).then(function (u) { photos[id] = u; }); }).catch(function () {}); });
    }, Promise.resolve()).then(function () {
      var out = { app: 'SoChi', version: 1, exportedAt: new Date().toISOString(), data: S.data, photos: photos };
      downloadFile('so-chi-' + todayStr() + '.json', new Blob([JSON.stringify(out)], { type: 'application/json' }));
      toast('Đã tạo bản sao lưu ' + S.data.expenses.length + ' khoản');
    });
  }
  function exportCSV() {
    var rows = [['Ngày', 'Số tiền (đ)', 'Danh mục', 'Ghi chú', 'Cách trả']];
    S.data.expenses.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.createdAt || 0) - (b.createdAt || 0); })
      .forEach(function (x) {
        var d = parseYmd(x.date);
        rows.push([pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(), x.amount, catById(x.cat).name, x.note, x.method === 'bank' ? 'Chuyển khoản' : 'Tiền mặt']);
      });
    var csv = '﻿' + rows.map(function (r) {
      return r.map(function (c) { var s = String(c); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',');
    }).join('\r\n');
    downloadFile('so-chi-' + todayStr() + '.csv', new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  }
  function restoreBackup(file) {
    file.text().then(function (txt) {
      var obj;
      try { obj = JSON.parse(txt); } catch (e) { obj = null; }
      var data = obj && obj.app === 'SoChi' && obj.data;
      if (!data || !Array.isArray(data.expenses)) { toast('File này không phải bản sao lưu của Sổ Chi'); return; }
      var when = obj.exportedAt ? new Date(obj.exportedAt) : null;
      choose('Khôi phục bản sao lưu', 'Bản sao lưu' + (when ? ' ngày ' + pad(when.getDate()) + '/' + pad(when.getMonth() + 1) + '/' + when.getFullYear() : '') +
        ' có <b>' + data.expenses.length + '</b> khoản chi. Máy này đang có <b>' + S.data.expenses.length + '</b> khoản.', [
        { key: 'merge', label: 'Gộp vào sổ hiện tại', cls: 'primary' },
        { key: 'replace', label: 'Thay toàn bộ bằng bản sao lưu', cls: 'danger-ghost' },
        { key: 'no', label: 'Huỷ', cls: 'ghost' }
      ]).then(function (k) {
        if (k !== 'merge' && k !== 'replace') return;
        var photos = obj.photos || {};
        Promise.all(Object.keys(photos).map(function (id) { return Photos.put(id, dataURLtoBlob(photos[id])).catch(function () {}); })).then(function () {
          var added = 0;
          if (k === 'replace') {
            S.data = migrate(data); added = S.data.expenses.length;
          } else {
            var incoming = migrate(JSON.parse(JSON.stringify(data)));
            var have = {}; S.data.expenses.forEach(function (x) { have[x.id] = true; });
            incoming.expenses.forEach(function (x) { if (!have[x.id]) { S.data.expenses.push(x); added++; } });
            incoming.categories.forEach(function (c) {
              if (!S.data.categories.some(function (z) { return z.id === c.id; })) {
                var ki = S.data.categories.findIndex(function (z) { return z.id === 'khac'; });
                S.data.categories.splice(ki === -1 ? S.data.categories.length : ki, 0, c);
              }
            });
          }
          save(); applyTheme(); S.qMethod = S.data.settings.method; renderQMethod(); refresh();
          toast(k === 'replace' ? 'Đã khôi phục ' + added + ' khoản' : 'Đã gộp thêm ' + added + ' khoản');
        });
      });
    });
  }
  function wipeAll() {
    choose('Xoá toàn bộ dữ liệu?', 'Tất cả <b>' + S.data.expenses.length + '</b> khoản chi, ảnh hoá đơn, danh mục và ngân sách trên máy này sẽ bị xoá và không lấy lại được.', [
      { key: 'backup', label: 'Tải bản sao lưu trước', cls: 'ghost' },
      { key: 'wipe', label: 'Xoá hết', cls: 'danger' },
      { key: 'no', label: 'Huỷ', cls: 'ghost' }
    ]).then(function (k) {
      if (k === 'backup') { exportBackup(); return; }
      if (k !== 'wipe') return;
      S.data = defaultData(); save(); Photos.clear().catch(function () {});
      S.offset = 0; S.filterCat = null; S.search = '';
      applyTheme(); refresh(); renderPreview();
      toast('Đã xoá toàn bộ dữ liệu');
    });
  }

  /* ================= tờ trượt, hộp hỏi, thông báo ================= */
  var sheetStack = [], current = null, lastFocus = null;
  function openSheet(build, opts) {
    opts = opts || {};
    var wrap = $('#sheetWrap'), sheet = $('#sheet');
    if (current) {
      var frag = document.createDocumentFragment();
      while (sheet.firstChild) frag.appendChild(sheet.firstChild);
      sheetStack.push({ frag: frag, entry: current, scroll: sheet.scrollTop });
    } else lastFocus = document.activeElement;
    current = { onClose: opts.onClose };
    sheet.scrollTop = 0;
    var body = document.createElement('div');
    body.className = 'sheet-body';
    sheet.appendChild(body);
    if (wrap.hidden) {
      wrap.hidden = false;
      document.body.style.overflow = 'hidden';
      document.body.classList.add('sheet-open');
      void sheet.offsetHeight;
      wrap.classList.add('open');
    }
    build(body);
    if (!body.contains(document.activeElement)) sheet.focus({ preventScroll: true });
  }
  function closeSheet() {
    var wrap = $('#sheetWrap'), sheet = $('#sheet');
    var entry = current;
    if (!entry) return;
    if (sheetStack.length) {
      var prev = sheetStack.pop();
      sheet.innerHTML = '';
      sheet.appendChild(prev.frag);
      sheet.scrollTop = prev.scroll;
      current = prev.entry;
    } else {
      current = null;
      wrap.classList.remove('open');
      document.body.style.overflow = '';
      document.body.classList.remove('sheet-open');
      setTimeout(function () { if (!current) { wrap.hidden = true; sheet.innerHTML = ''; } }, 330);
      if (lastFocus && lastFocus.focus && document.contains(lastFocus) && lastFocus.id !== 'qInput') lastFocus.focus({ preventScroll: true });
    }
    if (entry.onClose) entry.onClose();
  }
  function choose(title, msgHtml, choices) {
    return new Promise(function (resolve) {
      openSheet(function (body) {
        body.innerHTML = '<div class="sheet-head"><h2>' + esc(title) + '</h2></div><p>' + msgHtml + '</p>' +
          '<div style="display:flex;flex-direction:column;gap:8px;margin-top:16px">' + choices.map(function (c) {
            return '<button class="btn block ' + (c.cls || 'ghost') + '" data-k="' + c.key + '" style="height:48px">' + esc(c.label) + '</button>';
          }).join('') + '</div>';
        $$('[data-k]', body).forEach(function (b) { b.addEventListener('click', function () { resolve(b.dataset.k); closeSheet(); }); });
      }, { onClose: function () { resolve(null); } });
    });
  }
  var toastTimer = null;
  function toast(msg, action) {
    var t = $('#toast');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (action ? '<button type="button">' + esc(action.label) + '</button>' : '');
    if (action) $('button', t).addEventListener('click', function () { clearTimeout(toastTimer); t.classList.remove('show'); action.fn(); });
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, action ? 5500 : 2600);
  }
  var viewerUrl = null;
  function openViewer(src) {
    var v = $('#viewer');
    var old = $('img', v); if (old) old.remove();
    var img = document.createElement('img'); img.alt = 'Ảnh hoá đơn'; img.src = src;
    v.insertBefore(img, v.firstChild);
    v.hidden = false;
    viewerUrl = src;
  }
  function closeViewer() { var v = $('#viewer'); v.hidden = true; var i = $('img', v); if (i) i.remove(); viewerUrl = null; }

  /* ================= chuyển trang ================= */
  function setView(v) {
    S.view = v;
    document.body.dataset.view = v;
    $$('.view').forEach(function (sec) { sec.hidden = sec.id !== 'view-' + v; });
    $$('.tab').forEach(function (t) { if (t.dataset.view === v) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    refresh();
  }
  function refresh() {
    renderPeriod();
    if (S.view === 'ledger') { renderSummary(); renderQuick(); renderList(); }
    else if (S.view === 'stats') renderStats();
    else if (S.view === 'budget') renderBudget();
    else if (S.view === 'settings') renderSettings();
  }
  function applyTheme() {
    var t = S.data.settings.theme;
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
    else delete document.documentElement.dataset.theme;
    var dark = t === 'dark' || (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    $('#themeColor').setAttribute('content', dark ? '#100E17' : '#F4F3F8');
  }
  function toggleSearch(on) {
    var bar = $('#searchBar');
    bar.hidden = !on;
    $('#searchBtn').setAttribute('aria-expanded', String(on));
    if (on) { $('#searchInput').focus(); }
    else { $('#searchInput').value = ''; S.search = ''; refresh(); }
    $('#summary').hidden = on; $('#composer').hidden = on;
  }

  /* ================= vuốt để xoá ================= */
  var sw = null, lastSwipe = 0;
  function bindSwipe(root) {
    root.addEventListener('touchstart', function (e) {
      var wrap = e.target.closest('.row-wrap');
      $$('.row-wrap.open').forEach(function (w) { if (w !== wrap) w.classList.remove('open'); });
      if (!wrap || e.target.closest('.row-del')) { sw = null; return; }
      var t = e.touches[0];
      sw = { wrap: wrap, row: $('.row', wrap), x0: t.clientX, y0: t.clientY, dx: 0, on: false, base: wrap.classList.contains('open') ? -84 : 0 };
    }, { passive: true });
    root.addEventListener('touchmove', function (e) {
      if (!sw) return;
      var t = e.touches[0], dx = t.clientX - sw.x0, dy = t.clientY - sw.y0;
      if (!sw.on) {
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.4) sw.on = true;
        else if (Math.abs(dy) > 10) { sw = null; return; }
        else return;
      }
      sw.dx = dx;
      var x = Math.max(-130, Math.min(0, sw.base + dx));
      sw.row.style.transition = 'none';
      sw.row.style.transform = 'translateX(' + x + 'px)';
    }, { passive: true });
    function end() {
      if (!sw) return;
      if (sw.on) {
        var x = sw.base + sw.dx;
        sw.row.style.transition = ''; sw.row.style.transform = '';
        if (x < -150) { var id = sw.wrap.dataset.id; sw = null; lastSwipe = Date.now(); deleteExpenses([id]); return; }
        sw.wrap.classList.toggle('open', x < -45);
        lastSwipe = Date.now();
      }
      sw = null;
    }
    root.addEventListener('touchend', end);
    root.addEventListener('touchcancel', end);
  }

  /* ================= kéo tờ trượt xuống để đóng ================= */
  // Chỉ kéo khi tờ đang ở trên cùng; đã cuộn xuống thì vuốt là cuộn như thường.
  // Quyết định ngay ở lần di chuyển đầu, vì iOS không cho chặn cuộn khi đã bắt đầu cuộn.
  function bindSheetDrag() {
    var sheet = $('#sheet'), backdrop = $('#sheetWrap .backdrop'), d = null;
    function reset() {
      sheet.style.transition = ''; sheet.style.transform = '';
      backdrop.style.transition = ''; backdrop.style.opacity = '';
    }
    sheet.addEventListener('touchstart', function (e) {
      d = null;
      if (e.touches.length !== 1 || !current) return;
      var t = e.touches[0], ta = e.target.closest('textarea');
      d = { x0: t.clientX, y0: t.clientY, top: sheet.scrollTop <= 0 && !(ta && ta.scrollTop > 0), mode: null, dy: 0, lastY: t.clientY, lastT: Date.now(), v: 0 };
    }, { passive: true });
    sheet.addEventListener('touchmove', function (e) {
      if (!d) return;
      var t = e.touches[0], dy = t.clientY - d.y0, dx = t.clientX - d.x0;
      if (!d.mode) {
        if (!dy && !dx) return;
        d.mode = d.top && e.cancelable && sheet.scrollTop <= 0 && dy > 0 && dy >= Math.abs(dx) * 0.8 ? 'drag' : 'scroll';
      }
      if (d.mode !== 'drag') return;
      e.preventDefault();
      var now = Date.now();
      d.v = (t.clientY - d.lastY) / Math.max(1, now - d.lastT);
      d.lastY = t.clientY; d.lastT = now;
      d.dy = Math.max(0, dy);
      sheet.style.transition = 'none';
      sheet.style.transform = 'translateY(' + d.dy + 'px)';
      backdrop.style.transition = 'none';
      backdrop.style.opacity = String(Math.max(0, 1 - d.dy / (sheet.offsetHeight || 500)));
    }, { passive: false });
    function end() {
      var g = d; d = null;
      if (!g || g.mode !== 'drag') return;
      var flick = g.v > 0.5 && Date.now() - g.lastT < 100 && g.dy > 24;
      var shut = flick || g.dy > Math.min(130, sheet.offsetHeight * 0.3);
      if (shut && document.activeElement && sheet.contains(document.activeElement)) document.activeElement.blur();
      reset();
      if (shut) closeSheet();
    }
    sheet.addEventListener('touchend', end);
    sheet.addEventListener('touchcancel', end);
  }

  /* ================= bản mới ================= */
  function registerSW() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    var hadSW = !!navigator.serviceWorker.controller, reloading = false;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      // App trên màn hình chính thường chỉ được mở lại từ nền, nên tự hỏi bản mới mỗi lần quay lại.
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') reg.update().catch(function () {});
      });
    }).catch(function () {});
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadSW || reloading) return;
      if (!current && !$('#qInput').value.trim()) { reloading = true; location.reload(); }
      else toast('Đã có bản mới của Sổ Chi', { label: 'Tải lại', fn: function () { location.reload(); } });
    });
  }

  /* ================= sự kiện ================= */
  function bind() {
    bindSheetDrag();
    $('#composer').addEventListener('submit', submitComposer);
    $('#qInput').addEventListener('input', renderPreview);
    $('#qDate').value = todayStr();
    $('#qDate').addEventListener('change', function () {
      if (!$('#qDate').value) $('#qDate').value = todayStr();
      S.qDateManual = $('#qDate').value !== todayStr();
      renderQDate(); renderPreview();
    });
    $('#qDate').addEventListener('click', function () { try { this.showPicker(); } catch (e) { /* trình duyệt tự mở */ } });
    $$('#qMethod button').forEach(function (b) { b.addEventListener('click', function () { S.qMethod = b.dataset.m; renderQMethod(); }); });
    $('#qPreview').addEventListener('click', function (e) {
      var b = e.target.closest('[data-pi]');
      if (!b) return;
      var i = Number(b.dataset.pi), it = S.preview.items[i];
      if (!it) return;
      var key = i + ':' + it.note;
      pickCategory(S.qOverrides[key] || it.cat, 'Danh mục cho “' + (it.note || fmt(it.amount)) + '”').then(function (id) {
        if (id) { S.qOverrides[key] = id; renderPreview(); }
      });
    });
    $('#qDetail').addEventListener('click', function () {
      var first = S.preview.items.filter(function (i) { return i.ok; })[0];
      var key = first ? S.preview.items.indexOf(first) + ':' + first.note : '';
      openExpense(null, first ? { amount: first.amount, note: first.note, cat: S.qOverrides[key] || first.cat, date: first.date || $('#qDate').value } : {});
      if (first && S.preview.items.filter(function (i) { return i.ok; }).length === 1) { /* giữ chữ trong ô cho tới khi lưu */ }
    });
    $('#quickChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tpl]');
      if (!b) return;
      var x = S.data.expenses.find(function (z) { return z.id === b.dataset.tpl; });
      if (x) addExpenses([{ amount: x.amount, cat: x.cat, note: x.note, date: $('#qDate').value || todayStr(), method: S.qMethod }]);
    });

    $('#pPrev').addEventListener('click', function () { S.offset--; refresh(); });
    $('#pNext').addEventListener('click', function () { if (S.offset < maxOffset()) { S.offset++; refresh(); } });
    $('#pLabel').addEventListener('click', function () { if (S.offset !== 0) { S.offset = 0; refresh(); } });
    $('#searchBtn').addEventListener('click', function () { toggleSearch($('#searchBar').hidden); });
    $('#searchClose').addEventListener('click', function () { toggleSearch(false); });
    var st;
    $('#searchInput').addEventListener('input', function (e) {
      clearTimeout(st);
      st = setTimeout(function () { S.search = e.target.value; renderList(); renderQuick(); }, 120);
    });
    $$('.tab').forEach(function (t) { t.addEventListener('click', function () { if (S.view === t.dataset.view) window.scrollTo({ top: 0, behavior: 'smooth' }); else setView(t.dataset.view); }); });
    $('#fab').addEventListener('click', function () { openExpense(null); });

    bindSwipe($('#ledgerList'));
    bindSwipe($('#view-stats'));

    var actions = {
      budget: openBudgetSheet,
      import: openImport,
      backup: exportBackup,
      csv: exportCSV,
      wipe: wipeAll,
      'cat-new': function () { openCategorySheet(null); },
      'clear-filter': function () { S.filterCat = null; refresh(); },
      install: function () { if (installEvt) { installEvt.prompt(); installEvt = null; renderSettings(); } }
    };
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('#sheetWrap')) {
        if (t.closest('[data-close]')) closeSheet();
        return;
      }
      if (!t.closest('.chart')) hideTips();
      var a = t.closest('[data-action]');
      if (a && actions[a.dataset.action]) { actions[a.dataset.action](a); return; }
      var del = t.closest('[data-del]');
      if (del) { deleteExpenses([del.dataset.del]); return; }
      var ed = t.closest('[data-edit]');
      if (ed) {
        if (Date.now() - lastSwipe < 450) return;
        var w = ed.closest('.row-wrap');
        if (w && w.classList.contains('open')) { w.classList.remove('open'); return; }
        var x = S.data.expenses.find(function (z) { return z.id === ed.dataset.edit; });
        if (x) openExpense(x);
        return;
      }
      $$('.row-wrap.open').forEach(function (w2) { w2.classList.remove('open'); });
      var fc = t.closest('[data-filter-cat]');
      if (fc) { S.filterCat = fc.dataset.filterCat; S.search = ''; if (!$('#searchBar').hidden) toggleSearch(false); setView('ledger'); return; }
      var cp = t.closest('[data-cap]');
      if (cp) { openCapSheet(cp.dataset.cap); return; }
      var ce = t.closest('[data-cat-edit]');
      if (ce) { openCategorySheet(ce.dataset.catEdit); return; }
      var sb = t.closest('[data-set] [data-v]');
      if (sb) {
        var key = sb.parentNode.dataset.set;
        S.data.settings[key] = sb.dataset.v;
        save();
        if (key === 'theme') applyTheme();
        if (key === 'method') { S.qMethod = sb.dataset.v; renderQMethod(); }
        renderSettings();
      }
    });
    document.addEventListener('change', function (e) {
      if (e.target.id === 'setMonthStart') {
        S.data.settings.monthStart = Number(e.target.value) || 1; S.offset = 0; save();
        toast(S.data.settings.monthStart === 1 ? 'Tháng tính từ ngày 1' : 'Tháng tính từ ngày ' + S.data.settings.monthStart);
        renderPeriod();
      }
      if (e.target.id === 'restoreFile' && e.target.files && e.target.files[0]) { restoreBackup(e.target.files[0]); e.target.value = ''; }
    });
    var statsView = $('#view-stats');
    statsView.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') chartPointer(e); });
    statsView.addEventListener('pointerdown', function (e) { if (e.target.closest('.chart')) chartPointer(e); });
    statsView.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hideTips(); });
    statsView.addEventListener('mouseout', function (e) { if (e.target.closest && e.target.closest('.chart') && !e.relatedTarget?.closest?.('.chart')) hideTips(); });

    $('#viewer').addEventListener('click', closeViewer);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!$('#viewer').hidden) closeViewer();
      else if (current) closeSheet();
      else if (!$('#searchBar').hidden) toggleSearch(false);
    });
    var rt, lastW = window.innerWidth;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        if (window.innerWidth === lastW) return; // iPhone đổi chiều cao khi thanh địa chỉ co giãn: không cần vẽ lại
        lastW = window.innerWidth;
        if (S.view === 'stats') renderStats();
      }, 150);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      if (!S.qDateManual) $('#qDate').value = todayStr();
      renderQDate(); refresh();
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; if (S.view === 'settings') renderSettings(); });
    window.addEventListener('storage', function (e) { if (e.key === KEY) { S.data = load(); refresh(); } });
  }

  function init() {
    applyTheme();
    S.qMethod = S.data.settings.method === 'bank' ? 'bank' : 'cash';
    bind();
    renderQDate(); renderQMethod(); renderPreview();
    setView('ledger');
    registerSW();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    setTimeout(gcPhotos, 3000);
  }
  init();

  // để thử trong DevTools
  window.SoChi = { state: S, refresh: refresh };
})();
