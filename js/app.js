import { store, products as fallbackProducts } from './data.js';
import { isCmsConfigured, loadCatalog } from './cms.js';
import { DELIVERY_FEE, LISTING_MESSAGE, ORDER_ENDPOINT, ADMIN_ENDPOINT, ADMIN_TOKEN, esc, icon, naira, SUPPORT_MESSAGE, whatsappLink } from './ui.js';
import { renderStore } from './views/store.js';
import { missingOptions, renderProduct } from './views/product.js';
import {
  buildOrderMessage,
  cartCount,
  cartKey,
  cartLines,
  cartSubtotal,
  newOrderRef,
  optionsLabel,
  renderCart,
} from './views/cart.js';
import { renderAccount } from './views/account.js';
import { copilotIntro, renderCopilot, replyFor } from './views/copilot.js';
import { DEFAULT_FEE, FEES_KEY, addOneMonth, renderSellers, renderSellersGate, isPassSet, isUnlocked, setPass, checkPass, unlock, lock, todayISO } from './views/sellers.js';
import { renderAdmin, renderAdminGate as renderAdminGateFn, isPassSet as adminPassSet, isUnlocked as adminUnlocked, setPass as adminSetPass, checkPass as adminCheckPass, unlock as adminUnlock, lock as adminLock } from './views/admin.js';

/* ------------------------------------------------------------------ state */

const CART_KEY = 'oau-mart-cart-v1';

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(saved)
      ? saved
          .filter((item) => item && item.id && Number(item.qty) > 0)
          .map((item) => ({ id: String(item.id), options: item.options || {}, qty: Math.min(20, Number(item.qty) || 1) }))
      : [];
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  } catch {
    /* private mode — the cart still works for this visit */
  }
}

