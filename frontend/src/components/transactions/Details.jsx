import { memo } from 'react';
import CategoryIcon from '../CategoryIcon.jsx';
import { formatMoney } from '../../utils/money.js';

function Details({ transaction: t, onClose }) {
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="panel dialog" role="dialog" aria-modal="true" aria-label="Transaction details" onClick={(e) => e.stopPropagation()}>
        <h2>Transaction #{t.id}</h2>
        <dl>
          <dt>Date</dt><dd>{t.date}</dd>
          <dt>Type</dt><dd>{t.type}</dd>
          <dt>Category</dt><dd><CategoryIcon name={t.category} /> {t.category}</dd>
          <dt>Amount</dt><dd>{formatMoney(t.amount, t.currency)} ({t.currency})</dd>
          <dt>Description</dt><dd>{t.description || 'None'}</dd>
          <dt>Owner (user id)</dt><dd>{t.user_id}</dd>
        </dl>
        <button type="button" onClick={onClose} autoFocus>Close</button>
      </div>
    </div>
  );
}

export default memo(Details);
