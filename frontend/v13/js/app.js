/* ==========================================================================
   مجموعة آفاق الرقمية — منطق التطبيق
   --------------------------------------------------------------------------
   - يجلب المنتجات والباقات ونص شريط العروض من Supabase (قراءة عامة).
   - إن لم يكن Supabase مضبوطًا أو تعذّر الوصول إليه، يعرض بيانات
     احتياطية مضمّنة (نفس بيانات الإطلاق) ويعمل الطلب عبر واتساب.
   - دخول الشركاء يتم عبر دالة RPC في الخادم فقط؛ لا توجد رموز
     دخول في هذا الملف إطلاقًا.
   ========================================================================== */
'use strict';

/* ---------- إعداد Supabase ---------- */
let sb = null;
function supabaseConfigured() {
  return typeof CONFIG !== 'undefined'
    && CONFIG.SUPABASE_URL && CONFIG.SUPABASE_URL !== 'SUPABASE_URL'
    && CONFIG.SUPABASE_ANON_KEY && CONFIG.SUPABASE_ANON_KEY !== 'SUPABASE_ANON_KEY'
    && typeof window.supabase !== 'undefined';
}
if (supabaseConfigured()) {
  try { sb = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY); }
  catch (e) { console.warn('تعذر تهيئة Supabase، سيُستخدم المحتوى الاحتياطي.', e); sb = null; }
}

/* ---------- بيانات احتياطية (تُستخدم عند غياب Supabase) ---------- */
const FALLBACK_PRODUCTS = [
  { id: 'fb-1', name: 'عطر العود الملكي', category: 'perfumes', price_yer: 45000, old_price_yer: 58000, is_featured: true, is_hidden: false,
    image_url: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=800&q=80',
    description: 'عطر شرقي فاخر بمزيج العود والعنبر، ثبات يدوم طوال اليوم.' },
  { id: 'fb-2', name: 'عطر المسك الأبيض', category: 'perfumes', price_yer: 28000, old_price_yer: null, is_featured: false, is_hidden: false,
    image_url: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80',
    description: 'مسك أبيض ناعم برائحة نظيفة ومنعشة، مناسب للاستخدام اليومي.' },
  { id: 'fb-3', name: 'جاكيت جلد طبيعي', category: 'clothes', price_yer: 85000, old_price_yer: null, is_featured: false, is_hidden: false,
    image_url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
    description: 'جاكيت جلد طبيعي بقصّة عصرية وخامة متينة تدوم لسنوات.' },
  { id: 'fb-4', name: 'سماعات بلوتوث برو', category: 'electronics', price_yer: 38000, old_price_yer: 49000, is_featured: true, is_hidden: false,
    image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    description: 'سماعات بلوتوث بعزل ضوضاء وبطارية تدوم 30 ساعة.' },
  { id: 'fb-5', name: 'نظارة شمسية فاخرة', category: 'accessories', price_yer: 22000, old_price_yer: null, is_featured: false, is_hidden: false,
    image_url: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80',
    description: 'نظارة شمسية بعدسات مستقطبة وإطار خفيف مقاوم للكسر.' },
  { id: 'fb-6', name: 'ساعة ذكية رياضية', category: 'electronics', price_yer: 65000, old_price_yer: 78000, is_featured: false, is_hidden: false,
    image_url: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80',
    description: 'ساعة ذكية بتتبع رياضي وصحي وشاشة لمس ساطعة.' }
];

const FALLBACK_PACKAGES = [
  { id: 'pk-1', name: 'باقة الانطلاقة', category: 'pages', price_yer: 60000, period: 'شهريًا', featured: false,
    features: ['إدارة صفحة واحدة', '12 منشورًا شهريًا', 'رد على التعليقات والرسائل', 'تقرير أداء شهري'] },
  { id: 'pk-2', name: 'باقة النمو', category: 'pages', price_yer: 120000, period: 'شهريًا', featured: true,
    features: ['إدارة صفحتين', '20 منشورًا شهريًا', 'تصاميم احترافية', 'إعلانات ممولة', 'تقرير أداء مفصّل'] },
  { id: 'pk-3', name: 'باقة الاحتراف', category: 'pages', price_yer: 240000, period: 'شهريًا', featured: false,
    features: ['إدارة 4 صفحات', 'محتوى يومي', 'إدارة حملات إعلانية', 'مدير حساب مخصص', 'تقارير أسبوعية'] },
  { id: 'pk-4', name: 'باقة الإعلان الأساسي', category: 'ads', price_yer: 80000, period: 'مرة واحدة', featured: false,
    features: ['حملة إعلانية واحدة', 'استهداف محلي دقيق', 'تصميم إعلان واحد', 'تقرير أداء'] },
  { id: 'pk-5', name: 'باقة الإعلان المتقدم', category: 'ads', price_yer: 180000, period: 'مرة واحدة', featured: true,
    features: ['3 حملات إعلانية', 'استهداف متقدم', 'تحسين مستمر', 'تصاميم متعددة'] },
  { id: 'pk-6', name: 'باقة النمو الشامل', category: 'ads', price_yer: 350000, period: 'مرة واحدة', featured: false,
    features: ['حملات متعددة المنصات', 'صناعة محتوى إعلاني', 'تحليلات معمّقة', 'استشارة نمو شهرية'] },
  { id: 'pk-7', name: 'باقة الحماية الأساسية', category: 'security', price_yer: 50000, period: 'مرة واحدة', featured: false,
    features: ['فحص أمني شامل', 'تفعيل التحقق بخطوتين', 'كلمات مرور قوية', 'تقرير بالتوصيات'] },
  { id: 'pk-8', name: 'باقة الحماية المتقدمة', category: 'security', price_yer: 150000, period: 'مرة واحدة', featured: true,
    features: ['فحص وتأمين شامل', 'تأمين جميع الحسابات', 'تدريب الفريق', 'دعم فني لشهر'] },
  { id: 'pk-9', name: 'باقة الحماية الشاملة', category: 'security', price_yer: 300000, period: 'شهريًا', featured: false,
    features: ['حماية متكاملة مستمرة', 'مراقبة على مدار الساعة', 'استجابة طوارئ 24/7', 'تقارير شهرية'] }
];

