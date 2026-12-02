import { SUPPORT_MESSAGE, esc, icon, naira, stockChip, stockMeta, whatsappLink } from '../ui.js';

export function renderStore(state) {
  const store = state.store;
  const products = state.catalog.products;
  const query = state.search.trim().toLowerCase();
  const filtered = query
    ? products.filter((p) => (p.title + ' ' + p.description).toLowerCase().includes(query))
    : products;

  // Cheapest price a shopper can actually pay today, so the hero shows a real figure.
  const prices = products
    .filter((p) => p.stock !== 'out')
    .map((p) => Number(p.price))
    .filter((p) => Number.isFinite(p) && p > 0);
  const fromPrice = prices.length ? Math.min(...prices) : null;
  // How many items a shopper can actually buy right now (excludes sold-out).
  const inStock = products.filter((p) => p.stock !== 'out').length;

  return `
    <header class="store-hero">
      <div class="hero-top">
        <span class="hero-brand"><span class="brand-chip" style="display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(22,10,44,.18);flex:0 0 auto"><img src="assets/oau-mart-mark.svg" alt="" width="20" height="20" style="display:block;width:20px;height:20px" /></span> OAU Mart</span>
        <span class="hero-pill">${icon('shield')} Campus storefront</span>
      </div>

      <div class="vendor-head">
        <span class="avatar3d" aria-hidden="true">
          <span class="avatar3d-cube">
            <span class="f f1"><img src="assets/oau-mart-mark.svg" alt="" width="38" height="38" style="display:block;width:38px;height:38px" /></span>
            <span class="f f2">${icon('store')}</span>
            <span class="f f3">₦</span>
            <span class="f f4">${icon('chat')}</span>
            <span class="f f5">${icon('star')}</span>
            <span class="f f6">OAU</span>
          </span>
        </span>
        <div class="grow">
          <h1 class="vendor-name">${esc(store.name)}</h1>
          <p class="vendor-handle">${esc(store.tagline)}</p>
          <span class="vendor-loc">${icon('pin')} ${esc(store.location)}</span>
        </div>
      </div>

      <div class="vendor-stats">
        <div class="vendor-stat"><strong>${products.length || 0}</strong><span>Items</span></div>
        <div class="vendor-stat">${fromPrice != null
          ? `<strong>${naira(fromPrice)}</strong><span>From</span>`
          : `<strong>Ask</strong><span>Prices</span>`}</div>
        <div class="vendor-stat"><strong>${inStock}</strong><span>In stock</span></div>
        <div class="vendor-stat"><strong>Ask</strong><span>Pickup spot</span></div>
      </div>

      <div class="vendor-actions">
        <button class="btn btn-white" data-action="share-store">${icon('share', 'ic-sm')} Share</button>
        <a class="btn btn-white-ghost" href="${whatsappLink(SUPPORT_MESSAGE)}" target="_blank" rel="noopener">${icon('chat', 'ic-sm')} Chat admin</a>
      </div>
    </header>

    <div class="pad stack" style="padding-top:14px">
      <div class="search">
        ${icon('search')}
        <input
          type="search"
          inputmode="search"
          placeholder="Search items"
          aria-label="Search items in the store"
          data-input="product-search"
          data-focus="product-search"
          value="${esc(state.search)}" />
        ${state.search ? `<button class="search-clear" data-action="clear-product-search" aria-label="Clear search">${icon('close')}</button>` : ''}
      </div>

      <div>
        <div class="section-head">
          <h2 class="section-title">Items for sale</h2>
          <span class="section-note">${filtered.length}${query ? ` of ${products.length}` : ''}</span>
        </div>
        ${productsBody(state, products, filtered)}
      </div>

    </div>
  `;
}

function productsBody(state, products, filtered) {
  if (!products.length) {
    return `<div class="empty">
      <span class="empty-icon">${icon('store')}</span>
      <p class="empty-title">Nothing posted yet</p>
      <p class="empty-text">New items go up every week. Chat the admin on WhatsApp to ask what is available right now.</p>
      <a class="btn btn-wa btn-sm" href="${whatsappLink(SUPPORT_MESSAGE)}" target="_blank" rel="noopener">Chat the admin</a>
    </div>`;
  }

  if (!filtered.length) {
    return `<div class="empty">
      <span class="empty-icon">${icon('search')}</span>
      <p class="empty-title">No item matches “${esc(state.search)}”</p>
      <p class="empty-text">Try a shorter word, or clear the search to see everything in the store.</p>
      <button class="btn btn-soft btn-sm" data-action="clear-product-search">Clear search</button>
    </div>`;
  }

  return `<div class="product-grid">${filtered.map(productCard).join('')}</div>`;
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
        <p class="product-meta">${stockMeta(product)}</p>
      </div>
    </button>`;
}