function loadSellers() {
  try {
    const saved = JSON.parse(localStorage.getItem(FEES_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter((s) => s && s.id && s.name) : [];
  } catch {
    return [];
  }
}

function saveSellers() {
  try {
    localStorage.setItem(FEES_KEY, JSON.stringify(state.sellers));
  } catch {
    /* private mode */
  }
}

const state = {
  route: { name: 'store', id: null },
  store,
  catalog: { status: 'unconfigured', products: fallbackProducts },
  search: '',
  selected: {},
  cart: loadCart(),
  sheet: null,
  sellers: loadSellers(),
  adminImages: [],
  adminBusy: false,
  copilot: {
    open: false,
    messages: [{ from: 'bot', text: copilotIntro() }],
  },
};

const TABS = [
  { key: 'store', label: 'Store', icon: 'store', href: '#/store' },
  { key: 'cart', label: 'Cart', icon: 'store', href: '#/cart' },
  { key: 'sell', label: 'Sell', icon: 'chat', external: whatsappLink(LISTING_MESSAGE) },
  { key: 'account', label: 'Account', icon: 'user', href: '#/account' },
];

const SECTION_OF = { product: 'store', sellers: '' };

/* ----------------------------------------------------------------- router */

function parseRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  return { name: parts[0] || 'store', id: parts[1] || null };
}

function viewHtml() {
  switch (state.route.name) {
    case 'product':
      return renderProduct(state);
    case 'cart':
      return renderCart(state);
    case 'account':
      return renderAccount(state);
    case 'sellers':
      if (!isPassSet()) return renderSellersGate('set');
      if (!isUnlocked()) return renderSellersGate('unlock');
      return renderSellers(state);
    case 'admin':
      if (!adminPassSet()) return renderAdminGateFn('set');
      if (!adminUnlocked()) return renderAdminGateFn('unlock');
      return renderAdmin(state);
    case 'store':
    default:
      return renderStore(state);
  }
}

let lastKey = '';

function paint() {
  const view = document.getElementById('view');
  const active = document.activeElement;
  const focusKey = active && active.dataset ? active.dataset.focus : null;
  const caret = focusKey && typeof active.selectionStart === 'number' ? active.selectionStart : null;

  view.innerHTML = viewHtml();

  const section = SECTION_OF[state.route.name] || state.route.name;
  const inCart = cartCount(state);

  document.getElementById('tabbar').innerHTML = TABS.map((tab) => {
    // The Sell tab is a WhatsApp deep link: sellers message the admin, who posts
    // the item to the catalogue from Sanity. There is no seller login here.
    if (tab.external) {
      return `<a class="tab tab-wa" href="${tab.external}" target="_blank" rel="noopener"
        aria-label="Message the admin on WhatsApp to sell your goods">
        ${icon(tab.icon)}<span>${tab.label}</span>
      </a>`;
    }

    const active = tab.key === section;
    return `<button class="tab${active ? ' active' : ''}" data-action="go" data-href="${tab.href}"
      ${active ? 'aria-current="page"' : ''}>
      ${icon(tab.icon, tab.key === 'cart' && inCart ? 'cart-icon' : '')}<span>${tab.label}</span>
      ${tab.key === 'cart' && inCart ? `<span class="tab-badge">${inCart}</span>` : ''}
    </button>`;
  }).join('');

  if (focusKey) {
    const el = view.querySelector(`[data-focus="${focusKey}"]`);
    if (el) {
      el.focus();
      if (caret != null && el.setSelectionRange) el.setSelectionRange(caret, caret);
    }
  }

  bindGallery(view);
  paintSheet();
  paintCopilot();

  const key = state.route.name + '/' + (state.route.id || '');
  if (key !== lastKey) {
    window.scrollTo(0, 0);
    lastKey = key;
    const viewEl = document.getElementById('view');
    if (viewEl) {
      viewEl.classList.remove('view-enter');
      void viewEl.offsetWidth;
      viewEl.classList.add('view-enter');
      setTimeout(() => viewEl.classList.remove('view-enter'), 320);
    }
  }
}

function bindGallery(view) {
  const gallery = view.querySelector('[data-gallery]');
  if (!gallery) return;
  gallery.addEventListener(
    'scroll',
    () => {
      const index = Math.round(gallery.scrollLeft / Math.max(1, gallery.clientWidth));
      view.querySelectorAll('[data-dots] .dot-item').forEach((dot, i) => {
        dot.classList.toggle('active', i === index);
      });
    },
    { passive: true }
  );
}

/* ------------------------------------------------ brute-force slowdown
   The admin/seller gate is a device-local speed bump, but five wrong tries in
   a row now cost a short wait instead of allowing endless guessing. */

const ATTEMPT_KEY = 'oau-mart-gate-attempts';

function gateState() {
  try {
    return JSON.parse(sessionStorage.getItem(ATTEMPT_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function gateWait(name) {
  const until = Number(gateState()[name + 'Until'] || 0);
  return until > Date.now() ? Math.ceil((until - Date.now()) / 1000) : 0;
}

function gateFail(name) {
  const state_ = gateState();
  const count = (Number(state_[name]) || 0) + 1;
  state_[name] = count >= 5 ? 0 : count;
  if (count >= 5) state_[name + 'Until'] = Date.now() + 30000;
  try {
    sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify(state_));
  } catch {
    /* private mode — the gate still works */
  }
}

function gateReset(name) {
  const state_ = gateState();
  state_[name] = 0;
  delete state_[name + 'Until'];
  try {
    sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify(state_));
  } catch {
    /* private mode */
  }
}

/* ---------------------------------------------------------------- actions */

function go(href) {
  closeSheet();
  if (location.hash === href) paint();
  else location.hash = href;
}

function share({ title, text }) {
  const url = location.origin + location.pathname + location.hash;
  if (navigator.share) {
    navigator.share({ title, text, url }).catch(() => {});
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(`${text} ${url}`)
      .then(() => toast('Link copied — paste it in your class group'))
      .catch(() => toast(url));
    return;
  }
  toast(url);
}

function toast(message) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.innerHTML = `${icon('check')}<span>${esc(message)}</span>`;
  el.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => el.classList.remove('show'), 3000);
}

function selectedFor(id) {
  return state.selected[id] || {};
}

function canOrder(product) {
  return product.stock !== 'out' && missingOptions(product, selectedFor(product.id)).length === 0;
}

function addToCart(product) {
  const key = cartKey({ id: product.id, options: selectedFor(product.id) });
  const existing = state.cart.find((item) => cartKey(item) === key);
  const limit = product.stock === 'low' ? Math.max(1, product.stockCount) : 20;

  if (existing) {
    existing.qty = Math.min(limit, existing.qty + 1);
  } else {
    state.cart.push({ id: product.id, options: { ...selectedFor(product.id) }, qty: 1 });
  }

  saveCart();
  toast(`${product.title} added to cart`);
  paint();
}

function changeQty(key, delta) {
  const item = state.cart.find((entry) => cartKey(entry) === key);
  if (!item) return;
  item.qty = item.qty + delta;
  if (item.qty < 1) {
    state.cart = state.cart.filter((entry) => cartKey(entry) !== key);
  }
  saveCart();
  paint();
}

function removeLine(key) {
  state.cart = state.cart.filter((entry) => cartKey(entry) !== key);
  saveCart();
  paint();
}

function closeSheet() {
  state.sheet = null;
  paintSheet();
}

function handleAction(action, el, event) {
  switch (action) {
    case 'go':
      go(el.dataset.href);
      break;
    case 'back':
      closeSheet();
      if (history.length > 1) history.back();
      else location.hash = '#/store';
      break;

    case 'share-store':
      share({ title: store.name, text: `${store.name} — order campus items on WhatsApp.` });
      break;
    case 'share-product': {
      const product = state.catalog.products.find((p) => p.id === el.dataset.id);
      if (product) share({ title: product.title, text: `${product.title} — ${naira(product.price)} on OAU Mart.` });
      break;
    }

    case 'open-product':
      go('#/product/' + el.dataset.id);
      break;
    case 'pick-option': {
      const id = el.dataset.id;
      state.selected[id] = { ...selectedFor(id), [el.dataset.group]: el.dataset.value };
      paint();
      break;
    }
    case 'add-to-cart': {
      const product = state.catalog.products.find((p) => p.id === el.dataset.id);
      if (!product || !canOrder(product)) return;
      addToCart(product);
      break;
    }
    case 'buy-now': {
      const product = state.catalog.products.find((p) => p.id === el.dataset.id);
      if (!product || !canOrder(product)) return;
      state.sheet = {
        type: 'checkout',
        from: 'product',
        items: [{ id: product.id, options: { ...selectedFor(product.id) }, qty: 1 }],
      };
      paint();
      break;
    }

    case 'cart-inc':
      changeQty(el.dataset.key, 1);
      break;
    case 'cart-dec':
      changeQty(el.dataset.key, -1);
      break;
    case 'cart-remove':
      removeLine(el.dataset.key);
      break;
    case 'clear-cart':
      state.cart = [];
      saveCart();
      toast('Cart emptied');
      paint();
      break;
    case 'checkout':
      if (!state.cart.length) return;
      state.sheet = { type: 'checkout', from: 'cart', items: state.cart.map((item) => ({ ...item })) };
      paint();
      break;

    case 'copilot-toggle':
      state.copilot.open = !state.copilot.open;
      paintCopilot();
      break;
    case 'copilot-close':
      state.copilot.open = false;
      paintCopilot();
      break;
    case 'copilot-ask':
      copilotAsk(el.dataset.text);
      break;
    case 'copilot-open-item':
      state.copilot.open = false;
      paintCopilot();
      go('#/product/' + el.dataset.id);
      break;

    case 'fee-paid': {
      const seller = state.sellers.find((s) => s.id === el.dataset.id);
      if (!seller) return;
      seller.payments = [...(seller.payments || []), todayISO()];
      saveSellers();
      toast(`${seller.name} marked paid — next due ${addOneMonth(seller.payments[seller.payments.length - 1])}`);
      paint();
      break;
    }
    case 'fee-delete': {
      const seller = state.sellers.find((s) => s.id === el.dataset.id);
      state.sellers = state.sellers.filter((s) => s.id !== el.dataset.id);
      saveSellers();
      toast(`${seller ? seller.name : 'Seller'} removed`);
      paint();
      break;
    }

    case 'sellers-lock':
      lock();
      paint();
      break;


    case 'admin-lock':
      adminLock();
      paint();
      break;


    case 'clear-product-search':
      state.search = '';
      paint();
      break;

    case 'sheet-close':
      if (el.classList.contains('sheet-backdrop') && event.target.closest('.sheet')) return;
      closeSheet();
      break;
    default:
      break;
  }
}

/* ----------------------------------------------------------------- sheets */

function sheetHtml() {
  const sheet = state.sheet;
  if (!sheet) return '';

  let body = '';

  if (sheet.type === 'checkout') {
    const lines = sheet.items
      .map((item) => {
        const product = state.catalog.products.find((p) => p.id === item.id);
        if (!product) return null;
        return { item, product, key: cartKey(item), lineTotal: product.price * item.qty };
      })
      .filter(Boolean);

    if (!lines.length) return '';
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);

    body = `
      <p class="sheet-title">Send your order</p>
      <form class="sheet-body" data-form="checkout" novalidate>
        <div class="co-lines">
          ${lines
            .map(
              (line) => `<div class="co-line">
                <span class="co-line-title">${esc(line.product.title)}</span>
                <span class="co-line-meta">${optionsLabel(line.item) ? esc(optionsLabel(line.item)) + ' · ' : ''}× ${line.item.qty}</span>
                <span class="co-line-price">${naira(line.lineTotal)}</span>
              </div>`
            )
            .join('')}
          <div class="co-line co-line-total"><span>Subtotal</span><span>${naira(subtotal)}</span></div>
        </div>

        <label class="field">
          <span>Your name</span>
          <input name="name" type="text" autocomplete="name" placeholder="e.g. Chidera Okafor" required />
        </label>
        <label class="field">
          <span>WhatsApp number</span>
          <input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="e.g. 0803 123 4567" required />
        </label>

        <p class="field-label">Delivery</p>
        <label class="choice">
          <input type="radio" name="delivery" value="pickup" checked />
          <span>Pickup on campus · free</span>
        </label>
        <label class="choice">
          <input type="radio" name="delivery" value="rider" />
          <span>Campus rider · ${naira(DELIVERY_FEE)}</span>
        </label>

        <p class="field-label">Payment</p>
        <label class="choice">
          <input type="radio" name="payment" value="delivery" checked />
          <span>Pay on delivery · cash or transfer when you get it</span>
        </label>
        <label class="choice">
          <input type="radio" name="payment" value="before" />
          <span>Transfer before delivery</span>
        </label>

        <label class="field">
          <span>Address for the rider (hall and block)</span>
          <input name="address" type="text" placeholder="e.g. Moremi Hall, Block B" />
        </label>
        <label class="field">
          <span>Note for the admin (optional)</span>
          <textarea name="note" rows="2" placeholder="e.g. I need it before Friday"></textarea>
        </label>

        <p class="form-error" id="co-error" hidden></p>

        <button class="btn btn-wa btn-block" type="submit" style="margin-top:12px">
          ${icon('send', 'ic-sm')} Send order on WhatsApp
        </button>
        <p class="sheet-note">
          WhatsApp opens with your order already written out — just press send. The admin confirms the total with you there.
        </p>
      </form>`;
  }

  return `<div class="sheet-backdrop" data-action="sheet-close">
    <div class="sheet" role="dialog" aria-modal="true" aria-label="Send your order">
      <div class="sheet-handle"></div>
      ${body}
    </div>
  </div>`;
}

