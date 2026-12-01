import { ADMIN_PHONE_DISPLAY, SUPPORT_MESSAGE, avatar, esc, icon, naira, pills, topBar, whatsappLink } from '../ui.js';

const CHAT_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'top-customer', label: 'Top customer' },
  { value: 'follow-up', label: 'Follow up' },
];

const QUICK_REPLIES = ['Yes, still available', 'Pickup at Fajuyi at 4 pm', 'Sending the rider now', 'Thank you! 🙏'];

export function renderChats(state) {
  const threads = filteredThreads(state);
  const unread = state.chats.filter((c) => c.unread).length;

  return `
    ${topBar({
      title: 'Chats',
      sub: unread ? `${unread} unread message${unread > 1 ? 's' : ''}` : 'All caught up',
      actions: `<button class="icon-btn" data-action="go" data-href="#/orders" aria-label="Open orders">${icon('receipt')}</button>`,
    })}

    <div class="pad" style="padding-top:12px">
      <div class="segmented" role="tablist" aria-label="Chat type">
        <button class="seg${state.chatsTab === 'questions' ? ' active' : ''}" role="tab" aria-selected="${state.chatsTab === 'questions'}" data-action="chats-tab" data-value="questions">Questions</button>
        <button class="seg${state.chatsTab === 'orders' ? ' active' : ''}" role="tab" aria-selected="${state.chatsTab === 'orders'}" data-action="chats-tab" data-value="orders">Orders</button>
      </div>

      <div class="search" style="margin-top:12px">
        ${icon('search')}
        <input
          type="search"
          placeholder="Search ${state.chatsTab === 'questions' ? 'buyer questions' : 'order chats'}"
          aria-label="Search chats"
          data-input="chat-search"
          data-focus="chat-search"
          value="${esc(state.chatSearch)}" />
        ${state.chatSearch ? `<button class="search-clear" data-action="clear-chat-search" aria-label="Clear search">${icon('close')}</button>` : ''}
      </div>
    </div>

    <div style="height:12px"></div>
    ${pills(CHAT_FILTERS, state.chatsFilter, 'chats-filter')}

    <div class="pad" style="padding-top:8px">
      ${
        threads.length
          ? `<div class="thread-list">${threads.map(threadRow).join('')}</div>`
          : `<div class="empty">
               <span class="empty-icon">${icon('chat')}</span>
               <p class="empty-title">No chats match this filter</p>
               <p class="empty-text">Try “All”, or clear the search to see every conversation.</p>
               <button class="btn btn-soft btn-sm" data-action="chats-filter" data-value="all">Show all chats</button>
             </div>`
      }
      ${supportCard()}
    </div>
  `;
}

function supportCard() {
  return `
    <div class="card support-card" style="margin-top:14px">
      <div class="row" style="gap:10px;align-items:flex-start">
        <span class="list-icon" style="background:var(--green-bg);color:var(--green)">${icon('chat')}</span>
        <div class="grow">
          <p class="card-title">Need help from the admin?</p>
          <p class="tiny muted" style="margin-top:3px;line-height:1.5">
            Order, delivery and payment questions are handled on WhatsApp.
          </p>
        </div>
      </div>
      <a class="btn btn-wa btn-block btn-sm" style="margin-top:11px" href="${whatsappLink(SUPPORT_MESSAGE)}" target="_blank" rel="noopener">
        ${icon('chat', 'ic-sm')} Chat ${ADMIN_PHONE_DISPLAY}
      </a>
    </div>`;
}

function filteredThreads(state) {
  const query = state.chatSearch.trim().toLowerCase();
  return state.chats.filter((chat) => {
    if (chat.type !== state.chatsTab) return false;
    if (state.chatsFilter === 'unread' && !chat.unread) return false;
    if (state.chatsFilter === 'top-customer' && !chat.tags.includes('top-customer')) return false;
    if (state.chatsFilter === 'follow-up' && !chat.tags.includes('follow-up')) return false;
    if (query && !(chat.name + ' ' + chat.lastMessage).toLowerCase().includes(query)) return false;
    return true;
  });
}

function threadRow(chat) {
  return `
    <button class="thread${chat.unread ? ' unread' : ''}" data-action="open-chat" data-id="${esc(chat.id)}">
      ${avatar(chat.initials, 'avatar-sm')}
      <div class="thread-body">
        <p class="thread-name">
          <span>${esc(chat.name)}</span>
          ${chat.tags.includes('top-customer') ? '<span class="tag top">Top customer</span>' : ''}
          ${chat.tags.includes('follow-up') ? '<span class="tag follow">Follow up</span>' : ''}
        </p>
        <p class="thread-msg">${esc(chat.lastMessage)}</p>
      </div>
      <div class="thread-meta">
        <span class="thread-time">${esc(chat.time)}</span>
        ${chat.unread ? '<span class="badge-dot" aria-label="Unread">1</span>' : ''}
      </div>
    </button>`;
}

export function renderThread(state) {
  const chat = state.chats.find((c) => c.id === state.route.id);
  if (!chat) {
    return `
      ${topBar({ title: 'Chat', back: true })}
      <div class="pad" style="padding-top:16px">
        <div class="empty">
          <span class="empty-icon">${icon('chat')}</span>
          <p class="empty-title">Conversation not found</p>
          <button class="btn btn-soft btn-sm" data-action="go" data-href="#/chats">Back to chats</button>
        </div>
      </div>`;
  }

  const order = state.orders.find((o) => o.buyer === chat.name);

  return `
    <header class="topbar">
      <button class="icon-btn ghost" data-action="back" aria-label="Go back">${icon('back')}</button>
      ${avatar(chat.initials, 'avatar-sm')}
      <div class="grow chat-head">
        <div>
          <p class="chat-head-name">${esc(chat.name)}</p>
          <p class="chat-head-meta">${chat.type === 'questions' ? 'Buyer question' : 'Order chat'} · ${esc(chat.time)}</p>
        </div>
      </div>
      <button class="icon-btn" data-action="go" data-href="#/orders" aria-label="View orders">${icon('receipt')}</button>
    </header>

    ${
      order
        ? `<div class="pad" style="padding-top:10px">
             <div class="order-item-line" style="margin-top:0">
               ${icon('receipt', 'ic-sm')}
               <span class="grow">${esc(order.item)} · ${esc(order.id)}</span>
               <span class="qty">${naira(order.amount)}</span>
             </div>
           </div>`
        : ''
    }

    <div class="messages" data-messages>
      <span class="msg-day">${esc(chat.time)}</span>
      ${chat.messages
        .map(
          (m) => `<div class="msg ${m.from === 'me' ? 'msg-me' : 'msg-them'}">${esc(m.text)}
            <span class="msg-time">${esc(m.time)}</span></div>`
        )
        .join('')}
    </div>

    <div class="quick-replies">
      ${QUICK_REPLIES.map((r) => `<button class="quick-reply" data-action="quick-reply" data-text="${esc(r)}">${esc(r)}</button>`).join('')}
    </div>

    <form class="composer" data-form="composer">
      <input
        type="text"
        value="${esc(state.draft)}"
        placeholder="Reply to ${esc(chat.name.split(' ')[0])}…"
        aria-label="Message"
        data-input="composer"
        data-focus="composer" />
      <button class="send-btn" type="submit" aria-label="Send message" ${state.draft.trim() ? '' : 'disabled'}>${icon('send')}</button>
    </form>
  `;
}
