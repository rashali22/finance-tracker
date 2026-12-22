import { useMemo, useState } from 'react';
import Loading from '../components/Loading.jsx';
import { CategoryPie, IncomeExpenseBar, TrendLine } from '../components/dashboard/Charts.jsx';
import DataTables from '../components/dashboard/DataTables.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { CURRENCIES, useTheme } from '../context/ThemeContext.jsx';
import { useApiData } from '../hooks/useApiData.js';
import { summarize, yearOptions } from '../utils/analytics.js';
import { formatMoney } from '../utils/money.js';

export default function Dashboard() {
  const { user } = useAuth();
  // The same setting as in the top bar, which starts as INR.
  const { currency, setCurrency } = useTheme();
  const { data, loading } = useApiData('/analytics');
  const [view, setView] = useState('monthly');
  const [chosenYear, setYear] = useState(null);

  const forCurrency = data?.currencies[currency];
  const years = useMemo(() => yearOptions(forCurrency), [forCurrency]);
  // Until a year is picked, or if this currency lacks it, show the newest one.
  const year = years.includes(chosenYear) ? chosenYear : years[0];
  const { periods, categories, totals, hasData } = useMemo(
    () => summarize(forCurrency, view, year),
    [forCurrency, view, year]
  );

  const monthly = view === 'monthly';
  const periodName = monthly ? 'Month' : 'Year';
  const stats = [
    ['Income', totals.income],
    ['Expense', totals.expense],
    ['Balance', totals.net],
    [`Average income per ${periodName.toLowerCase()}`, totals.averageIncome],
    [`Average expense per ${periodName.toLowerCase()}`, totals.averageExpense],
  ];

  return (
    <>
      <h1>Dashboard</h1>
      <p>Welcome, {user.name}. {user.role === 'admin' ? 'Showing data for all users.' : 'Showing your data.'}</p>

      <div className="toolbar">
        <label>View
          <select value={view} onChange={(e) => setView(e.target.value)}>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </label>
        <label>Year
          <select value={year} onChange={(e) => setYear(e.target.value)} disabled={!monthly}>
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
        <label>Currency
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((code) => <option key={code}>{code}</option>)}
          </select>
        </label>
      </div>

      {!data && loading && <Loading />}
      {data && !hasData && <p className="empty">No {currency} transactions {monthly ? `in ${year}` : 'yet'}.</p>}
      {data && hasData && (
        <>
          <section className="stats" aria-label="Summary">
            {stats.map(([label, value]) => (
              <div className="panel" key={label}>
                <span className="muted">{label}</span>
                <strong>{formatMoney(value, currency)}</strong>
              </div>
            ))}
          </section>
          <div className="charts">
            <CategoryPie categories={categories} currency={currency} />
            <TrendLine periods={periods} currency={currency} title={monthly ? `Monthly trend, ${year}` : 'Yearly trend'} />
          </div>
          <IncomeExpenseBar periods={periods} currency={currency} />
          <DataTables periods={periods} categories={categories} currency={currency} periodName={periodName} />
        </>
      )}
    </>
  );
}