/* --------------------------------------------------------------- copilot */

function paintCopilot() {
  let root = document.getElementById('copilot-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'copilot-root';
    document.body.appendChild(root);
  }
  root.innerHTML = renderCopilot(state);
  const box = root.querySelector('[data-copilot-messages]');
  if (box) box.scrollTop = box.scrollHeight;
}

function copilotAsk(text) {
  const body = String(text || '').trim();
  if (!body) return;
  state.copilot.messages.push({ from: 'me', text: body });
  replyFor(body, state).forEach((reply) => state.copilot.messages.push({ from: 'bot', ...reply }));
  paintCopilot();
}

function paintSheet() {
  let root = document.getElementById('sheet-root');
  if (!state.sheet) {
    if (root) root.innerHTML = '';
    return;
  }
  if (!root) {
    root = document.createElement('div');
    root.id = 'sheet-root';
    document.body.appendChild(root);
  }
  root.innerHTML = sheetHtml();
}

/* --------------------------------------------------------------- checkout */

async function submitCheckout(form, sheet) {
  const data = new FormData(form);
  const name = String(data.get('name') || '').trim();
  const phone = String(data.get('phone') || '').trim();
  const delivery = data.get('delivery') === 'rider' ? 'rider' : 'pickup';
  const payment = data.get('payment') === 'before' ? 'before' : 'delivery';
  const address = String(data.get('address') || '').trim();
  const note = String(data.get('note') || '').trim();

  const lines = sheet.items
    .map((item) => {
      const product = state.catalog.products.find((p) => p.id === item.id);
      if (!product) return null;
      return { item, product, key: cartKey(item), lineTotal: product.price * item.qty };
    })
    .filter(Boolean);

  const problem = !lines.length
    ? 'Your cart is empty — add an item first.'
    : name.length < 2
    ? 'Please type your name so the admin knows who is ordering.'
    : phone.replace(/\D/g, '').length < 10
    ? 'Please type a WhatsApp number the admin can reach you on.'
    : delivery === 'rider' && address.length < 4
    ? 'Add your hall and block so the rider can find you.'
    : '';

  if (problem) {
    const error = form.querySelector('#co-error');
    if (error) {
      error.textContent = problem;
      error.hidden = false;
    }
    return;
  }

  const ref = newOrderRef();
  const button = form.querySelector('button[type="submit"]');
  const buttonLabel = button ? button.innerHTML : '';

  if (button) {
    button.disabled = true;
    button.textContent = 'Sending…';
  }

  // The order is emailed to the admin by the site's own endpoint. If email is
  // not set up (or the network drops), fall back to the WhatsApp order so a
  // buyer is never stuck.
  let emailed = false;
  try {
    const response = await fetch(ORDER_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ref,
        name,
        phone,
        delivery,
        payment,
        address,
        note,
        items: lines.map((line) => ({
          title: line.product.title,
          options: optionsLabel(line.item),
          qty: line.item.qty,
          price: line.product.price,
        })),
      }),
    });
    emailed = response.ok;
  } catch {
    emailed = false;
  }

  if (button) {
    button.disabled = false;
    button.innerHTML = buttonLabel;
  }

  if (sheet.from === 'cart') {
    state.cart = [];
    saveCart();
  }

  closeSheet();

  if (emailed) {
    toast(`Order ${ref} sent — the admin has your details`);
    go('#/store');
    return;
  }

  const message = buildOrderMessage({ ref, lines, buyer: name, phone, delivery, payment, address, note });
  toast(`Order ${ref} ready — press send in WhatsApp`);
  go('#/store');
  window.location.href = whatsappLink(message);
}

