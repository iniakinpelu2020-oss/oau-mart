// Sellers and their monthly listing fee (₦5,000).
//
// This is the admin's own tracker. Records live only in this browser
// (localStorage) — nothing is uploaded, so no seller phone number is ever
// public, and there is no login to forget. Reminders are one tap: the page
// builds a WhatsApp message to the seller with the amount and the due date.

import { esc, icon, naira, topBar, whatsappLink } from '../ui.js';

const DAY = 86400000;
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const FEES_KEY = 'oau-mart-fees-v1';
export const DEFAULT_FEE = 5000;

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Same day next month, clamped (31 Jan -> 28/29 Feb). */
export function addOneMonth(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(y, m, d); // m is already 1-based -> next month
  if (target.getDate() !== d) target.setDate(0);
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`;
}

function daysBetween(fromISO, toISO) {
  return Math.round((new Date(toISO + 'T00:00:00') - new Date(fromISO + 'T00:00:00')) / DAY);
}

function prettyDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
}

function monthLabel(iso) {
  const [y, m] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function feeStatus(seller, today = todayISO()) {
  const last = (seller.payments || [])[seller.payments.length - 1];
  if (!last) {
    return { state: 'late', label: 'Not paid yet', due: null, days: null };
  }
  const due = addOneMonth(last);
  const days = daysBetween(today, due);
  if (days < 0) return { state: 'late', label: `Overdue ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}`, due, days };
  if (days === 0) return { state: 'soon', label: 'Due today', due, days };
  if (days <= 3) return { state: 'soon', label: `Due in ${days} day${days === 1 ? '' : 's'}`, due, days };
  return { state: 'ok', label: `Paid · due ${prettyDate(due)}`, due, days };
}

export function reminderMessage(seller) {
  const status = feeStatus(seller);
  const amount = naira(seller.amount || DEFAULT_FEE);
  const due = status.due ? prettyDate(status.due) : 'soon';
  const month = status.due ? monthLabel(status.due) : monthLabel(todayISO());

  return [
    `Hello ${seller.name}, this is OAU Mart.`,
    '',
    `Your listing fee of ${amount} for ${month} is due on ${due}.`,
    `Please pay it on or before then to keep your items live on the store.`,
    '',
    'Thank you!',
  ].join('\n');
}

export function waNumber(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('234')) return digits;
  if (digits.startsWith('0')) return '234' + digits.slice(1);
  return digits;
}

export function summarise(sellers, today = todayISO()) {
  const withStatus = sellers.map((seller) => ({ seller, status: feeStatus(seller, today) }));
  const collectedThisMonth = sellers.reduce((sum, seller) => {
    const thisMonth = today.slice(0, 7);
    const paid = (seller.payments || []).some((p) => p.slice(0, 7) === thisMonth);
    return paid ? sum + Number(seller.amount || DEFAULT_FEE) : sum;
  }, 0);

  return {
    withStatus: withStatus.sort((a, b) => String(a.status.due || '0000').localeCompare(String(b.status.due || '0000'))),
    total: sellers.length,
    soon: withStatus.filter((s) => s.status.state === 'soon').length,
    late: withStatus.filter((s) => s.status.state === 'late').length,
    collectedThisMonth,
  };
}

export function renderSellers(state) {
  const sellers = state.sellers || [];
  const summary = summarise(sellers);

  return `
    ${topBar({ title: 'Sellers & fees', sub: `${naira(DEFAULT_FEE)} a month per seller`, actions: `<button class="icon-btn ghost" data-action="sellers-lock" aria-label="Lock tracker">${icon('shield')}</button>` })}

    <div class="pad stack" style="padding-top:14px">
      <div class="card">
        <div class="fee-stats">
          <div><p class="stat-label">Sellers</p><p class="stat-value">${summary.total}</p></div>
          <div><p class="stat-label">Due in 3 days</p><p class="stat-value" style="color:var(--amber)">${summary.soon}</p></div>
          <div><p class="stat-label">Overdue</p><p class="stat-value" style="color:var(--red)">${summary.late}</p></div>
        </div>
        <div class="sheet-row" style="margin-top:10px"><span class="muted">Collected this month</span><span class="sheet-total">${naira(summary.collectedThisMonth)}</span></div>
      </div>

      <form class="card" data-form="fee-add">
        <div class="card-head"><h2 class="card-title">Add a seller</h2><span class="card-note">Monthly</span></div>
        <label class="field"><span>Seller name</span><input name="name" type="text" placeholder="e.g. Tomi Thrifts" required /></label>
        <label class="field"><span>WhatsApp number</span><input name="phone" type="tel" inputmode="tel" placeholder="e.g. 0803 123 4567" required /></label>
        <div class="row" style="gap:8px">
          <label class="field grow"><span>Fee (₦)</span><input name="amount" type="number" min="0" step="500" value="${DEFAULT_FEE}" /></label>
          <label class="field grow"><span>Paid on</span><input name="paidOn" type="date" value="${todayISO()}" /></label>
        </div>
        <button class="btn btn-primary btn-block" type="submit" style="margin-top:12px">${icon('plus', 'ic-sm')} Add seller</button>
      </form>

      <div>
        <div class="section-head">
          <h2 class="section-title">Payments</h2>
          <span class="section-note">${sellers.length ? 'Soonest first' : 'No sellers yet'}</span>
        </div>
        ${
          sellers.length
            ? summary.withStatus
                .map(
                  ({ seller, status }) => `
              <article class="card fee-card">
                <div class="row-between" style="align-items:flex-start">
                  <div class="grow">
                    <p class="fee-name">${esc(seller.name)}</p>
                    <p class="fee-meta">+${waNumber(seller.phone)} · ${naira(seller.amount || DEFAULT_FEE)}/month · ${(seller.payments || []).length} payment${(seller.payments || []).length === 1 ? '' : 's'}</p>
                  </div>
                  <span class="fee-badge ${status.state}">${esc(status.label)}</span>
                </div>
                <div class="fee-actions">
                  <button class="link-btn" data-action="fee-paid" data-id="${esc(seller.id)}">${icon('check')} Mark paid</button>
                  ${
                    status.state === 'ok'
                      ? ''
                      : `<a class="link-btn" href="${whatsappLink(reminderMessage(seller), waNumber(seller.phone))}" target="_blank" rel="noopener">${icon('chat')} Remind</a>`
                  }
                  <button class="link-btn plain" data-action="fee-delete" data-id="${esc(seller.id)}">Remove</button>
                </div>
              </article>`
                )
                .join('')
            : `<div class="empty">
                 <span class="empty-icon">${icon('wallet')}</span>
                 <p class="empty-title">No sellers yet</p>
                 <p class="empty-text">Add each seller above with the day they paid. Their next payment date is worked out for you, and anyone due within three days shows up here with a one-tap reminder.</p>
               </div>`
        }
      </div>

      <p class="tiny muted" style="text-align:center;padding:4px 0 8px;line-height:1.5">
        Kept on this phone only · nothing is uploaded
      </p>
    </div>`;
}

/* ------------------------------ password gate (client-side speed bump)
   The password is never written down in plain text — not in this file, not on
   the login screen, not in storage. What ships is a random salt plus the
   SHA-256 fingerprint of "salt:password", which is one-way: you cannot get the
   password back out of it. A password set on this device is saved the same way. */

const PASS_KEY = 'oau-mart-sellers-pass';
const UNLOCK_KEY = 'oau-mart-sellers-unlocked';

const DEFAULT_CRED = {
  salt: '6f1d9a3c8b57e2d40a91c4fe7b2d6853',
  hash: '3c0f54af49e3aa7da0502720b279c9a01e0d1fcf36ef38b793b31961036f73f3',
};

const HEX = /^[0-9a-f]+$/i;

const SHA_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const bitLen = bytes.length * 8;
  const padded = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bitLen / 4294967296));
  view.setUint32(padded.length - 4, bitLen >>> 0);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15];
      const b = w[i - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const s1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + s1 + ch + SHA_K[i] + w[i]) >>> 0;
      const s0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (s0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }

    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7].map((n) => n.toString(16).padStart(8, '0')).join('');
}

function fingerprint(password, salt) {
  return sha256Hex(salt + ':' + password);
}

// Compare without stopping at the first wrong character.
function sameDigest(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function randomSalt() {
  const bytes = new Uint8Array(16);
  const crypto_ = globalThis.crypto;
  if (crypto_ && crypto_.getRandomValues) crypto_.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function storedCred() {
  try {
    const raw = localStorage.getItem(PASS_KEY);
    if (!raw) return null;
    const cred = JSON.parse(raw);
    if (!cred || !HEX.test(cred.salt || '') || !HEX.test(cred.hash || '')) return null;
    if (cred.hash.length !== 64) return null;
    return { salt: cred.salt, hash: cred.hash };
  } catch {
    // Anything left over from an older build (a bare number) is ignored.
    return null;
  }
}

export function isPassSet() {
  return true;
}

export function setPass(value) {
  const salt = randomSalt();
  const cred = { salt, hash: fingerprint(value, salt) };
  try {
    localStorage.setItem(PASS_KEY, JSON.stringify(cred));
  } catch {
    /* private mode — the shipped password still works */
  }
}

export function checkPass(value) {
  const cred = storedCred() || DEFAULT_CRED;
  return sameDigest(fingerprint(value, cred.salt), cred.hash);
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


export function renderSellersGate(mode, error = '') {
  const err = error ? `<p class="tiny" style="color:var(--red);text-align:center;margin:6px 0 0">${esc(error)}</p>` : '';

  if (mode === 'set') {
    return `
      ${topBar({ title: 'Protect this page', sub: 'Set a password for the seller tracker' })}
      <div class="pad stack" style="padding-top:14px">
        <div class="card">
          <p class="small muted" style="line-height:1.5;margin:0 0 12px">
            Choose a password. Only a scrambled fingerprint of it is kept on this device,
            never the password itself — and there is no recovery, so write it down somewhere safe.
          </p>
          <form class="stack" data-form="sellers-set" novalidate>
            <label class="field"><span>Password</span><input name="pass" type="password" autocomplete="new-password" required minlength="4" /></label>
            <label class="field"><span>Confirm</span><input name="confirm" type="password" autocomplete="new-password" required minlength="4" /></label>
            ${err}
            <button class="btn btn-primary btn-block" type="submit" style="margin-top:4px">Set password</button>
          </form>
        </div>
      </div>`;
  }

  return `
    ${topBar({ title: 'Seller tracker', sub: 'Enter your password to continue' })}
    <div class="pad stack" style="padding-top:14px">
      <div class="card">
        <form class="stack" data-form="sellers-unlock" novalidate>
          <label class="field"><span>Password</span><input name="pass" type="password" autocomplete="current-password" autofocus required /></label>
          ${err}
          <button class="btn btn-primary btn-block" type="submit" style="margin-top:4px">Unlock</button>
        </form>
        <p class="tiny muted" style="text-align:center;margin-top:12px;line-height:1.4">
          This tracker is for the OAU Mart owner. No password recovery — if you forget it,
          clear this site's data in your browser to start over.
        </p>
      </div>
    </div>`;
}

