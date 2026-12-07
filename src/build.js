// Static site generator: renders every page in English (/) and Arabic (/ar/) into dist/.
const fs = require('fs');
const path = require('path');
const C = require('./content');
// No prices anywhere on the site (client decision): strip them from the data before any page is built
C.services.forEach((s) => { delete s.price; });
(C.products || []).forEach((p) => { delete p.price; });
const POSTS = require('./blog');
const SVD = require('./svcdetail');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const LANGS = ['en', 'ar'];

/* ---------------------------------------------------------------- helpers */
let L = 'en';
const t = (x) => (Array.isArray(x) ? x[L === 'ar' ? 1 : 0] : x);
const tr = (en, ar) => (L === 'ar' ? ar : en);
const base = (lang) => (lang === 'ar' ? '/ar/' : '/');
const href = (p = '') => base(L) + p;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = (n) => Number(n).toLocaleString('en-US');
const qar = (n) => (L === 'ar' ? `${money(n)} ر.ق` : `QAR ${money(n)}`);
const fromQar = (p) => (p ? `${tr('From', 'ابتداءً من')} <strong>${qar(p.from)}</strong> <span class="opacity-70">/ ${esc(t(p.unit))}</span>` : '');
const waLink = (msg) => `https://wa.me/${C.site.whatsapp}?text=${encodeURIComponent(msg)}`;
const waHello = (topic) => waLink(topic
  ? tr(`Hello Juri Star Trading, I would like a quote for ${topic}.`, `مرحباً جوري ستار للتجارة، أرغب في عرض سعر لـ ${topic}.`)
  : tr('Hello Juri Star Trading, I would like a free quote.', 'مرحباً جوري ستار للتجارة، أرغب في عرض سعر مجاني.'));
const ASSET_V = Date.now().toString(36); // cache-buster: every build gets fresh CSS/JS
// Scroll animations (AOS): 'left' items fly in from the left, 'right' items from the right (mirrored in Arabic)
const reveal = (kind = 'up', d = 0) => {
  const rtl = L === 'ar';
  const map = { up: 'fade-up', zoom: 'zoom-in', left: rtl ? 'fade-left' : 'fade-right', right: rtl ? 'fade-right' : 'fade-left' };
  return `data-aos="${map[kind] || 'fade-up'}"${d ? ` data-aos-delay="${d}"` : ''}`;
};
const fmtDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString(L === 'ar' ? 'ar-QA' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn' });
const svc = (slug) => C.services.find((s) => s.slug === slug);
const cat = (key) => C.categories.find((c) => c.key === key);

/* ------------------------------------------------------------------ icons */
const P = {
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  snow: '<path d="M12 2v20M4.93 4.93l14.14 14.14M2 12h20M4.93 19.07 19.07 4.93"/><path d="m9 4 3 3 3-3M9 20l3-3 3 3M4 9l3 3-3 3M20 9l-3 3 3 3"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  planks: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v6M15 9v6M7 15v6M17 15v6"/>',
  sofa: '<path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3"/><path d="M2 11v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H6v-2a2 2 0 0 0-4 0Z"/><path d="M4 18v2M20 18v2"/>',
  pump: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 6V2M18 12h4M2 12h4M7 20h10"/>',
  filter: '<path d="M8 2h8v4l-1 1v13a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V7L8 6z"/><path d="M10 11h4M10 15h4"/>',
  pipe: '<path d="M2 7h10a4 4 0 0 1 4 4v11"/><path d="M2 13h6a2 2 0 0 1 2 2v7"/><path d="M2 5v10M14 22h6"/>',
  brush: '<path d="m14.6 9.4 5.4-5.4a1.4 1.4 0 0 0-2-2l-5.4 5.4"/><path d="M7.1 14.9C5.3 14.9 4 16.3 4 18c0 1.3-1.5 2-2 2 1 1.5 2.6 2 4 2 2.2 0 4-1.8 4-4 0-1.8-1.3-3.1-2.9-3.1z"/><path d="m11 10 3 3-3.4 3.4-3-3z"/>',
  panels: '<path d="M4 3v18M9 3v18M14 3v18M19 3v18"/>',
  drill: '<path d="M14 9V5H4a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h10z"/><path d="M14 7h4l4-2v6l-4-2h-4"/><path d="M6 11l1 9h4l-1-9"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  store: '<path d="M3 9 4.5 4h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v9h14v-9M10 21v-5h4v5"/>',
  badge: '<path d="M12 2l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path d="m9 12 2 2 4-4"/>',
  truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  ruler: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0z"/><path d="m14.5 12.5 2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 5L2 7"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  drop: '<path d="M12 2.7c3.5 4 6 7.2 6 10.3a6 6 0 0 1-12 0c0-3.1 2.5-6.3 6-10.3z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  tag: '<path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.82 8.82a2 2 0 0 0 2.83 0l7.17-7.17a2 2 0 0 0 0-2.83z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
};
const icon = (name, cls = 'h-5 w-5', sw = 1.9) =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.spark}</svg>`;
const waIcon = (cls = 'h-5 w-5') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.04 21.5h-.01a9.45 9.45 0 0 1-4.81-1.32l-.35-.2-3.58.94.96-3.49-.23-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.22 4.25-9.47 9.48-9.47 2.53 0 4.9.99 6.7 2.78a9.4 9.4 0 0 1 2.77 6.7c0 5.22-4.25 9.46-9.48 9.46zm8.06-17.53A11.33 11.33 0 0 0 12.04.6C5.76.6.65 5.7.65 11.98c0 2 .52 3.96 1.52 5.69L.55 23.4l5.86-1.54a11.4 11.4 0 0 0 5.62 1.43h.01c6.28 0 11.39-5.11 11.39-11.39 0-3.04-1.18-5.9-3.33-8.05z"/></svg>`;
const fbIcon = (cls = 'h-5 w-5') => `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4.1 1.5-4.1 4.2v2.3H7.6V14h2.7v8h3.2z"/></svg>`;
const igIcon = (cls = 'h-5 w-5') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></svg>`;
const ttIcon = (cls = 'h-5 w-5') => `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 5 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.3-1.6z"/></svg>`;
const arrow = (cls = 'h-4 w-4') => icon('arrow', `${cls} flip-rtl`);

const logo = (dark = false) => `<a href="${href()}" class="flex items-center gap-2.5 shrink-0" aria-label="${esc(t(C.site.name))}">
  <img src="/assets/img/logo-mark.svg" alt="" class="h-10 w-auto" width="60" height="48">
  <span class="leading-none">
    <span class="block font-head text-[1.1rem] font-extrabold tracking-tight ${dark ? 'text-white' : 'text-ink'}">${tr('Juri Star', 'جوري ستار')}</span>
    <span class="logo-tag ${dark ? 'text-white/60' : 'text-ink/70'}">${tr('Trading', 'للتجارة')}</span>
  </span>
</a>`;

/** Media tile: a real photo if one is given, otherwise a branded pattern placeholder. */
const media = ({ img, ph = 'spark', ic = 'image', alt = '', cls = 'aspect-[4/3]', imgCls = '' }) =>
  img
    ? `<img src="${img}" alt="${esc(alt)}" class="h-full w-full object-cover ${cls} ${imgCls}" loading="lazy">`
    : `<div class="ph ${ph.split(' ').map((p) => (p === 'zig' ? 'zig' : 'ph-' + p)).join(' ')} ${cls}" role="img" aria-label="${esc(alt)}"><div class="ph-icon"><span>${icon(ic, 'h-9 w-9', 1.6)}</span></div></div>`;

/* ----------------------------------------------------------- page shell */
const analytics = () => {
  const a = C.site.analytics;
  const id = a.ga4 || a.ads;
  if (!id) return '';
  return `<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());${a.ga4 ? `gtag('config','${a.ga4}');` : ''}${a.ads ? `gtag('config','${a.ads}');` : ''}window.__ADS=${JSON.stringify({ id: a.ads, labels: a.adsLabels })};</script>`;
};

const navItems = () => [
  ['', tr('Home', 'الرئيسية'), 'home'],
  ['services/', tr('Services', 'الخدمات'), 'services'],
  ['projects/', tr('Projects', 'المشاريع'), 'projects'],
  ['shop/', tr('Shop', 'المتجر'), 'shop'],
  ['about/', tr('About', 'من نحن'), 'about'],
  ['blog/', tr('Blog', 'المدونة'), 'blog'],
  ['contact/', tr('Contact', 'اتصل بنا'), 'contact'],
];

const header = (page) => {
  const other = L === 'ar' ? 'en' : 'ar';
  const otherUrl = base(other) + page.path;
  const chevR = icon('chevron', 'h-3.5 w-3.5 -rotate-90 rtl:rotate-90', 2.4);
  const cur = (key) => (page.nav === key ? 'aria-current="page"' : '');
  // dropdown data: [label, links[[text, url]], image]
  const svcCats = C.services.map((s) => [t(s.title), [
    [tr('Overview', 'نظرة عامة'), href('services/' + s.slug + '/')],
    ...s.options.map((o) => [t(o.t), href('services/' + s.slug + '/')]),
    [tr('Price guide & data sheet', 'دليل الأسعار وملف المواصفات'), href('services/' + s.slug + '/datasheet/')],
    [tr('Request a quote', 'اطلب عرض سعر'), href('contact/?service=' + s.slug)],
  ], s.img]);
  // simple dropdown: one short list (icon + name) and a "see all" link
  const ddItems = {
    services: C.services.map((s) => [t(s.title), href('services/' + s.slug + '/'), s.icon]),
  };
  const panel = (key, allLink) => `<div class="dd-panel" data-panel="${key}">
    <ul class="dd-list">${ddItems[key].map(([txt, url, ic]) => `<li><a href="${url}"><span class="dd-ic">${icon(ic, 'h-4 w-4', 2)}</span>${esc(txt)}</a></li>`).join('')}</ul>
    <a class="dd-all" href="${allLink[0]}">${allLink[1]} ${arrow('h-3.5 w-3.5')}</a>
  </div>`;
  const rows = (cats) => cats.map(([label], i) => `<a class="drw-row" href="${href('services/' + C.services[i].slug + '/')}">${esc(label)}${chevR}</a>`).join('');
  const subs = (cats, prefix) => cats.map(([label, links], i) => `<div class="drw-sub" data-subpanel="${prefix}${i}">
      <button type="button" class="drw-back" data-sub-back>${icon('chevron', 'h-4 w-4 rotate-90 rtl:-rotate-90', 2.4)} ${tr('Back', 'رجوع')}</button>
      <p class="drw-subtitle">${esc(label)}</p>
      ${links.map(([txt, url]) => `<a class="drw-link" href="${url}">${esc(txt)}</a>`).join('')}
    </div>`).join('');
  const right = [['about/', tr('About Us', 'من نحن'), 'about'], ['projects/', tr('Projects', 'المشاريع'), 'projects'], ['blog/', tr('Blog', 'المدونة'), 'blog'], ['contact/', tr('Contact', 'اتصل بنا'), 'contact']];

  const ddBtn = (key, label, allLink) => `<div class="hdr-item"><button type="button" class="hdr-dd" data-dd="${key}" aria-expanded="false" ${cur(key)}>${label} ${icon('chevron', 'chev h-3.5 w-3.5', 2.6)}</button>${panel(key, allLink)}</div>`;

  return `<header class="site-header" data-nav>
  <div class="container-site hdr-wrap">
    <div class="hdr">
      ${logo()}
      <nav class="hdr-nav hidden xl:flex" aria-label="${tr('Main', 'الرئيسية')}">
        ${ddBtn('services', tr('Services', 'الخدمات'), [href('services/'), tr('All services', 'كل الخدمات')])}
        ${right.map(([p, label, key]) => `<a href="${href(p)}" ${cur(key)}>${label}</a>`).join('')}
      </nav>
      <div class="hdr-actions">
        <a href="${otherUrl}" hreflang="${other}" lang="${other}" class="hdr-lang" aria-label="${other === 'ar' ? 'العربية' : 'English'}">${icon('globe', 'h-5 w-5 sm:h-4 sm:w-4', 1.8)}<span class="hidden sm:inline">${other === 'ar' ? 'العربية' : 'English'}</span></a>
        <a href="${waHello()}" target="_blank" rel="noopener" class="hdr-wa hdr-wa-ic" data-track="whatsapp" aria-label="WhatsApp">${waIcon('h-[18px] w-[18px]')}</a>
        <a href="${href('shop/')}" class="hdr-quote hidden sm:inline-flex" ${page.nav === 'shop' ? 'aria-current="page"' : ''}>${icon('store', 'h-4 w-4', 2)} ${tr('Shop', 'المتجر')}</a>
        <button type="button" class="hdr-burger xl:hidden" data-drawer-open aria-label="${tr('Open menu', 'فتح القائمة')}">${icon('menu', 'h-6 w-6', 2)}</button>
      </div>
    </div>
  </div>
</header>
<div class="drawer-backdrop" data-drawer-close></div>
<aside class="drawer" data-drawer aria-label="${tr('Menu', 'القائمة')}">
  <div class="drw-top"><button type="button" class="drw-x" data-drawer-close aria-label="${tr('Close menu', 'إغلاق القائمة')}">${icon('x', 'h-6 w-6', 1.8)}</button>${logo()}</div>
  <div class="drw-body">
    <p class="drw-heading">${tr('Services', 'الخدمات')}</p>
    <div>${rows(svcCats, 's')}</div>
    <div class="drw-more">${right.map(([p, label]) => `<a href="${href(p)}">${label}</a>`).join('')}<a href="${otherUrl}" hreflang="${other}">${other === 'ar' ? 'العربية' : 'English'}</a></div>
  </div>
  <div class="drw-cta"><a href="${href('contact/')}" class="hdr-contact">${icon('mail', 'h-4 w-4', 2)}${tr('Contact Us', 'اتصل بنا')}</a><a href="${waHello()}" target="_blank" rel="noopener" class="hdr-wa" data-track="whatsapp">${waIcon('h-[18px] w-[18px]')}WhatsApp</a></div>

</aside>`;
};

const footer = () => {
  const social = [['facebook', 'Facebook', fbIcon], ['instagram', 'Instagram', igIcon], ['tiktok', 'TikTok', ttIcon]].filter(([k]) => C.site.social[k]);
  const quick = [['services/', tr('Products', 'المنتجات')], ['about/', tr('About Us', 'من نحن')], ['projects/', tr('Projects', 'المشاريع')], ['shop/', tr('Shop', 'المتجر')], ['blog/', tr('Blog', 'المدونة')], ['contact/', tr('Contact', 'اتصل بنا')]];
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(C.site.mapQuery)}`;
  return `
