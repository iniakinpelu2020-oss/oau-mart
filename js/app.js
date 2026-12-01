import {
  vendor as sampleVendor,
  products as sampleProducts,
  orders as seedOrders,
  chats as seedChats,
  dashboard,
  payouts as seedPayouts,
  setupChecklist,
} from './data.js';
import { isCmsConfigured, loadCatalog } from './cms.js';
import { esc, icon, naira } from './ui.js';
import { renderStore } from './views/store.js';
import { missingOptions, renderProduct } from './views/product.js';
import { renderOrders } from './views/orders.js';
import { renderChats, renderThread } from './views/chats.js';
import { renderDashboard } from './views/dashboard.js';
import { renderPayouts } from './views/payouts.js';
import { renderAccount } from './views/account.js';

/* ------------------------------------------------------------------ state */

const state = {
  route: { name: 'store', id: null },
  catalog: { source: 'sample', vendor: sampleVendor, products: sampleProducts },
  orders: seedOrders.map((o) => ({ ...o })),
  chats: seedChats.map((c) => ({ ...c, messages: c.messages.map((m) => ({ ...m })) })),
  payouts: seedPayouts,
  tasks: dashboard.tasks.map((t) => ({ ...t })),
  checklist: setupChecklist.map((item) => ({ ...item })),
  search: '',
  chatSearch: '',
  draft: '',
  cart: [],
  selected: {},
  ordersFilter: 'to-send',
  chatsTab: 'questions',
  chatsFilter: 'all',
  statsRange: '7d',
  sheet: null,
};

const TABS = [
  { key: 'store', label: 'Store', icon: 'store', href: '#/store' },
  { key: 'orders', label: 'Orders', icon: 'receipt', href: '#/orders' },
  { key: 'chats', label: 'Chats', icon: 'chat', href: '#/chats' },
  { key: 'dashboard', label: 'Home', icon: 'chart', href: '#/dashboard' },
  { key: 'account', label: 'Account', icon: 'user', href: '#/account' },
];

const SECTION_OF = { product: 'store', payouts: 'dashboard', chats: 'chats', orders: 'orders' };

/* ----------------------------------------------------------------- router */

function parseRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  return { name: parts[0] || 'store', id: parts[1] || null };
}

