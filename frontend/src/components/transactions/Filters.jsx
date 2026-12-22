import { memo, useCallback, useEffect, useState } from 'react';
import { CURRENCIES } from '../../context/ThemeContext.jsx';

const DELAY = 500;
// A date box reports half typed years such as 0002, which the API rejects.
const isUsableDate = (value) => value === '' || /^(19|20)\d{2}-/.test(value);

function Filters({ filters, categories, onChange }) {
  const [text, setText] = useState(filters.search);

  // Search only once typing pauses, so requests are not wasted.
  useEffect(() => {
    if (text.trim() === filters.search) return undefined;
    const timer = setTimeout(() => onChange({ search: text.trim() }), DELAY);
    return () => clearTimeout(timer);
  }, [text, filters.search, onChange]);

  const handleSelect = useCallback((event) => {
    const { name, value } = event.target;
    // A category belongs to one type, so changing the type clears it.
    onChange(name === 'type' ? { type: value, category_id: '' } : { [name]: value });
  }, [onChange]);

  const handleDate = useCallback((event) => {
    const { name, value } = event.target;
    if (isUsableDate(value)) onChange({ [name]: value });
  }, [onChange]);

  return (
    <section className="panel filters" aria-label="Filters">
      <label>Search
        <input type="search" maxLength={100} value={text} onChange={(e) => setText(e.target.value)} placeholder="Description" />
      </label>
      <label>Type
        <select name="type" value={filters.type} onChange={handleSelect}>
          <option value="">All</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
      </label>
      <label>Category
        <select name="category_id" value={filters.category_id} onChange={handleSelect}>
          <option value="">All</option>
          {categories.filter((c) => !filters.type || c.type === filters.type)
            .map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label>Currency
        <select name="currency" value={filters.currency} onChange={handleSelect}>
          <option value="">All</option>
          {CURRENCIES.map((code) => <option key={code}>{code}</option>)}
        </select>
      </label>
      <label>From
        <input type="date" name="from" defaultValue={filters.from} onChange={handleDate} />
      </label>
      <label>To
        <input type="date" name="to" defaultValue={filters.to} onChange={handleDate} />
      </label>
    </section>
  );
}

export default memo(Filters);
