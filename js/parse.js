/*
 * Sổ Chi: đọc cách ghi tiền kiểu ghi chú.
 *   "50k xăng; 20k phà"      -> hai khoản
 *   "1tr2 tiền nhà"          -> 1.200.000đ
 *   "02/11: 145k áo; 600k gym = 745"  -> hai khoản ngày 02/11 (bỏ phần "= tổng")
 * Chạy được cả trong trình duyệt (window.SoChiParse) lẫn Node (để thử).
 */
(function (root) {
  'use strict';

  var DEFAULT_CATEGORIES = [
    { id: 'xang', name: 'Xăng xe', icon: '⛽', color: 'amber',
      keywords: ['xăng', 'đổ xăng', 'rửa xe', 'sửa xe', 'thay dầu', 'thay nhớt', 'nhớt', 'vá xe', 'lốp', 'bảo dưỡng', 'bơm xe'] },
    { id: 'dilai', name: 'Đi lại', icon: '⛴️', color: 'sky',
      keywords: ['phà', 'grab', 'taxi', 'xe ôm', 'xe buýt', 'bus', 'vé xe', 'vé tàu', 'tàu', 'gửi xe', 'xanh sm', 'be', 'gojek', 'vé máy bay', 'máy bay'] },
    { id: 'anuong', name: 'Ăn uống', icon: '🍜', color: 'orange',
      keywords: ['ăn', 'ăn sáng', 'ăn trưa', 'ăn tối', 'ăn vặt', 'tiền ăn', 'lẩu', 'cơm', 'phở', 'bún', 'miến', 'mì', 'bánh mì', 'bánh', 'xôi', 'cháo',
        'cafe', 'cà phê', 'cf', 'trà sữa', 'trà', 'trà đá', 'nước ngọt', 'nước mía', 'nước ép', 'sinh tố', 'bia', 'nhậu', 'dokki', 'dookki',
        'buffet', 'nướng', 'gà', 'vịt', 'đồ ăn', 'thức ăn', 'đi chợ', 'chợ', 'rau', 'thịt', 'cá', 'trứng', 'đậu', 'đậu phụ', 'hoa quả',
        'trái cây', 'sữa', 'kem', 'snack', 'bim bim', 'kẹo', 'pizza', 'kfc', 'lotteria', 'highlands', 'phúc long'] },
    { id: 'sinhhoat', name: 'Sinh hoạt', icon: '🏠', color: 'teal',
      keywords: ['nước', 'nước bình', 'bình nước', 'đồ dùng', 'đồ gia dụng', 'tiền nhà', 'thuê nhà', 'tiền phòng', 'gas', 'ga', 'giặt', 'giặt là',
        'nước giặt', 'bột giặt', 'xà bông', 'xà phòng', 'nước rửa bát', 'rửa bát', 'giấy vệ sinh', 'giấy', 'chổi', 'rổ', 'móc', 'thớt',
        'chậu', 'bát', 'đĩa', 'nồi', 'khăn', 'siêu thị', 'tạp hoá'] },
    { id: 'hoadon', name: 'Hoá đơn', icon: '🧾', color: 'slate',
      keywords: ['tiền điện', 'điện', 'tiền nước', 'internet', 'wifi', 'mạng', 'nạp thẻ', 'nạp tiền', 'thẻ cào', 'cước', 'điện thoại', '4g', '5g', 'truyền hình'] },
    { id: 'muasam', name: 'Mua sắm', icon: '🛍️', color: 'pink',
      keywords: ['áo', 'quần', 'quần bò', 'quần áo', 'váy', 'giày', 'dép', 'túi', 'balo', 'mũ', 'kính', 'đồng hồ', 'đồ', 'shopee', 'lazada',
        'tiktok', 'tiki', 'mua', 'phụ kiện', 'tất', 'polo', 'sơ mi', 'áo khoác'] },
    { id: 'suckhoe', name: 'Sức khoẻ', icon: '💪', color: 'green',
      keywords: ['gym', 'tập', 'thuốc', 'khám', 'bệnh viện', 'nha khoa', 'răng', 'vitamin', 'whey', 'bơi', 'yoga', 'thể thao', 'cầu lông', 'bóng đá', 'pickleball'] },
    { id: 'canhan', name: 'Cá nhân', icon: '💈', color: 'violet',
      keywords: ['cắt tóc', 'gội đầu', 'gội', 'mỹ phẩm', 'sữa rửa mặt', 'dầu gội', 'sữa tắm', 'kem đánh răng', 'bàn chải', 'nước hoa', 'skincare', 'dao cạo'] },
    { id: 'giaitri', name: 'Giải trí', icon: '🎬', color: 'indigo',
      keywords: ['phim', 'xem phim', 'rạp', 'game', 'karaoke', 'hát', 'đi chơi', 'du lịch', 'netflix', 'spotify', 'youtube', 'vé', 'concert', 'bida', 'bi-a'] },
    { id: 'quatang', name: 'Quà & hiếu hỷ', icon: '🎁', color: 'red',
      keywords: ['quà', 'sinh nhật', 'đám cưới', 'mừng cưới', 'đám', 'hiếu', 'biếu', 'lì xì', 'từ thiện', 'mừng'] },
    { id: 'hoctap', name: 'Học tập', icon: '📚', color: 'blue',
      keywords: ['sách', 'học', 'học phí', 'khoá học', 'vở', 'bút', 'in ấn', 'photo', 'tài liệu'] },
    { id: 'khac', name: 'Khác', icon: '📦', color: 'gray', keywords: [] }
  ];

  var UNIT = {
    'k': 1e3, 'nghìn': 1e3, 'nghin': 1e3, 'ngàn': 1e3, 'ngan': 1e3, 'ng': 1e3,
    'tr': 1e6, 'triệu': 1e6, 'trieu': 1e6, 'củ': 1e6, 'm': 1e6,
    'đ': 1, 'd': 1, 'vnđ': 1, 'vnd': 1, 'đồng': 1
  };

  // số [đơn vị] [đuôi]: 50k, 1tr2, 2k5, 327.000đ, 1,5tr, 120000
  var AMOUNT_RE = /(\d+(?:[.,]\d+)*)\s?(nghìn|nghin|ngàn|ngan|ng|k|triệu|trieu|tr|củ|m|vnđ|vnd|đồng|đ|d)?(\d{1,3})?(?=$|[^\p{L}\p{N}])/giu;
  var DATE_PREFIX_RE = /^\s*(\d{1,2})\s*[\/\-]\s*(\d{1,2})(?:\s*[\/\-]\s*(\d{2,4}))?\s*(?:[:\-–—)]\s*|\s+|$)/;
  var BULLET_RE = /^[\s•●◦○▪▫·\-–—*+✓✔☐☑□■>]+/;

  function stripMarks(s) {
    return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  }
  function lower(s) { return String(s || '').normalize('NFC').toLowerCase(); }
  function tokens(s) { return lower(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean); }
  function normKey(note) { return tokens(note).join(' '); }

  function toNumber(s) {
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) return Number(s.replace(/[.,]/g, ''));
    var parts = s.split(/[.,]/);
    if (parts.length > 2) return Number(s.replace(/[.,]/g, ''));
    return Number(s.replace(',', '.'));
  }

  function computeAmount(numStr, unit, tail) {
    var n = toNumber(numStr);
    if (!isFinite(n)) return null;
    var mult = unit ? UNIT[lower(unit)] : undefined;
    if (tail && mult >= 1e3) n = n + Number('0.' + tail);
    if (mult === undefined) mult = n < 1000 ? 1000 : 1;
    var v = Math.round(n * mult);
    return v > 0 ? v : null;
  }

  /** Đọc riêng một ô số tiền: "50k", "50", "1tr2", "120.000" -> số đồng, hoặc null. */
  function parseAmount(str) {
    var s = String(str || '').trim();
    if (!s) return null;
    AMOUNT_RE.lastIndex = 0;
    var m = AMOUNT_RE.exec(s);
    if (!m) return null;
    return computeAmount(m[1], m[2], m[3]);
  }

  function findAmount(text) {
    AMOUNT_RE.lastIndex = 0;
    var found = [], m;
    while ((m = AMOUNT_RE.exec(text))) {
      // không lấy số dính sau chữ cái (vd "4g", "k2")
      var before = m.index > 0 ? text[m.index - 1] : '';
      if (before && /[\p{L}]/u.test(before)) continue;
      found.push({ index: m.index, length: m[0].length, num: m[1], unit: m[2], tail: m[3] });
    }
    if (!found.length) return null;
    var pick = found.filter(function (f) { return f.unit; })[0] || found[0];
    var value = computeAmount(pick.num, pick.unit, pick.tail);
    if (!value) return null;
    return { value: value, index: pick.index, length: pick.length };
  }

  function cleanNote(s) {
    return String(s)
      .replace(/\s+/g, ' ')
      .replace(/^[\s:;,.\-–—=+*•]+/, '')
      .replace(/[\s:;,.\-–—=+*•]+$/, '')
      .trim();
  }

  /** Chọn danh mục từ ghi chú: nhớ lựa chọn cũ trước, rồi tới từ khoá (cụm dài nhất thắng). */
  function detectCategory(note, categories, learned) {
    var key = normKey(note);
    if (!key) return 'khac';
    var ids = {};
    categories.forEach(function (c) { ids[c.id] = true; });
    if (learned && learned[key] && ids[learned[key]]) return learned[key];

    var noteTok = tokens(note);
    var noteBare = noteTok.map(stripMarks);

    function scan(useBare) {
      var best = null;
      var hay = useBare ? noteBare : noteTok;
      categories.forEach(function (c) {
        var words = (c.keywords || []).concat([c.name]);
        words.forEach(function (kw) {
          var kt = tokens(kw);
          if (!kt.length) return;
          if (useBare) kt = kt.map(stripMarks);
          for (var i = 0; i + kt.length <= hay.length; i++) {
            var ok = true;
            for (var j = 0; j < kt.length; j++) { if (hay[i + j] !== kt[j]) { ok = false; break; } }
            if (ok) {
              var score = kt.length * 100 + kt.join(' ').length;
              if (!best || score > best.score) best = { id: c.id, score: score };
              break;
            }
          }
        });
      });
      return best;
    }
    var hit = scan(false) || scan(true);
    if (hit) return hit.id;
    // gần giống câu đã nhớ (vd "xăng" đã nhớ, giờ gõ "đổ xăng sáng")
    if (learned) {
      for (var k in learned) {
        if (k.length >= 3 && (' ' + key + ' ').indexOf(' ' + k + ' ') !== -1 && ids[learned[k]]) return learned[k];
      }
    }
    return ids.khac ? 'khac' : (categories[0] && categories[0].id);
  }

  function ymd(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function makeDate(day, month, year, today) {
    var t = today || new Date();
    var y;
    if (year) {
      y = Number(year);
      if (y < 100) y += 2000;
    } else {
      y = t.getFullYear();
      // ghi "28/12" vào tháng 1 thì hiểu là năm ngoái
      if (month > t.getMonth() + 1) y -= 1;
    }
    var d = new Date(y, month - 1, day);
    if (d.getMonth() !== month - 1 || d.getDate() !== day) return null;
    return ymd(d);
  }

  function splitItems(text) {
    // ; xuống dòng + và dấu phẩy không nằm giữa hai chữ số (1,5tr giữ nguyên)
    return String(text).split(/;|\n|\+|,(?!\d)/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function parseItem(raw, ctx) {
    var text = String(raw).split('=')[0]; // bỏ "= tổng"
    var date = null;
    var t = ctx && ctx.today ? ctx.today : new Date();
    var rel = /\b(hôm qua|hqua|hôm kia)\b/i.exec(text) || /(^|\s)(hôm qua|hôm kia)(?=\s|$)/i.exec(text);
    if (rel) {
      var word = lower(rel[0]).trim();
      var back = word.indexOf('kia') !== -1 ? 2 : 1;
      var d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - back);
      date = ymd(d);
      text = text.replace(rel[0], ' ');
    }
    var found = findAmount(text);
    if (!found) {
      var n = cleanNote(text);
      return n ? { ok: false, note: n, raw: raw } : null;
    }
    var note = cleanNote(text.slice(0, found.index) + ' ' + text.slice(found.index + found.length));
    var cat = detectCategory(note, (ctx && ctx.categories) || DEFAULT_CATEGORIES, ctx && ctx.learned);
    return { ok: true, amount: found.value, note: note, cat: cat, date: date, raw: raw };
  }

  /** Ô gõ nhanh: "17/12: 50k xăng; 20k phà" -> { date, items[] } */
  function parseQuick(text, ctx) {
    var s = String(text || '');
    var date = null;
    var dm = DATE_PREFIX_RE.exec(s);
    if (dm && Number(dm[2]) >= 1 && Number(dm[2]) <= 12) {
      var dd = makeDate(Number(dm[1]), Number(dm[2]), dm[3], ctx && ctx.today);
      if (dd) { date = dd; s = s.slice(dm[0].length); }
    }
    var items = splitItems(s).map(function (part) { return parseItem(part, ctx); }).filter(Boolean);
    items.forEach(function (it) { if (!it.date && date) it.date = date; });
    return { date: date, items: items };
  }

  /**
   * Dán cả ghi chú cũ. Chỉ đọc dòng bắt đầu bằng ngày "01/11: ...".
   * Dòng "Tuần 2: 260k", "Tháng 11: 2640k", gạch ngang... được bỏ qua.
   * ctx.year: ép năm cho dòng không ghi năm (bỏ trống = tự đoán).
   */
  function parseNotes(text, ctx) {
    ctx = ctx || {};
    var out = [];
    var skipped = 0;
    String(text || '').split(/\r?\n/).forEach(function (line) {
      var l = line.replace(BULLET_RE, '');
      if (!l.trim()) return;
      var dm = DATE_PREFIX_RE.exec(l);
      if (!dm) { if (/\d/.test(l) && !/^(tuần|tháng|tổng)/i.test(l.trim())) skipped++; return; }
      var day = Number(dm[1]), month = Number(dm[2]);
      if (month < 1 || month > 12) return;
      var date = makeDate(day, month, dm[3] || ctx.year || null, ctx.today);
      if (!date) return;
      var rest = l.slice(dm[0].length);
      splitItems(rest).forEach(function (part) {
        var it = parseItem(part, ctx);
        if (it && it.ok) { it.date = date; out.push(it); }
      });
    });
    return { items: out, skipped: skipped };
  }

  var api = {
    DEFAULT_CATEGORIES: DEFAULT_CATEGORIES,
    parseAmount: parseAmount,
    parseQuick: parseQuick,
    parseNotes: parseNotes,
    detectCategory: detectCategory,
    normKey: normKey,
    stripMarks: stripMarks
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SoChiParse = api;
})(typeof window !== 'undefined' ? window : this);
