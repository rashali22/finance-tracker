import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import Loading from '../components/Loading.jsx';
import Details from '../components/transactions/Details.jsx';
import Filters from '../components/transactions/Filters.jsx';
import Pagination from '../components/transactions/Pagination.jsx';
import Summary from '../components/transactions/Summary.jsx';
import TransactionForm from '../components/transactions/TransactionForm.jsx';
import TransactionList from '../components/transactions/TransactionList.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useApiData } from '../hooks/useApiData.js';
import { SORTS, totalsByCurrency } from '../utils/money.js';

const NO_FILTERS = { search: '', type: '', category_id: '', currency: '', from: '', to: '' };
const EMPTY = [];

export default function Transactions() {
  const { user } = useAuth();
  const { currency: defaultCurrency } = useTheme();
  const canWrite = user.role !== 'read-only';

  const [query, setQuery] = useState({ ...NO_FILTERS, page: 1, limit: 10 });
  const [sort, setSort] = useState('date-desc');
  const [version, setVersion] = useState(0); // goes up after a change, to reload
  const [formVersion, setFormVersion] = useState(0); // goes up to empty the form
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);

  const path = useMemo(() => {
    const params = Object.entries(query).filter(([, value]) => value !== '');
    return `/transactions?${new URLSearchParams(params)}`;
  }, [query]);

  const { data, loading } = useApiData(path, version);
  const categories = useApiData('/categories').data?.categories ?? EMPTY;
  const transactions = data?.transactions ?? EMPTY;
  const total = data?.total ?? 0;

  // The API searches, filters and pages. Sorting is done here, on this page.
  const sorted = useMemo(() => [...transactions].sort(SORTS[sort].compare), [transactions, sort]);
  const totals = useMemo(() => totalsByCurrency(transactions), [transactions]);

  // Step back if the current page no longer exists, for example after a delete.
  useEffect(() => {
    if (!data || loading) return;
    const lastPage = Math.max(1, Math.ceil(data.total / data.limit));
    if (data.page > lastPage) setQuery((q) => ({ ...q, page: lastPage }));
  }, [data, loading]);

  const changeFilters = useCallback((changes) => setQuery((q) => ({ ...q, ...changes, page: 1 })), []);
  const changePage = useCallback((page) => setQuery((q) => ({ ...q, page })), []);
  const changeLimit = useCallback((limit) => setQuery((q) => ({ ...q, limit, page: 1 })), []);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const resetForm = useCallback(() => {
    setEditing(null);
    setFormVersion((v) => v + 1);
  }, []);
  const closeDetails = useCallback(() => setViewing(null), []);

  const handleSave = useCallback(async (values) => {
    if (editing) {
      await api(`/transactions/${editing.id}`, { method: 'PUT', body: values });
    } else {
      await api('/transactions', { method: 'POST', body: values });
    }
    resetForm();
    reload();
  }, [editing, resetForm, reload]);

  const handleEdit = useCallback((transaction) => {
    setEditing(transaction);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleDelete = useCallback(async (transaction) => {
    if (!window.confirm(`Delete this ${transaction.category} transaction?`)) return;
    try {
      await api(`/transactions/${transaction.id}`, { method: 'DELETE' });
      setEditing((current) => (current?.id === transaction.id ? null : current));
      reload();
    } catch {
      // api() already shows the error.
    }
  }, [reload]);

  return (
    <>
      <h1>Transactions</h1>
      <TransactionForm
        key={editing ? `edit-${editing.id}` : `new-${formVersion}-${defaultCurrency}`}
        transaction={editing}
        defaultCurrency={defaultCurrency}
        categories={categories}
        disabled={!canWrite}
        onSave={handleSave}
        onCancel={resetForm}
      />
      <Filters filters={query} categories={categories} onChange={changeFilters} />

      <div className="toolbar">
        <label>Sort this page by
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <span role="status">{loading ? 'Loading...' : ''}</span>
      </div>

      {!data && loading && <Loading />}
      {data && !sorted.length && <p className="empty">No transactions found.</p>}
      {sorted.length > 0 && (
        <TransactionList
          transactions={sorted}
          canWrite={canWrite}
          onView={setViewing}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}
      <Pagination page={query.page} limit={query.limit} total={total} onPage={changePage} onLimit={changeLimit} />
      <Summary totals={totals} />
      {viewing && <Details transaction={viewing} onClose={closeDetails} />}
    </>
  );
}
