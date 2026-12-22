import { memo, useCallback, useState } from 'react';
import { CURRENCIES } from '../../context/ThemeContext.jsx';

// Today in the user's own time zone, as YYYY-MM-DD.
const today = () => new Date().toLocaleDateString('en-CA');

function initialValues(transaction, currency) {
  if (transaction) {
    const { type, category_id, amount, date, description } = transaction;
    return { type, category_id, amount, date, description, currency: transaction.currency };
  }
  return { type: 'expense', category_id: '', amount: '', date: today(), description: '', currency };
}

// The parent gives this a new key to start over with fresh values.
function TransactionForm({ transaction, defaultCurrency, categories, disabled, onSave, onCancel }) {
  const [values, setValues] = useState(() => initialValues(transaction, defaultCurrency));
  const [busy, setBusy] = useState(false);

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    setValues((v) => ({ ...v, [name]: value, ...(name === 'type' && { category_id: '' }) }));
  }, []);

  const handleSubmit = useCallback(async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await onSave({
        ...values,
        category_id: Number(values.category_id),
        amount: Number(values.amount),
      });
    } catch {
      // api() already shows the error. Keep what was typed.
    }
    setBusy(false);
  }, [values, onSave]);

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <h2>{transaction ? 'Edit transaction' : 'Add transaction'}</h2>
      {disabled && <p>Your account is read only.</p>}
      <fieldset disabled={disabled || busy}>
        <label>Type
          <select name="type" value={values.type} onChange={handleChange}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>
        <label>Category
          <select name="category_id" value={values.category_id} onChange={handleChange} required>
            <option value="">Choose...</option>
            {categories.filter((c) => c.type === values.type)
              .map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Amount
          <input type="number" name="amount" min="0.01" max="9999999999.99" step="0.01" value={values.amount} onChange={handleChange} required />
        </label>
        <label>Currency
          <select name="currency" value={values.currency} onChange={handleChange}>
            {CURRENCIES.map((code) => <option key={code}>{code}</option>)}
          </select>
        </label>
        <label>Date
          <input type="date" name="date" value={values.date} onChange={handleChange} required />
        </label>
        <label className="wide">Description
          <input name="description" maxLength={255} value={values.description} onChange={handleChange} />
        </label>
        <button type="submit" className="primary">{transaction ? 'Save changes' : 'Add'}</button>
        {transaction && <button type="button" onClick={onCancel}>Cancel</button>}
      </fieldset>
    </form>
  );
}

export default memo(TransactionForm);
