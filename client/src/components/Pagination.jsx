export default function Pagination({ page, pages, onPageChange }) {
  if (pages <= 1) return null;

  const numbers = [];
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const end = Math.min(pages, start + 4);
  for (let i = start; i <= end; i += 1) numbers.push(i);

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        className="page-btn"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        ← Prev
      </button>

      {start > 1 && (
        <>
          <button type="button" className="page-btn" onClick={() => onPageChange(1)}>1</button>
          {start > 2 && <span className="page-ellipsis">…</span>}
        </>
      )}

      {numbers.map((n) => (
        <button
          key={n}
          type="button"
          className={`page-btn ${n === page ? "active" : ""}`}
          onClick={() => onPageChange(n)}
        >
          {n}
        </button>
      ))}

      {end < pages && (
        <>
          {end < pages - 1 && <span className="page-ellipsis">…</span>}
          <button type="button" className="page-btn" onClick={() => onPageChange(pages)}>{pages}</button>
        </>
      )}

      <button
        type="button"
        className="page-btn"
        disabled={page >= pages}
        onClick={() => onPageChange(page + 1)}
      >
        Next →
      </button>
    </nav>
  );
}
