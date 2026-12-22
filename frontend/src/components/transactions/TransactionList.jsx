import { memo, useMemo } from 'react';
import { List } from 'react-window';
import CategoryIcon from '../CategoryIcon.jsx';
import { formatMoney } from '../../utils/money.js';

const ROW_HEIGHT = 48;
const MAX_HEIGHT = 432;

const TransactionRow = memo(function TransactionRow({
  index, style, ariaAttributes, transactions, canWrite, onView, onEdit, onDelete,
}) {
  const t = transactions[index];
  return (
    <div className="row" style={style} {...ariaAttributes}>
      <span>{t.date}</span>
      <span className="category"><CategoryIcon name={t.category} />{t.category}</span>
      <span className="clip">{t.description}</span>
      <span className={`amount ${t.type}`}>
        {t.type === 'expense' ? '-' : '+'}{formatMoney(t.amount, t.currency)}
      </span>
      <span className="actions">
        <button type="button" onClick={() => onView(t)}>View</button>
        <button type="button" onClick={() => onEdit(t)} disabled={!canWrite}>Edit</button>
        <button type="button" className="danger" onClick={() => onDelete(t)} disabled={!canWrite}>Delete</button>
      </span>
    </div>
  );
});

// react-window only draws the rows that are on screen.
function TransactionList({ transactions, canWrite, onView, onEdit, onDelete }) {
  const rowProps = useMemo(
    () => ({ transactions, canWrite, onView, onEdit, onDelete }),
    [transactions, canWrite, onView, onEdit, onDelete]
  );

  return (
    <div className="table-scroll">
      <div className="table">
        <div className="row head">
          <span>Date</span><span>Category</span><span>Description</span>
          <span className="amount">Amount</span><span>Actions</span>
        </div>
        <List
          rowComponent={TransactionRow}
          rowCount={transactions.length}
          rowHeight={ROW_HEIGHT}
          rowProps={rowProps}
          style={{ height: Math.min(transactions.length * ROW_HEIGHT, MAX_HEIGHT) }}
        />
      </div>
    </div>
  );
}

export default memo(TransactionList);