const FALLBACK_OFFERS_BAR = 'خصومات إطلاق تصل إلى 25% على منتجات مختارة — والطلب عبر واتساب.';

/* أسماء الشركاء المؤسسين (معلومة عامة تظهر في قائمة الدخول فقط) */
const PARTNER_NAMES = ['سالم الجداسي', 'رمزي السعدي', 'رامي السعدي', 'عبدالكريم محفل', 'عبدالملك صويلح'];

const CAT_LABELS = { perfumes: 'عطور', clothes: 'ملابس وأزياء', electronics: 'إلكترونيات', accessories: 'إكسسوارات' };
const PKG_CAT_LABELS = { pages: 'إدارة الصفحات', ads: 'الإعلان والنمو', security: 'الأمن الرقمي' };

/* ---------- الحالة ---------- */
const state = {
  products: [...FALLBACK_PRODUCTS],
  packages: [...FALLBACK_PACKAGES],
  offersBar: FALLBACK_OFFERS_BAR,
  storeFilter: 'all',
  pkgFilter: 'all',
  cart: loadCart(),
  session: loadSession()
};

/* ---------- أدوات مساعدة ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const fmt = n => Number(n || 0).toLocaleString('en-US') + ' ر.ي';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function waDigits() { return (CONFIG.WHATSAPP_NUMBER || '').replace(/\D+/g, ''); }
function waLink(msg) { return 'https://wa.me/' + waDigits() + '?text=' + encodeURIComponent(msg); }

/* اختيار تطبيق واتساب: على أندرويد يُفتح التطبيق المختار تحديدًا عبر رابط intent،
   وإن لم يكن مثبتًا يعود إلى رابط wa.me. على غير أندرويد يُستخدم wa.me. */
let pendingWaMsg = '';
function waAppLink(msg, app) {
  const num = waDigits();
  const text = encodeURIComponent(msg);
  const fallback = 'https://wa.me/' + num + '?text=' + text;
  if (/Android/i.test(navigator.userAgent)) {
    const pkg = app === 'business' ? 'com.whatsapp.w4b' : 'com.whatsapp';
    return 'intent://send?phone=' + num + '&text=' + text +
      '#Intent;scheme=whatsapp;package=' + pkg +
      ';S.browser_fallback_url=' + encodeURIComponent(fallback) + ';end';
  }
  return fallback;
}
function openWaChooser(msg) {
  pendingWaMsg = msg || '';
  rememberFocus();
  const el = $('#waChooserNumber');
  if (el) el.textContent = 'رقمنا: +' + waDigits();
  $('#waChooserOverlay').classList.add('show');
  setTimeout(() => { try { $('#waChooseNormal').focus(); } catch (e) {} }, 60);
}
function closeWaChooser() {
  const wasOpen = $('#waChooserOverlay').classList.contains('show');
  $('#waChooserOverlay').classList.remove('show');
  if (wasOpen) restoreFocus();
}
function openWaApp(app) {
  const url = waAppLink(pendingWaMsg, app);
  closeWaChooser();
  window.open(url, '_blank');
}
async function copyWaNumber() {
  const num = '+' + waDigits();
  let ok = false;
  try { await navigator.clipboard.writeText(num); ok = true; }
  catch (e) {
    const ta = document.createElement('textarea');
    ta.value = num; document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    ta.remove();
  }
  /* v7: أبقِ النافذة ~1.6 ثانية ليرى المستخدم قلبة «تم النسخ» كاملةً
     (كانت تُغلق فورًا فلا تُرى إلا لمحة) — ثم أغلقها وأظهر التوست. */
  setTimeout(closeWaChooser, 1600);
  toast(ok ? 'تم نسخ رقم الواتساب' : 'الرقم: ' + num);
}
function waDisplay() { return (CONFIG.WHATSAPP_NUMBER || '').trim(); }

let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

function loadCart() {
  try { return JSON.parse(localStorage.getItem('afaq_cart') || '[]'); } catch (e) { return []; }
}
function saveCart() { localStorage.setItem('afaq_cart', JSON.stringify(state.cart)); }
function loadSession() {
  try { return JSON.parse(sessionStorage.getItem('afaq_session') || 'null'); } catch (e) { return null; }
}
function saveSession(s) {
  state.session = s;
  if (s) sessionStorage.setItem('afaq_session', JSON.stringify(s));
  else sessionStorage.removeItem('afaq_session');
  updateLoginButton();
}

/* ---------- جلب البيانات من Supabase (مع احتياطي) ---------- */
async function loadPublicData() {
  if (!sb) { renderAll(); return; }
  try {
    const [pRes, kRes, sRes] = await Promise.all([
      sb.from('products').select('*').eq('is_hidden', false).order('created_at', { ascending: true }),
      sb.from('packages').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      sb.from('settings').select('value').eq('key', 'offers_bar').maybeSingle()
    ]);
    if (!pRes.error && Array.isArray(pRes.data) && pRes.data.length) state.products = pRes.data;
    if (!kRes.error && Array.isArray(kRes.data) && kRes.data.length) state.packages = kRes.data;
    if (!sRes.error && sRes.data && sRes.data.value && sRes.data.value.text) state.offersBar = sRes.data.value.text;
  } catch (e) {
    console.warn('تعذر جلب البيانات من Supabase، سيُعرض المحتوى الاحتياطي.', e);
  }
  renderAll();
}

