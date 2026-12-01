import { ADMIN_PHONE_DISPLAY, SUPPORT_MESSAGE, avatar, esc, icon, naira, pills, topBar, whatsappLink } from '../ui.js';

const FILTERS = [
  { value: 'to-send', label: 'To send' },
  { value: 'on-the-way', label: 'On the way' },
  { value: 'done', label: 'Done' },
  { value: 'all', label: 'All' },
];

const STATUS = {
  'to-send': { label: 'To send', cls: 'status-to-send', icon: 'clock' },
  'on-the-way': { label: 'On the way', cls: 'status-on-the-way', icon: 'truck' },
  done: { label: 'Delivered', cls: 'status-done', icon: 'check' },
};

export function renderOrders(state) {
  const counts = {
    'to-send': state.orders.filter((o) => o.status === 'to-send').length,
    'on-the-way': state.orders.filter((o) => o.status === 'on-the-way').length,
    done: state.orders.filter((o) => o.status === 'done').length,
    all: state.orders.length,
  };

  const list =
    state.ordersFilter === 'all' ? state.orders : state.orders.filter((o) => o.status === state.ordersFilter);

  const total = list.reduce((sum, o) => sum + o.amount, 0);

  return `
    ${topBar({
      title: 'Orders',
      sub: `${counts['to-send']} to send · ${naira(total)} in this view`,
      actions: `<button class="icon-btn" data-action="go" data-href="#/chats" aria-label="Open buyer chats">${icon('chat')}</button>`,
    })}
    <div style="height:10px"></div>
    ${pills(
      FILTERS.map((f) => ({ ...f, count: counts[f.value] })),
      state.ordersFilter,
      'orders-filter'
    )}
    <div class="pad stack" style="padding-top:10px">
      ${
        list.length
          ? list.map((order) => orderCard(order)).join('')
          : `<div class="empty">
               <span class="empty-icon">${icon('receipt')}</span>
               <p class="empty-title">Nothing here right now</p>
               <p class="empty-text">Orders move here as buyers check out across the store.</p>
               <button class="btn btn-soft btn-sm" data-action="orders-filter" data-value="all">See all orders</button>
             </div>`
      }
      <a class="btn btn-soft btn-block btn-sm" style="margin-top:12px" href="${whatsappLink(SUPPORT_MESSAGE)}" target="_blank" rel="noopener">
        ${icon('chat', 'ic-sm')} Order problem? Chat the admin · ${ADMIN_PHONE_DISPLAY}
      </a>
    </div>
  `;
}

function orderCard(order) {
  const status = STATUS[order.status];
  const next = order.status === 'to-send' ? 'On the way' : order.status === 'on-the-way' ? 'Delivered' : null;

  return `
    <article class="order-card">
      <div class="order-top">
        ${avatar(order.initials, 'avatar-sm')}
        <div class="grow">
          <p class="order-buyer">${esc(order.buyer)}</p>
          <p class="order-id">${esc(order.id)} · ${esc(order.placed)}</p>
        </div>
        <span class="order-amount">${naira(order.amount)}</span>
      </div>

      <div class="order-item-line">
        ${icon('receipt', 'ic-sm')}
        <span class="grow">${esc(order.item)}</span>
        <span class="qty">× ${order.qty}</span>
      </div>

      <div class="order-foot">
        <span class="status ${status.cls}">${icon(status.icon)} ${status.label}</span>
        <span class="order-how">${esc(order.how)}</span>
      </div>

      <div class="order-actions">
        <button class="link-btn" data-action="order-chat" data-id="${esc(order.id)}">${icon('chat')} Message buyer</button>
        ${
          next
            ? `<button class="link-btn" data-action="order-advance" data-id="${esc(order.id)}">${icon('truck')} Mark ${next.toLowerCase()}</button>`
            : `<span class="link-btn plain" style="margin-left:auto">${icon('check')} Complete</span>`
        }
      </div>
    </article>`;
}
