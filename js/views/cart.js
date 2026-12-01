import { DELIVERY_FEE, esc, icon, naira, topBar } from '../ui.js';

export const cartKey = (item) =>
  item.id + '|' + Object.keys(item.options || {}).sort().map((k) => k + '=' + item.options[k]).join(',');

export function cartLines(state) {
  return state.cart
    .map((item) => {
      const product = state.catalog.products.find((p) => p.id === item.id);
      if (!product) return null;
      return { item, product, key: cartKey(item), lineTotal: product.price * item.qty };
    })
    .filter(Boolean);
}

export const cartCount = (state) => state.cart.reduce((n, item) => n + item.qty, 0);
export const cartSubtotal = (state) => cartLines(state).reduce((sum, line) => sum + line.lineTotal, 0);

export const optionsLabel = (item) =>
  Object.entries(item.options || {})
    .map(([name, value]) => `${name}: ${value}`)
    .join(' · ');

function lineTitle(line) {
  const options = optionsLabel(line.item);
  return options ? `${line.product.title} (${options})` : line.product.title;
}

export function renderCart(state) {
  const lines = cartLines(state);
  const count = cartCount(state);
  const subtotal = cartSubtotal(state);

  if (!lines.length) {
    return `
      ${topBar({ title: 'Your cart', sub: 'Nothing here yet' })}
      <div class="pad" style="padding-top:20px">
        <div class="empty">
          <span class="empty-icon">${icon('store')}</span>
          <p class="empty-title">Your cart is empty</p>
          <p class="empty-text">Browse the store and add the items you want. You send the order to the admin on WhatsApp at the end.</p>
          <button class="btn btn-soft btn-sm" data-action="go" data-href="#/store">Browse the store</button>
        </div>
      </div>`;
  }

  return `
    ${topBar({
      title: 'Your cart',
      sub: `${count} item${count === 1 ? '' : 's'} · ${naira(subtotal)}`,
      actions: `<button class="icon-btn ghost" data-action="clear-cart" aria-label="Empty the cart">${icon('close')}</button>`,
    })}

    <div class="pad stack" style="padding-top:14px">
      ${lines
        .map(
          (line) => `
        <article class="card cart-item">
          ${line.product.image ? `<img class="cart-thumb" src="${esc(line.product.image)}" alt="" />` : ''}
          <div class="grow">
            <p class="cart-title">${esc(line.product.title)}</p>
            ${optionsLabel(line.item) ? `<p class="cart-meta">${esc(optionsLabel(line.item))}</p>` : ''}
            <div class="row-between" style="margin-top:9px">
              <div class="stepper">
                <button class="step" data-action="cart-dec" data-key="${esc(line.key)}" aria-label="Remove one ${esc(line.product.title)}">−</button>
                <span class="step-value">${line.item.qty}</span>
                <button class="step" data-action="cart-inc" data-key="${esc(line.key)}" aria-label="Add one more ${esc(line.product.title)}">+</button>
              </div>
              <span class="cart-price">${naira(line.lineTotal)}</span>
            </div>
          </div>
          <button class="cart-remove" data-action="cart-remove" data-key="${esc(line.key)}" aria-label="Remove ${esc(line.product.title)}">${icon('close', 'ic-sm')}</button>
        </article>`
        )
        .join('')}

      <div class="card">
        <div class="sheet-row"><span class="muted">Subtotal</span><span>${naira(subtotal)}</span></div>
        <div class="sheet-row"><span class="muted">Delivery</span><span>Pickup free · rider ${naira(DELIVERY_FEE)}</span></div>
        <div class="sheet-row"><span class="muted">Payment</span><span>On delivery</span></div>
        <button class="btn btn-wa btn-block" style="margin-top:12px" data-action="checkout">
          ${icon('chat', 'ic-sm')} Send order on WhatsApp
        </button>
        <p class="sheet-note">
          You choose pickup or delivery on the next step, and pay when you get your item. The admin confirms everything in the WhatsApp chat.
        </p>
      </div>
    </div>`;
}

export function buildOrderMessage({ ref, lines, buyer, phone, delivery, payment, address, note }) {
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const fee = delivery === 'rider' ? DELIVERY_FEE : 0;

  const items = lines
    .map((line, index) => `${index + 1}. ${lineTitle(line)} × ${line.item.qty} — ${naira(line.lineTotal)}`)
    .join('\n');

  return [
    `New OAU Mart order ${ref}`,
    '',
    items,
    '',
    `Subtotal: ${naira(subtotal)}`,
    `Delivery: ${delivery === 'rider' ? 'Campus rider — ' + naira(fee) : 'Pickup — free'}`,
    `Total: ${naira(subtotal + fee)}`,
    '',
    `Name: ${buyer}`,
    `WhatsApp: ${phone}`,
    delivery === 'rider' ? `Deliver to: ${address}` : `Pickup: I will collect on campus`,
    `Payment: ${payment === 'before' ? 'Bank transfer before delivery' : 'Pay on delivery'}`,
    note ? `Note: ${note}` : '',
  ]
    .filter((line) => line !== undefined)
    .join('\n')
    .trim();
}

export function newOrderRef() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 5; i += 1) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return 'OM-' + out;
}