/* --------------------------------------------------------- admin publish */

async function submitAdminPublish(form) {
  const data = new FormData(form);
  const title = String(data.get('title') || '').trim();
  const price = Number(data.get('price')) || 0;
  const stock = String(data.get('stock') || 'in');
  const stockCount = Number(data.get('stockCount')) || 0;
  const description = String(data.get('description') || '').trim();
  const detailsRaw = String(data.get('details') || '').trim();
  const details = detailsRaw ? detailsRaw.split('\n').map((s) => s.trim()).filter(Boolean) : [];
  const published = data.get('published') != null;

  const errorEl = form.querySelector('#admin-error');
  const statusEl = form.querySelector('#admin-status');
  const button = form.querySelector('button[type="submit"]');
  const buttonLabel = button ? button.innerHTML : '';

  const showErr = (msg) => {
    if (errorEl) { errorEl.textContent = msg; errorEl.hidden = false; }
    if (statusEl) statusEl.hidden = true;
  };
  const showStatus = (msg) => {
    if (statusEl) { statusEl.textContent = msg; statusEl.hidden = false; }
    if (errorEl) errorEl.hidden = true;
  };

  if (title.length < 2) { showErr('Please add a product name.'); return; }
  if (price <= 0) { showErr('Please add a price.'); return; }
  if (!state.adminImages || !state.adminImages.length) { showErr('Please choose at least one photo.'); return; }

  if (button) { button.disabled = true; button.textContent = 'Publishing…'; }
  showStatus('Uploading photo…');

  try {
    // 1. upload all images
    showStatus(`Uploading ${state.adminImages.length} photo${state.adminImages.length === 1 ? '' : 's'}…`);
    const uploads = await Promise.all(
      state.adminImages.map((img) =>
        fetch(ADMIN_ENDPOINT + 'admin/upload-image', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-admin-token': ADMIN_TOKEN },
          body: JSON.stringify({ filename: img.filename, mimetype: img.mimetype, data: img.data }),
        }).then(async (r) => {
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.assetRef) throw new Error(j.error || 'Image upload failed.');
          return j.assetRef;
        })
      )
    );

    showStatus('Creating product…');
    const prodRes = await fetch(ADMIN_ENDPOINT + 'admin/create-product', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-admin-token': ADMIN_TOKEN },
      body: JSON.stringify({
        title,
        price,
        stock,
        stockCount,
        description,
        details,
        imageAssetRefs: uploads,
        published,
      }),
    });
    const prodJson = await prodRes.json().catch(() => ({}));
    if (!prodRes.ok || !prodJson.ok) {
      throw new Error(prodJson.error || 'Could not create product.');
    }

    state.adminImages = [];
    showStatus('');
    toast(`${title} published`);
    // reset form
    form.reset();
    paint();
  } catch (err) {
    showErr(err && err.message ? err.message : 'Something went wrong.');
  } finally {
    if (button) { button.disabled = false; button.innerHTML = buttonLabel; }
  }
}

