// Admin upload page.
//
// Lets the admin publish a product to Sanity from inside the app, without
// opening Sanity Studio. Gated by a device-local password (same speed-bump
// pattern as the seller tracker). The actual write goes through the Worker,
// which holds the Sanity write token — the token never reaches the browser.

import { esc, icon, naira, topBar } from '../ui.js';

const PASS_KEY = 'oau-mart-admin-pass';
const UNLOCK_KEY = 'oau-mart-admin-unlocked';

function simpleHash(value) {
  let h = 5381;
  for (let i = 0; i < value.length; i++) h = ((h << 5) + h + value.charCodeAt(i)) | 0;
  return String(h >>> 0);
}

export function isPassSet() {
  return !!localStorage.getItem(PASS_KEY);
}

export function setPass(value) {
  localStorage.setItem(PASS_KEY, simpleHash(value));
}

export function checkPass(value) {
  return simpleHash(value) === localStorage.getItem(PASS_KEY);
}

export function isUnlocked() {
  return sessionStorage.getItem(UNLOCK_KEY) === '1';
}

export function unlock() {
  sessionStorage.setItem(UNLOCK_KEY, '1');
}

export function lock() {
  sessionStorage.removeItem(UNLOCK_KEY);
}

export function resetPass() {
  localStorage.removeItem(PASS_KEY);
  sessionStorage.removeItem(UNLOCK_KEY);
}

export function renderAdminGate(mode, error = '') {
  const err = error ? `<p class="tiny" style="color:var(--red);text-align:center;margin:6px 0 0">${esc(error)}</p>` : '';

  if (mode === 'set') {
    return `
      ${topBar({ title: 'Admin area', sub: 'Set a password for uploads' })}
      <div class="pad stack" style="padding-top:14px">
        <div class="card">
          <p class="small muted" style="line-height:1.5;margin:0 0 12px">
            Choose a password. It is stored only on this device — there is no recovery,
            so write it down somewhere safe.
          </p>
          <form class="stack" data-form="admin-set" novalidate>
            <label class="field"><span>Password</span><input name="pass" type="password" autocomplete="new-password" required minlength="4" /></label>
            <label class="field"><span>Confirm</span><input name="confirm" type="password" autocomplete="new-password" required minlength="4" /></label>
            ${err}
            <button class="btn btn-primary btn-block" type="submit" style="margin-top:4px">Set password</button>
          </form>
        </div>
      </div>`;
  }

  return `
    ${topBar({ title: 'Admin upload', sub: 'Enter your password to continue' })}
    <div class="pad stack" style="padding-top:14px">
      <div class="card">
        <form class="stack" data-form="admin-unlock" novalidate>
          <label class="field"><span>Password</span><input name="pass" type="password" autocomplete="current-password" autofocus required /></label>
          ${err}
          <button class="btn btn-primary btn-block" type="submit" style="margin-top:4px">Unlock</button>
        </form>
        <button class="link-btn plain" data-action="admin-reset" style="margin-top:12px;width:100%;text-align:center">Forgot password? Reset</button>
        <p class="tiny muted" style="text-align:center;margin-top:6px;line-height:1.4">
          Resetting clears only the password — nothing else changes.
        </p>
      </div>
    </div>`;
}

export function renderAdmin(state) {
  const images = state.adminImages || [];
  const preview = images.length
    ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:8px;margin-top:8px">
         ${images
           .map(
             (img, i) => `<div style="position:relative">
               <img src="${img.dataUrl}" alt="Preview ${i + 1}" style="width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:10px" />
               ${i === 0 ? '<span class="chip chip-in" style="position:absolute;top:4px;left:4px;font-size:10px">Main</span>' : ''}
             </div>`
           )
           .join('')}
       </div>
       <p class="tiny muted" style="text-align:center;margin-top:6px">${images.length} of 5 photo${images.length === 1 ? '' : 's'} selected${images.length < 5 ? ' — add more if you like' : ''}</p>`
    : `<div class="empty" style="padding:18px 0">
         <span class="empty-icon">${icon('camera')}</span>
         <p class="empty-text" style="margin:0">Pick up to 5 photos — the first is the main photo.</p>
       </div>`;

  return `
    ${topBar({ title: 'Upload a product', sub: 'Publishes to the store', actions: `<button class="icon-btn ghost" data-action="admin-lock" aria-label="Lock admin">${icon('shield')}</button>` })}

    <div class="pad stack" style="padding-top:14px">
      <form class="card stack" data-form="admin-publish" novalidate>
        <label class="field"><span>Product name</span><input name="title" type="text" placeholder="e.g. Thrift denim jacket" required /></label>

        <div class="row" style="gap:8px">
          <label class="field grow"><span>Price (₦)</span><input name="price" type="number" min="0" step="100" required /></label>
          <label class="field grow"><span>Units left</span><input name="stockCount" type="number" min="0" max="9999" value="1" /></label>
        </div>

        <label class="field">
          <span>Stock status</span>
          <select name="stock">
            <option value="in">In stock</option>
            <option value="low">Low stock</option>
            <option value="out">Sold out</option>
          </select>
        </label>

        <label class="field"><span>Description</span><textarea name="description" rows="3" placeholder="Short description shown on the card"></textarea></label>

        <label class="field"><span>Details (one per line)</span><textarea name="details" rows="3" placeholder="Material: cotton&#10;Size: M&#10;Pickup: Moremi Hall"></textarea></label>

        <div>
          <span class="field-label" style="display:block;margin-bottom:6px">Product photos</span>
          <label class="btn btn-ghost btn-block" style="cursor:pointer">
            ${icon('camera', 'ic-sm')} Choose photos (up to 5)
            <input type="file" accept="image/*" multiple data-admin-image hidden />
          </label>
          ${preview}
        </div>

        <label class="choice" style="margin-top:4px">
          <input type="checkbox" name="published" checked />
          <span>Publish immediately (visible on the store)</span>
        </label>

        <p class="form-error" id="admin-error" hidden></p>
        <p class="tiny muted" id="admin-status" style="text-align:center;margin:0" hidden></p>

        <button class="btn btn-primary btn-block" type="submit" style="margin-top:4px">${icon('plus', 'ic-sm')} Publish product</button>
      </form>

      <p class="tiny muted" style="text-align:center;padding:4px 0 8px;line-height:1.5">
        Products are created in Sanity and appear on the store after a refresh.
      </p>
    </div>`;
}
