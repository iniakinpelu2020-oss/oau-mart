// Admin page.
//
// Publishing happens in Sanity Studio, which authenticates each editor with a
// real Sanity account. This app only READS published products: there is no
// upload form, no write endpoint and no token of any kind in the page source.

import { icon, topBar } from '../ui.js';

export const STUDIO_URL = 'https://oau-mart.sanity.studio/';

export function renderAdmin() {
  return `
    ${topBar({ title: 'Admin', sub: 'Publishing happens in Sanity Studio' })}

    <div class="pad stack" style="padding-top:14px">
      <div class="card stack" style="gap:12px">
        <p class="small" style="line-height:1.6;margin:0;color:var(--ink-soft)">
          Products, prices, photos and stock are added in <strong>Sanity Studio</strong>.
          You sign in there with your own Sanity account, so only people you invite can publish.
        </p>
        <a class="btn btn-primary btn-block" href="${STUDIO_URL}" target="_blank" rel="noopener">
          ${icon('arrow', 'ic-sm')} Open Sanity Studio
        </a>
        <p class="tiny muted" style="margin:0;line-height:1.5">
          Sign in with the Sanity account that owns this shop.
        </p>
      </div>

      <div class="card">
        <div class="card-head"><h2 class="card-title">Why this page cannot publish</h2></div>
        <p class="tiny muted" style="line-height:1.6;margin:0">
          Publishing from the app needed a write key stored in the page, which anyone could copy
          from the code. That key has been removed, so the catalogue can only be changed by
          someone signed in to the Studio.
        </p>
      </div>
    </div>`;
}
