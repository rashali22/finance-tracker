import { memo } from 'react';
import { formatMoney } from '../../utils/money.js';

function Summary({ totals }) {
  if (!totals.length) return null;
  return (
    <section className="panel" aria-label="Page totals">
      <h2>This page</h2>
      <div className="totals">
        {totals.map((t) => (
          <dl key={t.currency}>
            <dt className="code">{t.currency}</dt>
            <dt>Income</dt><dd>{formatMoney(t.income, t.currency)}</dd>
            <dt>Expense</dt><dd>{formatMoney(t.expense, t.currency)}</dd>
            <dt>Net</dt><dd>{formatMoney(t.net, t.currency)}</dd>
            <dt>Average income</dt><dd>{formatMoney(t.averageIncome, t.currency)}</dd>
            <dt>Average expense</dt><dd>{formatMoney(t.averageExpense, t.currency)}</dd>
          </dl>
        ))}
      </div>
    </section>
  );
}

export default memo(Summary);
