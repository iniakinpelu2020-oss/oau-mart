import { esc, icon, naira, topBar } from '../ui.js';

export function renderAccount(state) {
  const vendor = state.catalog.vendor;
  const done = state.checklist.filter((item) => item.done).length;
  const pct = Math.round((done / state.checklist.length) * 100);

  return `
    ${topBar({ title: 'Account', sub: 'Store settings & verification' })}

    <div class="pad stack" style="padding-top:14px">
      <div class="card">
        <div class="profile-card">
          <span class="avatar avatar-lg">${esc(vendor.initials || 'TT')}</span>
          <div class="grow">
            <p class="profile-name">
              ${esc(vendor.name)}
              ${vendor.verified ? `<span style="color:var(--purple-500);vertical-align:-3px">${icon('check', 'ic-sm')}</span>` : ''}
            </p>
            <p class="profile-meta">${esc(vendor.handle)} · ${esc(vendor.location)}</p>
            <div class="row" style="margin-top:7px;gap:6px;flex-wrap:wrap">
              <span class="tag">${icon('star', 'ic-sm')} ${esc(vendor.rating)} rating</span>
              <span class="tag">${Number(vendor.followers || 0).toLocaleString('en-NG')} followers</span>
            </div>
          </div>
        </div>
        <div class="row" style="margin-top:13px;gap:8px">
          <button class="btn btn-soft btn-sm grow" data-action="go" data-href="#/store">View storefront</button>
          <button class="btn btn-outline btn-sm grow" data-action="edit-profile">Edit profile</button>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Finish your setup</h2>
          <span class="card-note">${done} of ${state.checklist.length} complete</span>
        </div>
        <div class="progress" style="margin-bottom:4px"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div style="margin-top:6px">
          ${state.checklist
            .map(
              (item) => `
            <button class="check-item" data-action="setup-item" data-id="${esc(item.id)}">
              <span class="check-mark${item.done ? '' : ' todo'}">${icon(item.done ? 'check' : 'arrow')}</span>
              <span class="grow">
                <span class="check-label">${esc(item.label)}</span>
                <span class="check-detail" style="display:block">${esc(item.detail)}</span>
              </span>
              <span class="tiny" style="color:${item.done ? 'var(--green)' : 'var(--purple-600)'};font-weight:700">
                ${item.done ? 'Done' : 'Add'}
              </span>
            </button>`
            )
            .join('')}
        </div>
      </div>

      <div class="plan-card">
        <span class="plan-badge">${icon('sparkle', 'ic-sm')} Free forever</span>
        <p class="plan-title">OAU Storefront Starter</p>
        <p class="plan-note">No monthly fee, no commission on pickups. You only pay the small transfer fee when money moves to your bank.</p>
        <div class="plan-features">
          <span class="plan-feature">Unlimited products</span>
          <span class="plan-feature">Buyer chats</span>
          <span class="plan-feature">Safe payments</span>
          <span class="plan-feature">Weekly payouts</span>
        </div>
      </div>

      <div class="card referral">
        <div class="card-head" style="margin-bottom:4px">
          <h2 class="card-title">Refer a vendor</h2>
          <span class="card-note">${naira(1500)} each</span>
        </div>
        <p class="small" style="color:var(--ink-soft);line-height:1.55">
          Share your code with another OAU vendor. You both get ${naira(1500)} in your payout balance after their first 5 paid orders.
        </p>
        <div class="ref-code">
          <span>TOMI-OAU</span>
          <button class="link-btn" data-action="copy-referral">${icon('copy')} Copy</button>
        </div>
        <button class="btn btn-soft btn-block btn-sm" style="margin-top:10px" data-action="share-referral">
          ${icon('share', 'ic-sm')} Share invite
        </button>
      </div>

      <div class="card">
        <button class="check-item" data-action="go" data-href="#/payouts" style="padding-top:2px">
          <span class="check-mark todo">${icon('wallet')}</span>
          <span class="grow">
            <span class="check-label">Payouts & bank account</span>
            <span class="check-detail" style="display:block">${esc(state.payouts.bank.name)} · ${esc(state.payouts.bank.number)}</span>
          </span>
          <span style="color:var(--muted)">${icon('arrow', 'ic-sm')}</span>
        </button>
        <button class="check-item" data-action="go" data-href="#/orders">
          <span class="check-mark todo">${icon('receipt')}</span>
          <span class="grow">
            <span class="check-label">Orders</span>
            <span class="check-detail" style="display:block">${state.orders.filter((o) => o.status === 'to-send').length} waiting to be sent</span>
          </span>
          <span style="color:var(--muted)">${icon('arrow', 'ic-sm')}</span>
        </button>
        <button class="check-item" data-action="help">
          <span class="check-mark todo">${icon('chat')}</span>
          <span class="grow">
            <span class="check-label">Support</span>
            <span class="check-detail" style="display:block">Chat with the OAU Storefront team</span>
          </span>
          <span style="color:var(--muted)">${icon('arrow', 'ic-sm')}</span>
        </button>
      </div>

      <p class="tiny muted" style="text-align:center;padding-bottom:6px">
        OAU Storefront · demo build with sample student-vendor data
      </p>
    </div>
  `;
}