<footer class="site-footer fw">
  <svg class="fw-wave" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 46C300 96 700 122 1020 98C1210 84 1340 50 1440 12" vector-effect="non-scaling-stroke"/></svg>
  <div class="fw-body">
    <div class="container-site">
      <div class="fw-grid">
        <div class="fw-brand">
          ${logo(true)}
          <p>${tr('Innovating today<br>for a smarter tomorrow.', 'نبتكر اليوم<br>لغدٍ أكثر ذكاءً.')}</p>
          ${social.length ? `<div class="fw-social">${social.map(([k, label, fn]) => `<a href="${C.site.social[k]}" target="_blank" rel="noopener" aria-label="${label}">${fn('h-4 w-4')}</a>`).join('')}</div>` : ''}
        </div>
        <nav aria-label="${tr('Quick links', 'روابط سريعة')}">
          <p class="fw-h">${tr('Quick Links', 'روابط سريعة')}</p>
          <ul>${quick.map(([u, l]) => `<li><a href="${href(u)}">${l}</a></li>`).join('')}</ul>
        </nav>
        <nav aria-label="${tr('Our solutions', 'حلولنا')}">
          <p class="fw-h">${tr('Our Solutions', 'حلولنا')}</p>
          <ul>${C.services.map((s) => `<li><a href="${href(`services/${s.slug}/`)}">${esc(t(s.title))}</a></li>`).join('')}</ul>
        </nav>
        <div>
          <p class="fw-h">${tr('Get in Touch', 'تواصل معنا')}</p>
          <ul class="fw-contact">
            <li><a href="tel:${C.site.phoneHref}" data-track="call">${icon('phone', 'h-4 w-4')}<span dir="ltr">${C.site.phone}</span></a></li>
            <li><a href="${waHello()}" target="_blank" rel="noopener" data-track="whatsapp">${waIcon('h-4 w-4')}<span>WhatsApp</span></a></li>
            <li><a href="mailto:${C.site.email}">${icon('mail', 'h-4 w-4')}<span>${C.site.email}</span></a></li>
            <li><a href="${mapUrl}" target="_blank" rel="noopener">${icon('pin', 'h-4 w-4')}<span>${tr('Doha, Qatar', 'الدوحة، قطر')}</span></a></li>
          </ul>
        </div>
      </div>
      <a href="#" class="fw-top" aria-label="${tr('Back to top', 'العودة للأعلى')}"><svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg></a>
      <div class="fw-bottom">
        <p>© <span data-year>2026</span> ${esc(t(C.site.legal))}. ${tr('All rights reserved.', 'جميع الحقوق محفوظة.')}</p>
        <p class="fw-meta"><span>${tr('CR No.', 'س.ت')} ${C.site.cr}</span><span aria-hidden="true">|</span><a href="${base(L === 'ar' ? 'en' : 'ar')}">${L === 'ar' ? 'English' : 'العربية'}</a></p>
      </div>
    </div>
  </div>
</footer>
<div class="fab no-print">
  <a href="${waHello()}" target="_blank" rel="noopener" class="wa" aria-label="WhatsApp" data-track="whatsapp">${waIcon('h-6 w-6')}</a>
  <a href="tel:${C.site.phoneHref}" class="call" aria-label="${tr('Call us', 'اتصل بنا')}" data-track="call">${icon('phone', 'h-5 w-5')}</a>
</div>
<div class="lightbox" data-lightbox role="dialog" aria-modal="true"><button type="button" class="absolute end-5 top-5 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white" data-lightbox-close aria-label="${tr('Close', 'إغلاق')}">${icon('x', 'h-6 w-6')}</button><img alt=""></div>`;
};

const layout = (page, meta, body) => {
  const dir = L === 'ar' ? 'rtl' : 'ltr';
  const url = C.site.domain + base(L) + page.path;
  const alt = (lang) => C.site.domain + base(lang) + page.path;
  const title = meta.title.includes(t(C.site.name)) ? meta.title : `${meta.title} | ${t(C.site.name)}`;
  const graph = [{
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    name: t(C.site.legal),
    url: C.site.domain + base(L),
    logo: C.site.domain + '/assets/img/logo-mark.svg',
    image: C.site.domain + '/assets/img/shop-front.jpg',
    telephone: C.site.phoneHref,
    email: C.site.email,
    address: { '@type': 'PostalAddress', streetAddress: 'Building 79, Street 578, Zone 55, Fereej Al Murra', addressLocality: 'Al Rayyan', addressRegion: 'Doha', postOfficeBoxNumber: C.site.poBox, addressCountry: 'QA' },
    areaServed: 'Qatar',
  }].concat(meta.jsonld ? [].concat(meta.jsonld) : []);
  const uses3d = page.scene || page.room || page.water || page.s3d;

  return `<!doctype html>
