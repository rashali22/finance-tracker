// A small line icon for each category. Decorative: the name is always beside it.
const PATHS = {
  Food: 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 2-3 5-3 8h3v10',
  Transport: 'M5 16V9l2-4h10l2 4v7H5zM5 11h14M8 16v3M16 16v3',
  Entertainment: 'M4 6h16v12H4zM10 9l5 3-5 3z',
  Shopping: 'M5 8h14l-1 12H6L5 8zM9 10V7a3 3 0 0 1 6 0v3',
  Bills: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6',
  Health: 'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',
  Other: 'M5 12h.01M12 12h.01M19 12h.01',
  Salary: 'M3 7h18v12H3zM3 11h18M16 15h2',
  Freelance: 'M5 6h14v10H5zM3 19h18',
  Investments: 'M4 17l6-6 4 4 6-8M15 7h5v5',
};

export default function CategoryIcon({ name }) {
  return (
    <span className={`category-icon cat-${name in PATHS ? name.toLowerCase() : 'other'}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={PATHS[name] ?? PATHS.Other} />
      </svg>
    </span>
  );
}
