import {
  ADMIN_PHONE_DISPLAY,
  SUPPORT_MESSAGE,
  esc,
  icon,
  listGoodsCard,
  topBar,
  whatsappLink,
} from '../ui.js';

export function renderAccount(state) {
  const vendor = state.catalog.vendor;
  const openOrders = state.orders.filter((o) => o.status !== 'done').length;
  const unread = state.chats.filter((c) => c.unread).length;

  return `
    ${topBar({ title: 'Account', sub: 'Your OAU Mart account' })}

    <div class="pad stack" style="padding-top:14px">
      <div class="card">
        <div class="profile-card">
          <span class="avatar avatar-lg">${esc(vendor.initials || 'OM')}</span>
          <div class="grow">
            <p class="profile-name">
              ${esc(vendor.name)}
              ${vendor.verified ? `<span style="color:var(--purple-500);vertical-align:-3px">${icon('check', 'ic-sm')}</span>` : ''}
            </p>
            <p class="profile-meta">${esc(vendor.location)} · pickup at ${esc(vendor.pickupPoint)}</p>
            <div class="row" style="margin-top:7px;gap:6px;flex-wrap:wrap">
              <span class="tag">${icon('shield', 'ic-sm')} Curated by OAU Mart</span>
            </div>
          </div>
        </div>
        <div class="row" style="margin-top:13px;gap:8px">
          <button class="btn btn-soft btn-sm grow" data-action="go" data-href="#/store">View storefront</button>
          <a class="btn btn-outline btn-sm grow" href="${whatsappLink(SUPPORT_MESSAGE)}" target="_blank" rel="noopener">Contact admin</a>
        </div>
      </div>

      ${listGoodsCard()}

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">How listings work</h2>
          <span class="card-note">Admin-posted</span>
        </div>
        <ul class="list-steps">
          <li><b>1</b><span>Message the admin on WhatsApp with your product name, price in ₦, units left and campus pickup spot.</span></li>
          <li><b>2</b><span>Pay the listing fee — the admin confirms your payment before anything is posted.</span></li>
          <li><b>3</b><span>The admin reviews the item and publishes it to OAU Mart, where campus shoppers can find it.</span></li>
        </ul>
        <p class="tiny muted" style="margin-top:11px;line-height:1.5">
          No seller sign-up, no upload form: every listing is reviewed and posted by the OAU Mart admin.
        </p>
      </div>

      <div class="card">
        <button class="check-item" data-action="go" data-href="#/orders" style="padding-top:2px">
          <span class="check-mark todo">${icon('receipt')}</span>
          <span class="grow">
            <span class="check-label">Orders</span>
            <span class="check-detail" style="display:block">${openOrders} order${openOrders === 1 ? '' : 's'} in progress</span>
          </span>
          <span style="color:var(--muted)">${icon('arrow', 'ic-sm')}</span>
        </button>
        <button class="check-item" data-action="go" data-href="#/chats">
          <span class="check-mark todo">${icon('chat')}</span>
          <span class="grow">
            <span class="check-label">Chats</span>
            <span class="check-detail" style="display:block">${unread ? `${unread} unread message${unread > 1 ? 's' : ''}` : 'All caught up'}</span>
          </span>
          <span style="color:var(--muted)">${icon('arrow', 'ic-sm')}</span>
        </button>
        <a class="check-item" href="${whatsappLink(SUPPORT_MESSAGE)}" target="_blank" rel="noopener" style="text-decoration:none;width:100%;text-align:left">
          <span class="check-mark todo">${icon('chat')}</span>
          <span class="grow">
            <span class="check-label">Support &amp; payments</span>
            <span class="check-detail" style="display:block">WhatsApp the admin · ${ADMIN_PHONE_DISPLAY}</span>
          </span>
          <span style="color:var(--muted)">${icon('arrow', 'ic-sm')}</span>
        </a>
      </div>

      <p class="tiny muted" style="text-align:center;padding-bottom:6px">
        OAU Mart · curated catalogue for Obafemi Awolowo University shoppers
      </p>
    </div>
  `;
}