<html lang="${L}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(meta.description)}">
${page.noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${alt('en')}">
<link rel="alternate" hreflang="ar" href="${alt('ar')}">
<link rel="alternate" hreflang="x-default" href="${alt('en')}">
<meta property="og:type" content="${meta.ogType || 'website'}">
<meta property="og:site_name" content="${esc(t(C.site.name))}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${C.site.domain}${meta.image || '/assets/img/home/hero-2b.webp'}">
${meta.published ? `<meta property="article:published_time" content="${meta.published}">` : ''}
<meta property="og:locale" content="${L === 'ar' ? 'ar_QA' : 'en_QA'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=${L === 'ar' ? 'IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=' : ''}Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/vendor/aos.css">
<link rel="stylesheet" href="/assets/css/app.css?v=${ASSET_V}">
<script>(function(d){d.classList.add('js');if(!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('gsap-ready');setTimeout(function(){if(!window.__gsapOn)d.classList.remove('gsap-ready')},4000)}})(document.documentElement)</script>
${uses3d ? '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>' : ''}
${graph.map((g) => `<script type="application/ld+json">${JSON.stringify(g)}</script>`).join('\n')}
${analytics()}
</head>
<body>
<a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">${tr('Skip to content', 'انتقل إلى المحتوى')}</a>
${header(page)}
<main id="main">
${body}
</main>
${footer()}
<script src="/assets/vendor/gsap.min.js" defer></script>
<script src="/assets/vendor/ScrollTrigger.min.js" defer></script>
<script src="/assets/vendor/aos.js" defer></script>
<script src="/assets/js/main.js?v=${ASSET_V}" defer></script>
<script src="/assets/js/motion.js?v=${ASSET_V}" defer></script>
${uses3d ? `<script type="module" src="/assets/js/scene3d.js?v=${ASSET_V}"></script>` : ''}
${page.room ? `<script type="module" src="/assets/js/room3d.js?v=${ASSET_V}"></script>` : ''}
${page.water ? `<script type="module" src="/assets/js/water3d.js?v=${ASSET_V}"></script>` : ''}
${page.s3d ? `<script type="module" src="/assets/js/svc3d.js?v=${ASSET_V}"></script>` : ''}
</body>
</html>`;
};

/* ------------------------------------------------------------ components */
const sectionHead = ({ eyebrow, title, text, center = false }) => `<div class="${center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}" ${reveal('up')}>
  <h2 class="h-section">${title}</h2>
</div>`;

/** Section heading on the left, a link/button on the right (same on every section). */
const sectionRow = ({ eyebrow, title, text, link, primary = false }) => `<div class="flex flex-wrap items-end justify-between gap-5">
  ${sectionHead({ eyebrow, title, text })}
  ${link ? `<a href="${link[0]}" class="btn ${primary ? 'btn-primary' : 'btn-white'}" ${reveal('up')}>${link[1]} ${arrow()}</a>` : ''}
</div>`;

const pageHero = ({ chip, title, text, crumbs = [], actions = '', aside = '' }) => `<section class="hero-bg">
  <div class="jx-hero-bg" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="container-site grid items-center gap-8 pb-2 pt-7 lg:pb-4 lg:pt-9 ${aside ? 'lg:grid-cols-[1.1fr_1fr]' : ''}">
    <div>
      <nav class="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted" aria-label="${tr('Breadcrumb', 'مسار التنقل')}">
        <a href="${href()}" class="hover:text-brand-600">${tr('Home', 'الرئيسية')}</a>
        ${crumbs.map(([label, link]) => `<span class="opacity-40">/</span>${link ? `<a href="${link}" class="hover:text-brand-600">${label}</a>` : `<span class="font-medium text-ink">${label}</span>`}`).join('')}
      </nav>
      <h1 class="text-[2.1rem] font-bold leading-[1.15] sm:text-[2.6rem]" data-hero>${title}</h1>
      ${actions ? `<div class="mt-7 flex flex-wrap items-center gap-3" data-hero>${actions}</div>` : ''}
    </div>
    ${aside}
  </div>
</section>`;

/** Photo card: big for the first two services on the home page. */
const serviceCard = (s, i, big = false) => `<a href="${href('services/' + s.slug + '/')}" class="photo-card group ${big ? 'lg:col-span-3 aspect-[16/10]' : 'lg:col-span-2 aspect-[4/3]'}" ${reveal('up', i * 70)}>
  ${s.img ? `<img src="${s.img}" alt="${esc(t(s.title))}" class="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy">` : media({ ph: s.ph, ic: s.icon, alt: t(s.title), cls: 'absolute inset-0 h-full w-full' })}
  <span class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"></span>
  <span class="absolute end-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white text-ink transition group-hover:bg-brand-500 group-hover:text-white">${arrow()}</span>
  <span class="absolute inset-x-0 bottom-0 p-5 text-white">
    <span class="block font-head ${big ? 'text-2xl' : 'text-xl'} font-bold">${esc(t(s.title))}</span>
    <span class="mt-1 block text-sm text-white/75">${esc(t(s.menu))}</span>
  </span>
</a>`;

const abHead = (a, b) => `<div class="jx-head"><h2 class="jx-h">${a} <span>${b}</span></h2></div>`;
const abSvg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const jxGoS = `<span class="jx-go" aria-hidden="true">${arrow('h-4 w-4')}</span>`;

/** 3D render card (same look as the homepage "Signature Services"). */
const svc3dCard = (s, i) => `<a href="${href('services/' + s.slug + '/')}" class="jx-bt jx-bt-card md:col-span-1 lg:col-span-2" ${reveal('up', (i % 3) * 80)}>
  <span class="jx-bt-art"><img src="${s.img}" alt="${esc(t(s.title))}" width="1500" height="1000" loading="lazy" decoding="async"></span>
  <span class="jx-bt-foot"><span class="jx-bt-n">0${i + 1}</span><span class="jx-bt-t">${esc(t(s.title))}</span><span class="jx-go" aria-hidden="true">${arrow('h-4 w-4')}</span></span>
</a>`;

const projectCard = (p, i) => {
  const s = svc(p.service);
  return `<article class="group" data-filter-item="${p.service}" ${reveal('up', (i % 3) * 80)}>
  <button type="button" class="relative block aspect-[4/3] w-full overflow-hidden rounded-[var(--radius)] text-start" ${p.img ? `data-lightbox-src="${p.img}"` : ''} aria-label="${esc(t(p.title))}">
    ${media({ img: p.img, ph: p.ph, ic: s.icon, alt: t(p.title), cls: 'h-full w-full transition duration-700 group-hover:scale-105' })}
  </button>
  <p class="eyebrow mt-4">${esc(t(s.title))}</p>
  <h3 class="mt-1 text-lg font-bold leading-snug">${esc(t(p.title))}</h3>
  <p class="mt-1 text-sm text-muted">${esc(t(p.place))}</p>
</article>`;
};

const productCard = (p, i) => {
  const c = cat(p.cat);
  const wa = waLink(tr(`Hello Juri Star Trading, I would like details about: ${p.name[0]}`, `مرحباً جوري ستار للتجارة، أريد تفاصيل عن: ${p.name[1]}`));
  return `<article class="group card card-hover relative flex flex-col overflow-hidden" data-filter-item="${p.cat}" data-search="${esc((p.name[0] + ' ' + p.name[1] + ' ' + p.excerpt[0]).toLowerCase())}" ${reveal('up', (i % 4) * 70)}>
  <div class="r3d-box m-2 mb-0 block aspect-[4/3] overflow-hidden rounded-[16px]">
    ${media({ img: p.img, ph: p.ph, ic: p.icon, alt: t(p.name), cls: 'r3d h-full w-full transition duration-700 group-hover:scale-105' })}
  </div>
  <div class="flex flex-1 flex-col p-4">
    <p class="text-xs text-muted">${esc(t(c.t))}</p>
    <h3 class="mt-1 font-bold leading-snug"><a href="${wa}" target="_blank" rel="noopener" class="after:absolute after:inset-0 hover:text-brand-600" data-track="whatsapp">${esc(t(p.name))}</a></h3>
    <div class="mt-auto flex items-center justify-between gap-2 pt-4">
      <span class="text-xs font-semibold text-brand-600">${tr('Ask on WhatsApp', 'اسأل عبر واتساب')}</span>
      <span class="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white" aria-hidden="true">${waIcon('h-[18px] w-[18px]')}</span>
    </div>
  </div>
</article>`;
};

const postCard = (p, i) => `<a href="${href('blog/' + p.slug + '/')}" class="group block" ${reveal('up', i * 80)}>
  <div class="r3d-box aspect-[16/10] overflow-hidden rounded-[var(--radius)]">${media({ img: p.img, ph: p.ph, ic: svc(p.service).icon, alt: t(p.title), cls: 'r3d h-full w-full transition duration-700 group-hover:scale-105' })}</div>
  <p class="eyebrow mt-4">${esc(t(svc(p.service).title))}</p>
  <h3 class="mt-1 text-lg font-bold leading-snug group-hover:text-brand-600">${esc(t(p.title))}</h3>
  <p class="mt-1 text-sm text-muted">${fmtDate(p.date)}</p>
</a>`;

const faqList = (faqs) => `<div class="grid gap-3">${faqs.map(([q, a], i) => `<details class="faq" ${i === 0 ? 'open' : ''} ${reveal('up', i * 60)}>
  <summary>${esc(t(q))}<span class="pm">${icon('plus', 'h-4 w-4', 2.4)}</span></summary>
  <div class="faq-a">${esc(t(a))}</div>
</details>`).join('')}</div>`;

const faqJsonLd = (faqs) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: t(q), acceptedAnswer: { '@type': 'Answer', text: t(a) } })) });

const specTable = (specs) => `<table class="spec-table"><tbody>${specs.map(([k, v]) => `<tr><th scope="row">${esc(t(k))}</th><td>${esc(t(v))}</td></tr>`).join('')}</tbody></table>`;

const quoteForm = ({ selected = '', source = 'quote', compact = false, bare = false } = {}) => `<form class="grid gap-4 ${bare ? '' : 'card p-6 sm:p-8'} ${compact ? '' : 'sm:grid-cols-2'}" data-quote-form data-source="${source}" novalidate>
  <div class="field"><label for="q-name-${source}">${tr('Full name', 'الاسم الكامل')} *</label><input id="q-name-${source}" name="name" class="input" required autocomplete="name" placeholder="${tr('Your name', 'اسمك')}"></div>
  <div class="field"><label for="q-phone-${source}">${tr('Phone / WhatsApp', 'الهاتف / واتساب')} *</label><input id="q-phone-${source}" name="phone" class="input" required type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="+974 ..."></div>
  <div class="field"><label for="q-service-${source}">${tr('Service', 'الخدمة')}</label><select id="q-service-${source}" name="service" class="input">${C.services.map((s) => `<option value="${s.slug}" ${s.slug === selected ? "selected" : ""}>${esc(t(s.title))}</option>`).join('')}<option>${tr('Products / materials', 'منتجات / مواد')}</option><option>${tr('Other', 'أخرى')}</option></select></div>
  <div class="field"><label for="q-area-${source}">${tr('Area', 'المنطقة')}</label><select id="q-area-${source}" name="area" class="input"><option value="">${tr('Select area', 'اختر المنطقة')}</option>${C.areas.map((a) => `<option>${esc(t(a))}</option>`).join('')}<option>${tr('Other', 'أخرى')}</option></select></div>
  <div class="field ${compact ? '' : 'sm:col-span-2'}"><label for="q-msg-${source}">${tr('Project details', 'تفاصيل المشروع')}</label><textarea id="q-msg-${source}" name="message" class="input" placeholder="${tr('e.g. 4-bedroom villa, 5 bathrooms, need central water heater with pump', 'مثال: فيلا 4 غرف، 5 حمامات، أحتاج سخان مركزي مع مضخة')}"></textarea></div>
  <input type="text" name="company" class="hidden" tabindex="-1" autocomplete="off" aria-hidden="true">
  <p class="err hidden ${compact ? '' : 'sm:col-span-2'}" data-form-error role="alert">${tr('Please enter your name and a valid phone number.', 'يرجى إدخال اسمك ورقم هاتف صحيح.')}</p>
  <div class="flex flex-col gap-3 ${compact ? '' : 'sm:col-span-2 sm:flex-row sm:items-center'}">
    <button type="submit" class="btn btn-wa">${waIcon()} ${tr('Send via WhatsApp', 'إرسال عبر واتساب')}</button>
    <button type="submit" data-via="email" class="btn btn-outline">${icon('mail', 'h-5 w-5')} ${tr('Send by email', 'إرسال بالبريد')}</button>
  </div>
  <div class="hidden rounded-2xl bg-tint p-4 text-sm font-semibold text-brand-700 ${compact ? '' : 'sm:col-span-2'}" data-form-done role="status">${icon('check', 'inline h-5 w-5')} ${tr('Thank you! Your message is ready — just press send in WhatsApp / your email app. We reply the same day.', 'شكراً لك! رسالتك جاهزة — فقط اضغط إرسال في واتساب / تطبيق البريد. نرد في نفس اليوم.')}</div>
  <p class="text-xs text-muted ${compact ? '' : 'sm:col-span-2'}">${tr('Prefer to talk?', 'تفضل الاتصال؟')} <a href="tel:${C.site.phoneHref}" class="font-bold text-brand-700" data-track="call" dir="ltr">${C.site.phone}</a></p>
</form>`;

const processSteps = () => `<section class="sec sec-dark">
  <div class="container-site">
    ${sectionRow({ eyebrow: tr('How it works', 'كيف نعمل'), title: tr('Done in <span class="text-grad">4 simple steps</span>', 'ننجزها في <span class="text-grad">4 خطوات بسيطة</span>'), text: tr('No hidden costs, no surprises.', 'بدون تكاليف مخفية أو مفاجآت.'), link: [href('contact/'), tr('Get started', 'ابدأ الآن')], primary: true })}
    <ol class="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      ${C.process.map((s, i) => `<li class="rounded-[var(--radius)] bg-white p-4 text-ink sm:p-6" ${reveal('up', i * 80)}>
        <span class="font-head text-3xl font-bold text-brand-500">0${i + 1}</span>
        <h3 class="mt-4 text-lg font-bold !text-ink">${esc(t(s.t))}</h3>
      </li>`).join('')}
    </ol>
  </div>
</section>`;

/* ---------------------------------------------------------------- pages */
const GENERAL_FAQ = [
  [['Do you offer a free site visit?', 'هل تقدمون زيارة موقع مجانية؟'], ['Yes. We visit anywhere in Qatar, measure and give you a written quote at no cost.', 'نعم. نزورك في أي مكان في قطر ونقيس ونعطيك عرض سعر مكتوب مجاناً.']],
  [['Do you supply materials as well as install?', 'هل توردون المواد بالإضافة إلى التركيب؟'], ['Yes. We have our own trading shop for heaters, pumps, pipes, epoxy, PVC flooring, paints and tools, so you get supply and installation from one company.', 'نعم. لدينا محل تجاري خاص للسخانات والمضخات والأنابيب والإيبوكسي وأرضيات PVC والدهانات والعدد، فتحصل على التوريد والتركيب من شركة واحدة.']],
  [['How quickly can you start?', 'متى يمكنكم البدء؟'], ['Most jobs start within a few days of quote approval. Urgent heater and chiller repairs are handled faster.', 'معظم الأعمال تبدأ خلال أيام قليلة من الموافقة على العرض. وإصلاحات السخانات والمبردات العاجلة تتم بشكل أسرع.']],
  [['Which areas do you cover?', 'ما المناطق التي تغطونها؟'], ['All of Qatar — Doha, Lusail, Al Rayyan, Al Wakrah, Al Khor, Umm Salal and more.', 'جميع أنحاء قطر — الدوحة، لوسيل، الريان، الوكرة، الخور، أم صلال وغيرها.']],
];

function homePage() {
  const page = { key: 'home', path: '', nav: 'home', water: true };
  const heater = svc('central-water-heaters');
  const greenLast = (txt) => txt.replace(/(\S+)$/, '<span class="text-grad">$1</span>');
  const optCount = (s) => (s.options || []).length;
  const tile = (s, i) => `<a href="${href('services/' + s.slug + '/')}" class="bento-tile ${i === 0 ? 'bento-big' : ''}" ${reveal('up', i * 70)}>
    <div class="bento-top"><span class="bento-no">0${i + 1}</span>${optCount(s) ? `<span class="bento-count">${optCount(s)} ${tr('options', 'خيارات')}</span>` : ''}</div>
    <h3 class="bento-title">${esc(t(s.title))}</h3>
    ${i === 0 ? `<p class="bento-sub">${esc(t(s.tagline))}</p>` : ''}
    <div class="bento-scene scene-wrap" data-scene="${s.scene}" data-lite role="img" aria-label="${esc(t(s.title))} — 3D"><div class="scene-fallback scene-wait" aria-hidden="true"></div></div>
    <span class="bento-go">${arrow()}</span>
  </a>`;
  // one short story section per service (like the reference's "Same sun. Two rooms."), each with a wide live 3D stage
  const storyTitles = {
    heater: [['Hot water.', 'Every tap.'], ['ماء ساخن.', 'في كل صنبور.']],
    chiller: [['Summer heat.', 'Cool water.'], ['حر الصيف.', 'ماء بارد.']],
    epoxy: [['One pour.', 'Zero joints.'], ['صبة واحدة.', 'بلا فواصل.']],
    interior: [['Bare walls.', 'Finished room.'], ['جدران عارية.', 'غرفة جاهزة.']],
    pump: [['Full pressure.', 'Every floor.'], ['ضغط كامل.', 'في كل طابق.']],
    maintenance: [['One call.', 'Fixed right.'], ['اتصال واحد.', 'إصلاح متقن.']],
  };
  const story = (s, i) => {
    const pair = storyTitles[s.scene] ? storyTitles[s.scene][L === 'ar' ? 1 : 0] : [t(s.title), ''];
    const items = (s.package ? s.package.map((x) => ({ ic: x.icon, t: x.t, d: x.d })) : s.features.map((f) => ({ ic: 'check', t: f, d: null }))).slice(0, 3);
    // three layouts that rotate down the page: full-width stage · split (stage + side boxes) · dark showcase
    const v = ['stack', 'split', 'dark'][i % 3];
    // not everything needs 3D: these services read better as a real photo (lighter page, faster scrolling)
    const photo = { epoxy: '/assets/img/photos/epoxy-gloss.jpg', interior: '/assets/img/photos/interior-lounge.jpg', maintenance: '/assets/img/photos/building-maintenance.jpg' }[s.scene] || '';
    const cls = `svx svx--${v}${v === 'split' && i > 3 ? ' is-flip' : ''}${v === 'stack' && i ? ' sec-band' : ''}${i % 2 ? ' svx-red' : ''}`;
    return `<section class="sec ${cls}">
  <div class="container-site">
    <div class="svx-wrap">
      <div class="svx-stage${photo ? ' is-photo' : ''}" ${reveal('up')}>
        ${photo ? `<img src="${photo}" alt="${esc(t(s.title))}" class="svx-photo" loading="lazy" decoding="async">` : `<div class="scene-wrap svx-canvas" data-scene="${s.scene}-wide"${v === 'split' ? ' data-fit="1.7"' : ''} role="img" aria-label="${esc(t(s.title))} — 3D"><div class="scene-fallback proc-loading" aria-hidden="true"><span></span></div></div>`}
        <div class="svx-top">
          <span class="svx-chip"><b dir="ltr">0${i + 1}</b>${esc(t(s.title))}</span>
          <a href="${href('services/' + s.slug + '/')}" class="svx-more">${tr('Details', 'التفاصيل')} ${arrow('h-4 w-4')}</a>
        </div>
      </div>
      <div class="svx-boxes">
        ${items.map((it, k) => `<div class="svx-box" ${reveal('up', 60 + k * 60)}><span class="svx-bic">${icon(it.ic || 'check', 'h-4 w-4', 2.2)}</span><p class="svx-bt">${esc(t(it.t))}</p>${it.d ? `<p class="svx-bd">${esc(t(it.d))}</p>` : ''}</div>`).join('')}
        <a href="${href('contact/?service=' + s.slug)}" class="svx-box svx-go" ${reveal('up', 240)}><span class="svx-bt">${tr('Free site visit &amp; quote', 'زيارة مجانية وعرض سعر')}</span><span class="svx-arrow">${arrow('h-5 w-5')}</span></a>
      </div>
    </div>
  </div>
</section>`;
  };
  /* ---------- New design (Modern Luxury + Fresh Green) ---------- */
  const IMG = '/assets/img/home/';
  const jxHead = (black, green, sub = '', tag = 'h2') => `<div class="jx-head"><${tag} class="jx-h">${black} <span>${green}</span></${tag}>${sub ? `<p class="jx-sub">${sub}</p>` : ''}</div>`;
  const jxGo = `<span class="jx-go" aria-hidden="true">${arrow('h-4 w-4')}</span>`;
  const jxSvg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const jxIcons = {
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z"/><path d="m8.8 12.2 2.2 2.2 4.3-4.6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.2-6"/>',
    hands: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.9-3.9a3 3 0 0 0-4.2 0l-.9.9a1 1 0 1 1-3-3l2.8-2.8a5.8 5.8 0 0 1 7.1-.9l.5.3a2 2 0 0 0 1.4.3L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  };
  // product order like the design: chiller | heater (centre) | flooring, then the rest
  const prodImg = { 'water-cooling-system': 'chiller', 'central-water-heaters': 'heater', 'epoxy-zigzag-flooring': 'flooring', 'interior-decoration': 'interior', 'automatic-water-pump-system': 'pump', 'building-maintenance': 'maintenance' };
  const prodOrder = ['water-cooling-system', 'central-water-heaters', 'epoxy-zigzag-flooring', 'interior-decoration', 'automatic-water-pump-system', 'building-maintenance'].map(svc).filter(Boolean);
  const slides = [
    { img: 'hero-1', a: tr('Smarter<br>Interior Solutions', 'حلول داخلية<br>أكثر ذكاءً'), b: tr('for a Better Tomorrow', 'لغدٍ أفضل'), alt: tr('3D render of a luxury bathroom inside a rounded glass display with a tree beside it', 'تصميم ثلاثي الأبعاد لحمام فاخر داخل إطار زجاجي مع شجرة بجانبه') },
    { img: 'hero-2b', a: tr('Complete Villa<br>Fit-Out Solutions', 'حلول تجهيز<br>متكاملة للفلل'), b: tr('Across Qatar', 'في جميع أنحاء قطر'), alt: tr('3D render of a modern villa with a pool on a display platform', 'تصميم ثلاثي الأبعاد لفيلا حديثة مع مسبح على منصة عرض') },
    { img: 'hero-3', a: tr('Smart Water<br>Heating &amp; Cooling', 'تسخين وتبريد<br>ذكي للمياه'), b: tr('Built to Last', 'مصمم ليدوم'), alt: tr('Water heater, chiller and pump units on a display platform', 'وحدات سخان ومبرد ومضخة على منصة عرض') },
  ];
  const SLIDE_MS = 4500;
  const jxHero = `<section class="jx-hero" data-jx-slider data-ms="${SLIDE_MS}" style="--jx-ms:${SLIDE_MS}ms" aria-roledescription="carousel" aria-label="${tr('Highlights', 'أبرز الحلول')}">
  <div class="jx-hero-bg" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="jx-hero-stage"><div class="jx-stage-in" ${reveal('right')}>
    <span class="jx-floor" aria-hidden="true"></span>
    ${slides.map((s, i) => `<div class="jx-hero-art${i === 0 ? ' is-on' : ''}" data-jx-i="${i}"><img src="${IMG}${s.img}.webp" alt="${esc(s.alt)}" width="1500" height="1000" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></div>`).join('')}
  </div></div>
  <div class="container-site jx-hero-in">
    <div class="jx-hero-copy" ${reveal('left')}>
      <div class="jx-hero-texts">${slides.map((s, i) => `<div class="jx-hero-text${i === 0 ? ' is-on' : ''}" data-jx-i="${i}" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${slides.length}" ${i ? 'aria-hidden="true"' : ''}>
        <${i === 0 ? 'h1' : 'p'} class="jx-hero-h">${s.a}<span>${s.b}</span></${i === 0 ? 'h1' : 'p'}>
      </div>`).join('')}</div>
      <a href="${href('services/')}" class="jx-btn jx-hero-btn">${tr('Explore Services', 'استكشف خدماتنا')} ${jxGo}</a>
    </div>
    <div class="jx-ctrl" ${reveal('up', 200)}>
      <div class="jx-bars" role="tablist" aria-label="${tr('Choose slide', 'اختر الشريحة')}">${slides.map((_, i) => `<button type="button" role="tab" class="${i === 0 ? 'is-on' : ''}" data-jx-dot="${i}" aria-label="${tr('Slide', 'شريحة')} ${i + 1}" aria-selected="${i === 0}"><i></i></button>`).join('')}</div>
      <button type="button" class="jx-arw" data-jx-next aria-label="${tr('Next slide', 'الشريحة التالية')}">${icon('chevron', 'h-3.5 w-3.5 -rotate-90 rtl:rotate-90', 2.6)}</button>
    </div>
  </div>
</section>`;

  const jxProducts = `<section class="jx-sec" id="services">
  <div class="container-site">
    <div class="jx-row" ${reveal('up')}>${jxHead(tr('Our', ''), tr('Services', 'خدماتنا'), tr('Expert Installation &amp; Maintenance', 'تركيب وصيانة باحترافية'))}<a href="${href('services/')}" class="jx-pill">${tr('View All', 'عرض الكل')} ${arrow('h-4 w-4')}</a></div>
    <div class="jx-car" data-jx-car>
      <button type="button" class="jx-arrow jx-prev" data-jx-car-prev aria-label="${tr('Previous service', 'الخدمة السابقة')}">${icon('chevron', 'h-4 w-4 rotate-90 rtl:-rotate-90', 2.6)}</button>
      <div class="jx-track" data-jx-track>${prodOrder.map((s, i) => `<a href="${href('services/' + s.slug + '/')}" class="jx-card${i === 1 ? ' is-center' : ''}" data-jx-card>
        <span class="jx-card-img"><img src="${IMG}${prodImg[s.slug]}.webp" alt="${tr('3D render', 'تصميم ثلاثي الأبعاد')}: ${esc(t(s.menu))}" width="900" height="900" ${i < 3 ? 'fetchpriority="' + (i ? 'auto' : 'high') + '"' : 'loading="lazy"'} decoding="async"></span>
        <span class="jx-card-foot"><span class="jx-card-t">${esc(t(s.title))}</span>${jxGo}</span>
      </a>`).join('')}</div>
      <button type="button" class="jx-arrow jx-nxt" data-jx-car-next aria-label="${tr('Next service', 'الخدمة التالية')}">${icon('chevron', 'h-4 w-4 -rotate-90 rtl:rotate-90', 2.6)}</button>
    </div>
  </div>
</section>`;

  // Signature services — luxury bento of all six services
  const bento = [
    ['central-water-heaters', 'svc-heater-v2'],
    ['water-cooling-system', 'svc-chiller-v2'],
    ['epoxy-zigzag-flooring', 'svc-epoxy-v2'],
    ['interior-decoration', 'svc-interior-v2'],
    ['automatic-water-pump-system', 'svc-pump-v2'],
    ['building-maintenance', 'svc-maint-v2'],
  ].map(([slug, img]) => ({ s: C.services.find((x) => x.slug === slug), img }));
  const jxBento = `<section class="jx-sec jx-bento-sec">
  <div class="container-site">
    <div class="jx-row" ${reveal('up')}>${jxHead(tr('Signature', 'خدماتنا'), tr('Services', 'المميزة'))}<a href="${href('services/')}" class="jx-pill">${tr('All Services', 'كل الخدمات')} ${arrow('h-4 w-4')}</a></div>
    <div class="jx-bento">${bento.map(({ s, img }, i) => `<a href="${href('services/' + s.slug + '/')}" class="jx-bt jx-bt-${i + 1}" ${reveal(i % 2 ? 'right' : 'left', (i % 3) * 90)}>
      <span class="jx-bt-art"><img src="${IMG}${img}.webp" alt="${esc(t(s.title))}" width="1500" height="1000" loading="lazy" decoding="async"></span>
      <span class="jx-bt-foot"><span class="jx-bt-n">0${i + 1}</span><span class="jx-bt-t">${esc(t(s.title))}</span>${jxGo}</span>
    </a>`).join('')}</div>
  </div>
</section>`;

  // Water comfort — 3 systems, live Three.js villa stage (like the "3 simple steps" scene)
  const tick = `<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;
  const wc = [
    { ic: 'flame', img: 'svc-heater-v2', slug: 'central-water-heaters', t: tr('Central Water Heaters', 'سخانات المياه المركزية'), d: tr('Hot water in every tap, instantly.', 'مياه ساخنة في كل حنفية فوراً.'), val: 60, unit: '°C', lab: tr('Hot water', 'مياه ساخنة') },
    { ic: 'snow', img: 'svc-chiller-v2', slug: 'water-cooling-system', t: tr('Water Tank Chillers', 'مبردات خزانات المياه'), d: tr('Cool water even in peak summer.', 'مياه باردة حتى في ذروة الصيف.'), val: 22, unit: '°C', lab: tr('Tank water', 'مياه الخزان') },
    { ic: 'pump', img: 'svc-pump-v2', slug: 'automatic-water-pump-system', t: tr('Automatic Pump Systems', 'أنظمة المضخات الأوتوماتيكية'), d: tr('Steady pressure on every floor.', 'ضغط ثابت في كل طابق.'), val: 3.5, unit: ' bar', lab: tr('Pressure', 'الضغط') },
  ];
  const jxLux = `<section class="jx-wc-sec" data-wc-pin>
 <div class="jx-wc-sticky">
  <div class="container-site jx-wc" data-wc>
    <div class="jx-wc-copy">
      ${jxHead(tr('Water Comfort', 'أنظمة'), tr('Systems', 'راحة المياه'))}
      <div class="jx-wc-tabs" role="tablist" aria-label="${tr('Water systems', 'أنظمة المياه')}">${wc.map((w, i) => `<button type="button" role="tab" class="jx-wc-tab${i === 0 ? ' is-on' : ''}" data-wc-tab="${i}" data-val="${w.val}" data-unit="${w.unit}" data-label="${esc(w.lab)}" data-href="${href('services/' + w.slug + '/')}" aria-selected="${i === 0}">
        <span class="jx-wc-ic"><span class="jx-wc-n">${icon(w.ic, 'h-5 w-5', 1.9)}</span><span class="jx-wc-k">${tick}</span></span><span class="jx-wc-tx"><b>${w.t}</b></span>
      </button>`).join('')}</div>
      <div class="jx-wc-act"><a href="${href('contact/')}" class="jx-btn">${tr('Book a Free Site Visit', 'احجز زيارة مجانية')} ${jxGo}</a><a href="${href('services/' + wc[0].slug + '/')}" class="jx-pill" data-wc-more>${tr('Learn More', 'اعرف المزيد')}<span class="sr-only">${tr(' about this water system', ' عن هذا النظام')}</span> ${arrow('h-4 w-4')}</a></div>
    </div>
    <div class="jx-wc-wrap">
      <div class="jx-wc-stage" data-w3d>
        <canvas aria-hidden="true"></canvas>
        ${wc.map((w, i) => `<img class="jx-wc-img${i === 0 ? ' is-on' : ''}" data-wc-i="${i}" src="${IMG}${w.img}.webp" alt="${esc(w.t)}" width="1500" height="1000" loading="lazy" decoding="async">`).join('')}
        <div class="jx-wc-chip" aria-live="polite"><span class="jx-wc-chip-ic">${icon('drop', 'h-4 w-4', 2.2)}</span><span><small data-wc-lab>${wc[0].lab}</small><b><span data-wc-val>${wc[0].val}</span><em data-wc-unit>${wc[0].unit}</em></b></span></div>
      </div>
    </div>
  </div>
 </div>
</section>`;

  const why = [['shield', tr('Reliable Quality', 'جودة موثوقة')], ['gear', tr('Advanced Technology', 'تقنية متقدمة')], ['leaf', tr('Energy Efficient', 'موفرة للطاقة')], ['hands', tr('Dedicated Support', 'دعم متواصل')]];
  const jxWhy = `<section class="jx-sec jx-why">
  <div class="container-site jx-split">
    <div class="jx-art jx-float" ${reveal('left')}><img src="${IMG}villa.webp" alt="${tr('Modern villa fitted out by Juri Star Trading', 'فيلا حديثة من تنفيذ جوري ستار للتجارة')}" width="1400" height="933" loading="lazy" decoding="async"></div>
    <div ${reveal('right')}>
      ${jxHead(tr('Why Choose', 'لماذا تختار'), tr('Juri Star', 'جوري ستار'))}
      <ul class="jx-why-grid">${why.map(([ic, label], i) => `<li ${reveal('up', i * 80)}><span class="jx-why-ic">${jxSvg(jxIcons[ic])}</span><span>${label}</span></li>`).join('')}</ul>
    </div>
  </div>
</section>`;

  const jxSolutions = `<section class="jx-sec jx-sol">
  <div class="container-site jx-split jx-split-l">
    <div class="jx-art jx-float jx-float-2" ${reveal('left')}><img src="${IMG}platform-v2.webp" alt="${tr('Smart water heater, chiller and pump units with app control', 'سخان ومبرد ومضخة ذكية مع تحكم عبر التطبيق')}" width="1400" height="933" loading="lazy" decoding="async"></div>
    <div ${reveal('right')}>
      ${jxHead(tr('Complete', 'حلول'), tr('Solutions', 'متكاملة'), tr('From concept to completion', 'من الفكرة حتى التسليم'))}
      <p class="jx-sol-p">${tr('One team for your whole villa or building — central water heaters, tank chillers, booster pumps, epoxy and PVC flooring, interior decoration and maintenance. We visit your site, recommend the right system, supply genuine products and install everything with clean, tested workmanship.', 'فريق واحد لفيلتك أو مبناك بالكامل — سخانات مياه مركزية، مبردات خزانات، مضخات ضغط، أرضيات إيبوكسي و PVC، ديكور داخلي وصيانة. نزور موقعك، ونوصي بالنظام المناسب، ونوفر منتجات أصلية، ونركب كل شيء بعمل نظيف ومُختبر.')}</p>
      <p class="jx-sol-p">${tr('After handover we stay with you: warranty support, scheduled servicing and fast response across Doha and all of Qatar.', 'وبعد التسليم نبقى معك: دعم الضمان، صيانة دورية واستجابة سريعة في الدوحة وجميع أنحاء قطر.')}</p>
      <a href="${href('services/')}" class="jx-btn">${tr('Discover More', 'اكتشف المزيد')} ${arrow('h-4 w-4')}</a>
    </div>
  </div>
</section>`;

  const projects = [['home/insp-lobby', tr('Villa reception lobby', 'ردهة استقبال فيلا')], ['home/insp-bath', tr('Spa bathroom', 'حمام بطابع سبا')], ['home/insp-pool', tr('Indoor pool lounge', 'صالة مسبح داخلي')], ['home/insp-living', tr('Modern majlis', 'مجلس عصري')]];
  const jxProjects = `<section class="jx-sec">
  <div class="container-site">
    <div class="jx-row" ${reveal('up')}>${jxHead(tr('Design', 'أفكار'), tr('Inspiration', 'تصميم ملهمة'))}<a href="${href('projects/')}" class="jx-pill">${tr('See Our Real Projects', 'شاهد مشاريعنا الفعلية')} ${arrow('h-4 w-4')}</a></div>
    <div class="jx-proj">${projects.map(([img, label], i) => `<a href="${href('projects/')}" class="jx-proj-i" ${reveal('up', i * 80)}><img src="/assets/img/${img}.webp" alt="${tr('Design inspiration', 'فكرة تصميم')}: ${label}" width="1200" height="900" loading="lazy" decoding="async"><span>${label}</span></a>`).join('')}</div>
  </div>
</section>`;

  const jxCta = `<section class="jx-sec jx-cta-sec">
  <div class="container-site">
    <div class="jx-cta" ${reveal('up')}>
      <div class="jx-cta-copy">
        <h2 class="jx-h">${tr('Let’s Build Something Great', 'لنبنِ شيئاً رائعاً معاً')}</h2>
        <p class="jx-sub">${tr('Partner with us for reliable &amp; innovative solutions.', 'شاركنا لحلول موثوقة ومبتكرة.')}</p>
        <a href="${href('contact/')}" class="jx-btn">${tr('Contact Us', 'اتصل بنا')} ${arrow('h-4 w-4')}</a>
      </div>
      <div class="jx-cta-art" aria-hidden="true"><img src="${IMG}cta-tile.webp" alt="" width="900" height="900" loading="lazy" decoding="async"><img src="/assets/img/logo-mark.svg" alt="" class="jx-cta-logo" width="60" height="48"></div>
    </div>
  </div>
</section>`;
  const body = `${jxHero}
${jxProducts}
${jxBento}
${jxWhy}
${jxLux}
${jxSolutions}
${jxProjects}
${jxCta}`;
  return layout(page, {
    title: tr('Juri Star Trading — Central Water Heaters, Tank Chillers & Epoxy Flooring in Qatar', 'جوري ستار للتجارة — سخانات مركزية ومبردات خزانات وأرضيات إيبوكسي في قطر'),
    description: tr('Central water heaters with pump & filter, water tank chillers, zigzag/3D/metallic epoxy, PVC barkia flooring and interior decoration in Doha, Qatar. Free site visit — call or WhatsApp.', 'سخانات مياه مركزية مع المضخة والفلتر، مبردات خزانات، إيبوكسي زجزاج وثلاثي الأبعاد ومعدني، باركيه PVC وديكور داخلي في الدوحة، قطر. زيارة مجانية — اتصل أو واتساب.'),
  }, body);
}

function servicesPage() {
  const page = { key: 'services', path: 'services/', nav: 'services' };
  const body = `${pageHero({ chip: tr('What we do', 'ماذا نقدم'), title: tr('Our <span class="text-grad">services</span>', '<span class="text-grad">خدماتنا</span>'), text: tr('Supply and installation by one team, with a free site visit and a written quote for every job.', 'توريد وتركيب بواسطة فريق واحد، مع زيارة موقع مجانية وعرض سعر مكتوب لكل عمل.'), crumbs: [[tr('Services', 'الخدمات')]] })}
<section class="sec"><div class="container-site grid gap-4 md:grid-cols-2 lg:grid-cols-6">${C.services.map((s, i) => svc3dCard(s, i)).join('')}
  <a href="${href('contact/')}" class="card flex flex-col justify-between gap-5 overflow-hidden p-6 sm:p-8 md:col-span-2 lg:col-span-6 lg:flex-row lg:items-center" ${reveal('up', 200)}>
    <span class="ico">${icon('file')}</span>
    <div><h3 class="text-2xl font-bold">${tr('Not sure what you need?', 'لست متأكداً مما تحتاجه؟')}</h3></div>
    <span class="btn btn-primary self-start lg:self-auto">${tr('Book a site visit', 'احجز زيارة')} ${arrow()}</span>
  </a>
</div></section>`;
  return layout(page, { title: tr('Services — Water Heaters, Chillers, Epoxy, PVC Flooring & Interiors', 'الخدمات — سخانات، مبردات، إيبوكسي، أرضيات PVC وديكور'), description: tr('Central water heaters, water tank chillers, epoxy flooring, PVC barkia flooring and interior decoration in Qatar.', 'سخانات مياه مركزية، مبردات خزانات، أرضيات إيبوكسي، باركيه PVC وديكور داخلي في قطر.') }, body);
}

function servicePage(s) {
  const W3 = { 'central-water-heaters': 0, 'water-cooling-system': 1, 'automatic-water-pump-system': 2 };
  const S3 = { 'epoxy-zigzag-flooring': 'epoxy', 'interior-decoration': 'interior', 'building-maintenance': 'maint' };
  const page = { key: 'service', path: `services/${s.slug}/`, nav: 'services', water: s.slug in W3, s3d: S3[s.slug] };
  const D = SVD[s.slug];
  const topic = t(s.title);
  const ask = (what) => waLink(tr(`Hello Juri Star Trading, I would like to know more about ${what} (${s.title[0]}).`, `مرحباً جوري ستار للتجارة، أريد معرفة المزيد عن ${what} (${s.title[1]}).`));
  const V = (v) => (Array.isArray(v) ? t(v) : v);
  const W3D = { 'central-water-heaters': 0, 'water-cooling-system': 1, 'automatic-water-pump-system': 2 }[s.slug];
  const water = W3D !== undefined;
  const flow = `<ol class="sv-flow" aria-hidden="true">${(s.steps || []).map((st, i) => `<li><i>${i + 1}</i>${esc(t(st.t))}</li>`).join('')}</ol>`;
  const heroArt = water
    ? `<div class="sv-hero-3d" data-wc data-wc-fixed="${W3D}" data-hero><div class="jx-wc-stage" data-w3d>
        <canvas aria-hidden="true"></canvas>
        <img class="jx-wc-img is-on" src="${s.img}" alt="${esc(t(s.title))}" width="1500" height="1000" decoding="async">
        <div class="jx-wc-chip"><span class="jx-wc-chip-ic">${icon('drop', 'h-4 w-4', 2.2)}</span><span><small>${esc(t(D.ba.after.slice(1)))}</small><b>${esc(V(D.ba.after[0]))}</b></span></div>
      </div></div>`
    : `<div class="sv-hero-3d" data-hero><div class="jx-wc-stage sv-s3d" data-s3d="${page.s3d}">
        <canvas aria-hidden="true"></canvas>
        <img class="jx-wc-img is-on" src="${s.img}" alt="${esc(t(s.title))}" width="1500" height="1000" decoding="async">
        ${flow}
      </div></div>`;
  const LVK = { 'central-water-heaters': 'size', 'water-cooling-system': 'temp', 'epoxy-zigzag-flooring': 'finish', 'interior-decoration': 'style', 'automatic-water-pump-system': 'press', 'building-maintenance': 'plan' }[s.slug];
  const MON = L === 'ar' ? ['ينا', 'فبر', 'مار', 'أبر', 'ماي', 'يون', 'يول', 'أغس', 'سبت', 'أكت', 'نوف', 'ديس'] : ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const lvVis = () => ({
    size: `<div class="lvv-size"><div class="lvv-cyl"><i></i></div><div class="lvv-baths">${Array.from({ length: 10 }, () => `<span>${icon('drop', 'h-4 w-4', 2)}</span>`).join('')}</div></div>`,
    temp: `<div class="lvv-temp"><div class="lvv-tank"><i></i><em>❄</em><em>❄</em><em>❄</em></div><div class="lvv-thermo"><i></i></div></div>`,
    finish: `<div class="lvv-fin"><div class="lvv-floor"><i class="lvv-shine"></i><i class="lvv-flakes"></i></div></div>`,
    style: `<div class="lvv-style"><svg viewBox="0 0 320 200"><rect x="0" y="0" width="320" height="140" class="w"/><rect x="0" y="140" width="320" height="60" class="f"/><rect x="0" y="0" width="320" height="22" class="c"/><rect x="0" y="22" width="320" height="4" class="l"/><rect x="190" y="40" width="96" height="90" rx="4" class="a"/><rect x="40" y="100" width="130" height="34" rx="12" class="s"/><rect x="34" y="88" width="142" height="22" rx="10" class="s"/><circle cx="105" cy="45" r="10" class="l"/></svg><div class="lvv-pal"><i></i><i></i><i></i><i></i></div></div>`,
    press: `<div class="lvv-press"><div class="lvv-bld">${[4, 3, 2, 1].map((n) => `<span data-f="${n}"><b>${n}</b><i></i></span>`).join('')}</div><div class="lvv-riser"><i></i></div></div>`,
    plan: `<div class="lvv-plan">${MON.map((m) => `<span><i></i><b>${m}</b></span>`).join('')}</div>`,
  })[LVK];
  const N = (i, n) => `${String(i + 1).padStart(2, '0')}<small>/${String(n).padStart(2, '0')}</small>`;
  const body = `${pageHero({
    title: esc(t(s.title)),
    crumbs: [[tr('Services', 'الخدمات'), href('services/')], [esc(t(s.title))]],
    actions: `<p class="sv-tag">${esc(t(D.h1))}</p>
      <div class="sv-cta"><a href="${waHello(topic)}" target="_blank" rel="noopener" class="jx-btn" data-track="whatsapp">${waIcon('h-5 w-5')} ${tr('Ask on WhatsApp', 'اسأل عبر واتساب')}</a>
</div>`,
    aside: heroArt,
  })}

<section class="sec">
  <div class="container-site">
    <div class="sv-ba" ${reveal('up')}>
      <div class="sv-ba-c sv-ba-before"><b>${esc(V(D.ba.before[0]))}</b><span>${esc(t(D.ba.before.slice(1)))}</span></div>
      <span class="sv-ba-arrow" aria-hidden="true">${arrow('h-5 w-5')}</span>
      <div class="sv-ba-c sv-ba-after"><b>${esc(V(D.ba.after[0]))}</b><span>${esc(t(D.ba.after.slice(1)))}</span></div>
      <div class="sv-ba-stat"><b>${esc(V(D.ba.stat[0]))}</b><span>${esc(t(D.ba.stat.slice(1)))}</span></div>
    </div>
  </div>
</section>

<section class="sec">
  <div class="container-site">
    ${abHead(tr('Every option,', 'كل الخيارات'), tr('step by step', 'خطوة بخطوة'))}
    <div class="sv-opts">${D.opts.map(([ic, ti, d], i) => `<article class="sv-opt" ${reveal('up', (i % 3) * 90)}>
      <div class="sv-opt-top"><span class="sv-opt-ic">${icon(ic, 'h-5 w-5', 1.8)}</span></div>
      <h3>${esc(t(ti))}</h3>
      <p>${esc(t(d))}</p>
      <a href="${ask(ti[0])}" target="_blank" rel="noopener" class="sv-opt-a" data-track="whatsapp">${tr('Ask about this', 'اسأل عن هذا')} ${arrow('h-3.5 w-3.5')}</a>
    </article>`).join('')}</div>
  </div>
</section>

<section class="sec">
  <div class="container-site">
    <h2 class="jx-h" ${reveal('up')}>${esc(t(D.scaleT))}</h2>
    <div class="sv-lv" data-svlv ${reveal('up', 120)}>
      <div class="sv-lv-tabs" role="tablist">${D.scale.map(([v, l, d], i) => `<button type="button" role="tab" aria-selected="${i === 2}" class="${i === 2 ? 'is-on' : ''}" data-lv="${i}" data-k="${((i + 1) / D.scale.length).toFixed(2)}" data-l="${esc(t(l))}" data-d="${esc(t(d))}">${esc(V(v))}</button>`).join('')}</div>
      <div class="sv-lv-stage" data-kind="${LVK}" data-i="2" style="--k:.5">
        <div class="sv-lv-vis" aria-hidden="true">${lvVis()}</div>
        <div class="sv-lv-info"><b data-lv-v>${esc(V(D.scale[2][0]))}</b><span data-lv-l>${esc(t(D.scale[2][1]))}</span><small data-lv-d>${esc(t(D.scale[2][2]))}</small></div>
      </div>
    </div>
  </div>
</section>

<section class="sec">
  <div class="container-site">
    ${abHead(tr('What to', 'ما يجب'), tr('know', 'معرفته'))}
    <div class="sv-know" data-svk>
      <div class="sv-know-tabs" role="tablist" aria-label="${esc(t(s.title))}">${D.know.map(([, h], i) => `<button type="button" role="tab" id="svk-t${i}" aria-controls="svk-p${i}" aria-selected="${i === 0}" class="${i === 0 ? 'is-on' : ''}" data-svk-tab="${i}"><i>0${i + 1}</i><span>${esc(t(h))}</span></button>`).join('')}</div>
      ${D.know.map(([b, h, ps], i) => `<article class="sv-know-p" role="tabpanel" id="svk-p${i}" aria-labelledby="svk-t${i}" ${i ? 'hidden' : ''} data-svk-panel="${i}">
        <span class="sv-badge">${esc(t(b))}</span>
        <h3>${esc(t(h))}</h3>
        <p>${esc(t(ps[0]))}</p>
        <a href="${ask(h[0])}" target="_blank" rel="noopener" class="jx-pill" data-track="whatsapp">${waIcon('h-4 w-4')} ${tr('Ask about this', 'اسأل عن هذا')}</a>
      </article>`).join('')}
    </div>
  </div>
</section>

<section class="sec">
  <div class="container-site">
    <div class="sv-talk" ${reveal('up')}>
      <h2 class="jx-h">${tr('Let’s talk', 'لنتحدث')}</h2>
      <div class="sv-cta"><a href="${waHello(topic)}" target="_blank" rel="noopener" class="jx-btn" data-track="whatsapp">${waIcon('h-5 w-5')} WhatsApp</a><a href="${href('contact/?service=' + s.slug)}" class="jx-pill">${tr('Contact form', 'نموذج التواصل')} ${arrow('h-4 w-4')}</a></div>
    </div>
  </div>
</section>`;

  return layout(page, {
    title: tr(`${s.title[0]} in Qatar — How It Works & Options`, `${s.title[1]} في قطر — كيف يعمل والخيارات`),
    description: t(s.summary),
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'Service', name: t(s.title), description: t(s.summary), areaServed: 'Qatar', serviceType: t(s.menu), provider: { '@type': 'HomeAndConstructionBusiness', name: t(C.site.legal), telephone: C.site.phoneHref },
        hasOfferCatalog: { '@type': 'OfferCatalog', name: t(s.title), itemListElement: D.opts.map(([, ti, d]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: t(ti), description: t(d) } })) } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: tr('Home', 'الرئيسية'), item: C.site.domain + href() },
        { '@type': 'ListItem', position: 2, name: tr('Services', 'الخدمات'), item: C.site.domain + href('services/') },
        { '@type': 'ListItem', position: 3, name: t(s.title), item: C.site.domain + href('services/' + s.slug + '/') } ] },
    ],
  }, body);
}

function datasheetPage(s) {
  const page = { key: 'datasheet', path: `services/${s.slug}/datasheet/`, nav: 'services', noCta: true };
  const body = `<section class="sec"><div class="container-site max-w-4xl">
  <div class="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-tint p-4">
    <p class="text-sm font-semibold text-brand-700">${tr('Use “Save as PDF” in the print dialog to download this data sheet.', 'اختر "حفظ كملف PDF" من نافذة الطباعة لتنزيل ملف المواصفات.')}</p>
    <button type="button" class="btn btn-primary btn-sm" data-print>${tr('Print / Save PDF', 'طباعة / حفظ PDF')} ${icon('printer', 'h-4 w-4')}</button>
  </div>
  <article class="card p-8 sm:p-12">
    <header class="flex flex-wrap items-start justify-between gap-6 border-b-4 border-brand-500 pb-6">
      <div class="flex items-center gap-3"><img src="/assets/img/logo-mark.svg" alt="" class="h-14"><div><p class="text-lg font-bold">${esc(t(C.site.legal))}</p><p class="text-sm text-muted">${tr('Product &amp; service data sheet', 'ملف مواصفات المنتج والخدمة')}</p></div></div>
      <div class="text-sm text-muted text-end"><p dir="ltr">${C.site.phone}</p><p>${C.site.email}</p><p>juristartrading.com</p></div>
    </header>
    <h1 class="mt-8 text-3xl font-bold">${esc(t(s.title))}</h1>
    <p class="mt-2 text-lg text-muted">${esc(t(s.summary))}</p>
    <h2 class="mt-10 text-xl font-bold">${tr('Specifications', 'المواصفات')}</h2>
    <div class="mt-4">${specTable(s.specs)}</div>
    ${s.package ? `<h2 class="mt-10 text-xl font-bold">${tr('Package contents', 'محتويات الباقة')}</h2><ul class="mt-4 grid gap-3 sm:grid-cols-2">${s.package.map((p) => `<li class="rounded-xl border border-line p-4"><strong>${esc(t(p.t))}</strong><br><span class="text-sm text-muted">${esc(t(p.d))}</span></li>`).join('')}</ul>` : ''}
    <h2 class="mt-10 text-xl font-bold">${tr('Features', 'المميزات')}</h2>
    <ul class="mt-4 grid gap-2 sm:grid-cols-2">${s.features.map((f) => `<li class="flex items-center gap-2">${icon('check', 'h-4 w-4 text-brand-600', 3)} ${esc(t(f))}</li>`).join('')}</ul>
    <h2 class="mt-10 text-xl font-bold">${tr('Options', 'الخيارات')}</h2>
    <ul class="mt-4 grid gap-2">${s.options.map((o) => `<li><strong>${esc(t(o.t))}</strong> — ${esc(t(o.d))}</li>`).join('')}</ul>
    <p class="mt-10 border-t border-line pt-6 text-xs text-muted">${tr('Specifications may vary by model.', 'قد تختلف المواصفات حسب الموديل.')} · ${tr('CR No.', 'س.ت')} ${C.site.cr}</p>
  </article>
</div></section>`;
  return layout(page, { title: `${t(s.title)} — ${tr('Data Sheet', 'ملف المواصفات')}`, description: t(s.summary) }, body);
}

function projectsPage() {
  const page = { key: 'projects', path: 'projects/', nav: 'projects' };
  const body = `<section class="pg-hero">
  <div class="container-site">
    <nav class="ct-crumbs" aria-label="${tr('Breadcrumb', 'مسار التنقل')}"><a href="${href()}">${tr('Home', 'الرئيسية')}</a><span aria-hidden="true">/</span><span aria-current="page">${tr('Projects', 'المشاريع')}</span></nav>
    <h1 class="jx-h pg-title">${tr('Our <span>Projects</span>', '<span>مشاريعنا</span>')}</h1>
  </div>
</section>
<section class="sec pg-sec"><div class="container-site">
  <div class="pg-grid" data-gal>${C.projects.map((p, i) => `<figure class="pg-i pg-i-${i + 1}${(C.projects.length - 7) % 4 === 2 && i >= C.projects.length - 2 ? ' pg-wide' : ''}" ${reveal('up', (i % 4) * 70)}>
    <button type="button" class="pg-btn" data-gal-i="${i}" data-src="${p.img}" data-cap="${esc(t(p.title))}" data-sub="${esc(t(p.place))}" aria-label="${tr('View larger', 'عرض أكبر')}: ${esc(t(p.title))}">
      <img src="${p.img}" alt="${esc(t(p.title))} — ${esc(t(p.place))}" width="1200" height="900" loading="${i < 3 ? 'eager' : 'lazy'}" decoding="async">
      ${p.sample ? `<span class="pg-sample">${tr('Sample', 'نموذج')}</span>` : ''}<span class="pg-zoom" aria-hidden="true">${icon('plus', 'h-5 w-5', 2.4)}</span>
      <figcaption class="pg-cap"><b>${esc(t(p.title))}</b><small>${esc(t(p.place))}</small></figcaption>
    </button>
  </figure>`).join('')}</div>
</div></section>
<div class="pg-lb" data-gal-lb role="dialog" aria-modal="true" aria-label="${tr('Project gallery', 'معرض المشاريع')}" hidden>
  <button type="button" class="pg-lb-x" data-gal-close aria-label="${tr('Close', 'إغلاق')}">${icon('x', 'h-5 w-5', 2.4)}</button>
  <button type="button" class="pg-lb-nav pg-lb-prev" data-gal-prev aria-label="${tr('Previous', 'السابق')}">${icon('chevron', 'h-5 w-5 rotate-90 rtl:-rotate-90', 2.4)}</button>
  <figure class="pg-lb-fig"><img src="" alt="" data-gal-img><figcaption><b data-gal-cap></b><small data-gal-sub></small><span class="pg-lb-n" data-gal-n></span></figcaption></figure>
  <button type="button" class="pg-lb-nav pg-lb-next" data-gal-next aria-label="${tr('Next', 'التالي')}">${icon('chevron', 'h-5 w-5 -rotate-90 rtl:rotate-90', 2.4)}</button>
</div>`;
  return layout(page, { title: tr('Projects Gallery — Epoxy, Heaters, Chillers & Interiors in Qatar', 'معرض المشاريع — إيبوكسي، سخانات، مبردات وديكور في قطر'), description: tr('See our central water heater, tank chiller, epoxy, PVC flooring and interior decoration projects in Qatar.', 'شاهد مشاريعنا في السخانات المركزية ومبردات الخزانات والإيبوكسي وأرضيات PVC والديكور الداخلي في قطر.') }, body);
}

function shopPage() {
  const page = { key: 'shop', path: 'shop/', nav: 'shop' };
  const body = `${pageHero({ chip: tr('Trading shop', 'المحل التجاري'), title: tr('Products &amp; <span class="text-grad">materials</span>', 'المنتجات <span class="text-grad">والمواد</span>'), text: tr('Heaters, pumps, chillers, epoxy, PVC flooring, pipes, paints and tools. Enquire on WhatsApp for stock and availability.', 'سخانات ومضخات ومبردات وإيبوكسي وأرضيات PVC وأنابيب ودهانات وعدد. استفسر عبر واتساب عن التوفر.'), crumbs: [[tr('Shop', 'المتجر')]] })}
<section class="sec"><div class="container-site" data-filter-scope>
  <h2 class="sr-only">${tr('All products', 'جميع المنتجات')}</h2>
  <div class="flex flex-col-reverse gap-4">
    <div class="flex flex-wrap gap-2">
      <button type="button" class="pill active" data-filter="all">${tr('All', 'الكل')}</button>
      ${C.categories.map((c) => `<button type="button" class="pill" data-filter="${c.key}">${esc(t(c.t))}</button>`).join('')}
    </div>
    <label class="relative block sm:w-72 sm:self-end"><span class="sr-only">${tr('Search products', 'ابحث عن منتج')}</span><span class="pointer-events-none absolute inset-y-0 start-4 grid place-items-center text-muted">${icon('search', 'h-4 w-4')}</span><input type="search" class="input !rounded-full !ps-11" placeholder="${tr('Search products…', 'ابحث عن منتج…')}" data-search-input></label>
  </div>
  <div class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">${C.products.map(productCard).join('')}</div>
  <p class="mt-10 hidden text-center text-muted" data-filter-empty>${tr('No products found. Ask us on WhatsApp — we probably have it.', 'لم يتم العثور على منتجات. اسألنا عبر واتساب — غالباً متوفر لدينا.')}</p>
</div></section>`;
  return layout(page, { title: tr('Shop — Water Heaters, Pumps, Epoxy, PVC Flooring & Building Materials', 'المتجر — سخانات، مضخات، إيبوكسي، أرضيات PVC ومواد بناء'), description: tr('Buy central water heaters, circulation pumps, tank chillers, epoxy kits, PVC barkia, pipes, paints and tools in Doha, Qatar.', 'اشترِ سخانات مركزية ومضخات تدوير ومبردات خزانات وأطقم إيبوكسي وباركيه PVC وأنابيب ودهانات وعدد في الدوحة، قطر.') }, body);
}

function productPage(p) {
  const page = { key: 'product', path: `shop/${p.slug}/`, nav: 'shop' };
  const c = cat(p.cat);
  const s = c.service && svc(c.service);
  const related = C.products.filter((x) => x.cat === p.cat && x !== p).slice(0, 4);
  const body = `<section class="sec"><div class="container-site">
  <nav class="mb-8 flex flex-wrap items-center gap-2 text-sm text-muted"><a href="${href()}">${tr('Home', 'الرئيسية')}</a><span class="opacity-40">/</span><a href="${href('shop/')}">${tr('Shop', 'المتجر')}</a><span class="opacity-40">/</span><span class="font-semibold text-ink">${esc(t(p.name))}</span></nav>
  <div class="grid gap-10 lg:grid-cols-2">
    <div class="r3d-stage" ${reveal('left')}>${media({ img: p.img, ph: p.ph, ic: p.icon, alt: t(p.name), cls: 'r3d jx-float aspect-square' })}</div>
    <div ${reveal('right')}>
      <span class="chip-dot">${esc(t(c.t))}</span>
      <h1 class="mt-4 text-3xl font-bold sm:text-4xl">${esc(t(p.name))}</h1>
      <p class="lead-text mt-4">${esc(t(p.excerpt))}</p>
      <div class="mt-6 flex flex-wrap gap-3">
        <a href="${waLink(tr(`Hello, I am interested in: ${p.name[0]}`, `مرحباً، أنا مهتم بـ: ${p.name[1]}`))}" target="_blank" rel="noopener" class="btn btn-wa" data-track="whatsapp">${waIcon()} ${tr('Enquire on WhatsApp', 'استفسر عبر واتساب')}</a>
        <a href="tel:${C.site.phoneHref}" class="btn btn-outline" data-track="call">${icon('phone', 'h-5 w-5')} ${tr('Call', 'اتصل')}</a>
      </div>
      <h2 class="mt-10 text-lg font-bold">${tr('Specifications', 'المواصفات')}</h2>
      <div class="mt-4">${specTable(p.specs)}</div>
      ${s ? `<a href="${href('services/' + s.slug + '/')}" class="card card-hover mt-6 flex items-center gap-4 p-4"><span class="ico">${icon(s.icon)}</span><span><span class="block text-xs font-bold uppercase tracking-wider text-muted">${tr('Need installation?', 'تحتاج تركيب؟')}</span><span class="block font-bold">${esc(t(s.title))}</span></span>${arrow('ms-auto h-5 w-5 text-brand-600')}</a>` : ''}
    </div>
  </div>
</div></section>
${related.length ? `<section class="sec"><div class="container-site"><h2 class="h-section">${tr('Related products', 'منتجات ذات صلة')}</h2><div class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">${related.map(productCard).join('')}</div></div></section>` : ''}`;
  return layout(page, {
    title: tr(`${p.name[0]} — Buy in Qatar`, `${p.name[1]} — للبيع في قطر`),
    description: t(p.excerpt),
    jsonld: { '@context': 'https://schema.org', '@type': 'Product', name: t(p.name), description: t(p.excerpt), brand: t(C.site.name), ...(p.price ? { offers: { '@type': 'Offer', priceCurrency: 'QAR', price: p.price, availability: 'https://schema.org/InStock' } } : {}) },
  }, body);
}

function aboutPage() {
  const page = { key: 'about', path: 'about/', nav: 'about' };
  const body = `${pageHero({ chip: tr('About us', 'من نحن'), title: tr('Trading, contracting &amp; <span class="text-grad">hospitality</span> in Qatar', 'التجارة والمقاولات <span class="text-grad">والضيافة</span> في قطر'), text: tr('Juri Star Trading combines a well-stocked trading shop with an experienced installation team — so homes and businesses get materials and workmanship from one place.', 'تجمع جوري ستار للتجارة بين محل تجاري متكامل وفريق تركيب ذي خبرة — ليحصل المنازل والشركات على المواد والتنفيذ من مكان واحد.'), crumbs: [[tr('About', 'من نحن')]] })}
<section class="sec"><div class="container-site grid items-center gap-12 lg:grid-cols-2">
  <div class="r3d-stage" ${reveal('left')}><img src="/assets/img/home/hero-2b.webp" alt="${tr('Villa fit-out by Juri Star', 'تجهيز فيلا من جوري ستار')}" width="1500" height="1000" class="r3d jx-float" loading="lazy"></div>
  <div ${reveal('right')}>
    <span class="eyebrow">${tr('Our story', 'قصتنا')}</span>
    <h2 class="h-section mt-4">${tr('Materials and installation, <span class="text-grad">under one roof</span>', 'المواد والتركيب <span class="text-grad">تحت سقف واحد</span>')}</h2>
    <div class="prose-site mt-6">
      <p>${tr('From our shop in Qatar we supply pipes and fittings, pumps, water heaters, paints, tools and building materials to contractors and homeowners every day.', 'من محلنا في قطر نورد يومياً الأنابيب والتوصيلات والمضخات وسخانات المياه والدهانات والعدد ومواد البناء للمقاولين وأصحاب المنازل.')}</p>
      <p>${tr('Our contracting team turns those materials into finished work: central hot water systems, water tank chillers, decorative epoxy floors, PVC barkia flooring and complete interior decoration.', 'ويحوّل فريق المقاولات لدينا هذه المواد إلى أعمال منجزة: أنظمة مياه ساخنة مركزية، مبردات خزانات، أرضيات إيبوكسي ديكورية، باركيه PVC وديكور داخلي متكامل.')}</p>
      <p>${tr(`We are a registered Qatari company (CR No. ${C.site.cr}) serving villas, apartments, offices, shops and accommodation across the country.`, `نحن شركة قطرية مسجلة (سجل تجاري رقم ${C.site.cr}) نخدم الفلل والشقق والمكاتب والمحلات والسكن في جميع أنحاء الدولة.`)}</p>
    </div>
  </div>
</div></section>
<section class="sec">
  <div class="container-site">
    ${abHead(tr('Mission &amp;', 'رسالتنا'), tr('Vision', 'ورؤيتنا'))}
    <div class="ab-mv">
      <article class="ab-mv-c" ${reveal('up')}><span class="ab-mv-ic">${abSvg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>')}</span><h3>${tr('Our Mission', 'رسالتنا')}</h3><p>${tr('To give every home and business in Qatar reliable water, flooring and interior solutions — genuine materials from our own shop, installed by our own team, with honest advice and clean, tested work.', 'أن نقدم لكل منزل ومنشأة في قطر حلولاً موثوقة للمياه والأرضيات والديكور — مواد أصلية من محلنا الخاص، يركّبها فريقنا الخاص، مع نصيحة صادقة وعمل نظيف ومُختبر.')}</p></article>
      <article class="ab-mv-c" ${reveal('up', 90)}><span class="ab-mv-ic">${abSvg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>')}</span><h3>${tr('Our Vision', 'رؤيتنا')}</h3><p>${tr('To be the most trusted one-stop trading and contracting partner in Qatar — known for quality products, fast response and long-term care after every project.', 'أن نكون الشريك الأكثر ثقة للتجارة والمقاولات في قطر تحت سقف واحد — معروفين بجودة المنتجات وسرعة الاستجابة والاهتمام طويل الأمد بعد كل مشروع.')}</p></article>
      <article class="ab-mv-c" ${reveal('up', 180)}><span class="ab-mv-ic">${abSvg('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z"/><path d="m8.8 12.2 2.2 2.2 4.3-4.6"/>')}</span><h3>${tr('Our Values', 'قيمنا')}</h3><p>${tr('Quality you can see, clear written quotes, respect for your home and time, and support that continues after handover.', 'جودة واضحة، وعروض مفصلة وواضحة، واحترام لمنزلك ووقتك، ودعم يستمر بعد التسليم.')}</p></article>
    </div>
  </div>
</section>

<section class="sec">
  <div class="container-site ab-shop">
    <figure class="ab-shop-img" ${reveal('left')}><img src="/assets/img/shop-front.jpg" alt="${tr('Juri Star Trading shopfront in Fereej Al Murra, Al Rayyan, Qatar', 'واجهة محل جوري ستار للتجارة في فريج آل مرة، الريان، قطر')}" width="1600" height="900" loading="lazy" decoding="async"><figcaption><span class="ab-dot"></span>${tr('Open Sat – Thu · 7 AM – 9 PM', 'مفتوح السبت – الخميس · 7 ص – 9 م')}</figcaption></figure>
    <div ${reveal('right')}>
      ${abHead(tr('Visit Our', 'زر'), tr('Shop', 'محلنا'))}
      <p class="ab-shop-p">${tr('Pipes and fittings, pumps, water heaters, paints, tools and building materials — in stock at our shop in Fereej Al Murra, Al Rayyan.', 'الأنابيب والتوصيلات والمضخات وسخانات المياه والدهانات والعدد ومواد البناء — متوفرة في محلنا في فريج آل مرة، الريان.')}</p>
      <ul class="ab-chips">${[tr('Pipes &amp; fittings', 'أنابيب وتوصيلات'), tr('Pumps', 'مضخات'), tr('Water heaters', 'سخانات'), tr('Paints', 'دهانات'), tr('Tools', 'عدد'), tr('Building materials', 'مواد بناء')].map((x) => `<li>${x}</li>`).join('')}</ul>
      <div class="ab-shop-act"><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(C.site.mapQuery)}" target="_blank" rel="noopener" class="jx-btn">${tr('Get Directions', 'احصل على الاتجاهات')} ${jxGoS}</a><a href="${href('shop/')}" class="jx-pill">${tr('Browse Products', 'تصفح المنتجات')} ${arrow('h-4 w-4')}</a></div>
    </div>
  </div>
</section>

<section class="sec sec-tint">
  <div class="container-site grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
    <div class="r3d-stage" ${reveal('left')}><img src="/assets/img/home/platform-v2.webp" alt="${tr('Water heater, chiller and pump systems from Juri Star', 'أنظمة سخانات ومبردات ومضخات من جوري ستار')}" width="1400" height="933" class="r3d jx-float jx-float-2" loading="lazy"></div>
    <div>
      ${sectionHead({ eyebrow: tr('Why Juri Star', 'لماذا جوري ستار'), title: tr('Our own shop, <span class="text-grad">our own team</span>', 'محلنا الخاص، <span class="text-grad">وفريقنا الخاص</span>'), text: tr('Materials in stock and one company responsible for the job.', 'المواد متوفرة لدينا وشركة واحدة مسؤولة عن العمل.') })}
      <ul class="mt-8 grid gap-3.5 sm:grid-cols-2">
        ${C.why.map((w, i) => `<li class="step-card" ${reveal('up', i * 70)}><span class="step-ic !h-10 !w-10">${icon(w.icon, 'h-5 w-5')}</span><span class="font-bold text-ink">${esc(t(w.t))}</span></li>`).join('')}
      </ul>
    </div>
  </div>
</section>
<section class="sec"><div class="container-site">
  ${sectionHead({ eyebrow: tr('Areas we serve', 'المناطق التي نخدمها'), title: tr('Across <span class="text-grad">Qatar</span>', 'في جميع أنحاء <span class="text-grad">قطر</span>') })}
  <div class="mt-8 flex flex-wrap gap-3">${C.areas.map((a, i) => `<span class="pill" ${reveal('up', i * 40)}>${icon('pin', 'h-4 w-4 text-signal-500')} ${esc(t(a))}</span>`).join('')}</div>
</div></section>
${processSteps()}`;
  return layout(page, { title: tr('About Juri Star Trading Contracting & Hospitality', 'عن جوري ستار للتجارة والمقاولات والضيافة'), description: tr('Juri Star Trading is a Qatar trading shop and contracting team for water heaters, tank chillers, epoxy, PVC flooring and interior decoration.', 'جوري ستار للتجارة محل تجاري وفريق مقاولات في قطر للسخانات ومبردات الخزانات والإيبوكسي وأرضيات PVC والديكور الداخلي.') }, body);
}

const slugId = (txt, i) => 'h-' + (i + 1) + '-' + String(txt).replace(/<[^>]+>/g, '').toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
const postParts = (p) => {
  const heads = [];
  const html = t(p.body).replace(/<h2>([\s\S]*?)<\/h2>/g, (m, h) => { const id = slugId(h, heads.length); heads.push([id, h.replace(/<[^>]+>/g, '')]); return `<h2 id="${id}">${h}</h2>`; });
  const words = t(p.body).replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length;
  return { html, heads, words, mins: Math.max(2, Math.round(words / 200)) };
};
const POSTS_SORTED = POSTS.slice().sort((a, b) => (a.date < b.date ? 1 : -1));

function blogPage() {
  const page = { key: 'blog', path: 'blog/', nav: 'blog' };
  const [first, ...rest] = POSTS_SORTED;
  const fs0 = svc(first.service);
  const cats = C.services.filter((x) => rest.some((p) => p.service === x.slug));
  const card = (p, i) => { const sv = svc(p.service); return `<a href="${href('blog/' + p.slug + '/')}" class="bl-card group" data-filter-item="${p.service}" data-search="${esc((t(p.title) + ' ' + t(sv.title)).toLowerCase())}" ${reveal('up', (i % 3) * 80)}>
    <span class="bl-card-art r3d-box">${media({ img: p.img, ph: p.ph, ic: sv.icon, alt: t(p.title), cls: 'r3d h-full w-full transition duration-700 group-hover:scale-105' })}<span class="bl-badge">${esc(t(sv.title))}</span></span>
    <span class="bl-card-tx"><span class="bl-meta">${icon('calendar', 'h-3.5 w-3.5')}<span>${fmtDate(p.date)}</span><span>${postParts(p).mins} ${tr('min read', 'دقائق قراءة')}</span></span><span class="bl-card-h">${esc(t(p.title))}</span></span>
  </a>`; };
  const body = `<section class="bl-hero">
  <div class="container-site">
    <nav class="ct-crumbs" aria-label="${tr('Breadcrumb', 'مسار التنقل')}"><a href="${href()}">${tr('Home', 'الرئيسية')}</a><span aria-hidden="true">/</span><span aria-current="page">${tr('Blog', 'المدونة')}</span></nav>
    <h1 class="jx-h bl-title">${tr('Guides &amp; <span>Advice</span>', 'أدلة <span>ونصائح</span>')}</h1>
    <article class="bl-feat">
      <a href="${href('blog/' + first.slug + '/')}" class="bl-feat-art r3d-box" tabindex="-1" aria-hidden="true">${media({ img: first.img, ph: first.ph, ic: fs0.icon, alt: '', cls: 'r3d h-full w-full' })}</a>
      <div class="bl-feat-tx">
        <span class="bl-cat">${esc(t(fs0.title))}</span>
        <h2 class="bl-feat-h"><a href="${href('blog/' + first.slug + '/')}">${esc(t(first.title))}</a></h2>
        <div class="bl-feat-foot">
          <span class="bl-by"><span class="bl-by-ic"><img src="/assets/img/logo-mark.svg" alt="" width="24" height="20"></span><span><b>${tr('Juri Star Team', 'فريق جوري ستار')}</b><small>${fmtDate(first.date)} · ${postParts(first).mins} ${tr('min read', 'دقائق قراءة')}</small></span></span>
          <a href="${href('blog/' + first.slug + '/')}" class="jx-btn bl-read">${tr('Read article', 'اقرأ المقال')} ${jxGoS}</a>
        </div>
      </div>
    </article>
  </div>
</section>
<section class="sec bl-list"><div class="container-site" data-filter-scope>
  <div class="bl-bar">
    <div class="bl-pills">
      <button type="button" class="pill active" data-filter="all">${tr('All posts', 'كل المقالات')}</button>
      ${cats.map((x) => `<button type="button" class="pill" data-filter="${x.slug}">${esc(t(x.title))}</button>`).join('')}
    </div>
    <label class="bl-search"><span class="sr-only">${tr('Search articles', 'ابحث في المقالات')}</span>${icon('search', 'h-4 w-4')}<input type="search" data-search-input placeholder="${tr('Search articles…', 'ابحث في المقالات…')}"></label>
  </div>
  <div class="bl-grid">${rest.map(card).join('')}</div>
  <p class="mt-8 hidden text-center text-muted" data-filter-empty>${tr('No articles found.', 'لم يتم العثور على مقالات.')}</p>
</div></section>`;
  const url = C.site.domain + base(L) + 'blog/';
  return layout(page, {
    title: tr('Blog — Water Heater, Chiller, Pump, Flooring & Interior Guides for Qatar', 'المدونة — أدلة السخانات والمبردات والمضخات والأرضيات والديكور في قطر'),
    description: tr('Practical guides for Qatar homes and buildings: central water heaters, tank chillers, booster pumps, epoxy floors, majlis interiors and villa maintenance.', 'أدلة عملية للمنازل والمباني في قطر: سخانات المياه المركزية، مبردات الخزانات، مضخات الضغط، أرضيات الإيبوكسي، ديكور المجالس وصيانة الفلل.'),
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'Blog', name: tr('Juri Star Trading Blog', 'مدونة جوري ستار للتجارة'), url, inLanguage: L, publisher: { '@type': 'Organization', name: t(C.site.legal), logo: { '@type': 'ImageObject', url: C.site.domain + '/assets/img/logo-mark.svg' } },
        blogPost: POSTS_SORTED.map((x) => ({ '@type': 'BlogPosting', headline: t(x.title), url: url + x.slug + '/', datePublished: x.date, image: C.site.domain + x.img })) },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: tr('Home', 'الرئيسية'), item: C.site.domain + base(L) }, { '@type': 'ListItem', position: 2, name: tr('Blog', 'المدونة'), item: url }] },
    ],
  }, body);
}

function postPage(p) {
  const page = { key: 'post', path: `blog/${p.slug}/`, nav: 'blog' };
  const s = svc(p.service);
  const { html, heads, words, mins } = postParts(p);
  const others = POSTS_SORTED.filter((x) => x !== p).slice(0, 3);
  const url = C.site.domain + base(L) + page.path;
  const faqs = p.faqs || [];
  const body = `<section class="hero-bg">
  <div class="jx-hero-bg" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="container-site grid items-center gap-6 pb-2 pt-8 lg:grid-cols-[1.25fr_1fr] lg:pb-4 lg:pt-10">
    <div>
      <nav class="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted" aria-label="${tr('Breadcrumb', 'مسار التنقل')}"><a href="${href()}" class="hover:text-brand-600">${tr('Home', 'الرئيسية')}</a><span class="opacity-40">/</span><a href="${href('blog/')}" class="hover:text-brand-600">${tr('Blog', 'المدونة')}</a></nav>
      <span class="bl-meta"><a class="bl-cat" href="${href('services/' + s.slug + '/')}">${esc(t(s.title))}</a><time datetime="${p.date}">${fmtDate(p.date)}</time><span>${mins} ${tr('min read', 'دقائق قراءة')}</span></span>
      <h1 class="mt-4 text-[2rem] font-bold leading-[1.15] sm:text-[2.5rem]" data-hero>${esc(t(p.title))}</h1>
    </div>
    <div class="r3d-stage bl-hero-art" data-hero><img src="${p.img}" alt="${esc(t(p.title))}" width="1500" height="1000" class="r3d jx-float" fetchpriority="high"></div>
  </div>
</section>
<section class="sec bl-body"><div class="container-site grid gap-10 lg:grid-cols-[1fr_320px]">
  <article class="bl-article" ${reveal('up')}>
    ${heads.length > 2 ? `<nav class="bl-toc" aria-label="${tr('Contents', 'المحتويات')}"><span class="bl-toc-h">${tr('Contents', 'المحتويات')}</span><ol>${heads.map(([id, h], i) => `<li><a href="#${id}"><i>${i + 1}</i>${esc(h.replace(/^\s*\d+\.\s*/, ''))}</a></li>`).join('')}</ol></nav>` : ''}
    <div class="prose-site">${html}</div>
    ${faqs.length ? `<section class="bl-faq" aria-labelledby="faq-h"><h2 id="faq-h" class="h-section">${tr('Frequently asked questions', 'الأسئلة الشائعة')}</h2><div class="mt-5">${faqList(faqs)}</div></section>` : ''}
    <div class="bl-author"><span class="bl-author-ic"><img src="/assets/img/logo-mark.svg" alt="" width="30" height="24"></span><span><b>${tr('Juri Star Trading team', 'فريق جوري ستار للتجارة')}</b><small>${tr('Supply &amp; installation specialists in Qatar', 'متخصصون في التوريد والتركيب في قطر')}</small></span></div>
  </article>
  <aside class="grid content-start gap-5">
    <div class="card overflow-hidden lg:sticky lg:top-28">
      <div class="r3d-box aspect-[16/10]">${media({ img: s.img, ph: s.ph, ic: s.icon, alt: t(s.title), cls: 'r3d h-full w-full' })}</div>
      <div class="p-6"><p class="text-xs font-bold uppercase tracking-wider text-muted">${tr('Related service', 'خدمة ذات صلة')}</p><h2 class="mt-1 text-lg font-bold">${esc(t(s.title))}</h2>
      <div class="mt-4 grid gap-2"><a href="${href('services/' + s.slug + '/')}" class="btn btn-primary btn-sm">${tr('View service', 'عرض الخدمة')} ${arrow()}</a><a href="${waHello(t(s.title))}" target="_blank" rel="noopener" class="btn btn-wa btn-sm" data-track="whatsapp">${waIcon('h-4 w-4')} WhatsApp</a></div></div>
    </div>
  </aside>
</div></section>
<section class="sec"><div class="container-site"><h2 class="h-section">${tr('More articles', 'مقالات أخرى')}</h2><div class="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">${others.map(postCard).join('')}</div></div></section>`;
  return layout(page, {
    title: t(p.title), description: t(p.excerpt), ogType: 'article', image: p.img, published: p.date,
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: t(p.title), description: t(p.excerpt), image: [C.site.domain + p.img], datePublished: p.date, dateModified: p.updated || p.date, inLanguage: L, wordCount: words, articleSection: t(s.title), keywords: (p.keywords || []).join(', '),
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        author: { '@type': 'Organization', name: t(C.site.legal), url: C.site.domain + base(L) },
        publisher: { '@type': 'Organization', name: t(C.site.legal), logo: { '@type': 'ImageObject', url: C.site.domain + '/assets/img/logo-mark.svg' } },
        about: { '@type': 'Service', name: t(s.title), url: C.site.domain + base(L) + 'services/' + s.slug + '/' } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: tr('Home', 'الرئيسية'), item: C.site.domain + base(L) }, { '@type': 'ListItem', position: 2, name: tr('Blog', 'المدونة'), item: C.site.domain + base(L) + 'blog/' }, { '@type': 'ListItem', position: 3, name: t(p.title), item: url }] },
    ].concat(faqs.length ? [faqJsonLd(faqs)] : []),
  }, body);
}

function contactPage() {
  const page = { key: 'contact', path: 'contact/', nav: 'contact' };
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(C.site.mapQuery)}`;
  const rows = [
    [tr('Phone', 'الهاتف'), `<a href="tel:${C.site.phoneHref}" data-track="call" dir="ltr">${C.site.phone}</a>`],
    ['WhatsApp', `<a href="${waHello()}" target="_blank" rel="noopener" data-track="whatsapp" dir="ltr">${C.site.whatsappDisplay}</a>`],
    [tr('Email', 'البريد الإلكتروني'), `<a href="mailto:${C.site.email}">${C.site.email}</a>`],
    [tr('Showroom', 'المعرض'), `${esc(t(C.site.address))}<br><a href="${mapUrl}" target="_blank" rel="noopener" class="ct-more">${tr('Get directions', 'احصل على الاتجاهات')}</a>`],
    [tr('Opening hours', 'ساعات العمل'), esc(t(C.site.hours))],
    [tr('Company', 'الشركة'), `${esc(t(C.site.legal))}<br>${tr('CR No.', 'سجل تجاري رقم')} ${C.site.cr} · ${tr('P.O. Box', 'ص.ب')} ${C.site.poBox}`],
  ];
  const quick = [
    ['phone', tr('Call us', 'اتصل بنا'), `<span dir="ltr">${C.site.phone}</span>`, `tel:${C.site.phoneHref}`, 'call'],
    ['wa', 'WhatsApp', `<span dir="ltr">${C.site.whatsappDisplay}</span>`, waHello(), 'whatsapp'],
    ['mail', tr('Email', 'البريد الإلكتروني'), C.site.email, `mailto:${C.site.email}`, ''],
  ];
  const body = `<section class="hero-bg ct-hero">
  <div class="jx-hero-bg" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="container-site">
    <nav class="ct-crumbs" aria-label="${tr('Breadcrumb', 'مسار التنقل')}"><a href="${href()}">${tr('Home', 'الرئيسية')}</a><span aria-hidden="true">/</span><span aria-current="page">${tr('Contact', 'اتصل بنا')}</span></nav>
    <h1 class="jx-h ct-title">${tr('Get in <span>Touch</span>', 'تواصل <span>معنا</span>')}</h1>
    <div class="ct-quick">${quick.map(([ic, k, v, link, track], i) => `<a href="${link}" class="ct-q" ${link.startsWith('http') ? 'target="_blank" rel="noopener"' : ''} ${track ? `data-track="${track}"` : ''} ${reveal('up', i * 80)}>
      <span class="ct-q-ic">${ic === 'wa' ? waIcon('h-5 w-5') : icon(ic, 'h-5 w-5', 2)}</span>
      <span class="ct-q-tx"><small>${k}</small><b>${v}</b></span>
      <span class="jx-go" aria-hidden="true">${arrow('h-4 w-4')}</span>
    </a>`).join('')}</div>
  </div>
</section>

<section class="sec">
  <div class="container-site ct-grid">
    <div class="ct-card ct-formwrap" id="message" ${reveal('left')}>
      <h2 class="jx-h ct-h2">${tr('Send a', 'أرسل')} <span>${tr('Message', 'رسالة')}</span></h2>
      <form class="ct-form" action="/api/contact.php" method="post" data-contact-form novalidate>
        <input type="hidden" name="lang" value="${L}">
        <input type="hidden" name="page" value="${C.site.domain}${base(L)}contact/">
        <input type="hidden" name="t" value="">
        <div class="ct-row">
          <div class="ct-field"><label for="c-name">${tr('Name', 'الاسم')} <span aria-hidden="true">*</span></label><input id="c-name" name="name" required autocomplete="name" maxlength="100" placeholder="${tr('Your name', 'اسمك')}"></div>
          <div class="ct-field"><label for="c-phone">${tr('Phone / WhatsApp', 'الهاتف / واتساب')} <span aria-hidden="true">*</span></label><input id="c-phone" name="phone" type="tel" required inputmode="tel" autocomplete="tel" dir="ltr" maxlength="40" placeholder="+974"></div>
        </div>
        <div class="ct-row">
          <div class="ct-field"><label for="c-email">${tr('Email', 'البريد الإلكتروني')} <small>${tr('(optional)', '(اختياري)')}</small></label><input id="c-email" name="email" type="email" autocomplete="email" dir="ltr" maxlength="120" placeholder="you@example.com"></div>
          <div class="ct-field"><label for="c-service">${tr('Service', 'الخدمة')}</label><select id="c-service" name="service"><option value="">${tr('Choose a service', 'اختر الخدمة')}</option>${C.services.map((x) => `<option data-slug="${x.slug}">${esc(t(x.title))}</option>`).join('')}<option>${tr('Products / materials', 'منتجات / مواد')}</option><option>${tr('Other', 'أخرى')}</option></select></div>
        </div>
        <div class="ct-field"><label for="c-msg">${tr('Message', 'الرسالة')}</label><textarea id="c-msg" name="message" rows="5" maxlength="3000" placeholder="${tr('How can we help?', 'كيف يمكننا مساعدتك؟')}"></textarea></div>
        <input type="text" name="company" class="ct-trap" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="ct-note ct-err" data-ct-error role="alert" hidden>${tr('Please enter your name and a valid phone number.', 'يرجى إدخال اسمك ورقم هاتف صحيح.')}</p>
        <p class="ct-note ct-fail" data-ct-fail role="alert" hidden>${tr(`Sorry, the message could not be sent. Please email <a href="mailto:${C.site.email}">${C.site.email}</a> or call <a href="tel:${C.site.phoneHref}" dir="ltr">${C.site.phone}</a>.`, `عذراً، تعذر إرسال الرسالة. راسلنا على <a href="mailto:${C.site.email}">${C.site.email}</a> أو اتصل على <a href="tel:${C.site.phoneHref}" dir="ltr">${C.site.phone}</a>.`)}</p>
        <p class="ct-note ct-ok" data-ct-ok role="status" hidden>${tr('Thank you. Your message has been sent and we will get back to you today.', 'شكراً لك. تم إرسال رسالتك وسنعود إليك اليوم.')}</p>
        <div class="ct-actions"><button type="submit" class="jx-btn ct-btn">${tr('Send Message', 'إرسال الرسالة')} ${jxGoS}</button></div>
      </form>
    </div>

    <div class="ct-side" ${reveal('right')}>
      <address class="ct-card ct-info">
        <a class="ct-i" href="${mapUrl}" target="_blank" rel="noopener"><span class="ct-i-ic">${icon('pin', 'h-5 w-5', 2)}</span><span class="ct-i-tx"><b>${tr('Fereej Al Murra, Al Rayyan', 'فريج آل مرة، الريان')}</b><small>${tr('Showroom · Doha, Qatar', 'المعرض · الدوحة، قطر')}</small></span><span class="ct-i-go">${arrow('h-4 w-4')}</span></a>
        <div class="ct-i"><span class="ct-i-ic">${icon('clock', 'h-5 w-5', 2)}</span><span class="ct-i-tx"><b>${tr('Sat – Thu', 'السبت – الخميس')}</b><small dir="ltr">7:00 AM – 9:00 PM</small></span></div>
        <div class="ct-i"><span class="ct-i-ic">${icon('badge', 'h-5 w-5', 2)}</span><span class="ct-i-tx"><b>${tr('CR', 'س.ت')} ${C.site.cr}</b><small>${tr('P.O. Box', 'ص.ب')} ${C.site.poBox}</small></span></div>
      </address>
      <figure class="ct-card ct-map">
        <div class="ct-map-frame">
          <iframe title="${tr('Map: Juri Star Trading showroom in Fereej Al Murra, Al Rayyan', 'الخريطة: معرض جوري ستار للتجارة في فريج آل مرة، الريان')}" src="https://www.google.com/maps?q=${encodeURIComponent(C.site.mapQuery)}&z=14&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
          <span class="ct-map-tint" aria-hidden="true"></span>
          <span class="ct-map-pin" aria-hidden="true"><i></i><img src="/assets/img/logo-mark.svg" alt="" width="30" height="24"></span>
        </div>
        <figcaption class="ct-map-bar">
          <span class="ct-map-logo"><img src="/assets/img/logo-mark.svg" alt="" width="28" height="22"></span>
          <span class="ct-map-tx"><b>${tr('Juri Star Trading', 'جوري ستار للتجارة')}</b><small>${tr('Al Rayyan, Doha', 'الريان، الدوحة')}</small></span>
          <a href="${mapUrl}" target="_blank" rel="noopener" class="jx-btn ct-map-btn">${tr('Directions', 'الاتجاهات')} ${jxGoS}</a>
        </figcaption>
      </figure>
    </div>
  </div>
</section>`;
  const url = C.site.domain + base(L) + 'contact/';
  return layout(page, {
    title: tr('Contact Us | Juri Star Trading, Doha, Qatar', 'اتصل بنا | جوري ستار للتجارة، الدوحة، قطر'),
    description: tr(`Contact Juri Star Trading in Al Rayyan, Doha. Call or WhatsApp ${C.site.phone}, email ${C.site.email}. Open Saturday to Thursday, 7 AM to 9 PM.`, `تواصل مع جوري ستار للتجارة في الريان، الدوحة. اتصل أو واتساب ${C.site.phone}، البريد ${C.site.email}. من السبت إلى الخميس، 7 ص إلى 9 م.`),
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'ContactPage', name: tr('Contact Juri Star Trading', 'تواصل مع جوري ستار للتجارة'), url, inLanguage: L,
        mainEntity: { '@type': 'HomeAndConstructionBusiness', name: t(C.site.legal), telephone: C.site.phoneHref, email: C.site.email, url: C.site.domain + base(L),
          address: { '@type': 'PostalAddress', streetAddress: 'Building 79, Street 578, Zone 55, Fereej Al Murra', addressLocality: 'Al Rayyan', addressRegion: 'Doha', postOfficeBoxNumber: C.site.poBox, addressCountry: 'QA' },
          openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '07:00', closes: '21:00' }],
          contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer service', telephone: C.site.phoneHref, email: C.site.email, areaServed: 'QA', availableLanguage: ['English', 'Arabic'] }] } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: tr('Home', 'الرئيسية'), item: C.site.domain + base(L) }, { '@type': 'ListItem', position: 2, name: tr('Contact', 'اتصل بنا'), item: url }] },
    ],
  }, body);
}