/* --------------------------------------------------------------- listeners */

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  handleAction(el.dataset.action, el, event);
});

document.addEventListener('input', (event) => {
  const target = event.target;
  if (!target.dataset || target.dataset.input !== 'product-search') return;
  state.search = target.value;
  paint();
});

document.addEventListener('change', (event) => {
  const target = event.target;
  if (!target || !target.dataset || target.dataset.adminImage == null) return;
  const remaining = 5 - (state.adminImages || []).length;
  const picked = Array.from(target.files || []);
  const imagesOnly = picked.filter((file) => file.type.startsWith('image/'));

  if (picked.length && !imagesOnly.length) {
    toast('Please choose image files only');
    target.value = '';
    return;
  }

  const tooBig = imagesOnly.find((file) => file.size > 8 * 1024 * 1024);
  if (tooBig) {
    toast(`${tooBig.name} is too large — use photos under 8MB`);
    target.value = '';
    return;
  }

  if (!remaining) {
    toast('You already picked 5 photos');
    target.value = '';
    return;
  }

  const files = imagesOnly.slice(0, remaining);
  if (!files.length) return;
  let done = 0;
  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      const base64 = comma >= 0 ? result.slice(comma + 1) : result;
      state.adminImages = [...(state.adminImages || []), { filename: file.name, mimetype: file.type || 'image/jpeg', data: base64, dataUrl: result }].slice(0, 5);
      done++;
      if (done === files.length) paint();
    };
    reader.readAsDataURL(file);
  });
});

