import { esc, icon, naira, stockChip } from '../ui.js';

export function renderProduct(state) {
  const product = state.catalog.products.find((p) => p.id === state.route.id);
  if (!product) {
    return `
      <header class="topbar">
        <button class="icon-btn ghost" data-action="go" data-href="#/store" aria-label="Back to store">${icon('back')}</button>
        <div class="grow"><h1 class="topbar-title">Item</h1></div>
      </header>
      <div class="pad" style="padding-top:16px">
        <div class="empty">
          <span class="empty-icon">${icon('search')}</span>
          <p class="empty-title">Item not found</p>
          <p class="empty-text">It may have been sold or taken down by the admin.</p>
          <button class="btn btn-soft btn-sm" data-action="go" data-href="#/store">Back to store</button>
        </div>
      </div>`;
  }

  const selected = state.selected[product.id] || {};
  const missing = missingOptions(product, selected);
  const soldOut = product.stock === 'out';
  const blocked = soldOut || missing.length > 0;

  return `
    <header class="topbar">
      <button class="icon-btn ghost" data-action="back" aria-label="Go back">${icon('back')}</button>
      <div class="grow">
        <h1 class="topbar-title">Item</h1>
        <p class="topbar-sub">${esc(product.title)}</p>
      </div>
      <div class="topbar-actions">
        <button class="icon-btn" data-action="share-product" data-id="${esc(product.id)}" aria-label="Share this item">${icon('share')}</button>
      </div>
    </header>

    <div class="gallery" data-gallery>${productGallery(product)}</div>

    <div class="detail-wrap stack">
      <div>
        <div class="row-between" style="align-items:flex-start">
          <h1 class="detail-title grow">${esc(product.title)}</h1>
          ${stockChip(product)}
        </div>
        <p class="detail-price">${naira(product.price)}</p>
        <p class="stock-line">
          ${icon('truck', 'ic-sm')}
          ${soldOut ? 'Out of stock — ask the admin about the next drop' : `${product.stockCount} available`}
          <span style="margin-left:auto">Order on WhatsApp</span>
        </p>
      </div>

      <p class="detail-desc">${esc(product.description)}</p>

      ${
        product.details && product.details.length
          ? `<ul class="detail-list">${product.details.map((d) => `<li>${icon('check')}<span>${esc(d)}</span></li>`).join('')}</ul>`
          : ''
      }

      ${(product.options || [])
        .map(
          (group) => `
        <div class="option-group">
          <div class="option-label">
            ${esc(group.name)}
            ${group.required ? '<span class="req">Required</span>' : ''}
            <span class="option-value">${selected[group.name] ? esc(selected[group.name]) : 'Select one'}</span>
          </div>
          <div class="opt-row" role="group" aria-label="${esc(group.name)}">
            ${group.values
              .map(
                (value) => `<button
                  class="opt${selected[group.name] === value ? ' selected' : ''}"
                  data-action="pick-option"
                  data-id="${esc(product.id)}"
                  data-group="${esc(group.name)}"
                  data-value="${esc(value)}"
                  aria-pressed="${selected[group.name] === value}"
                  ${soldOut ? 'disabled' : ''}>${esc(value)}</button>`
              )
              .join('')}
          </div>
        </div>`
        )
        .join('')}

      <div class="action-bar">
        ${
          soldOut
            ? `<p class="action-note">${icon('alert')} Sold out — chat the admin to ask about the next drop.</p>`
            : missing.length
            ? `<p class="action-note">${icon('alert')} Select ${missing.map(esc).join(' and ')} to continue.</p>`
            : `<p class="action-note ok">${icon('check')} Ready — order it on WhatsApp, collect on campus.</p>`
        }
        <div class="action-buttons">
          <button class="btn btn-outline" data-action="add-to-cart" data-id="${esc(product.id)}" ${blocked ? 'disabled' : ''}>
            Add to cart
          </button>
          <button class="btn btn-primary" data-action="buy-now" data-id="${esc(product.id)}" ${blocked ? 'disabled' : ''}>
            Order now
          </button>
        </div>
      </div>
    </div>
  `;
}

function productGallery(product) {
  const images = (Array.isArray(product.gallery) && product.gallery.length
    ? product.gallery
    : [product.image].filter(Boolean));
  const title = product.title;

  let slides;
  if (images.length > 1) {
    slides = images.map(
      (src, i) => `<div class="gal-slide"><img src="${esc(src)}" alt="${esc(title)} photo ${i + 1}" loading="${i === 0 ? 'eager' : 'lazy'}" decoding="async" /></div>`
    );
  } else {
    const image = images[0] || '';
    slides = [`<div class="gal-slide"><img src="${esc(image)}" alt="${esc(title)}" decoding="async" /></div>`];
    slides.push(
      `<div class="gal-slide zoom" style="background-image:url('${esc(image)}');background-size:190%;background-position:34% 36%" role="img" aria-label="${esc(title)} detail"></div>`,
      `<div class="gal-slide zoom" style="background-image:url('${esc(image)}');background-size:250%;background-position:66% 62%" role="img" aria-label="${esc(title)} close-up"></div>`
    );
  }

  return slides.join('') + '<div class="gal-dots" data-dots>' +
    slides.map((_, i) => `<span class="dot-item${i === 0 ? ' active' : ''}"></span>`).join('') +
    '</div>';
}

export function missingOptions(product, selected = {}) {
  return (product.options || [])
    .filter((group) => group.required !== false && !selected[group.name])
    .map((group) => group.name);
}