function quotePage() {
  const page = { key: 'quote', path: 'quote/', nav: '' };
  const body = `${pageHero({ chip: tr('Free · No obligation', 'مجاني · بدون التزام'), title: tr('Request a <span class="text-grad">free quote</span>', 'اطلب <span class="text-grad">عرض سعر مجاني</span>'), text: tr('Tell us what you need. Your request opens in WhatsApp (or email) ready to send — we reply the same day.', 'أخبرنا بما تحتاجه. يُفتح طلبك في واتساب (أو البريد) جاهزاً للإرسال — نرد في نفس اليوم.'), crumbs: [[tr('Quote', 'عرض سعر')]] })}
<section class="sec"><div class="container-site grid gap-10 lg:grid-cols-[1.5fr_1fr]">
  <div ${reveal('up')}>${quoteForm({ source: 'quote' })}</div>
  <aside class="grid content-start gap-4">
    ${C.process.map((s, i) => `<div class="card flex gap-4 p-5" ${reveal('right', i * 80)}><span class="ico ${i % 2 ? 'ico-red' : 'ico-soft'}">${icon(s.icon)}</span><div><h3 class="font-bold">${i + 1}. ${esc(t(s.t))}</h3><p class="mt-1 text-sm text-muted">${esc(t(s.d))}</p></div></div>`).join('')}
  </aside>
</div></section>`;
  return layout(page, { title: tr('Request a Free Quote', 'اطلب عرض سعر مجاني'), description: tr('Request a free site visit and quote for central water heaters, tank chillers, epoxy, PVC flooring or interior decoration in Qatar.', 'اطلب زيارة وعرض سعر مجاني للسخانات المركزية أو مبردات الخزانات أو الإيبوكسي أو أرضيات PVC أو الديكور الداخلي في قطر.') }, body);
}

