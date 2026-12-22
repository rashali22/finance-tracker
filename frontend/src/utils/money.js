import { CURRENCIES } from '../context/ThemeContext.jsx';

const LOCALES = { INR: 'en-IN', USD: 'en-US', EUR: 'en-IE', GBP: 'en-GB' };

const formatters = Object.fromEntries(CURRENCIES.map((currency) => [
  currency,
  new Intl.NumberFormat(LOCALES[currency], { style: 'currency', currency }),
]));

// Short form for chart axes, such as 12K.
export const formatShort = (amount, currency) => new Intl.NumberFormat(LOCALES[currency], {
  style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1,
}).format(amount);

export const formatMoney = (amount, currency) => formatters[currency].format(amount);

// Totals and averages for each currency. Currencies are never added together.
// Sums are kept in whole cents so that decimals do not drift.
export function totalsByCurrency(transactions) {
  const sums = {};
  for (const { currency, type, amount } of transactions) {
    sums[currency] ??= { income: 0, expense: 0, incomeCount: 0, expenseCount: 0 };
    sums[currency][type] += Math.round(amount * 100);
    sums[currency][`${type}Count`] += 1;
  }

  return CURRENCIES.filter((currency) => sums[currency]).map((currency) => {
    const s = sums[currency];
    return {
      currency,
      income: s.income / 100,
      expense: s.expense / 100,
      net: (s.income - s.expense) / 100,
      averageIncome: s.incomeCount ? s.income / s.incomeCount / 100 : 0,
      averageExpense: s.expenseCount ? s.expense / s.expenseCount / 100 : 0,
    };
  });
}

const byDate = (a, b) => a.date.localeCompare(b.date) || a.id - b.id;
const byCurrency = (a, b) => CURRENCIES.indexOf(a.currency) - CURRENCIES.indexOf(b.currency);

export const SORTS = {
  'date-desc': { label: 'Newest first', compare: (a, b) => byDate(b, a) },
  'date-asc': { label: 'Oldest first', compare: byDate },
  // Amounts in different currencies cannot be compared, so group by currency first.
  'amount-desc': { label: 'Amount, high to low', compare: (a, b) => byCurrency(a, b) || b.amount - a.amount },
  'amount-asc': { label: 'Amount, low to high', compare: (a, b) => byCurrency(a, b) || a.amount - b.amount },
  category: { label: 'Category', compare: (a, b) => a.category.localeCompare(b.category) || byDate(b, a) },
};
