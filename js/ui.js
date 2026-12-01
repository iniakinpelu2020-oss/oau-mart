// Small shared UI helpers: formatting + inline SVG icon set.

export const naira = (n) => '₦' + Number(n || 0).toLocaleString('en-NG');

/* ------------------------------------------------- assisted listing (WhatsApp) */
// Listings are handled by the OAU Mart admin: there is no seller sign-up, no
// upload form and no write access in this app. Vendors contact the admin,
// pay, and the admin publishes the item from the CMS.
export const ADMIN_WHATSAPP = '2349154106858';
export const ADMIN_PHONE_DISPLAY = '+234 915 410 6858';

// Where orders are emailed from. A small Worker holds the email key, so no
// secret ever reaches the browser.
export const ORDER_ENDPOINT = 'https://oau-mart-orders.iniakinpelu2020.workers.dev/';

// Admin publish endpoint (Worker holds the Sanity write token). The admin token is
// a client-side speed bump only — the real secret stays in the Worker.
export const ADMIN_ENDPOINT = 'https://oau-mart-orders.iniakinpelu2020.workers.dev/';
export const ADMIN_TOKEN = 'NoLI00bqAExX0YnbfOPKuNIebfPHoPt1hiX-0z2ot10';

export const whatsappLink = (message, phone = ADMIN_WHATSAPP) =>
  `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

export const LISTING_MESSAGE = [
  'Hello OAU Mart admin, I want to list goods on OAU Mart.',
  '',
  'Product name:',
  'Price (₦):',
  'Units left:',
  'Campus pickup spot:',
  '',
  'Please send the listing payment details so I can pay and confirm.',
].join('\n');

export const SUPPORT_MESSAGE =
  'Hello OAU Mart, I would like to ask about an item on the store.';

// Campus rider fee, shown in the cart and added to the WhatsApp order summary.
export const DELIVERY_FEE = 500;

export const esc = (value = '') =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PATHS = {
  store: '<path d="M6.2 8h11.6l-1 11.2a1 1 0 0 1-1 .8H8.2a1 1 0 0 1-1-.8L6.2 8Z"/><path d="M9 8V6.4a3 3 0 0 1 6 0V8"/>',
  receipt: '<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8v-17Z"/><path d="M9.2 8.2h5.6M9.2 12h5.6"/>',
  chat: '<path d="M4.2 5.4h15.6v10.4H9.6L4.2 19.6V5.4Z"/><path d="M8.2 9.4h7.6M8.2 12.6h4.8"/>',
  chart: '<path d="M4 20h16"/><path d="M7 20v-5.4M12 20V7.6M17 20v-9.4"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.7 3.1-6.1 7-6.1s7 2.4 7 6.1"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.3-4.3"/>',
  share: '<path d="M12 3.5v11.8"/><path d="M8 7.4l4-3.9 4 3.9"/><path d="M5.2 13.4v6.4h13.6v-6.4"/>',
  back: '<path d="M15 4.8 8 12l7 7.2"/>',
  plus: '<path d="M12 5.2v13.6M5.2 12h13.6"/>',
  check: '<path d="M5 12.6l4.4 4.4L19 7"/>',
  shield: '<path d="M12 3.2 19 6v6c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6l7-2.8Z"/><path d="M9.2 12.1l2 2 3.6-3.7"/>',
  bank: '<path d="M4 10.2h16"/><path d="M5.4 10.2v8.4h13.2v-8.4"/><path d="M3.2 20h17.6"/><path d="M12 3.4 20 8H4l8-4.6Z"/>',
  truck: '<path d="M3.2 7.2h9.2v8.6H3.2z"/><path d="M12.4 10.2h4.2l3 3v2.6h-7.2z"/><circle cx="7" cy="18" r="1.7"/><circle cx="16.6" cy="18" r="1.7"/>',
  star: '<path d="M12 4.2l2.4 4.9 5.4.8-3.9 3.8.9 5.3-4.8-2.5-4.8 2.5.9-5.3L4.2 9.9l5.4-.8L12 4.2Z"/>',
  more: '<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
  send: '<path d="M4.2 12 20 4.2l-6.2 15.6-2.9-6.1-6.7-1.7Z"/>',
  close: '<path d="M6.4 6.4l11.2 11.2M17.6 6.4 6.4 17.6"/>',
  pin: '<path d="M12 20.8s6-5.5 6-9.9a6 6 0 1 0-12 0c0 4.4 6 9.9 6 9.9Z"/><circle cx="12" cy="10.8" r="2.2"/>',
  arrow: '<path d="M4.6 12h14.2"/><path d="M13 6.2l5.8 5.8-5.8 5.8"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.4"/><path d="M5.6 15.4V5.6h9.8"/>',
  wallet: '<rect x="3.2" y="6.2" width="17.6" height="13" rx="3.4"/><path d="M3.2 10.4h17.6"/><circle cx="16.8" cy="14.6" r="1.2"/>',
  eye: '<path d="M2.4 12S6 6.2 12 6.2 21.6 12 21.6 12 18 17.8 12 17.8 2.4 12 2.4 12Z"/><circle cx="12" cy="12" r="2.6"/>',
  alert: '<path d="M12 4.4 21 19.4H3L12 4.4Z"/><path d="M12 10v4.2"/><circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none"/>',
  sparkle: '<path d="M12 3.6l1.9 5.1 5.1 1.9-5.1 1.9L12 17.6l-1.9-5.1L5 10.6l5.1-1.9L12 3.6Z"/>',
  clock: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.6V12l3 1.8"/>',
  camera: '<rect x="3.4" y="7.2" width="17.2" height="12" rx="3.2"/><path d="M9 7.2l1.3-2.2h3.4L15 7.2"/><circle cx="12" cy="13.2" r="3"/>',
};

export const icon = (name, cls = '') =>
  `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || ''}</svg>`;

export const avatar = (initials = '?', cls = '') => `<span class="avatar ${cls}" aria-hidden="true">${esc(initials)}</span>`;

export const stockChip = (product) => {
  if (product.stock === 'out') return '<span class="chip chip-out">Sold out</span>';
  if (product.stock === 'low') return `<span class="chip chip-low">${product.stockCount} left</span>`;
  return '<span class="chip chip-in">In stock</span>';
};

export const stockMeta = (product) => {
  if (product.stock === 'out') return 'Restocking soon';
  if (product.stock === 'low') return `Only ${product.stockCount} left`;
  return `${product.stockCount} in stock`;
};

/** Horizontally scrollable filter pills. */
export function pills(items, activeValue, action, extraAttrs = '') {
  return `<div class="scroller">${items
    .map(({ value, label, count }) => {
      const active = value === activeValue;
      return `<button class="pill${active ? ' active' : ''}" data-action="${action}" data-value="${esc(value)}" aria-pressed="${active}" ${extraAttrs}>
        ${esc(label)}${count != null ? `<span class="pill-count">${count}</span>` : ''}
      </button>`;
    })
    .join('')}</div>`;
}

/** The only way to list goods: message the admin on WhatsApp. */
export function listGoodsCard() {
  return `
    <div class="card list-card">
      <span class="list-icon">${icon('store')}</span>
      <h2 class="card-title">List Your Goods on OAU Mart</h2>
      <p class="small" style="color:var(--ink-soft);line-height:1.55">
        Selling is handled by the OAU Mart admin. Send your product details, price in ₦, units left
        and campus pickup spot on WhatsApp, then pay the listing fee.
      </p>
      <p class="tiny muted" style="line-height:1.5">
        Listings are reviewed, paid for and published directly by the admin after payment — there is
        no seller sign-up or upload form in this app.
      </p>
      <a class="btn btn-wa btn-block" href="${whatsappLink(LISTING_MESSAGE)}" target="_blank" rel="noopener">
        ${icon('chat', 'ic-sm')} Chat the admin on WhatsApp
      </a>
      <p class="tiny muted" style="text-align:center">${ADMIN_PHONE_DISPLAY}</p>
    </div>`;
}

export const topBar = ({ title, sub, back, actions = '' }) => `
  <header class="topbar">
    ${back ? `<button class="icon-btn ghost" data-action="back" aria-label="Go back">${icon('back')}</button>` : ''}
    <div class="grow">
      <h1 class="topbar-title">${esc(title)}</h1>
      ${sub ? `<p class="topbar-sub">${esc(sub)}</p>` : ''}
    </div>
    ${actions ? `<div class="topbar-actions">${actions}</div>` : ''}
  </header>`;