function viewHtml() {
  switch (state.route.name) {
    case 'product':
      return renderProduct(state);
    case 'orders':
      return renderOrders(state);
    case 'chats':
      return state.route.id ? renderThread(state) : renderChats(state);
    case 'dashboard':
      return renderDashboard(state);
    case 'payouts':
      return renderPayouts(state);
    case 'account':
      return renderAccount(state);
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

  if (state.route.name === 'chats' && state.route.id) {
    const chat = state.chats.find((c) => c.id === state.route.id);
    if (chat) chat.unread = false;
  }

  view.innerHTML = viewHtml();

  const section = SECTION_OF[state.route.name] || state.route.name;
  document.getElementById('tabbar').innerHTML = TABS.map(
    (tab) => `<button class="tab${tab.key === section ? ' active' : ''}" data-action="go" data-href="${tab.href}"
      ${tab.key === section ? 'aria-current="page"' : ''}>
      ${icon(tab.icon)}<span>${tab.label}</span>
    </button>`
  ).join('');

  if (focusKey) {
    const el = view.querySelector(`[data-focus="${focusKey}"]`);
    if (el) {
      el.focus();
      if (caret != null && el.setSelectionRange) el.setSelectionRange(caret, caret);
    }
  }

  bindGallery(view);

  const messages = view.querySelector('[data-messages]');
  if (messages) messages.scrollTop = messages.scrollHeight;

  paintSheet();

  const key = state.route.name + '/' + (state.route.id || '');
  if (key !== lastKey) {
    window.scrollTo(0, 0);
    lastKey = key;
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
  toast._timer = setTimeout(() => el.classList.remove('show'), 2600);
}

function selectedFor(id) {
  return state.selected[id] || {};
}

function canCheckout(product) {
  return product.stock !== 'out' && missingOptions(product, selectedFor(product.id)).length === 0;
}

function sendMessage(text) {
  const chat = state.chats.find((c) => c.id === state.route.id);
  const body = String(text || '').trim();
  if (!chat || !body) return;
  chat.messages.push({ from: 'me', text: body, time: 'Just now' });
  chat.lastMessage = body;
  chat.time = 'Now';
  state.draft = '';
  paint();
}

function chatForOrder(order) {
  let chat = state.chats.find((c) => c.name === order.buyer);
  if (!chat) {
    chat = {
      id: 'order-' + order.id,
      type: 'orders',
      name: order.buyer,
      initials: order.initials,
      unread: false,
      tags: [],
      lastMessage: order.item,
      time: 'Now',
      messages: [
        { from: 'them', text: `Hi Tomi, I'm the buyer for ${order.id} (${order.item}).`, time: 'Just now' },
      ],
    };
    state.chats.unshift(chat);
  }
  return chat;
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
      share({
        title: state.catalog.vendor.name,
        text: `${state.catalog.vendor.name} on OAU Storefront — ${state.catalog.vendor.location} pickup.`,
      });
      break;
    case 'share-product': {
      const product = state.catalog.products.find((p) => p.id === el.dataset.id);
      if (product) share({ title: product.title, text: `${product.title} — ${naira(product.price)} on ${state.catalog.vendor.name}.` });
      break;
    }
    case 'share-referral':
      share({ title: 'OAU Storefront', text: 'Sell on OAU Storefront with my code TOMI-OAU — we both get ₦1,500.' });
      break;
    case 'copy-referral':
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText('TOMI-OAU').then(
          () => toast('Referral code copied'),
          () => toast('Your code: TOMI-OAU')
        );
      } else {
        toast('Your code: TOMI-OAU');
      }
      break;

    case 'message-vendor':
      state.sheet = { type: 'message' };
      paint();
      break;
    case 'send-vendor-message': {
      const input = document.getElementById('sheet-message');
      const text = input ? input.value.trim() : '';
      if (!text) {
        toast('Type a message first');
        return;
      }
      closeSheet();
      toast('Message sent to ' + state.catalog.vendor.name);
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
      if (!product || !canCheckout(product)) return;
      state.cart.push({ id: product.id, options: selectedFor(product.id) });
      toast(`${product.title} added — ${state.cart.length} item${state.cart.length > 1 ? 's' : ''} in cart`);
      break;
    }
    case 'buy-now': {
      const product = state.catalog.products.find((p) => p.id === el.dataset.id);
      if (!product || !canCheckout(product)) return;
      state.sheet = { type: 'checkout', id: product.id };
      paint();
      break;
    }
    case 'place-order': {
      const product = state.catalog.products.find((p) => p.id === el.dataset.id);
      closeSheet();
      if (product) toast(`${naira(product.price)} order placed for ${product.title} — demo only`);
      break;
    }

    case 'clear-product-search':
      state.search = '';
      paint();
      break;
    case 'clear-chat-search':
      state.chatSearch = '';
      paint();
      break;

    case 'orders-filter':
      state.ordersFilter = el.dataset.value;
      paint();
      break;
    case 'order-advance': {
      const order = state.orders.find((o) => o.id === el.dataset.id);
      if (!order) break;
      if (order.status === 'to-send') {
        order.status = 'on-the-way';
        toast(`${order.id} marked on the way to ${order.buyer.split(' ')[0]}`);
      } else if (order.status === 'on-the-way') {
        order.status = 'done';
        toast(`${order.id} delivered — ${naira(order.amount)} now held safely`);
      }
      paint();
      break;
    }
    case 'order-chat': {
      const order = state.orders.find((o) => o.id === el.dataset.id);
      if (!order) break;
      const chat = chatForOrder(order);
      state.chatsTab = 'orders';
      go('#/chats/' + chat.id);
      break;
    }

    case 'chats-tab':
      state.chatsTab = el.dataset.value;
      paint();
      break;
    case 'chats-filter':
      state.chatsFilter = el.dataset.value;
      paint();
      break;
    case 'open-chat':
      go('#/chats/' + el.dataset.id);
      break;
    case 'quick-reply':
      sendMessage(el.dataset.text);
      break;

    case 'stats-range':
      state.statsRange = el.dataset.value;
      paint();
      break;
    case 'toggle-task': {
      const task = state.tasks.find((t) => t.id === el.dataset.id);
      if (!task) break;
      task.done = !task.done;
      paint();
      break;
    }

    case 'setup-item': {
      const item = state.checklist.find((i) => i.id === el.dataset.id);
      if (!item) break;
      if (item.done) {
        toast(item.label + ' is already complete');
      } else {
        item.done = true;
        item.detail = item.id === 'pickup' ? 'Added: Awo Hall gate' : item.detail;
        toast(item.label + ' added');
        paint();
      }
      break;
    }

    case 'withdraw':
      toast(`${naira(state.payouts.balance.heldSafely)} payout requested to ${state.payouts.bank.name} (demo)`);
      break;
    case 'change-bank':
      toast('Bank changes need a fresh NIN check — coming in the demo build');
      break;
    case 'edit-profile':
      toast('Profile editing is managed in the vendor settings');
      break;
    case 'help':
      toast('Support: support@oaustorefront.ng · replies within a day');
      break;
    case 'add-product':
      state.sheet = { type: 'add-product' };
      paint();
      break;
    case 'retry-cms':
      refreshCatalog(true);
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
    const product = state.catalog.products.find((p) => p.id === sheet.id);
    if (!product) return '';
    const chosen = Object.entries(selectedFor(product.id))
      .map(([name, value]) => `${esc(name)}: ${esc(value)}`)
      .join(' · ');
    body = `
      <p class="sheet-title">Checkout</p>
      <div class="sheet-body">
        <div class="row" style="align-items:center;gap:11px">
          <img src="${esc(product.image)}" alt="" style="width:54px;height:54px;border-radius:12px;object-fit:cover" />
          <div class="grow">
            <p class="order-buyer">${esc(product.title)}</p>
            <p class="order-id">${chosen || 'No options'}</p>
          </div>
          <span class="order-amount">${naira(product.price)}</span>
        </div>
        <div style="margin-top:12px">
          <div class="sheet-row"><span class="muted">Pickup</span><span>${esc(state.catalog.vendor.location)}</span></div>
          <div class="sheet-row"><span class="muted">Delivery</span><span>Campus rider · ₦700</span></div>
          <div class="sheet-row"><span class="muted">Buyer protection</span><span>Money held safely</span></div>
          <div class="sheet-row"><span>Total</span><span class="sheet-total">${naira(product.price)}</span></div>
        </div>
        <button class="btn btn-primary btn-block" style="margin-top:14px" data-action="place-order" data-id="${esc(product.id)}">
          Place order · ${naira(product.price)}
        </button>
        <p class="sheet-note">Demo checkout — no payment is taken and no card details are entered. Payments in the real app are handled by the platform.</p>
      </div>`;
  }

  if (sheet.type === 'message') {
    body = `
      <p class="sheet-title">Message ${esc(state.catalog.vendor.name)}</p>
      <div class="sheet-body">
        <textarea id="sheet-message" placeholder="Hi Tomi, is this still available?"></textarea>
        <div class="row" style="margin-top:10px;gap:8px">
          <button class="btn btn-outline grow" data-action="sheet-close">Cancel</button>
          <button class="btn btn-primary grow" data-action="send-vendor-message">${icon('send', 'ic-sm')} Send</button>
        </div>
        <p class="sheet-note">Messages go straight to the vendor's chat. Replies usually come within 12 minutes.</p>
      </div>`;
  }

  if (sheet.type === 'add-product') {
    body = `
      <p class="sheet-title">Add a product</p>
      <div class="sheet-body">
        <p class="small" style="color:var(--ink-soft);line-height:1.6">
          Products live in your store CMS, so photos and prices stay in one place. Publish a
          <strong>product</strong> document with a title, price, stock status and options, and it appears here automatically.
        </p>
        <div class="sheet-row" style="margin-top:10px"><span class="muted">Catalog source</span><span>${state.catalog.source === 'cms' ? 'Live CMS' : 'Sample data'}</span></div>
        <div class="sheet-row"><span class="muted">File uploads</span><span>Not in this app</span></div>
        <button class="btn btn-primary btn-block" style="margin-top:14px" data-action="sheet-close">Got it</button>
        <p class="sheet-note">No write tokens or upload handlers are stored in this frontend — the app only reads published items.</p>
      </div>`;
  }

  return `<div class="sheet-backdrop" data-action="sheet-close">
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(sheet.type)}">
      <div class="sheet-handle"></div>
      ${body}
    </div>
  </div>`;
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

/* --------------------------------------------------------------- listeners */

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  handleAction(el.dataset.action, el, event);
});