/* ---------- العرض: الباقات ---------- */
function renderPackages() {
  const grid = $('#packagesGrid');
  const list = state.packages.filter(p => state.pkgFilter === 'all' || p.category === state.pkgFilter);
  if (!list.length) { grid.innerHTML = '<p class="store-note">لا توجد باقات في هذا التصنيف حاليًا.</p>'; return; }
  grid.innerHTML = list.map(p => {
    const feats = Array.isArray(p.features) ? p.features : [];
    const msg = 'مرحبًا ' + CONFIG.COMPANY_NAME + '، أريد طلب ' + p.name + ' (' + (PKG_CAT_LABELS[p.category] || p.category) + ') بسعر ' + fmt(p.price_yer) + ' ' + (p.period || '') + '.';
    return '<article class="package-card' + (p.featured ? ' featured' : '') + ' reveal">' +
      (p.featured ? '<span class="package-badge">الأكثر طلبًا</span>' : '') +
      '<span class="package-cat">' + esc(PKG_CAT_LABELS[p.category] || p.category) + '</span>' +
      '<h3>' + esc(p.name) + '</h3>' +
      '<div class="package-price">' + fmt(p.price_yer) + ' <small>/ ' + esc(p.period || '') + '</small></div>' +
      '<ul>' + feats.map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>' +
      '<a class="btn btn-gold btn-block" data-wa-order href="' + waLink(msg) + '" target="_blank" rel="noopener">اطلب عبر واتساب</a>' +
      '</article>';
  }).join('');
}

/* ---------- العرض: المتجر ---------- */
function discountPct(p) {
  if (!p.old_price_yer || p.old_price_yer <= p.price_yer) return 0;
  return Math.round((1 - p.price_yer / p.old_price_yer) * 100);
}
function visibleProducts() {
  let list = state.products.filter(p => !p.is_hidden);
  if (state.storeFilter === 'offers') return list.filter(p => discountPct(p) > 0);
  if (state.storeFilter !== 'all') return list.filter(p => p.category === state.storeFilter);
  return list;
}
function productCard(p) {
  const pct = discountPct(p);
  const msg = 'مرحبًا ' + CONFIG.COMPANY_NAME + '، أريد طلب منتج: ' + p.name + ' بسعر ' + fmt(p.price_yer) + '.';
  return '<article class="product-card reveal">' +
    '<div class="product-img">' +
      '<img src="' + esc(p.image_url || '') + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" data-img-fallback="unsplash">' +
      (pct > 0 ? '<span class="product-badge">خصم ' + pct + '%</span>' : '') +
      (p.is_featured ? '<span class="product-badge featured' + (pct > 0 ? ' shifted' : '') + '">مميز</span>' : '') +
    '</div>' +
    '<div class="product-body">' +
      '<span class="product-cat">' + esc(CAT_LABELS[p.category] || p.category) + '</span>' +
      '<h3>' + esc(p.name) + '</h3>' +
      '<p>' + esc(p.description || '') + '</p>' +
      '<div class="product-foot">' +
        '<div class="product-price">' + (p.old_price_yer ? '<del>' + fmt(p.old_price_yer) + '</del>' : '') + fmt(p.price_yer) + '</div>' +
        '<button class="btn btn-gold btn-sm" data-add="' + esc(String(p.id)) + '">أضف إلى السلة</button>' +
      '</div>' +
      '<a class="btn btn-ghost btn-sm product-wa" data-wa-order href="' + waLink(msg) + '" target="_blank" rel="noopener">اطلب مباشرة واتساب</a>' +
    '</div>' +
  '</article>';
}
function renderProducts() {
  const grid = $('#productsGrid');
  const list = visibleProducts();
  grid.innerHTML = list.length
    ? list.map(productCard).join('')
    : '<p class="store-note">لا توجد منتجات في هذا التصنيف حاليًا.</p>';
}
function renderOffers() {
  const grid = $('#offersGrid');
  const list = state.products.filter(p => !p.is_hidden && discountPct(p) > 0);
  grid.innerHTML = list.length ? list.map(p => {
    const pct = discountPct(p);
    return '<article class="offer-card reveal">' +
      '<div class="offer-discount">خصم ' + pct + '%</div>' +
      '<h3>' + esc(p.name) + '</h3>' +
      '<p>' + esc(p.description || '') + ' — الآن ' + fmt(p.price_yer) + ' بدلًا من ' + fmt(p.old_price_yer) + '.</p>' +
      '<button class="btn btn-gold" data-add="' + esc(String(p.id)) + '">أضف إلى السلة</button>' +
    '</article>';
  }).join('') : '<p class="store-note">لا توجد عروض حاليًا — تابعنا لعروض جديدة قريبًا.</p>';
}
function renderAll() {
  $('#offersBarText').textContent = state.offersBar;
  renderPackages();
  renderProducts();
  renderOffers();
  observeReveals(); /* v10 F3: مراقبة البطاقات المولّدة حديثًا */
}

/* ---------- السلة ---------- */
function cartQty() { return state.cart.reduce((n, i) => n + (i.qty || 0), 0); }
function cartSum() { return state.cart.reduce((n, i) => n + (i.qty || 0) * (i.price_yer || 0), 0); }
function addToCart(id) {
  const p = state.products.find(x => String(x.id) === String(id));
  if (!p) return;
  const line = state.cart.find(x => String(x.id) === String(id));
  if (line) line.qty += 1;
  else state.cart.push({ id: p.id, name: p.name, price_yer: p.price_yer, image_url: p.image_url, qty: 1 });
  saveCart(); renderCart();
  toast('أُضيف «' + p.name + '» إلى السلة');
}
function setQty(id, qty) {
  const line = state.cart.find(x => String(x.id) === String(id));
  if (!line) return;
  line.qty = qty;
  if (line.qty <= 0) state.cart = state.cart.filter(x => String(x.id) !== String(id));
  saveCart(); renderCart();
}
function renderCart() {
  const cc = $('#cartCount');
  cc.textContent = cartQty();
  cc.hidden = cartQty() === 0; /* v10 F1: الشارة تُخفى عند 0 (مع قاعدة CSS [hidden]) */
  const box = $('#cartItems');
  if (!state.cart.length) {
    box.innerHTML = '<p class="cart-empty">سلتك فارغة — تصفّح المتجر وأضف ما يعجبك.</p>';
  } else {
    box.innerHTML = state.cart.map(i =>
      '<div class="cart-item">' +
        '<img src="' + esc(i.image_url || '') + '" alt="" data-img-hide="display">' +
        '<div class="cart-item-info"><strong>' + esc(i.name) + '</strong><span>' + fmt(i.price_yer) + '</span></div>' +
        '<div class="qty"><button data-dec="' + esc(String(i.id)) + '" aria-label="إنقاص">−</button><strong>' + i.qty + '</strong><button data-inc="' + esc(String(i.id)) + '" aria-label="زيادة">+</button></div>' +
      '</div>'
    ).join('');
  }
  $('#cartTotal').textContent = fmt(cartSum());
}
/* ---------- v10 F2: إدارة التركيز للدرج والنوافذ ---------- */
/* مكدّس: كل فتح يدفع الفاتح، وكل إغلاق يعيد التركيز لآخر فاتح ظاهر —
   فيعمل تسلسل «سلة ← تأكيد الطلب ← واتساب» دون أن يضيع التركيز. */
