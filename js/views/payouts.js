import { esc, icon, naira, topBar } from '../ui.js';

export function renderPayouts(state) {
  const { balance, bank, history } = state.payouts;
  const total = balance.heldSafely + balance.onItsWay + balance.inBank;
  const share = (value) => Math.max(6, Math.round((value / total) * 100));

  return `
    ${topBar({
      title: 'Payouts',
      sub: 'Your money, step by step',
      back: true,
    })}

    <div class="pad stack" style="padding-top:14px">
      <div class="balance-card">
        <p class="money-label">Total balance</p>
        <p class="balance-total">${naira(total)}</p>
        <div class="balance-rows">
          <div>
            <div class="bal-row">${icon('shield')}<span class="split-label">Held safely</span><span class="split-amount">${naira(balance.heldSafely)}</span></div>
            <div class="bar"><div class="bar-fill" style="width:${share(balance.heldSafely)}%"></div></div>
          </div>
          <div>
            <div class="bal-row">${icon('truck')}<span class="split-label">On its way</span><span class="split-amount">${naira(balance.onItsWay)}</span></div>
            <div class="bar"><div class="bar-fill mid" style="width:${share(balance.onItsWay)}%"></div></div>
          </div>
          <div>
            <div class="bal-row">${icon('bank')}<span class="split-label">In your bank</span><span class="split-amount">${naira(balance.inBank)}</span></div>
            <div class="bar"><div class="bar-fill end" style="width:${share(balance.inBank)}%"></div></div>
          </div>
        </div>
      </div>

      <button class="btn btn-primary btn-block" data-action="withdraw">
        ${icon('bank', 'ic-sm')} Withdraw ${naira(balance.heldSafely)} to GTBank
      </button>
      <p class="tiny muted" style="text-align:center;margin-top:-6px">
        Money held safely clears 24 hours after the buyer confirms delivery.
      </p>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Payout bank</h2>
          <button class="link-btn plain" data-action="change-bank">Change</button>
        </div>
        <div class="bank-card">
          <span class="bank-logo">GT</span>
          <div class="grow">
            <p class="order-buyer">${esc(bank.name)}</p>
            <p class="order-id">${esc(bank.accountName)} · ${esc(bank.number)}</p>
          </div>
          <span class="status status-done">${icon('check')} Verified</span>
        </div>
        <p class="tiny muted" style="margin-top:11px">Last payout · ${esc(bank.lastPayout)}</p>
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Payment history</h2>
          <span class="card-note">${history.length} payouts</span>
        </div>
        ${history
          .map(
            (item) => `
          <div class="history-row">
            <span class="history-icon">${icon('bank')}</span>
            <div class="grow">
              <p class="history-main">${esc(item.label)}</p>
              <p class="history-date">${esc(item.date)} · ${esc(item.id)}</p>
            </div>
            <div style="text-align:right">
              <p class="history-amount">${naira(item.amount)}</p>
              <span class="status-chip">${esc(item.status)}</span>
            </div>
          </div>`
          )
          .join('')}
      </div>
    </div>
  `;
}
