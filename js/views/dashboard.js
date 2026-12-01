import { dashboard } from '../data.js';
import { esc, icon, naira, topBar } from '../ui.js';

const LABELS = {
  '24h': ['6a', '9a', '12p', '3p', '6p', '9p', 'Now'],
  '7d': ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
};
const CAPTIONS = {
  '24h': 'Last 24 hours',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '3m': 'Last 3 months',
  '6m': 'Last 6 months',
};

export function renderDashboard(state) {
  const stats = dashboard.stats[state.statsRange];
  const range = dashboard.ranges;
  const max = Math.max(...stats.chart);
  const tasksDone = state.tasks.filter((t) => t.done).length;

  return `
    ${topBar({
      title: 'Dashboard',
      sub: `${dashboard.month} · ${dashboard.paidOrders} paid orders`,
      actions: `<button class="icon-btn" data-action="go" data-href="#/payouts" aria-label="Open payouts">${icon('wallet')}</button>`,
    })}

    <div class="pad stack" style="padding-top:14px">
      <div>
        <p class="greet">Good morning</p>
        <p class="greet-name">${esc(state.catalog.vendor.name)}</p>
      </div>

      <div class="money-hero">
        <p class="money-label">Paid this month</p>
        <p class="money-big">${naira(dashboard.revenue)}</p>
        <p class="tiny" style="color:rgba(255,255,255,.7);margin-top:4px">
          ${dashboard.paidOrders} paid orders · ${dashboard.pendingOrders} waiting to be sent
        </p>
        <div class="money-split">
          <button class="split-row" data-action="go" data-href="#/payouts" style="color:inherit;background:none;padding:0;text-align:left">
            ${icon('shield')}<span class="split-label">Held safely</span><span class="split-amount">${naira(state.payouts.balance.heldSafely)}</span>
          </button>
          <button class="split-row" data-action="go" data-href="#/payouts" style="color:inherit;background:none;padding:0;text-align:left">
            ${icon('truck')}<span class="split-label">On its way</span><span class="split-amount">${naira(state.payouts.balance.onItsWay)}</span>
          </button>
          <button class="split-row" data-action="go" data-href="#/payouts" style="color:inherit;background:none;padding:0;text-align:left">
            ${icon('bank')}<span class="split-label">In your bank</span><span class="split-amount">${naira(state.payouts.balance.inBank)}</span>
          </button>
        </div>
      </div>

      <div class="quick-actions">
        <button class="quick-action primary" data-action="share-store">
          <span class="qa-icon">${icon('share')}</span>
          Share my store
        </button>
        <button class="quick-action" data-action="list-goods">
          <span class="qa-icon">${icon('chat')}</span>
          List your goods
        </button>
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">To do</h2>
          <span class="card-note">${tasksDone}/${state.tasks.length} done</span>
        </div>
        ${state.tasks
          .map(
            (task) => `
          <div class="task${task.done ? ' done' : ''}">
            <button class="task-check" data-action="toggle-task" data-id="${esc(task.id)}" aria-label="${task.done ? 'Mark not done' : 'Mark done'}: ${esc(task.label)}" aria-pressed="${task.done}">
              ${icon('check')}
            </button>
            <div class="grow">
              <p class="task-label">${esc(task.label)}</p>
              <p class="task-meta">${esc(task.meta)}</p>
            </div>
          </div>`
          )
          .join('')}
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Store views</h2>
          <span class="card-note">${CAPTIONS[state.statsRange]}</span>
        </div>
        <div class="stat-grid">
          <div>
            <p class="stat-label">Views</p>
            <p class="stat-value">${stats.views.toLocaleString('en-NG')}</p>
            <p class="stat-sub">${icon('eye', 'ic-sm')} product pages opened</p>
          </div>
          <div>
            <p class="stat-label">Visitors</p>
            <p class="stat-value">${stats.visitors.toLocaleString('en-NG')}</p>
            <p class="stat-sub">${icon('user', 'ic-sm')} unique students</p>
          </div>
        </div>

        <div class="chart" role="img" aria-label="Store views trend">
          ${stats.chart
            .map((value) => `<span class="chart-bar" style="height:${Math.max(8, Math.round((value / max) * 100))}%"></span>`)
            .join('')}
        </div>
        ${
          LABELS[state.statsRange]
            ? `<div class="chart-labels">${LABELS[state.statsRange].map((l) => `<span>${l}</span>`).join('')}</div>`
            : ''
        }

        <div style="margin-top:14px">
          <div class="scroller" style="padding:0">
            ${range
              .map(
                (r) => `<button class="pill${r === state.statsRange ? ' active' : ''}" data-action="stats-range" data-value="${r}" aria-pressed="${r === state.statsRange}">${r}</button>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Money</h2>
          <button class="link-btn" data-action="go" data-href="#/payouts">${icon('wallet')} Payouts</button>
        </div>
        <div class="history-row" style="padding-top:2px">
          <span class="history-icon">${icon('shield')}</span>
          <div class="grow">
            <p class="history-main">Available to withdraw</p>
            <p class="history-date">Held safely + on its way</p>
          </div>
          <span class="history-amount">${naira(state.payouts.balance.heldSafely + state.payouts.balance.onItsWay)}</span>
        </div>
      </div>
    </div>
  `;
}
