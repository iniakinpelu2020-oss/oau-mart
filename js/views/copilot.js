// The OAU Mart copilot: a small helper that a buyer can chat with.
//
// It is rule based on purpose — no AI service, no API key and no network calls
// beyond the catalogue the page already loaded. It explains ordering and
// delivery, finds items in the live catalogue, and hands the buyer to the admin
// on WhatsApp when a person is needed.

import {
  ADMIN_PHONE_DISPLAY,
  DELIVERY_FEE,
  LISTING_MESSAGE,
  SUPPORT_MESSAGE,
  esc,
  icon,
  naira,
  whatsappLink,
} from '../ui.js';

export function copilotIntro() {
  return 'Hi 👋 I am the OAU Mart copilot. Ask me about ordering, delivery or what is in store — I can also pass you to the admin on WhatsApp.';
}

export const COPILOT_QUICK = [
  'How do I order?',
  'Delivery fee?',
  'Can I pay on delivery?',
  'What do you have?',
  'Talk to the admin',
];

const adminCta = (label, message = SUPPORT_MESSAGE) => ({ label, href: whatsappLink(message) });

export function replyFor(text, state) {
  const q = String(text || '').toLowerCase().trim();
  const products = state.catalog.products || [];
  const has = (re) => re.test(q);

  if (!q) return [{ text: copilotIntro() }];

  if (has(/^(hi|hey|hello|good (morning|afternoon|evening))\b/)) {
    return [{ text: 'Hello! Ask me about ordering, delivery, payment, or what is in the store right now.' }];
  }

  const askingAboutStock = has(/^(do you|does|are|is|any|have you)/);

  if (has(/pay|payment|transfer|cash|pos|on delivery/)) {
    return [
      {
        text: 'You can pay on delivery — cash or transfer when the item reaches you — or transfer before delivery. Pick either at checkout and it goes into your order message.',
      },
    ];
  }

  if (!askingAboutStock && has(/sell|listing|vendor|upload|post my (item|goods)/)) {
    return [
      {
        text: 'Selling goes through the admin. Tap Sell in the bottom menu, send your item details and pay the listing fee — the admin posts it to the store for you.',
        cta: adminCta('Message the admin on WhatsApp', LISTING_MESSAGE),
      },
    ];
  }

  if (has(/how .*(order|buy)|order .*work|how do i|steps|checkout/)) {
    return [
      {
        text: 'Four steps: open an item, pick size or colour, add it to the cart, then tap “Send order on WhatsApp”. The admin confirms the total and the pickup spot with you, and you pay on delivery.',
      },
    ];
  }

  if (has(/deliver|rider|shipping|how much.*(send|bring)/)) {
    return [
      {
        text: `Pickup on campus is free. A campus rider is ${naira(DELIVERY_FEE)} anywhere on OAU campus. You choose one at checkout.`,
      },
    ];
  }

  if (has(/pickup|collect|where .*(meet|get)|location|address/)) {
    return [
      {
        text: 'Everything is collected on campus. After you send your order, the admin confirms the exact pickup spot — or the rider brings it to your hall.',
      },
    ];
  }

  if (has(/admin|human|help|problem|complain|support|contact|talk to|whatsapp|number/)) {
    return [
      {
        text: `The admin is on WhatsApp at ${ADMIN_PHONE_DISPLAY}. Tap below and the chat opens with a message ready to send.`,
        cta: adminCta('Chat the admin'),
      },
    ];
  }

  if (has(/what.*(have|sell|available)|available|in stock|stock|items|price list|show me|anything/)) {
    return listOrEmpty(products, 'Here is what is in the store right now:');
  }

  // Otherwise treat the message as an item search.
  const STOP = new Set([
    'the', 'and', 'for', 'you', 'your', 'have', 'has', 'any', 'sell', 'sells', 'selling', 'stock',
    'does', 'did', 'are', 'there', 'what', 'price', 'much', 'how', 'can', 'get', 'want', 'need',
    'please', 'with', 'this', 'that', 'about', 'buy', 'order', 'available', 'item', 'items', 'stuff',
  ]);
  const words = q
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
  const matches = words.length
    ? products.filter((p) => words.some((w) => `${p.title} ${p.description}`.toLowerCase().includes(w)))
    : [];

  if (matches.length) {
    return [{ text: `I found ${matches.length === 1 ? 'one item' : matches.length + ' items'} for “${text.trim().slice(0, 40)}”:`, items: matches.slice(0, 4) }];
  }

  if (!products.length) {
    return [
      {
        text: 'Nothing is posted in the store yet — the admin adds new items regularly. I can pass you to the admin to ask what is coming.',
        cta: adminCta('Ask the admin on WhatsApp'),
      },
    ];
  }

  return [
    {
      text: 'I could not match that to an item. Try a word like “bag”, “jacket” or “trousers”, or ask the admin directly.',
      cta: adminCta('Chat the admin'),
    },
  ];
}

function listOrEmpty(products, intro) {
  if (!products.length) {
    return [
      {
        text: 'The store is empty right now — nothing has been posted yet. Want me to pass you to the admin?',
        cta: adminCta('Ask the admin on WhatsApp'),
      },
    ];
  }

  return [
    {
      text: intro,
      items: products.slice(0, 6),
    },
  ];
}

export function renderCopilot(state) {
  const cp = state.copilot;

  const fab = `<button class="copilot-fab${cp.open ? ' hidden' : ''}" data-action="copilot-toggle" aria-label="Open the OAU Mart copilot">
    ${icon('sparkle')}<span>Copilot</span>
  </button>`;

  if (!cp.open) return fab;

  return `${fab}
    <section class="copilot" role="dialog" aria-modal="false" aria-label="OAU Mart copilot">
      <header class="copilot-head">
        <span class="copilot-badge">${icon('sparkle')}</span>
        <div class="grow">
          <p class="copilot-title">OAU Mart copilot</p>
          <p class="copilot-sub">Here to help you shop</p>
        </div>
        <button class="icon-btn ghost" data-action="copilot-close" aria-label="Close the copilot">${icon('close')}</button>
      </header>

      <div class="copilot-messages" data-copilot-messages>
        ${cp.messages.map(bubble).join('')}
      </div>

      <div class="copilot-quick">
        ${COPILOT_QUICK.map((q) => `<button class="cp-chip" data-action="copilot-ask" data-text="${esc(q)}">${esc(q)}</button>`).join('')}
      </div>

      <form class="copilot-form" data-form="copilot">
        <input name="message" type="text" placeholder="Ask about an item or delivery" aria-label="Ask the copilot" autocomplete="off" />
        <button class="copilot-send" type="submit" aria-label="Send message">${icon('send', 'ic-sm')}</button>
      </form>
    </section>`;
}

function bubble(msg) {
  if (msg.from === 'me') return `<p class="cp-msg me">${esc(msg.text)}</p>`;

  const items = (msg.items || [])
    .map(
      (item) => `<button class="cp-item" data-action="copilot-open-item" data-id="${esc(item.id)}">
        <span class="grow">${esc(item.title)}</span>
        <span class="cp-price">${naira(item.price)}</span>
      </button>`
    )
    .join('');

  const cta = msg.cta
    ? `<a class="cp-cta" href="${esc(msg.cta.href)}" target="_blank" rel="noopener">${icon('chat', 'ic-sm')} ${esc(msg.cta.label)}</a>`
    : '';

  return `<div class="cp-msg bot">
    ${msg.text ? `<p>${esc(msg.text)}</p>` : ''}
    ${items ? `<div class="cp-items">${items}</div>` : ''}
    ${cta}
  </div>`;
}
