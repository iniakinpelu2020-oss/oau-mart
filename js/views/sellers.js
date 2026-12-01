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

/* ------------------------------ password gate (client-side speed bump) */

const PASS_KEY = 'oau-mart-sellers-pass';
const UNLOCK_KEY = 'oau-mart-sellers-unlocked';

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

export function renderSellersGate(mode, error = '') {
  const err = error ? `<p class="tiny" style="color:var(--red);text-align:center;margin:6px 0 0">${esc(error)}</p>` : '';

  if (mode === 'set') {
    return `
      ${topBar({ title: 'Protect this page', sub: 'Set a password for the seller tracker' })}
      <div class="pad stack" style="padding-top:14px">
        <div class="card">
          <p class="small muted" style="line-height:1.5;margin:0 0 12px">
            Choose a password. It is stored only on this device — there is no recovery,
            so write it down somewhere safe.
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
        <button class="link-btn plain" data-action="sellers-reset" style="margin-top:12px;width:100%;text-align:center">Forgot password? Reset</button>
        <p class="tiny muted" style="text-align:center;margin-top:6px;line-height:1.4">
          Resetting clears only the password — your seller list stays.
        </p>
      </div>
    </div>`;
}
