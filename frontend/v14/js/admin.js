/* ==========================================================================
   مجموعة آفاق الرقمية — لوحة الشركاء v3 (admin.js)
   --------------------------------------------------------------------------
   طبقة إضافية فوق app.js — لا تعدّل app.js ولا config.js إطلاقًا.
   - نظرة عامة: تحية + تاريخ، إحصاءات بعدّاد، رسم بياني من بيانات حقيقية،
     هدف الشهر، أفضل المنتجات، أحدث الطلبات.
   - كانبان الطلبات: يقرأ الطلبات الحقيقية من نفس دالة get_orders التي
     يستخدمها app.js. السحب بين الأعمدة محلي فقط (لا توجد دالة خادمية
     لتغيير حالة الطلب) ويُحفظ في localStorage على هذا الجهاز.
   - كل شيء فانيليا + CSS — لا مكتبات، لا GSAP، لا Three.js.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- أدوات ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Number(n || 0).toLocaleString('en-US') + ' ر.ي'; }
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }

  /* ---------- تلميع v4: طيّ الشريط + تتابع العرض (من ريل Code & Chill) ----------
     تقليد فانيليا لتأثير Flip في الريل (GSAP + clip-path، 0.62s): عند تبديل
     عرض اللوحة ينطوي الشريط الجانبي من حافته (clip-path في CSS) وتتتابع
     عناصر العرض الجديد بخفة. تجميلي فقط — لا يمسّ أي منطق. */
  function playDashFold() {
    try {
      if (reduceMotion) return;
      if (window.matchMedia && window.matchMedia('(max-width:960px)').matches) return; /* الجوال: درج منزلق — بلا طيّ */
      var sb = document.getElementById('dashSidebar');
      if (!sb) return;
      sb.classList.remove('dash-folding');
      void sb.offsetWidth; /* إعادة تشغيل الحركة */
      sb.classList.add('dash-folding');
      setTimeout(function () { sb.classList.remove('dash-folding'); }, 700);
    } catch (e) { /* تجميلي فقط */ }
  }
  function playPaneEnter(tab) {
    try {
      if (reduceMotion) return;
      var pane = document.getElementById('dashPane-' + tab);
      if (!pane) return;
      pane.classList.remove('pane-enter');
      void pane.offsetWidth; /* إعادة تشغيل الحركة */
      pane.classList.add('pane-enter');
      setTimeout(function () { pane.classList.remove('pane-enter'); }, 900);
    } catch (e) { /* تجميلي فقط */ }
  }

  var CAT_LABELS = { perfumes: 'عطور', clothes: 'ملابس وأزياء', electronics: 'إلكترونيات', accessories: 'إكسسوارات' };
  function catLabel(c) {
    try { if (typeof CAT_LABELS !== 'undefined' && CAT_LABELS[c]) return CAT_LABELS[c]; } catch (e) { /* ignore */ }
    return c || '';
  }
  function session() {
    try { if (typeof state !== 'undefined' && state && state.session) return state.session; } catch (e) { /* ignore */ }
    return null;
  }
  function orderItemsTextLocal(items) {
    if (!items) return '';
    if (typeof items === 'string') return items;
    if (Array.isArray(items)) return items.map(function (i) { return (i.name || '') + ' × ' + (i.qty || 1); }).join('، ');
    try { return JSON.stringify(items); } catch (e) { return ''; }
  }
  function shortDate(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString('ar', { day: 'numeric', month: 'short' });
    } catch (e) { return ''; }
  }

  /* ---------- حالة اللوحة ---------- */
  var COLS = [
    { key: 'new', label: 'جديد' },
    { key: 'preparing', label: 'قيد التجهيز' },
    { key: 'shipped', label: 'تم الشحن' },
    { key: 'delivered', label: 'تم التسليم' },
    { key: 'cancelled', label: 'ملغي' }
  ];
  var DB_TO_COL = { new: 'new', confirmed: 'preparing', delivered: 'delivered', cancelled: 'cancelled' };
  var COL_LABEL = { new: 'جديد', preparing: 'قيد التجهيز', shipped: 'تم الشحن', delivered: 'تم التسليم', cancelled: 'ملغي' };
  var LS_KEY = 'afaq_kanban_local_status_v1';
  var GOAL_TARGET = 10;

  var ordersCache = [];
  var inquiriesCache = [];
  var boardSource = null; /* 'rpc' | 'dom' | null */
  var boardLoading = false;
  var kanbanActive = false;

  function localStatus() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveLocalStatus(m) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(m)); } catch (e) { /* ignore */ }
  }
  function dbColOf(o) { return DB_TO_COL[o.status] || 'new'; }
  function effectiveCol(o) {
    var m = localStatus();
    if (m[o.id]) return m[o.id];
    return dbColOf(o);
  }

  /* ---------- النظرة العامة: تحية وتاريخ ---------- */
  function renderGreeting() {
    var s = session();
    var name = (s && s.partner_name) ? s.partner_name : '';
    var h = new Date().getHours();
    var greet = (h >= 5 && h < 12) ? 'صباح الخير' : ((h >= 12 && h < 19) ? 'مساء الخير' : 'أهلًا بعودتك');
    var g = $('#ovGreeting');
    if (g) g.textContent = name ? (greet + '، ' + name) : 'أهلًا بك في لوحة الشركاء';
    var d = $('#ovDate');
    if (d) {
      try { d.textContent = new Date().toLocaleDateString('ar', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
      catch (e) { d.textContent = ''; }
    }
    if (s) {
      var sn = $('#dashPartnerNameSide');
      if (sn) sn.textContent = s.partner_name || '—';
      var sr = $('#dashPartnerRoleSide');
      if (sr) sr.textContent = s.role || 'شريك';
      var av = $('#dashAvatar');
      if (av) av.textContent = (s.partner_name || '؟').trim().charAt(0);
    }
  }

  /* ---------- عدّاد أرقام (0.9s) ---------- */
  function setStat(sel, val) {
    var el = $(sel);
    if (!el) return;
    var prev = parseInt(el.getAttribute('data-val') || '0', 10) || 0;
    el.setAttribute('data-val', String(val));
    if (reduceMotion || prev === val) { el.textContent = String(val); return; }
    var t0 = null, dur = 900;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(prev + (val - prev) * e));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function refreshStats() {
    var prodCount = $$('#adminProducts .admin-product').length;
    if (!prodCount) {
      try { prodCount = (typeof state !== 'undefined' && state.products) ? state.products.length : 0; } catch (e) { prodCount = 0; }
    }
    setStat('#ovStatProducts', prodCount);
    var hiddenCount = 0;
    $$('#adminProducts .admin-product').forEach(function (el) {
      if (el.textContent.indexOf('مخفي') !== -1) hiddenCount++;
    });
    var ps = $('#ovStatProductsSub');
    if (ps) ps.textContent = hiddenCount > 0 ? ('منها ' + hiddenCount + ' مخفي') : 'في المتجر';
    setStat('#ovStatOrders', ordersCache.length);
    var os = $('#ovStatOrdersSub');
    if (os) os.textContent = inquiriesCache.length > 0 ? ('+ ' + inquiriesCache.length + ' استفسار') : 'واردة عبر المتجر';
    var pkgCount = 0;
    try { pkgCount = (typeof state !== 'undefined' && state.packages) ? state.packages.length : 0; } catch (e) { pkgCount = 0; }
    if (!pkgCount) pkgCount = $$('#packagesGrid .package-card').length;
    setStat('#ovStatPackages', pkgCount);
    var partnerCount = 5;
    try { if (typeof PARTNER_NAMES !== 'undefined' && PARTNER_NAMES.length) partnerCount = PARTNER_NAMES.length; } catch (e) { /* ignore */ }
    setStat('#ovStatPartners', partnerCount);
    /* شارات الشريط الجانبي */
    var inbox = ordersCache.length + inquiriesCache.length;
    var ob = $('#navOrdersBadge');
    if (ob) { ob.hidden = inbox === 0; ob.textContent = String(inbox); }
    var pb = $('#navProductsBadge');
    if (pb) { pb.hidden = prodCount === 0; pb.textContent = String(prodCount); }
  }

  /* ---------- أفضل المنتجات (حقيقية: المميزة أولًا) ---------- */
  function renderBest() {
    var box = $('#ovBestProducts');
    if (!box) return;
    var list = [];
    try { if (typeof state !== 'undefined' && state.products) list = state.products.slice(); } catch (e) { list = []; }
    if (!list.length) {
      $$('#productsGrid .product-card').forEach(function (card) {
        var nm = card.querySelector('h3');
        var pr = card.querySelector('.product-price');
        var im = card.querySelector('img');
        if (nm) list.push({ name: nm.textContent.trim(), priceText: pr ? pr.textContent.trim() : '', image_url: im ? im.src : '', category: '', is_featured: false, is_hidden: false });
      });
    }
    list = list.filter(function (p) { return !p.is_hidden; });
    list.sort(function (a, b) { return ((b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0)); });
    list = list.slice(0, 4);
    if (!list.length) { box.innerHTML = '<p class="ov-empty">لا توجد منتجات بعد.</p>'; return; }
    box.innerHTML = list.map(function (p) {
      var price = p.priceText || fmt(p.price_yer);
      return '<div class="ov-best-row">' +
        '<img class="ov-thumb" src="' + esc(p.image_url || '') + '" alt="" loading="lazy" data-img-hide="visibility">' +
        '<div class="ov-row-info"><strong>' + esc(p.name) + '</strong><span>' + esc(catLabel(p.category)) + '</span></div>' +
        '<span class="ov-row-price">' + esc(price) + '</span></div>';
    }).join('');
  }

  /* ---------- أحدث الطلبات (طلبات + استفسارات، مرتبة بالأحدث) ---------- */
  function renderLatest() {
    var box = $('#ovLatestOrders');
    if (!box) return;
    var items = [];
    ordersCache.forEach(function (o) {
      items.push({ kind: 'order', name: o.customer_name, sub: orderItemsTextLocal(o.items), total: o.total_yer, date: o.created_at });
    });
    inquiriesCache.forEach(function (q) {
      items.push({ kind: 'inq', name: q.name, sub: (q.message || '') + (q.type ? ' • ' + q.type : ''), total: null, date: q.created_at });
    });
    items.sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    items = items.slice(0, 5);
    if (!items.length) { box.innerHTML = '<p class="ov-empty">لا توجد طلبات واردة بعد.</p>'; return; }
    box.innerHTML = items.map(function (it) {
      var sub = it.sub || '';
      if (sub.length > 64) sub = sub.slice(0, 64) + '…';
      var right = it.kind === 'order'
        ? '<span class="ov-row-price">' + esc(fmt(it.total)) + '</span>'
        : '<span class="ov-badge inq">استفسار</span>';
      return '<div class="ov-latest-row">' +
        '<div class="ov-row-info"><strong>' + esc(it.name || '') + '</strong><span>' + esc(sub) + ' • ' + esc(shortDate(it.date)) + '</span></div>' +
        right + '</div>';
    }).join('');
  }

  /* ---------- الرسم البياني: الوارد في آخر 7 أيام (بيانات حقيقية) ---------- */
  function last7Days() {
    var days = [];
    var now = new Date();
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      var label = '';
      try { label = d.toLocaleDateString('ar', { weekday: 'short' }); } catch (e) { label = String(d.getDate()); }
      days.push({ date: d, label: label, value: 0 });
    }
    function bucket(iso) {
      var dt = new Date(iso);
      if (isNaN(dt.getTime())) return;
      for (var j = 0; j < days.length; j++) {
        var dd = days[j].date;
        if (dt.getFullYear() === dd.getFullYear() && dt.getMonth() === dd.getMonth() && dt.getDate() === dd.getDate()) { days[j].value++; return; }
      }
    }
    ordersCache.forEach(function (o) { bucket(o.created_at); });
    inquiriesCache.forEach(function (q) { bucket(q.created_at); });
    return days;
  }
  function smoothPath(pts) {
    if (pts.length < 2) return '';
    var d = 'M ' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C ' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ', ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ', ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d;
  }
  function renderChart() {
    var box = $('#ovChart');
    if (!box) return;
    var days = last7Days();
    var total = days.reduce(function (n, d) { return n + d.value; }, 0);
    var totalEl = $('#ovChartTotal');
    if (totalEl) totalEl.textContent = total > 0 ? (total + ' وارد خلال الأسبوع') : '';
    var emptyEl = $('#ovChartEmpty');
    if (total === 0) { box.innerHTML = ''; if (emptyEl) emptyEl.hidden = false; return; }
    if (emptyEl) emptyEl.hidden = true;
    var W = 560, H = 200, padT = 22, padB = 28, padX = 10;
    var max = Math.max.apply(null, days.map(function (d) { return d.value; }).concat([1]));
    var stepX = (W - padX * 2) / 6;
    var pts = days.map(function (d, i) {
      return [padX + i * stepX, H - padB - (d.value / max) * (H - padT - padB)];
    });
    var line = smoothPath(pts);
    var area = line + ' L ' + pts[6][0].toFixed(1) + ' ' + (H - padB) + ' L ' + pts[0][0].toFixed(1) + ' ' + (H - padB) + ' Z';
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="الطلبات الواردة في آخر 7 أيام">' +
      '<defs>' +
      '<linearGradient id="ovLineGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#7dd3fc"/></linearGradient>' +
      '<linearGradient id="ovAreaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a78bfa" stop-opacity=".28"/><stop offset="1" stop-color="#a78bfa" stop-opacity="0"/></linearGradient>' +
      '</defs>';
    for (var g = 1; g <= 3; g++) {
      var gy = padT + ((H - padT - padB) * g) / 4;
      svg += '<line x1="' + padX + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padX) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(255,255,255,.06)" stroke-width="1"/>';
    }
    svg += '<path d="' + area + '" fill="url(#ovAreaGrad)"/>' +
      '<path d="' + line + '" fill="none" stroke="url(#ovLineGrad)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
    pts.forEach(function (p, i) {
      svg += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="#0a0d1f" stroke="#a78bfa" stroke-width="2"/>';
      if (days[i].value > 0) {
        svg += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] - 10).toFixed(1) + '" fill="#f4f2ff" font-size="12" font-weight="700" text-anchor="middle">' + days[i].value + '</text>';
      }
      svg += '<text x="' + p[0].toFixed(1) + '" y="' + (H - 8) + '" fill="#7e7c9c" font-size="11" text-anchor="middle">' + esc(days[i].label) + '</text>';
    });
    svg += '</svg>';
    box.innerHTML = svg;
  }

  /* ---------- هدف الشهر ---------- */
  function renderGoal() {
    var now = new Date();
    var count = ordersCache.filter(function (o) {
      var d = new Date(o.created_at);
      return !isNaN(d.getTime()) && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }).length;
    var pct = Math.min(100, Math.round((count / GOAL_TARGET) * 100));
    var pEl = $('#ovGoalPct');
    if (pEl) pEl.textContent = pct + '%';
    var lEl = $('#ovGoalLabel');
    if (lEl) lEl.textContent = count + ' من ' + GOAL_TARGET + ' طلبات';
    var ring = $('#ovGoalProg');
    if (ring) {
      var C = 326.73;
      var off = (C * (1 - pct / 100)).toFixed(1);
      requestAnimationFrame(function () { ring.style.strokeDashoffset = off; });
    }
  }

  /* ---------- جلب بيانات الطلبات: نفس RPC الذي يستخدمه app.js ---------- */
  function parseBoardFromDom() {
    var cards = $$('#adminOrders .order-card');
    if (!cards.length) return false;
    ordersCache = [];
    inquiriesCache = [];
    cards.forEach(function (card, idx) {
      var kindEl = card.querySelector('.order-status');
      var kind = kindEl ? kindEl.textContent.trim() : '';
      var strong = card.querySelector('strong');
      var name = strong ? strong.textContent.trim() : '';
      var p = card.querySelector('p');
      var meta = card.querySelector('.order-meta');
      var metaText = meta ? meta.textContent : '';
      /* v10 F5: التاريخ يُعرض بـ toLocaleString('ar') — أرقام عربية مشرقية
         وعلامات اتجاه — تُطبَّع إلى ASCII قبل المطابقة. */
      var metaNorm = metaText.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
        .replace(/[\u200E\u200F\u061C]/g, '');
      var mTotal = metaNorm.match(/الإجمالي:\s*([\d,]+)/);
      var mDate = metaNorm.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      var date = mDate ? new Date(+mDate[3], +mDate[2] - 1, +mDate[1]) : new Date();
      if (kind.indexOf('استفسار') !== -1) {
        inquiriesCache.push({ id: 'dom-q-' + idx, name: name, message: p ? p.textContent.trim() : '', created_at: date.toISOString() });
      } else {
        ordersCache.push({
          id: 'dom-o-' + idx, customer_name: name, customer_phone: '',
          items: p ? p.textContent.trim() : '',
          total_yer: mTotal ? parseInt(mTotal[1].replace(/,/g, ''), 10) : 0,
          status: 'new', created_at: date.toISOString()
        });
      }
    });
    boardSource = 'dom';
    return true;
  }
  async function fetchBoardData() {
    try {
      var s = session();
      if (typeof sb !== 'undefined' && sb && s && s.token) {
        var res = await sb.rpc('get_orders', { p_session_token: s.token });
        if (res && !res.error && res.data && res.data.success) {
          ordersCache = Array.isArray(res.data.orders) ? res.data.orders : [];
          inquiriesCache = Array.isArray(res.data.inquiries) ? res.data.inquiries : [];
          boardSource = 'rpc';
          return true;
        }
      }
    } catch (e) { /* fall through to DOM */ }
    return parseBoardFromDom();
  }

  // سجل محاولات الدخول — يُحمَّل عند فتح تبويب الأمان فقط.
  async function loadLoginAttempts() {
    var tbody = document.querySelector('#dashPane-security .sec-table tbody');
    if (!tbody) return;
    var chip = document.querySelector('#dashPane-security .sec-log-card .sec-pending');
    try {
      var s = session();
      if (typeof sb === 'undefined' || !sb || !s || !s.token) return;
      var res = await sb.rpc('get_login_attempts', { p_session_token: s.token, p_limit: 50 });
      if (res.error) throw res.error;
      var rows = Array.isArray(res.data) ? res.data : [];
      // RPC حيّ ويعمل: اقلب الشارة إلى «✓ مفعّل» حتى لو كان السجل فارغًا.
      if (chip) { chip.textContent = '✓ مفعّل'; chip.classList.remove('sec-pending'); chip.classList.add('sec-on'); }
      if (!rows.length) return; // يبقى سطر «لا محاولات مسجلة بعد».
      // المحاولات المتتالية الفاشلة لكل شريك (من الأحدث للأقدم،
      // وتنقطع عند أول محاولة ناجحة).
      var streak = {};
      rows.forEach(function (r) {
        var n = r.partner_name;
        if (!(n in streak)) streak[n] = 0;
        if (streak[n] !== null) {
          if (r.success) streak[n] = null;
          else streak[n] += 1;
        }
      });
      tbody.innerHTML = rows.map(function (r) {
        var fails = streak[r.partner_name];
        return '<tr><td dir="ltr">' + esc(new Date(r.attempted_at).toLocaleString('ar')) + '</td>' +
          '<td>' + esc(r.partner_name) + '</td>' +
          '<td>' + (r.success ? '<span class="sec-ok">ناجحة ✓</span>' : '<span class="sec-bad">فاشلة ✕</span>') + '</td>' +
          '<td>' + (fails === null ? '0' : String(fails)) + '</td></tr>';
      }).join('');
    } catch (e) {
      console.warn('get_login_attempts failed', e);
      // يبقى سطر «لا محاولات مسجلة بعد» والشارة «يحتاج تفعيل…» —
      // الفشل الصامت هنا مقصود: لا نكسر التبويب إن تعذّر التحميل.
    }
  }

  // ربط التحميل بفتح تبويب الأمان (النقر هو الطريقة الوحيدة لفتحه).
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('.dash-tabs .tab[data-dash-tab="security"]') : null;
    if (b) loadLoginAttempts();
  });

  /* ---------- كانبان ---------- */
  function kanbanCardHtml(o, col) {
    var items = orderItemsTextLocal(o.items);
    var kbLabel = 'طلب ' + (o.customer_name || '') + ' — استخدم السهمين الأيمن والأيسر لنقله بين الأعمدة';
    return '<article class="kanban-card" data-order-id="' + esc(String(o.id)) + '" data-status="' + esc(col) + '" tabindex="0" aria-label="' + esc(kbLabel) + '">' +
      '<span class="kanban-card-grip" aria-hidden="true">⋮⋮</span>' +
      '<div class="kanban-card-main">' +
      '<strong>' + esc(o.customer_name || '') + '</strong>' +
      (o.customer_phone ? '<span class="kanban-card-phone">' + esc(o.customer_phone) + '</span>' : '') +
      (items ? '<p>' + esc(items) + '</p>' : '') +
      '<div class="kanban-card-foot"><span class="kanban-card-total">' + esc(fmt(o.total_yer)) + '</span>' +
      '<span class="kanban-card-date">' + esc(shortDate(o.created_at)) + '</span></div>' +
      '</div></article>';
  }
  function renderBoard(popId) {
    var lists = {};
    COLS.forEach(function (c) { lists[c.key] = []; });
    ordersCache.forEach(function (o) {
      var col = effectiveCol(o);
      (lists[col] || lists['new']).push(o);
    });
    COLS.forEach(function (c) {
      var listEl = document.querySelector('.kanban-list[data-col="' + c.key + '"]');
      var countEl = document.getElementById('kanbanCount-' + c.key);
      if (countEl) countEl.textContent = String(lists[c.key].length);
      if (!listEl) return;
      if (!lists[c.key].length) {
        listEl.innerHTML = '<div class="kanban-empty-slot">اسحب بطاقة هنا</div>';
        return;
      }
      listEl.innerHTML = lists[c.key].map(function (o) { return kanbanCardHtml(o, c.key); }).join('');
    });
    if (popId) {
      var card = document.querySelector('.kanban-card[data-order-id="' + String(popId).replace(/"/g, '') + '"]');
      if (card) card.classList.add('kanban-pop');
    }
  }

  /* ---------- تنبيه كانبان مع تراجع ---------- */
  var kanbanToastTimer = null;
  var kanbanUndoFn = null;
  function hideKanbanToast() {
    var t = $('#kanbanToast');
    if (t) t.classList.remove('show');
    kanbanUndoFn = null;
  }
  function showKanbanToast(text, undoFn) {
    var t = $('#kanbanToast');
    if (!t) return;
    var txt = $('#kanbanToastText');
    if (txt) txt.textContent = text;
    kanbanUndoFn = undoFn || null;
    var ub = $('#kanbanToastUndo');
    if (ub) ub.style.display = kanbanUndoFn ? '' : 'none';
    t.classList.add('show');
    clearTimeout(kanbanToastTimer);
    kanbanToastTimer = setTimeout(hideKanbanToast, 4500);
  }
  function moveOrder(id, toCol, fromCol) {
    var m = localStatus();
    m[id] = toCol;
    saveLocalStatus(m);
    renderBoard(id);
    showKanbanToast('تم نقل الطلب إلى «' + (COL_LABEL[toCol] || toCol) + '»', function () {
      var m2 = localStatus();
      var ord = null;
      ordersCache.forEach(function (o) { if (String(o.id) === String(id)) ord = o; });
      if (ord && dbColOf(ord) === fromCol) delete m2[id];
      else m2[id] = fromCol;
      saveLocalStatus(m2);
      renderBoard(id);
    });
  }

  /* ---------- تبديل عرض الطلبات: لوحة / قائمة ---------- */
  function setOrdersView(mode) {
    kanbanActive = (mode === 'kanban');
    var board = $('#kanbanBoard');
    var empty = $('#kanbanEmpty');
    var list = $('#adminOrders');
    var btn = $('#ordersViewToggle');
    if (board) board.hidden = !kanbanActive;
    if (empty) empty.hidden = !(kanbanActive && ordersCache.length === 0);
    if (list) list.hidden = kanbanActive;
    if (btn) btn.textContent = kanbanActive ? 'عرض القائمة' : 'عرض اللوحة';
  }

  async function refreshBoard() {
    if (boardLoading) return;
    boardLoading = true;
    try {
      var ok = await fetchBoardData();
      if (ok) {
        renderBoard();
        setOrdersView('kanban');
      }
      refreshStats();
      renderChart();
      renderGoal();
      renderLatest();
      renderBest();
    } catch (e) { /* تجميلي — تبقى القائمة القديمة */ }
    boardLoading = false;
  }
  function refreshOverview() {
    renderGreeting();
    refreshStats();
    renderChart();
    renderGoal();
    renderLatest();
    renderBest();
  }

  /* ---------- السحب والإفلات (pointer events — فانيليا) ---------- */
  var drag = null;
  function onDragMove(e) {
    if (!drag) return;
    var dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
    if (!drag.active) {
      if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
      drag.active = true;
      drag.card.classList.add('dragging');
      var g = drag.card.cloneNode(true);
      g.classList.add('kanban-ghost');
      g.classList.remove('dragging', 'kanban-pop');
      g.style.width = drag.w + 'px';
      g.style.left = '0px';
      g.style.top = '0px';
      document.body.appendChild(g);
      drag.ghost = g;
    }
    if (e.cancelable) e.preventDefault();
    var x = e.clientX - drag.grabDX, y = e.clientY - drag.grabDY;
    drag.ghost.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(1.06) rotate(-2deg)';
    var el = document.elementFromPoint(e.clientX, e.clientY);
    var list = el && el.closest ? el.closest('.kanban-list') : null;
    drag.targetCol = list ? list.getAttribute('data-col') : null;
    $$('.kanban-list').forEach(function (l) { l.classList.toggle('drop-target', l === list); });
  }
  function onDragEnd() {
    window.removeEventListener('pointermove', onDragMove);
    $$('.kanban-list').forEach(function (l) { l.classList.remove('drop-target'); });
    if (!drag) return;
    var d = drag;
    drag = null;
    if (d.ghost) d.ghost.remove();
    d.card.classList.remove('dragging');
    if (d.active && d.targetCol && d.targetCol !== d.fromCol) {
      moveOrder(d.id, d.targetCol, d.fromCol);
    }
  }
  function initKanbanDrag() {
    var board = $('#kanbanBoard');
    if (!board) return;
    /* v10 F7: لوحة المفاتيح — الأسهم تنقل البطاقة المُركَّز عليها بين الأعمدة
       (في RTL: الأيسر = العمود التالي، الأيمن = السابق)، عبر moveOrder نفسها
       (مع تنبيه التراجع). بعد إعادة العرض يعود التركيز للبطاقة المنقولة. */
    board.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      var card = e.target.closest ? e.target.closest('.kanban-card') : null;
      if (!card) return;
      var fromCol = card.getAttribute('data-status');
      var idx = -1;
      COLS.forEach(function (c, i) { if (c.key === fromCol) idx = i; });
      if (idx < 0) return;
      var to = e.key === 'ArrowLeft' ? idx + 1 : idx - 1;
      if (to < 0 || to >= COLS.length) return;
      e.preventDefault();
      var oid = card.getAttribute('data-order-id');
      moveOrder(oid, COLS[to].key, fromCol);
      setTimeout(function () {
        var next = document.querySelector('.kanban-card[data-order-id="' + String(oid).replace(/"/g, '') + '"]');
        if (next) next.focus();
      }, 60);
    });
    board.addEventListener('pointerdown', function (e) {
      var card = e.target.closest ? e.target.closest('.kanban-card') : null;
      if (!card) return;
      if (e.pointerType === 'touch' && !(e.target.closest && e.target.closest('.kanban-card-grip'))) return;
      if (e.pointerType === 'mouse' && e.button !== undefined && e.button !== 0) return;
      if (e.cancelable) e.preventDefault();
      var r = card.getBoundingClientRect();
      drag = {
        card: card, id: card.getAttribute('data-order-id'), fromCol: card.getAttribute('data-status'),
        startX: e.clientX, startY: e.clientY,
        grabDX: e.clientX - r.left, grabDY: e.clientY - r.top,
        w: r.width, active: false, ghost: null, targetCol: null
      };
      window.addEventListener('pointermove', onDragMove, { passive: false });
      window.addEventListener('pointerup', onDragEnd, { once: true });
      window.addEventListener('pointercancel', onDragEnd, { once: true });
    });
  }

  /* ---------- مؤشر الشريط الجانبي المنزلق ---------- */
  function positionDashIndicator() {
    try {
      var ind = $('#dashNavIndicator');
      var nav = $('.dash-nav');
      if (!ind || !nav) return;
      var active = nav.querySelector('.tab.active');
      if (!active) { ind.style.opacity = '0'; return; }
      ind.style.top = active.offsetTop + 'px';
      ind.style.height = active.offsetHeight + 'px';
      ind.style.opacity = '1';
    } catch (e) { /* تجميلي فقط */ }
  }

  /* ---------- الشريط الجانبي (جوال) ---------- */
  function closeSidebarDrawer() {
    var s = $('#dashSidebar');
    if (s) s.classList.remove('open');
    var o = $('#dashSidebarOverlay');
    if (o) o.classList.remove('show');
  }

  /* ---------- فتح اللوحة على النظرة العامة (غلاف فوق app.js) ---------- */
  try {
    if (typeof openDashboard === 'function') {
      var _openDashboard = openDashboard;
      openDashboard = function () {
        _openDashboard();
        try { switchDashTab('overview'); } catch (e) { /* ignore */ }
        playDashFold();
        setTimeout(function () { playPaneEnter('overview'); }, 60);
        positionDashIndicator();
        refreshOverview();
        refreshBoard();
      };
    }
  } catch (e) { /* ignore */ }

  /* ---------- التهيئة ---------- */
  function initAdmin() {
    try {
      var menuBtn = $('#dashMenuBtn');
      if (menuBtn) menuBtn.addEventListener('click', function () {
        var s = $('#dashSidebar');
        if (s) s.classList.add('open');
        var o = $('#dashSidebarOverlay');
        if (o) o.classList.add('show');
      });
      var overlay = $('#dashSidebarOverlay');
      if (overlay) overlay.addEventListener('click', closeSidebarDrawer);
      var logoutSide = $('#dashLogoutSide');
      if (logoutSide) logoutSide.addEventListener('click', function () {
        try { logout(); } catch (e) { /* ignore */ }
        closeSidebarDrawer();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeSidebarDrawer();
      });
      /* تبديل الألسنة: تحديث المحتوى بعد تبديل app.js للّسان */
      var nav = $('.dash-nav');
      if (nav) nav.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('[data-dash-tab]') : null;
        if (!btn) return;
        closeSidebarDrawer();
        var tab = btn.getAttribute('data-dash-tab');
        playDashFold();
        setTimeout(function () {
          positionDashIndicator();
          playPaneEnter(tab);
          if (tab === 'overview') refreshOverview();
          if (tab === 'orders') refreshBoard();
        }, 60);
      });
      var toggle = $('#ordersViewToggle');
      if (toggle) toggle.addEventListener('click', function () {
        setOrdersView(kanbanActive ? 'list' : 'kanban');
      });
      var undoBtn = $('#kanbanToastUndo');
      if (undoBtn) undoBtn.addEventListener('click', function () {
        if (kanbanUndoFn) { var fn = kanbanUndoFn; kanbanUndoFn = null; fn(); }
        hideKanbanToast();
      });
      var goStore = $('#ovGoStore');
      if (goStore) goStore.addEventListener('click', function () {
        try { closeDashboard(); } catch (e) { /* ignore */ }
        setTimeout(function () {
          var s = document.getElementById('store');
          if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      });
      var goProducts = $('#ovBestGoProducts');
      if (goProducts) goProducts.addEventListener('click', function () {
        try { switchDashTab('products'); } catch (e) { /* ignore */ }
        playDashFold();
        setTimeout(function () { playPaneEnter('products'); }, 60);
      });
      var goOrders = $('#ovLatestGoOrders');
      if (goOrders) goOrders.addEventListener('click', function () {
        try { switchDashTab('orders'); } catch (e) { /* ignore */ }
        playDashFold();
        setTimeout(function () { refreshBoard(); playPaneEnter('orders'); }, 60);
      });
      initKanbanDrag();
      positionDashIndicator();
      window.addEventListener('resize', positionDashIndicator);
      /* مراقبة امتلاء قوائم app.js (تُملأ بعد RPC) */
      try {
        if ('MutationObserver' in window) {
          var ap = document.getElementById('adminProducts');
          if (ap) new MutationObserver(function () { refreshStats(); }).observe(ap, { childList: true });
          var ao = document.getElementById('adminOrders');
          if (ao) new MutationObserver(function () {
            if (boardSource === null) refreshBoard();
            refreshStats();
          }).observe(ao, { childList: true });
        }
      } catch (e) { /* ignore */ }
      /* إن كانت اللوحة مفتوحة أصلًا (رابط #admin قبل تحميل admin.js) */
      var dash = $('#dashboard');
      if (dash && !dash.hidden) {
        try { switchDashTab('overview'); } catch (e) { /* ignore */ }
        playDashFold();
        setTimeout(function () { playPaneEnter('overview'); }, 60);
        positionDashIndicator();
        refreshOverview();
        refreshBoard();
      }
    } catch (e) { /* admin.js تجميلي — لا يكسر الموقع أبدًا */ }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdmin);
  } else {
    initAdmin();
  }
})();