document.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  if (form.dataset.form === 'checkout' && state.sheet && state.sheet.type === 'checkout') {
    submitCheckout(form, state.sheet);
    return;
  }

  if (form.dataset.form === 'sellers-set') {
    const data = new FormData(form);
    const pass = String(data.get('pass') || '');
    const confirm = String(data.get('confirm') || '');
    if (pass.length < 4) { toast('Password must be at least 4 characters'); return; }
    if (pass !== confirm) { toast('Passwords do not match'); paint(); return; }
    setPass(pass);
    unlock();
    toast('Password set');
    paint();
    return;
  }

  if (form.dataset.form === 'sellers-unlock') {
    const wait = gateWait('sellers');
    if (wait) {
      toast(`Too many tries — wait ${wait}s`);
      return;
    }
    const data = new FormData(form);
    const pass = String(data.get('pass') || '');
    if (checkPass(pass)) {
      gateReset('sellers');
      unlock();
      paint();
    } else {
      gateFail('sellers');
      toast('Wrong password');
      // re-render gate with error
      const view = document.getElementById('view');
      if (view) view.innerHTML = renderSellersGate('unlock', 'Wrong password. Try again.');
    }
    return;
  }

  if (form.dataset.form === 'admin-set') {
    const data = new FormData(form);
    const pass = String(data.get('pass') || '');
    const confirm = String(data.get('confirm') || '');
    if (pass.length < 4) { toast('Password must be at least 4 characters'); return; }
    if (pass !== confirm) { toast('Passwords do not match'); paint(); return; }
    adminSetPass(pass);
    adminUnlock();
    toast('Password set');
    paint();
    return;
  }

  if (form.dataset.form === 'admin-unlock') {
    const wait = gateWait('admin');
    if (wait) {
      toast(`Too many tries — wait ${wait}s`);
      return;
    }
    const data = new FormData(form);
    const pass = String(data.get('pass') || '');
    if (adminCheckPass(pass)) {
      gateReset('admin');
      adminUnlock();
      paint();
    } else {
      gateFail('admin');
      toast('Wrong password');
      const view = document.getElementById('view');
      if (view) view.innerHTML = renderAdminGateFn('unlock', 'Wrong password. Try again.');
    }
    return;
  }

  if (form.dataset.form === 'admin-publish') {
    submitAdminPublish(form);
    return;
  }

  if (form.dataset.form === 'fee-add') {
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const amount = Number(data.get('amount')) || DEFAULT_FEE;
    const paidOn = String(data.get('paidOn') || '') || todayISO();

    if (name.length < 2 || phone.replace(/\D/g, '').length < 7) {
      toast('Add a seller name and a WhatsApp number');
      return;
    }

    state.sellers = [...state.sellers, { id: 's' + Date.now(), name, phone, amount, payments: [paidOn] }];
    saveSellers();
    toast(`${name} added — next payment ${addOneMonth(paidOn)}`);
    paint();
    return;
  }

  if (form.dataset.form === 'copilot') {
    const input = form.querySelector('input[name="message"]');
    copilotAsk(input ? input.value : '');
    if (input) input.value = '';
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.sheet) closeSheet();
});

window.addEventListener('hashchange', () => {
  state.route = parseRoute();
  paint();
});

/* -------------------------------------------------------------------- boot */

async function boot() {
  // Splash: skip instantly for repeat visits or reduced-motion users.
  const splash = document.getElementById('splash');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = sessionStorage.getItem('oau-splash-seen') === '1';
  const skip = reduced || seen;
  if (splash) {
    if (skip) {
      splash.classList.add('splash-done');
    } else {
      setTimeout(() => splash.classList.add('splash-done'), 1200);
    }
    splash.addEventListener('click', () => splash.classList.add('splash-done'));
    sessionStorage.setItem('oau-splash-seen', '1');
  }

  state.route = parseRoute();
  paint();

  const catalog = await loadCatalog(fallbackProducts);
  state.catalog = catalog;
  paint();

  if (!isCmsConfigured()) {
    console.info('[OAU Mart] No catalogue project configured — using the fallback list.');
  }
}

boot();