function notFoundPage() {
  const page = { key: '404', path: '', nav: '', noindex: true };
  const body = pageHero({ chip: '404', title: tr('Page <span class="text-grad">not found</span>', 'الصفحة <span class="text-grad">غير موجودة</span>'), text: tr('The page you are looking for doesn’t exist.', 'الصفحة التي تبحث عنها غير موجودة.'), actions: `<a href="/" class="btn btn-primary">${tr('Back to home', 'العودة للرئيسية')} ${arrow()}</a><a href="/ar/" class="btn btn-white">العربية</a>` });
  return layout(page, { title: tr('Page not found', 'الصفحة غير موجودة'), description: 'Juri Star Trading' }, body);
}

/* ---------------------------------------------------------------- write */
// Optional sub-path (GitHub Pages project sites), e.g. BASE=/juri-star-trading/
const BASE = ('/' + (process.env.BASE || '').replace(/^\/+|\/+$/g, '') + '/').replace('//', '/');

const write = (rel, html) => {
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (BASE !== '/' && file.endsWith('.html')) {
    html = html.replace(/(href|src|action)="\/(?!\/)/g, `$1="${BASE}`);
  }
  html = html.replace(/(\/assets\/img\/[\w\-\/]+\.(?:webp|png|jpe?g))(?=["'\s)&,])/g, `$1?v=${ASSET_V}`);
  fs.writeFileSync(file, html);
};

fs.rmSync(DIST, { recursive: true, force: true });
fs.cpSync(path.join(__dirname, 'assets'), path.join(DIST, 'assets'), { recursive: true });
fs.cpSync(path.join(__dirname, 'api'), path.join(DIST, 'api'), { recursive: true }); // PHP mail handler for the contact form (runs on cPanel)

const redirectStub = (to) => `<!DOCTYPE html><html lang="${L}"><head><meta charset="utf-8"><title>Redirecting…</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="${C.site.domain}${to}"><meta http-equiv="refresh" content="0; url=${to}"><script>location.replace(${JSON.stringify(to)} + location.search)</script></head><body><a href="${to}">${to}</a></body></html>`;
const urls = [];
for (const lang of LANGS) {
  L = lang;
  const pre = lang === 'ar' ? 'ar/' : '';
  const out = (p, html) => { write(pre + p + 'index.html', html); if (!p.includes('datasheet')) urls.push(base(lang) + p); };
  out('', homePage());
  out('about/', aboutPage());
  out('services/', servicesPage());
  C.services.forEach((s) => { out(`services/${s.slug}/`, servicePage(s)); out(`services/${s.slug}/datasheet/`, datasheetPage(s)); });
  out('projects/', projectsPage());
  out('shop/', shopPage());
  C.products.forEach((p) => write(pre + `shop/${p.slug}/index.html`, redirectStub(href('shop/'))));
  out('blog/', blogPage());
  POSTS.forEach((p) => out(`blog/${p.slug}/`, postPage(p)));
  out('contact/', contactPage());
  write(pre + 'quote/index.html', redirectStub(href('contact/')));
}
L = 'en';
write('404.html', notFoundPage());

const today = new Date().toISOString().slice(0, 10);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${C.site.domain}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${C.site.domain}/sitemap.xml\n`);
write('CNAME', 'juristartrading.com\n');

console.log(`Built ${urls.length} pages (+ data sheets) → dist/${BASE !== '/' ? `  base: ${BASE}` : ''}`);
