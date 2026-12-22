import { memo } from 'react';

const PAGE_SIZES = [10, 25, 50, 100, 250, 500];

function Pagination({ page, limit, total, onPage, onLimit }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="pagination">
      <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1}>Previous</button>
      <span>Page {page} of {pages} ({total} total)</span>
      <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages}>Next</button>
      <label>Per page
        <select value={limit} onChange={(e) => onLimit(Number(e.target.value))}>
          {PAGE_SIZES.map((size) => <option key={size}>{size}</option>)}
        </select>
      </label>
    </div>
  );
}

export default memo(Pagination);
