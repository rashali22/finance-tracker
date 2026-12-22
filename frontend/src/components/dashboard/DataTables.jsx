import { memo } from 'react';
import { formatMoney } from '../../utils/money.js';

// The chart numbers as text, for anyone who cannot tell the colours apart.
function DataTables({ periods, categories, currency, periodName }) {
  return (
    <details className="panel">
      <summary>Show the numbers as tables</summary>
      <div className="tables">
        <table>
          <thead><tr><th>{periodName}</th><th>Income</th><th>Expense</th></tr></thead>
          <tbody>
            {periods.map((p) => (
              <tr key={p.label}>
                <th>{p.label}</th>
                <td>{formatMoney(p.income, currency)}</td>
                <td>{formatMoney(p.expense, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table>
          <thead><tr><th>Category</th><th>Expense</th></tr></thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.category}><th>{c.category}</th><td>{formatMoney(c.total, currency)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export default memo(DataTables);