const focusStack = [];
function focusIfVisible(el) {
  try {
    if (!el || !el.focus) return false;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return false;
    if (r.right < 0 || r.left > window.innerWidth || r.bottom < 0 || r.top > window.innerHeight) return false;
    el.focus();
    return true;
  } catch (e) { return false; }
}
function rememberFocus() { try { if (document.activeElement) focusStack.push(document.activeElement); } catch (e) {} }
function restoreFocus() {
  while (focusStack.length) {
    const el = focusStack.pop();
    if (focusIfVisible(el)) return;
  }
}
function trapTab(container, e) {
  if (e.key !== 'Tab' || !container) return;
  const list = Array.from(container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
    .filter(el => !el.disabled && el.offsetParent !== null);
  if (!list.length) return;
  const first = list[0], last = list[list.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function openCart() {
  rememberFocus();
  $('#cartDrawer').classList.add('open'); $('#drawerOverlay').classList.add('show');
  setTimeout(() => { try { $('#cartClose').focus(); } catch (e) {} }, 60);
}
function closeCart() {
  const wasOpen = $('#cartDrawer').classList.contains('open');
  $('#cartDrawer').classList.remove('open'); $('#drawerOverlay').classList.remove('show');
  if (wasOpen) restoreFocus();
}

async function checkout() {
  if (!state.cart.length) { toast('السلة فارغة'); return; }
  const name = $('#cartCustomerName').value.trim();
  const phone = $('#cartCustomerPhone').value.trim();
  if (!name || !phone) { toast('فضلًا أدخل اسمك ورقم هاتفك قبل تأكيد الطلب'); return; }
  const lines = state.cart.map(i => '• ' + i.name + ' × ' + i.qty + ' = ' + fmt(i.price_yer * i.qty)).join('\n');
  const msg = 'طلب جديد من متجر ' + CONFIG.COMPANY_NAME + '\nالاسم: ' + name + '\nالهاتف: ' + phone + '\n\n' + lines + '\n\nالإجمالي: ' + fmt(cartSum());
  /* حفظ الطلب لدى الإدارة إن كان Supabase مضبوطًا (لا يمنع إرسال واتساب عند فشله) */
  if (sb) {
    try {
      await sb.rpc('submit_order', {
        p_customer_name: name,
        p_customer_phone: phone,
        p_items: state.cart,
        p_total_yer: cartSum()
      });
    } catch (e) { console.warn('تعذر حفظ الطلب في قاعدة البيانات (سيُرسل عبر واتساب فقط).', e); }
  }
  openWaChooser(msg);
  state.cart = []; saveCart(); renderCart(); closeCart();
  toast('تم تجهيز طلبك في واتساب — أكّده من هناك');
}

/* ---------- نموذج التواصل ---------- */
async function submitContact(e) {
  e.preventDefault();
  const name = $('#cfName').value.trim();
  const phone = $('#cfPhone').value.trim();
  const type = $('#cfType').value;
  const message = $('#cfMessage').value.trim();
  if (!name || !phone || !message) { toast('فضلًا أكمل جميع الحقول'); return; }
  const msg = 'استفسار جديد — ' + CONFIG.COMPANY_NAME + '\nالاسم: ' + name + '\nالهاتف: ' + phone + '\nالنوع: ' + type + '\n\n' + message;
  if (sb) {
    try {
      await sb.rpc('submit_inquiry', { p_name: name, p_phone: phone, p_message: message, p_type: type });
    } catch (err) { console.warn('تعذر حفظ الاستفسار في قاعدة البيانات (سيُرسل عبر واتساب فقط).', err); }
  }
  openWaChooser(msg);
  e.target.reset();
  toast('تم تجهيز رسالتك في واتساب — أرسلها من هناك');
}

/* ---------- دخول الشركاء ---------- */
function updateLoginButton() {
  /* [حصين — إغلاق الإدارة] زر الدخول العام أُزيل من الصفحة؛ تبقى هذه
     الدالة حارسةً (null-safe) فلا تكسر شيئًا إن لم يوجد الزر. */
  const btn = $('#partnerLoginBtn');
  if (!btn) return;
  btn.textContent = state.session ? 'لوحة الشركاء' : 'دخول الشركاء';
}
function openLogin() {
  if (state.session) { openDashboard(); return; }
  rememberFocus();
  const sel = $('#loginPartner');
  if (!sel.options.length) {
    sel.innerHTML = PARTNER_NAMES.map(n => '<option value="' + esc(n) + '">' + esc(n) + '</option>').join('');
  }
  $('#loginError').hidden = true;
  $('#loginPin').value = '';
  $('#loginOverlay').classList.add('show');
  setTimeout(() => $('#loginPin').focus(), 150);
}
function closeLogin() {
  const wasOpen = $('#loginOverlay').classList.contains('show');
  $('#loginOverlay').classList.remove('show');
  if (wasOpen) restoreFocus();
}

/* نافذة تأكيد مخصصة (بدل confirm() الأصلية التي قد تُحجب صامتًا في بعض المتصفحات) */
let confirmResolve = null;
function askConfirm(text) {
  return new Promise(resolve => {
    confirmResolve = resolve;
    rememberFocus();
    $('#confirmText').textContent = text;
    $('#confirmOverlay').classList.add('show');
    setTimeout(() => { try { $('#confirmCancel').focus(); } catch (e) {} }, 60);
  });
}
function closeConfirm(result) {
  const wasOpen = $('#confirmOverlay').classList.contains('show');
  $('#confirmOverlay').classList.remove('show');
  if (wasOpen) restoreFocus();
  if (confirmResolve) { confirmResolve(result); confirmResolve = null; }
}

async function doLogin(e) {
  e.preventDefault();
  const name = $('#loginPartner').value;
  const pin = $('#loginPin').value.trim();
  const errBox = $('#loginError');
  const submit = $('#loginSubmit');
  if (!pin) { errBox.textContent = 'أدخل رمزك السري.'; errBox.hidden = false; return; }
  if (!sb) {
    errBox.textContent = 'دخول الشركاء غير متاح قبل ضبط اتصال الخادم (Supabase).';
    errBox.hidden = false;
    return;
  }
  submit.disabled = true;
  submit.textContent = 'جارٍ التحقق…';
  try {
    const { data, error } = await sb.rpc('verify_partner_pin', { p_partner_name: name, p_pin: pin });
    if (error) throw error;
    if (!data || !data.success) {
      errBox.textContent = (data && data.error) ? data.error : 'الرمز غير صحيح. حاول مرة أخرى.';
      errBox.hidden = false;
      return;
    }
    saveSession({ token: data.session_token, partner_name: data.partner_name, role: data.role });
    closeLogin();
    toast('أهلًا ' + data.partner_name + ' — تم تسجيل دخولك');
    openDashboard();
  } catch (err) {
    console.warn('login failed', err);
    errBox.textContent = 'تعذر التحقق الآن. تحقق من الاتصال وحاول مجددًا.';
    errBox.hidden = false;
  } finally {
    submit.disabled = false;
    submit.textContent = 'دخول';
  }
}

/* ---------- لوحة الشركاء ---------- */
function openDashboard() {
  if (!state.session) { openLogin(); return; }
  $('#dashPartnerName').textContent = '— ' + state.session.partner_name + (state.session.role ? ' (' + state.session.role + ')' : '');
  $('#dashboard').hidden = false;
  document.body.style.overflow = 'hidden';
  switchDashTab('products');
  loadAdminProducts();
  loadAdminOrders();
}
function closeDashboard() {
  $('#dashboard').hidden = true;
  document.body.style.overflow = '';
}
function logout() {
  saveSession(null);
  closeDashboard();
  toast('تم تسجيل الخروج');
}
function switchDashTab(tab) {
  $$('.dash-tabs .tab').forEach(b => b.classList.toggle('active', b.dataset.dashTab === tab));
  $$('.dash-pane').forEach(p => { p.hidden = p.id !== 'dashPane-' + tab; });
  if (tab === 'agreement') loadAgreement();
  if (tab === 'offers') {
    const input = $('#offersTextInput');
    if (!input.value) input.value = state.offersBar;
  }
}
function authError(data) {
  return data && data.success === false && /جلسة|انتهت|غير مصرح/i.test(data.error || '');
}

async function loadAdminProducts() {
  const box = $('#adminProducts');
  /* [حصين — إغلاق الإدارة] إغلاق فاشل-مغلق: بلا جلسة صالحة لا تُعرض أي
     بيانات إدارية إطلاقًا، ولا يُرجع إلى قراءة مباشرة من الجدول. */
  if (!state.session) { box.innerHTML = '<p class="dash-hint">انتهت الجلسة — سجّل دخولك مجددًا.</p>'; return; }
  let list = state.products;
  if (sb && state.session) {
    /* قائمة الإدارة الكاملة (بما فيها المخفية) عبر دالة خادمية */
    try {
      const { data, error } = await sb.rpc('get_admin_products', { p_session_token: state.session.token });
      if (!error && data && data.success && Array.isArray(data.products)) { list = data.products; }
      else if (data && !data.success && authError(data)) {
        saveSession(null); closeDashboard(); openLogin();
        toast('انتهت الجلسة — سجّل دخولك مجددًا');
        return;
      }
    } catch (e) { /* يبقى العرض من البيانات المحلية */ }
  }
  if (!list.length) { box.innerHTML = '<p class="dash-hint">لا توجد منتجات بعد — أضف أول منتج من الزر أعلاه.</p>'; return; }
  box.innerHTML = list.map(p =>
    '<div class="admin-product">' +
      '<img src="' + esc(p.image_url || '') + '" alt="" data-img-hide="display">' +
      '<div class="ap-info"><strong>' + esc(p.name) + '</strong><span>' + esc(CAT_LABELS[p.category] || p.category) + ' • ' + fmt(p.price_yer) + (p.old_price_yer ? ' • كان ' + fmt(p.old_price_yer) : '') + (p.is_hidden ? ' • مخفي' : '') + (p.is_featured ? ' • مميز' : '') + '</span></div>' +
      '<div class="ap-actions">' +
        '<button class="btn btn-ghost btn-sm" data-edit-product="' + esc(String(p.id)) + '">تعديل</button>' +
        '<button class="btn btn-ghost btn-sm" data-toggle-hide="' + esc(String(p.id)) + '">' + (p.is_hidden ? 'إظهار' : 'إخفاء') + '</button>' +
        '<button class="btn btn-ghost btn-sm" data-toggle-feat="' + esc(String(p.id)) + '">' + (p.is_featured ? 'إلغاء التمييز' : 'تمييز') + '</button>' +
        '<button class="btn btn-ghost btn-sm text-red" data-del-product="' + esc(String(p.id)) + '">حذف</button>' +
      '</div>' +
    '</div>'
  ).join('');
}

async function loadAdminOrders() {
  const box = $('#adminOrders');
  if (!sb) { box.innerHTML = '<p class="dash-hint">عرض الطلبات يتطلب اتصال الخادم (Supabase). الطلبات الواردة عبر واتساب تصل مباشرة إلى هاتف الشركة.</p>'; return; }
  try {
    const { data, error } = await sb.rpc('get_orders', { p_session_token: state.session.token });
    if (error) throw error;
    if (!data || !data.success) {
      if (authError(data)) { saveSession(null); closeDashboard(); openLogin(); toast('انتهت الجلسة — سجّل دخولك مجددًا'); return; }
      throw new Error((data && data.error) || 'تعذر تحميل الطلبات');
    }
    const orders = data.orders || [];
    const inqs = data.inquiries || [];
    if (!orders.length && !inqs.length) { box.innerHTML = '<p class="dash-hint">لا توجد طلبات أو استفسارات واردة بعد.</p>'; return; }
    box.innerHTML =
      orders.map(o =>
        '<div class="order-card"><span class="order-status">طلب</span> <strong>' + esc(o.customer_name || '') + '</strong> — ' + esc(o.customer_phone || '') +
        '<p>' + esc(orderItemsText(o.items)) + '</p>' +
        '<div class="order-meta">الإجمالي: ' + fmt(o.total_yer) + ' • ' + esc(new Date(o.created_at).toLocaleString('ar')) + '</div></div>'
      ).join('') +
      inqs.map(q =>
        '<div class="order-card"><span class="order-status">استفسار</span> <strong>' + esc(q.name || '') + '</strong> — ' + esc(q.phone || '') + ' • ' + esc(q.type || '') +
        '<p>' + esc(q.message || '') + '</p>' +
        '<div class="order-meta">' + esc(new Date(q.created_at).toLocaleString('ar')) + '</div></div>'
      ).join('');
  } catch (e) {
    console.warn('get_orders failed', e);
    box.innerHTML = '<p class="dash-hint">تعذر تحميل الطلبات الآن. حاول مجددًا لاحقًا.</p>';
  }
}
function orderItemsText(items) {
  if (!items) return '';
  if (typeof items === 'string') return items;
  if (Array.isArray(items)) return items.map(i => (i.name || '') + ' × ' + (i.qty || 1)).join('، ');
  return JSON.stringify(items);
}

async function loadAgreement() {
  const box = $('#agreementBody');
  box.textContent = 'جارٍ تحميل الاتفاقية…';
  if (!sb) { box.textContent = 'عرض الاتفاقية يتطلب اتصال الخادم (Supabase).'; return; }
  try {
    const { data, error } = await sb.rpc('get_agreement', { p_session_token: state.session.token });
    if (error) throw error;
    if (!data || !data.success) {
      if (authError(data)) { saveSession(null); closeDashboard(); openLogin(); toast('انتهت الجلسة — سجّل دخولك مجددًا'); return; }
      throw new Error((data && data.error) || 'تعذر تحميل الاتفاقية');
    }
    box.textContent = (data.title ? data.title + '\n\n' : '') + (data.content || '');
  } catch (e) {
    console.warn('get_agreement failed', e);
    box.textContent = 'تعذر تحميل الاتفاقية الآن. حاول مجددًا لاحقًا.';
  }
}

async function saveProduct(e) {
  e.preventDefault();
  if (!sb) { toast('حفظ المنتجات يتطلب اتصال الخادم (Supabase).'); return; }
  const product = {
    id: $('#pfId').value || null,
    name: $('#pfName').value.trim(),
    category: $('#pfCategory').value,
    price_yer: parseInt($('#pfPrice').value, 10) || 0,
    old_price_yer: $('#pfOldPrice').value ? parseInt($('#pfOldPrice').value, 10) : null,
    image_url: $('#pfImage').value.trim(),
    description: $('#pfDesc').value.trim(),
    is_featured: $('#pfFeatured').checked,
    is_hidden: $('#pfHidden').checked
  };
  if (!product.name || product.price_yer < 0) { toast('أدخل اسم المنتج وسعرًا صحيحًا'); return; }
  try {
    const { data, error } = await sb.rpc('manage_product', {
      p_session_token: state.session.token,
      p_action: product.id ? 'update' : 'insert',
      p_product: product
    });
    if (error) throw error;
    if (!data || !data.success) {
      if (authError(data)) { saveSession(null); closeDashboard(); openLogin(); toast('انتهت الجلسة — سجّل دخولك مجددًا'); return; }
      throw new Error((data && data.error) || 'تعذر حفظ المنتج');
    }
    toast(product.id ? 'تم تحديث المنتج' : 'تمت إضافة المنتج — وسيظهر في المتجر العام فورًا');
    $('#productForm').hidden = true;
    e.target.reset();
    $('#pfId').value = '';
    await refreshProducts();
    loadAdminProducts();
  } catch (err) {
    console.warn('manage_product failed', err);
    toast('تعذر حفظ المنتج. حاول مجددًا.');
  }
}

async function productAction(action, id) {
  if (!sb) { toast('هذه العملية تتطلب اتصال الخادم (Supabase).'); return; }
  if (action === 'delete' && !(await askConfirm('هل أنت متأكد من حذف هذا المنتج؟'))) return;
  try {
    const { data, error } = await sb.rpc('manage_product', {
      p_session_token: state.session.token,
      p_action: action,
      p_product: { id: id }
    });
    if (error) throw error;
    if (!data || !data.success) {
      if (authError(data)) { saveSession(null); closeDashboard(); openLogin(); toast('انتهت الجلسة — سجّل دخولك مجددًا'); return; }
      throw new Error((data && data.error) || 'تعذرت العملية');
    }
    toast('تم تنفيذ العملية');
    await refreshProducts();
    loadAdminProducts();
  } catch (err) {
    console.warn('manage_product action failed', err);
    toast('تعذرت العملية. حاول مجددًا.');
  }
}

function editProductFill(id) {
  const p = state.products.find(x => String(x.id) === String(id));
  if (!p) return;
  $('#pfId').value = p.id;
  $('#pfName').value = p.name || '';
  $('#pfCategory').value = p.category || 'perfumes';
  $('#pfPrice').value = p.price_yer || 0;
  $('#pfOldPrice').value = p.old_price_yer || '';
  $('#pfImage').value = p.image_url || '';
  $('#pfDesc').value = p.description || '';
  $('#pfFeatured').checked = !!p.is_featured;
  $('#pfHidden').checked = !!p.is_hidden;
  $('#productForm').hidden = false;
  $('#productForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function refreshProducts() {
  if (!sb) return;
  try {
    const { data, error } = await sb.from('products').select('*').eq('is_hidden', false).order('created_at', { ascending: true });
    if (!error && Array.isArray(data) && data.length) { state.products = data; renderProducts(); renderOffers(); }
  } catch (e) { /* يبقى العرض الحالي */ }
}

async function saveOffersBar(e) {
  e.preventDefault();
  const text = $('#offersTextInput').value.trim();
  if (!text) { toast('أدخل نص الشريط'); return; }
  if (!sb) { state.offersBar = text; $('#offersBarText').textContent = text; toast('تم حفظ الشريط محليًا (سيُحفظ في الخادم بعد ضبط Supabase)'); return; }
  try {
    const { data, error } = await sb.rpc('update_setting', {
      p_session_token: state.session.token,
      p_key: 'offers_bar',
      p_value: { text: text }
    });
    if (error) throw error;
    if (!data || !data.success) {
      if (authError(data)) { saveSession(null); closeDashboard(); openLogin(); toast('انتهت الجلسة — سجّل دخولك مجددًا'); return; }
      throw new Error((data && data.error) || 'تعذر حفظ الشريط');
    }
    state.offersBar = text;
    $('#offersBarText').textContent = text;
    toast('تم حفظ شريط العروض وظهر للزوار فورًا');
  } catch (err) {
    console.warn('update_setting failed', err);
    toast('تعذر حفظ الشريط. حاول مجددًا.');
  }
}

async function changePin(e) {
  e.preventDefault();
  const oldPin = $('#pinOld').value.trim();
  const newPin = $('#pinNew').value.trim();
  const newPin2 = $('#pinNew2').value.trim();
  const errBox = $('#pinError');
  errBox.hidden = true;
  if (newPin.length < 6) { errBox.textContent = 'الرمز الجديد يجب ألا يقل عن 6 أحرف.'; errBox.hidden = false; return; }
  if (newPin !== newPin2) { errBox.textContent = 'تأكيد الرمز الجديد غير مطابق.'; errBox.hidden = false; return; }
  if (!sb) { errBox.textContent = 'تغيير الرمز يتطلب اتصال الخادم (Supabase).'; errBox.hidden = false; return; }
  try {
    const { data, error } = await sb.rpc('change_partner_pin', {
      p_session_token: state.session.token,
      p_old_pin: oldPin,
      p_new_pin: newPin
    });
    if (error) throw error;
    if (!data || !data.success) {
      errBox.textContent = (data && data.error) ? data.error : 'تعذر تغيير الرمز.';
      errBox.hidden = false;
      return;
    }
    e.target.reset();
    toast('تم تغيير رمزك بنجاح — استخدم الرمز الجديد في الدخول القادم');
  } catch (err) {
    console.warn('change_partner_pin failed', err);
    errBox.textContent = 'تعذر تغيير الرمز الآن. حاول مجددًا.';
    errBox.hidden = false;
  }
}

/* ---------- التهيئة والأحداث ---------- */
/* v10 F3: مراقب الظهور يُعرَض ليعيد مراقبة البطاقات بعد كل إعادة عرض
   (البطاقات المولّدة من Supabase كانت تُولد ظاهرة فلا تدخل أبدًا). */
let revealIO = null;
function observeReveals() {
  if (!revealIO) return;
  $$('.reveal:not(.visible)').forEach(el => revealIO.observe(el));
}
function initReveal() {
  revealIO = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('visible'); revealIO.unobserve(en.target); } });
  }, { threshold: 0.12 });
  observeReveals();
  /* v10 F3: بعد اكتمال الظهور يُصفَّر تأخير التدرّج (--d) حتى لا يتأخر
     التحويم/الميل على البطاقة بعد دخولها. */
  document.addEventListener('transitionend', e => {
    if (e.propertyName === 'opacity' && e.target.classList && e.target.classList.contains('reveal')) {
      e.target.style.setProperty('--d', '0s');
    }
  });
}

