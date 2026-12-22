// Shapes the data from /api/analytics for one currency into what the page shows.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const EMPTY = { monthly: [], yearly: [], categories: [] };

const cents = (amount) => Math.round(amount * 100);

export function yearOptions(data = EMPTY) {
  const years = new Set(data.yearly.map((row) => row.year));
  years.add(String(new Date().getFullYear()));
  return [...years].sort().reverse();
}

// One entry per month of the year, or per year. Gaps are filled with zero.
function periodRows(data, view, year) {
  if (view === 'monthly') {
    return MONTHS.map((label, i) => {
      const month = `${year}-${String(i + 1).padStart(2, '0')}`;
      const row = data.monthly.find((r) => r.month === month);
      return { label, income: row?.income ?? 0, expense: row?.expense ?? 0, active: Boolean(row) };
    });
  }
  if (!data.yearly.length) return [];
  const years = data.yearly.map((r) => Number(r.year));
  const first = Math.min(...years);
  return Array.from({ length: Math.max(...years) - first + 1 }, (_, i) => {
    const label = String(first + i);
    const row = data.yearly.find((r) => r.year === label);
    return { label, income: row?.income ?? 0, expense: row?.expense ?? 0, active: Boolean(row) };
  });
}

function categoryRows(data, view, year) {
  const totals = {};
  for (const row of data.categories) {
    if (view === 'monthly' && row.year !== year) continue;
    totals[row.category] = (totals[row.category] ?? 0) + cents(row.total);
  }
  return Object.entries(totals)
    .map(([category, total]) => ({ category, total: total / 100 }))
    .sort((a, b) => b.total - a.total);
}

export function summarize(data = EMPTY, view, year) {
  const periods = periodRows(data, view, year);
  const sum = (key) => periods.reduce((total, row) => total + cents(row[key]), 0);
  const income = sum('income');
  const expense = sum('expense');
  // Averages count only months (or years) that have transactions.
  const active = periods.filter((row) => row.active).length;

  return {
    periods,
    categories: categoryRows(data, view, year),
    hasData: active > 0,
    totals: {
      income: income / 100,
      expense: expense / 100,
      net: (income - expense) / 100,
      averageIncome: active ? income / active / 100 : 0,
      averageExpense: active ? expense / active / 100 : 0,
    },
  };
}