document.addEventListener('input', (event) => {
  const target = event.target;
  if (!target.dataset || !target.dataset.input) return;
  const kind = target.dataset.input;

  if (kind === 'product-search') {
    state.search = target.value;
    paint();
  } else if (kind === 'chat-search') {
    state.chatSearch = target.value;
    paint();
  } else if (kind === 'composer') {
    state.draft = target.value;
    const button = document.querySelector('.send-btn');
    if (button) button.disabled = !target.value.trim();
  }
});

document.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  if (form.dataset.form === 'composer') sendMessage(state.draft);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.sheet) closeSheet();
});

window.addEventListener('hashchange', () => {
  state.route = parseRoute();
  state.draft = '';
  paint();
});

/* -------------------------------------------------------------------- boot */

async function refreshCatalog(announce = false) {
  if (announce) toast('Checking the CMS catalog…');
  const catalog = await loadCatalog({ vendor: sampleVendor, products: sampleProducts });
  state.catalog = catalog;
  paint();

  if (announce) {
    if (catalog.status === 'live') toast(`Live catalog loaded — ${catalog.products.length} products`);
    else if (catalog.status === 'empty') toast('Connected to the CMS, but nothing is published yet');
    else if (catalog.status === 'error') toast('CMS read failed — still showing sample data');
  }
}

async function boot() {
  state.route = parseRoute();
  paint();
  await refreshCatalog(false);
  if (!isCmsConfigured()) {
    console.info('[OAU Storefront] No CMS project configured — using the bundled sample catalog.');
  }
}

boot();