function init() {
  /* روابط واتساب */
  const waNum = waDisplay();
  const waEls = [$('#waLink'), $('#waDirectBtn')];
  waEls.forEach(el => { if (el) { el.href = waLink('مرحبًا ' + CONFIG.COMPANY_NAME + '، أريد الاستفسار عن خدماتكم.'); el.setAttribute('data-wa-order', ''); } });
  if ($('#waLink')) $('#waLink').textContent = waNum ? '+' + waNum : 'واتساب';
  $$('.footer-wa').forEach(a => { a.href = waLink('مرحبًا ' + CONFIG.COMPANY_NAME + '، أريد الاستفسار عن خدماتكم.'); a.setAttribute('data-wa-order', ''); });

  /* القائمة */
  const menuBtn = $('#menuBtn'), nav = $('#mainNav');
  menuBtn.addEventListener('click', () => {
    nav.classList.toggle('open');
    menuBtn.classList.toggle('open');
  });
  $$('#mainNav a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.classList.remove('open'); }));

  /* فلاتر الباقات والمتجر */
  $$('[data-package-filter]').forEach(b => b.addEventListener('click', () => {
    $$('[data-package-filter]').forEach(x => x.classList.toggle('active', x === b));
    state.pkgFilter = b.dataset.packageFilter;
    renderPackages();
  }));
  $$('[data-store-filter]').forEach(b => b.addEventListener('click', () => {
    $$('[data-store-filter]').forEach(x => x.classList.toggle('active', x === b));
    state.storeFilter = b.dataset.storeFilter;
    renderProducts();
  }));
  $$('.brand-link[data-package-filter]').forEach(a => a.addEventListener('click', () => {
    const f = a.dataset.packageFilter;
    $$('[data-package-filter]').forEach(x => x.classList.toggle('active', x.dataset.packageFilter === f));
    state.pkgFilter = f;
    renderPackages();
  }));

  /* السلة (تفويض الأحداث) */
  document.addEventListener('click', e => {
    const waOrder = e.target.closest('[data-wa-order]');
    if (waOrder) {
      e.preventDefault();
      let msg = '';
      try { msg = new URL(waOrder.href).searchParams.get('text') || ''; } catch (err) { msg = ''; }
      openWaChooser(msg);
      return;
    }
    const addBtn = e.target.closest('[data-add]');
    if (addBtn) { addToCart(addBtn.dataset.add); return; }
    const inc = e.target.closest('[data-inc]');
    if (inc) { const l = state.cart.find(x => String(x.id) === String(inc.dataset.inc)); if (l) setQty(l.id, l.qty + 1); return; }
    const dec = e.target.closest('[data-dec]');
    if (dec) { const l = state.cart.find(x => String(x.id) === String(dec.dataset.dec)); if (l) setQty(l.id, l.qty - 1); return; }
    const edit = e.target.closest('[data-edit-product]');
    if (edit) { editProductFill(edit.dataset.editProduct); return; }
    const del = e.target.closest('[data-del-product]');
    if (del) { productAction('delete', del.dataset.delProduct); return; }
    const th = e.target.closest('[data-toggle-hide]');
    if (th) { productAction('toggle_hidden', th.dataset.toggleHide); return; }
    const tf = e.target.closest('[data-toggle-feat]');
    if (tf) { productAction('toggle_featured', tf.dataset.toggleFeat); return; }
  });
  $('#cartBtn').addEventListener('click', openCart);
  $('#cartClose').addEventListener('click', closeCart);
  $('#drawerOverlay').addEventListener('click', closeCart);
  $('#checkoutBtn').addEventListener('click', checkout);

  /* التواصل */
  $('#contactForm').addEventListener('submit', submitContact);

  /* دخول الشركاء — [حصين — إغلاق الإدارة] لا يوجد أي زر/رابط عام يفتح
     الدخول: الطريق الوحيد هو التنقّل المباشر إلى ‎#admin ثم الرمز السري
     (انظر أسفل init). لذلك لا تُربط هنا أي مستمعات لأزرار دخول. */
  $('#loginClose').addEventListener('click', closeLogin);
  $('#loginOverlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeLogin(); });
  $('#loginForm').addEventListener('submit', doLogin);

  /* نافذة اختيار تطبيق واتساب */
  $('#waChooseNormal').addEventListener('click', () => openWaApp('normal'));
  $('#waChooseBusiness').addEventListener('click', () => openWaApp('business'));
  $('#waCopyNumber').addEventListener('click', copyWaNumber);
  $('#waChooserClose').addEventListener('click', closeWaChooser);
  $('#waChooserOverlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeWaChooser(); });

  /* نافذة تأكيد الحذف */
  $('#confirmOk').addEventListener('click', () => closeConfirm(true));
  $('#confirmCancel').addEventListener('click', () => closeConfirm(false));
  $('#confirmOverlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeConfirm(false); });

  /* لوحة الشركاء */
  $('#dashClose').addEventListener('click', closeDashboard);
  $('#dashLogout').addEventListener('click', logout);
  $$('.dash-tabs .tab').forEach(b => b.addEventListener('click', () => switchDashTab(b.dataset.dashTab)));
  $('#addProductBtn').addEventListener('click', () => {
    const f = $('#productForm');
    f.hidden = !f.hidden;
    if (!f.hidden) { $('#pfId').value = ''; f.reset(); $('#pfName').focus(); }
  });
  $('#pfCancel').addEventListener('click', () => { $('#productForm').hidden = true; $('#productForm').reset(); $('#pfId').value = ''; });
  $('#productForm').addEventListener('submit', saveProduct);
  $('#offersForm').addEventListener('submit', saveOffersBar);
  $('#pinForm').addEventListener('submit', changePin);

  /* مفتاح Escape يغلق النوافذ + حصر Tab داخل الدرج/النافذة المفتوحة (v10 F2) */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeCart(); closeLogin(); closeConfirm(false); closeWaChooser(); }
    if (e.key === 'Tab') {
      if ($('#cartDrawer').classList.contains('open')) trapTab($('#cartDrawer'), e);
      else if ($('#loginOverlay').classList.contains('show')) trapTab($('#loginOverlay'), e);
      else if ($('#confirmOverlay').classList.contains('show')) trapTab($('#confirmOverlay'), e);
      else if ($('#waChooserOverlay').classList.contains('show')) trapTab($('#waChooserOverlay'), e);
    }
  });

  updateLoginButton();
  renderCart();
  renderAll();
  initReveal();
  loadPublicData();

  /* رابط الشركاء المباشر: ‎#admin يفتح نافذة الدخول (أو اللوحة إن كان مسجّلًا)
     [حصين — إغلاق الإدارة] هذا هو الآن طريق الدخول الوحيد — لا زر عام. */
  if (window.location.hash === '#admin') {
    if (state.session) openDashboard();
    else openLogin();
  }
  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#admin') {
      if (state.session) openDashboard();
      else openLogin();
    }
  });
}

document.addEventListener('DOMContentLoaded', init);
