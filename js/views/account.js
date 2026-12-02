import {
  ADMIN_PHONE_DISPLAY,
  DELIVERY_FEE,
  SUPPORT_MESSAGE,
  esc,
  icon,
  listGoodsCard,
  naira,
  topBar,
  whatsappLink,
} from '../ui.js';
import { cartCount } from './cart.js';

export function renderAccount(state) {
  const store = state.store;
  const inCart = cartCount(state);

  return `
    ${topBar({ title: 'Account', sub: 'Shopping help and support' })}

    <div class="pad stack" style="padding-top:14px">
      <div class="card">
        <div class="profile-card">
          <span class="avatar avatar-lg"><img src="assets/oau-mart-mark.svg" alt="" width="40" height="40" style="display:block;width:40px;height:40px" /></span>
          <div class="grow">
            <p class="profile-name">${esc(store.name)}</p>
            <p class="profile-meta">${esc(store.tagline)}</p>
            <div class="row" style="margin-top:7px;gap:6px;flex-wrap:wrap">
              <span class="tag">${icon('pin', 'ic-sm')} ${esc(store.location)}</span>
            </div>
          </div>
        </div>
        <div class="row" style="margin-top:13px;gap:8px">
          <button class="btn btn-soft btn-sm grow" data-action="go" data-href="#/store">Browse items</button>
          <a class="btn btn-outline btn-sm grow" href="${whatsappLink(SUPPORT_MESSAGE)}" target="_blank" rel="noopener">Chat admin</a>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">How ordering works</h2>
          <span class="card-note">${inCart ? `${inCart} in cart` : 'WhatsApp'}</span>
        </div>
        <ul class="list-steps">
          <li><b>1</b><span>Add what you want to the cart, then tap <b>Send order on WhatsApp</b>.</span></li>
          <li><b>2</b><span>The admin confirms your items and the total in the chat.</span></li>
          <li><b>3</b><span>Collect on campus or get it sent by a campus rider, then pay on delivery.</span></li>
        </ul>
        <p class="tiny muted" style="margin-top:11px;line-height:1.5">
          No account or card details are needed to order. Everything is confirmed with the admin on WhatsApp.
        </p>
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Delivery &amp; pickup</h2>
          <span class="card-note">On campus</span>
        </div>
        <div class="sheet-row"><span class="muted">Pickup</span><span>Free</span></div>
        <div class="sheet-row"><span class="muted">Campus rider</span><span>${naira(DELIVERY_FEE)}</span></div>
        <div class="sheet-row"><span class="muted">Payment</span><span>On delivery</span></div>
        <div class="sheet-row"><span class="muted">Coverage</span><span>All OAU halls</span></div>
        <p class="tiny muted" style="margin-top:11px;line-height:1.5">${esc(store.pickupPoint)}</p>
      </div>

      <a class="card check-item" href="${whatsappLink(SUPPORT_MESSAGE)}" target="_blank" rel="noopener" style="text-decoration:none;width:100%;text-align:left">
        <span class="check-mark todo">${icon('chat')}</span>
        <span class="grow">
          <span class="check-label">Support</span>
          <span class="check-detail" style="display:block">WhatsApp the admin · ${ADMIN_PHONE_DISPLAY}</span>
        </span>
        <span style="color:var(--muted)">${icon('arrow', 'ic-sm')}</span>
      </a>

      ${listGoodsCard()}

      <p class="tiny muted" style="text-align:center;padding-bottom:6px">
        OAU Mart · Obafemi Awolowo University campus storefront
      </p>
    </div>
  `;
}
