import { memo } from 'react';
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { formatMoney, formatShort } from '../../utils/money.js';

// Each category keeps its colour, whatever else is on the chart.
const CATEGORY_COLORS = {
  Food: 'var(--series-1)',
  Transport: 'var(--series-2)',
  Entertainment: 'var(--series-3)',
  Shopping: 'var(--series-4)',
  Bills: 'var(--series-5)',
  Health: 'var(--series-6)',
  Other: 'var(--series-other)',
};

const TOOLTIP = {
  contentStyle: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 6 },
  labelStyle: { color: 'var(--text)' },
  itemStyle: { color: 'var(--text)' },
};
const AXIS = { stroke: 'var(--border)', tick: { fill: 'var(--muted)', fontSize: 12 } };
const legendText = (value) => <span style={{ color: 'var(--text)' }}>{value}</span>;

function Card({ title, children }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      <ResponsiveContainer width="100%" height={280}>{children}</ResponsiveContainer>
    </section>
  );
}

export const CategoryPie = memo(function CategoryPie({ categories, currency }) {
  if (!categories.length) {
    return (
      <section className="panel">
        <h2>Expenses by category</h2>
        <p className="empty">No expenses in this period.</p>
      </section>
    );
  }
  const slices = categories.map((c) => ({ ...c, fill: CATEGORY_COLORS[c.category] ?? 'var(--series-other)' }));
  return (
    <Card title="Expenses by category">
      <PieChart>
        <Pie data={slices} dataKey="total" nameKey="category" outerRadius="80%" stroke="var(--surface)" strokeWidth={2} />
        <Tooltip {...TOOLTIP} formatter={(value) => formatMoney(value, currency)} />
        <Legend formatter={legendText} />
      </PieChart>
    </Card>
  );
});

// The axes, grid, tooltip and legend shared by the line and bar charts.
function frame(currency) {
  return [
    <CartesianGrid key="grid" stroke="var(--border)" vertical={false} />,
    <XAxis key="x" dataKey="label" {...AXIS} />,
    <YAxis key="y" width={64} {...AXIS} tickFormatter={(value) => formatShort(value, currency)} />,
    <Tooltip key="tooltip" {...TOOLTIP} cursor={{ fill: 'var(--hover)' }} formatter={(value) => formatMoney(value, currency)} />,
    <Legend key="legend" formatter={legendText} />,
  ];
}

export const TrendLine = memo(function TrendLine({ periods, currency, title }) {
  return (
    <Card title={title}>
      <LineChart data={periods}>
        {frame(currency)}
        <Line dataKey="income" name="Income" stroke="var(--series-1)" strokeWidth={2} dot={{ r: 4 }} />
        <Line dataKey="expense" name="Expense" stroke="var(--series-2)" strokeWidth={2} dot={{ r: 4 }} />
      </LineChart>
    </Card>
  );
});

export const IncomeExpenseBar = memo(function IncomeExpenseBar({ periods, currency }) {
  return (
    <Card title="Income vs expenses">
      <BarChart data={periods} barGap={2}>
        {frame(currency)}
        <Bar dataKey="income" name="Income" fill="var(--series-1)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="expense" name="Expense" fill="var(--series-2)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </Card>
  );
});
