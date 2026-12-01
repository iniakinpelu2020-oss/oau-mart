import { esc, icon, listGoodsCard, naira, stockChip, stockMeta } from '../ui.js';

export function renderStore(state) {
  const vendor = state.catalog.vendor;
  const products = state.catalog.products;
  const query = state.search.trim().toLowerCase();
  const filtered = query
    ? products.filter((p) => (p.title + ' ' + p.description).toLowerCase().includes(query))
    : products;

  const initials = vendor.initials || (vendor.name || '?').slice(0, 2).toUpperCase();

  return `
    <header class="store-hero">
      <div class="hero-top">
        <span class="hero-brand">${icon('store')} OAU Storefront</span>
        <span class="hero-pill">${icon('shield')} Curated by OAU Mart</span>
      </div>

      <div class="vendor-head">
        <span class="avatar avatar-lg">${esc(initials)}</span>
        <div class="grow">
          <h1 class="vendor-name">
            ${esc(vendor.name)}
            ${vendor.verified ? `<span title="Verified OAU vendor">${icon('check', 'verified')}</span>` : ''}
          </h1>
          <p class="vendor-handle">${esc(vendor.handle)} · ${esc(vendor.joined || 'Student vendor')}</p>
          <span class="vendor-loc">${icon('pin')} ${esc(vendor.location)}</span>
        </div>
      </div>

      <div class="vendor-stats">
        <div class="vendor-stat"><strong>${esc(vendor.rating ?? '—')}</strong><span>Rating</span></div>
        <div class="vendor-stat"><strong>${Number(vendor.followers || 0).toLocaleString('en-NG')}</strong><span>Followers</span></div>
        <div class="vendor-stat"><strong>${products.length}</strong><span>Items</span></div>
        <div class="vendor-stat"><strong>~12m</strong><span>Replies</span></div>
      </div>

      <div class="vendor-actions">
        <button class="btn btn-white" data-action="share-store">${icon('share', 'ic-sm')} Share</button>
        <button class="btn btn-white-ghost" data-action="message-vendor">${icon('chat', 'ic-sm')} Message</button>
      </div>
    </header>

    <div class="pad stack" style="padding-top:14px">
      <div class="card pickup-card">
        <span class="pickup-icon">${icon('pin')}</span>
        <div class="grow">
          <p class="pickup-label">Pickup point</p>
          <p class="pickup-value">${esc(vendor.pickupPoint)}</p>
        </div>
      </div>

      <div class="card">
        <p class="pickup-label">About this store</p>
        <p class="small" style="margin-top:6px;line-height:1.6;color:var(--ink-soft)">${esc(vendor.bio)}</p>
        <div class="row" style="margin-top:11px;gap:6px;flex-wrap:wrap">
          <span class="tag">${icon('star', 'ic-sm')} 4.9 · 214 reviews</span>
          <span class="tag">${esc(vendor.responseTime || 'Replies fast')}</span>
        </div>
      </div>

      <div class="search">
        ${icon('search')}
        <input
          type="search"
          inputmode="search"
          placeholder="Search this store"
          aria-label="Search products in this store"
          data-input="product-search"
          data-focus="product-search"
          value="${esc(state.search)}" />
        ${state.search ? `<button class="search-clear" data-action="clear-product-search" aria-label="Clear search">${icon('close')}</button>` : ''}
      </div>

      <div>
        <div class="section-head">
          <h2 class="section-title">Products</h2>
          <span class="section-note">${filtered.length} of ${products.length}</span>
        </div>
        ${
          filtered.length
            ? `<div class="product-grid">${filtered.map(productCard).join('')}</div>`
            : `<div class="empty">
                 <span class="empty-icon">${icon('search')}</span>
                 <p class="empty-title">No product matches “${esc(state.search)}”</p>
                 <p class="empty-text">Try a shorter word, or clear the search to see the full store.</p>
                 <button class="btn btn-soft btn-sm" data-action="clear-product-search">Clear search</button>
               </div>`
        }
      </div>

      ${listGoodsCard()}

      ${cmsStatus(state.catalog)}
    </div>
  `;
}

function cmsStatus(catalog) {
  const { status, config, error, products } = catalog;
  const target = config ? `${config.projectId}/${config.dataset}` : 'no project set';

  const copy = {
    live: ['Live CMS catalog', `${target} · ${products.length} published product${products.length === 1 ? '' : 's'}`],
    empty: ['CMS connected — nothing published yet', `${target} · publish a product and it appears here`],
    error: ['CMS read failed', `${target} · ${error || 'unknown error'}`],
    unconfigured: ['Sample OAU vendor catalog', 'add a CMS project ID in index.html to show live products'],
  }[status] || ['Sample catalog', target];

  const tone = status === 'live' ? 'var(--green)' : status === 'error' ? 'var(--red)' : 'var(--amber)';
  const glyph = status === 'live' ? 'check' : status === 'error' ? 'alert' : 'clock';

  return `
    <div class="card" style="display:flex;align-items:flex-start;gap:10px;padding:11px 12px">
      <span class="check-mark${status === 'live' ? '' : ' todo'}" style="width:24px;height:24px;color:${tone};background:transparent;box-shadow:inset 0 0 0 1.4px currentColor">
        ${icon(glyph)}
      </span>
      <div class="grow">
        <p class="tiny" style="font-weight:700">${esc(copy[0])}</p>
        <p class="tiny muted" style="margin-top:2px;line-height:1.45;word-break:break-word">${esc(copy[1])}</p>
      </div>
      ${
        status === 'empty' || status === 'error'
          ? `<button class="link-btn plain" data-action="retry-cms">${icon('share')} Retry</button>`
          : ''
      }
    </div>`;
}

function productCard(product) {
  const out = product.stock === 'out';
  return `
    <button class="product-card${out ? ' is-out' : ''}" data-action="open-product" data-id="${esc(product.id)}" aria-label="${esc(product.title)}, ${naira(product.price)}">
      <div class="product-thumb">
        ${product.image ? `<img src="${esc(product.image)}" alt="${esc(product.title)}" loading="lazy" />` : ''}
        ${stockChip(product)}
      </div>
      <div class="product-body">
        <p class="product-title">${esc(product.title)}</p>
        <p class="product-price">${naira(product.price)}</p>
        <p class="product-meta">${out ? stockMeta(product) : `${stockMeta(product)} · ${product.sold || 0} sold`}</p>
      </div>
    </button>`;
}
